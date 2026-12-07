import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { toUzsAmount } from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

function verifyClickSign(params: Record<string, string>, secretKey: string): boolean {
   const {
      click_trans_id = '',
      service_id = '',
      merchant_trans_id = '',
      merchant_prepare_id = '',
      amount = '',
      action = '',
      sign_time = '',
      sign_string = '',
   } = params

   const raw =
      action === '1'
         ? `${click_trans_id}${service_id}${secretKey}${merchant_trans_id}${merchant_prepare_id}${amount}${action}${sign_time}`
         : `${click_trans_id}${service_id}${secretKey}${merchant_trans_id}${amount}${action}${sign_time}`

   const expectedHex = crypto.createHash('md5').update(raw).digest('hex')
   const actual = Buffer.from(String(sign_string).toLowerCase())
   const expected = Buffer.from(expectedHex.toLowerCase())
   if (actual.length !== expected.length) return false
   return crypto.timingSafeEqual(actual, expected)
}

export async function POST(req: NextRequest) {
   try {
      if (!isDatabaseConfigured()) {
         return NextResponse.json({ error: -8, error_note: 'Database not configured' })
      }

      const secretKey = process.env.CLICK_SECRET_KEY?.trim()
      if (!secretKey) {
         return NextResponse.json({ error: -1, error_note: 'SIGN CHECK FAILED!' })
      }

      const contentType = req.headers.get('content-type') || ''
      let payload: Record<string, string> = {}
      if (contentType.includes('application/x-www-form-urlencoded')) {
         const form = await req.formData()
         form.forEach((value, key) => {
            payload[key] = String(value)
         })
      } else {
         const json = await req.json().catch(() => ({}))
         for (const [k, v] of Object.entries(json || {})) {
            payload[k] = String(v ?? '')
         }
      }

      if (!verifyClickSign(payload, secretKey)) {
         return NextResponse.json({ error: -1, error_note: 'SIGN CHECK FAILED!' })
      }

      const action = payload.action
      const rentalId = payload.merchant_trans_id
      const clickTransId = payload.click_trans_id
      const amount = Number(payload.amount)

      const rental = rentalId
         ? await prisma.rental.findUnique({ where: { id: rentalId } })
         : null

      if (!rental) {
         return NextResponse.json({ error: -5, error_note: 'User/Order does not exist' })
      }

      const expectedUzs = Math.round(rental.paidAmountUzs || toUzsAmount(rental.totalAmount))
      if (Math.abs(amount - expectedUzs) > 1) {
         return NextResponse.json({ error: -2, error_note: 'Incorrect parameter amount' })
      }

      if (rental.paymentStatus === 'PAID') {
         return NextResponse.json({ error: -4, error_note: 'Already paid' })
      }

      // Prepare (action=0)
      if (action === '0') {
         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'click',
               paymentProvider: 'CLICK',
               paymentStatus: 'PROCESSING',
               providerTransactionId: clickTransId,
            },
         })

         return NextResponse.json({
            click_trans_id: clickTransId,
            merchant_trans_id: rental.id,
            merchant_prepare_id: rental.id,
            error: 0,
            error_note: 'Success',
         })
      }

      // Complete (action=1)
      if (action === '1') {
         const errorCode = Number(payload.error || 0)
         if (errorCode < 0) {
            await prisma.rental.update({
               where: { id: rental.id },
               data: {
                  paymentStatus: 'CANCELLED',
                  status: 'CANCELLED',
               },
            })
            return NextResponse.json({
               click_trans_id: clickTransId,
               merchant_trans_id: rental.id,
               merchant_confirm_id: rental.id,
               error: -9,
               error_note: 'Transaction cancelled',
            })
         }

         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'click',
               paymentProvider: 'CLICK',
               paymentStatus: 'PAID',
               providerTransactionId: clickTransId,
               paidAt: new Date(),
               expiresAt: null,
            },
         })

         return NextResponse.json({
            click_trans_id: clickTransId,
            merchant_trans_id: rental.id,
            merchant_confirm_id: rental.id,
            error: 0,
            error_note: 'Success',
         })
      }

      return NextResponse.json({ error: -3, error_note: 'Action not found' })
   } catch (error) {
      console.error('[Click Webhook Error]', error)
      return NextResponse.json({ error: -8, error_note: 'Error in request from click' })
   }
}
