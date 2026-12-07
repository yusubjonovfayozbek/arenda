import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
   return NextResponse.json(
      {
         status: 'error',
         message:
            'Hozirda demo versiya bo‘lgani uchun Email va SMS orqali ro‘yxatdan o‘tish hali mavjud emas. Iltimos, Google orqali kiring.',
      },
      { status: 400 }
   )
}

