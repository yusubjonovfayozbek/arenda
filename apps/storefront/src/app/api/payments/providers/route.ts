import { NextResponse } from 'next/server'
import { isDatabaseConfigured } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
   const paymeLive = Boolean(process.env.PAYME_MERCHANT_ID?.trim())
   const clickLive = Boolean(
      process.env.CLICK_MERCHANT_ID?.trim() && process.env.CLICK_SERVICE_ID?.trim()
   )
   const uzumLive = Boolean(process.env.UZUM_SERVICE_ID?.trim())

   return NextResponse.json({
      databaseConfigured: isDatabaseConfigured(),
      providers: {
         payme: {
            configured: true,
            live: paymeLive,
            mode: paymeLive
               ? process.env.PAYME_SECRET_KEY?.trim()
                  ? 'live_webhook'
                  : 'checkout_only'
               : 'demo',
         },
         click: {
            configured: true,
            live: clickLive,
            mode: clickLive
               ? process.env.CLICK_SECRET_KEY?.trim()
                  ? 'live_webhook'
                  : 'checkout_only'
               : 'demo',
         },
         uzum: {
            configured: true,
            live: uzumLive,
            mode: uzumLive
               ? process.env.UZUM_SECRET_KEY?.trim()
                  ? 'live_webhook'
                  : 'checkout_only'
               : 'demo',
         },
         cash: {
            configured: true,
            live: true,
            mode: 'in_person',
         },
      },
   })
}
