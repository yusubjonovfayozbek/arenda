import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthenticatedUser, requireAdmin, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin, normalizeEmail } from '@/lib/users-store'
import { getAllRentals, updateRental, deleteRental } from '@/lib/rentals-store'

export const dynamic = 'force-dynamic'

export async function GET(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   try {
      let rental: any = null
      try {
         rental = await prisma.rental.findUnique({
            where: { id: params.rentalId },
         })
      } catch (dbErr) {
         console.warn('[Rental GET] Prisma lookup skipped:', dbErr)
      }

      if (!rental) {
         const rentals = getAllRentals()
         rental = rentals.find((r) => r.id === params.rentalId)
      }

      if (!rental) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      return NextResponse.json(rental)
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Arenda ma’lumotini olishda xatolik' },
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
      const caller = await getAuthenticatedUser(request)
      if (!caller) {
         return NextResponse.json(
            { error: 'Ushbu amal uchun tizimga kirish talab qilinadi' },
            { status: 401 }
         )
      }

      const existingRental = getAllRentals().find((r) => r.id === params.rentalId)
      const isAdmin = isUserAdmin(caller) || isUserSuperAdmin(caller)
      const isOwner =
         existingRental &&
         normalizeEmail(existingRental.customerEmail) === normalizeEmail(caller.email)

      const body = await request.json()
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
      } = body

      const isAdminOnlyMutation =
         status !== undefined ||
         typeof isDepositRefunded === 'boolean' ||
         handoverPhotos !== undefined ||
         handoverNotes !== undefined ||
         returnPhotos !== undefined ||
         returnNotes !== undefined ||
         depositRefundAmount !== undefined

      if (isAdminOnlyMutation && !isAdmin) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Ijara holati va zalogni faqat admin o‘zgartira oladi.' },
            { status: 403 }
         )
      }

      if (!isAdmin && !isOwner) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat o‘zingizning arendangizni tasdiqlay olasiz.' },
            { status: 403 }
         )
      }

      const updates: any = {}
      if (isAdmin && status) updates.status = status
      if (isAdmin && typeof isDepositRefunded === 'boolean') {
         updates.isDepositRefunded = isDepositRefunded
         if (isDepositRefunded) {
            updates.depositRefundedAt = new Date().toISOString()
         }
      }
      if (typeof renterAgreed === 'boolean') {
         updates.renterAgreed = renterAgreed
         updates.renterAgreedAt = new Date().toISOString()
      }
      if (agreementDetails) updates.agreementDetails = agreementDetails
      if (isAdmin && handoverPhotos) {
         updates.handoverPhotos = handoverPhotos
         updates.handedOverAt = new Date().toISOString()
      }
      if (isAdmin && handoverNotes !== undefined) updates.handoverNotes = handoverNotes

      if (isAdmin && returnPhotos) {
         updates.returnPhotos = returnPhotos
         updates.returnedAt = new Date().toISOString()
      }
      if (isAdmin && returnNotes !== undefined) updates.returnNotes = returnNotes
      if (isAdmin && depositRefundAmount !== undefined) updates.depositRefundAmount = depositRefundAmount

      const updated = updateRental(params.rentalId, updates)

      try {
         await prisma.rental.update({
            where: { id: params.rentalId },
            data: {
               ...(isAdmin && status ? { status } : {}),
               ...(isAdmin && typeof isDepositRefunded === 'boolean'
                  ? {
                       isDepositRefunded,
                       depositRefundedAt: isDepositRefunded ? new Date() : null,
                    }
                  : {}),
               ...(typeof renterAgreed === 'boolean'
                  ? {
                       renterAgreed,
                       renterAgreedAt: renterAgreed ? new Date() : null,
                    }
                  : {}),
               ...(isAdmin && handoverPhotos ? { handoverPhotos, handedOverAt: new Date() } : {}),
               ...(isAdmin && handoverNotes !== undefined ? { handoverNotes } : {}),
               ...(isAdmin && returnPhotos ? { returnPhotos, returnedAt: new Date() } : {}),
               ...(isAdmin && returnNotes !== undefined ? { returnNotes } : {}),
            },
         })
      } catch (dbErr) {
         console.warn('[Rental PATCH] Prisma DB update skipped:', dbErr)
      }

      if (!updated) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      return NextResponse.json(updated)
   } catch (error: any) {
      console.error('Rental PATCH error:', error)
      return NextResponse.json(
         { error: error?.message || 'Statusni yangilashda xatolik' },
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
      deleteRental(params.rentalId)

      try {
         await prisma.rental.delete({
            where: { id: params.rentalId },
         })
      } catch (dbErr) {
         console.warn('[Rental DELETE] Prisma delete skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Arenda buyurtmasi o‘chirildi',
         id: params.rentalId,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Arendani o‘chirishda xatolik' },
         { status: 500 }
      )
   }
}
