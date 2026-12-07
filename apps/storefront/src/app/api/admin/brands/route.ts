import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/server-auth'
import {
   getAllBrands,
   createBrand,
   deleteBrand,
   updateBrand,
   getAllProducts,
} from '@/lib/products-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const brands = getAllBrands()
      const products = getAllProducts()

      // Calculate product count per brand
      const brandsWithCount = brands.map((brand) => {
         const count = products.filter(
            (p) => String(p.brandId || p.brand?.id).toLowerCase() === String(brand.id).toLowerCase()
         ).length
         return {
            ...brand,
            productCount: count,
         }
      })

      return NextResponse.json({
         status: 'success',
         brands: brandsWithCount,
         total: brands.length,
      })
   } catch (error: any) {
      console.error('[ADMIN_BRANDS_GET]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Brendlarni yuklashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function POST(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const { title, description, logo } = body

      if (!title || !String(title).trim()) {
         return NextResponse.json(
            { status: 'error', message: 'Iltimos, brend nomini kiriting' },
            { status: 400 }
         )
      }

      const cleanTitle = String(title).trim()
      const existing = getAllBrands().find(
         (b) => b.title.toLowerCase() === cleanTitle.toLowerCase()
      )

      if (existing) {
         return NextResponse.json(
            { status: 'error', message: `"${cleanTitle}" nomli brend allaqachon mavjud` },
            { status: 400 }
         )
      }

      const newBrand = createBrand({
         title: cleanTitle,
         description: description ? String(description).trim() : undefined,
         logo: logo ? String(logo).trim() : undefined,
      })

      // Persist to Prisma / PostgreSQL
      try {
         await prisma.brand.upsert({
            where: { id: newBrand.id },
            update: {
               title: newBrand.title,
               description: newBrand.description,
               logo: newBrand.logo,
            },
            create: {
               id: newBrand.id,
               title: newBrand.title,
               description: newBrand.description,
               logo: newBrand.logo,
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma brand sync skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: `"${newBrand.title}" brendi muvaffaqiyatli saqlandi!`,
         brand: newBrand,
         brands: getAllBrands(),
      })
   } catch (error: any) {
      console.error('[ADMIN_BRANDS_POST]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Brend qo‘shishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function PUT(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const { id, title, description, logo } = body

      if (!id) {
         return NextResponse.json(
            { status: 'error', message: 'Brend ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const updated = updateBrand(id, {
         title: title ? String(title).trim() : undefined,
         description: description !== undefined ? String(description).trim() : undefined,
         logo: logo ? String(logo).trim() : undefined,
      })

      if (!updated) {
         return NextResponse.json(
            { status: 'error', message: 'Brend topilmadi' },
            { status: 404 }
         )
      }

      // Persist to Prisma / PostgreSQL
      try {
         await prisma.brand.update({
            where: { id },
            data: {
               ...(title ? { title: String(title).trim() } : {}),
               ...(description !== undefined ? { description: String(description).trim() } : {}),
               ...(logo !== undefined ? { logo: String(logo).trim() } : {}),
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma brand update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Brend muvaffaqiyatli yangilandi',
         brand: updated,
         brands: getAllBrands(),
      })
   } catch (error: any) {
      console.error('[ADMIN_BRANDS_PUT]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Brendni yangilashda xatolik' },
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
            { status: 'error', message: 'O‘chiriladigan brend ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      // Check if products are using this brand
      const products = getAllProducts()
      const inUse = products.some(
         (p) => String(p.brandId || p.brand?.id).toLowerCase() === String(id).toLowerCase()
      )

      if (inUse) {
         return NextResponse.json(
            {
               status: 'error',
               message: 'Ushbu brendga biriktirilgan mahsulotlar mavjud. Avval mahsulotlar brendini o‘zgartiring.',
            },
            { status: 400 }
         )
      }

      const success = deleteBrand(id)
      if (!success) {
         return NextResponse.json(
            { status: 'error', message: 'Brend topilmadi yoki o‘chirib bo‘lmadi' },
            { status: 404 }
         )
      }

      // Delete from Prisma / PostgreSQL
      try {
         await prisma.brand.delete({
            where: { id },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma brand delete skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Brend muvaffaqiyatli o‘chirildi',
         brands: getAllBrands(),
      })
   } catch (error: any) {
      console.error('[ADMIN_BRANDS_DELETE]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Brendni o‘chirishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
