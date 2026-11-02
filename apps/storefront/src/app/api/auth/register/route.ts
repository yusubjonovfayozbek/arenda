import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { signJWT } from '@/lib/jwt'
import {
   registerUser,
   normalizeEmail,
   normalizePhone,
   isTargetOtpVerified,
   findUserByEmail,
   findUserByPhone,
} from '@/lib/users-store'
import prisma from '@/lib/prisma'

export async function POST(req: NextRequest) {
   try {
      const { name, email, phone, password, otpVerified } = await req.json().catch(() => ({}))

      const normEmail = email ? normalizeEmail(email) : undefined
      const normPhone = phone ? normalizePhone(phone) : undefined
      const cleanPassword = String(password || '').trim()
      const cleanName = String(name || '').trim()

      if (!cleanName) {
         return getErrorResponse(400, 'Iltimos, ism va familiyangizni kiriting')
      }

      if (!normEmail && !normPhone) {
         return getErrorResponse(400, 'Email yoki telefon raqami kiritilishi shart')
      }

      if (!cleanPassword || cleanPassword.length < 6) {
         return getErrorResponse(400, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
      }

      // Check if target OTP was verified (or passed otpVerified flag)
      const target = normEmail || normPhone || ''
      if (!otpVerified && !isTargetOtpVerified(target)) {
         return getErrorResponse(400, 'Iltimos, avval tasdiqlash kodini tekshiring')
      }

      // Register or update user with password
      const user = registerUser({
         name: cleanName,
         email: normEmail,
         phone: normPhone,
         password: cleanPassword,
      })

      // Sync with prisma user if needed
      try {
         await prisma.user.upsert({
            where: normEmail ? { email: normEmail } : { phone: normPhone },
            update: {
               name: cleanName,
               isEmailVerified: Boolean(normEmail),
               isPhoneVerified: Boolean(normPhone),
            },
            create: {
               id: user.id,
               email: normEmail,
               phone: normPhone,
               name: cleanName,
               isEmailVerified: Boolean(normEmail),
               isPhoneVerified: Boolean(normPhone),
            },
         })
      } catch (e) {
         // ignore
      }

      // Issue JWT and auth cookies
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
            role: 'USER',
            isAdmin: false,
            isSuperAdmin: false,
         },
         message: 'Akkauntingiz muvaffaqiyatli ochildi! Xush kelibsiz.',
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
         value: 'false',
         path: '/',
         maxAge: tokenMaxAge,
      })

      response.cookies.set({
         name: 'is_super_admin',
         value: 'false',
         path: '/',
         maxAge: tokenMaxAge,
      })

      return response
   } catch (error: any) {
      console.error('[AUTH_REGISTER]', error)
      return getErrorResponse(500, error.message || 'Ro‘yxatdan o‘tishda xatolik yuz berdi')
   }
}
