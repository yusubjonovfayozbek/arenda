import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { requireSeller } from '@/lib/server-auth'
import {
   deleteProduct,
   getProductById,
   updateProduct,
} from '@/lib/products-store'

export const dynamic = 'force-dynamic'

export async function PATCH(
   req: NextRequest,
   { params }: { params: { productId: string } }
) {
   const { sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   try {
      const id = params.productId
      if (!id) {
         return NextResponse.json(
            { status: 'error', error: 'Mahsulot ID si ko‘rsatilmadi.' },
            { status: 400 }
         )
      }

      const existing = getProductById(id)
      if (!existing) {
         return NextResponse.json(
            { status: 'error', error: 'Mahsulot topilmadi.' },
            { status: 404 }
         )
      }

      if (!isAdmin && (!sellerProfile || existing.ownerId !== sellerProfile.id)) {
         return NextResponse.json(
            { status: 'error', error: 'Ruxsat berilmagan. Siz faqat o‘z mahsulotingizni tahrirlashingiz mumkin.' },
            { status: 403 }
         )
      }

      const body = await req.json().catch(() => ({}))
      const updates: Record<string, any> = {}

      if (typeof body.title === 'string' && body.title.trim()) {
         updates.title = body.title.trim()
      }
      if (body.price !== undefined && Number(body.price) > 0) {
         updates.price = Number(body.price)
      }
      if (body.weeklyPrice !== undefined) {
         updates.weeklyPrice =
            body.weeklyPrice === '' || body.weeklyPrice === null
               ? undefined
               : Math.max(0, Number(body.weeklyPrice) || 0)
      }
      if (body.monthlyPrice !== undefined) {
         updates.monthlyPrice =
            body.monthlyPrice === '' || body.monthlyPrice === null
               ? undefined
               : Math.max(0, Number(body.monthlyPrice) || 0)
      }
      if (body.discount !== undefined) {
         updates.discount = Math.max(0, Number(body.discount) || 0)
      }
      if (body.deposit !== undefined) {
         updates.deposit = Math.max(0, Number(body.deposit) || 0)
      }
      if (body.stock !== undefined) {
         updates.stock = Math.max(0, Number(body.stock) || 0)
      }
      if (typeof body.region === 'string' && body.region.trim()) {
         updates.region = body.region.trim()
      }
      if (
         body.rentalMode === 'daily' ||
         body.rentalMode === 'monthly' ||
         body.rentalMode === 'both'
      ) {
         updates.rentalMode = body.rentalMode
      }
      if (typeof body.description === 'string') {
         updates.description = body.description.trim()
      }
      if (Array.isArray(body.images) && body.images.length > 0) {
         updates.images = body.images.filter((img: unknown) => typeof img === 'string' && img.trim())
      }
      if (typeof body.brandId === 'string' && body.brandId.trim()) {
         updates.brandId = body.brandId.trim()
      }
      if (Array.isArray(body.categoryIds)) {
         updates.categoryIds = body.categoryIds
      }
      if (typeof body.isAvailable === 'boolean') {
         // Seller cannot turn back on a REJECTED or PENDING_REVIEW item
         if (
            !isAdmin &&
            (existing.moderationStatus === 'REJECTED' ||
               existing.moderationStatus === 'PENDING_REVIEW')
         ) {
            updates.isAvailable = false
         } else {
            updates.isAvailable = body.isAvailable
         }
      }

      const updated = updateProduct(id, updates)

      if (isDatabaseConfigured() && updated) {
         try {
            await prisma.product.update({
               where: { id },
               data: {
                  title: updated.title,
                  price: updated.price,
                  weeklyPrice: updated.weeklyPrice ?? null,
                  monthlyPrice: updated.monthlyPrice ?? null,
                  discount: updated.discount,
                  deposit: updated.deposit || 0,
                  stock: updated.stock,
                  region: updated.region || null,
                  rentalMode: updated.rentalMode || 'both',
                  description: updated.description,
                  images: updated.images,
                  isAvailable: updated.isAvailable,
               },
            })
         } catch (dbErr) {
            console.warn('[SELLER_PRODUCT_PATCH] Prisma sync skipped:', dbErr)
         }
      }

      return NextResponse.json({
         status: 'success',
         message: 'Mahsulot yangilandi.',
         product: updated,
      })
   } catch (error: any) {
      console.error('[SELLER_PRODUCT_PATCH]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Mahsulotni yangilashda xatolik.' },
         { status: 500 }
      )
   }
}

export async function DELETE(
   req: NextRequest,
   { params }: { params: { productId: string } }
) {
   const { sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   try {
      const id = params.productId
      if (!id) {
         return NextResponse.json(
            { status: 'error', error: 'Mahsulot ID si ko‘rsatilmadi.' },
            { status: 400 }
         )
      }

      const existing = getProductById(id)
      if (!existing) {
         return NextResponse.json(
            { status: 'error', error: 'Mahsulot topilmadi.' },
            { status: 404 }
         )
      }

      if (!isAdmin && (!sellerProfile || existing.ownerId !== sellerProfile.id)) {
         return NextResponse.json(
            { status: 'error', error: 'Ruxsat berilmagan. Faqat o‘z mahsulotingizni o‘chira olasiz.' },
            { status: 403 }
         )
      }

      deleteProduct(id)

      if (isDatabaseConfigured()) {
         try {
            await prisma.product.delete({ where: { id } })
         } catch (dbErr) {
            console.warn('[SELLER_PRODUCT_DELETE] Prisma delete skipped:', dbErr)
         }
      }

      return NextResponse.json({
         status: 'success',
         message: 'Mahsulot o‘chirildi.',
         id,
      })
   } catch (error: any) {
      console.error('[SELLER_PRODUCT_DELETE]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Mahsulotni o‘chirishda xatolik.' },
         { status: 500 }
      )
   }
}
