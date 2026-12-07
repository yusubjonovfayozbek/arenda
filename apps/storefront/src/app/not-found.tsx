import Link from 'next/link'
import { Home, ArrowLeft, Search, ShieldCheck, ShoppingBag, RotateCcw } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default function NotFound() {
   return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-16 text-center">
         <div className="w-20 h-20 rounded-full bg-amber-500/10 dark:bg-amber-500/20 text-[#E3B04B] flex items-center justify-center mb-6">
            <span className="text-3xl font-black font-mono">404</span>
         </div>

         <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#1A1A18] dark:text-white mb-3">
            Sahifa topilmadi
         </h1>

         <p className="max-w-md text-sm sm:text-base text-[#1A1A18]/70 dark:text-neutral-400 mb-8 leading-relaxed">
            Siz qidirayotgan sahifa mavjud emas, nomi o‘zgartirilgan yoki vaqtinchalik ko‘chirilgan bo‘lishi mumkin.
         </p>

         <div className="flex flex-wrap items-center justify-center gap-3 max-w-lg mb-10">
            <Link
               href="/"
               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A1A18] text-white dark:bg-white dark:text-[#1A1A18] font-semibold text-sm hover:opacity-90 transition-all shadow-xs"
            >
               <Home className="w-4 h-4" />
               Bosh sahifa
            </Link>

            <Link
               href="/products"
               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white font-medium text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-all"
            >
               <ShoppingBag className="w-4 h-4 text-[#E3B04B]" />
               Katalog
            </Link>

            <Link
               href="/my-rentals"
               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white font-medium text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-all"
            >
               <RotateCcw className="w-4 h-4 text-emerald-500" />
               Mening arendalarim
            </Link>

            <Link
               href="/admin"
               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium text-sm hover:bg-amber-500/20 transition-all"
            >
               <ShieldCheck className="w-4 h-4 text-[#E3B04B]" />
               Admin panel
            </Link>
         </div>

         <div className="text-xs text-[#1A1A18]/50 dark:text-neutral-500">
            Agar biror xatolik deb hisoblasangiz, sahifani yangilang (Ctrl + F5).
         </div>
      </div>
   )
}
