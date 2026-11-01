import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { signJWT } from '@/lib/jwt'
import {
   findUserByLogin,
   verifyPassword,
   normalizeEmail,
} from '@/lib/users-store'

export async function POST(req: NextRequest) {
   try {
      const { login, email, phone, password } = await req.json().catch(() => ({}))
      const cleanLogin = String(login || email || phone || '').trim()
      const cleanPassword = String(password || '').trim()

      if (!cleanLogin) {
         return getErrorResponse(400, 'Iltimos, email yoki telefon raqamingizni kiriting')
      }

      if (!cleanPassword) {
         return getErrorResponse(400, 'Iltimos, parolingizni kiriting')
      }

      const user = findUserByLogin(cleanLogin)

      if (!user) {
         return getErrorResponse(
            404,
            'Bunday email yoki telefon raqami bilan akkaunt topilmadi. Iltimos, avval ro‘yxatdan o‘ting.'
         )
      }

      // Check password
      const isPasswordCorrect = verifyPassword(cleanPassword, user)
      if (!isPasswordCorrect) {
         return getErrorResponse(401, 'Kiritilgan parol noto‘g‘ri. Iltimos qaytadan tekshirib kiring.')
      }

      // Generate JWT and cookies
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const token = await signJWT(
         { sub: user.id },
         { exp: `${expiryMinutes}m` }
      )

      const { isUserAdmin, isUserSuperAdmin } = require('@/lib/users-store')
      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      const response = NextResponse.json({
         status: 'success',
         token,
         user: {
            id: user.id,
            name: user.name,
            email: user.email,
            login: user.login,
            phone: user.phone,
            image: user.image,
            bio: user.bio,
            role: user.role || (isSuper ? 'SUPER_ADMIN' : isAdmin ? 'ADMIN' : 'USER'),
            isAdmin,
            isSuperAdmin: isSuper,
         },
         message: 'Muvaffaqiyatli kirdingiz',
      })

      response.cookies.set({
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: process.env.NODE_ENV !== 'development',
         maxAge: tokenMaxAge,
      })

      response.cookies.set({
         name: 'logged-in',
         value: 'true',
         path: '/',
         maxAge: tokenMaxAge,
      })

      response.cookies.set({
         name: 'is_admin',
         value: isAdmin ? 'true' : 'false',
         path: '/',
         maxAge: tokenMaxAge,
      })

      response.cookies.set({
         name: 'is_super_admin',
         value: isSuper ? 'true' : 'false',
         path: '/',
         maxAge: tokenMaxAge,
      })

      return response
   } catch (error: any) {
      console.error('[AUTH_LOGIN]', error)
      return getErrorResponse(500, error.message || 'Tizimga kirishda xatolik yuz berdi')
   }
}
