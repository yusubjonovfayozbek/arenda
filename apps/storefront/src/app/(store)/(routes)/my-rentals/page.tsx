'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
   Clock,
   Calendar,
   ShieldCheck,
   ShoppingBag,
   ChevronRight,
   Copy,
   Check,
   Hash,
   Tag,
   Info,
   Camera,
   LogIn,
   AlertCircle,
   ExternalLink,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { toast } from 'react-hot-toast'
import type { RentalRecord, PaymentMethodType, PaymentStatusType } from '@/types/rental'
import { formatPrice } from '@/lib/currency'

const METHOD_LABELS: Record<PaymentMethodType, string> = {
   payme: 'Payme',
   click: 'CLICK',
   uzum: 'Uzum Bank',
   cash: 'Naqd pul',
}

function getPaymentBadge(method: PaymentMethodType, status: PaymentStatusType) {
   const label = METHOD_LABELS[method] || method
   switch (status) {
      case 'PAID':
         return {
            text: `${label}: To‘langan`,
            className: 'bg-emerald-600 hover:bg-emerald-700 text-white',
         }
      case 'AWAITING_CASH_PAYMENT':
         return {
            text: `${label}: Topshirishda to‘lanadi`,
            className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300',
         }
      case 'AWAITING_PAYMENT':
      case 'PROCESSING':
         return {
            text: `${label}: To‘lov kutilmoqda`,
            className: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300',
         }
      case 'REFUNDED':
         return {
            text: `${label}: Qaytarilgan`,
            className: 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
         }
      case 'FAILED':
      case 'CANCELLED':
         return {
            text: `${label}: Bekor/Xato`,
            className: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300',
         }
      default:
         return {
            text: `${label}: ${status}`,
            className: 'bg-muted text-foreground',
         }
   }
}

export default function MyRentalsPage() {
   const { authenticated, isLoadingAuth } = useAuthenticated()
   const [rentals, setRentals] = useState<RentalRecord[]>([])
   const [loading, setLoading] = useState(true)
   const [errorMsg, setErrorMsg] = useState<string | null>(null)
   const [copiedId, setCopiedId] = useState<string | null>(null)

   useEffect(() => {
      if (isLoadingAuth) return
      if (!authenticated) {
         setRentals([])
         setLoading(false)
         return
      }

      let active = true
      async function fetchMyRentals() {
         try {
            setLoading(true)
            setErrorMsg(null)
            const res = await fetch('/api/rentals', { cache: 'no-store' })
            const data = await res.json().catch(() => ({}))
            if (!active) return

            if (!res.ok) {
               setErrorMsg(data.error || 'Arendalarni yuklashda xatolik yuz berdi.')
               setRentals([])
               return
            }

            setRentals(Array.isArray(data) ? data : [])
         } catch (err) {
            console.error('Error loading my rentals:', err)
            if (active) setErrorMsg('Server bilan bog‘lanishda xatolik yuz berdi.')
         } finally {
            if (active) setLoading(false)
         }
      }

      fetchMyRentals()
      return () => {
         active = false
      }
   }, [authenticated, isLoadingAuth])

   function handleCopy(text: string, label: string) {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
         navigator.clipboard.writeText(text)
         setCopiedId(text)
         toast.success(`${label} nusxalandi!`)
         setTimeout(() => setCopiedId(null), 2000)
      }
   }

   return (
      <div className="space-y-6 my-6 max-w-5xl mx-auto font-['Plus_Jakarta_Sans',sans-serif]">
         {/* Page Header */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-mono">
                     SHAXSIY HISOB
                  </Badge>
                  {authenticated && (
                     <span className="text-xs text-muted-foreground font-mono">
                        Mening arendalarim soni: {rentals.length} ta
                     </span>
                  )}
               </div>
               <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-['Space_Grotesk',sans-serif]">
                  Mening arendalarim
               </h1>
               <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                  Siz arendaga olgan barcha buyumlar, to‘lov holati, identifikatsiya raqamlari (ID) va zalog nazorati.
               </p>
            </div>

            <div className="p-3 rounded-xl border bg-muted/40 max-w-xs text-xs space-y-1">
               <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  Topshirish va qaytarishda:
               </p>
               <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Adminga quyidagi <span className="font-bold text-foreground">Mahsulot ID</span> yoki{' '}
                  <span className="font-bold text-foreground">Arenda kodi</span>ni aytishingiz kifoya.
               </p>
            </div>
         </div>

         {isLoadingAuth || loading ? (
            <div className="space-y-4">
               {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-32 bg-muted/50 rounded-xl animate-pulse" />
               ))}
            </div>
         ) : !authenticated ? (
            <div className="text-center py-16 px-4 border border-dashed rounded-2xl bg-card">
               <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-950/50 mx-auto flex items-center justify-center text-amber-600 mb-4">
                  <LogIn className="h-8 w-8" />
               </div>
               <h3 className="text-base font-bold text-foreground">Shaxsiy arendalarni ko‘rish uchun tizimga kiring</h3>
               <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-5 leading-relaxed">
                  Maxfiylikni himoyalash maqsadida buyurtmalar faqat egasiga ko‘rsatiladi.
               </p>
               <Link href="/login">
                  <Button className="text-xs font-semibold cursor-pointer gap-1.5">
                     <LogIn className="h-4 w-4" />
                     Kirish sahifasiga o‘tish
                  </Button>
               </Link>
            </div>
         ) : errorMsg ? (
            <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs">
               <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
               <div>
                  <p className="font-bold">Ma’lumotlarni yuklab bo‘lmadi</p>
                  <p className="mt-0.5 opacity-90">{errorMsg}</p>
               </div>
            </div>
         ) : rentals.length === 0 ? (
            <div className="text-center py-16 px-4 border border-dashed rounded-2xl bg-card">
               <div className="h-16 w-16 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground mb-4">
                  <ShoppingBag className="h-8 w-8" />
               </div>
               <h3 className="text-base font-bold text-foreground">Sizda hozircha arendalar mavjud emas</h3>
               <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-5 leading-relaxed">
                  Siz hali birorta ham buyumni arendaga olmadingiz. Katalogdan o‘zingizga mos texnikani tanlang va bir zumda arendaga oling!
               </p>
               <Link href="/catalog">
                  <Button className="text-xs font-semibold cursor-pointer">
                     Katalogga o‘tish
                     <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
               </Link>
            </div>
         ) : (
            <div className="space-y-4">
               {rentals.map((rental) => {
                  const isActive = rental.status === 'ACTIVE'
                  const isReturned = rental.status === 'RETURNED'
                  const isPending = rental.status === 'PENDING'
                  const payBadge = getPaymentBadge(rental.paymentMethod, rental.paymentStatus)

                  return (
                     <Card
                        key={rental.id}
                        className={cn(
                           'border overflow-hidden transition-all shadow-xs',
                           isActive && 'border-emerald-500/40 bg-emerald-50/10 dark:bg-emerald-950/10',
                           isReturned && 'border-border/60',
                           isPending && 'border-amber-500/40'
                        )}
                     >
                        <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                           <div className="flex items-start sm:items-center gap-4">
                              <div className="relative h-20 w-20 rounded-lg overflow-hidden bg-muted shrink-0 border">
                                 {rental.productImage ? (
                                    <Image
                                       src={rental.productImage}
                                       alt={rental.productTitle}
                                       fill
                                       className="object-cover"
                                       unoptimized
                                    />
                                 ) : (
                                    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                                       Rasm yo‘q
                                    </div>
                                 )}
                              </div>

                              <div className="space-y-1.5">
                                 <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-bold text-sm sm:text-base text-foreground">
                                       {rental.productTitle}
                                    </h4>
                                    <Badge
                                       variant={
                                          isActive
                                             ? 'default'
                                             : isReturned
                                             ? 'secondary'
                                             : 'outline'
                                       }
                                       className={cn(
                                          'text-[10px] font-semibold',
                                          isActive && 'bg-emerald-600 hover:bg-emerald-700 text-white',
                                          isReturned && 'bg-neutral-200 dark:bg-neutral-800 text-foreground',
                                          isPending && 'border-amber-500 text-amber-600'
                                       )}
                                    >
                                       {isActive
                                          ? 'Arendada (Qo‘lda)'
                                          : isReturned
                                          ? 'Qaytarib topshirilgan'
                                          : 'Topshirilishi kutilmoqda'}
                                    </Badge>
                                    <Badge
                                       variant="outline"
                                       className={cn('text-[10px] font-mono font-bold', payBadge.className)}
                                    >
                                       {payBadge.text}
                                    </Badge>
                                 </div>

                                 <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    <div className="inline-flex items-center gap-1.5 bg-muted/80 dark:bg-neutral-800/80 px-2.5 py-1 rounded-md border text-xs">
                                       <Tag className="h-3.5 w-3.5 text-[#E3B04B]" />
                                       <span className="text-muted-foreground font-medium">Mahsulot ID:</span>
                                       <span className="font-mono font-bold text-foreground">
                                          #{rental.productId}
                                       </span>
                                       <button
                                          type="button"
                                          onClick={() => handleCopy(rental.productId, 'Mahsulot ID')}
                                          title="Nusxalash"
                                          className="text-muted-foreground hover:text-foreground p-0.5 ml-0.5"
                                       >
                                          {copiedId === rental.productId ? (
                                             <Check className="h-3 w-3 text-emerald-600" />
                                          ) : (
                                             <Copy className="h-3 w-3" />
                                          )}
                                       </button>
                                    </div>

                                    <div className="inline-flex items-center gap-1.5 bg-primary/5 px-2.5 py-1 rounded-md border border-primary/20 text-xs">
                                       <Hash className="h-3.5 w-3.5 text-primary" />
                                       <span className="text-muted-foreground font-medium">Arenda kodi:</span>
                                       <span className="font-mono font-bold text-primary">
                                          #{rental.id}
                                       </span>
                                       <button
                                          type="button"
                                          onClick={() => handleCopy(rental.id, 'Arenda kodi')}
                                          title="Nusxalash"
                                          className="text-muted-foreground hover:text-foreground p-0.5 ml-0.5"
                                       >
                                          {copiedId === rental.id ? (
                                             <Check className="h-3 w-3 text-emerald-600" />
                                          ) : (
                                             <Copy className="h-3 w-3" />
                                          )}
                                       </button>
                                    </div>
                                 </div>

                                 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-0.5">
                                    <p className="flex items-center gap-1.5">
                                       <Calendar className="h-3.5 w-3.5 text-primary" />
                                       <span>Muddat:</span>
                                       <span className="font-medium text-foreground">
                                          {rental.startDate} — {rental.endDate}
                                       </span>
                                       <span className="font-semibold text-[11px]">({rental.days} kun)</span>
                                    </p>

                                    {rental.handoverPhotos && rental.handoverPhotos.length > 0 && (
                                       <p className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                                          <Camera className="h-3 w-3" />
                                          Holat rasmlari olingan ({rental.handoverPhotos.length} ta)
                                       </p>
                                    )}
                                 </div>

                                 {rental.paymentStatus === 'AWAITING_PAYMENT' && rental.paymeReceiptUrl && (
                                    <div className="pt-1">
                                       <a
                                          href={rental.paymeReceiptUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                                       >
                                          <ExternalLink className="h-3.5 w-3.5" />
                                          To‘lov sahifasiga o‘tish
                                       </a>
                                    </div>
                                 )}
                              </div>
                           </div>

                           <div className="w-full md:w-auto flex flex-row md:flex-col justify-between md:items-end border-t md:border-t-0 pt-3 md:pt-0 gap-2 shrink-0">
                              <div className="space-y-0.5 text-left md:text-right text-xs">
                                 <div className="text-muted-foreground text-[11px]">
                                    Kunlik: {formatPrice(rental.dailyPrice)} • Zalog: {formatPrice(rental.deposit)}
                                 </div>
                                 <div className="font-bold text-sm sm:text-base text-primary font-mono">
                                    Jami: {formatPrice(rental.totalAmount)}
                                 </div>
                              </div>

                              <div className="text-right">
                                 {rental.isDepositRefunded ? (
                                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                                       <Check className="h-3 w-3" />
                                       Zalog qaytarildi ({formatPrice(rental.deposit)})
                                    </div>
                                 ) : isReturned ? (
                                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-800">
                                       <Clock className="h-3 w-3" />
                                       Zalog qaytarilishi kutilmoqda ({formatPrice(rental.deposit)})
                                    </div>
                                 ) : (
                                    <div className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                                       <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                       Zalog depozitda ({formatPrice(rental.deposit)})
                                    </div>
                                 )}
                              </div>
                           </div>
                        </CardContent>
                     </Card>
                  )
               })}
            </div>
         )}
      </div>
   )
}
