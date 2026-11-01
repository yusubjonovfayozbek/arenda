import config from '@/config/site'
import { Metadata } from 'next'
import Link from 'next/link'

import { UserAuthForm } from './components/user-auth-form'

export const metadata: Metadata = {
   title: 'Kirish va Ro‘yxatdan o‘tish | Arenda Platformasi',
   description: 'Arenda platformasiga kirish yoki yangi hisob ochish.',
}

export default function AuthenticationPage() {
   return (
      <div className="min-h-screen w-full bg-[#FDFCF8] dark:bg-[#121210] text-[#1A1A18] dark:text-[#FDFCF8] flex items-center justify-center font-['Plus_Jakarta_Sans',sans-serif]">
         <div className="grid grid-cols-1 lg:grid-cols-[480px_1fr] w-full min-h-screen max-w-[1600px]">
            {/* Desktop Branding Sidebar */}
            <aside className="hidden lg:flex bg-[#1A1A18] text-white p-8 lg:p-14 flex-col justify-between">
               <div className="font-['Space_Grotesk',sans-serif] font-semibold text-2xl tracking-tighter text-white">
                  <Link href="/">
                     ARENDA<span className="text-[#E3B04B]">.</span>
                  </Link>
               </div>

               <div className="my-12 max-w-md">
                  <h3 className="font-['Space_Grotesk',sans-serif] text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.05] tracking-tight mb-5 text-white">
                     Qulay va ishonchli onlayn arenda
                  </h3>
                  <p className="text-sm lg:text-base text-white/70 leading-relaxed font-normal">
                     Istalgan buyumni o‘zingizga mos muddatga arendaga oling. Shaffof narxlar, kafolatlangan zalog qaytarilishi va tezkor xizmat.
                  </p>
               </div>

               <div className="text-[11px] uppercase tracking-widest text-white/50 font-medium">
                  © {new Date().getFullYear()} Arenda Platformasi.
               </div>
            </aside>

            {/* Main Form Area: Centered and responsive on all devices */}
            <main className="p-4 sm:p-8 lg:p-14 flex flex-col justify-center items-center w-full">
               <div className="w-full max-w-[420px] mx-auto">
                  {/* Mobile-only logo */}
                  <div className="lg:hidden text-center mb-6">
                     <Link href="/" className="inline-block">
                        <span className="font-['Space_Grotesk',sans-serif] font-bold text-2xl tracking-tight text-primary">
                           ARENDA<span className="text-[#E3B04B]">.</span>
                        </span>
                     </Link>
                  </div>

                  <h1 className="font-['Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold tracking-tight mb-2 text-[#1A1A18] dark:text-white">
                     Xush kelibsiz!
                  </h1>
                  <p className="text-xs text-[#1A1A18]/60 dark:text-neutral-400 mb-6">
                     Arenda xizmatlaridan foydalanish uchun hisobingizga kiring yoki ro‘yxatdan o‘ting.
                  </p>

                  <UserAuthForm defaultMode="login" />

                  <p className="text-[11px] text-[#1A1A18]/50 dark:text-neutral-500 mt-8 text-center leading-relaxed">
                     Davom etish orqali siz bizning{' '}
                     <Link
                        href="/privacy"
                        className="underline underline-offset-2 hover:text-[#E3B04B] transition-colors"
                     >
                        Foydalanish qoidalari
                     </Link>{' '}
                     va{' '}
                     <Link
                        href="/privacy"
                        className="underline underline-offset-2 hover:text-[#E3B04B] transition-colors"
                     >
                        Maxfiylik siyosatiga
                     </Link>{' '}
                     rozilik bildirasiz.
                  </p>
               </div>
            </main>
         </div>
      </div>
   )
}
