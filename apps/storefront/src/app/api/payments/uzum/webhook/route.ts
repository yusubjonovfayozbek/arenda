import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { toUzsAmount } from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

function verifyUzumSignature(rawBody: string, req: NextRequest): boolean {
   const secretKey = process.env.UZUM_SECRET_KEY?.trim()
   if (!secretKey) return false

   const signature = req.headers.get('x-signature') || ''
   if (signature) {
      const expectedHex = crypto
         .createHmac('sha256', secretKey)
         .update(rawBody)
         .digest('hex')
      const a = Buffer.from(signature.toLowerCase())
      const b = Buffer.from(expectedHex.toLowerCase())
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
         return true
      }
   }

   const authHeader = req.headers.get('authorization') || ''
   if (authHeader.startsWith('Bearer ')) {
      const token = Buffer.from(authHeader.slice(7).trim())
      const expected = Buffer.from(secretKey)
      if (token.length === expected.length && crypto.timingSafeEqual(token, expected)) {
         return true
      }
   }

   return false
}

export async function POST(req: NextRequest) {
   try {
      if (!isDatabaseConfigured()) {
         return NextResponse.json({ status: 'FAILED', error: 'Database not configured' }, { status: 503 })
      }

      const rawBody = await req.text()
      if (!verifyUzumSignature(rawBody, req)) {
         return NextResponse.json({ status: 'FAILED', error: 'Unauthorized' }, { status: 401 })
      }

      const body = JSON.parse(rawBody || '{}')
      const rentalId = String(body?.orderId || body?.params?.orderId || '').trim()
      const uzumTxId = String(body?.transId || body?.transactionId || '').trim()
      const callbackStatus = String(body?.status || '').toUpperCase()
      const amountTiyin = Number(body?.amount || 0)

      if (!rentalId) {
         return NextResponse.json({ status: 'FAILED', error: 'Missing orderId' }, { status: 400 })
      }

      const rental = await prisma.rental.findUnique({ where: { id: rentalId } })
      if (!rental) {
         return NextResponse.json({ status: 'FAILED', error: 'Order not found' }, { status: 404 })
      }

      const expectedTiyin =
         Math.round(rental.paidAmountUzs || toUzsAmount(rental.totalAmount)) * 100
      if (amountTiyin > 0 && Math.abs(amountTiyin - expectedTiyin) > 100) {
         return NextResponse.json({ status: 'FAILED', error: 'Amount mismatch' }, { status: 400 })
      }

      if (callbackStatus === 'CONFIRMED' || callbackStatus === 'PAID') {
         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'uzum',
               paymentProvider: 'UZUM',
               paymentStatus: 'PAID',
               providerTransactionId: uzumTxId || rental.providerTransactionId,
               paidAt: rental.paidAt || new Date(),
               expiresAt: null,
            },
         })
         return NextResponse.json({ status: 'CONFIRMED', transId: uzumTxId })
      }

      if (callbackStatus === 'FAILED' || callbackStatus === 'CANCELLED' || callbackStatus === 'REVERSED') {
         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentStatus: callbackStatus === 'REVERSED' ? 'REFUNDED' : callbackStatus,
               status: 'CANCELLED',
            },
         })
         return NextResponse.json({ status: callbackStatus })
      }

      return NextResponse.json({ status: 'OK' })
   } catch (error) {
      console.error('[Uzum Webhook Error]', error)
      return NextResponse.json({ status: 'FAILED', error: 'Internal error' }, { status: 500 })
   }
}
