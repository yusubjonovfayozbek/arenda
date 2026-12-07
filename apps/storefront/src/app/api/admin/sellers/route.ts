import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/server-auth'
import {
   getAllSellersAsync,
   getMarketplaceSettingsAsync,
   reviewSellerApplication,
   type SellerStatus,
} from '@/lib/seller-store'
import { getAllProducts } from '@/lib/products-store'

export const dynamic = 'force-dynamic'

const VALID_SELLER_STATUSES: SellerStatus[] = [
   'PENDING',
   'APPROVED',
   'REJECTED',
   'SUSPENDED',
]

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   const sellers = await getAllSellersAsync()
   const allProducts = getAllProducts()
   const settings = await getMarketplaceSettingsAsync()

   const enriched = sellers
      .map((s) => ({
         ...s,
         productCount: allProducts.filter((p) => p.ownerId === s.id).length,
      }))
      .sort((a, b) => {
         const order: Record<SellerStatus, number> = {
            PENDING: 0,
            APPROVED: 1,
            SUSPENDED: 2,
            REJECTED: 3,
         }
         return (order[a.status] ?? 9) - (order[b.status] ?? 9)
      })

   return NextResponse.json({
      status: 'success',
      sellers: enriched,
      counts: {
         total: enriched.length,
         pending: enriched.filter((s) => s.status === 'PENDING').length,
         approved: enriched.filter((s) => s.status === 'APPROVED').length,
         rejected: enriched.filter((s) => s.status === 'REJECTED').length,
         suspended: enriched.filter((s) => s.status === 'SUSPENDED').length,
      },
      settings,
   })
}

export async function PATCH(req: NextRequest) {
   const { user: adminUser, errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const sellerId = String(body.sellerId || '').trim()
      const status = body.status as SellerStatus | undefined
      const rejectionReason =
         typeof body.rejectionReason === 'string' ? body.rejectionReason.trim() : undefined
      const commissionRate =
         body.commissionRate !== undefined ? Number(body.commissionRate) : undefined

      if (!sellerId) {
         return NextResponse.json(
            { status: 'error', error: 'Ijarachi ID si ko‘rsatilmadi.' },
            { status: 400 }
         )
      }

      if (!status || !VALID_SELLER_STATUSES.includes(status)) {
         return NextResponse.json(
            { status: 'error', error: 'Noto‘g‘ri ijarachi holati.' },
            { status: 400 }
         )
      }

      if (
         commissionRate !== undefined &&
         (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 50)
      ) {
         return NextResponse.json(
            { status: 'error', error: 'Komissiya foizi 0 dan 50 gacha bo‘lishi kerak.' },
            { status: 400 }
         )
      }

      const updated = await reviewSellerApplication({
         sellerId,
         status,
         rejectionReason,
         commissionRate,
         adminIdentifier: adminUser.email || adminUser.name || 'admin',
      })

      if (!updated) {
         return NextResponse.json(
            { status: 'error', error: 'Ijarachi arizasi topilmadi.' },
            { status: 404 }
         )
      }

      return NextResponse.json({
         status: 'success',
         message:
            status === 'APPROVED'
               ? `"${updated.shopName}" ijarachi sifatida tasdiqlandi!`
               : status === 'REJECTED'
                 ? `"${updated.shopName}" arizasi rad etildi.`
                 : status === 'SUSPENDED'
                   ? `"${updated.shopName}" ijarachi akkaunti vaqtincha bloklandi.`
                   : 'Ijarachi holati yangilandi.',
         seller: updated,
      })
   } catch (error: any) {
      console.error('[ADMIN_SELLERS_PATCH]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Ijarachi holatini yangilashda xatolik.' },
         { status: 500 }
      )
   }
}
