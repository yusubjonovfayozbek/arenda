import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { isUserAdmin, isUserSuperAdmin } from '@/lib/users-store'
import { assertDatabaseReady, RentalServiceError } from '@/lib/rental-service'

export const dynamic = 'force-dynamic'

async function requireStorageAdmin(request: NextRequest) {
   const auth = await requireAuth(request)
   if (auth.errorResponse) return { response: auth.errorResponse, user: null }
   if (!isUserAdmin(auth.user) && !isUserSuperAdmin(auth.user)) {
      return {
         response: NextResponse.json({ error: 'Saqlash va topshirish qaydlarini faqat admin yuritadi.' }, { status: 403 }),
         user: null,
      }
   }
   return { response: null, user: auth.user }
}

export async function GET(
   request: NextRequest,
   { params }: { params: { rentalId: string } }
) {
   try {
      assertDatabaseReady()
      const { response } = await requireStorageAdmin(request)
      if (response) return response

      const rental = await prisma.rental.findUnique({
         where: { id: params.rentalId },
         select: { id: true },
      })
      if (!rental) return NextResponse.json({ error: 'Arenda topilmadi.' }, { status: 404 })

      const records = await prisma.rentalCustodyRecord.findMany({
         where: { rentalId: rental.id },
         orderBy: { receivedAt: 'asc' },
      })
      return NextResponse.json(records)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Custody GET]', error)
      return NextResponse.json({ error: 'Saqlash qaydlarini olishda xatolik.' }, { status: 500 })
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
      const { response, user } = await requireStorageAdmin(request)
      if (response) return response

      const rental = await prisma.rental.findUnique({ where: { id: params.rentalId } })
      if (!rental) return NextResponse.json({ error: 'Arenda topilmadi.' }, { status: 404 })

      const body = await request.json().catch(() => ({}))
      const assetType = typeof body.assetType === 'string' ? body.assetType : ''
      const storageCode = typeof body.storageCode === 'string' ? body.storageCode.trim() : ''
      const conditionNotes = typeof body.conditionNotes === 'string' ? body.conditionNotes.trim() : ''
      const photos = Array.isArray(body.photos)
         ? body.photos.filter((value: unknown) => typeof value === 'string').slice(0, 20)
         : []

      if (!['RENTED_PRODUCT', 'COLLATERAL'].includes(assetType) ||
          !storageCode || storageCode.length > 80) {
         return NextResponse.json({ error: 'Buyum turi va alohida saqlash kodi majburiy.' }, { status: 400 })
      }
      if (assetType === 'COLLATERAL') {
         const accepted = await prisma.rentalCollateralOffer.findFirst({
            where: { rentalId: rental.id, status: 'ACCEPTED' },
            select: { id: true },
         })
         if (!accepted) {
            return NextResponse.json({ error: 'Qabul qilingan garov taklifi bo‘lmaguncha uni omborga qabul qilib bo‘lmaydi.' }, { status: 409 })
         }
      }

      const record = await prisma.rentalCustodyRecord.create({
         data: {
            rentalId: rental.id,
            assetType,
            storageCode,
            conditionNotes: conditionNotes || null,
            photos,
            receivedBy: user.id,
         },
      })
      return NextResponse.json(record, { status: 201 })
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      if (error?.code === 'P2002') {
         return NextResponse.json({ error: 'Bu saqlash kodi avval ishlatilgan.' }, { status: 409 })
      }
      console.error('[Custody POST]', error)
      return NextResponse.json({ error: 'Omborga qabul qilish qaydini saqlashda xatolik.' }, { status: 500 })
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
      const { response, user } = await requireStorageAdmin(request)
      if (response) return response

      const body = await request.json().catch(() => ({}))
      const recordId = typeof body.recordId === 'string' ? body.recordId : ''
      const releasedTo = typeof body.releasedTo === 'string' ? body.releasedTo.trim() : ''
      const releaseNotes = typeof body.releaseNotes === 'string' ? body.releaseNotes.trim() : ''

      if (!recordId || !releasedTo || releasedTo.length > 160) {
         return NextResponse.json({ error: 'Qabul qilib oluvchi shaxs ko‘rsatilishi shart.' }, { status: 400 })
      }

      const record = await prisma.rentalCustodyRecord.findFirst({
         where: { id: recordId, rentalId: params.rentalId },
      })
      if (!record) return NextResponse.json({ error: 'Saqlash qaydi topilmadi.' }, { status: 404 })
      if (record.releasedAt) {
         return NextResponse.json({ error: 'Bu buyum avval topshirilgan.' }, { status: 409 })
      }

      const updated = await prisma.rentalCustodyRecord.update({
         where: { id: record.id },
         data: {
            releasedAt: new Date(),
            releasedTo,
            releaseNotes: releaseNotes || null,
         },
      })
      return NextResponse.json(updated)
   } catch (error: any) {
      if (error instanceof RentalServiceError) {
         return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error('[Custody PATCH]', error)
      return NextResponse.json({ error: 'Buyumni topshirish qaydini saqlashda xatolik.' }, { status: 500 })
   }
}
