import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function getGoogleClientId(): string {
   return (
      process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ID ||
      process.env.GOOGLE_OAUTH_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      '758225168667-t0irrglpgv502m2h8eaf8ad5om57tdph.apps.googleusercontent.com'
   )
}

export async function GET(req: NextRequest) {
   const origin = req.nextUrl.origin
   const redirectUri = `${origin}/api/auth/google/callback`
   const clientId = getGoogleClientId()

   const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      access_type: 'offline',
   })

   const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`

   return NextResponse.json({
      status: 'success',
      url,
      clientId,
      redirectUri,
   })
}
