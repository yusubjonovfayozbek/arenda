'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Mail, Smartphone, ArrowLeft, CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface UserAuthFormProps extends React.HTMLAttributes<HTMLDivElement> {}

export function UserAuthForm({ className, ...props }: UserAuthFormProps) {
   const router = useRouter()
   const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')
   const [email, setEmail] = useState('')
   const [phone, setPhone] = useState('')
   const [otp, setOtp] = useState('')
   const [step, setStep] = useState<'input' | 'verify'>('input')
   const [isLoading, setIsLoading] = useState(false)
   const [errorMessage, setErrorMessage] = useState<string | null>(null)
   const [demoOtp, setDemoOtp] = useState<string | null>(null)

   const isEmailValid = email.includes('@') && email.includes('.')
   const isPhoneValid = phone.replace(/\D/g, '').length >= 7

   async function handleSendOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)

      if (authMethod === 'email' && !isEmailValid) {
         setErrorMessage('Iltimos, to‘g‘ri email kiriting (masalan: admin@example.com)')
         return
      }

      if (authMethod === 'phone' && !isPhoneValid) {
         setErrorMessage('Iltimos, to‘g‘ri telefon raqam kiriting')
         return
      }

      try {
         setIsLoading(true)
         const endpoint =
            authMethod === 'email'
               ? '/api/auth/otp/email/try'
               : '/api/auth/otp/phone/try'

         const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
               authMethod === 'email' ? { email } : { phone }
            ),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Xatolik yuz berdi')
         }

         setDemoOtp(data.OTP || '12345')
         setStep('verify')
      } catch (err: any) {
         console.error('Send OTP error:', err)
         setErrorMessage(err.message || 'Kod yuborilmadi')
      } finally {
         setIsLoading(false)
      }
   }

   async function handleVerifyOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)

      if (!otp.trim()) {
         setErrorMessage('Tasdiqlash kodini kiriting')
         return
      }

      try {
         setIsLoading(true)
         const endpoint =
            authMethod === 'email'
               ? '/api/auth/otp/email/verify'
               : '/api/auth/otp/phone/verify'

         const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               email: authMethod === 'email' ? email : undefined,
               phone: authMethod === 'phone' ? phone : undefined,
               OTP: otp.trim(),
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Tasdiqlash kodi noto‘g‘ri')
         }

         window.location.assign('/')
      } catch (err: any) {
         console.error('Verify OTP error:', err)
         setErrorMessage(err.message || 'Xatolik yuz berdi')
      } finally {
         setIsLoading(false)
      }
   }

   return (
      <div className={cn('grid gap-5', className)} {...props}>
         {step === 'input' ? (
            <div className="space-y-4">
               <div className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-lg">
                  <button
                     type="button"
                     onClick={() => {
                        setAuthMethod('email')
                        setErrorMessage(null)
                     }}
                     className={cn(
                        'flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-all',
                        authMethod === 'email'
                           ? 'bg-background text-foreground shadow-xs'
                           : 'text-muted-foreground hover:text-foreground'
                     )}
                  >
                     <Mail className="h-3.5 w-3.5" />
                     Gmail / Email
                  </button>
                  <button
                     type="button"
                     onClick={() => {
                        setAuthMethod('phone')
                        setErrorMessage(null)
                     }}
                     className={cn(
                        'flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-all',
                        authMethod === 'phone'
                           ? 'bg-background text-foreground shadow-xs'
                           : 'text-muted-foreground hover:text-foreground'
                     )}
                  >
                     <Smartphone className="h-3.5 w-3.5" />
                     Telefon raqami
                  </button>
               </div>

               {errorMessage && (
                  <p className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-md border border-destructive/30">
                     {errorMessage}
                  </p>
               )}

               <form onSubmit={handleSendOTP} className="space-y-3">
                  {authMethod === 'email' ? (
                     <div className="space-y-1.5">
                        <Label htmlFor="admin-email" className="text-xs">
                           Admin Email manzili
                        </Label>
                        <Input
                           id="admin-email"
                           placeholder="admin@example.com"
                           type="email"
                           value={email}
                           onChange={(e) => setEmail(e.target.value)}
                           disabled={isLoading}
                           required
                           className="h-10 text-xs"
                        />
                     </div>
                  ) : (
                     <div className="space-y-1.5">
                        <Label htmlFor="admin-phone" className="text-xs">
                           Admin Telefon raqami
                        </Label>
                        <Input
                           id="admin-phone"
                           placeholder="+998 90 123 45 67"
                           type="tel"
                           value={phone}
                           onChange={(e) => setPhone(e.target.value)}
                           disabled={isLoading}
                           required
                           className="h-10 text-xs"
                        />
                     </div>
                  )}

                  <Button
                     type="submit"
                     disabled={isLoading || (authMethod === 'email' ? !isEmailValid : !isPhoneValid)}
                     className="w-full h-10 text-xs font-semibold"
                  >
                     {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                     {authMethod === 'email' ? 'Email orqali kirish' : 'Telefon orqali kirish'}
                  </Button>
               </form>
            </div>
         ) : (
            <div className="space-y-4">
               <div className="flex items-center justify-between">
                  <button
                     type="button"
                     onClick={() => setStep('input')}
                     className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                     <ArrowLeft className="h-3.5 w-3.5" />
                     Ortga qaytish
                  </button>
                  <span className="text-xs font-medium text-muted-foreground">
                     {authMethod === 'email' ? email : phone}
                  </span>
               </div>

               <div className="rounded-lg bg-primary/5 p-3 text-xs text-muted-foreground border border-primary/20 space-y-1">
                  <p className="font-semibold text-foreground flex items-center gap-1.5">
                     <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                     Tasdiqlash kodi yuborildi
                  </p>
                  <p>
                     Tasdiqlash kodini kiriting.
                     {demoOtp && (
                        <span className="block mt-1 font-mono font-bold text-primary">
                           (Test kodi: {demoOtp})
                        </span>
                     )}
                  </p>
               </div>

               {errorMessage && (
                  <p className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-md border border-destructive/30">
                     {errorMessage}
                  </p>
               )}

               <form onSubmit={handleVerifyOTP} className="space-y-3">
                  <div className="space-y-1.5">
                     <Label htmlFor="admin-otp" className="text-xs">
                        Bir martalik tasdiqlash kodi (OTP)
                     </Label>
                     <Input
                        id="admin-otp"
                        placeholder="12345"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        disabled={isLoading}
                        autoFocus
                        required
                        className="h-10 text-xs text-center font-mono tracking-widest text-base"
                     />
                  </div>

                  <Button
                     type="submit"
                     disabled={isLoading || !otp.trim()}
                     className="w-full h-10 text-xs font-semibold"
                  >
                     {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                     Kodni tasdiqlash
                  </Button>
               </form>
            </div>
         )}
      </div>
   )
}
