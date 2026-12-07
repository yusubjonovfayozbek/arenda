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

      const merchantId = process.env.PAYME_MERCHANT_ID?.trim()
      const body = await req.json().catch(() => ({}))
      const rentalId = typeof body?.rentalId === 'string' ? body.rentalId.trim() : ''
      const action = typeof body?.action === 'string' ? body.action.trim() : ''

      if (!rentalId) {
         return NextResponse.json(
            { error: 'Payme to‘lovi uchun arenda buyurtma ID si (rentalId) kerak.' },
            { status: 400 }
         )
      }

      if (merchantId && action === 'confirm_demo_payment') {
         return NextResponse.json(
            { error: 'Jonli Payme merchant sozlanganda demo tasdiqlash o‘chirilgan.' },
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

      // Live Payme Checkout mode when PAYME_MERCHANT_ID is configured
      if (merchantId) {
         const amountInTiyin = amountUzs * 100
         const baseOrigin =
            process.env.NEXT_PUBLIC_APP_URL?.trim() ||
            `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000'}`
         const returnUrl = `${baseOrigin.replace(/\/$/, '')}/my-rentals?rentalId=${encodeURIComponent(rental.id)}`

         const rawParams = `m=${merchantId};ac.rental_id=${rental.id};a=${amountInTiyin};c=${returnUrl}`
         const base64Params = Buffer.from(rawParams).toString('base64')
         const checkoutUrl = `https://checkout.paycom.uz/${base64Params}`

         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'payme',
               paymentProvider: 'PAYME',
               paymentStatus: 'AWAITING_PAYMENT',
               paidAmountUzs: amountUzs,
               paymeReceiptUrl: checkoutUrl,
               expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
         })

         return NextResponse.json({
            status: 'awaiting_payment',
            mode: 'live',
            provider: 'payme',
            paymentStatus: 'AWAITING_PAYMENT',
            rentalId: rental.id,
            checkoutUrl,
            amountUzs,
         })
      }

      // Demo mode when live Payme credentials are not configured
      if (action === 'confirm_demo_payment') {
         const updated = await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'payme',
               paymentProvider: 'PAYME_DEMO',
               paymentStatus: 'PAID',
               paidAmountUzs: amountUzs,
               paidAt: new Date(),
               expiresAt: null,
               paymentMetadata: {
                  demo: true,
                  provider: 'payme',
                  confirmedByUserId: user.id,
                  confirmedAt: new Date().toISOString(),
               },
            },
         })

         return NextResponse.json({
            status: 'paid',
            mode: 'demo',
            provider: 'payme',
            paymentStatus: 'PAID',
            rentalId: updated.id,
            transactionId: updated.transactionId,
            amountUzs,
         })
      }

      await prisma.rental.update({
         where: { id: rental.id },
         data: {
            paymentMethod: 'payme',
            paymentProvider: 'PAYME_DEMO',
            paymentStatus: 'AWAITING_PAYMENT',
            paidAmountUzs: amountUzs,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
         },
      })

      return NextResponse.json({
         status: 'demo_ready',
         mode: 'demo',
         provider: 'payme',
         paymentStatus: 'AWAITING_PAYMENT',
         rentalId: rental.id,
         transactionId: rental.transactionId,
         amountUzs,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Payme Checkout Error]', error)
      return NextResponse.json(
         { error: 'Payme to‘lovini rasmiylashtirishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
