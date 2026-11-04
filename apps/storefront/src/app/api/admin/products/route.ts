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

export async function GET(req: NextRequest) {
   try {
      const products = getAllProducts()
      const categories = getAllCategories()
      const brands = getAllBrands()

      return NextResponse.json({
         status: 'success',
         products,
         categories,
         brands,
         stats: {
            totalProducts: products.length,
            availableCount: products.filter((p) => p.isAvailable).length,
            featuredCount: products.filter((p) => p.isFeatured).length,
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
   try {
      const body = await req.json().catch(() => ({}))
      const {
         title,
         price,
         discount,
         deposit,
         stock,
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
         discount: Number(discount) || 0,
         deposit: deposit !== undefined ? Number(deposit) : undefined,
         stock: stock !== undefined ? Number(stock) : 1,
         brandId: brandId || undefined,
         categoryIds: categoryIds || undefined,
         description: String(description || '').trim(),
         images: images || undefined,
         isFeatured: Boolean(isFeatured),
         isAvailable: isAvailable !== false,
      })

      // Attempt PostgreSQL prisma sync if available
      try {
         await prisma.product.create({
            data: {
               id: newProduct.id,
               title: newProduct.title,
               price: newProduct.price,
               discount: newProduct.discount,
               deposit: newProduct.deposit,
               stock: newProduct.stock,
               description: newProduct.description,
               images: newProduct.images,
               isFeatured: newProduct.isFeatured,
               isAvailable: newProduct.isAvailable,
               isPhysical: true,
            },
         })
      } catch (dbErr) {
         // in-memory & disk persistence is authoritative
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
