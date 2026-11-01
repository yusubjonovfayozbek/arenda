import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import fs from 'fs'
import path from 'path'

export async function GET(req: NextRequest) {
   const hasSmtp = Boolean(process.env.MAIL_SMTP_HOST && process.env.MAIL_SMTP_USER)
   return NextResponse.json({
      configured: hasSmtp,
      host: process.env.MAIL_SMTP_HOST || 'smtp.gmail.com',
      user: process.env.MAIL_SMTP_USER || '',
      port: process.env.MAIL_SMTP_PORT || '587',
   })
}

export async function POST(req: NextRequest) {
   try {
      const { user, pass, host = 'smtp.gmail.com', port = 587 } = await req.json().catch(() => ({}))

      if (!user || !pass) {
         return NextResponse.json(
            { error: 'Gmail manzili va parolini kiriting' },
            { status: 400 }
         )
      }

      const cleanUser = String(user).trim()
      const cleanPass = String(pass).replace(/\s+/g, '') // Google app passwords often have spaces

      // Test SMTP connection first
      const testTransporter = nodemailer.createTransport({
         host,
         port: Number(port),
         secure: false,
         auth: {
            user: cleanUser,
            pass: cleanPass,
         },
      })

      // Verify credentials
      await testTransporter.verify()

      // Save to process.env
      process.env.MAIL_SMTP_HOST = host
      process.env.MAIL_SMTP_PORT = String(port)
      process.env.MAIL_SMTP_USER = cleanUser
      process.env.MAIL_SMTP_PASS = cleanPass
      process.env.MAIL_SMTP_SECURE = 'false'

      // Also append to .env file in workspace
      try {
         const envPath = path.join(process.cwd(), '.env')
         const envContent = `\nMAIL_SMTP_HOST=${host}\nMAIL_SMTP_PORT=${port}\nMAIL_SMTP_USER=${cleanUser}\nMAIL_SMTP_PASS=${cleanPass}\nMAIL_SMTP_SECURE=false\n`
         fs.appendFileSync(envPath, envContent, 'utf8')
      } catch (fErr) {
         console.warn('[SMTP Config] Could not write .env file:', fErr)
      }

      // Send a test confirmation email to the user
      try {
         await testTransporter.sendMail({
            from: `"Arenda Platformasi" <${cleanUser}>`,
            to: cleanUser,
            subject: 'Arenda: Gmail pochtangiz muvaffaqiyatli ulandi!',
            text: `Tabriklaymiz! Sizning Gmail pochtangiz Arenda platformasiga muvaffaqiyatli ulandi. Endi barcha tasdiqlash kodlari to‘g‘ridan-to‘g‘ri shu pochtangizga yuboriladi.`,
            html: `
               <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
                  <h2 style="color: #1a1a18; margin-top: 0;">Tabriklaymiz!</h2>
                  <p>Sizning Gmail pochtangiz (<b>${cleanUser}</b>) Arenda platformasiga muvaffaqiyatli ulandi.</p>
                  <p>Endi barcha bir martalik tasdiqlash kodlari to‘g‘ridan-to‘g‘ri ushbu pochtangizga yetib boradi.</p>
                  <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
                  <p style="font-size: 12px; color: #888;">© Arenda Platformasi</p>
               </div>
            `,
         })
      } catch (sendErr) {
         console.warn('[SMTP Config] Test email send failed:', sendErr)
      }

      return NextResponse.json({
         status: 'success',
         message: `Gmail muvaffaqiyatli ulandi! ${cleanUser} pochtasiga tasdiqlash xati yuborildi.`,
         configured: true,
      })
   } catch (error: any) {
      console.error('[SMTP Config Error]', error)
      let msg = error?.message || 'SMTP ulanishida xatolik'
      if (msg.includes('Invalid login') || msg.includes('535-5.7.8')) {
         msg = 'Google login yoki parol noto‘g‘ri. Eslatma: Oddiy parol emas, Google "App Password" (Ilova paroli)dan foydalanish zarur (myaccount.google.com/apppasswords).'
      }
      return NextResponse.json({ error: msg }, { status: 400 })
   }
}
