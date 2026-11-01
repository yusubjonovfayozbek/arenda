'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
   ShieldCheck,
   Clock,
   CheckCircle2,
   AlertCircle,
   User,
   Phone,
   Mail,
   MapPin,
   Check,
   Loader2,
   ArrowRight,
   CreditCard,
   Sparkles,
   Lock,
} from 'lucide-react'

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

export function Receipt() {
   const router = useRouter()
   const { cart, dispatchCart } = useCartContext()
   const { userName, userEmail, userPhone } = useAuthenticated()

   const items = cart?.items || []
   const totals = calculateRentalTotals(items)

   // Checkout modal states
   const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
   const [isPaymeModalOpen, setIsPaymeModalOpen] = useState(false)
   const [selectedMethod, setSelectedMethod] = useState<'payme' | 'click' | 'uzum'>('payme')
   const [isSubmitting, setIsSubmitting] = useState(false)
   const [errorMessage, setErrorMessage] = useState<string | null>(null)
   const [successData, setSuccessData] = useState<any[] | null>(null)
   const [latestPayment, setLatestPayment] = useState<any | null>(null)

   // Customer inputs
   const [customerName, setCustomerName] = useState('')
   const [customerPhone, setCustomerPhone] = useState('')
   const [customerEmail, setCustomerEmail] = useState('')
   const [customerAddress, setCustomerAddress] = useState('')

   useEffect(() => {
      const localName = typeof window !== 'undefined' ? localStorage.getItem('user_name') : ''
      const localPhone = typeof window !== 'undefined' ? localStorage.getItem('user_phone') : ''
      const localEmail = typeof window !== 'undefined' ? localStorage.getItem('user_email') : ''

      if (localName || userName) setCustomerName(localName || userName || '')
      if (localPhone || userPhone) setCustomerPhone(localPhone || userPhone || '')
      if (localEmail || userEmail) setCustomerEmail(localEmail || userEmail || '')

      if (!localPhone && !userPhone) {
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
   }, [userName, userEmail, userPhone])

   // Start Checkout - Payment is mandatory before booking can be created
   function handleInitiateCheckout(e: React.FormEvent) {
      e.preventDefault()
      if (items.length === 0) return

      if (!customerName.trim() || !customerPhone.trim()) {
         setErrorMessage('Iltimos, ismingiz va telefon raqamingizni kiriting.')
         return
      }

      setErrorMessage(null)

      // To‘lovsiz rasmiylashtirilmaydi - faqat to‘lov tasdiqlangandan so‘ng adminga ko‘rinadi
      setIsPaymeModalOpen(true)
   }

   // Process booking after payment confirmation
   async function processBookingAndSave(paymentInfo: any) {
      try {
         setIsSubmitting(true)
         setErrorMessage(null)

         const createdRentals: any[] = []
         const newBookedIds: string[] = []

         for (const item of items) {
            const product = item.product || {}
            const res = await fetch('/api/rentals', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                  productId: item.productId || product.id,
                  productTitle: product.title || 'Arenda Mahsuloti',
                  productImage: (product.images && product.images[0]) || '',
                  startDate: item.startDate,
                  endDate: item.endDate,
                  days: item.days,
                  dailyPrice: item.dailyPrice,
                  deposit: item.deposit,
                  totalAmount: item.totalAmount,
                  customerName: customerName.trim(),
                  customerPhone: customerPhone.trim(),
                  customerEmail: customerEmail.trim() || undefined,
                  paymentMethod: paymentInfo.paymentMethod,
                  paymentStatus: paymentInfo.paymentStatus,
                  transactionId: paymentInfo.transactionId,
                  paidAmountUzs: paymentInfo.paidAmountUzs,
               }),
            })

            const data = await res.json()
            if (!res.ok) {
               throw new Error(data.error || 'Arendani saqlashda xatolik yuz berdi')
            }

            createdRentals.push(data)
            if (data.id) newBookedIds.push(data.id)
         }

         // Save booked IDs to localStorage so user immediately sees them in "Mening arendalarim"
         if (typeof window !== 'undefined') {
            try {
               const existing = JSON.parse(localStorage.getItem('my_booked_rental_ids') || '[]')
               localStorage.setItem(
                  'my_booked_rental_ids',
                  JSON.stringify([...existing, ...newBookedIds])
               )
               if (customerPhone.trim()) {
                  localStorage.setItem('user_phone', customerPhone.trim())
               }
            } catch {
               // ignore
            }
         }

         // Clear cart
         clearLocalCart()
         dispatchCart({ items: [] })

         setLatestPayment(paymentInfo)
         setSuccessData(createdRentals)
      } catch (err: any) {
         console.error('Order checkout error:', err)
         setErrorMessage(err.message || 'Xatolik yuz berdi. Qaytadan urinib ko‘ring.')
      } finally {
         setIsSubmitting(false)
      }
   }

   const formattedUzs = Math.round(totals.grandTotal * 12850).toLocaleString('uz-UZ')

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
                        ${totals.rentalCost.toFixed(2)}
                     </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                     <span className="flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Zalog depoziti (qaytariladi):
                     </span>
                     <span className="font-medium text-foreground">
                        ${totals.depositTotal.toFixed(2)}
                     </span>
                  </div>
               </div>

               <Separator />

               <div className="flex justify-between items-baseline font-bold text-sm">
                  <span>Jami to‘lanadigan:</span>
                  <div className="text-right">
                     <span className="text-primary text-base block font-mono">
                        ${totals.grandTotal.toFixed(2)}
                     </span>
                     <span className="text-[11px] font-normal text-muted-foreground font-mono">
                        ≈ {formattedUzs} so‘m
                     </span>
                  </div>
               </div>

               {/* Supported payment badges */}
               <div className="rounded-lg bg-muted/60 p-2.5 text-[11px] space-y-2">
                  <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
                     Qo‘llab-quvvatlanadigan to‘lovlar:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                     <div className="h-6 px-2 rounded bg-[#00CCCC] text-white font-extrabold text-[11px] flex items-center">
                        payme
                     </div>
                     <div className="h-6 px-2 rounded bg-blue-600 text-white font-bold text-[11px] flex items-center">
                        CLICK
                     </div>
                     <div className="h-6 px-2 rounded bg-[#7000FF] text-white font-bold text-[11px] flex items-center">
                        Uzum
                     </div>
                     <span className="text-[10px] text-muted-foreground ml-1">Uzcard / Humo</span>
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
                  <span>Payme orqali to‘lash va rasmiylashtirish</span>
               </Button>
            </CardFooter>
         </Card>

         {/* Rasmiylashtirish (Checkout) Dialog */}
         <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
            <DialogContent className="sm:max-w-[500px]">
               {successData ? (
                  // Success confirmation view with Payme electronic check
                  <div className="py-4 space-y-4 text-center">
                     <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <Check className="h-8 w-8 stroke-[3]" />
                     </div>
                     <div className="space-y-1">
                        <DialogTitle className="text-xl font-bold font-['Space_Grotesk',sans-serif]">
                           Arenda muvaffaqiyatli rasmiylashtirildi!
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                           To‘lov Payme tizimi orqali qabul qilindi. Mahsulot siz uchun band qilindi.
                        </DialogDescription>
                     </div>

                     {/* Electronic Check */}
                     <div className="rounded-xl border bg-muted/40 p-4 space-y-2 text-xs font-mono text-left">
                        <div className="flex justify-between border-b pb-1.5 font-bold">
                           <span className="text-muted-foreground">To‘lov tizimi:</span>
                           <span className="text-[#00CCCC] uppercase">{latestPayment?.paymentMethod || 'PAYME'}</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">Tranzaksiya:</span>
                           <span className="truncate max-w-[200px]">{latestPayment?.transactionId || `PAYME_${Date.now()}`}</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">To‘langan summa:</span>
                           <span className="font-bold text-emerald-600">
                              {latestPayment?.paidAmountUzs ? `${latestPayment.paidAmountUzs.toLocaleString('uz-UZ')} so‘m` : `${formattedUzs} so‘m`} (${totals.grandTotal.toFixed(2)})
                           </span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">Mijoz:</span>
                           <span>{customerName}</span>
                        </div>
                        <div className="flex justify-between border-t pt-1.5 font-bold">
                           <span className="text-muted-foreground">Holati:</span>
                           <span className="text-emerald-600">To‘landi (0% komissiya)</span>
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-2 pt-2">
                        <Button
                           variant="outline"
                           onClick={() => {
                              setIsCheckoutOpen(false)
                              setSuccessData(null)
                              router.push('/products')
                           }}
                           className="text-xs"
                        >
                           Katalogga qaytish
                        </Button>
                        <Button
                           onClick={() => {
                              setIsCheckoutOpen(false)
                              setSuccessData(null)
                              router.push('/my-rentals')
                           }}
                           className="text-xs font-bold bg-primary text-primary-foreground"
                        >
                           Mening arendalarim
                        </Button>
                     </div>
                  </div>
               ) : (
                  // Checkout form with Payment Method selector
                  <>
                     <DialogHeader>
                        <DialogTitle className="text-lg font-bold flex items-center gap-2">
                           <CreditCard className="h-5 w-5 text-primary" />
                           To‘lov va Arendani Rasmiylashtirish
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                           Payme yoki boshqa to‘lov tizimi orqali to‘lovni xavfsiz amalga oshiring.
                        </DialogDescription>
                     </DialogHeader>

                     {errorMessage && (
                        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-destructive text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                           <p>{errorMessage}</p>
                        </div>
                     )}

                     <form onSubmit={handleInitiateCheckout} className="space-y-4 pt-1">
                        {/* 1. To‘lov usulini tanlash */}
                        <div className="space-y-1.5">
                           <Label className="text-xs font-semibold text-foreground uppercase tracking-wider block">
                              To‘lov tizimini tanlang:
                           </Label>
                           <div className="grid grid-cols-3 gap-2">
                              {/* Payme */}
                              <div
                                 onClick={() => setSelectedMethod('payme')}
                                 className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                    selectedMethod === 'payme'
                                       ? 'border-[#00CCCC] bg-[#00CCCC]/10 ring-2 ring-[#00CCCC]'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-[#00CCCC] text-white font-extrabold text-[11px] flex items-center">
                                    payme
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Karta / App</span>
                              </div>

                              {/* CLICK */}
                              <div
                                 onClick={() => setSelectedMethod('click')}
                                 className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                    selectedMethod === 'click'
                                       ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-500'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-blue-600 text-white font-bold text-[11px] flex items-center">
                                    CLICK
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Click Up</span>
                              </div>

                              {/* Uzum Bank */}
                              <div
                                 onClick={() => setSelectedMethod('uzum')}
                                 className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                    selectedMethod === 'uzum'
                                       ? 'border-[#7000FF] bg-[#7000FF]/10 ring-2 ring-[#7000FF]'
                                       : 'hover:border-primary/40'
                                 }`}
                              >
                                 <div className="h-6 px-2 rounded bg-[#7000FF] text-white font-bold text-[11px] flex items-center">
                                    Uzum
                                 </div>
                                 <span className="text-[10px] font-semibold text-foreground">Uzum Bank</span>
                              </div>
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
                           <span className="text-muted-foreground font-sans font-medium">To‘lanadigan:</span>
                           <div className="text-right">
                              <span className="font-bold text-base text-foreground block">
                                 {formattedUzs} so‘m
                              </span>
                              <span className="text-[10px] text-muted-foreground font-sans">
                                 (${totals.grandTotal.toFixed(2)})
                              </span>
                           </div>
                        </div>

                        {/* Mandatory Payment Notice */}
                        <div className="flex items-start gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 p-2.5 text-[11px] text-teal-800 dark:text-teal-300">
                           <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#00CCCC]" />
                           <p>
                              <strong>To‘lov majburiy:</strong> To‘lov to‘liq amalga oshirilgandan so‘nggina arenda rasmiylashtiriladi va adminga ko‘rinadi. To‘lov qilinmasa buyurtma qabul qilinmaydi.
                           </p>
                        </div>

                        <div className="pt-1">
                           <Button
                              type="submit"
                              disabled={isSubmitting || !customerName.trim() || !customerPhone.trim()}
                              className="w-full h-11 text-xs font-bold bg-[#00CCCC] hover:bg-[#00b3b3] text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                           >
                              {isSubmitting ? (
                                 <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Arenda rasmiylashtirilmoqda...
                                 </>
                              ) : (
                                 <>
                                    <CreditCard className="h-4 w-4" />
                                    To‘lovga o‘tish va rasmiylashtirish ({formattedUzs} so‘m)
                                 </>
                              )}
                           </Button>
                        </div>
                     </form>
                  </>
               )}
            </DialogContent>
         </Dialog>

         {/* Interactive Payme Checkout Modal */}
         <PaymeCheckoutDialog
            isOpen={isPaymeModalOpen}
            onClose={() => setIsPaymeModalOpen(false)}
            amountUsd={totals.grandTotal}
            items={items}
            customerName={customerName}
            customerPhone={customerPhone}
            customerEmail={customerEmail}
            initialMethod={selectedMethod}
            onPaymentSuccess={async (paymentData) => {
               setIsPaymeModalOpen(false)
               await processBookingAndSave(paymentData)
            }}
         />
      </>
   )
}
