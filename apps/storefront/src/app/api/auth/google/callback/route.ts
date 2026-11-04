import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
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

export async function GET(req: NextRequest) {
   const { searchParams } = new URL(req.url)
   const code = searchParams.get('code')
   const error = searchParams.get('error')

   if (error || !code) {
      return new NextResponse(
         `<!DOCTYPE html>
         <html>
         <head><title>Google Autentifikatsiya Xatosi</title></head>
         <body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <script>
               if (window.opener) {
                  window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: '${error || 'Kod olinmadi'}' }, '*');
                  window.close();
               } else {
                  window.location.href = '/login?error=' + encodeURIComponent('${error || 'google_auth_failed'}');
               }
            </script>
            <p>Google orqali kirishda xatolik yuz berdi. Ushbu oyna yopilmoqda...</p>
         </body>
         </html>`,
         {
            status: 400,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
         }
      )
   }

   try {
      const origin = req.nextUrl.origin
      const redirectUri = `${origin}/api/auth/google/callback`
      const clientId = getGoogleClientId()
      const clientSecret = getGoogleClientSecret()

      // Exchange code for tokens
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

      if (!tokenRes.ok) {
         const errData = await tokenRes.text()
         console.error('[Google Callback] Token exchange failed:', errData)
         throw new Error('Google tokenini almashtirib bo‘lmadi')
      }

      const tokenData = await tokenRes.json()
      const accessToken = tokenData.access_token

      // Fetch user profile from Google UserInfo
      const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
         headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!userinfoRes.ok) {
         throw new Error('Google hisobidan profil ma’lumotlarini olib bo‘lmadi')
      }

      const googleUser = await userinfoRes.json()
      const rawEmail = googleUser.email || ''
      const normalizedEmail = String(rawEmail).trim().toLowerCase()
      const customerName = googleUser.name || googleUser.given_name || normalizedEmail.split('@')[0]
      const customerImage = googleUser.picture

      if (!normalizedEmail || !normalizedEmail.includes('@')) {
         throw new Error('Yaroqli Google email topilmadi')
      }

      // Check or register user
      let user = findUserByEmail(normalizedEmail)
      if (user) {
         user =
            updateUser(user.id, {
               name: customerName || user.name,
               isEmailVerified: true,
               image: customerImage || user.image,
            }) || user
      } else {
         user = registerUser({
            name: customerName,
            email: normalizedEmail,
            password: 'google_oauth_' + Math.random().toString(36).substring(2, 10),
         })
         if (customerImage) {
            updateUser(user.id, { image: customerImage })
         }
      }

      // Upsert in Prisma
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

      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const token = await signJWT({ sub: user.id }, { exp: `${expiryMinutes}m` })

      const isAdmin = isUserAdmin(user)
      const isSuper = isUserSuperAdmin(user)

      const userPayload = {
         id: user.id,
         email: user.email,
         name: user.name,
         image: user.image,
         role: isSuper ? 'SUPER_ADMIN' : isAdmin ? 'ADMIN' : 'USER',
         isAdmin,
         isSuperAdmin: isSuper,
      }

      // Return HTML response that signals window.opener and closes popup or redirects
      const html = `<!DOCTYPE html>
<html>
<head>
   <meta charset="utf-8">
   <title>Google Autentifikatsiya</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #fafafa;">
   <div style="text-align: center; padding: 24px;">
      <h3 style="margin-bottom: 8px; color: #1a1a18;">Muvaffaqiyatli kirdingiz!</h3>
      <p style="font-size: 13px; color: #666; margin: 0;">Ushbu oyna avtomatik tarzda yopiladi...</p>
   </div>
   <script>
      try {
         const user = ${JSON.stringify(userPayload)};
         if (window.opener) {
            window.opener.postMessage({
               type: 'GOOGLE_AUTH_SUCCESS',
               user: user
            }, '*');
            setTimeout(function() { window.close(); }, 300);
         } else {
            window.location.href = user.isAdmin ? '/admin' : '/';
         }
      } catch (e) {
         window.location.href = '/';
      }
   </script>
</body>
</html>`

      const response = new NextResponse(html, {
         status: 200,
         headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })

      // Set cookies
      response.cookies.set({
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: process.env.NODE_ENV !== 'development',
         maxAge: tokenMaxAge,
         sameSite: 'lax',
      })

      response.cookies.set({
         name: 'logged-in',
         value: 'true',
         path: '/',
         maxAge: tokenMaxAge,
         sameSite: 'lax',
      })

      response.cookies.set({
         name: 'is_admin',
         value: isAdmin ? 'true' : 'false',
         path: '/',
         maxAge: tokenMaxAge,
         sameSite: 'lax',
      })

      response.cookies.set({
         name: 'is_super_admin',
         value: isSuper ? 'true' : 'false',
         path: '/',
         maxAge: tokenMaxAge,
         sameSite: 'lax',
      })

      return response
   } catch (err: any) {
      console.error('[Google Callback Route Error]:', err)
      return new NextResponse(
         `<!DOCTYPE html>
         <html>
         <head><title>Google Autentifikatsiya Xatosi</title></head>
         <body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <script>
               if (window.opener) {
                  window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: '${err?.message || 'Kirishda xatolik'}' }, '*');
                  window.close();
               } else {
                  window.location.href = '/login?error=' + encodeURIComponent('${err?.message || 'failed'}');
               }
            </script>
            <p>Google orqali kirishda xatolik: ${err?.message || 'Noma’lum xatolik'}</p>
         </body>
         </html>`,
         {
            status: 500,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
         }
      )
   }
}
