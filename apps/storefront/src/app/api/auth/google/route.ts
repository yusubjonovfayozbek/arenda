import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { setSessionCookies, verifyOriginForMutation } from '@/lib/server-auth'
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

   // 2. If idToken / credential provided (verified exclusively by Google tokeninfo)
   if (idToken) {
      try {
         const expectedClientId = getGoogleClientId()
         const res = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
         )
         if (res.ok) {
            const data = await res.json()
            const audienceMatches = !expectedClientId || !data.aud || data.aud === expectedClientId
            const emailVerified = data.email_verified === true || data.email_verified === 'true'
            if (data.email && audienceMatches && emailVerified) {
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
   }

   // 3. If authorization code provided (exchanged server-side with Google OAuth)
   if (code) {
      const clientId = getGoogleClientId()
      const clientSecret = getGoogleClientSecret()
      const redirectUri = `${origin}/api/auth/google/callback`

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
                  if (data.email && data.email_verified !== false) {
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

   return null
}

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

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
               name: customerName,
               image: customerImage,
               role: user.role || 'USER',
               isEmailVerified: true,
            },
            create: {
               id: user.id,
               email: normalizedEmail,
               name: customerName,
               image: customerImage,
               role: 'USER',
               isEmailVerified: true,
            },
         })
         console.log(`[Google Auth] User ${normalizedEmail} successfully saved to PostgreSQL database`)
      } catch (dbErr) {
         console.warn('[DB] Prisma sync skipped:', dbErr)
      }

      const token = await signJWT({ sub: user.id }, { exp: `${expiryMinutes}m` })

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

      setSessionCookies(response, {
         token,
         maxAge: tokenMaxAge,
         isAdmin,
         isSuperAdmin: isSuper,
         req,
      })

      return response
   } catch (error: any) {
      console.error('Google Auth Route Error:', error)
      return getErrorResponse(500, error.message || 'Google orqali kirishda xatolik yuz berdi')
   }
}
