import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/jwt'
import { findUserById, isUserAdmin, isUserSuperAdmin, getAllowedAdminEmails, normalizeEmail } from '@/lib/users-store'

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
            user: null,
         })
      }

      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      return NextResponse.json({
         authenticated: true,
         isAdmin,
         isSuperAdmin: isSuper,
         user: {
            id: user.id,
            name: user.name,
            email: user.email,
            login: user.login,
            phone: user.phone,
            role: user.role || (isSuper ? 'SUPER_ADMIN' : isAdmin ? 'ADMIN' : 'USER'),
         },
      })
   } catch (error: any) {
      console.error('[CHECK_ADMIN_ACCESS_ERROR]', error)
      return NextResponse.json(
         { authenticated: false, isAdmin: false, isSuperAdmin: false },
         { status: 200 }
      )
   }
}
