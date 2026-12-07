import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin } from '@/lib/users-store'
import {
   RentalServiceError,
   assertDatabaseReady,
   createRentalTransactional,
   getBookedRangesForProduct,
   normalizePaymentMethod,
} from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
   try {
      const { searchParams } = new URL(request.url)
      const productId = searchParams.get('productId')

      // Public availability endpoint: returns ONLY non-PII date ranges
      if (productId) {
         assertDatabaseReady()
         const bookedRanges = await getBookedRangesForProduct(productId)
         return NextResponse.json({
            productId,
            bookedRanges,
         })
      }

      // All other rental queries require authentication
      const { user, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      assertDatabaseReady()

      const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
      const statusFilter = searchParams.get('status') || undefined
      const paymentStatusFilter = searchParams.get('paymentStatus') || undefined

      if (isAdmin) {
         const rentals = await prisma.rental.findMany({
            where: {
               ...(statusFilter ? { status: statusFilter } : {}),
               ...(paymentStatusFilter ? { paymentStatus: paymentStatusFilter } : {}),
            },
            orderBy: { createdAt: 'desc' },
         })
         return NextResponse.json(rentals)
      }

      // Non-admin user: strictly scoped to authenticated owner
      const ownerFilters: any[] = [{ userId: user.id }]
      if (user.email) {
         ownerFilters.push({
            customerEmail: { equals: user.email, mode: 'insensitive' },
         })
      }
      if (user.phone) {
         ownerFilters.push({ customerPhone: user.phone })
      }

      const myRentals = await prisma.rental.findMany({
         where: {
            OR: ownerFilters,
            ...(statusFilter ? { status: statusFilter } : {}),
         },
         orderBy: { createdAt: 'desc' },
      })

      return NextResponse.json(myRentals)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json(
            { error: error.message, ...(error.details || {}) },
            { status: error.status }
         )
      }
      console.error('[Rentals GET error]', error)
      return NextResponse.json(
         { error: 'Arenda ma’lumotlarini bazadan olishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}

export async function POST(request: NextRequest) {
   const originError = verifyOriginForMutation(request)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(request)
   if (errorResponse) return errorResponse

   try {
      const body = await request.json().catch(() => ({}))
      const {
         productId,
         startDate,
         endDate,
         customerName,
         customerPhone,
         customerEmail,
         paymentMethod,
      } = body

      const normalizedMethod = normalizePaymentMethod(paymentMethod)
      const resolvedName =
         (typeof customerName === 'string' && customerName.trim()) ||
         user.name ||
         'Mijoz'
      const resolvedEmail =
         (typeof customerEmail === 'string' && customerEmail.trim()) ||
         user.email ||
         ''
      const resolvedPhone =
         (typeof customerPhone === 'string' && customerPhone.trim()) ||
         user.phone ||
         ''

      if (!resolvedPhone) {
         return NextResponse.json(
            { error: 'Aloqa uchun telefon raqamingizni kiriting.' },
            { status: 400 }
         )
      }

      const created = await createRentalTransactional({
         userId: user.id,
         productId: String(productId || '').trim(),
         startDate: String(startDate || '').trim(),
         endDate: String(endDate || '').trim(),
         customerName: resolvedName,
         customerEmail: resolvedEmail,
         customerPhone: resolvedPhone,
         paymentMethod: normalizedMethod,
      })

      return NextResponse.json(created, { status: 201 })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json(
            { error: error.message, ...(error.details || {}) },
            { status: error.status }
         )
      }
      console.error('[Rentals POST error]', error)
      return NextResponse.json(
         { error: 'Arenda buyurtmasini yaratishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
