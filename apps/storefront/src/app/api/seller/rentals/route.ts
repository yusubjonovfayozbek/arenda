import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { requireSeller } from '@/lib/server-auth'
import { getProductsByOwnerId } from '@/lib/products-store'
import {
   calculateCommissionAndPayout,
   getMarketplaceSettingsAsync,
   getSellerCommissionRateAsync,
} from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   const commissionRate = sellerProfile
      ? await getSellerCommissionRateAsync(sellerProfile.id)
      : (await getMarketplaceSettingsAsync()).defaultCommissionRate

   if (!isDatabaseConfigured()) {
      return NextResponse.json({
         status: 'success',
         databaseConfigured: false,
         rentals: [],
         bookedByProduct: {},
         commissionRate,
         summary: {
            totalOrders: 0,
            activeOrders: 0,
            pendingOrders: 0,
            returnedOrders: 0,
            grossRentalRevenue: 0,
            totalCommission: 0,
            netSellerPayout: 0,
         },
      })
   }

   try {
      const sellerProducts = sellerProfile ? getProductsByOwnerId(sellerProfile.id) : []
      const sellerProductIds = sellerProducts.map((p) => p.id)

      let whereClause: Record<string, any> = {}
      if (sellerProfile && !isAdmin) {
         whereClause = {
            OR: [
               { ownerId: sellerProfile.id },
               ...(sellerProductIds.length > 0
                  ? [{ productId: { in: sellerProductIds } }]
                  : []),
            ],
         }
      } else if (sellerProfile && isAdmin && sellerProductIds.length > 0) {
         whereClause = {
            OR: [
               { ownerId: sellerProfile.id },
               { productId: { in: sellerProductIds } },
            ],
         }
      }

      const rawRentals = await prisma.rental.findMany({
         where: whereClause,
         orderBy: { createdAt: 'desc' },
      })

      const rentals = rawRentals.map((r: any) => {
         const rate = typeof r.commissionRate === 'number' ? r.commissionRate : commissionRate
         const calc = calculateCommissionAndPayout(r.totalAmount, r.deposit, rate)
         const comm = typeof r.commissionAmount === 'number' && r.commissionAmount > 0
            ? r.commissionAmount
            : calc.commissionAmount
         const payout = typeof r.sellerPayout === 'number' && r.sellerPayout > 0
            ? r.sellerPayout
            : calc.sellerPayout

         return {
            ...r,
            commissionRate: rate,
            commissionAmount: comm,
            sellerPayout: payout,
         }
      })

      const nonCancelled = rentals.filter((r: any) => r.status !== 'CANCELLED')
      const grossRentalRevenue = nonCancelled.reduce(
         (sum: number, r: any) => sum + Math.max(0, Number(r.totalAmount || 0) - Number(r.deposit || 0)),
         0
      )
      const totalCommission = nonCancelled.reduce(
         (sum: number, r: any) => sum + Number(r.commissionAmount || 0),
         0
      )
      const netSellerPayout = nonCancelled.reduce(
         (sum: number, r: any) => sum + Number(r.sellerPayout || 0),
         0
      )

      const bookedByProduct: Record<
         string,
         Array<{ id: string; startDate: string; endDate: string; status: string; customerName: string }>
      > = {}

      for (const r of rentals) {
         if (r.status === 'CANCELLED') continue
         if (!bookedByProduct[r.productId]) bookedByProduct[r.productId] = []
         bookedByProduct[r.productId].push({
            id: r.id,
            startDate: r.startDate,
            endDate: r.endDate,
            status: r.status,
            customerName: r.customerName,
         })
      }

      return NextResponse.json({
         status: 'success',
         databaseConfigured: true,
         rentals,
         bookedByProduct,
         commissionRate,
         summary: {
            totalOrders: rentals.length,
            activeOrders: rentals.filter((r: any) => r.status === 'ACTIVE').length,
            pendingOrders: rentals.filter((r: any) => r.status === 'PENDING').length,
            returnedOrders: rentals.filter((r: any) => r.status === 'RETURNED').length,
            grossRentalRevenue,
            totalCommission,
            netSellerPayout,
         },
      })
   } catch (error: any) {
      console.error('[SELLER_RENTALS_GET]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Buyurtmalarni yuklashda xatolik.' },
         { status: 500 }
      )
   }
}
