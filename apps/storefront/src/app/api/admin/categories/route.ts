import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/server-auth'
import {
   getAllCategories,
   createCategory,
   deleteCategory,
   updateCategory,
   getAllProducts,
} from '@/lib/products-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const categories = getAllCategories()
      const products = getAllProducts()

      // Calculate product count per category
      const categoriesWithCount = categories.map((cat) => {
         const count = products.filter((p) =>
            p.categories?.some((c) => String(c.id).toLowerCase() === String(cat.id).toLowerCase())
         ).length
         return {
            ...cat,
            productCount: count,
         }
      })

      return NextResponse.json({
         status: 'success',
         categories: categoriesWithCount,
         total: categories.length,
      })
   } catch (error: any) {
      console.error('[ADMIN_CATEGORIES_GET]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Kategoriyalarni yuklashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function POST(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const { title, description } = body

      if (!title || !String(title).trim()) {
         return NextResponse.json(
            { status: 'error', message: 'Iltimos, kategoriya nomini kiriting' },
            { status: 400 }
         )
      }

      const cleanTitle = String(title).trim()
      const existing = getAllCategories().find(
         (c) => c.title.toLowerCase() === cleanTitle.toLowerCase()
      )

      if (existing) {
         return NextResponse.json(
            { status: 'error', message: `"${cleanTitle}" nomli kategoriya allaqachon mavjud` },
            { status: 400 }
         )
      }

      const newCategory = createCategory({
         title: cleanTitle,
         description: description ? String(description).trim() : undefined,
      })

      // Persist to Prisma / PostgreSQL
      try {
         await prisma.category.upsert({
            where: { id: newCategory.id },
            update: {
               title: newCategory.title,
               description: newCategory.description,
            },
            create: {
               id: newCategory.id,
               title: newCategory.title,
               description: newCategory.description,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma category sync skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: `"${newCategory.title}" kategoriyasi muvaffaqiyatli saqlandi!`,
         category: newCategory,
         categories: getAllCategories(),
      })
   } catch (error: any) {
      console.error('[ADMIN_CATEGORIES_POST]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Kategoriya qo‘shishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function PUT(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const { id, title, description } = body

      if (!id) {
         return NextResponse.json(
            { status: 'error', message: 'Kategoriya ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const updated = updateCategory(id, {
         title: title ? String(title).trim() : undefined,
         description: description !== undefined ? String(description).trim() : undefined,
      })

      if (!updated) {
         return NextResponse.json(
            { status: 'error', message: 'Kategoriya topilmadi' },
            { status: 404 }
         )
      }

      // Persist to Prisma / PostgreSQL
      try {
         await prisma.category.update({
            where: { id },
            data: {
               ...(title ? { title: String(title).trim() } : {}),
               ...(description !== undefined ? { description: String(description).trim() } : {}),
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma category update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Kategoriya muvaffaqiyatli yangilandi',
         category: updated,
         categories: getAllCategories(),
      })
   } catch (error: any) {
      console.error('[ADMIN_CATEGORIES_PUT]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Kategoriyani yangilashda xatolik' },
         { status: 500 }
      )
   }
}

export async function DELETE(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const { searchParams } = new URL(req.url)
      const id = searchParams.get('id')

      if (!id) {
         return NextResponse.json(
            { status: 'error', message: 'O‘chiriladigan kategoriya ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      // Check if products are using this category
      const products = getAllProducts()
      const inUse = products.some((p) =>
         p.categories?.some((c) => String(c.id).toLowerCase() === String(id).toLowerCase())
      )

      if (inUse) {
         return NextResponse.json(
            {
               status: 'error',
               message: 'Ushbu kategoriyada mahsulotlar mavjud. Avval mahsulotlarni boshqa kategoriyaga o‘tkazing yoki o‘chiring.',
            },
            { status: 400 }
         )
      }

      const success = deleteCategory(id)
      if (!success) {
         return NextResponse.json(
            { status: 'error', message: 'Kategoriya topilmadi yoki o‘chirib bo‘lmadi' },
            { status: 404 }
         )
      }

      // Delete from Prisma / PostgreSQL
      try {
         await prisma.category.delete({
            where: { id },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma category delete skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Kategoriya muvaffaqiyatli o‘chirildi',
         categories: getAllCategories(),
      })
   } catch (error: any) {
      console.error('[ADMIN_CATEGORIES_DELETE]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Kategoriyani o‘chirishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
