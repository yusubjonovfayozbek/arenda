'use client'

import React, { useState, useEffect } from 'react'
import {
   ShieldCheck,
   AlertCircle,
   User,
   Phone,
   Mail,
   CreditCard,
   Banknote,
   LogIn,
} from 'lucide-react'
import Link from 'next/link'

import { Separator } from '@/components/native/separator'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { calculateRentalTotals, clearLocalCart } from '@/lib/cart'
import { useCartContext } from '@/state/Cart'
import { PaymeCheckoutDialog } from '@/components/composites/payme-checkout-dialog'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { formatPrice } from '@/lib/currency'
import type { PaymentMethodType, RentalRecord } from '@/types/rental'

export function Receipt() {
   const { cart, dispatchCart } = useCartContext()
   const { authenticated, userName, userEmail, userPhone } = useAuthenticated()

   const items = cart?.items || []
   const totals = calculateRentalTotals(items)

   // Checkout modal states
   const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
   const [isPaymeModalOpen, setIsPaymeModalOpen] = useState(false)
   const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('cash')
   const [errorMessage, setErrorMessage] = useState<string | null>(null)

   // Customer inputs
   const [customerName, setCustomerName] = useState('')
   const [customerPhone, setCustomerPhone] = useState('')
   const [customerEmail, setCustomerEmail] = useState('')

   useEffect(() => {
      const localName = typeof window !== 'undefined' ? localStorage.getItem('user_name') : ''
      const localPhone = typeof window !== 'undefined' ? localStorage.getItem('user_phone') : ''
      const localEmail = typeof window !== 'undefined' ? localStorage.getItem('user_email') : ''

      if (localName || userName) setCustomerName(localName || userName || '')
      if (localPhone || userPhone) setCustomerPhone(localPhone || userPhone || '')
      if (localEmail || userEmail) setCustomerEmail(localEmail || userEmail || '')

      if (authenticated && !localPhone && !userPhone) {
         fetch('/api/profile', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
               if (data?.phone) {
                  setCustomerPhone(data.phone)
                  if (typeof window !== 'undefined') {
                     localStorage.setItem('user_phone', data.phone)
                  }
               }
               if (data?.name && !localName && !userName) {
                  setCustomerName(data.name)
               }
            })
            .catch(() => {})
      }
   }, [authenticated, userName, userEmail, userPhone])

   function handleInitiateCheckout(e: React.FormEvent) {
      e.preventDefault()
      if (items.length === 0) return

      if (!authenticated) {
         setErrorMessage('Buyurtmani rasmiylashtirish uchun avval tizimga kiring.')
         return
      }

      if (!customerName.trim() || !customerPhone.trim()) {
         setErrorMessage('Iltimos, ismingiz va telefon raqamingizni kiriting.')
         return
      }

      setErrorMessage(null)
      setIsCheckoutOpen(false)
      setIsPaymeModalOpen(true)
   }

   async function createTransactionalRentals(method: PaymentMethodType): Promise<RentalRecord[]> {
      const createdRentals: RentalRecord[] = []

      for (const item of items) {
         const product = item.product || {}
         const res = await fetch('/api/rentals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               productId: item.productId || product.id,
               startDate: item.startDate,
               endDate: item.endDate,
               customerName: customerName.trim(),
               customerPhone: customerPhone.trim(),
               customerEmail: customerEmail.trim() || undefined,
               paymentMethod: method,
            }),
         })

         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'Arendani saqlashda xatolik yuz berdi')
         }

         createdRentals.push(data as RentalRecord)
      }

      if (typeof window !== 'undefined' && customerPhone.trim()) {
         try {
            localStorage.setItem('user_phone', customerPhone.trim())
         } catch {
            // ignore
         }
      }

      clearLocalCart()
      dispatchCart({ items: [] })

      return createdRentals
   }

   return (
      <>
         <Card className="border shadow-xs sticky top-20">
            <CardHeader className="p-4 pb-2">
               <CardTitle className="text-base font-bold flex items-center justify-between">
                  <span>Arenda hisob-kitobi</span>
                  <Badge variant="outline" className="text-xs">
                     {totals.itemCount} ta buyum
                  </Badge>
               </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-2 text-xs space-y-3">
               <div className="space-y-2">
                  <div className="flex justify-between text-muted-foreground">
                     <span>Arenda summasi:</span>
                     <span className="font-medium text-foreground">
                        {formatPrice(totals.rentalCost)}
                     </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                     <span className="flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Zalog depoziti (qaytariladi):
                     </span>
                     <span className="font-medium text-foreground">
                        {formatPrice(totals.depositTotal)}
                     </span>
                  </div>
               </div>

               <Separator />

               <div className="flex justify-between items-baseline font-bold text-sm">
                  <span>Jami to‘lanadigan:</span>
                  <div className="text-right">
                     <span className="text-primary text-base block font-mono">
                        {formatPrice(totals.grandTotal)}
                     </span>
                  </div>
               </div>

               {/* Supported payment badges */}
               <div className="rounded-lg bg-muted/60 p-2.5 text-[11px] space-y-2">
                  <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                     Qo‘llab-quvvatlanadigan to‘lovlar:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                     <div className="h-6 px-2 rounded bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1">
                        <Banknote className="h-3 w-3" />
                        Naqd pul
                     </div>
                     <div className="h-6 px-2 rounded bg-[#00CCCC] text-white font-extrabold text-[11px] flex items-center">
                        payme
                     </div>
                     <div className="h-6 px-2 rounded bg-blue-600 text-white font-bold text-[11px] flex items-center">
                        CLICK
                     </div>
                     <div className="h-6 px-2 rounded bg-[#7000FF] text-white font-bold text-[11px] flex items-center">
                        Uzum
                     </div>
                  </div>
               </div>
            </CardContent>

            <CardFooter className="p-4 pt-1">
               <Button
                  onClick={() => setIsCheckoutOpen(true)}
                  disabled={items.length === 0}
                  className="w-full h-11 text-xs font-bold flex items-center justify-center gap-2 bg-[#00CCCC] hover:bg-[#00b3b3] text-white shadow-xs cursor-pointer"
               >
                  <CreditCard className="h-4 w-4" />
                  <span>To‘lov usulini tanlash va rasmiylashtirish</span>
               </Button>
            </CardFooter>
         </Card>

         {/* Rasmiylashtirish (Checkout) Dialog */}
         <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
            <DialogContent className="sm:max-w-[500px]">
               <DialogHeader>
                  <DialogTitle className="text-lg font-bold flex items-center gap-2">
                     <CreditCard className="h-5 w-5 text-primary" />
                     To‘lov va Arendani Rasmiylashtirish
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                     Aloqa ma’lumotlaringiz va qulay to‘lov usulini tanlang.
                  </DialogDescription>
               </DialogHeader>

               {!authenticated ? (
                  <div className="py-4 text-center space-y-3">
                     <p className="text-xs text-muted-foreground">
                        Arendani rasmiylashtirish uchun avval shaxsiy hisobingizga kiring.
                     </p>
                     <Link href="/login">
                        <Button className="text-xs font-bold gap-1.5 cursor-pointer">
                           <LogIn className="h-4 w-4" />
                           Tizimga kirish
                        </Button>
                     </Link>
                  </div>
               ) : (
                  <>
                     {errorMessage && (
                        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-destructive text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                           <p>{errorMessage}</p>
                        </div>
                     )}

                     <form onSubmit={handleInitiateCheckout} className="space-y-4 pt-1">
                        {/* Payment method selector */}
                        <div className="space-y-1.5">
                           <Label className="text-xs font-semibold text-foreground uppercase tracking-wider block">
                              To‘lov usulini tanlang:
                           </Label>
                           <div className="grid grid-cols-4 gap-2">
                              <button
                                 type="button"
                                 onClick={() => setSelectedMethod('cash')}
                                 className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                    selectedMethod === 'cash'
                                       ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 ring-2 ring-emerald-600'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-emerald-600 text-white font-bold text-[10px] flex items-center">
                                    Naqd
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Topshirishda</span>
                              </button>

                              <button
                                 type="button"
                                 onClick={() => setSelectedMethod('payme')}
                                 className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                    selectedMethod === 'payme'
                                       ? 'border-[#00CCCC] bg-[#00CCCC]/10 ring-2 ring-[#00CCCC]'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-[#00CCCC] text-white font-extrabold text-[11px] flex items-center">
                                    payme
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Onlayn</span>
                              </button>

                              <button
                                 type="button"
                                 onClick={() => setSelectedMethod('click')}
                                 className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                    selectedMethod === 'click'
                                       ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-500'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-blue-600 text-white font-bold text-[11px] flex items-center">
                                    CLICK
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Click Up</span>
                              </button>

                              <button
                                 type="button"
                                 onClick={() => setSelectedMethod('uzum')}
                                 className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                    selectedMethod === 'uzum'
                                       ? 'border-[#7000FF] bg-[#7000FF]/10 ring-2 ring-[#7000FF]'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-[#7000FF] text-white font-bold text-[11px] flex items-center">
                                    Uzum
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Uzum Bank</span>
                              </button>
                           </div>
                        </div>

                        {/* Customer Information */}
                        <div className="space-y-2.5 pt-1">
                           <div className="space-y-1">
                              <Label htmlFor="cust_name" className="text-xs font-semibold flex items-center gap-1">
                                 <User className="h-3 w-3 text-primary" />
                                 Ism va familiyangiz *
                              </Label>
                              <Input
                                 id="cust_name"
                                 placeholder="Masalan: Sardor Rustamov"
                                 value={customerName}
                                 onChange={(e) => setCustomerName(e.target.value)}
                                 required
                                 className="h-9 text-xs"
                              />
                           </div>

                           <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                 <Label htmlFor="cust_phone" className="text-xs font-semibold flex items-center gap-1">
                                    <Phone className="h-3 w-3 text-primary" />
                                    Telefon raqamingiz *
                                 </Label>
                                 {customerPhone && (
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                       Akkauntdan avtomatik qo‘yildi
                                    </span>
                                 )}
                              </div>
                              <Input
                                 id="cust_phone"
                                 placeholder="+998 90 123 45 67"
                                 value={customerPhone}
                                 onChange={(e) => setCustomerPhone(e.target.value)}
                                 required
                                 className="h-9 text-xs font-mono"
                              />
                           </div>

                           <div className="space-y-1">
                              <Label htmlFor="cust_email" className="text-xs font-semibold flex items-center gap-1 text-muted-foreground">
                                 <Mail className="h-3 w-3 text-primary" />
                                 Email (elektron chek uchun)
                              </Label>
                              <Input
                                 id="cust_email"
                                 type="email"
                                 placeholder="fayoz@gmail.com"
                                 value={customerEmail}
                                 onChange={(e) => setCustomerEmail(e.target.value)}
                                 className="h-9 text-xs"
                              />
                           </div>
                        </div>

                        {/* Total Summary */}
                        <div className="p-3 rounded-lg bg-muted/60 border text-xs flex items-center justify-between font-mono">
                           <span className="text-muted-foreground font-sans font-medium">Jami to‘lanadigan:</span>
                           <span className="font-bold text-base text-foreground">
                              {formatPrice(totals.grandTotal)}
                           </span>
                        </div>

                        <div className="pt-1">
                           <Button
                              type="submit"
                              disabled={!customerName.trim() || !customerPhone.trim()}
                              className="w-full h-11 text-xs font-bold bg-[#00CCCC] hover:bg-[#00b3b3] text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                           >
                              <CreditCard className="h-4 w-4" />
                              Davom etish ({formatPrice(totals.grandTotal)})
                           </Button>
                        </div>
                     </form>
                  </>
               )}
            </DialogContent>
         </Dialog>

         {/* Transactional Multi-provider Checkout Modal */}
         <PaymeCheckoutDialog
            isOpen={isPaymeModalOpen}
            onClose={() => setIsPaymeModalOpen(false)}
            amountUsd={totals.grandTotal}
            items={items}
            customerName={customerName}
            customerPhone={customerPhone}
            customerEmail={customerEmail}
            initialMethod={selectedMethod}
            authenticated={authenticated}
            onCreateRentals={createTransactionalRentals}
         />
      </>
   )
}
