import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAdmin, requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin, normalizeEmail } from '@/lib/users-store'
import { RentalServiceError, assertDatabaseReady } from '@/lib/rental-service'
import type { PaymentStatusType, RentalStatusType } from '@/types/rental'

export const dynamic = 'force-dynamic'

const VALID_RENTAL_STATUSES: RentalStatusType[] = [
   'PENDING',
   'ACTIVE',
   'RETURNED',
   'CANCELLED',
]

const VALID_ADMIN_PAYMENT_STATUSES: PaymentStatusType[] = [
   'AWAITING_PAYMENT',
   'AWAITING_CASH_PAYMENT',
   'PROCESSING',
   'PAID',
   'FAILED',
   'CANCELLED',
   'REFUNDED',
]

function isRentalOwner(rental: any, user: any): boolean {
   if (!rental || !user) return false
   if (rental.userId && rental.userId === user.id) return true
   if (
      user.email &&
      rental.customerEmail &&
      normalizeEmail(rental.customerEmail) === normalizeEmail(user.email)
   ) {
      return true
   }
   return false
}

export async function GET(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   try {
      assertDatabaseReady()

      const { user, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      const rental = await prisma.rental.findUnique({
         where: { id: params.rentalId },
      })

      if (!rental) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
      if (!isAdmin && !isRentalOwner(rental, user)) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Ushbu arendani ko‘rish huquqingiz yo‘q.' },
            { status: 403 }
         )
      }

      return NextResponse.json(rental)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Rental GET error]', error)
      return NextResponse.json(
         { error: 'Arenda ma’lumotini olishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function PATCH(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const originError = verifyOriginForMutation(request)
   if (originError) return originError

   try {
      assertDatabaseReady()

      const { user: caller, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      const existingRental = await prisma.rental.findUnique({
         where: { id: params.rentalId },
      })

      if (!existingRental) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      const isAdmin = isUserAdmin(caller) || isUserSuperAdmin(caller)
      const isOwner = isRentalOwner(existingRental, caller)

      const body = await request.json().catch(() => ({}))
      const {
         status,
         isDepositRefunded,
         renterAgreed,
         agreementDetails,
         handoverPhotos,
         handoverNotes,
         returnPhotos,
         returnNotes,
         depositRefundAmount,
         lateFee,
         paymentStatus,
      } = body

      const isAdminOnlyMutation =
         status !== undefined ||
         paymentStatus !== undefined ||
         typeof isDepositRefunded === 'boolean' ||
         handoverPhotos !== undefined ||
         handoverNotes !== undefined ||
         returnPhotos !== undefined ||
         returnNotes !== undefined ||
         depositRefundAmount !== undefined ||
         lateFee !== undefined

      if (isAdminOnlyMutation && !isAdmin) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Ijara holati, to‘lov va zalogni faqat admin o‘zgartira oladi.' },
            { status: 403 }
         )
      }

      if (!isAdmin && !isOwner) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat o‘zingizning arendangizni tasdiqlay olasiz.' },
            { status: 403 }
         )
      }

      if (status !== undefined && !VALID_RENTAL_STATUSES.includes(status)) {
         return NextResponse.json({ error: 'Noto‘g‘ri arenda holati.' }, { status: 400 })
      }

      if (
         paymentStatus !== undefined &&
         !VALID_ADMIN_PAYMENT_STATUSES.includes(paymentStatus)
      ) {
         return NextResponse.json({ error: 'Noto‘g‘ri to‘lov holati.' }, { status: 400 })
      }

      const data: Record<string, any> = {}
      if (isAdmin && status) data.status = status
      if (isAdmin && typeof isDepositRefunded === 'boolean') {
         data.isDepositRefunded = isDepositRefunded
         data.depositRefundedAt = isDepositRefunded ? new Date() : null
      }
      if (isAdmin && depositRefundAmount !== undefined) {
         const parsedAmount = Number(depositRefundAmount)
         if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
            return NextResponse.json({ error: 'Noto‘g‘ri zalog qaytarish summasi.' }, { status: 400 })
         }
         data.depositRefundAmount = parsedAmount
      }
      if (isAdmin && lateFee !== undefined) {
         const parsedLateFee = Number(lateFee)
         if (!Number.isFinite(parsedLateFee) || parsedLateFee < 0) {
            return NextResponse.json({ error: 'Noto‘g‘ri kechikish jarimasi summasi.' }, { status: 400 })
         }
         data.lateFee = parsedLateFee
      }
      if (isAdmin && paymentStatus) {
         data.paymentStatus = paymentStatus
         if (paymentStatus === 'PAID') {
            data.paidAt = existingRental.paidAt || new Date()
            data.expiresAt = null
         }
      }
      if (typeof renterAgreed === 'boolean') {
         data.renterAgreed = renterAgreed
         data.renterAgreedAt = renterAgreed ? new Date() : null
      }
      if (agreementDetails !== undefined) {
         data.agreementDetails = agreementDetails
      }
      if (isAdmin && Array.isArray(handoverPhotos)) {
         data.handoverPhotos = handoverPhotos.filter((p: unknown) => typeof p === 'string')
         data.handedOverAt = new Date()
      }
      if (isAdmin && handoverNotes !== undefined) {
         data.handoverNotes = typeof handoverNotes === 'string' ? handoverNotes : null
      }
      if (isAdmin && Array.isArray(returnPhotos)) {
         data.returnPhotos = returnPhotos.filter((p: unknown) => typeof p === 'string')
         data.returnedAt = new Date()
      }
      if (isAdmin && returnNotes !== undefined) {
         data.returnNotes = typeof returnNotes === 'string' ? returnNotes : null
      }

      const updated = await prisma.rental.update({
         where: { id: params.rentalId },
         data,
      })

      return NextResponse.json(updated)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Rental PATCH error]', error)
      return NextResponse.json(
         { error: 'Arenda holatini yangilashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function DELETE(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const { errorResponse } = await requireAdmin(request)
   if (errorResponse) return errorResponse

   try {
      assertDatabaseReady()

      await prisma.rental.delete({
         where: { id: params.rentalId },
      })

      return NextResponse.json({
         status: 'success',
         message: 'Arenda buyurtmasi o‘chirildi',
         id: params.rentalId,
      })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      if (error?.code === 'P2025') {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }
      console.error('[Rental DELETE error]', error)
      return NextResponse.json(
         { error: 'Arendani o‘chirishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
