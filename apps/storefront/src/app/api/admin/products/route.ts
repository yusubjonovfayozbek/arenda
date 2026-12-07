import { NextRequest, NextResponse } from 'next/server'
import {
   getAllProducts,
   getProductById,
   createProduct,
   updateProduct,
   deleteProduct,
   getAllCategories,
   getAllBrands,
} from '@/lib/products-store'
import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/server-auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      let products = getAllProducts()
      try {
         const dbProducts = await prisma.product.findMany({
            include: {
               brand: true,
               categories: true,
            },
         })
         if (Array.isArray(dbProducts) && dbProducts.length > 0) {
            const productMap = new Map<string, any>()
            products.forEach((p: any) => productMap.set(p.id, p))
            dbProducts.forEach((p: any) => {
               const existing = productMap.get(p.id)
               productMap.set(p.id, {
                  ...(existing || {}),
                  ...p,
                  deposit: p.deposit || p.metadata?.deposit || existing?.deposit || Math.round(Number(p.price) * 0.5),
               })
            })
            products = Array.from(productMap.values())
         }
      } catch (dbErr) {
         // Fallback to in-memory/disk products
      }

      const categories = getAllCategories()
      const brands = getAllBrands()

      return NextResponse.json({
         status: 'success',
         products,
         categories,
         brands,
         stats: {
            totalProducts: products.length,
            availableCount: products.filter((p: any) => p.isAvailable).length,
            featuredCount: products.filter((p: any) => p.isFeatured).length,
         },
      })
   } catch (error: any) {
      console.error('[ADMIN_PRODUCTS_GET]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Mahsulotlarni yuklashda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function POST(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const {
         title,
         price,
         weeklyPrice,
         monthlyPrice,
         discount,
         deposit,
         stock,
         region,
         rentalMode,
         brandId,
         categoryIds,
         description,
         images,
         isFeatured,
         isAvailable,
      } = body

      if (!title || !title.trim()) {
         return NextResponse.json(
            { status: 'error', message: 'Iltimos, mahsulot nomini kiriting' },
            { status: 400 }
         )
      }

      if (price === undefined || price === null || isNaN(Number(price)) || Number(price) <= 0) {
         return NextResponse.json(
            { status: 'error', message: 'Iltimos, haqiqiy kunlik ijara narxini kiriting' },
            { status: 400 }
         )
      }

      const newProduct = createProduct({
         title: String(title).trim(),
         price: Number(price),
         weeklyPrice: weeklyPrice !== undefined && weeklyPrice !== '' ? Number(weeklyPrice) : undefined,
         monthlyPrice: monthlyPrice !== undefined && monthlyPrice !== '' ? Number(monthlyPrice) : undefined,
         discount: Number(discount) || 0,
         deposit: deposit !== undefined ? Number(deposit) : undefined,
         stock: stock !== undefined ? Number(stock) : 1,
         region: region ? String(region).trim() : undefined,
         rentalMode: rentalMode || 'both',
         moderationStatus: 'APPROVED',
         brandId: brandId || undefined,
         categoryIds: categoryIds || undefined,
         description: String(description || '').trim(),
         images: images || undefined,
         isFeatured: Boolean(isFeatured),
         isAvailable: isAvailable !== false,
      })

      // Persist directly to Prisma / PostgreSQL
      try {
         // Ensure brand exists in PostgreSQL
         const bId = newProduct.brandId || 'brand_bkid'
         if (newProduct.brand) {
            await prisma.brand.upsert({
               where: { id: bId },
               update: { title: newProduct.brand.title },
               create: {
                  id: bId,
                  title: newProduct.brand.title || 'Brand',
                  description: newProduct.brand.description,
                  logo: newProduct.brand.logo,
               },
            }).catch(() => {})
         }

         // Ensure categories exist in PostgreSQL
         const catList = newProduct.categories || []
         for (const cat of catList) {
            await prisma.category.upsert({
               where: { id: cat.id },
               update: { title: cat.title },
               create: {
                  id: cat.id,
                  title: cat.title,
                  description: cat.description,
               },
            }).catch(() => {})
         }

         await prisma.product.upsert({
            where: { id: newProduct.id },
            update: {
               title: newProduct.title,
               price: newProduct.price,
               discount: newProduct.discount,
               deposit: newProduct.deposit || 0,
               stock: newProduct.stock,
               description: newProduct.description,
               images: newProduct.images,
               isAvailable: newProduct.isAvailable,
               isFeatured: newProduct.isFeatured,
               brandId: bId,
               categories: catList.length > 0 ? {
                  set: catList.map((c: any) => ({ id: c.id })),
               } : undefined,
            },
            create: {
               id: newProduct.id,
               title: newProduct.title,
               price: newProduct.price,
               discount: newProduct.discount,
               deposit: newProduct.deposit || 0,
               stock: newProduct.stock,
               description: newProduct.description,
               images: newProduct.images,
               isAvailable: newProduct.isAvailable,
               isFeatured: newProduct.isFeatured,
               brandId: bId,
               categories: catList.length > 0 ? {
                  connect: catList.map((c: any) => ({ id: c.id })),
               } : undefined,
            },
         })
         console.log(`[AdminProducts POST] Successfully persisted product "${newProduct.title}" to PostgreSQL`)
      } catch (dbErr) {
         console.warn('[DB] Prisma product sync skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: `"${newProduct.title}" mahsuloti muvaffaqiyatli saqlandi!`,
         product: newProduct,
         products: getAllProducts(),
      })
   } catch (error: any) {
      console.error('[ADMIN_PRODUCTS_POST]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Mahsulot qo‘shishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}

export async function PUT(req: NextRequest) {
   const { errorResponse } = await requireAdmin(req)
   if (errorResponse) return errorResponse

   try {
      const body = await req.json().catch(() => ({}))
      const { id, ...updates } = body

      if (!id) {
         return NextResponse.json(
            { status: 'error', message: 'Mahsulot ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const updated = updateProduct(id, updates)
      if (!updated) {
         return NextResponse.json(
            { status: 'error', message: 'Bunday ID ga ega mahsulot topilmadi' },
            { status: 404 }
         )
      }

      // Persist update to Prisma / PostgreSQL
      try {
         await prisma.product.update({
            where: { id },
            data: {
               ...(updates.title ? { title: String(updates.title).trim() } : {}),
               ...(updates.price ? { price: Number(updates.price) } : {}),
               ...(updates.weeklyPrice !== undefined ? { weeklyPrice: Number(updates.weeklyPrice) } : {}),
               ...(updates.monthlyPrice !== undefined ? { monthlyPrice: Number(updates.monthlyPrice) } : {}),
               ...(updates.discount !== undefined ? { discount: Number(updates.discount) } : {}),
               ...(updates.deposit !== undefined ? { deposit: Number(updates.deposit) } : {}),
               ...(updates.stock !== undefined ? { stock: Number(updates.stock) } : {}),
               ...(updates.region !== undefined ? { region: String(updates.region).trim() } : {}),
               ...(updates.moderationStatus !== undefined
                  ? { moderationStatus: String(updates.moderationStatus) }
                  : {}),
               ...(updates.isAvailable !== undefined ? { isAvailable: Boolean(updates.isAvailable) } : {}),
               ...(updates.isFeatured !== undefined ? { isFeatured: Boolean(updates.isFeatured) } : {}),
            },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma product update skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Mahsulot muvaffaqiyatli yangilandi',
         product: updated,
         products: getAllProducts(),
      })
   } catch (error: any) {
      console.error('[ADMIN_PRODUCTS_PUT]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Mahsulotni yangilashda xatolik yuz berdi' },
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
            { status: 'error', message: 'O‘chiriladigan mahsulot ID si ko‘rsatilmadi' },
            { status: 400 }
         )
      }

      const success = deleteProduct(id)
      if (!success) {
         return NextResponse.json(
            { status: 'error', message: 'Mahsulot topilmadi yoki o‘chirib bo‘lmadi' },
            { status: 404 }
         )
      }

      // Delete from Prisma / PostgreSQL
      try {
         await prisma.product.delete({
            where: { id },
         })
      } catch (dbErr) {
         console.warn('[DB] Prisma product delete skipped:', dbErr)
      }

      return NextResponse.json({
         status: 'success',
         message: 'Mahsulot muvaffaqiyatli o‘chirildi',
         products: getAllProducts(),
      })
   } catch (error: any) {
      console.error('[ADMIN_PRODUCTS_DELETE]', error)
      return NextResponse.json(
         { status: 'error', message: error?.message || 'Mahsulotni o‘chirishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
