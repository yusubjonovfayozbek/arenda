import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/server-auth'
import { getSanitizedUsers, isUserAdmin, isUserSuperAdmin } from '@/lib/users-store'
import { getSellerByUser } from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   const users = getSanitizedUsers().map((u) => {
      const seller = getSellerByUser(u)
      const admin = isUserAdmin(u)
      const superAdmin = isUserSuperAdmin(u)
      return {
         ...u,
         isAdmin: admin,
         isSuperAdmin: superAdmin,
         sellerStatus: seller?.status || 'NONE',
         sellerId: seller?.id || null,
         shopName: seller?.shopName || null,
      }
   })

   return NextResponse.json({
      status: 'success',
      users,
      total: users.length,
   })
}
