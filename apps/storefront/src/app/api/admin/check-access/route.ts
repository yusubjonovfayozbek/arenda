import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/jwt'
import { findUserById, isUserAdmin, isUserSuperAdmin } from '@/lib/users-store'
import { getSellerByUserAsync } from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

async function getAuthenticatedUser(req: NextRequest) {
   let token = req.cookies.get('token')?.value
   if (!token && req.headers.get('Authorization')?.startsWith('Bearer ')) {
      token = req.headers.get('Authorization')?.substring(7)
   }

   if (token) {
      try {
         const { sub } = await verifyJWT<{ sub: string }>(token)
         if (sub) {
            const user = findUserById(sub)
            if (user) return user
         }
      } catch {
         // token expired or invalid
      }
   }

   return null
}

export async function GET(req: NextRequest) {
   try {
      const user = await getAuthenticatedUser(req)

      if (!user) {
         return NextResponse.json({
            authenticated: false,
            isAdmin: false,
            isSuperAdmin: false,
            isSeller: false,
            sellerStatus: 'NONE',
            sellerId: null,
            shopName: null,
            user: null,
         })
      }

      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)
      const sellerProfile = await getSellerByUserAsync(user)
      const approvedSeller = sellerProfile?.status === 'APPROVED'

      return NextResponse.json({
         authenticated: true,
         isAdmin,
         isSuperAdmin: isSuper,
         isSeller: approvedSeller,
         sellerStatus: sellerProfile?.status || 'NONE',
         sellerId: sellerProfile?.id || null,
         shopName: sellerProfile?.shopName || null,
         user: {
            id: user.id,
            name: user.name,
            email: user.email,
            login: user.login,
            phone: user.phone,
            role:
               user.role ||
               (isSuper
                  ? 'SUPER_ADMIN'
                  : isAdmin
                    ? 'ADMIN'
                    : approvedSeller
                      ? 'SELLER'
                      : 'USER'),
         },
      })
   } catch (error: any) {
      console.error('[CHECK_ADMIN_ACCESS_ERROR]', error)
      return NextResponse.json(
         {
            authenticated: false,
            isAdmin: false,
            isSuperAdmin: false,
            isSeller: false,
            sellerStatus: 'NONE',
            sellerId: null,
            shopName: null,
         },
         { status: 200 }
      )
   }
}
