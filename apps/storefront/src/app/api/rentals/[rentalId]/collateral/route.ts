import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin, normalizeEmail } from '@/lib/users-store'
import { assertDatabaseReady, RentalServiceError } from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

function isRenter(rental: any, user: any) {
   return Boolean(
      (rental.userId && rental.userId === user.id) ||
      (user.email && rental.customerEmail &&
         normalizeEmail(rental.customerEmail) === normalizeEmail(user.email))
   )
}

async function isSeller(rental: any, user: any) {
   if (!rental.ownerId) return false
   const owner = await prisma.sellerProfile.findFirst({
      where: { ownerId: rental.ownerId, userId: user.id },
      select: { id: true },
   })
   return Boolean(owner)
}

export async function GET(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   try {
      assertDatabaseReady()
      const { user, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      const rental = await prisma.rental.findUnique({ where: { id: params.rentalId } })
      if (!rental) return NextResponse.json({ error: 'Arenda topilmadi.' }, { status: 404 })

      const admin = isUserAdmin(user) || isUserSuperAdmin(user)
      const renter = isRenter(rental, user)
      const seller = await isSeller(rental, user)
      if (!admin && !renter && !seller) {
         return NextResponse.json({ error: 'Bu ma’lumotni ko‘rishga ruxsat yo‘q.' }, { status: 403 })
      }

      const offers = await prisma.rentalCollateralOffer.findMany({
         where: { rentalId: rental.id },
         orderBy: { createdAt: 'desc' },
      })
      return NextResponse.json(offers)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Collateral GET]', error)
      return NextResponse.json({ error: 'Garov ma’lumotlarini olishda xatolik.' }, { status: 500 })
   }
}

export async function POST(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const originError = verifyOriginForMutation(request)
   if (originError) return originError

   try {
      assertDatabaseReady()
      const { user, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      const rental = await prisma.rental.findUnique({ where: { id: params.rentalId } })
      if (!rental) return NextResponse.json({ error: 'Arenda topilmadi.' }, { status: 404 })
      if (!isRenter(rental, user)) {
         return NextResponse.json({ error: 'Faqat arendachi garov taklif qila oladi.' }, { status: 403 })
      }
      if (rental.status !== 'PENDING') {
         return NextResponse.json({ error: 'Garov faqat kutilayotgan arenda uchun yuboriladi.' }, { status: 409 })
      }

      const body = await request.json().catch(() => ({}))
      const itemName = typeof body.itemName === 'string' ? body.itemName.trim() : ''
      const itemType = typeof body.itemType === 'string' ? body.itemType.trim() : ''
      const condition = typeof body.condition === 'string' ? body.condition.trim() : ''
      const description = typeof body.description === 'string' ? body.description.trim() : ''
      const estimatedValue = Number(body.estimatedValue)
      const photos = Array.isArray(body.photos)
         ? body.photos.filter((value: unknown) => typeof value === 'string').slice(0, 10)
         : []
      const normalizedType = itemType.toLowerCase()

      if (!itemName || itemName.length > 120 || !itemType || itemType.length > 60 ||
          !condition || condition.length > 1000 || !Number.isFinite(estimatedValue) ||
          estimatedValue <= 0 || photos.length === 0 ||
          body.ownershipConfirmed !== true) {
         return NextResponse.json({
            error: 'Buyum nomi, turi, holati, taxminiy qiymati, rasmi va egalik tasdig‘i majburiy.',
         }, { status: 400 })
      }
      if (/(hayvon|jonivor|animal|pet|livestock)/i.test(normalizedType + ' ' + itemName)) {
         return NextResponse.json({ error: 'Tirik hayvonlar garov sifatida qabul qilinmaydi.' }, { status: 400 })
      }

      const existing = await prisma.rentalCollateralOffer.findFirst({
         where: { rentalId: rental.id, status: { in: ['SUBMITTED', 'ACCEPTED'] } },
         select: { id: true },
      })
      if (existing) {
         return NextResponse.json({ error: 'Bu arenda uchun faol garov taklifi allaqachon mavjud.' }, { status: 409 })
      }

      const offer = await prisma.rentalCollateralOffer.create({
         data: {
            rentalId: rental.id,
            itemName,
            itemType,
            description: description || null,
            condition,
            estimatedValue,
            photos,
            ownershipConfirmed: true,
            status: 'SUBMITTED',
         },
      })
      return NextResponse.json(offer, { status: 201 })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Collateral POST]', error)
      return NextResponse.json({ error: 'Garov taklifini saqlashda xatolik.' }, { status: 500 })
   }
}

export async function PATCH(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   const originError = verifyOriginForMutation(request)
   if (originError) return originError

   try {
      assertDatabaseReady()
      const { user, errorResponse } = await requireAuth(request)
      if (errorResponse) return errorResponse

      const admin = isUserAdmin(user) || isUserSuperAdmin(user)
      const body = await request.json().catch(() => ({}))
      const offerId = typeof body.offerId === 'string' ? body.offerId : ''
      const status = typeof body.status === 'string' ? body.status : ''
      const note = typeof body.sellerDecisionNote === 'string' ? body.sellerDecisionNote.trim() : ''

      if (!offerId || !['ACCEPTED', 'REJECTED', 'CHANGES_REQUESTED'].includes(status)) {
         return NextResponse.json({ error: 'Garov qarori noto‘g‘ri ko‘rsatilgan.' }, { status: 400 })
      }

      const rental = await prisma.rental.findUnique({ where: { id: params.rentalId } })
      if (!rental) return NextResponse.json({ error: 'Arenda topilmadi.' }, { status: 404 })
      const seller = await isSeller(rental, user)
      if (!admin && !seller) {
         return NextResponse.json({ error: 'Garovni faqat mahsulot egasi yoki admin ko‘rib chiqadi.' }, { status: 403 })
      }

      const offer = await prisma.rentalCollateralOffer.findFirst({
         where: { id: offerId, rentalId: rental.id },
      })
      if (!offer) return NextResponse.json({ error: 'Garov taklifi topilmadi.' }, { status: 404 })
      if (offer.status !== 'SUBMITTED' && offer.status !== 'CHANGES_REQUESTED') {
         return NextResponse.json({ error: 'Bu taklif bo‘yicha qaror avval qabul qilingan.' }, { status: 409 })
      }

      const updated = await prisma.rentalCollateralOffer.update({
         where: { id: offer.id },
         data: {
            status,
            sellerDecisionNote: note || null,
            reviewedBy: user.id,
            reviewedAt: new Date(),
         },
      })
      return NextResponse.json(updated)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Collateral PATCH]', error)
      return NextResponse.json({ error: 'Garov qarorini saqlashda xatolik.' }, { status: 500 })
   }
}
