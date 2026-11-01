import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { signJWT } from '@/lib/jwt'
import {
   verifyUserOtp,
   normalizePhone,
   findUserByPhone,
   registerUser,
} from '@/lib/users-store'
import prisma from '@/lib/prisma'

export async function POST(req: NextRequest) {
   try {
      const { phone, OTP, password, name, isRegistration } = await req.json().catch(() => ({}))
      const normalizedPhone = normalizePhone(phone)
      const enteredOtp = String(OTP || '').trim()

      if (!normalizedPhone) {
         return getErrorResponse(400, 'Telefon raqami ko‘rsatilmadi')
      }

      if (!enteredOtp) {
         return getErrorResponse(400, 'Iltimos, tasdiqlash kodini kiriting')
      }

      // Verify OTP code
      const isValid = verifyUserOtp(normalizedPhone, enteredOtp)
      if (!isValid) {
         return getErrorResponse(400, 'Tasdiqlash kodi noto‘g‘ri yoki muddati tugagan')
      }

      // If this is the registration step where OTP is verified, but password is not yet provided:
      if (isRegistration && !password) {
         return NextResponse.json({
            status: 'success',
            verified: true,
            phone: normalizedPhone,
            message: 'Kod to‘g‘ri tasdiqlandi. Endi akkauntingiz uchun yangi parol yarating.',
         })
      }

      // If password was provided or it's an existing user completing login:
      let user = findUserByPhone(normalizedPhone)

      if (password) {
         if (password.length < 6) {
            return getErrorResponse(400, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
         }
         user = registerUser({
            name: name || (user?.name ?? normalizedPhone),
            phone: normalizedPhone,
            password,
         })
      } else if (!user) {
         user = registerUser({
            name: name || normalizedPhone,
            phone: normalizedPhone,
            password: 'default_password_' + Math.random().toString(36).substring(2, 8),
         })
      }

      // Sync with prisma
      try {
         await prisma.user.upsert({
            where: { phone: normalizedPhone },
            update: { isPhoneVerified: true },
            create: {
               id: user.id,
               phone: normalizedPhone,
               name: user.name,
               isPhoneVerified: true,
            },
         })
      } catch (e) {
         // ignore
      }

      // Generate JWT and set auth cookies
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const token = await signJWT(
         { sub: user.id },
         { exp: `${expiryMinutes}m` }
      )

      const response = NextResponse.json({
         status: 'success',
         token,
         user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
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

      return response
   } catch (error: any) {
      console.error('[PHONE_OTP_VERIFY]', error)
      return getErrorResponse(500, error.message || 'Tasdiqlashda xatolik yuz berdi')
   }
}
