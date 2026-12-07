'use client'

import React, { useEffect, useState } from 'react'
import { format, differenceInCalendarDays, startOfToday, addDays, parseISO } from 'date-fns'
import { DateRange } from 'react-day-picker'
import {
   Calendar as CalendarIcon,
   CheckCircle2,
   AlertCircle,
   Clock,
   Check,
   ShoppingCart,
   ArrowRight,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
   Popover,
   PopoverContent,
   PopoverTrigger,
} from '@/components/ui/popover'
import { Badge } from '@/components/ui/badge'
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog'
import { addRentalToLocalCart } from '@/lib/cart'
import type { ProductWithIncludes } from '@/types/prisma'
import { PaymeCheckoutDialog } from '@/components/composites/payme-checkout-dialog'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { CreditCard } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { formatPrice } from '@/lib/currency'

interface BookedRange {
   id: string
   startDate: string
   endDate: string
   status: string
}

export default function RentalBooking({
   product,
}: {
   product: ProductWithIncludes
}) {
   const router = useRouter()
   const today = startOfToday()
   const tomorrow = addDays(today, 1)
   const [date, setDate] = useState<DateRange | undefined>()
   const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([])
   const [loadingRanges, setLoadingRanges] = useState(true)
   const [isAddedModalOpen, setIsAddedModalOpen] = useState(false)
   const { userName, userEmail, userPhone } = useAuthenticated()
   const [isPaymeDirectOpen, setIsPaymeDirectOpen] = useState(false)
   const [isConflict, setIsConflict] = useState(false)

   const dailyPrice =
      product?.discount > 0 ? product.price - product.discount : product.price
   const deposit = Math.max(30, Math.round(dailyPrice * 0.5))

   async function handleDirectPaymeSuccess(paymentData: any) {
      if (!date?.from || !date?.to) return

      try {
         const startDate = format(date.from, 'yyyy-MM-dd')
         const endDate = format(date.to, 'yyyy-MM-dd')
         const localName = typeof window !== 'undefined' ? localStorage.getItem('user_name') : ''
         const localEmail = typeof window !== 'undefined' ? localStorage.getItem('user_email') : ''
         const localPhone = typeof window !== 'undefined' ? localStorage.getItem('user_phone') : ''

         const res = await fetch('/api/rentals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               productId: product.id,
               productTitle: product.title,
               productImage: product.images?.[0] || '',
               startDate,
               endDate,
               customerName: localName || userName || 'Mijoz',
               customerEmail: localEmail || userEmail || 'mijoz@example.com',
               customerPhone: localPhone || userPhone || '+998 90 123 45 67',
               paymentMethod: 'payme',
               paymentStatus: 'PAID',
               transactionId: paymentData.transactionId,
               paidAmountUzs: paymentData.paidAmountUzs,
            }),
         })

         const data = await res.json()
         if (data.id && typeof window !== 'undefined') {
            const existing = JSON.parse(localStorage.getItem('my_booked_rental_ids') || '[]')
            localStorage.setItem('my_booked_rental_ids', JSON.stringify([...existing, data.id]))
         }
      } catch (err) {
         console.error('Direct Payme booking error:', err)
      }
   }

   // Fetch existing booked ranges for this product
   useEffect(() => {
      async function fetchAvailability() {
         try {
            setLoadingRanges(true)
            const res = await fetch(`/api/rentals?productId=${product.id}`)
            if (res.ok) {
               const data = await res.json()
               setBookedRanges(data.bookedRanges || [])
            }
         } catch (err) {
            console.error('Error fetching booked ranges:', err)
         } finally {
            setLoadingRanges(false)
         }
      }

      if (product?.id) {
         fetchAvailability()
      }
   }, [product.id])

   // Calculate days and check availability when date changes
   const days =
      date?.from && date?.to
         ? Math.max(1, differenceInCalendarDays(date.to, date.from) + 1)
         : 0

   const rentalCost = days * dailyPrice
   const totalAmount = rentalCost + (days > 0 ? deposit : 0)

   useEffect(() => {
      if (!date?.from || !date?.to) {
         setIsConflict(false)
         return
      }

      const selStart = format(date.from, 'yyyy-MM-dd')
      const selEnd = format(date.to, 'yyyy-MM-dd')

      const conflict = bookedRanges.some(
         (r) =>
            r.status !== 'CANCELLED' &&
            selStart <= r.endDate &&
            selEnd >= r.startDate
      )

      setIsConflict(conflict)
   }, [date, bookedRanges])

   // Disabled matcher for react-day-picker: today and past dates are disabled, tomorrow is open
   const disabledDates = [
      { before: tomorrow },
      ...bookedRanges.map((r) => ({
         from: parseISO(r.startDate),
         to: parseISO(r.endDate),
      })),
   ]

   function handleAddToCart() {
      if (!date?.from || !date?.to || isConflict || days <= 0) return

      const startDate = format(date.from, 'yyyy-MM-dd')
      const endDate = format(date.to, 'yyyy-MM-dd')

      addRentalToLocalCart({
         productId: product.id,
         product: {
            id: product.id,
            title: product.title,
            price: product.price,
            discount: product.discount,
            images: product.images,
            description: product.description,
         },
         startDate,
         endDate,
         days,
         dailyPrice,
         deposit,
         totalAmount,
      })

      setIsAddedModalOpen(true)
   }

   return (
      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
         <div className="flex items-center justify-between border-b pb-3">
            <div>
               <h4 className="font-semibold text-base">Arenda muddatini tanlang</h4>
               <p className="text-xs text-muted-foreground mt-0.5">
                  Kunlik narx: {formatPrice(dailyPrice)} | Zalog: {formatPrice(deposit)}
               </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
               <CheckCircle2 className="h-3.5 w-3.5" />
               Zalog qaytariladi
            </div>
         </div>

         {/* Date Range Picker */}
         <div className="space-y-2">
            <div className="flex items-center justify-between">
               <label className="text-xs font-semibold text-foreground">
                  Arenda sanalari (Boshlanish - Tugash)
               </label>
               <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-900/50">
                  Ertangi kundan boshlab ochiq
               </span>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
               <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
               <span>Mahsulotni yetkazib berish vaqtini inobatga olgan holda, arenda faqat <strong>ertangi kundan ({format(tomorrow, 'dd.MM.yyyy')})</strong> boshlab beriladi. Bugun yopiq.</span>
            </div>

            <Popover>
               <PopoverTrigger asChild>
                  <Button
                     variant="outline"
                     className={cn(
                        'w-full justify-start text-left font-normal h-11',
                        !date && 'text-muted-foreground'
                     )}
                  >
                     <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-primary" />
                     {date?.from ? (
                        date.to ? (
                           <span className="font-medium text-foreground">
                              {format(date.from, 'dd.MM.yyyy')} —{' '}
                              {format(date.to, 'dd.MM.yyyy')}{' '}
                              <span className="ml-1 text-xs text-muted-foreground">
                                 ({days} kun)
                              </span>
                           </span>
                        ) : (
                           <span>
                              {format(date.from, 'dd.MM.yyyy')} — Tugash sanasini tanlang
                           </span>
                        )
                     ) : (
                        <span>Sanani tanlash uchun bosing ({format(tomorrow, 'dd.MM.yyyy')} dan boshlab)</span>
                     )}
                  </Button>
               </PopoverTrigger>
               <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                     initialFocus
                     mode="range"
                     defaultMonth={date?.from || tomorrow}
                     selected={date}
                     onSelect={setDate}
                     numberOfMonths={2}
                     disabled={disabledDates}
                  />
               </PopoverContent>
            </Popover>
         </div>

         {/* Availability Status Notification */}
         {date?.from && date?.to && (
            <div>
               {isConflict ? (
                  <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-destructive text-sm">
                     <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                     <div>
                        <p className="font-semibold text-xs">Bu sanalarda mahsulot band!</p>
                        <p className="text-xs opacity-90">
                           Tanlangan sana oralig‘ida mahsulot band qilingan. Iltimos, boshqa sanalarni tanlang.
                        </p>
                     </div>
                  </div>
               ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-400 text-xs">
                     <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                     <p className="font-medium">
                        Ushbu sanalar bo‘sh va arendaga olish uchun mavjud.
                     </p>
                  </div>
               )}
            </div>
         )}

         {/* Auto Price Calculation Breakdown */}
         {days > 0 && !isConflict && (
            <div className="space-y-2 rounded-lg bg-muted/40 p-4 border text-xs">
               <div className="flex justify-between text-muted-foreground">
                  <span>Kunlik narx:</span>
                  <span className="font-medium text-foreground">{formatPrice(dailyPrice)} / kun</span>
               </div>
               <div className="flex justify-between text-muted-foreground">
                  <span>Arenda muddati:</span>
                  <span className="font-medium text-foreground">{days} kun</span>
               </div>
               <div className="flex justify-between text-muted-foreground">
                  <span>Arenda summasi ({days} kun × {formatPrice(dailyPrice)}):</span>
                  <span className="font-medium text-foreground">{formatPrice(rentalCost)}</span>
               </div>
               <div className="flex justify-between text-muted-foreground">
                  <span className="flex items-center gap-1">
                     Zalog puli (qaytarib beriladi):
                  </span>
                  <span className="font-medium text-foreground">{formatPrice(deposit)}</span>
               </div>
               <div className="border-t pt-2 mt-2 flex justify-between font-bold text-sm">
                  <span>Jami summa:</span>
                  <span className="text-primary">{formatPrice(totalAmount)}</span>
               </div>
               <p className="text-[11px] text-muted-foreground italic pt-1">
                  * Buyum butun holatda qaytarilgach, {formatPrice(deposit)} zalog to‘liq qaytarib beriladi.
               </p>
            </div>
         )}

         {/* Add to Cart & Payme Direct Actions */}
         <div className="space-y-2 pt-1">
            <Button
               type="button"
               onClick={() => setIsPaymeDirectOpen(true)}
               disabled={!date?.from || !date?.to || isConflict}
               className="w-full h-11 text-xs font-bold flex items-center justify-center gap-2 bg-[#00CCCC] hover:bg-[#00b3b3] text-white shadow-xs cursor-pointer"
            >
               <CreditCard className="h-4 w-4" />
               <span>Payme orqali to‘lash ({formatPrice(totalAmount)})</span>
            </Button>

            <Button
               type="button"
               variant="outline"
               onClick={handleAddToCart}
               className="w-full h-10 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
               disabled={!date?.from || !date?.to || isConflict}
            >
               <ShoppingCart className="h-4 w-4" />
               {isConflict ? 'Sanalarda band' : 'Savatga qo‘shish'}
            </Button>
         </div>

         {/* Success Modal after adding to cart */}
         <Dialog open={isAddedModalOpen} onOpenChange={setIsAddedModalOpen}>
            <DialogContent className="sm:max-w-[425px]">
               <DialogHeader>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-2">
                     <Check className="h-6 w-6" />
                  </div>
                  <DialogTitle className="text-center text-lg">Mahsulot savatga qo‘shildi!</DialogTitle>
                  <DialogDescription className="text-center text-xs">
                     Tanlangan arenda muddati muvaffaqiyatli saqlandi.
                  </DialogDescription>
               </DialogHeader>

               <div className="space-y-2 rounded-lg bg-muted p-4 text-xs">
                  <div className="flex justify-between">
                     <span className="text-muted-foreground">Mahsulot:</span>
                     <span className="font-medium">{product.title}</span>
                  </div>
                  <div className="flex justify-between">
                     <span className="text-muted-foreground">Arenda muddati:</span>
                     <span className="font-medium">
                        {date?.from ? format(date.from, 'dd.MM.yyyy') : ''} —{' '}
                        {date?.to ? format(date.to, 'dd.MM.yyyy') : ''} ({days} kun)
                     </span>
                  </div>
                  <div className="flex justify-between">
                     <span className="text-muted-foreground">Zalog puli:</span>
                     <span className="font-medium">{formatPrice(deposit)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 font-bold">
                     <span>Jami summa:</span>
                     <span className="text-primary">{formatPrice(totalAmount)}</span>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                     variant="outline"
                     onClick={() => setIsAddedModalOpen(false)}
                     className="text-xs"
                  >
                     Davom etish
                  </Button>
                  <Button
                     onClick={() => {
                        setIsAddedModalOpen(false)
                        router.push('/cart')
                     }}
                     className="text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                     Savatga o‘tish
                     <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
               </div>
            </DialogContent>
         </Dialog>

         {/* Direct Payme Checkout Modal */}
         <PaymeCheckoutDialog
            isOpen={isPaymeDirectOpen}
            onClose={() => setIsPaymeDirectOpen(false)}
            amountUsd={totalAmount}
            items={[{ product, days, deposit, totalAmount }]}
            customerName={userName || 'Mijoz'}
            customerPhone={'+998 90 123 45 67'}
            customerEmail={userEmail || ''}
            onPaymentSuccess={async (paymentData) => {
               await handleDirectPaymeSuccess(paymentData)
            }}
         />
      </div>
   )
}
