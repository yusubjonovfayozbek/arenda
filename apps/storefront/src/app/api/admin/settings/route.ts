import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/server-auth'
import {
   getMarketplaceSettingsAsync,
   updateMarketplaceSettings,
} from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   return NextResponse.json({
      status: 'success',
      settings: await getMarketplaceSettingsAsync(),
   })
}

export async function PATCH(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const rate =
         body.defaultCommissionRate !== undefined
            ? Number(body.defaultCommissionRate)
            : undefined

      if (rate !== undefined && (!Number.isFinite(rate) || rate < 0 || rate > 50)) {
         return NextResponse.json(
            { status: 'error', error: 'Komissiya foizi 0% dan 50% gacha bo‘lishi kerak.' },
            { status: 400 }
         )
      }

      const settings = await updateMarketplaceSettings({
         defaultCommissionRate: rate,
         autoApproveProducts:
            typeof body.autoApproveProducts === 'boolean'
               ? body.autoApproveProducts
               : undefined,
      })

      return NextResponse.json({
         status: 'success',
         message: 'Platforma sozlamalari saqlandi.',
         settings,
      })
   } catch (error: any) {
      console.error('[ADMIN_SETTINGS_PATCH]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Sozlamalarni saqlashda xatolik.' },
         { status: 500 }
      )
   }
}
