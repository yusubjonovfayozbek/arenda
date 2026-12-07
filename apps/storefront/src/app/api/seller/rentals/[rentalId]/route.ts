import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireSeller } from '@/lib/server-auth'
import { assertDatabaseReady, RentalServiceError } from '@/lib/rental-service'
import { getProductById } from '@/lib/products-store'
import type { RentalStatusType } from '@/types/rental'

export const dynamic = 'force-dynamic'

const SELLER_ALLOWED_STATUSES: RentalStatusType[] = ['ACTIVE', 'RETURNED', 'CANCELLED']

export async function PATCH(
   req: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const { sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   try {
      assertDatabaseReady()

      const existing = await prisma.rental.findUnique({
         where: { id: params.rentalId },
      })

      if (!existing) {
         return NextResponse.json(
            { status: 'error', error: 'Buyurtma topilmadi.' },
            { status: 404 }
         )
      }

      const product = getProductById(existing.productId)
      const ownsRental =
         isAdmin ||
         Boolean(
            sellerProfile &&
               (existing.ownerId === sellerProfile.id ||
                  product?.ownerId === sellerProfile.id)
         )

      if (!ownsRental) {
         return NextResponse.json(
            { status: 'error', error: 'Ruxsat berilmagan. Bu buyurtma sizning mahsulotingizga tegishli emas.' },
            { status: 403 }
         )
      }

      const body = await req.json().catch(() => ({}))
      const data: Record<string, any> = {}

      if (body.status !== undefined) {
         if (!SELLER_ALLOWED_STATUSES.includes(body.status)) {
            return NextResponse.json(
               { status: 'error', error: 'Noto‘g‘ri buyurtma holati.' },
               { status: 400 }
            )
         }
         data.status = body.status
         if (body.status === 'ACTIVE' && !existing.handedOverAt) {
            data.handedOverAt = new Date()
         }
         if (body.status === 'RETURNED' && !existing.returnedAt) {
            data.returnedAt = new Date()
         }
      }

      if (typeof body.handoverNotes === 'string') {
         data.handoverNotes = body.handoverNotes.trim() || null
      }
      if (typeof body.returnNotes === 'string') {
         data.returnNotes = body.returnNotes.trim() || null
      }

      if (body.lateFee !== undefined) {
         const parsedLate = Number(body.lateFee)
         if (!Number.isFinite(parsedLate) || parsedLate < 0) {
            return NextResponse.json(
               { status: 'error', error: 'Noto‘g‘ri kechikish jarimasi summasi.' },
               { status: 400 }
            )
         }
         data.lateFee = parsedLate
      }

      if (typeof body.isDepositRefunded === 'boolean') {
         data.isDepositRefunded = body.isDepositRefunded
         data.depositRefundedAt = body.isDepositRefunded ? new Date() : null
      }

      if (body.depositRefundAmount !== undefined) {
         const parsedRefund = Number(body.depositRefundAmount)
         if (!Number.isFinite(parsedRefund) || parsedRefund < 0) {
            return NextResponse.json(
               { status: 'error', error: 'Noto‘g‘ri zalog qaytarish summasi.' },
               { status: 400 }
            )
         }
         data.depositRefundAmount = parsedRefund
      }

      // Only allow seller to confirm cash payment when payment method is cash
      if (body.confirmCashPayment === true && existing.paymentMethod === 'cash') {
         data.paymentStatus = 'PAID'
         data.paidAt = existing.paidAt || new Date()
         data.expiresAt = null
      }

      const updated = await prisma.rental.update({
         where: { id: params.rentalId },
         data,
      })

      return NextResponse.json({
         status: 'success',
         message: 'Buyurtma holati yangilandi.',
         rental: updated,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json(
            { status: 'error', error: error.message },
            { status: error.status }
         )
      }
      console.error('[SELLER_RENTAL_PATCH]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Buyurtmani yangilashda xatolik.' },
         { status: 500 }
      )
   }
}
