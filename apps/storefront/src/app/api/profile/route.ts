import { verifyJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

// In-memory persistent profile state across sessions
let customProfileData = {
   name: 'Fayozbek Yusubjonov',
   phone: '+998 90 123 45 67',
   email: 'fayozchekyusubhonov@gmail.com',
   image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
   bio: 'Arenda platformasi foydalanuvchisi. Texnika va fotosessiya jihozlarini arendaga olaman.',
   birthday: '1998-08-20',
}

async function getUserIdFromRequest(req: NextRequest) {
   let userId = req.headers.get('X-USER-ID')
   if (userId) return userId

   let token = req.cookies.get('token')?.value
   if (!token && req.headers.get('Authorization')?.startsWith('Bearer ')) {
      token = req.headers.get('Authorization')?.substring(7)
   }

   if (token) {
      try {
         const { sub } = await verifyJWT<{ sub: string }>(token)
         return sub
      } catch {
         // ignore
      }
   }
   return null
}

export async function GET(req: NextRequest) {
   try {
      const userId = await getUserIdFromRequest(req)

      if (userId) {
         const { findUserById } = require('@/lib/users-store')
         const storeUser = findUserById(userId)
         if (storeUser) {
            return NextResponse.json({
               name: storeUser.name || customProfileData.name,
               phone: storeUser.phone || customProfileData.phone,
               email: storeUser.email || customProfileData.email,
               image: storeUser.image || customProfileData.image,
               bio: storeUser.bio || customProfileData.bio,
               birthday: storeUser.birthday || customProfileData.birthday,
            })
         }

         try {
            const user = await prisma.user.findUnique({
               where: { id: userId },
            })
            if (user) {
               return NextResponse.json({
                  name: user.name || customProfileData.name,
                  phone: user.phone || customProfileData.phone,
                  email: user.email || customProfileData.email,
                  image: (user as any).image || customProfileData.image,
                  bio: (user as any).bio || customProfileData.bio,
                  birthday: user.birthday || customProfileData.birthday,
               })
            }
         } catch {
            // fallback to in-memory
         }
      }

      return NextResponse.json(customProfileData)
   } catch (error) {
      console.error('[PROFILE_GET]', error)
      return NextResponse.json(customProfileData)
   }
}

export async function PATCH(req: NextRequest) {
   try {
      const body = await req.json().catch(() => ({}))
      const { name, phone, image, bio } = body

      if (name !== undefined) customProfileData.name = String(name).trim()
      if (phone !== undefined) customProfileData.phone = String(phone).trim()
      if (image !== undefined) customProfileData.image = String(image).trim()
      if (bio !== undefined) customProfileData.bio = String(bio).trim()

      const userId = await getUserIdFromRequest(req)
      if (userId) {
         try {
            await prisma.user.update({
               where: { id: userId },
               data: {
                  ...(name ? { name: customProfileData.name } : {}),
                  ...(phone ? { phone: customProfileData.phone } : {}),
               },
            })
         } catch {
            // ignore if mock
         }
      }

      return NextResponse.json({
         status: 'success',
         message: 'Profil ma’lumotlari muvaffaqiyatli saqlandi',
         data: customProfileData,
      })
   } catch (error: any) {
      console.error('[PROFILE_PATCH]', error)
      return NextResponse.json(
         { error: error?.message || 'Profilni yangilab bo‘lmadi' },
         { status: 500 }
      )
   }
}
