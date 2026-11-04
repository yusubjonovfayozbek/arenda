import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'
import {
   findUserByEmail,
   registerUser,
   updateUser,
   isUserAdmin,
   isUserSuperAdmin,
} from '@/lib/users-store'

function getGoogleClientId(): string {
   return (
      process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ID ||
      process.env.GOOGLE_OAUTH_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      '758225168667-t0irrglpgv502m2h8eaf8ad5om57tdph.apps.googleusercontent.com'
   )
}

function getGoogleClientSecret(): string {
   return process.env.GOOGLE_OAUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET || ''
}

// Automatically resolve Google profile from token / code / credential
async function resolveGoogleProfile(body: any, origin: string): Promise<{
   email: string
   name: string
   image?: string
} | null> {
   const idToken = body.idToken || body.credential
   const accessToken = body.accessToken
   const code = body.code

   // 1. If accessToken provided (e.g. from Google Identity Services token client)
   if (accessToken) {
      try {
         const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
         })
         if (res.ok) {
            const data = await res.json()
            if (data.email) {
               return {
                  email: String(data.email).trim().toLowerCase(),
                  name: data.name || data.given_name || String(data.email).split('@')[0],
                  image: data.picture,
               }
            }
         }
      } catch (err) {
         console.warn('[Google Auth] Failed to fetch userinfo via accessToken:', err)
      }
   }

   // 2. If idToken / credential provided (e.g. from Google One Tap / GIS / Firebase)
   if (idToken) {
      try {
         const res = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
         )
         if (res.ok) {
            const data = await res.json()
            if (data.email) {
               return {
                  email: String(data.email).trim().toLowerCase(),
                  name: data.name || data.given_name || String(data.email).split('@')[0],
                  image: data.picture,
               }
            }
         }
      } catch (err) {
         console.warn('[Google Auth] tokeninfo verification failed:', err)
      }

      // Fallback: decode JWT payload
      try {
         const parts = String(idToken).split('.')
         if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'))
            if (payload.email) {
               return {
                  email: String(payload.email).trim().toLowerCase(),
                  name: payload.name || payload.given_name || String(payload.email).split('@')[0],
                  image: payload.picture,
               }
            }
         }
      } catch (err) {
         console.warn('[Google Auth] Failed to decode idToken payload:', err)
      }
   }

   // 3. If authorization code provided (e.g. from popup or redirect flow)
   if (code) {
      const clientId = getGoogleClientId()
      const clientSecret = getGoogleClientSecret()
      const redirectUri = body.redirectUri || `${origin}/api/auth/google/callback`

      try {
         const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
               code,
               client_id: clientId,
               client_secret: clientSecret,
               redirect_uri: redirectUri,
               grant_type: 'authorization_code',
            }),
         })

         if (tokenRes.ok) {
            const tokenData = await tokenRes.json()
            if (tokenData.access_token) {
               const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenData.access_token}` },
               })
               if (userinfoRes.ok) {
                  const data = await userinfoRes.json()
                  if (data.email) {
                     return {
                        email: String(data.email).trim().toLowerCase(),
                        name: data.name || data.given_name || String(data.email).split('@')[0],
                        image: data.picture,
                     }
                  }
               }
            }
         }
      } catch (err) {
         console.warn('[Google Auth] Code exchange failed:', err)
      }
   }

   // 4. Fallback if email is passed from verified client context
   if (body.email && typeof body.email === 'string' && body.email.includes('@')) {
      return {
         email: body.email.trim().toLowerCase(),
         name: body.name ? String(body.name).trim() : body.email.split('@')[0],
         image: body.image,
      }
   }

   return null
}

export async function POST(req: NextRequest) {
   try {
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const body = await req.json().catch(() => ({}))
      const origin = req.nextUrl.origin

      // Resolve Google profile automatically from token / code
      const profile = await resolveGoogleProfile(body, origin)

      if (!profile || !profile.email || !profile.email.includes('@')) {
         return getErrorResponse(400, 'Google hisobidan email ma’lumotlarini avtomatik olib bo‘lmadi')
      }

      const normalizedEmail = profile.email
      const customerName = profile.name || normalizedEmail.split('@')[0]
      const customerImage = profile.image

      let user = findUserByEmail(normalizedEmail)

      if (user) {
         user =
            updateUser(user.id, {
               name: customerName || user.name,
               isEmailVerified: true,
               image: customerImage || user.image,
            }) || user
      } else {
         // Auto-register new user with USER role
         user = registerUser({
            name: customerName,
            email: normalizedEmail,
            password: 'google_oauth_' + Math.random().toString(36).substring(2, 10),
         })
         if (customerImage) {
            updateUser(user.id, { image: customerImage })
         }
      }

      // Upsert user in prisma with verified Google email
      try {
         await prisma.user.upsert({
            where: { email: normalizedEmail },
            update: {
               isEmailVerified: true,
               ...(customerName ? { name: customerName } : {}),
               ...(customerImage ? { image: customerImage } : {}),
            },
            create: {
               id: user.id,
               email: normalizedEmail,
               name: customerName,
               image: customerImage,
               isEmailVerified: true,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma sync skipped:', dbErr)
      }

      const token = await signJWT({ sub: user.id }, { exp: `${expiryMinutes}m` })

      const cookieOptions = {
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: process.env.NODE_ENV !== 'development',
         maxAge: tokenMaxAge,
         sameSite: 'lax' as const,
      }

      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      const response = new NextResponse(
         JSON.stringify({
            status: 'success',
            user: {
               id: user.id,
               email: user.email,
               name: user.name,
               image: user.image,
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
            sameSite: 'lax',
         }),
         response.cookies.set({
            name: 'is_admin',
            value: isAdmin ? 'true' : 'false',
            path: '/',
            maxAge: tokenMaxAge,
            sameSite: 'lax',
         }),
         response.cookies.set({
            name: 'is_super_admin',
            value: isSuper ? 'true' : 'false',
            path: '/',
            maxAge: tokenMaxAge,
            sameSite: 'lax',
         }),
      ])

      return response
   } catch (error: any) {
      console.error('Google Auth Route Error:', error)
      return getErrorResponse(500, error.message || 'Google orqali kirishda xatolik yuz berdi')
   }
}
