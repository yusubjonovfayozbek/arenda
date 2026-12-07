import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import {
   getSellerByUser,
   isApprovedSeller,
   submitSellerApplication,
} from '@/lib/seller-store'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse || !user) return errorResponse!

   let dbSellerProfile = null
   if (isDatabaseConfigured()) {
      try {
         dbSellerProfile = await prisma.sellerProfile.findUnique({
            where: { userId: user.id },
         })
      } catch {
         // Non-fatal fallback to store record when DB is migrating
      }
   }

   const storeProfile = getSellerByUser(user)
   const sellerProfile = dbSellerProfile || storeProfile || null

   return NextResponse.json({
      status: 'success',
      isSeller: sellerProfile?.status === 'APPROVED' || isApprovedSeller(user),
      sellerProfile,
   })
}

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse || !user) return errorResponse!

   try {
      const body = await req.json().catch(() => ({}))

      // Strict field allowlisting: never trust client-supplied status, role, userId, or commissionRate
      const shopName = typeof body.shopName === 'string' ? body.shopName.trim().slice(0, 120) : ''
      const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : (user.phone || '').trim()
      const region = typeof body.region === 'string' ? body.region.trim().slice(0, 100) : ''
      const fullName =
         typeof body.fullName === 'string' && body.fullName.trim()
            ? body.fullName.trim().slice(0, 120)
            : (user.name || '').trim()
      const address = typeof body.address === 'string' ? body.address.trim().slice(0, 200) : ''
      const categoryFocus =
         typeof body.categoryFocus === 'string' ? body.categoryFocus.trim().slice(0, 120) : ''
      const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 500) : ''
      const documentId =
         typeof body.documentId === 'string' && body.documentId.trim()
            ? body.documentId.trim().slice(0, 80)
            : undefined

      if (shopName.length < 2) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, do‘kon nomini kiriting (kamida 2 ta belgi).' },
            { status: 400 }
         )
      }
      if (phone.length < 7) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, bog‘lanish uchun telefon raqamingizni kiriting.' },
            { status: 400 }
         )
      }
      if (!region) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, hududingizni tanlang.' },
            { status: 400 }
         )
      }

      const existing = getSellerByUser(user)
      if (existing?.status === 'APPROVED') {
         return NextResponse.json({
            status: 'success',
            message: 'Siz allaqachon tasdiqlangan ijarachisiz.',
            sellerProfile: existing,
         })
      }

      const sellerProfile = await submitSellerApplication(user, {
         fullName: fullName || shopName,
         shopName,
         phone,
         region,
         address,
         bio,
         categoryFocus: categoryFocus || 'Umumiy ijaralar',
         documentId,
      })

      return NextResponse.json(
         {
            status: 'success',
            message: 'Ijarachi ma’lumotlaringiz saqlandi va admin tekshiruviga yuborildi.',
            sellerProfile,
         },
         { status: existing ? 200 : 201 }
      )
   } catch (error: any) {
      console.error('[SELLER_PROFILE_POST]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Ma’lumotlarni saqlashda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
