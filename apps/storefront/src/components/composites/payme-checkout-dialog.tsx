'use client'

import React, { useState } from 'react'
import {
   CreditCard,
   CheckCircle2,
   AlertCircle,
   Loader2,
   ShieldCheck,
   ArrowRight,
   X,
   Copy,
   Check,
   Smartphone,
   Receipt as ReceiptIcon,
   Sparkles,
   Lock,
   ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { toast } from 'react-hot-toast'
import Link from 'next/link'

interface PaymeCheckoutDialogProps {
   isOpen: boolean
   onClose: () => void
   amountUsd: number
   items: any[]
   customerName: string
   customerPhone: string
   customerEmail?: string
   initialMethod?: string
   onPaymentSuccess: (paymentData: any) => void
}

const UZS_RATE = 12850

export function PaymeCheckoutDialog({
   isOpen,
   onClose,
   amountUsd,
   items,
   customerName,
   customerPhone,
   customerEmail,
   initialMethod,
   onPaymentSuccess,
}: PaymeCheckoutDialogProps) {
   const [paymentMethod, setPaymentMethod] = useState<'payme_card' | 'payme_app' | 'click' | 'uzum'>('payme_card')
   const [step, setStep] = useState<'CARD_INPUT' | 'OTP_INPUT' | 'RECEIPT'>('CARD_INPUT')

   React.useEffect(() => {
      if (initialMethod === 'click') {
         setPaymentMethod('click')
      } else if (initialMethod === 'uzum') {
         setPaymentMethod('uzum')
      } else {
         setPaymentMethod('payme_card')
      }
      setStep('CARD_INPUT')
      setErrorMessage(null)
      setOtpCode('')
      setPaymeCheckoutUrl(null)
      setCopied(false)
   }, [isOpen, initialMethod])

   // Card details
   const [cardNumber, setCardNumber] = useState('')
   const [cardExpiry, setCardExpiry] = useState('')
   const [otpCode, setOtpCode] = useState('')
   const [demoOtp, setDemoOtp] = useState('7777')

   // Loading and errors
   const [loading, setLoading] = useState(false)
   const [errorMessage, setErrorMessage] = useState<string | null>(null)
   const [receiptData, setReceiptData] = useState<any | null>(null)
   const [paymeCheckoutUrl, setPaymeCheckoutUrl] = useState<string | null>(null)
   const [copied, setCopied] = useState(false)

   if (!isOpen) return null

   const amountUzs = amountUsd >= 1000 ? Math.round(amountUsd) : Math.round(amountUsd * UZS_RATE)
   const formattedUzs = amountUzs.toLocaleString('uz-UZ')

   // Format card number with spaces (0000 0000 0000 0000)
   const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/\D/g, '').slice(0, 16)
      const formatted = raw.replace(/(\d{4})/g, '$1 ').trim()
      setCardNumber(formatted)
   }

   // Format card expiry (MM/YY)
   const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/\D/g, '').slice(0, 4)
      if (raw.length >= 2) {
         setCardExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`)
      } else {
         setCardExpiry(raw)
      }
   }

   // Detect card brand
   const cleanNum = cardNumber.replace(/\D/g, '')
   const isUzcard = cleanNum.startsWith('8600')
   const isHumo = cleanNum.startsWith('9860')
   const cardBrand = isUzcard ? 'Uzcard' : isHumo ? 'Humo' : 'Bank kartasi'

   // 1. Submit card and request SMS OTP
   const handleSendOtp = async (e: React.FormEvent) => {
      e.preventDefault()
      if (cleanNum.length < 16) {
         setErrorMessage('Karta raqami 16 ta raqamdan iborat bo‘lishi kerak.')
         return
      }
      if (cardExpiry.length < 5) {
         setErrorMessage('Karta amal qilish muddatini kiriting (OO/YY).')
         return
      }

      try {
         setLoading(true)
         setErrorMessage(null)

         const res = await fetch('/api/payments/payme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               action: 'card_send_otp',
               cardNumber: cleanNum,
               cardExpiry,
               amountUsd,
               customerPhone,
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.error || 'SMS kod yuborishda xatolik')
         }

         setDemoOtp(data.testOtp || '7777')
         setStep('OTP_INPUT')
      } catch (err: any) {
         setErrorMessage(err.message || 'Xatolik yuz berdi')
      } finally {
         setLoading(false)
      }
   }

   // 2. Verify OTP & Finalize Payme payment
   const handleVerifyOtp = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!otpCode.trim()) {
         setErrorMessage('SMS orqali yuborilgan kodni kiriting.')
         return
      }

      try {
         setLoading(true)
         setErrorMessage(null)

         const res = await fetch('/api/payments/payme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               action: 'card_verify_otp',
               otp: otpCode.trim(),
               cardNumber: cleanNum,
               amountUsd,
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.error || 'Kodni tasdiqlashda xatolik')
         }

         setReceiptData(data.receipt)
         setStep('RECEIPT')
         toast.success('To‘lov Payme orqali muvaffaqiyatli amalga oshirildi!')

         // Notify parent component to complete order creation with payment status
         onPaymentSuccess({
            paymentMethod: 'payme',
            paymentStatus: 'PAID',
            transactionId: data.receipt?.transactionId,
            paidAmountUzs: data.receipt?.amountUzs,
            receiptNumber: data.receipt?.receiptNumber,
         })
      } catch (err: any) {
         setErrorMessage(err.message || 'To‘lovni amalga oshirib bo‘lmadi')
      } finally {
         setLoading(false)
      }
   }

   // Generate Payme App / Checkout Link safely without window.open
   const handleGeneratePaymeLink = async () => {
      try {
         setLoading(true)
         setErrorMessage(null)
         const res = await fetch('/api/payments/payme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               action: 'create_checkout_link',
               amountUsd,
            }),
         })
         const data = await res.json()
         if (!res.ok || !data.checkoutUrl) {
            throw new Error(data.error || 'Payme havolasini yaratishda xatolik')
         }
         setPaymeCheckoutUrl(data.checkoutUrl)
      } catch (err: any) {
         setErrorMessage(err?.message || 'Payme havolasini yaratib bo‘lmadi')
      } finally {
         setLoading(false)
      }
   }

   const handleCopyPaymeLink = async () => {
      if (!paymeCheckoutUrl) return
      try {
         await navigator.clipboard.writeText(paymeCheckoutUrl)
         setCopied(true)
         toast.success('To‘lov havolasi nusxalandi')
         setTimeout(() => setCopied(false), 2000)
      } catch {
         toast.error('Havolani nusxalab bo‘lmadi')
      }
   }

   const handleConfirmExternalPayment = (provider: 'payme' | 'click' | 'uzum') => {
      const txId = `${provider.toUpperCase()}_LINK_${Date.now()}`
      setReceiptData({
         receiptNumber: `CHK-${Math.floor(100000 + Math.random() * 900000)}`,
         transactionId: txId,
         amountUzs,
         paymentStatus: 'PENDING',
      })
      onPaymentSuccess({
         paymentMethod: provider,
         paymentStatus: 'PENDING',
         transactionId: txId,
         paidAmountUzs: amountUzs,
      })
      setStep('RECEIPT')
      toast.success('Buyurtma rasmiylashtirildi. To‘lov tasdiqlanishi kutilmoqda.')
   }

   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 font-sans">
         <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 shadow-2xl border overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header with Payme Branding */}
            <div className="bg-[#14B8A6]/10 dark:bg-[#14B8A6]/20 border-b border-[#14B8A6]/30 px-6 py-4 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  {/* Payme Logo Icon */}
                  <div className="h-9 w-9 rounded-xl bg-[#00CCCC] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                     <span className="tracking-tighter font-extrabold text-sm">payme</span>
                  </div>
                  <div>
                     <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                        Xavfsiz Onlayn To‘lov
                     </h3>
                     <p className="text-[11px] text-muted-foreground">
                        Payme to‘lov shlyuzi orqali 0% komissiya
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

            {/* Total Price Ribbon */}
            <div className="bg-muted/50 px-6 py-3 border-b flex items-center justify-between text-xs">
               <span className="text-muted-foreground font-medium">To‘lanadigan summa:</span>
               <div className="text-right">
                  <span className="font-mono font-bold text-base text-foreground">
                     {formattedUzs} so‘m
                  </span>
               </div>
            </div>

            <div className="p-6">
               {/* STEP 1: CARD INPUT */}
               {step === 'CARD_INPUT' && (
                  <div className="space-y-4">
                     {/* Payment provider selector */}
                     <div className="grid grid-cols-4 gap-1.5 pb-2">
                        <button
                           type="button"
                           onClick={() => setPaymentMethod('payme_card')}
                           className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              paymentMethod === 'payme_card'
                                 ? 'border-[#00CCCC] bg-[#00CCCC]/10 ring-1 ring-[#00CCCC]'
                                 : 'hover:border-primary/40'
                           }`}
                        >
                           <div className="h-4 flex items-center font-bold text-[#00CCCC] text-xs">
                              payme
                           </div>
                           <span className="text-[9px] font-medium text-foreground">Karta</span>
                        </button>

                        <button
                           type="button"
                           onClick={() => setPaymentMethod('payme_app')}
                           className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              paymentMethod === 'payme_app'
                                 ? 'border-[#00CCCC] bg-[#00CCCC]/10 ring-1 ring-[#00CCCC]'
                                 : 'hover:border-primary/40'
                           }`}
                        >
                           <div className="h-4 flex items-center font-bold text-[#00CCCC] text-xs">
                              Payme App
                           </div>
                           <span className="text-[9px] font-medium text-foreground">Ilova</span>
                        </button>

                        <button
                           type="button"
                           onClick={() => setPaymentMethod('click')}
                           className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              paymentMethod === 'click'
                                 ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-1 ring-blue-500'
                                 : 'hover:border-primary/40'
                           }`}
                        >
                           <div className="h-4 flex items-center font-bold text-blue-600 text-xs">
                              CLICK
                           </div>
                           <span className="text-[9px] font-medium text-foreground">Click Up</span>
                        </button>

                        <button
                           type="button"
                           onClick={() => setPaymentMethod('uzum')}
                           className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              paymentMethod === 'uzum'
                                 ? 'border-[#7000FF] bg-[#7000FF]/10 ring-1 ring-[#7000FF]'
                                 : 'hover:border-primary/40'
                           }`}
                        >
                           <div className="h-4 flex items-center font-bold text-[#7000FF] text-xs">
                              Uzum
                           </div>
                           <span className="text-[9px] font-medium text-foreground">Bank</span>
                        </button>
                     </div>

                     {errorMessage && (
                        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 text-xs">
                           <AlertCircle className="h-4 w-4 shrink-0" />
                           <span>{errorMessage}</span>
                        </div>
                      )}
                     {paymentMethod === 'payme_card' ? (
                        <form onSubmit={handleSendOtp} className="space-y-4">
                           {/* Virtual Plastic Card Visual */}
                           <div className="rounded-xl p-4 bg-gradient-to-tr from-[#1A1A18] to-[#2D3748] text-white shadow-md space-y-3 relative overflow-hidden">
                              <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-1.5">
                                    <div className="h-6 w-9 rounded bg-amber-400/80" />
                                    <span className="text-[10px] tracking-wider text-white/60">CHIP</span>
                                 </div>
                                 <Badge className="bg-white/20 text-white font-mono text-[10px] hover:bg-white/20">
                                    {cardBrand}
                                 </Badge>
                              </div>

                              <div className="font-mono text-base tracking-[0.2em] pt-1">
                                 {cardNumber || '8600 •••• •••• ••••'}
                              </div>

                              <div className="flex justify-between items-end text-[11px] text-white/70 pt-1">
                                 <div>
                                    <span className="text-[9px] uppercase block opacity-60">Karta egasi</span>
                                    <span className="font-semibold text-white truncate max-w-[150px] block">
                                       {customerName || 'Foydalanuvchi'}
                                    </span>
                                 </div>
                                 <div className="text-right">
                                    <span className="text-[9px] uppercase block opacity-60">Muddati</span>
                                    <span className="font-mono text-white font-semibold">
                                       {cardExpiry || 'MM/YY'}
                                    </span>
                                 </div>
                              </div>
                           </div>

                           {/* Inputs */}
                           <div className="space-y-3">
                              <div>
                                 <Label className="text-xs font-semibold">
                                    Uzcard yoki Humo karta raqami *
                                 </Label>
                                 <div className="relative mt-1">
                                    <CreditCard className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                       type="text"
                                       placeholder="8600 0000 0000 0000"
                                       value={cardNumber}
                                       onChange={handleCardNumberChange}
                                       required
                                       className="pl-9 font-mono text-xs sm:text-sm h-10"
                                    />
                                 </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                 <div>
                                    <Label className="text-xs font-semibold">
                                       Amal qilish muddati *
                                    </Label>
                                    <Input
                                       type="text"
                                       placeholder="12/28"
                                       value={cardExpiry}
                                       onChange={handleExpiryChange}
                                       required
                                       className="font-mono text-xs sm:text-sm h-10 mt-1"
                                    />
                                 </div>

                                 <div>
                                    <Label className="text-xs font-semibold">
                                       Telefon raqam
                                    </Label>
                                    <Input
                                       type="text"
                                       value={customerPhone || '+998 90 123 45 67'}
                                       disabled
                                       className="font-mono text-xs sm:text-sm h-10 mt-1 bg-muted"
                                    />
                                 </div>
                              </div>
                           </div>

                           <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
                              <Lock className="h-3.5 w-3.5 text-emerald-600" />
                              <span>256-bit shifrlangan Payme xavfsiz to‘lov protokoli</span>
                           </div>

                           <Button
                              type="submit"
                              disabled={loading || cleanNum.length < 16}
                              className="w-full h-11 text-xs font-bold bg-[#00CCCC] hover:bg-[#00b3b3] text-white gap-2 shadow-xs cursor-pointer"
                           >
                              {loading ? (
                                 <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                 <>
                                    <span>{formattedUzs} so‘m to‘lash</span>
                                    <ArrowRight className="h-4 w-4" />
                                 </>
                              )}
                           </Button>
                        </form>
                     ) : paymentMethod === 'payme_app' ? (
                        <div className="space-y-4 py-3 text-center">
                           <div className="h-16 w-16 rounded-2xl bg-[#00CCCC]/20 text-[#00CCCC] mx-auto flex items-center justify-center">
                              <Smartphone className="h-8 w-8" />
                           </div>
                           <div>
                              <h4 className="font-bold text-sm">Payme ilovasida to‘lash</h4>
                              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                                 To‘lov havolasini yarating, Payme ilovasida to‘lovni yakunlang va so‘ng tasdiqlang.
                              </p>
                           </div>

                           {!paymeCheckoutUrl ? (
                              <Button
                                 type="button"
                                 onClick={handleGeneratePaymeLink}
                                 disabled={loading}
                                 className="w-full h-11 text-xs font-bold bg-[#00CCCC] hover:bg-[#00b3b3] text-white gap-2 cursor-pointer"
                              >
                                 {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                 ) : (
                                    <>
                                       <ExternalLink className="h-4 w-4" />
                                       Payme to‘lov havolasini yaratish ({formattedUzs} so‘m)
                                    </>
                                 )}
                              </Button>
                           ) : (
                              <div className="space-y-2.5 text-left">
                                 <div className="flex items-center gap-2">
                                    <a
                                       href={paymeCheckoutUrl}
                                       target="_blank"
                                       rel="noopener noreferrer"
                                       className="flex-1 h-10 px-4 rounded-lg bg-[#00CCCC] hover:bg-[#00b3b3] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                                    >
                                       <ExternalLink className="h-4 w-4" />
                                       Payme ilovasida ochish
                                    </a>
                                    <Button
                                       type="button"
                                       variant="outline"
                                       onClick={handleCopyPaymeLink}
                                       className="h-10 px-3 text-xs gap-1.5 cursor-pointer"
                                    >
                                       {copied ? (
                                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                                       ) : (
                                          <Copy className="h-3.5 w-3.5" />
                                       )}
                                       {copied ? 'Nusxalandi' : 'Nusxa'}
                                    </Button>
                                 </div>
                                 <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => handleConfirmExternalPayment('payme')}
                                    className="w-full h-10 text-xs font-semibold cursor-pointer"
                                 >
                                    To‘lovni amalga oshirdim (Tasdiqlashga yuborish)
                                 </Button>
                              </div>
                           )}
                        </div>
                     ) : (
                        <div className="space-y-4 py-3 text-center">
                           <div className="h-16 w-16 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600 mx-auto flex items-center justify-center">
                              <Sparkles className="h-8 w-8" />
                           </div>
                           <div>
                              <h4 className="font-bold text-sm">
                                 {paymentMethod === 'uzum' ? 'Uzum Bank' : 'CLICK'} orqali to‘lov
                              </h4>
                              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                                 {paymentMethod === 'uzum' ? 'Uzum Bank' : 'CLICK Evolution'} ilovasida to‘lov qilish uchun buyurtma tasdiqlash holatida ro‘yxatga olinadi.
                              </p>
                           </div>

                           <Button
                              type="button"
                              onClick={() =>
                                 handleConfirmExternalPayment(
                                    paymentMethod === 'uzum' ? 'uzum' : 'click'
                                 )
                              }
                              className="w-full h-11 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white gap-2 cursor-pointer"
                           >
                              {paymentMethod === 'uzum' ? 'Uzum Bank' : 'CLICK'} orqali rasmiylashtirish ({formattedUzs} so‘m)
                           </Button>
                        </div>
                     )}
                  </div>
               )}

               {/* STEP 2: SMS OTP INPUT */}
               {step === 'OTP_INPUT' && (
                  <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in">
                     <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 text-xs text-teal-800 dark:text-teal-300 space-y-1">
                        <p className="font-bold flex items-center gap-1.5">
                           <Smartphone className="h-4 w-4" />
                           SMS tasdiqlash kodi yuborildi
                        </p>
                        <p className="text-[11px] opacity-90">
                           Karta ulangan telefoningizga 4 xonali tasdiqlash kodi yuborildi.
                           {demoOtp && (
                              <span className="block mt-1 font-mono font-bold text-foreground">
                                 (Test kodi: {demoOtp})
                              </span>
                           )}
                        </p>
                     </div>

                     {errorMessage && (
                        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 text-red-600 text-xs border border-red-200">
                           <AlertCircle className="h-4 w-4 shrink-0" />
                           <span>{errorMessage}</span>
                        </div>
                     )}

                     <div>
                        <Label className="text-xs font-semibold">SMS kodni kiriting *</Label>
                        <Input
                           type="text"
                           placeholder="7777"
                           maxLength={6}
                           value={otpCode}
                           onChange={(e) => setOtpCode(e.target.value)}
                           autoFocus
                           required
                           className="font-mono text-center tracking-[0.3em] text-lg font-bold h-12 mt-1"
                        />
                     </div>

                     <div className="flex gap-2">
                        <Button
                           type="button"
                           variant="outline"
                           onClick={() => setStep('CARD_INPUT')}
                           className="flex-1 text-xs h-10"
                        >
                           Ortga
                        </Button>
                        <Button
                           type="submit"
                           disabled={loading || !otpCode.trim()}
                           className="flex-2 text-xs font-bold bg-[#00CCCC] hover:bg-[#00b3b3] text-white h-10 gap-2 cursor-pointer"
                        >
                           {loading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                           ) : (
                              <>
                                 <Check className="h-4 w-4" />
                                 To‘lovni tasdiqlash
                              </>
                           )}
                        </Button>
                     </div>
                  </form>
               )}

               {/* STEP 3: ELECTRONIC PAYME RECEIPT */}
               {step === 'RECEIPT' && (
                  <div className="space-y-4 py-2 animate-in zoom-in-95 text-center">
                     <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 mx-auto flex items-center justify-center border-4 border-emerald-500/20 shadow-md">
                        <Check className="h-8 w-8 stroke-[3]" />
                     </div>

                     <div>
                        <h4 className="font-sans text-xl font-bold text-foreground">
                           To‘lov muvaffaqiyatli amalga oshirildi!
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                           Payme elektron cheki shakllantirildi va arenda ro‘yxatga olindi.
                        </p>
                     </div>

                     {/* Electronic Check */}
                     <div className="rounded-xl border bg-muted/30 p-4 text-left text-xs space-y-2 font-mono">
                        <div className="flex justify-between border-b pb-2">
                           <span className="text-muted-foreground">To‘lov tizimi:</span>
                           <span className="font-bold text-[#00CCCC]">Payme</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">Chek raqami:</span>
                           <span className="font-bold">{receiptData?.receiptNumber || 'CHK-948102'}</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">Tranzaksiya ID:</span>
                           <span className="truncate max-w-[180px]">{receiptData?.transactionId || `PAYME_${Date.now()}`}</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">To‘langan summa:</span>
                           <span className="font-bold text-emerald-600">{formattedUzs} so‘m</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-muted-foreground">Komissiya:</span>
                           <span>0 so‘m (0%)</span>
                        </div>
                        <div className="flex justify-between border-t pt-2">
                           <span className="text-muted-foreground">Holati:</span>
                           <span className="text-emerald-600 font-bold">Muvaffaqiyatli to‘landi</span>
                        </div>
                     </div>

                     <div className="pt-2">
                        <Link href="/my-rentals">
                           <Button className="w-full text-xs font-bold h-10 gap-1.5 cursor-pointer">
                              Mening arendalarim sahifasiga o‘tish
                              <ArrowRight className="h-4 w-4" />
                           </Button>
                        </Link>
                     </div>
                  </div>
               )}
            </div>
         </div>
      </div>
   )
}
