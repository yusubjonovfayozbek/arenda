import crypto from 'crypto'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { getProductById } from '@/lib/products-store'
import { calculateCommissionAndPayout, getSellerCommissionRateAsync } from '@/lib/seller-store'
import type { PaymentMethodType, PaymentStatusType } from '@/types/rental'

export class RentalServiceError extends Error {
   status: number
   details?: Record<string, any>

   constructor(status: number, message: string, details?: Record<string, any>) {
      super(message)
      this.name = 'RentalServiceError'
      this.status = status
      this.details = details
   }
}

export function assertDatabaseReady(): void {
   if (!isDatabaseConfigured()) {
      throw new RentalServiceError(
         503,
         'PostgreSQL ma’lumotlar bazasi (DATABASE_URL) ulanmagan. Arendalar va to‘lovlar faqat PostgreSQL bazasi ulanganda ishlaydi.'
      )
   }
}

export function normalizePaymentMethod(input: unknown): PaymentMethodType {
   const raw = typeof input === 'string' ? input.trim().toLowerCase() : ''
   if (raw === 'payme' || raw === 'payme_card' || raw === 'payme_app') return 'payme'
   if (raw === 'click') return 'click'
   if (raw === 'uzum') return 'uzum'
   if (raw === 'cash' || raw === 'naqd') return 'cash'
   return 'cash'
}

export function getInitialPaymentState(method: PaymentMethodType): {
   paymentStatus: PaymentStatusType
   paymentProvider: string
   expiresAt: Date | null
} {
   if (method === 'cash') {
      return {
         paymentStatus: 'AWAITING_CASH_PAYMENT',
         paymentProvider: 'CASH',
         expiresAt: null,
      }
   }

   return {
      paymentStatus: 'AWAITING_PAYMENT',
      paymentProvider: method.toUpperCase(),
      // 15-minute transactional hold while customer finishes external checkout
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
   }
}

export function isValidIsoDate(val: unknown): val is string {
   return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)
}

export function toUzsAmount(amount: number): number {
   const safe = Math.max(0, Number(amount) || 0)
   if (safe >= 1000) return Math.round(safe)
   return Math.round(safe * 12850)
}

export async function getBookedRangesForProduct(productId: string) {
   assertDatabaseReady()

   const now = new Date()
   const rows = await prisma.rental.findMany({
      where: {
         productId,
         status: { notIn: ['CANCELLED', 'RETURNED'] },
         OR: [
            { paymentStatus: 'PAID' },
            { paymentStatus: 'AWAITING_CASH_PAYMENT' },
            {
               paymentStatus: { in: ['AWAITING_PAYMENT', 'PROCESSING'] },
               OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
         ],
      },
      select: {
         id: true,
         startDate: true,
         endDate: true,
         status: true,
      },
      orderBy: { startDate: 'asc' },
   })

   return rows
}

export interface CreateRentalInput {
   userId: string
   productId: string
   startDate: string
   endDate: string
   customerName: string
   customerEmail: string
   customerPhone: string
   paymentMethod: PaymentMethodType
}

export async function createRentalTransactional(input: CreateRentalInput) {
   assertDatabaseReady()

   const {
      userId,
      productId,
      startDate,
      endDate,
      customerName,
      customerEmail,
      customerPhone,
      paymentMethod,
   } = input

   if (!productId || !isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      throw new RentalServiceError(
         400,
         'Mahsulot va to‘g‘ri formatdagi arenda sanalari (YYYY-MM-DD) ko‘rsatilishi shart.'
      )
   }

   const start = new Date(`${startDate}T00:00:00.000Z`)
   const end = new Date(`${endDate}T00:00:00.000Z`)

   if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      throw new RentalServiceError(400, 'Noto‘g‘ri sanalar oralig‘i tanlangan.')
   }

   const todayStr = new Date().toISOString().slice(0, 10)
   if (startDate < todayStr) {
      throw new RentalServiceError(400, 'O‘tgan sanalar uchun arenda rasmiylashtirib bo‘lmaydi.')
   }

   const diffTime = Math.abs(end.getTime() - start.getTime())
   const days = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1)

   const { paymentStatus, paymentProvider, expiresAt } = getInitialPaymentState(paymentMethod)
   const txId = `${paymentMethod.toUpperCase()}_${Date.now()}_${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`

   return await prisma.$transaction(
      async (tx: any) => {
         // Serialize concurrent booking attempts per product using FOR UPDATE row lock
         const lockedProducts = await tx.$queryRaw<
            Array<{
               id: string
               title: string
               price: number
               discount: number
               deposit: number
               stock: number
               images: string[]
               isAvailable: boolean
               ownerId?: string | null
            }>
         >`
            SELECT id, title, price, discount, deposit, stock, images, "isAvailable", "ownerId"
            FROM "Product"
            WHERE id = ${productId}
            FOR UPDATE
         `

         const product = lockedProducts?.[0]
         if (!product) {
            throw new RentalServiceError(404, 'Mahsulot topilmadi.')
         }

         const catalogProduct = getProductById(productId)
         if (
            catalogProduct?.moderationStatus === 'REJECTED' ||
            catalogProduct?.moderationStatus === 'PENDING_REVIEW'
         ) {
            throw new RentalServiceError(400, 'Ushbu mahsulot moderatsiya jarayonida yoki rad etilgan.')
         }

         if (!product.isAvailable) {
            throw new RentalServiceError(400, 'Ushbu mahsulot hozirda arenda uchun yopiq.')
         }

         const now = new Date()
         const conflicting = await tx.rental.findFirst({
            where: {
               productId,
               status: { notIn: ['CANCELLED', 'RETURNED'] },
               startDate: { lte: endDate },
               endDate: { gte: startDate },
               OR: [
                  { paymentStatus: 'PAID' },
                  { paymentStatus: 'AWAITING_CASH_PAYMENT' },
                  {
                     paymentStatus: { in: ['AWAITING_PAYMENT', 'PROCESSING'] },
                     OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                  },
               ],
            },
            select: {
               id: true,
               startDate: true,
               endDate: true,
            },
         })

         if (conflicting) {
            throw new RentalServiceError(
               409,
               'Bu sanalarda mahsulot allaqachon band qilingan.',
               {
                  conflictingRange: {
                     startDate: conflicting.startDate,
                     endDate: conflicting.endDate,
                  },
               }
            )
         }

         const basePrice = Number(product.price) || 0
         const discount = Number(product.discount) || 0
         const dailyPrice = Math.max(0, discount > 0 && discount < basePrice ? basePrice - discount : basePrice)
         const deposit =
            product.deposit && Number(product.deposit) > 0
               ? Number(product.deposit)
               : Math.max(30, Math.round(dailyPrice * 0.5))
         const totalAmount = days * dailyPrice + deposit
         const paidAmountUzs = toUzsAmount(totalAmount)

         const ownerId = product.ownerId || catalogProduct?.ownerId || null
         const commissionRate = await getSellerCommissionRateAsync(ownerId)
         const { commissionAmount, sellerPayout } = calculateCommissionAndPayout(
            totalAmount,
            deposit,
            commissionRate
         )

         const created = await tx.rental.create({
            data: {
               userId,
               productId: product.id,
               ownerId,
               productTitle: product.title,
               productImage: Array.isArray(product.images) ? product.images[0] || '' : '',
               customerName,
               customerEmail,
               customerPhone,
               startDate,
               endDate,
               days,
               dailyPrice,
               deposit,
               totalAmount,
               commissionRate,
               commissionAmount,
               sellerPayout,
               status: 'PENDING',
               isDepositRefunded: false,
               paymentMethod,
               paymentStatus,
               paymentProvider,
               transactionId: txId,
               paidAmountUzs,
               expiresAt,
            },
         })

         return created
      },
      {
         isolationLevel: 'Serializable',
         maxWait: 5000,
         timeout: 10000,
      }
   )
}
