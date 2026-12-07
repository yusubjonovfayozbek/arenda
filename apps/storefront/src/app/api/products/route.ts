import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/server-auth'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
   try {
      const products = await prisma.product.findMany({
         where: {
            isAvailable: true,
         },
         include: {
            brand: true,
            categories: true,
         },
      })

      const visible = Array.isArray(products)
         ? products.filter(
              (p: any) => p.moderationStatus !== 'PENDING_REVIEW' && p.moderationStatus !== 'REJECTED'
           )
         : []

      return NextResponse.json(visible)
   } catch (error) {
      console.error('[PRODUCT_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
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
         discount,
         deposit,
         stock,
         description,
         images,
         brandId,
         isFeatured,
      } = body

      if (!title || !price) {
         return NextResponse.json(
            { error: 'Mahsulot nomi va narxi kiritilishi shart' },
            { status: 400 }
         )
      }

      const calculatedDeposit = Number(deposit) || Number(price) * 0.5

      let resolvedBrandId = brandId
      if (!resolvedBrandId) {
         try {
            const firstBrand = await prisma.brand.findFirst()
            resolvedBrandId = firstBrand?.id
            if (!resolvedBrandId) {
               const created = await prisma.brand.create({
                  data: {
                     id: 'brand_general',
                     title: 'Arenda',
                     description: 'Arenda mahsulotlari brendi',
                  },
               })
               resolvedBrandId = created.id
            }
         } catch {
            resolvedBrandId = 'brand_bkid'
         }
      }

      const product = await prisma.product.create({
         data: {
            title: String(title).trim(),
            price: Number(price),
            discount: Number(discount) || 0,
            deposit: calculatedDeposit,
            metadata: {
               deposit: calculatedDeposit,
            },
            stock: Number(stock) || 1,
            description: String(description || '').trim(),
            images: Array.isArray(images) && images.length > 0 ? images : [
               'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800&auto=format&fit=crop&q=80',
            ],
            brandId: resolvedBrandId,
            isFeatured: Boolean(isFeatured),
            isAvailable: true,
            isPhysical: true,
         },
      })

      return NextResponse.json({
         status: 'success',
         message: 'Yangi arenda mahsuloti muvaffaqiyatli qo‘shildi',
         product,
      })
   } catch (error: any) {
      console.error('[PRODUCT_POST]', error)
      return NextResponse.json(
         { error: error?.message || 'Mahsulot qo‘shishda xatolik yuz berdi' },
         { status: 500 }
      )
   }
}
