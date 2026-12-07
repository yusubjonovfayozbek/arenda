import { NextRequest, NextResponse } from 'next/server'
import { requireSeller } from '@/lib/server-auth'
import {
   getMarketplaceSettingsAsync,
   updateSellerShopProfile,
} from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { user, sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   const settings = await getMarketplaceSettingsAsync()

   return NextResponse.json({
      status: 'success',
      profile: sellerProfile || {
         id: `admin_${user.id}`,
         userId: user.id,
         email: user.email,
         phone: user.phone || '',
         fullName: user.name,
         shopName: `${user.name} (Admin)`,
         region: 'Toshkent',
         address: '',
         bio: 'Administrator profili',
         categoryFocus: 'Barchasi',
         status: 'APPROVED',
         commissionRate: settings.defaultCommissionRate,
      },
      isAdmin,
      settings,
   })
}

export async function PATCH(req: NextRequest) {
   const { sellerProfile, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   if (!sellerProfile) {
      return NextResponse.json(
         { status: 'error', error: 'Ijarachi profili topilmadi.' },
         { status: 404 }
      )
   }

   try {
      const body = await req.json().catch(() => ({}))
      // Only allow safe profile fields (never status, commissionRate, userId)
      const updated = await updateSellerShopProfile(sellerProfile.id, {
         shopName: body.shopName,
         fullName: body.fullName,
         phone: body.phone,
         region: body.region,
         address: body.address,
         bio: body.bio,
         categoryFocus: body.categoryFocus,
         avatar: body.avatar,
      })

      if (!updated) {
         return NextResponse.json(
            { status: 'error', error: 'Do‘kon profili yangilanmadi.' },
            { status: 404 }
         )
      }

      return NextResponse.json({
         status: 'success',
         message: 'Do‘kon ma’lumotlari saqlandi.',
         profile: updated,
      })
   } catch (error: any) {
      console.error('[SELLER_PROFILE_PATCH]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Profilni yangilashda xatolik.' },
         { status: 500 }
      )
   }
}
