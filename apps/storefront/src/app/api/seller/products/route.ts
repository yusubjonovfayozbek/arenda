import { NextRequest, NextResponse } from 'next/server'
import prisma, { isDatabaseConfigured } from '@/lib/prisma'
import { requireSeller } from '@/lib/server-auth'
import {
   createProduct,
   getAllBrands,
   getAllCategories,
   getAllProducts,
   getProductsByOwnerId,
} from '@/lib/products-store'
import { getMarketplaceSettings, syncSellerToPostgres } from '@/lib/seller-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   const { sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
   if (errorResponse) return errorResponse

   try {
      const products = sellerProfile
         ? getProductsByOwnerId(sellerProfile.id)
         : isAdmin
           ? getAllProducts()
           : []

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
            pendingModerationCount: products.filter(
               (p) => p.moderationStatus === 'PENDING_REVIEW'
            ).length,
         },
      })
   } catch (error: any) {
      console.error('[SELLER_PRODUCTS_GET]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Mahsulotlarni yuklashda xatolik.' },
         { status: 500 }
      )
   }
}

export async function POST(req: NextRequest) {
   const { user, sellerProfile, isAdmin, errorResponse } = await requireSeller(req)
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
      } = body

      if (!title || !String(title).trim()) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, mahsulot nomini kiriting.' },
            { status: 400 }
         )
      }

      if (price === undefined || price === null || isNaN(Number(price)) || Number(price) <= 0) {
         return NextResponse.json(
            { status: 'error', error: 'Iltimos, haqiqiy kunlik ijara narxini kiriting.' },
            { status: 400 }
         )
      }

      const settings = getMarketplaceSettings()
      const moderationStatus =
         isAdmin || settings.autoApproveProducts ? 'APPROVED' : 'PENDING_REVIEW'

      const ownerInfo = sellerProfile
         ? {
              id: sellerProfile.id,
              userId: sellerProfile.userId,
              name: sellerProfile.fullName,
              shopName: sellerProfile.shopName,
              email: sellerProfile.email,
              phone: sellerProfile.phone,
              region: sellerProfile.region,
              bio: sellerProfile.bio,
              avatar: sellerProfile.avatar,
           }
         : {
              id: `owner_${user.id}`,
              userId: user.id,
              name: user.name,
              shopName: user.name,
              email: user.email,
              phone: user.phone,
              region: 'Toshkent',
              avatar: user.image || null,
           }

      const newProduct = createProduct({
         title: String(title).trim(),
         price: Number(price),
         weeklyPrice:
            weeklyPrice !== undefined && weeklyPrice !== '' ? Number(weeklyPrice) : undefined,
         monthlyPrice:
            monthlyPrice !== undefined && monthlyPrice !== '' ? Number(monthlyPrice) : undefined,
         discount: Number(discount) || 0,
         deposit: deposit !== undefined && deposit !== '' ? Number(deposit) : undefined,
         stock: stock !== undefined ? Math.max(1, Number(stock)) : 1,
         region: region ? String(region).trim() : ownerInfo.region,
         rentalMode:
            rentalMode === 'daily' || rentalMode === 'monthly' || rentalMode === 'both'
               ? rentalMode
               : 'both',
         moderationStatus,
         ownerId: ownerInfo.id,
         owner: ownerInfo,
         brandId: brandId || undefined,
         categoryIds: Array.isArray(categoryIds) ? categoryIds : undefined,
         description: String(description || '').trim(),
         images: Array.isArray(images) && images.length > 0 ? images : undefined,
         isFeatured: false,
         isAvailable: moderationStatus === 'APPROVED',
      })

      if (isDatabaseConfigured()) {
         try {
            if (sellerProfile) {
               await syncSellerToPostgres(sellerProfile)
            }
            const bId = newProduct.brandId || 'brand_bkid'
            if (newProduct.brand) {
               await prisma.brand
                  .upsert({
                     where: { id: bId },
                     update: { title: newProduct.brand.title },
                     create: {
                        id: bId,
                        title: newProduct.brand.title || 'Arenda',
                        description: newProduct.brand.description,
                        logo: newProduct.brand.logo,
                     },
                  })
                  .catch(() => {})
            }
            const catList = newProduct.categories || []
            for (const cat of catList) {
               await prisma.category
                  .upsert({
                     where: { id: cat.id },
                     update: { title: cat.title },
                     create: {
                        id: cat.id,
                        title: cat.title,
                        description: cat.description,
                     },
                  })
                  .catch(() => {})
            }
            await prisma.product.upsert({
               where: { id: newProduct.id },
               update: {
                  title: newProduct.title,
                  price: newProduct.price,
                  weeklyPrice: newProduct.weeklyPrice ?? null,
                  monthlyPrice: newProduct.monthlyPrice ?? null,
                  discount: newProduct.discount,
                  deposit: newProduct.deposit || 0,
                  stock: newProduct.stock,
                  region: newProduct.region || null,
                  rentalMode: newProduct.rentalMode || 'both',
                  moderationStatus: newProduct.moderationStatus || 'APPROVED',
                  description: newProduct.description,
                  images: newProduct.images,
                  isAvailable: newProduct.isAvailable,
                  brandId: bId,
                  ownerId: ownerInfo.id,
               },
               create: {
                  id: newProduct.id,
                  title: newProduct.title,
                  price: newProduct.price,
                  weeklyPrice: newProduct.weeklyPrice ?? null,
                  monthlyPrice: newProduct.monthlyPrice ?? null,
                  discount: newProduct.discount,
                  deposit: newProduct.deposit || 0,
                  stock: newProduct.stock,
                  region: newProduct.region || null,
                  rentalMode: newProduct.rentalMode || 'both',
                  moderationStatus: newProduct.moderationStatus || 'APPROVED',
                  description: newProduct.description,
                  images: newProduct.images,
                  isAvailable: newProduct.isAvailable,
                  isFeatured: false,
                  brandId: bId,
                  ownerId: ownerInfo.id,
                  categories:
                     catList.length > 0
                        ? { connect: catList.map((c) => ({ id: c.id })) }
                        : undefined,
               },
            })
         } catch (dbErr) {
            console.warn('[SELLER_PRODUCTS_POST] Prisma sync skipped:', dbErr)
         }
      }

      return NextResponse.json({
         status: 'success',
         message:
            moderationStatus === 'PENDING_REVIEW'
               ? 'Mahsulot qo‘shildi va admin moderatsiyasiga yuborildi.'
               : 'Mahsulot muvaffaqiyatli joylandi!',
         product: newProduct,
      })
   } catch (error: any) {
      console.error('[SELLER_PRODUCTS_POST]', error)
      return NextResponse.json(
         { status: 'error', error: error?.message || 'Mahsulot qo‘shishda xatolik.' },
         { status: 500 }
      )
   }
}
