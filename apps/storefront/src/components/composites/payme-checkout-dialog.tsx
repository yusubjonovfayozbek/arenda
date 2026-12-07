'use client'

import React, { useState, useEffect } from 'react'
import {
   CheckCircle2,
   AlertCircle,
   Loader2,
   ShieldCheck,
   ArrowRight,
   X,
   Copy,
   Check,
   Banknote,
   Lock,
   ExternalLink,
   RefreshCw,
   LogIn,
   Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import { formatPrice } from '@/lib/currency'
import type { PaymentMethodType, PaymentStatusType, RentalRecord } from '@/types/rental'

interface ProviderAvailabilityItem {
   configured: boolean
   live: boolean
   mode: string
}

interface ProviderAvailabilityResponse {
   databaseConfigured: boolean
   providers: {
      payme: ProviderAvailabilityItem
      click: ProviderAvailabilityItem
      uzum: ProviderAvailabilityItem
      cash: ProviderAvailabilityItem
   }
}

interface CheckoutLinkItem {
   rental: RentalRecord
   checkoutUrl: string
   amountUzs: number
}

interface DemoRentalItem {
   rental: RentalRecord
   amountUzs: number
   transactionId?: string | null
}

interface PaymeCheckoutDialogProps {
   isOpen: boolean
   onClose: () => void
   amountUsd: number
   items: any[]
   customerName: string
   customerPhone: string
   customerEmail?: string
   initialMethod?: PaymentMethodType
   authenticated?: boolean
   onCreateRentals: (method: PaymentMethodType) => Promise<RentalRecord[]>
}

const PROVIDER_LABELS: Record<PaymentMethodType, string> = {
   payme: 'Payme',
   click: 'CLICK',
   uzum: 'Uzum Bank',
   cash: 'Naqd pul',
}

const PAYMENT_STATUS_LABELS: Record<PaymentStatusType, string> = {
   AWAITING_PAYMENT: 'Onlayn to‘lov kutilmoqda',
   AWAITING_CASH_PAYMENT: 'Naqd to‘lov kutilmoqda',
   PROCESSING: 'To‘lov tekshirilmoqda',
   PAID: 'To‘langan',
   FAILED: 'To‘lov amalga oshmadi',
   CANCELLED: 'Bekor qilingan',
   REFUNDED: 'Qaytarilgan',
}

export function PaymeCheckoutDialog({
   isOpen,
   onClose,
   amountUsd,
   items,
   customerName,
   customerPhone,
   initialMethod = 'cash',
   authenticated = true,
   onCreateRentals,
}: PaymeCheckoutDialogProps) {
   const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(initialMethod)
   const [step, setStep] = useState<
      'SELECT' | 'DEMO_CHECKOUT' | 'EXTERNAL_CHECKOUT' | 'CASH_RESERVED' | 'PAID_CONFIRMED'
   >('SELECT')

   const [providersInfo, setProvidersInfo] = useState<ProviderAvailabilityResponse | null>(null)
   const [loadingProviders, setLoadingProviders] = useState(false)

   const [loading, setLoading] = useState(false)
   const [checkingStatusId, setCheckingStatusId] = useState<string | null>(null)
   const [errorMessage, setErrorMessage] = useState<string | null>(null)
   const [createdRentals, setCreatedRentals] = useState<RentalRecord[]>([])
   const [checkoutLinks, setCheckoutLinks] = useState<CheckoutLinkItem[]>([])
   const [demoRentals, setDemoRentals] = useState<DemoRentalItem[]>([])
   const [isDemoMode, setIsDemoMode] = useState(false)
   const [copiedId, setCopiedId] = useState<string | null>(null)

   useEffect(() => {
      if (!isOpen) return
      setPaymentMethod(initialMethod || 'cash')
      setStep('SELECT')
      setErrorMessage(null)
      setCreatedRentals([])
      setCheckoutLinks([])
      setDemoRentals([])
      setIsDemoMode(false)
      setCopiedId(null)

      let active = true
      async function fetchProviders() {
         try {
            setLoadingProviders(true)
            const res = await fetch('/api/payments/providers', { cache: 'no-store' })
            if (res.ok && active) {
               const data = await res.json()
               setProvidersInfo(data)
            }
         } catch {
            // ignore
         } finally {
            if (active) setLoadingProviders(false)
         }
      }
      fetchProviders()

      return () => {
         active = false
      }
   }, [isOpen, initialMethod])

   if (!isOpen) return null

   const formattedAmount = formatPrice(amountUsd)
   const dbReady = providersInfo ? providersInfo.databaseConfigured : true
   const isProviderLive = (method: PaymentMethodType) => {
      if (method === 'cash') return true
      if (!providersInfo) return false
      return Boolean(providersInfo.providers?.[method]?.live)
   }

   async function handleProceed() {
      if (!authenticated) {
         setErrorMessage('Buyurtmani rasmiylashtirish uchun avval tizimga kiring.')
         return
      }

      if (!dbReady) {
         setErrorMessage(
            'PostgreSQL ma’lumotlar bazasi (DATABASE_URL) ulanmagan. Sozlamalarda DATABASE_URL kiritilmaguncha buyurtma yaratib bo‘lmaydi.'
         )
         return
      }

      try {
         setLoading(true)
         setErrorMessage(null)

         const rentals = await onCreateRentals(paymentMethod)
         if (!rentals || rentals.length === 0) {
            throw new Error('Buyurtma yaratilmadi.')
         }
         setCreatedRentals(rentals)

         if (paymentMethod === 'cash') {
            setIsDemoMode(false)
            setStep('CASH_RESERVED')
            toast.success('Buyurtma naqd to‘lov uchun band qilindi!')
            return
         }

         const links: CheckoutLinkItem[] = []
         const demos: DemoRentalItem[] = []

         for (const rental of rentals) {
            const payRes = await fetch(`/api/payments/${paymentMethod}`, {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ rentalId: rental.id }),
            })
            const payData = await payRes.json().catch(() => ({}))
            if (!payRes.ok) {
               throw new Error(
                  payData.error || `${PROVIDER_LABELS[paymentMethod]} to‘lovini boshlab bo‘lmadi.`
               )
            }

            if (payData.mode === 'live' && payData.checkoutUrl) {
               links.push({
                  rental,
                  checkoutUrl: payData.checkoutUrl,
                  amountUzs: Number(payData.amountUzs || rental.paidAmountUzs || 0),
               })
            } else if (payData.mode === 'demo') {
               demos.push({
                  rental,
                  amountUzs: Number(payData.amountUzs || rental.paidAmountUzs || 0),
                  transactionId: payData.transactionId || rental.transactionId,
               })
            } else {
               throw new Error(
                  `${PROVIDER_LABELS[paymentMethod]} to‘lov javobi noto‘g‘ri formatda qaytdi.`
               )
            }
         }

         if (links.length > 0 && demos.length === 0) {
            setCheckoutLinks(links)
            setDemoRentals([])
            setIsDemoMode(false)
            setStep('EXTERNAL_CHECKOUT')
         } else {
            setDemoRentals(demos)
            setCheckoutLinks([])
            setIsDemoMode(true)
            setStep('DEMO_CHECKOUT')
         }
      } catch (err: any) {
         setErrorMessage(err?.message || 'Buyurtmani rasmiylashtirishda xatolik yuz berdi.')
      } finally {
         setLoading(false)
      }
   }

   async function handleConfirmDemoPayment() {
      if (paymentMethod === 'cash' || demoRentals.length === 0) return

      try {
         setLoading(true)
         setErrorMessage(null)

         const paidIds = new Set<string>()
         for (const item of demoRentals) {
            const res = await fetch(`/api/payments/${paymentMethod}`, {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                  rentalId: item.rental.id,
                  action: 'confirm_demo_payment',
               }),
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
               throw new Error(
                  data.error || `${PROVIDER_LABELS[paymentMethod]} demo to‘lovini tasdiqlab bo‘lmadi.`
               )
            }
            paidIds.add(item.rental.id)
         }

         setCreatedRentals((prev) =>
            prev.map((r) => (paidIds.has(r.id) ? { ...r, paymentStatus: 'PAID' } : r))
         )
         setDemoRentals((prev) =>
            prev.map((item) =>
               paidIds.has(item.rental.id)
                  ? { ...item, rental: { ...item.rental, paymentStatus: 'PAID' } }
                  : item
            )
         )
         setIsDemoMode(true)
         toast.success(`${PROVIDER_LABELS[paymentMethod]} demo to‘lovi tasdiqlandi!`)
         setStep('PAID_CONFIRMED')
      } catch (err: any) {
         setErrorMessage(err?.message || 'Demo to‘lovni tasdiqlashda xatolik yuz berdi.')
      } finally {
         setLoading(false)
      }
   }

   async function handleCheckRentalPaymentStatus(rentalId: string) {
      try {
         setCheckingStatusId(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, { cache: 'no-store' })
         const data: RentalRecord & { error?: string } = await res.json().catch(() => ({} as any))
         if (!res.ok) {
            throw new Error(data.error || 'Holatni tekshirib bo‘lmadi')
         }

         setCreatedRentals((prev) => prev.map((r) => (r.id === rentalId ? data : r)))
         setCheckoutLinks((prev) =>
            prev.map((item) => (item.rental.id === rentalId ? { ...item, rental: data } : item))
         )

         if (data.paymentStatus === 'PAID') {
            toast.success('To‘lov tasdiqlandi!')
            setStep('PAID_CONFIRMED')
         } else {
            toast(`Joriy holat: ${PAYMENT_STATUS_LABELS[data.paymentStatus] || data.paymentStatus}`)
         }
      } catch (err: any) {
         toast.error(err?.message || 'Holatni tekshirishda xatolik')
      } finally {
         setCheckingStatusId(null)
      }
   }

   async function handleCopyUrl(id: string, url: string) {
      try {
         await navigator.clipboard.writeText(url)
         setCopiedId(id)
         toast.success('To‘lov havolasi nusxalandi')
         setTimeout(() => setCopiedId(null), 2000)
      } catch {
         toast.error('Havolani nusxalab bo‘lmadi')
      }
   }

   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 font-sans">
         <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 shadow-2xl border overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-muted/40 border-b px-6 py-4 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shadow-xs">
                     <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                     <h3 className="font-bold text-sm text-foreground">
                        Arenda Rasmiylashtirish va To‘lov
                     </h3>
                     <p className="text-[11px] text-muted-foreground">
                        {items.length} ta buyum • {customerName || 'Mijoz'} ({customerPhone || 'Telefon kiritilmagan'})
                     </p>
                  </div>
               </div>

               <button
                  type="button"
                  onClick={onClose}
                  className="p-1 rounded-full text-muted-foreground hover:bg-muted/80 transition-colors cursor-pointer"
               >
                  <X className="h-5 w-5" />
               </button>
            </div>

            {/* Total Ribbon */}
            <div className="bg-muted/30 px-6 py-3 border-b flex items-center justify-between text-xs">
               <span className="text-muted-foreground font-medium">Jami summa (arenda + zalog):</span>
               <span className="font-mono font-bold text-base text-foreground">{formattedAmount}</span>
            </div>

            <div className="p-6 space-y-4">
               {!authenticated ? (
                  <div className="text-center py-6 space-y-4">
                     <div className="h-14 w-14 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 mx-auto flex items-center justify-center">
                        <LogIn className="h-7 w-7" />
                     </div>
                     <div className="space-y-1">
                        <h4 className="font-bold text-base">Avval tizimga kiring</h4>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                           Arendani rasmiylashtirish va to‘lov qilish uchun shaxsiy hisobingizga kirishingiz kerak.
                        </p>
                     </div>
                     <div className="flex gap-2 justify-center">
                        <Button variant="outline" onClick={onClose} className="text-xs">
                           Bekor qilish
                        </Button>
                        <Link href="/login">
                           <Button className="text-xs font-bold gap-1.5 cursor-pointer">
                              <LogIn className="h-4 w-4" />
                              Kirish sahifasiga o‘tish
                           </Button>
                        </Link>
                     </div>
                  </div>
               ) : step === 'SELECT' ? (
                  <>
                     {!dbReady && (
                        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                           <div>
                              <p className="font-bold">PostgreSQL bazasi ulanmagan</p>
                              <p className="opacity-90 mt-0.5">
                                 Buyurtmalarni saqlash uchun serverda <code className="font-mono">DATABASE_URL</code> sozlanishi shart.
                              </p>
                           </div>
                        </div>
                     )}

                     {errorMessage && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                           <span>{errorMessage}</span>
                        </div>
                     )}

                     <div className="space-y-2">
                        <div className="flex items-center justify-between">
                           <span className="text-xs font-semibold text-foreground">
                              To‘lov usulini tanlang:
                           </span>
                           {loadingProviders && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                 <Loader2 className="h-3 w-3 animate-spin" />
                                 Tekshirilmoqda...
                              </span>
                           )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                           {/* Cash Option */}
                           <button
                              type="button"
                              onClick={() => {
                                 setPaymentMethod('cash')
                                 setErrorMessage(null)
                              }}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                                 paymentMethod === 'cash'
                                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-600'
                                    : 'hover:border-primary/40'
                              }`}
                           >
                              <div className="flex items-center justify-between">
                                 <span className="inline-flex items-center gap-1.5 font-bold text-xs text-emerald-700 dark:text-emerald-400">
                                    <Banknote className="h-4 w-4" />
                                    Naqd pul
                                 </span>
                                 <Badge variant="outline" className="text-[9px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                                    Tayyor
                                 </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                 Topshirish vaqtida to‘lanadi
                              </p>
                           </button>

                           {/* Payme Option */}
                           <button
                              type="button"
                              onClick={() => {
                                 setPaymentMethod('payme')
                                 setErrorMessage(null)
                              }}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                                 paymentMethod === 'payme'
                                    ? 'border-[#00CCCC] bg-[#00CCCC]/10 ring-1 ring-[#00CCCC]'
                                    : 'hover:border-primary/40'
                              }`}
                           >
                              <div className="flex items-center justify-between">
                                 <span className="font-extrabold text-xs text-[#00CCCC]">payme</span>
                                 <Badge variant="outline" className="text-[9px]">
                                    {isProviderLive('payme') ? 'Onlayn' : 'Demo rejim'}
                                 </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                 {isProviderLive('payme')
                                    ? 'Rasmiy Payme Checkout sahifasi'
                                    : 'Tezkor demo to‘lov tasdig‘i'}
                              </p>
                           </button>

                           {/* Click Option */}
                           <button
                              type="button"
                              onClick={() => {
                                 setPaymentMethod('click')
                                 setErrorMessage(null)
                              }}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                                 paymentMethod === 'click'
                                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/30 ring-1 ring-blue-600'
                                    : 'hover:border-primary/40'
                              }`}
                           >
                              <div className="flex items-center justify-between">
                                 <span className="font-extrabold text-xs text-blue-600">CLICK</span>
                                 <Badge variant="outline" className="text-[9px]">
                                    {isProviderLive('click') ? 'Onlayn' : 'Demo rejim'}
                                 </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                 {isProviderLive('click')
                                    ? 'Click Up orqali to‘lov'
                                    : 'Tezkor demo to‘lov tasdig‘i'}
                              </p>
                           </button>

                           {/* Uzum Option */}
                           <button
                              type="button"
                              onClick={() => {
                                 setPaymentMethod('uzum')
                                 setErrorMessage(null)
                              }}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                                 paymentMethod === 'uzum'
                                    ? 'border-[#7000FF] bg-[#7000FF]/10 ring-1 ring-[#7000FF]'
                                    : 'hover:border-primary/40'
                              }`}
                           >
                              <div className="flex items-center justify-between">
                                 <span className="font-extrabold text-xs text-[#7000FF]">Uzum Bank</span>
                                 <Badge variant="outline" className="text-[9px]">
                                    {isProviderLive('uzum') ? 'Onlayn' : 'Demo rejim'}
                                 </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                 {isProviderLive('uzum')
                                    ? 'Uzum Bank ilovasi orqali'
                                    : 'Tezkor demo to‘lov tasdig‘i'}
                              </p>
                           </button>
                        </div>
                     </div>

                     {paymentMethod !== 'cash' && !isProviderLive(paymentMethod) && !loadingProviders && (
                        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                           <p className="font-semibold">
                              {PROVIDER_LABELS[paymentMethod]} hozir Demo rejimda
                           </p>
                           <p className="text-[11px] opacity-90">
                              Jonli merchant kalitlari kiritilmagani uchun to‘lov sinov (demo) rejimida amalga oshiriladi. Real karta raqami yoki SMS kod talab qilinmaydi.
                           </p>
                        </div>
                     )}

                     <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
                        <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>
                           Sanalar PostgreSQL bazasida tranzaksiya bilan band qilinadi.{' '}
                           {paymentMethod !== 'cash' && !isProviderLive(paymentMethod)
                              ? 'Demo to‘lov server orqali buyurtmani tasdiqlaydi.'
                              : 'Onlayn to‘lov holati provayder webhook tasdig‘idan so‘ng yangilanadi.'}
                        </span>
                     </div>

                     <Button
                        type="button"
                        onClick={handleProceed}
                        disabled={loading || !dbReady}
                        className="w-full h-11 text-xs font-bold gap-2 cursor-pointer"
                     >
                        {loading ? (
                           <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Buyurtma yaratilmoqda...
                           </>
                        ) : paymentMethod === 'cash' ? (
                           <>
                              <Banknote className="h-4 w-4" />
                              Naqd pul bilan band qilish ({formattedAmount})
                           </>
                        ) : isProviderLive(paymentMethod) ? (
                           <>
                              <ExternalLink className="h-4 w-4" />
                              {PROVIDER_LABELS[paymentMethod]} to‘lov havolasini yaratish ({formattedAmount})
                           </>
                        ) : (
                           <>
                              <ShieldCheck className="h-4 w-4" />
                              {PROVIDER_LABELS[paymentMethod]} (Demo) orqali to‘lash ({formattedAmount})
                           </>
                        )}
                     </Button>
                  </>
               ) : step === 'DEMO_CHECKOUT' ? (
                  <div className="space-y-4 py-1 animate-in fade-in">
                     {errorMessage && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                           <span>{errorMessage}</span>
                        </div>
                     )}

                     <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                           <span className="font-bold flex items-center gap-1.5">
                              <ShieldCheck className="h-4 w-4" />
                              [DEMO TO‘LOV] {PROVIDER_LABELS[paymentMethod]}
                           </span>
                           <Badge
                              variant="outline"
                              className="text-[10px] border-amber-500/50 text-amber-800 dark:text-amber-200 font-bold"
                           >
                              DEMO REJIM
                           </Badge>
                        </div>
                        <p className="text-[11px] opacity-90">
                           Jonli merchant kalitlari kiritilmagani uchun bu buyurtmani sinov rejimida bir bosishda tasdiqlashingiz mumkin. Real karta yoki OTP kiritish talab etilmaydi.
                        </p>
                     </div>

                     <div className="space-y-2.5">
                        {demoRentals.map(({ rental, amountUzs, transactionId }) => (
                           <div
                              key={rental.id}
                              className="rounded-xl border p-3.5 space-y-1.5 bg-muted/20"
                           >
                              <div className="flex items-start justify-between gap-2 text-xs">
                                 <div className="min-w-0">
                                    <p className="font-bold truncate">{rental.productTitle}</p>
                                    <p className="font-mono text-[11px] text-muted-foreground">
                                       #{rental.id} • {amountUzs.toLocaleString('uz-UZ')} so‘m
                                    </p>
                                    {transactionId && (
                                       <p className="font-mono text-[10px] text-muted-foreground">
                                          Tranzaksiya: {transactionId}
                                       </p>
                                    )}
                                 </div>
                                 <Badge variant="outline" className="text-[10px] shrink-0">
                                    {PAYMENT_STATUS_LABELS[rental.paymentStatus] || rental.paymentStatus}
                                 </Badge>
                              </div>
                           </div>
                        ))}
                     </div>

                     <Button
                        type="button"
                        onClick={handleConfirmDemoPayment}
                        disabled={loading}
                        className="w-full h-11 text-xs font-bold gap-2 cursor-pointer"
                     >
                        {loading ? (
                           <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Demo to‘lov tasdiqlanmoqda...
                           </>
                        ) : (
                           <>
                              <CheckCircle2 className="h-4 w-4" />
                              Demo to‘lovni tasdiqlash ({formattedAmount})
                           </>
                        )}
                     </Button>

                     <Link href="/my-rentals" onClick={onClose} className="block">
                        <Button
                           variant="outline"
                           className="w-full text-xs font-semibold h-10 gap-1.5 cursor-pointer"
                        >
                           Keyinroq to‘lash • Mening arendalarim
                           <ArrowRight className="h-4 w-4" />
                        </Button>
                     </Link>
                  </div>
               ) : step === 'CASH_RESERVED' ? (
                  <div className="space-y-4 py-2 text-center animate-in zoom-in-95">
                     <div className="h-14 w-14 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400 mx-auto flex items-center justify-center">
                        <Clock className="h-7 w-7" />
                     </div>
                     <div className="space-y-1">
                        <h4 className="text-lg font-bold text-foreground">
                           Buyurtma naqd to‘lov uchun band qilindi
                        </h4>
                        <p className="text-xs text-muted-foreground">
                           Holat: <strong>Naqd to‘lov kutilmoqda</strong>. Buyumni topshirish paytida administrator to‘lovni qabul qiladi va tasdiqlaydi.
                        </p>
                     </div>

                     <div className="rounded-xl border bg-muted/30 p-3.5 text-left text-xs space-y-2">
                        {createdRentals.map((r) => (
                           <div key={r.id} className="flex items-center justify-between gap-2 border-b last:border-b-0 pb-2 last:pb-0">
                              <div className="min-w-0">
                                 <p className="font-semibold truncate">{r.productTitle}</p>
                                 <p className="text-[11px] font-mono text-muted-foreground">
                                    Kod: #{r.id} • {r.startDate} → {r.endDate}
                                 </p>
                              </div>
                              <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-700 dark:text-amber-300 shrink-0">
                                 {PAYMENT_STATUS_LABELS[r.paymentStatus]}
                              </Badge>
                           </div>
                        ))}
                     </div>

                     <Link href="/my-rentals" onClick={onClose} className="block">
                        <Button className="w-full text-xs font-bold h-10 gap-1.5 cursor-pointer">
                           Mening arendalarim sahifasiga o‘tish
                           <ArrowRight className="h-4 w-4" />
                        </Button>
                     </Link>
                  </div>
               ) : step === 'EXTERNAL_CHECKOUT' ? (
                  <div className="space-y-4 py-1 animate-in fade-in">
                     <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 space-y-1">
                        <p className="font-bold flex items-center gap-1.5">
                           <Clock className="h-4 w-4" />
                           To‘lovni {PROVIDER_LABELS[paymentMethod]} orqali yakunlang (15 daqiqalik band)
                        </p>
                        <p className="text-[11px] opacity-90">
                           Quyidagi tugma orqali rasmiy to‘lov sahifasiga o‘ting. To‘lov tasdiqlangach, holat avtomatik ravishda «To‘langan»ga o‘zgaradi.
                        </p>
                     </div>

                     <div className="space-y-3">
                        {checkoutLinks.map(({ rental, checkoutUrl, amountUzs }) => (
                           <div key={rental.id} className="rounded-xl border p-3.5 space-y-2.5 bg-muted/20">
                              <div className="flex items-start justify-between gap-2 text-xs">
                                 <div className="min-w-0">
                                    <p className="font-bold truncate">{rental.productTitle}</p>
                                    <p className="font-mono text-[11px] text-muted-foreground">
                                       #{rental.id} • {amountUzs.toLocaleString('uz-UZ')} so‘m
                                    </p>
                                 </div>
                                 <Badge variant="outline" className="text-[10px] shrink-0">
                                    {PAYMENT_STATUS_LABELS[rental.paymentStatus] || rental.paymentStatus}
                                 </Badge>
                              </div>

                              <div className="flex items-center gap-2">
                                 <a
                                    href={checkoutUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 h-9 px-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                                 >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {PROVIDER_LABELS[paymentMethod]} sahifasida to‘lash
                                 </a>
                                 <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleCopyUrl(rental.id, checkoutUrl)}
                                    className="h-9 px-2.5 text-xs gap-1 cursor-pointer"
                                 >
                                    {copiedId === rental.id ? (
                                       <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                       <Copy className="h-3.5 w-3.5" />
                                    )}
                                    Nusxa
                                 </Button>
                              </div>

                              <Button
                                 type="button"
                                 variant="secondary"
                                 size="sm"
                                 disabled={checkingStatusId === rental.id}
                                 onClick={() => handleCheckRentalPaymentStatus(rental.id)}
                                 className="w-full h-8 text-xs gap-1.5 cursor-pointer"
                              >
                                 {checkingStatusId === rental.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                 ) : (
                                    <RefreshCw className="h-3.5 w-3.5" />
                                 )}
                                 To‘lov holatini tekshirish
                              </Button>
                           </div>
                        ))}
                     </div>

                     <Link href="/my-rentals" onClick={onClose} className="block pt-1">
                        <Button variant="outline" className="w-full text-xs font-semibold h-10 gap-1.5 cursor-pointer">
                           Mening arendalarim sahifasiga o‘tish
                           <ArrowRight className="h-4 w-4" />
                        </Button>
                     </Link>
                  </div>
               ) : (
                  <div className="space-y-4 py-2 text-center animate-in zoom-in-95">
                     <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 mx-auto flex items-center justify-center border-4 border-emerald-500/20 shadow-md">
                        <CheckCircle2 className="h-8 w-8" />
                     </div>
                     <div>
                        <h4 className="text-xl font-bold text-foreground">
                           {isDemoMode
                              ? 'Demo to‘lov muvaffaqiyatli tasdiqlandi!'
                              : 'To‘lov muvaffaqiyatli tasdiqlandi!'}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1">
                           {isDemoMode
                              ? `${PROVIDER_LABELS[paymentMethod]} demo rejimida to‘lov tasdiqlandi va buyurtma faol holatga o‘tkazildi.`
                              : `${PROVIDER_LABELS[paymentMethod]} webhook tasdig‘i qabul qilindi va buyurtma faol holatga o‘tkazildi.`}
                        </p>
                     </div>
                     <Link href="/my-rentals" onClick={onClose} className="block pt-2">
                        <Button className="w-full text-xs font-bold h-10 gap-1.5 cursor-pointer">
                           Mening arendalarim sahifasiga o‘tish
                           <ArrowRight className="h-4 w-4" />
                        </Button>
                     </Link>
                  </div>
               )}
            </div>
         </div>
      </div>
   )
}
