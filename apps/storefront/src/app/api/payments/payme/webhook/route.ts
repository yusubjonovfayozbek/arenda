import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isDatabaseConfigured } from '@/lib/prisma'
import { toUzsAmount } from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

function rpcError(id: any, code: number, messageUz: string, data?: string) {
   return NextResponse.json({
      jsonrpc: '2.0',
      id: id ?? null,
      error: {
         code,
         message: {
            uz: messageUz,
            ru: messageUz,
            en: messageUz,
         },
         ...(data ? { data } : {}),
      },
   })
}

function verifyPaymeAuth(req: NextRequest): boolean {
   const secretKey = process.env.PAYME_SECRET_KEY?.trim()
   if (!secretKey) return false

   const auth = req.headers.get('authorization') || ''
   if (!auth.startsWith('Basic ')) return false

   const decoded = Buffer.from(auth.slice(6).trim(), 'base64').toString('utf8')
   const expected = `Paycom:${secretKey}`

   const a = Buffer.from(decoded)
   const b = Buffer.from(expected)
   if (a.length !== b.length) return false
   return crypto.timingSafeEqual(a, b)
}

export async function POST(req: NextRequest) {
   let rpcId: any = null
   try {
      if (!isDatabaseConfigured()) {
         return rpcError(null, -32400, 'Database not configured')
      }

      const body = await req.json().catch(() => null)
      rpcId = body?.id ?? null

      if (!verifyPaymeAuth(req)) {
         return rpcError(rpcId, -32504, 'Avtorizatsiya xatosi')
      }

      const method = body?.method
      const params = body?.params || {}
      const rentalId = String(params?.account?.rental_id || params?.account?.order_id || '').trim()

      if (method === 'CheckPerformTransaction') {
         const rental = rentalId
            ? await prisma.rental.findUnique({ where: { id: rentalId } })
            : null
         if (!rental) {
            return rpcError(rpcId, -31050, 'Buyurtma topilmadi', 'rental_id')
         }
         if (rental.paymentStatus === 'PAID' || rental.status === 'CANCELLED') {
            return rpcError(rpcId, -31050, 'Buyurtma to‘lov uchun yopiq', 'rental_id')
         }

         const expectedTiyin =
            Math.round(rental.paidAmountUzs || toUzsAmount(rental.totalAmount)) * 100
         if (Number(params.amount) !== expectedTiyin) {
            return rpcError(rpcId, -31001, 'Noto‘g‘ri to‘lov summasi')
         }

         return NextResponse.json({
            jsonrpc: '2.0',
            id: rpcId,
            result: { allow: true },
         })
      }

      if (method === 'CreateTransaction') {
         const paymeTxId = String(params?.id || '').trim()
         const rental = rentalId
            ? await prisma.rental.findUnique({ where: { id: rentalId } })
            : null

         if (!rental) {
            return rpcError(rpcId, -31050, 'Buyurtma topilmadi', 'rental_id')
         }

         const expectedTiyin =
            Math.round(rental.paidAmountUzs || toUzsAmount(rental.totalAmount)) * 100
         if (Number(params.amount) !== expectedTiyin) {
            return rpcError(rpcId, -31001, 'Noto‘g‘ri to‘lov summasi')
         }

         const meta = (rental.paymentMetadata as Record<string, any>) || {}
         if (rental.providerTransactionId && rental.providerTransactionId !== paymeTxId) {
            return rpcError(rpcId, -31050, 'Boshqa tranzaksiya faol', 'rental_id')
         }

         const createTime = meta.paymeCreateTime || Date.now()
         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentMethod: 'payme',
               paymentProvider: 'PAYME',
               paymentStatus: rental.paymentStatus === 'PAID' ? 'PAID' : 'PROCESSING',
               providerTransactionId: paymeTxId,
               paymentMetadata: {
                  ...meta,
                  paymeState: meta.paymeState || 1,
                  paymeCreateTime: createTime,
               },
            },
         })

         return NextResponse.json({
            jsonrpc: '2.0',
            id: rpcId,
            result: {
               create_time: createTime,
               transaction: rental.id,
               state: meta.paymeState || 1,
            },
         })
      }

      if (method === 'PerformTransaction') {
         const paymeTxId = String(params?.id || '').trim()
         const rental = await prisma.rental.findFirst({
            where: { providerTransactionId: paymeTxId },
         })
         if (!rental) {
            return rpcError(rpcId, -31003, 'Tranzaksiya topilmadi')
         }

         const meta = (rental.paymentMetadata as Record<string, any>) || {}
         const performTime = meta.paymePerformTime || Date.now()

         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentStatus: 'PAID',
               paidAt: rental.paidAt || new Date(performTime),
               expiresAt: null,
               paymentMetadata: {
                  ...meta,
                  paymeState: 2,
                  paymePerformTime: performTime,
               },
            },
         })

         return NextResponse.json({
            jsonrpc: '2.0',
            id: rpcId,
            result: {
               transaction: rental.id,
               perform_time: performTime,
               state: 2,
            },
         })
      }

      if (method === 'CancelTransaction') {
         const paymeTxId = String(params?.id || '').trim()
         const rental = await prisma.rental.findFirst({
            where: { providerTransactionId: paymeTxId },
         })
         if (!rental) {
            return rpcError(rpcId, -31003, 'Tranzaksiya topilmadi')
         }

         const meta = (rental.paymentMetadata as Record<string, any>) || {}
         const cancelTime = meta.paymeCancelTime || Date.now()
         const nextState = rental.paymentStatus === 'PAID' ? -2 : -1

         await prisma.rental.update({
            where: { id: rental.id },
            data: {
               paymentStatus: nextState === -2 ? 'REFUNDED' : 'CANCELLED',
               status: 'CANCELLED',
               paymentMetadata: {
                  ...meta,
                  paymeState: nextState,
                  paymeCancelTime: cancelTime,
                  reason: params?.reason,
               },
            },
         })

         return NextResponse.json({
            jsonrpc: '2.0',
            id: rpcId,
            result: {
               transaction: rental.id,
               cancel_time: cancelTime,
               state: nextState,
            },
         })
      }

      if (method === 'CheckTransaction') {
         const paymeTxId = String(params?.id || '').trim()
         const rental = await prisma.rental.findFirst({
            where: { providerTransactionId: paymeTxId },
         })
         if (!rental) {
            return rpcError(rpcId, -31003, 'Tranzaksiya topilmadi')
         }
         const meta = (rental.paymentMetadata as Record<string, any>) || {}
         return NextResponse.json({
            jsonrpc: '2.0',
            id: rpcId,
            result: {
               create_time: meta.paymeCreateTime || 0,
               perform_time: meta.paymePerformTime || 0,
               cancel_time: meta.paymeCancelTime || 0,
               transaction: rental.id,
               state: meta.paymeState || 1,
               reason: meta.reason ?? null,
            },
         })
      }

      return rpcError(rpcId, -32601, 'Metod topilmadi')
   } catch (error) {
      console.error('[Payme Webhook Error]', error)
      return rpcError(rpcId, -32400, 'Ichki server xatosi')
   }
}
