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
      const isLiveConfigured = Boolean(merchantId && serviceId)

      const body = await req.json().catch(() => ({}))
      const rentalId = typeof body?.rentalId === 'string' ? body.rentalId.trim() : ''
      const action = typeof body?.action === 'string' ? body.action.trim() : ''

      if (!rentalId) {
         return NextResponse.json(
            { error: 'CLICK to‘lovi uchun arenda buyurtma ID si (rentalId) kerak.' },
            { status: 400 }
         )
      }

      if (isLiveConfigured && action === 'confirm_demo_payment') {
         return NextResponse.json(
            { error: 'Jonli CLICK merchant sozlanganda demo tasdiqlash o‘chirilgan.' },
            { status: 403 }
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

      if (isLiveConfigured && merchantId && serviceId) {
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
            mode: 'live',
            provider: 'click',
            paymentStatus: 'AWAITING_PAYMENT',
            rentalId: rental.id,
            checkoutUrl,
            amountUzs,
         })
      }

      if (action === 'confirm_demo_payment') {
         const updated = await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'click',
               paymentProvider: 'CLICK_DEMO',
               paymentStatus: 'PAID',
               paidAmountUzs: amountUzs,
               paidAt: new Date(),
               expiresAt: null,
               paymentMetadata: {
                  demo: true,
                  provider: 'click',
                  confirmedByUserId: user.id,
                  confirmedAt: new Date().toISOString(),
               },
            },
         })

         return NextResponse.json({
            status: 'paid',
            mode: 'demo',
            provider: 'click',
            paymentStatus: 'PAID',
            rentalId: updated.id,
            transactionId: updated.transactionId,
            amountUzs,
         })
      }

      await prisma.rental.update({
         where: { id: rental.id },
         data: {
            paymentMethod: 'click',
            paymentProvider: 'CLICK_DEMO',
            paymentStatus: 'AWAITING_PAYMENT',
            paidAmountUzs: amountUzs,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
         },
      })

      return NextResponse.json({
         status: 'demo_ready',
         mode: 'demo',
         provider: 'click',
         paymentStatus: 'AWAITING_PAYMENT',
         rentalId: rental.id,
         transactionId: rental.transactionId,
         amountUzs,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Click Checkout Error]', error)
      return NextResponse.json(
         { error: 'CLICK to‘lovini rasmiylashtirishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
