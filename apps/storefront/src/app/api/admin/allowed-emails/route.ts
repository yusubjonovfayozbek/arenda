import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, requireSuperAdmin } from '@/lib/server-auth'
import {
   isUserSuperAdmin,
   getAllowedAdminEmails,
   addAllowedAdminEmail,
   removeAllowedAdminEmail,
   normalizeEmail,
} from '@/lib/users-store'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// 1. GET: Get list of all allowed admin emails (Admin or Super Admin)
export async function GET(req: NextRequest) {
   const { user: caller, errorResponse } = await requireAdmin(req)
   if (errorResponse || !caller) return errorResponse!

   try {
      const isSuper = isUserSuperAdmin(caller)
      const emails = getAllowedAdminEmails()

      try {
         const dbAdmins = await prisma.user.findMany({
            where: { role: 'ADMIN' },
            select: { email: true },
         })
         if (Array.isArray(dbAdmins)) {
            for (const admin of dbAdmins) {
               if (admin.email && !emails.includes(admin.email.toLowerCase())) {
                  emails.push(admin.email.toLowerCase())
               }
            }
         }
      } catch {}

      return NextResponse.json({
         status: 'success',
         emails,
         isSuperAdmin: isSuper,
         callerEmail: caller.email || '',
      })
   } catch (error: any) {
      console.error('[ALLOWED_EMAILS_GET_ERROR]', error)
      return NextResponse.json(
         { error: error?.message || 'Admin emaillarini olishda xatolik' },
         { status: 500 }
      )
   }
}

// 2. POST: Add a new admin email (STRICTLY RESTRICTED TO SUPER ADMIN ONLY)
export async function POST(req: NextRequest) {
   const { errorResponse } = await requireSuperAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const { email } = await req.json().catch(() => ({}))
      const targetEmail = normalizeEmail(email)

      if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
         return NextResponse.json(
            { error: 'Iltimos, to‘g‘ri email manzilini kiriting (masalan: foydalanuvchi@gmail.com)' },
            { status: 400 }
         )
      }

      const result = addAllowedAdminEmail(targetEmail)

      try {
         await prisma.user.updateMany({
            where: { email: targetEmail },
            data: { role: 'ADMIN' },
         })
      } catch (dbErr) {
         console.warn('[AdminEmails POST] Prisma role update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: result.message,
         emails: result.emails,
         addedEmail: targetEmail,
      })
   } catch (error: any) {
      console.error('[ALLOWED_EMAILS_POST_ERROR]', error)
      return NextResponse.json(
         { error: error?.message || 'Admin emailini qo‘shishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

// 3. DELETE: Remove an admin email (STRICTLY RESTRICTED TO SUPER ADMIN ONLY)
export async function DELETE(req: NextRequest) {
   const { errorResponse } = await requireSuperAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const { email } = await req.json().catch(() => ({}))
      const targetEmail = normalizeEmail(email)

      if (!targetEmail) {
         return NextResponse.json(
            { error: 'Email manzili ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      if (targetEmail === 'admin@arenda.uz' || targetEmail === 'admin') {
         return NextResponse.json(
            { error: 'Bosh administratorni o‘chirib bo‘lmaydi' },
            { status: 400 }
         )
      }

      const result = removeAllowedAdminEmail(targetEmail)

      try {
         await prisma.user.updateMany({
            where: { email: targetEmail },
            data: { role: 'USER' },
         })
      } catch (dbErr) {
         console.warn('[AdminEmails DELETE] Prisma role update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: result.message,
         emails: result.emails,
      })
   } catch (error: any) {
      console.error('[ALLOWED_EMAILS_DELETE_ERROR]', error)
      return NextResponse.json(
         { error: error?.message || 'Admin emailini o‘chirishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
