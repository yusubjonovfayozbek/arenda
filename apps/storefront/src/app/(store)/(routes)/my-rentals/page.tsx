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
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { toast } from 'react-hot-toast'
import type { RentalRecord } from '@/lib/rentals-store'
import { formatPrice } from '@/lib/currency'

export default function MyRentalsPage() {
   const { authenticated, userName, userEmail } = useAuthenticated()
   const [rentals, setRentals] = useState<RentalRecord[]>([])
   const [loading, setLoading] = useState(true)
   const [copiedId, setCopiedId] = useState<string | null>(null)

   useEffect(() => {
      async function fetchMyRentals() {
         try {
            setLoading(true)
            const res = await fetch('/api/rentals', { cache: 'no-store' })
            if (res.ok) {
               const allRentals: RentalRecord[] = await res.json()
               if (Array.isArray(allRentals)) {
                  // Get current user credentials
                  const localEmail =
                     typeof window !== 'undefined'
                        ? localStorage.getItem('user_email') || userEmail || ''
                        : ''
                  const localName =
                     typeof window !== 'undefined'
                        ? localStorage.getItem('user_name') || userName || ''
                        : ''
                  const localPhone =
                     typeof window !== 'undefined'
                        ? localStorage.getItem('user_phone') || ''
                        : ''

                  // Read locally placed booking IDs
                  let myBookedIds: string[] = []
                  try {
                     if (typeof window !== 'undefined') {
                        const raw = localStorage.getItem('my_booked_rental_ids')
                        if (raw) myBookedIds = JSON.parse(raw)
                     }
                  } catch {
                     // ignore
                  }

                  // Strict filter: ONLY show this user's own rentals!
                  const myOnly = allRentals.filter((r) => {
                     // 1. Direct ID match from local bookings
                     if (myBookedIds.includes(r.id)) return true

                     // 2. Email match
                     if (
                        localEmail &&
                        r.customerEmail &&
                        r.customerEmail.toLowerCase().trim() === localEmail.toLowerCase().trim()
                     ) {
                        return true
                     }

                     // 3. Phone match
                     if (
                        localPhone &&
                        r.customerPhone &&
                        r.customerPhone.replace(/\D/g, '') === localPhone.replace(/\D/g, '')
                     ) {
                        return true
                     }

                     // 4. Name match
                     if (
                        localName &&
                        r.customerName &&
                        r.customerName.toLowerCase().trim() === localName.toLowerCase().trim()
                     ) {
                        return true
                     }

                     return false
                  })

                  setRentals(myOnly)
               }
            }
         } catch (err) {
            console.error('Error loading my rentals:', err)
         } finally {
            setLoading(false)
         }
      }

      fetchMyRentals()
   }, [userEmail, userName])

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
         {/* Page Header (No search bar - only user's personal rentals) */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-mono">
                     SHAXSIY HISOB
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">
                     Mening arendalarim soni: {rentals.length} ta
                  </span>
               </div>
               <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-['Space_Grotesk',sans-serif]">
                  Mening arendalarim
               </h1>
               <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                  Siz arendaga olgan barcha buyumlar, ularning identifikatsiya raqamlari (ID) va zalog holati.
               </p>
            </div>

            {/* Quick reminder for admin pickup/return */}
            <div className="p-3 rounded-xl border bg-muted/40 max-w-xs text-xs space-y-1">
               <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  Topshirish va qaytarishda:
               </p>
               <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Adminga quyidagi <span className="font-bold text-foreground">Mahsulot ID</span> yoki <span className="font-bold text-foreground">Arenda kodi</span>ni aytishingiz kifoya.
               </p>
            </div>
         </div>

         {/* Rentals Listing for Buyer */}
         {loading ? (
            <div className="space-y-4">
               {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-32 bg-muted/50 rounded-xl animate-pulse" />
               ))}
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
                           {/* Left info: Image & Title */}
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
                                    {rental.paymentStatus === 'PAID' && (
                                       <Badge className="bg-[#00CCCC] hover:bg-[#00b3b3] text-white text-[10px] font-mono font-bold">
                                          Payme: To‘langan
                                       </Badge>
                                    )}
                                 </div>

                                 {/* PRODUCT ID INSTEAD OF BUYER */}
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

                                 {/* Dates & Photos Info */}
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
                              </div>
                           </div>

                           {/* Right info: Money Breakdown & Deposit Status */}
                           <div className="w-full md:w-auto flex flex-row md:flex-col justify-between md:items-end border-t md:border-t-0 pt-3 md:pt-0 gap-2 shrink-0">
                              <div className="space-y-0.5 text-left md:text-right text-xs">
                                 <div className="text-muted-foreground text-[11px]">
                                    Kunlik: {formatPrice(rental.dailyPrice)} • Zalog: {formatPrice(rental.deposit)}
                                 </div>
                                 <div className="font-bold text-sm sm:text-base text-primary font-mono">
                                    Jami: {formatPrice(rental.totalAmount)}
                                 </div>
                              </div>

                              {/* Zalog (Deposit) Status for Buyer */}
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
