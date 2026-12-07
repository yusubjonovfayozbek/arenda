import prisma from '@/lib/prisma'
import { NextResponse, NextRequest } from 'next/server'
import { getProductById, updateProduct, deleteProduct } from '@/lib/products-store'

export const dynamic = 'force-dynamic'

export async function GET(
   req: Request,
   { params }: { params: { productId: string } }
) {
   try {
      if (!params.productId) {
         return new NextResponse('Product id is required', { status: 400 })
      }

      let product: any = null
      try {
         product = await prisma.product.findUnique({
            where: { id: params.productId },
            include: {
               categories: true,
               brand: true,
            },
         })
      } catch (dbErr) {
         console.warn('[PRODUCT_GET] Prisma lookup skipped:', dbErr)
      }

      if (!product) {
         product = getProductById(params.productId)
      }

      if (!product) {
         return NextResponse.json({ error: 'Mahsulot topilmadi' }, { status: 404 })
      }

      return NextResponse.json(product)
   } catch (error) {
      console.error('[PRODUCT_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function PATCH(
   req: NextRequest,
   { params }: { params: { productId: string } }
) {
   try {
      const body = await req.json().catch(() => ({}))
      const id = params.productId

      if (!id) {
         return NextResponse.json({ error: 'Mahsulot ID si ko‘rsatilmadi' }, { status: 400 })
      }

      const updated = updateProduct(id, body)

      try {
         await prisma.product.update({
            where: { id },
            data: {
               ...(body.title ? { title: String(body.title).trim() } : {}),
               ...(body.price !== undefined ? { price: Number(body.price) } : {}),
               ...(body.discount !== undefined ? { discount: Number(body.discount) } : {}),
               ...(body.deposit !== undefined ? { deposit: Number(body.deposit) } : {}),
               ...(body.stock !== undefined ? { stock: Number(body.stock) } : {}),
               ...(body.description !== undefined ? { description: String(body.description).trim() } : {}),
               ...(body.isAvailable !== undefined ? { isAvailable: Boolean(body.isAvailable) } : {}),
               ...(body.isFeatured !== undefined ? { isFeatured: Boolean(body.isFeatured) } : {}),
            },
         })
         console.log(`[Product PATCH] Updated product "${id}" in PostgreSQL`)
      } catch (dbErr) {
         console.warn('[Product PATCH] Prisma update skipped:', dbErr)
      }

      if (!updated) {
         return NextResponse.json({ error: 'Mahsulot topilmadi' }, { status: 404 })
      }

      return NextResponse.json({ status: 'success', product: updated })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Mahsulotni yangilashda xatolik' },
         { status: 500 }
      )
   }
}

export async function DELETE(
   req: NextRequest,
   { params }: { params: { productId: string } }
) {
   try {
      const id = params.productId
      if (!id) {
         return NextResponse.json({ error: 'Mahsulot ID si ko‘rsatilmadi' }, { status: 400 })
      }

      deleteProduct(id)

      try {
         await prisma.product.delete({
            where: { id },
         })
         console.log(`[Product DELETE] Deleted product "${id}" from PostgreSQL`)
      } catch (dbErr) {
         console.warn('[Product DELETE] Prisma delete skipped:', dbErr)
      }

      return NextResponse.json({ status: 'success', message: 'Mahsulot muvaffaqiyatli o‘chirildi', id })
   } catch (error: any) {
      return NextResponse.json(
         { error: error?.message || 'Mahsulotni o‘chirishda xatolik' },
         { status: 500 }
      )
   }
}
