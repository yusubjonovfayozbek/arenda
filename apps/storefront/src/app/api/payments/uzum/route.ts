import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import {
   RentalServiceError,
   assertDatabaseReady,
   toUzsAmount,
} from '@/lib/rental-service'
import { isUserAdmin, isUserSuperAdmin, normalizeEmail } from '@/lib/users-store'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse) return errorResponse

   try {
      assertDatabaseReady()

      const serviceId = process.env.UZUM_SERVICE_ID?.trim()
      if (!serviceId) {
         return NextResponse.json(
            {
               error: 'Uzum Bank sozlamasi (UZUM_SERVICE_ID) kiritilmagan. Server sozlamalarida kiriting yoki "Naqd pul" usulini tanlang.',
               code: 'PROVIDER_NOT_CONFIGURED',
               provider: 'uzum',
            },
            { status: 503 }
         )
      }

      const body = await req.json().catch(() => ({}))
      const rentalId = typeof body?.rentalId === 'string' ? body.rentalId.trim() : ''

      if (!rentalId) {
         return NextResponse.json(
            { error: 'Uzum Bank to‘lovi uchun arenda buyurtma ID si (rentalId) kerak.' },
            { status: 400 }
         )
      }

      const rental = await prisma.rental.findUnique({ where: { id: rentalId } })
      if (!rental) {
         return NextResponse.json({ error: 'Arenda buyurtmasi topilmadi.' }, { status: 404 })
      }

      const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
      const isOwner =
         rental.userId === user.id ||
         (user.email &&
            rental.customerEmail &&
            normalizeEmail(rental.customerEmail) === normalizeEmail(user.email))

      if (!isAdmin && !isOwner) {
         return NextResponse.json({ error: 'Ruxsat berilmagan.' }, { status: 403 })
      }

      if (rental.paymentStatus === 'PAID') {
         return NextResponse.json(
            { error: 'Ushbu arenda buyurtmasi allaqachon to‘langan.' },
            { status: 409 }
         )
      }

      const amountUzs =
         rental.paidAmountUzs && rental.paidAmountUzs > 0
            ? Math.round(rental.paidAmountUzs)
            : toUzsAmount(rental.totalAmount)
      const amountInTiyin = amountUzs * 100

      const params = new URLSearchParams({
         serviceId,
         orderId: rental.id,
         amount: String(amountInTiyin),
      })
      const checkoutUrl = `https://www.apelsin.uz/open-service?${params.toString()}`

      await prisma.rental.update({
         where: { id: rental.id },
         data: {
            paymentMethod: 'uzum',
            paymentProvider: 'UZUM',
            paymentStatus: 'AWAITING_PAYMENT',
            paidAmountUzs: amountUzs,
            paymeReceiptUrl: checkoutUrl,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
         },
      })

      return NextResponse.json({
         status: 'awaiting_payment',
         provider: 'uzum',
         paymentStatus: 'AWAITING_PAYMENT',
         rentalId: rental.id,
         checkoutUrl,
         amountUzs,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Uzum Checkout Error]', error)
      return NextResponse.json(
         { error: 'Uzum Bank to‘lov havolasini yaratishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
