import prisma from '@/lib/prisma'
import { requireAuth, verifyOriginForMutation } from '@/lib/server-auth'
import { updateUser } from '@/lib/users-store'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
   try {
      const { user, errorResponse } = await requireAuth(req)
      if (errorResponse || !user) return errorResponse!

      return NextResponse.json({
         id: user.id,
         name: user.name || '',
         phone: user.phone || '',
         email: user.email || '',
         image: user.image || '',
         bio: user.bio || '',
         birthday: user.birthday || '',
      })
   } catch (error) {
      console.error('[PROFILE_GET]', error)
      return NextResponse.json(
         { error: 'Profil ma’lumotlarini yuklab bo‘lmadi' },
         { status: 500 }
      )
   }
}

export async function PATCH(req: NextRequest) {
   const originError = verifyOriginForMutation(req)
   if (originError) return originError

   try {
      const { user, errorResponse } = await requireAuth(req)
      if (errorResponse || !user) return errorResponse!

      const body = await req.json().catch(() => ({}))
      const { name, phone, image, bio, birthday } = body

      const updates: {
         name?: string
         phone?: string
         image?: string
         bio?: string
         birthday?: string
      } = {}

      if (typeof name === 'string') updates.name = name.trim().slice(0, 120)
      if (typeof phone === 'string') updates.phone = phone.trim().slice(0, 40)
      if (typeof bio === 'string') updates.bio = bio.trim().slice(0, 500)
      if (typeof birthday === 'string') updates.birthday = birthday.trim().slice(0, 32)
      if (typeof image === 'string') {
         const cleanImg = image.trim()
         if (
            cleanImg === '' ||
            cleanImg.startsWith('https://') ||
            cleanImg.startsWith('http://') ||
            cleanImg.startsWith('/')
         ) {
            updates.image = cleanImg
         }
      }

      const updatedUser = updateUser(user.id, updates) || { ...user, ...updates }

      try {
         await prisma.user.update({
            where: { id: user.id },
            data: {
               ...(updates.name ? { name: updates.name } : {}),
               ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
               ...(updates.image !== undefined ? { image: updates.image } : {}),
               ...(updates.birthday !== undefined ? { birthday: updates.birthday } : {}),
            },
         })
      } catch {
         // Ignore Prisma sync when running purely on disk store
      }

      return NextResponse.json({
         status: 'success',
         message: 'Profil ma’lumotlari muvaffaqiyatli saqlandi',
         data: {
            id: updatedUser.id,
            name: updatedUser.name || '',
            phone: updatedUser.phone || '',
            email: updatedUser.email || '',
            image: updatedUser.image || '',
            bio: updatedUser.bio || '',
            birthday: updatedUser.birthday || '',
         },
      })
   } catch (error: any) {
      console.error('[PROFILE_PATCH]', error)
      return NextResponse.json(
         { error: error?.message || 'Profilni yangilab bo‘lmadi' },
         { status: 500 }
      )
   }
}
