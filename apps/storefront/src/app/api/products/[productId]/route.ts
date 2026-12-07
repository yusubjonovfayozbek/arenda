import prisma from '@/lib/prisma'
import { NextResponse, NextRequest } from 'next/server'
import { getProductById, updateProduct, deleteProduct } from '@/lib/products-store'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin } from '@/lib/users-store'
import { getSellerByUser, isApprovedSeller } from '@/lib/seller-store'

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
               owner: true,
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
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse) return errorResponse

   try {
      const id = params.productId
      if (!id) {
         return NextResponse.json({ error: 'Mahsulot ID si ko‘rsatilmadi' }, { status: 400 })
      }

      const existing = getProductById(id)
      if (!existing) {
         return NextResponse.json({ error: 'Mahsulot topilmadi' }, { status: 404 })
      }

      const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
      const seller = getSellerByUser(user)
      const approvedSeller = isApprovedSeller(user)

      if (!isAdmin && !(approvedSeller && seller && existing.ownerId === seller.id)) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat mahsulot egasi yoki admin tahrirlashi mumkin.' },
            { status: 403 }
         )
      }

      const body = await req.json().catch(() => ({}))
      const safeBody = { ...body }
      if (!isAdmin) {
         delete safeBody.moderationStatus
         delete safeBody.ownerId
         delete safeBody.owner
      }

      const updated = updateProduct(id, safeBody)

      try {
         await prisma.product.update({
            where: { id },
            data: {
               ...(safeBody.title ? { title: String(safeBody.title).trim() } : {}),
               ...(safeBody.price !== undefined ? { price: Number(safeBody.price) } : {}),
               ...(safeBody.weeklyPrice !== undefined ? { weeklyPrice: Number(safeBody.weeklyPrice) } : {}),
               ...(safeBody.monthlyPrice !== undefined ? { monthlyPrice: Number(safeBody.monthlyPrice) } : {}),
               ...(safeBody.discount !== undefined ? { discount: Number(safeBody.discount) } : {}),
               ...(safeBody.deposit !== undefined ? { deposit: Number(safeBody.deposit) } : {}),
               ...(safeBody.stock !== undefined ? { stock: Number(safeBody.stock) } : {}),
               ...(safeBody.region !== undefined ? { region: String(safeBody.region).trim() } : {}),
               ...(safeBody.rentalMode !== undefined ? { rentalMode: String(safeBody.rentalMode).trim() } : {}),
               ...(safeBody.moderationStatus !== undefined
                  ? { moderationStatus: String(safeBody.moderationStatus) }
                  : {}),
               ...(safeBody.description !== undefined ? { description: String(safeBody.description).trim() } : {}),
               ...(safeBody.isAvailable !== undefined ? { isAvailable: Boolean(safeBody.isAvailable) } : {}),
               ...(safeBody.isFeatured !== undefined ? { isFeatured: Boolean(safeBody.isFeatured) } : {}),
            },
         })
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
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   const { user, errorResponse } = await requireAuth(req)
   if (errorResponse) return errorResponse

   try {
      const id = params.productId
      if (!id) {
         return NextResponse.json({ error: 'Mahsulot ID si ko‘rsatilmadi' }, { status: 400 })
      }

      const existing = getProductById(id)
      if (!existing) {
         return NextResponse.json({ error: 'Mahsulot topilmadi' }, { status: 404 })
      }

      const isAdmin = isUserAdmin(user) || isUserSuperAdmin(user)
      const seller = getSellerByUser(user)
      const approvedSeller = isApprovedSeller(user)

      if (!isAdmin && !(approvedSeller && seller && existing.ownerId === seller.id)) {
         return NextResponse.json(
            { error: 'Ruxsat berilmagan. Faqat mahsulot egasi yoki admin o‘chirishi mumkin.' },
            { status: 403 }
         )
      }

      deleteProduct(id)

      try {
         await prisma.product.delete({
            where: { id },
         })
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
