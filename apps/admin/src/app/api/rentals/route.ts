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

export async function GET(req: NextRequest) {
   const authError = await requireAdminOwner(req)
   if (authError) return authError

   try {
      const rentals = await prisma.rental.findMany({
         orderBy: { createdAt: 'desc' },
      })
      return NextResponse.json(rentals)
   } catch (error) {
      console.error('[Admin Rentals GET]', error)
      return NextResponse.json(
         { error: 'Arendalarni yuklashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
