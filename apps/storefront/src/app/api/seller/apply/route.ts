import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import {
   getSellerByUserAsync,
   submitSellerApplication,
} from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse) return errorResponse

   try {
      const application = await getSellerByUserAsync(user)
      return NextResponse.json({
         status: 'success',
         isSeller: application?.status === 'APPROVED',
         application,
      })
   } catch (error: any) {
      console.error('[SELLER_APPLY_GET]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Arizani yuklashda xatolik.' },
         { status: 500 }
      )
   }
}

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const fullName = String(body.fullName || user.name || '').trim()
      const shopName = String(body.shopName || '').trim()
      const phone = String(body.phone || user.phone || '').trim()
      const region = String(body.region || '').trim()
      const address = String(body.address || '').trim()
      const bio = String(body.bio || '').trim()
      const categoryFocus = String(body.categoryFocus || '').trim()
      const documentId = body.documentId ? String(body.documentId).trim() : undefined

      if (fullName.length < 2) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, to‘liq ism-familiyangizni kiriting.' },
            { status: 400 }
         )
      }
      if (shopName.length < 2) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, do‘kon yoki brend nomini kiriting.' },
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

      const existing = await getSellerByUserAsync(user)
      if (existing?.status === 'APPROVED') {
         return NextResponse.json({
            status: 'success',
            message: 'Siz allaqachon tasdiqlangan ijarachisiz.',
            application: existing,
         })
      }

      // Never accept client-supplied status, role, or commissionRate
      const application = await submitSellerApplication(user, {
         fullName,
         shopName,
         phone,
         region,
         address,
         bio,
         categoryFocus: categoryFocus || 'Umumiy ijaralar',
         documentId,
      })

      return NextResponse.json({
         status: 'success',
         message: 'Arizangiz muvaffaqiyatli yuborildi! Admin tasdiqlashini kuting.',
         application,
      })
   } catch (error: any) {
      console.error('[SELLER_APPLY_POST]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Ariza yuborishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
