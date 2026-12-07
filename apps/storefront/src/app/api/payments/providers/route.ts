import { NextResponse } from 'next/server'
import { isDatabaseConfigured } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
   return NextResponse.json({
      databaseConfigured: isDatabaseConfigured(),
      providers: {
         payme: {
            configured: Boolean(process.env.PAYME_MERCHANT_ID?.trim()),
            mode: process.env.PAYME_SECRET_KEY?.trim() ? 'live_webhook' : 'checkout_only',
         },
         click: {
            configured: Boolean(
               process.env.CLICK_MERCHANT_ID?.trim() &&
                  process.env.CLICK_SERVICE_ID?.trim()
            ),
            mode: process.env.CLICK_SECRET_KEY?.trim() ? 'live_webhook' : 'checkout_only',
         },
         uzum: {
            configured: Boolean(process.env.UZUM_SERVICE_ID?.trim()),
            mode: process.env.UZUM_SECRET_KEY?.trim() ? 'live_webhook' : 'checkout_only',
         },
         cash: {
            configured: true,
            mode: 'in_person',
         },
      },
   })
}
