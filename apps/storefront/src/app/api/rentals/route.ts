import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyOriginForMutation } from '@/lib/server-auth'
import {
   getAllRentals,
   getRentalsByProductId,
   isRangeAvailable,
   createNewRental,
} from '@/lib/rentals-store'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
   const { searchParams } = new URL(request.url)
   const productId = searchParams.get('productId')

   if (productId) {
      const productRentals = getRentalsByProductId(productId)
      const bookedRanges = productRentals.map((r) => ({
         id: r.id,
         startDate: r.startDate,
         endDate: r.endDate,
         status: r.status,
      }))
      return NextResponse.json({
         productId,
         bookedRanges,
         rentals: productRentals,
      })
   }

   // Faqat to‘lovi to‘liq amalga oshirilgan arendalar ko‘rinadi
   let paidRentals = getAllRentals().filter((r) => r.paymentStatus === 'PAID')
   try {
      const dbRentals = await prisma.rental.findMany({
         where: { paymentStatus: 'PAID' },
         orderBy: { createdAt: 'desc' },
      })
      if (Array.isArray(dbRentals) && dbRentals.length > 0) {
         paidRentals = dbRentals
      }
   } catch {
      // Fallback to in-memory
   }
   return NextResponse.json(paidRentals)
}

export async function POST(request: NextRequest) {
   const originError = verifyOriginForMutation(request)
   if (originError) return originError

   try {
      const body = await request.json()
      const {
         productId,
         startDate,
         endDate,
         customerName,
         customerPhone,
         customerEmail,
         paymentMethod,
         paymentStatus,
         transactionId,
         paidAmountUzs,
         paymeReceiptUrl,
      } = body

      // 1. To‘lov qat'iy tekshiruvi: to‘lov qilinmasa rasmiylashtirilmasin
      if (paymentStatus !== 'PAID') {
         return NextResponse.json(
            { error: 'Arendani rasmiylashtirish uchun to‘lov to‘liq amalga oshirilishi shart. To‘lov qilinmagan buyurtmalar qabul qilinmaydi.' },
            { status: 400 }
         )
      }

      if (!transactionId) {
         return NextResponse.json(
            { error: 'To‘lov tranzaksiya identifikatori (transactionId) topilmadi.' },
            { status: 400 }
         )
      }

      if (!productId || !startDate || !endDate) {
         return NextResponse.json(
            { error: 'Mahsulot va arenda sanalari (startDate, endDate) ko‘rsatilishi shart.' },
            { status: 400 }
         )
      }

      const start = new Date(startDate)
      const end = new Date(endDate)

      if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
         return NextResponse.json(
            { error: 'Noto‘g‘ri sanalar tanlangan.' },
            { status: 400 }
         )
      }

      // Check date availability (overlap check)
      const { available, conflictingRental } = isRangeAvailable(
         productId,
         startDate,
         endDate
      )

      if (!available) {
         return NextResponse.json(
            {
               error: 'Bu sanalarda mahsulot allaqachon band qilingan.',
               conflictingRange: {
                  startDate: conflictingRental?.startDate,
                  endDate: conflictingRental?.endDate,
               },
            },
            { status: 409 }
         )
      }

      // Get product details
      const product = await prisma.product.findUnique({
         where: { id: productId },
      })

      if (!product) {
         return NextResponse.json(
            { error: 'Mahsulot topilmadi.' },
            { status: 404 }
         )
      }

      // Calculate days: difference in days + 1
      const diffTime = Math.abs(end.getTime() - start.getTime())
      const days = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1)

      const dailyPrice = product.discount > 0 ? product.price - product.discount : product.price
      // Deposit (zalog puli): product deposit or 50% of 1 day rent
      const deposit = product.deposit && product.deposit > 0
         ? product.deposit
         : Math.max(50000, Math.round(dailyPrice * 0.5))
      const rentTotal = days * dailyPrice
      const totalAmount = rentTotal + deposit

      // Create booking with payment information
      const newRental = createNewRental({
         productId: product.id,
         productTitle: product.title,
         productImage: product.images?.[0] || '',
         customerName: customerName?.trim() || 'Mijoz',
         customerEmail: customerEmail?.trim() || 'mijoz@example.com',
         customerPhone: customerPhone?.trim() || '+998 90 000 00 00',
         startDate,
         endDate,
         days,
         dailyPrice,
         deposit,
         totalAmount,
         status: 'PENDING',
         isDepositRefunded: false,
         depositRefundedAt: null,
         paymentMethod: paymentMethod || 'payme',
         paymentStatus: paymentStatus || 'PAID',
         transactionId: transactionId || `PAYME_${Date.now()}`,
         paidAt: paymentStatus === 'PAID' ? new Date().toISOString() : undefined,
         paidAmountUzs: Number(paidAmountUzs) > 0 ? Math.round(Number(paidAmountUzs)) : Math.round(totalAmount),
         paymeReceiptUrl: paymeReceiptUrl || undefined,
      })

      // Persist directly to Prisma / PostgreSQL
      try {
         await prisma.rental.create({
            data: {
               id: newRental.id,
               productId: newRental.productId,
               productTitle: newRental.productTitle,
               productImage: newRental.productImage,
               customerName: newRental.customerName,
               customerEmail: newRental.customerEmail,
               customerPhone: newRental.customerPhone,
               startDate: newRental.startDate,
               endDate: newRental.endDate,
               days: newRental.days,
               dailyPrice: newRental.dailyPrice,
               deposit: newRental.deposit,
               totalAmount: newRental.totalAmount,
               status: newRental.status,
               isDepositRefunded: newRental.isDepositRefunded,
               paymentMethod: newRental.paymentMethod,
               paymentStatus: newRental.paymentStatus,
               transactionId: newRental.transactionId,
               paidAmountUzs: newRental.paidAmountUzs,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma rental sync skipped:', dbErr)
      }

      return NextResponse.json(newRental, { status: 201 })
   } catch (error) {
      console.error('Rental POST error:', error)
      return NextResponse.json(
         { error: 'Arenda buyurtmasini yaratishda xatolik yuz berdi.' },
         { status: 500 }
      )
   }
}
