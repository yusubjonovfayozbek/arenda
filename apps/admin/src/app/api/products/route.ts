import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const payload = body?.data && typeof body.data === 'object' ? body.data : body

      const title = typeof payload?.title === 'string' ? payload.title.trim() : ''
      const description =
         typeof payload?.description === 'string' ? payload.description.trim() : ''
      const images = Array.isArray(payload?.images)
         ? payload.images.filter((img: unknown): img is string => typeof img === 'string')
         : []
      const keywords = Array.isArray(payload?.keywords)
         ? payload.keywords.filter((kw: unknown): kw is string => typeof kw === 'string')
         : []
      const price = Number(payload?.price)
      const discount = Number(payload?.discount ?? 0)
      const stock = Math.max(0, Math.floor(Number(payload?.stock ?? 0)))
      const isFeatured = Boolean(payload?.isFeatured)
      const isAvailable =
         payload?.isAvailable !== undefined ? Boolean(payload.isAvailable) : true
      const categoryId =
         typeof payload?.categoryId === 'string' && payload.categoryId.trim() && payload.categoryId !== '---'
            ? payload.categoryId.trim()
            : undefined

      if (!title) {
         return new NextResponse('Title is required', { status: 400 })
      }
      if (!Number.isFinite(price) || price < 0) {
         return new NextResponse('Valid price is required', { status: 400 })
      }

      let brandId =
         typeof payload?.brandId === 'string' && payload.brandId.trim()
            ? payload.brandId.trim()
            : undefined

      if (!brandId) {
         const existingBrand = await prisma.brand.findFirst({
            select: { id: true },
         })
         if (existingBrand) {
            brandId = existingBrand.id
         } else {
            const defaultBrand = await prisma.brand.create({
               data: { title: 'Default Brand' },
            })
            brandId = defaultBrand.id
         }
      }

      const product = await prisma.product.create({
         data: {
            title,
            description,
            images,
            keywords,
            price,
            discount: Number.isFinite(discount) && discount >= 0 ? discount : 0,
            stock: Number.isFinite(stock) ? stock : 0,
            isFeatured,
            isAvailable,
            brand: {
               connect: { id: brandId },
            },
            ...(categoryId
               ? {
                    categories: {
                       connect: { id: categoryId },
                    },
                 }
               : {}),
         },
         include: {
            brand: true,
            categories: true,
         },
      })

      return NextResponse.json(product, { status: 201 })
   } catch (error) {
      console.error('[PRODUCTS_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { searchParams } = new URL(req.url)
      const categoryId = searchParams.get('categoryId') || undefined
      const isFeaturedParam = searchParams.get('isFeatured')

      const products = await prisma.product.findMany({
         where: {
            ...(categoryId
               ? {
                    categories: {
                       some: {
                          id: categoryId,
                       },
                    },
                 }
               : {}),
            ...(isFeaturedParam === 'true'
               ? { isFeatured: true }
               : isFeaturedParam === 'false'
                 ? { isFeatured: false }
                 : {}),
         },
         include: {
            brand: true,
            categories: true,
         },
         orderBy: {
            createdAt: 'desc',
         },
      })

      return NextResponse.json(products)
   } catch (error) {
      console.error('[PRODUCTS_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

