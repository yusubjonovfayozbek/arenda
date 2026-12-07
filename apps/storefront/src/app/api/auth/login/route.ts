import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { signJWT } from '@/lib/jwt'
import { setSessionCookies, verifyOriginForMutation } from '@/lib/server-auth'
import {
   findUserByLogin,
   verifyPassword,
   isUserAdmin,
   isUserSuperAdmin,
   isAdminPasswordConfigured,
} from '@/lib/users-store'

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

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

      // Allow admin credentials for store administration
      const isSystemAdmin = cleanLogin.toLowerCase() === 'admin' || cleanLogin.toLowerCase() === 'admin@arenda.uz'

      if (!isSystemAdmin) {
         return NextResponse.json(
            {
               status: 'error',
               message: 'Hozirda demo versiya bo‘lgani uchun Email va SMS orqali kirish hali mavjud emas. Iltimos, Google orqali kiring.',
            },
            { status: 400 }
         )
      }

      if (!isAdminPasswordConfigured()) {
         return NextResponse.json(
            {
               status: 'error',
               code: 'ADMIN_SETUP_REQUIRED',
               message: 'Administrator paroli hali o‘rnatilmagan. Admin panelida birinchi marta parol yarating.',
            },
            { status: 400 }
         )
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

      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      const response = NextResponse.json({
         status: 'success',
         user: {
            id: user.id,
            name: user.name,
            email: user.email,
            login: user.login,
            phone: user.phone,
            image: user.image,
            bio: user.bio,
            role: isSuper ? 'SUPER_ADMIN' : isAdmin ? 'ADMIN' : 'USER',
            isAdmin,
            isSuperAdmin: isSuper,
         },
         message: 'Muvaffaqiyatli kirdingiz',
      })

      setSessionCookies(response, {
         token,
         maxAge: tokenMaxAge,
         isAdmin,
         isSuperAdmin: isSuper,
         req,
      })

      return response
   } catch (error: any) {
      console.error('[AUTH_LOGIN]', error)
      return getErrorResponse(500, error.message || 'Tizimga kirishda xatolik yuz berdi')
   }
}
