import { NextResponse } from 'next/server'
import { getAllRentals, updateRental } from '@/lib/rentals-store'

export async function PATCH(
   request: Request,
   { params }: { params: { rentalId: string } }
) {
   try {
      const body = await request.json()
      const { status, isDepositRefunded } = body

      const updates: any = {}
      if (status) {
         updates.status = status
      }
      if (typeof isDepositRefunded === 'boolean') {
         updates.isDepositRefunded = isDepositRefunded
         if (isDepositRefunded) {
            updates.depositRefundedAt = new Date().toISOString()
         }
      }

      const updated = updateRental(params.rentalId, updates)
      if (!updated) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      return NextResponse.json(updated)
   } catch (error) {
      console.error('Admin Rental PATCH error:', error)
      return NextResponse.json(
         { error: 'Statusni yangilashda xatolik' },
         { status: 500 }
      )
   }
}
