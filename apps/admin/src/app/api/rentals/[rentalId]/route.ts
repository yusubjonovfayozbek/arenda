import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function requireAdminOwner(req: NextRequest) {
   const userId = req.headers.get('X-USER-ID')
   if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
   }
   if (!isDatabaseConfigured()) {
      return NextResponse.json(
         { error: 'PostgreSQL DATABASE_URL is not configured' },
         { status: 503 }
      )
   }
   const owner = await prisma.owner.findUnique({ where: { id: userId } })
   if (!owner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
   }
   return null
}

export async function PATCH(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const authError = await requireAdminOwner(request)
   if (authError) return authError

   try {
      const body = await request.json().catch(() => ({}))
      const { status, isDepositRefunded, paymentStatus } = body

      const existing = await prisma.rental.findUnique({
         where: { id: params.rentalId },
      })
      if (!existing) {
         return NextResponse.json({ error: 'Rental topilmadi' }, { status: 404 })
      }

      const data: Record<string, any> = {}
      if (status) data.status = status
      if (typeof isDepositRefunded === 'boolean') {
         data.isDepositRefunded = isDepositRefunded
         data.depositRefundedAt = isDepositRefunded ? new Date() : null
      }
      if (paymentStatus) {
         data.paymentStatus = paymentStatus
         if (paymentStatus === 'PAID') {
            data.paidAt = existing.paidAt || new Date()
            data.expiresAt = null
         }
      }

      const updated = await prisma.rental.update({
         where: { id: params.rentalId },
         data,
      })

      return NextResponse.json(updated)
   } catch (error) {
      console.error('Admin Rental PATCH error:', error)
      return NextResponse.json(
         { error: 'Statusni yangilashda xatolik' },
         { status: 500 }
      )
   }
}
