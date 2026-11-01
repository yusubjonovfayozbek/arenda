import { NextResponse } from 'next/server'
import { getAllRentals, updateRental } from '@/lib/rentals-store'

export async function GET(
   request: Request,
   { params }: { params: { rentalId: string } }
) {
   const rentals = getAllRentals()
   const rental = rentals.find((r) => r.id === params.rentalId)
   if (!rental) {
      return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
   }
   return NextResponse.json(rental)
}

export async function PATCH(
   request: Request,
   { params }: { params: { rentalId: string } }
) {
   try {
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

      const updates: any = {}
      if (status) updates.status = status
      if (typeof isDepositRefunded === 'boolean') {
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
      if (handoverPhotos) {
         updates.handoverPhotos = handoverPhotos
         updates.handedOverAt = new Date().toISOString()
      }
      if (handoverNotes !== undefined) updates.handoverNotes = handoverNotes

      if (returnPhotos) {
         updates.returnPhotos = returnPhotos
         updates.returnedAt = new Date().toISOString()
      }
      if (returnNotes !== undefined) updates.returnNotes = returnNotes
      if (depositRefundAmount !== undefined) updates.depositRefundAmount = depositRefundAmount

      const updated = updateRental(params.rentalId, updates)
      if (!updated) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      return NextResponse.json(updated)
   } catch (error) {
      console.error('Rental PATCH error:', error)
      return NextResponse.json(
         { error: 'Statusni yangilashda xatolik' },
         { status: 500 }
      )
   }
}
