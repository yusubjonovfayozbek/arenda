import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/jwt'
import {
   findUserById,
   isUserAdmin,
   isUserSuperAdmin,
   type UserRecord,
} from '@/lib/users-store'
import {
   getSellerByUserAsync,
   type SellerProfileRecord,
} from '@/lib/seller-store'

export function extractTokenFromRequest(req: NextRequest): string | null {
   const cookieToken = req.cookies.get('token')?.value
   if (cookieToken) return cookieToken

   const authHeader = req.headers.get('Authorization')
   if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7).trim() || null
   }

   return null
}

export async function getAuthenticatedUser(req: NextRequest): Promise<UserRecord | null> {
   const token = extractTokenFromRequest(req)
   if (!token) return null

   try {
      const payload = await verifyJWT<{ sub?: string }>(token)
      if (!payload?.sub) return null
      return findUserById(payload.sub)
   } catch {
      return null
   }
}

export function verifyOriginForMutation(req: NextRequest): NextResponse | null {
   // Bearer-authenticated API requests are immune to cross-site cookie CSRF
   if (req.headers.get('Authorization')?.startsWith('Bearer ')) {
      return null
   }

   // Custom non-simple header check (blocks simple cross-site form requests)
   if (req.headers.get('X-Requested-With')) {
      return null
   }

   const origin = req.headers.get('origin')
   if (!origin) {
      // Same-origin non-CORS or server-to-server requests may omit Origin
      return null
   }

   const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
   const host = forwardedHost || req.headers.get('host')
   if (!host) return null

   try {
      const originHost = new URL(origin).host
      if (originHost !== host) {
         return NextResponse.json(
            { status: 'error', error: 'Noto‘g‘ri so‘rov manbasi (Origin mismatch).' },
            { status: 403 }
         )
      }
   } catch {
      return NextResponse.json(
         { status: 'error', error: 'Noto‘g‘ri Origin sarlavhasi.' },
         { status: 403 }
      )
   }

   return null
}

export async function requireAuth(
   req: NextRequest
): Promise<{ user: UserRecord; errorResponse: null } | { user: null; errorResponse: NextResponse }> {
   const user = await getAuthenticatedUser(req)
   if (!user) {
      return {
         user: null,
         errorResponse: NextResponse.json(
            { status: 'error', error: 'Tizimga kirish talab qilinadi.' },
            { status: 401 }
         ),
      }
   }
   return { user, errorResponse: null }
}

export async function requireSeller(
   req: NextRequest
): Promise<
   | { user: UserRecord; sellerProfile: SellerProfileRecord | null; isAdmin: boolean; errorResponse: null }
   | { user: null; sellerProfile: null; isAdmin: false; errorResponse: NextResponse }
> {
   const originError = req.method !== 'GET' && req.method !== 'HEAD' ? verifyOriginForMutation(req) : null
   if (originError) {
      return { user: null, sellerProfile: null, isAdmin: false, errorResponse: originError }
   }

   const user = await getAuthenticatedUser(req)
   if (!user) {
      return {
         user: null,
         sellerProfile: null,
         isAdmin: false,
         errorResponse: NextResponse.json(
            { status: 'error', error: 'Tizimga kirish talab qilinadi.' },
            { status: 401 }
         ),
      }
   }

   const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
   const sellerProfile = await getSellerByUserAsync(user)
   const approved = sellerProfile?.status === 'APPROVED'

   if (!isAdmin && !approved) {
      return {
         user: null,
         sellerProfile: null,
         isAdmin: false,
         errorResponse: NextResponse.json(
            {
               status: 'error',
               error:
                  sellerProfile?.status === 'PENDING'
                     ? 'Arendachi arizangiz admin tomonidan ko‘rib chiqilmoqda.'
                     : 'Ushbu bo‘lim faqat tasdiqlangan ijarachilar uchun.',
            },
            { status: 403 }
         ),
      }
   }

   return { user, sellerProfile, isAdmin, errorResponse: null }
}

export async function requireAdmin(
   req: NextRequest
): Promise<{ user: UserRecord; errorResponse: null } | { user: null; errorResponse: NextResponse }> {
   const originError = req.method !== 'GET' && req.method !== 'HEAD' ? verifyOriginForMutation(req) : null
   if (originError) {
      return { user: null, errorResponse: originError }
   }

   const user = await getAuthenticatedUser(req)
   if (!user) {
      return {
         user: null,
         errorResponse: NextResponse.json(
            { status: 'error', error: 'Avval admin sifatida tizimga kiring.' },
            { status: 401 }
         ),
      }
   }

   if (!isUserAdmin(user) && !isUserSuperAdmin(user)) {
      return {
         user: null,
         errorResponse: NextResponse.json(
            { status: 'error', error: 'Ruxsat berilmagan. Ushbu amal faqat adminlar uchun.' },
            { status: 403 }
         ),
      }
   }

   return { user, errorResponse: null }
}

export async function requireSuperAdmin(
   req: NextRequest
): Promise<{ user: UserRecord; errorResponse: null } | { user: null; errorResponse: NextResponse }> {
   const originError = req.method !== 'GET' && req.method !== 'HEAD' ? verifyOriginForMutation(req) : null
   if (originError) {
      return { user: null, errorResponse: originError }
   }

   const user = await getAuthenticatedUser(req)
   if (!user) {
      return {
         user: null,
         errorResponse: NextResponse.json(
            { status: 'error', error: 'Avval bosh administrator sifatida tizimga kiring.' },
            { status: 401 }
         ),
      }
   }

   if (!isUserSuperAdmin(user)) {
      return {
         user: null,
         errorResponse: NextResponse.json(
            {
               status: 'error',
               error: 'Taqiqlangan: Ushbu amal faqat Bosh Administrator uchun.',
               code: 'SUPER_ADMIN_REQUIRED',
            },
            { status: 403 }
         ),
      }
   }

   return { user, errorResponse: null }
}

function isHttpsRequest(req?: NextRequest): boolean {
   if (!req) return process.env.NODE_ENV === 'production'
   const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')
   return proto === 'https'
}

export function setSessionCookies(
   response: NextResponse,
   params: {
      token: string
      maxAge: number
      isAdmin: boolean
      isSuperAdmin: boolean
      req?: NextRequest
   }
): void {
   const { token, maxAge, isAdmin, isSuperAdmin, req } = params
   const secure = isHttpsRequest(req)
   const sameSite = secure ? 'None' : 'Lax'
   const secureAttrs = secure ? `; Secure; SameSite=${sameSite}; Partitioned` : `; SameSite=${sameSite}`

   response.headers.append(
      'Set-Cookie',
      `token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly${secureAttrs}`
   )
   response.headers.append(
      'Set-Cookie',
      `logged-in=true; Path=/; Max-Age=${maxAge}${secureAttrs}`
   )
   response.headers.append(
      'Set-Cookie',
      `is_admin=${isAdmin ? 'true' : 'false'}; Path=/; Max-Age=${maxAge}${secureAttrs}`
   )
   response.headers.append(
      'Set-Cookie',
      `is_super_admin=${isSuperAdmin ? 'true' : 'false'}; Path=/; Max-Age=${maxAge}${secureAttrs}`
   )
}

export function clearSessionCookies(response: NextResponse, req?: NextRequest): void {
   const secure = isHttpsRequest(req)
   const sameSite = secure ? 'None' : 'Lax'
   const secureAttrs = secure ? `; Secure; SameSite=${sameSite}; Partitioned` : `; SameSite=${sameSite}`

   for (const name of ['token', 'logged-in', 'is_admin', 'is_super_admin']) {
      const httpOnly = name === 'token' ? '; HttpOnly' : ''
      response.headers.append('Set-Cookie', `${name}=; Path=/; Max-Age=0${httpOnly}${secureAttrs}`)
   }
}
