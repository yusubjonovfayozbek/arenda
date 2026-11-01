import { NextRequest, NextResponse } from 'next/server'
import { getErrorResponse } from '@/lib/utils'
import { sendOtpEmail } from '@/lib/notifier'
import { saveUserOtp, normalizeEmail, findUserByEmail } from '@/lib/users-store'
import prisma from '@/lib/prisma'

export async function POST(req: NextRequest) {
   try {
      const { email, name, isLogin } = await req.json().catch(() => ({}))
      const normalizedEmail = normalizeEmail(email)
      const customerName = name ? String(name).trim() : undefined

      if (!normalizedEmail || !normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
         return getErrorResponse(400, 'Iltimos, to‘g‘ri email manzilini kiriting (masalan: siz@gmail.com)')
      }

      // If user is trying to login with OTP, check if account exists
      if (isLogin) {
         const existingUser = findUserByEmail(normalizedEmail)
         if (!existingUser) {
            return getErrorResponse(404, 'Bunday email bilan akkaunt topilmadi. Iltimos ro‘yxatdan o‘ting.')
         }
      }

      // Generate a real 5-digit random OTP
      const OTP = Math.floor(10000 + Math.random() * 90000).toString()

      // Save OTP to in-memory store
      saveUserOtp(normalizedEmail, OTP)

      // Also sync with prisma user if needed
      try {
         await prisma.user.upsert({
            where: { email: normalizedEmail },
            update: {
               OTP,
               ...(customerName ? { name: customerName } : {}),
            },
            create: {
               email: normalizedEmail,
               name: customerName,
               OTP,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma sync skipped:', dbErr)
      }

      // Send real email via notifier (SMTP or Ethereal test inbox)
      const emailResult = await sendOtpEmail({
         to: normalizedEmail,
         name: customerName,
         code: OTP,
      })

      return NextResponse.json({
         status: 'success',
         email: normalizedEmail,
         OTP, // Returned so UI can display in real-time notification
         previewUrl: emailResult.previewUrl || null,
         provider: emailResult.provider,
         message: 'Tasdiqlash kodi pochtangizga muvaffaqiyatli yuborildi',
      })
   } catch (error: any) {
      console.error('[EMAIL_OTP_TRY]', error)
      return getErrorResponse(500, error.message || 'Tasdiqlash kodini yuborishda xatolik yuz berdi')
   }
}
