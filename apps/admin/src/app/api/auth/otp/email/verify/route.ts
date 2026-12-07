import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'

export async function POST(req: NextRequest) {
   try {
      const expiryMinutes = 30 * 24 * 60

      let { email, OTP } = await req.json()

      email = email.toString().toLowerCase()

      const user = await prisma.owner.findFirstOrThrow({
         where: { email, OTP },
      })

      const token = await signJWT(
         { sub: user.id },
         { exp: `${expiryMinutes}m` }
      )

      const tokenMaxAge = expiryMinutes * 60
      const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')
      const isHttps = proto === 'https'
      const sameSite = isHttps ? 'none' : 'lax'

      const response = NextResponse.json({
         status: 'success',
      })

      response.cookies.set({
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: isHttps,
         sameSite,
         maxAge: tokenMaxAge,
      })
      response.cookies.set({
         name: 'logged-in',
         value: 'true',
         path: '/',
         secure: isHttps,
         sameSite,
         maxAge: tokenMaxAge,
      })

      return response
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'failed validations', error)
      }

      return getErrorResponse(500, error.message)
   }
}
