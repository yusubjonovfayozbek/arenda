import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
   try {
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const body = await req.json().catch(() => ({}))
      const rawEmail = body.email || ''
      const normalizedEmail = String(rawEmail).trim().toLowerCase()
      const customerName = body.name ? String(body.name).trim() : 'Google Foydalanuvchisi'

      if (!normalizedEmail || !normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
         return getErrorResponse(400, 'Yaroqli Google email manzili talab qilinadi')
      }

      const { registerUser, findUserByEmail, updateUser } = require('@/lib/users-store')
      let user = findUserByEmail(normalizedEmail)

      if (user) {
         user = updateUser(user.id, {
            name: customerName || user.name,
            isEmailVerified: true,
            image: body.image || user.image,
         }) || user
      } else {
         user = registerUser({
            name: customerName,
            email: normalizedEmail,
            password: 'google_oauth_' + Math.random().toString(36).substring(2, 10),
         })
      }

      // Upsert user with verified Google email in prisma
      try {
         await prisma.user.upsert({
            where: { email: normalizedEmail },
            update: {
               isEmailVerified: true,
               ...(customerName ? { name: customerName } : {}),
            },
            create: {
               id: user.id,
               email: normalizedEmail,
               name: customerName,
               isEmailVerified: true,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma sync skipped:', dbErr)
      }

      const token = await signJWT(
         { sub: user.id },
         { exp: `${expiryMinutes}m` }
      )

      const cookieOptions = {
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: process.env.NODE_ENV !== 'development',
         maxAge: tokenMaxAge,
      }

      const { isUserAdmin, isUserSuperAdmin } = require('@/lib/users-store')
      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      const response = new NextResponse(
         JSON.stringify({
            status: 'success',
            user: {
               id: user.id,
               email: user.email,
               name: user.name,
               role: isSuper ? 'SUPER_ADMIN' : isAdmin ? 'ADMIN' : 'USER',
               isAdmin,
               isSuperAdmin: isSuper,
            },
         }),
         {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
         }
      )

      await Promise.all([
         response.cookies.set(cookieOptions),
         response.cookies.set({
            name: 'logged-in',
            value: 'true',
            path: '/',
            maxAge: tokenMaxAge,
         }),
         response.cookies.set({
            name: 'is_admin',
            value: isAdmin ? 'true' : 'false',
            path: '/',
            maxAge: tokenMaxAge,
         }),
         response.cookies.set({
            name: 'is_super_admin',
            value: isSuper ? 'true' : 'false',
            path: '/',
            maxAge: tokenMaxAge,
         }),
      ])

      return response
   } catch (error: any) {
      console.error('Google Auth Route Error:', error)
      return getErrorResponse(500, error.message || 'Google orqali kirishda xatolik')
   }
}
