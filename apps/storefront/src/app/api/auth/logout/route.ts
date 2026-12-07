import { NextRequest, NextResponse } from 'next/server'
import { clearSessionCookies, verifyOriginForMutation } from '@/lib/server-auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const response = NextResponse.redirect(new URL('/login', req.url))
   clearSessionCookies(response, req)
   return response
}

export async function POST(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const response = NextResponse.json({ success: true })
   clearSessionCookies(response, req)
   return response
}

