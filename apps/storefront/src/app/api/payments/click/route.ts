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

      const merchantId = process.env.CLICK_MERCHANT_ID?.trim()
      const serviceId = process.env.CLICK_SERVICE_ID?.trim()
      if (!merchantId || !serviceId) {
         return NextResponse.json(
            {
               error: 'CLICK sozlamalari (CLICK_MERCHANT_ID, CLICK_SERVICE_ID) kiritilmagan. Server sozlamalarida kiriting yoki "Naqd pul" usulini tanlang.',
               code: 'PROVIDER_NOT_CONFIGURED',
               provider: 'click',
            },
            { status: 503 }
         )
      }

      const body = await req.json().catch(() => ({}))
      const rentalId = typeof body?.rentalId === 'string' ? body.rentalId.trim() : ''

      if (!rentalId) {
         return NextResponse.json(
            { error: 'CLICK to‘lovi uchun arenda buyurtma ID si (rentalId) kerak.' },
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

      const baseOrigin =
         process.env.NEXT_PUBLIC_APP_URL?.trim() ||
         `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000'}`
      const returnUrl = `${baseOrigin.replace(/\/$/, '')}/my-rentals?rentalId=${encodeURIComponent(rental.id)}`

      const params = new URLSearchParams({
         service_id: serviceId,
         merchant_id: merchantId,
         amount: String(amountUzs),
         transaction_param: rental.id,
         return_url: returnUrl,
      })

      const checkoutUrl = `https://my.click.uz/services/pay?${params.toString()}`

      await prisma.rental.update({
         where: { id: rental.id },
         data: {
            paymentMethod: 'click',
            paymentProvider: 'CLICK',
            paymentStatus: 'AWAITING_PAYMENT',
            paidAmountUzs: amountUzs,
            paymeReceiptUrl: checkoutUrl,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
         },
      })

      return NextResponse.json({
         status: 'awaiting_payment',
         provider: 'click',
         paymentStatus: 'AWAITING_PAYMENT',
         rentalId: rental.id,
         checkoutUrl,
         amountUzs,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Click Checkout Error]', error)
      return NextResponse.json(
         { error: 'CLICK to‘lov havolasini yaratishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
