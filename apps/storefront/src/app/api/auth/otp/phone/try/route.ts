import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { sendOtpSms } from '@/lib/notifier'
import { saveUserOtp, normalizePhone, findUserByPhone } from '@/lib/users-store'
import prisma from '@/lib/prisma'

export async function POST(req: NextRequest) {
   try {
      const { phone, name, isLogin } = await req.json().catch(() => ({}))
      const normalizedPhone = normalizePhone(phone)
      const customerName = name ? String(name).trim() : undefined

      const digitsOnly = normalizedPhone.replace(/\D/g, '')
      if (digitsOnly.length < 7) {
         return getErrorResponse(400, 'Iltimos, to‘g‘ri telefon raqamini kiriting (+998...)')
      }

      // If logging in, check if user exists
      if (isLogin) {
         const existingUser = findUserByPhone(normalizedPhone)
         if (!existingUser) {
            return getErrorResponse(404, 'Bunday telefon raqami bilan akkaunt topilmadi. Iltimos ro‘yxatdan o‘ting.')
         }
      }

      // Generate a real 5-digit random OTP
      const OTP = Math.floor(10000 + Math.random() * 90000).toString()

      // Save OTP to in-memory store
      saveUserOtp(normalizedPhone, OTP)

      // Also sync with prisma user if needed
      try {
         await prisma.user.upsert({
            where: { phone: normalizedPhone },
            update: {
               OTP,
               ...(customerName ? { name: customerName } : {}),
            },
            create: {
               phone: normalizedPhone,
               name: customerName,
               OTP,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma sync skipped:', dbErr)
      }

      // Send SMS
      await sendOtpSms({
         to: normalizedPhone,
         code: OTP,
      })

      return NextResponse.json({
         status: 'success',
         phone: normalizedPhone,
         OTP,
         message: 'SMS tasdiqlash kodi yuborildi',
      })
   } catch (error: any) {
      console.error('[PHONE_OTP_TRY]', error)
      return getErrorResponse(500, error.message || 'SMS yuborishda xatolik yuz berdi')
   }
}
