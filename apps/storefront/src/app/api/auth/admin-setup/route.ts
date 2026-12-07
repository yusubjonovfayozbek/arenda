import { NextRequest, NextResponse } from 'next/server'
import { signJWT } from '@/lib/jwt'
import { setSessionCookies, verifyOriginForMutation } from '@/lib/server-auth'
import {
   claimAdminPassword,
   findUserByLogin,
   isAdminPasswordConfigured,
   usesEnvAdminPassword,
} from '@/lib/users-store'

export const dynamic = 'force-dynamic'

export async function GET() {
   return NextResponse.json({
      configured: isAdminPasswordConfigured(),
      usesEnv: usesEnvAdminPassword(),
   })
}

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   try {
      const { password } = await req.json().catch(() => ({}))
      const result = claimAdminPassword(String(password || ''))

      if (!result.success) {
         return NextResponse.json(
            { status: 'error', message: result.message },
            { status: 400 }
         )
      }

      const adminUser = findUserByLogin('admin')
      if (!adminUser) {
         return NextResponse.json(
            { status: 'error', message: 'Bosh administrator hisobi topilmadi.' },
            { status: 500 }
         )
      }

      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60
      const token = await signJWT({ sub: adminUser.id }, { exp: `${expiryMinutes}m` })

      const response = NextResponse.json({
         status: 'success',
         message: result.message,
         user: {
            id: adminUser.id,
            name: adminUser.name,
            email: adminUser.email,
            login: adminUser.login,
            phone: adminUser.phone,
            role: 'SUPER_ADMIN',
            isAdmin: true,
            isSuperAdmin: true,
         },
      })

      setSessionCookies(response, {
         token,
         maxAge: tokenMaxAge,
         isAdmin: true,
         isSuperAdmin: true,
         req,
      })

      return response
   } catch (err: any) {
      console.error('[ADMIN_SETUP_POST]', err)
      return NextResponse.json(
         { status: 'error', message: err?.message || 'Admin parolini sozlashda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
