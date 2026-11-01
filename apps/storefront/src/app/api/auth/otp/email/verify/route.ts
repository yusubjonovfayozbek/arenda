import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { signJWT } from '@/lib/jwt'
import {
   verifyUserOtp,
   normalizeEmail,
   findUserByEmail,
   registerUser,
} from '@/lib/users-store'
import prisma from '@/lib/prisma'

export async function POST(req: NextRequest) {
   try {
      const { email, OTP, password, name, isRegistration } = await req.json().catch(() => ({}))
      const normalizedEmail = normalizeEmail(email)
      const enteredOtp = String(OTP || '').trim()

      if (!normalizedEmail) {
         return getErrorResponse(400, 'Email manzili ko‘rsatilmadi')
      }

      if (!enteredOtp) {
         return getErrorResponse(400, 'Iltimos, tasdiqlash kodini kiriting')
      }

      // Verify OTP code
      const isValid = verifyUserOtp(normalizedEmail, enteredOtp)
      if (!isValid) {
         return getErrorResponse(400, 'Tasdiqlash kodi noto‘g‘ri yoki muddati tugagan')
      }

      // If this is the registration step where OTP is verified, but password is not yet provided:
      // Return success with verified status so the frontend can move to the password creation screen!
      if (isRegistration && !password) {
         return NextResponse.json({
            status: 'success',
            verified: true,
            email: normalizedEmail,
            message: 'Kod to‘g‘ri tasdiqlandi. Endi akkauntingiz uchun yangi parol yarating.',
         })
      }

      // If password was provided or it's an existing user completing login:
      let user = findUserByEmail(normalizedEmail)

      if (password) {
         if (password.length < 6) {
            return getErrorResponse(400, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
         }
         user = registerUser({
            name: name || (user?.name ?? normalizedEmail.split('@')[0]),
            email: normalizedEmail,
            password,
         })
      } else if (!user) {
         // Create a user record if none existed
         user = registerUser({
            name: name || normalizedEmail.split('@')[0],
            email: normalizedEmail,
            password: 'default_password_' + Math.random().toString(36).substring(2, 8),
         })
      }

      // Sync with prisma
      try {
         await prisma.user.upsert({
            where: { email: normalizedEmail },
            update: { isEmailVerified: true },
            create: {
               id: user.id,
               email: normalizedEmail,
               name: user.name,
               isEmailVerified: true,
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
      console.error('[EMAIL_OTP_VERIFY]', error)
      return getErrorResponse(500, error.message || 'Tasdiqlashda xatolik yuz berdi')
   }
}
