import { verifyJWT } from '@/lib/jwt'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'

export async function middleware(req: NextRequest) {
   // Allow public routes and profile/rental/product management
   if (
      req.nextUrl.pathname.startsWith('/api/auth') ||
      req.nextUrl.pathname.startsWith('/api/admin') ||
      req.nextUrl.pathname.startsWith('/api/payments') ||
      req.nextUrl.pathname.startsWith('/api/rentals') ||
      req.nextUrl.pathname.startsWith('/api/products') ||
      req.nextUrl.pathname.startsWith('/api/profile') ||
      req.nextUrl.pathname.startsWith('/profile')
   ) {
      const response = NextResponse.next()
      const token = getToken()
      if (token) {
         try {
            const { sub } = await verifyJWT<{ sub: string }>(token)
            response.headers.set('X-USER-ID', sub)
         } catch {
            // token invalid, continue
         }
      }
      return response
   }

   function isTargetingAPI() {
      return req.nextUrl.pathname.startsWith('/api')
   }

   function getToken() {
      let token: string | undefined

      if (req.cookies.has('token')) {
         token = req.cookies.get('token')?.value
      } else if (req.headers.get('Authorization')?.startsWith('Bearer ')) {
         token = req.headers.get('Authorization')?.substring(7)
      }

      return token
   }

   const token = getToken()

   if (!token) {
      if (isTargetingAPI()) return getErrorResponse(401, 'INVALID TOKEN')
      return NextResponse.redirect(new URL('/login', req.url))
   }

   const response = NextResponse.next()

   try {
      const { sub } = await verifyJWT<{ sub: string }>(token)
      response.headers.set('X-USER-ID', sub)
   } catch (error) {
      if (isTargetingAPI()) {
         return getErrorResponse(401, 'UNAUTHORIZED')
      }

      const redirect = NextResponse.redirect(new URL(`/login`, req.url))
      redirect.cookies.delete('token')
      redirect.cookies.delete('logged-in')
      return redirect
   }

   return response
}

export const config = {
   matcher: ['/api/:path*'],
}
