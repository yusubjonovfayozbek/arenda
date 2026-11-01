import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/jwt'
import {
   findUserById,
   findUserByLogin,
   isUserAdmin,
   isUserSuperAdmin,
} from '@/lib/users-store'
import {
   getAllBlogs,
   createBlog,
   deleteBlog,
   getBlogBySlug,
} from '@/lib/news-store'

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

   const isSuperCookie = req.cookies.get('is_super_admin')?.value === 'true'
   if (isSuperCookie) {
      return findUserByLogin('admin')
   }

   const isAdminCookie = req.cookies.get('is_admin')?.value === 'true'
   if (isAdminCookie) {
      return { id: 'admin_cookie', name: 'Admin', role: 'ADMIN' }
   }

   return null
}

// 1. GET: Fetch all news/blogs
export async function GET() {
   try {
      const blogs = getAllBlogs()
      return NextResponse.json({
         status: 'success',
         news: blogs,
         total: blogs.length,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Yangiliklarni yuklashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

// 2. POST: Create a new news/blog post (Admin only)
export async function POST(req: NextRequest) {
   try {
      const caller = await resolveCaller(req)
      const isAdmin =
         Boolean(caller && (isUserAdmin(caller as any) || isUserSuperAdmin(caller as any))) ||
         req.cookies.get('is_admin')?.value === 'true' ||
         req.cookies.get('is_super_admin')?.value === 'true'

      if (!isAdmin) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat adminlar yangilik kirita oladi.' },
            { status: 403 }
         )
      }

      const body = await req.json()
      const { title, description, content, image, categories, authorName } = body

      if (!title || !title.trim()) {
         return NextResponse.json(
            { error: 'Yangilik sarlavhasi (Title) kiritilishi shart' },
            { status: 400 }
         )
      }

      if (!description || !description.trim()) {
         return NextResponse.json(
            { error: 'Qisqacha tavsif (Description) kiritilishi shart' },
            { status: 400 }
         )
      }

      const created = createBlog({
         title: title.trim(),
         description: description.trim(),
         content: content?.trim() || description.trim(),
         image: image?.trim() || undefined,
         categories: categories || ['Yangiliklar'],
         authorName: authorName?.trim() || (caller as any)?.name || 'Admin',
      })

      return NextResponse.json({
         status: 'success',
         message: 'Yangi maqola / yangilik muvaffaqiyatli chop etildi!',
         news: created,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Yangilik kiritishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

// 3. DELETE: Remove news/blog post by slug (Admin only)
export async function DELETE(req: NextRequest) {
   try {
      const caller = await resolveCaller(req)
      const isAdmin =
         Boolean(caller && (isUserAdmin(caller as any) || isUserSuperAdmin(caller as any))) ||
         req.cookies.get('is_admin')?.value === 'true' ||
         req.cookies.get('is_super_admin')?.value === 'true'

      if (!isAdmin) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat adminlar yangilikni o‘chira oladi.' },
            { status: 403 }
         )
      }

      const body = await req.json()
      const { slug } = body

      if (!slug) {
         return NextResponse.json(
            { error: 'Maqola slugi (slug) ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const existing = getBlogBySlug(slug)
      if (!existing) {
         return NextResponse.json(
            { error: 'Ushbu yangilik topilmadi' },
            { status: 404 }
         )
      }

      deleteBlog(slug)

      return NextResponse.json({
         status: 'success',
         message: 'Yangilik muvaffaqiyatli o‘chirildi',
         slug,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Yangilikni o‘chirishda xatolik' },
         { status: 500 }
      )
   }
}
