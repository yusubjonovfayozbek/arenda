import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/jwt'
import {
   findUserById,
   findUserByLogin,
   isUserAdmin,
   isUserSuperAdmin,
   getAllowedAdminEmails,
   addAllowedAdminEmail,
   removeAllowedAdminEmail,
   normalizeEmail,
} from '@/lib/users-store'

async function resolveCaller(req: NextRequest) {
   let token = req.cookies.get('token')?.value
   if (!token && req.headers.get('Authorization')?.startsWith('Bearer ')) {
      token = req.headers.get('Authorization')?.substring(7)
   }

   if (token) {
      try {
         const { sub } = await verifyJWT<{ sub: string }>(token)
         if (sub) {
            const user = findUserById(sub)
            if (user) return user
         }
      } catch {
         // Invalid or expired token
      }
   }

   // Check super admin header or cookie
   const isSuperCookie = req.cookies.get('is_super_admin')?.value === 'true'
   if (isSuperCookie) {
      return findUserByLogin('admin')
   }

   return null
}

// 1. GET: Get list of all allowed admin emails
export async function GET(req: NextRequest) {
   try {
      const caller = await resolveCaller(req)
      const isSuper = caller ? isUserSuperAdmin(caller) : req.cookies.get('is_super_admin')?.value === 'true'
      const isAdmin = caller ? isUserAdmin(caller) : req.cookies.get('is_admin')?.value === 'true'

      if (!isAdmin && !isSuper) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Ushbu ma’lumot faqat adminlar uchun.' },
            { status: 403 }
         )
      }

      const emails = getAllowedAdminEmails()
      return NextResponse.json({
         status: 'success',
         emails,
         isSuperAdmin: isSuper,
         callerEmail: caller?.email || (isSuper ? 'admin@arenda.uz' : ''),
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
   try {
      const caller = await resolveCaller(req)
      const isSuper = caller ? isUserSuperAdmin(caller) : req.cookies.get('is_super_admin')?.value === 'true'

      // USER REQUIREMENT: "lekn boshqalar emailni kirgizolmasin"
      // Only the super admin account ('admin') has permission to add emails!
      if (!isSuper) {
         return NextResponse.json(
            {
               error: 'Taqiqlangan: Faqat Bosh Administrator (admin) yangi admin emaillarini kirita oladi. Boshqa akkauntlar email qo‘shish huquqiga ega emas.',
               code: 'SUPER_ADMIN_REQUIRED',
            },
            { status: 403 }
         )
      }

      const { email } = await req.json().catch(() => ({}))
      const targetEmail = normalizeEmail(email)

      if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
         return NextResponse.json(
            { error: 'Iltimos, to‘g‘ri email manzilini kiriting (masalan: foydalanuvchi@gmail.com)' },
            { status: 400 }
         )
      }

      const result = addAllowedAdminEmail(targetEmail)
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
   try {
      const caller = await resolveCaller(req)
      const isSuper = caller ? isUserSuperAdmin(caller) : req.cookies.get('is_super_admin')?.value === 'true'

      if (!isSuper) {
         return NextResponse.json(
            {
               error: 'Taqiqlangan: Faqat Bosh Administrator (admin) adminlik huquqini bekor qila oladi.',
               code: 'SUPER_ADMIN_REQUIRED',
            },
            { status: 403 }
         )
      }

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
