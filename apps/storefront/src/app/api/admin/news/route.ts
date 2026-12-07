import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/server-auth'
import {
   getAllBlogs,
   createBlog,
   updateBlog,
   deleteBlog,
} from '@/lib/news-store'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// 1. GET: Fetch all news/blogs (reads from Prisma DB first, falls back to disk/store)
export async function GET() {
   try {
      let blogs = getAllBlogs()
      try {
         const dbBlogs = await prisma.blog.findMany({
            include: { author: true },
            orderBy: { createdAt: 'desc' },
         })
         if (Array.isArray(dbBlogs) && dbBlogs.length > 0) {
            blogs = dbBlogs
         }
      } catch (dbErr) {
         console.warn('[AdminNews GET] Falling back to local blogs store:', dbErr)
      }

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

// 2. POST: Create a new news/blog post (Admin only, dual-write to PostgreSQL & Store)
export async function POST(req: NextRequest) {
   const { user: caller, errorResponse } = await requireAdmin(req)
   if (errorResponse || !caller) return errorResponse!

   try {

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

      const authorTitle = authorName?.trim() || (caller as any)?.name || 'Arenda.uz Tahririyati'

      // Always create in store first (to compute clean slug and defaults)
      const created = createBlog({
         title: title.trim(),
         description: description.trim(),
         content: content?.trim() || description.trim(),
         image: image?.trim() || undefined,
         categories: categories || ['Yangiliklar'],
         authorName: authorTitle,
      })

      // Persist directly to Prisma / PostgreSQL Database
      try {
         // Ensure default author exists in DB
         const authorId = 'author_admin'
         await prisma.author.upsert({
            where: { id: authorId },
            update: { name: authorTitle },
            create: {
               id: authorId,
               name: authorTitle,
               email: 'admin@arenda.uz',
            },
         }).catch(() => {})

         await prisma.blog.upsert({
            where: { slug: created.slug },
            update: {
               title: created.title,
               description: created.description,
               content: created.content,
               image: created.image,
               categories: created.categories,
               keywords: created.keywords || ['arenda', 'yangilik'],
            },
            create: {
               slug: created.slug,
               title: created.title,
               description: created.description,
               content: created.content,
               image: created.image,
               categories: created.categories,
               keywords: created.keywords || ['arenda', 'yangilik'],
               authorId: authorId,
            },
         })
         console.log(`[News POST] Successfully persisted blog "${created.slug}" to PostgreSQL`)
      } catch (dbErr) {
         console.warn('[News POST] Prisma DB sync skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Yangi maqola / yangilik muvaffaqiyatli saqlandi va chop etildi!',
         news: created,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Yangilik kiritishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

// 3. PUT: Update existing news/blog post
export async function PUT(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {

      const body = await req.json()
      const { slug, title, description, content, image, categories } = body

      if (!slug) {
         return NextResponse.json(
            { error: 'Yangilik slugi (slug) ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const updates: any = {}
      if (title) updates.title = String(title).trim()
      if (description) updates.description = String(description).trim()
      if (content !== undefined) updates.content = String(content).trim()
      if (image) updates.image = String(image).trim()
      if (categories) {
         updates.categories = Array.isArray(categories) ? categories : [String(categories)]
      }

      const updated = updateBlog(slug, updates)

      // Persist update to Prisma / PostgreSQL
      try {
         await prisma.blog.update({
            where: { slug },
            data: updates,
         })
      } catch (dbErr) {
         console.warn('[News PUT] Prisma blog update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Yangilik muvaffaqiyatli yangilandi',
         news: updated,
      })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Yangilikni yangilashda xatolik' },
         { status: 500 }
      )
   }
}

// 4. DELETE: Remove news/blog post by slug (Admin only)
export async function DELETE(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {

      const body = await req.json().catch(() => ({}))
      const slug = body.slug || new URL(req.url).searchParams.get('slug')

      if (!slug) {
         return NextResponse.json(
            { error: 'Maqola slugi (slug) ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      deleteBlog(slug)

      // Delete from Prisma / PostgreSQL
      try {
         await prisma.blog.delete({
            where: { slug },
         })
         console.log(`[News DELETE] Successfully deleted blog "${slug}" from PostgreSQL`)
      } catch (dbErr) {
         console.warn('[News DELETE] Prisma blog delete skipped:', dbErr)
      }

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
