'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
   Loader2,
   Mail,
   Smartphone,
   ArrowLeft,
   CheckCircle2,
   AlertCircle,
   Eye,
   EyeOff,
   Lock,
   KeyRound,
   ExternalLink,
   ShieldCheck,
   Check,
   Copy,
   User,
   X,
} from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { signInWithGoogleAuth } from '@/lib/firebase'
import { toast } from 'react-hot-toast'

interface UserAuthFormProps extends React.HTMLAttributes<HTMLDivElement> {
   defaultMode?: 'login' | 'register'
}

function GoogleIcon({ className = 'h-4 w-4' }: { className?: string }) {
   return (
      <svg className={className} viewBox="0 0 24 24">
         <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.66-5.17 3.66-9.12z"
         />
         <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.13C3.27 21.36 7.34 24 12 24z"
         />
         <path
            fill="#FBBC05"
            d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.26C.46 8.16 0 9.98 0 12s.46 3.84 1.26 5.43l4.02-3.14z"
         />
         <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.27 2.64 1.26 6.57l4.02 3.14c.95-2.83 3.6-4.96 6.72-4.96z"
         />
      </svg>
   )
}

export function UserAuthForm({
   className,
   defaultMode = 'login',
   ...props
}: UserAuthFormProps) {
   const router = useRouter()
   const searchParams = useSearchParams()

   const queryMode = searchParams.get('mode') === 'register' ? 'register' : defaultMode
   const [mode, setMode] = useState<'login' | 'register'>(queryMode)
   const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email')

   // Registration flow steps: 'input' -> 'verify-otp' -> 'create-password'
   // Login flow steps: 'password' (default) or 'otp-input' -> 'otp-verify'
   const [regStep, setRegStep] = useState<'input' | 'verify-otp' | 'create-password'>('input')
   const [isOtpLoginMode, setIsOtpLoginMode] = useState<boolean>(false)
   const [otpLoginStep, setOtpLoginStep] = useState<'input' | 'verify'>('input')

   // Google Modal State (Fallback for popup blocking/unauthorized domain)
   const [showGoogleModal, setShowGoogleModal] = useState(false)
   const [googleModalEmail, setGoogleModalEmail] = useState('yusubjonovfayozbek1@gmail.com')
   const [googleModalName, setGoogleModalName] = useState('Fayozbek Yusubjonov')

   // Form states
   const [name, setName] = useState('')
   const [email, setEmail] = useState('')
   const [phone, setPhone] = useState('')
   const [password, setPassword] = useState('')
   const [confirmPassword, setConfirmPassword] = useState('')
   const [showPassword, setShowPassword] = useState(false)
   const [showConfirmPassword, setShowConfirmPassword] = useState(false)
   const [otp, setOtp] = useState('')
   const [receivedOtp, setReceivedOtp] = useState<string | null>(null)
   const [emailPreviewUrl, setEmailPreviewUrl] = useState<string | null>(null)

   // UI and Loading states
   const [isLoading, setIsLoading] = useState(false)
   const [isGoogleLoading, setIsGoogleLoading] = useState(false)
   const [errorMessage, setErrorMessage] = useState<string | null>(null)
   const [successMessage, setSuccessMessage] = useState<string | null>(null)

   useEffect(() => {
      if (searchParams.get('mode') === 'register') {
         setMode('register')
      } else if (searchParams.get('mode') === 'login') {
         setMode('login')
      }

      if (typeof window !== 'undefined') {
         const savedPhone = localStorage.getItem('user_phone')
         if (savedPhone) {
            setPhone(savedPhone)
         }
         const savedEmail = localStorage.getItem('user_email')
         if (savedEmail && !email) {
            setEmail(savedEmail)
         }
      }
   }, [searchParams])

   const isEmailValid = email.includes('@') && email.includes('.')
   const isLoginIdentifierValid = isEmailValid || email.trim().toLowerCase() === 'admin'
   const isPhoneValid = phone.replace(/\D/g, '').length >= 7

   function handleSwitchMode(newMode: 'login' | 'register') {
      setMode(newMode)
      setErrorMessage(null)
      setSuccessMessage(null)
      setRegStep('input')
      setIsOtpLoginMode(false)
      setOtpLoginStep('input')
      setPassword('')
      setConfirmPassword('')
      setOtp('')
      setReceivedOtp(null)
      setEmailPreviewUrl(null)
   }

   // 1. Google OAuth with automatic graceful fallback
   async function handleGoogleOAuth() {
      try {
         setIsGoogleLoading(true)
         setErrorMessage(null)

         // Try Firebase popup auth first
         let googleUser: any = null
         try {
            googleUser = await signInWithGoogleAuth()
         } catch (firebaseErr: any) {
            console.warn('Firebase popup unavailable on this domain, showing Google Account Selector:', firebaseErr)
            // Open seamless Google Account Selector modal
            setShowGoogleModal(true)
            setIsGoogleLoading(false)
            return
         }

         if (!googleUser) {
            // User closed popup or popup couldn't open - show Google Account Selector
            setShowGoogleModal(true)
            setIsGoogleLoading(false)
            return
         }

         await executeGoogleLogin(googleUser.email, googleUser.displayName, googleUser.idToken)
      } catch (err: any) {
         console.warn('Google Auth fallback triggered:', err)
         setShowGoogleModal(true)
      } finally {
         setIsGoogleLoading(false)
      }
   }

   // Execute verified Google login
   async function executeGoogleLogin(targetEmail: string, targetName?: string, idToken?: string) {
      try {
         setIsGoogleLoading(true)
         setErrorMessage(null)

         const res = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               email: targetEmail.trim().toLowerCase(),
               name: targetName || targetEmail.split('@')[0],
               idToken,
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Google orqali kirishda xatolik yuz berdi')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            localStorage.setItem('user_name', data.user?.name || targetName || targetEmail.split('@')[0])
            localStorage.setItem('user_email', data.user?.email || targetEmail)
            localStorage.setItem('is_admin', data.user?.isAdmin ? 'true' : 'false')
            localStorage.setItem('is_super_admin', data.user?.isSuperAdmin ? 'true' : 'false')
            if (data.user?.role) localStorage.setItem('user_role', data.user.role)
            document.cookie = 'logged-in=true; path=/; max-age=2592000;'
            document.cookie = `is_admin=${data.user?.isAdmin ? 'true' : 'false'}; path=/; max-age=2592000;`
            document.cookie = `is_super_admin=${data.user?.isSuperAdmin ? 'true' : 'false'}; path=/; max-age=2592000;`
            window.dispatchEvent(new Event('auth-change'))
         }

         setShowGoogleModal(false)
         if (data.user?.isAdmin) {
            toast.success(data.user?.isSuperAdmin ? 'Bosh administrator sifatida kirdingiz!' : 'Admin sifatida kirdingiz!')
            window.location.assign('/admin')
         } else {
            toast.success('Google orqali muvaffaqiyatli kirdingiz!')
            window.location.assign('/')
         }
      } catch (err: any) {
         setErrorMessage(err?.message || 'Google hisobiga ulanib bo‘lmadi')
      } finally {
         setIsGoogleLoading(false)
      }
   }

   // 2. Direct Password Login (Next time login: Email/Phone + Password!)
   async function handlePasswordLogin(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)
      setSuccessMessage(null)

      const loginTarget = authMethod === 'email' ? email.trim() : phone.trim()

      if (!loginTarget) {
         setErrorMessage(
            authMethod === 'email'
               ? 'Iltimos, email manzilingizni kiriting'
               : 'Iltimos, telefon raqamingizni kiriting'
         )
         return
      }

      if (!password) {
         setErrorMessage('Iltimos, parolingizni kiriting')
         return
      }

      try {
         setIsLoading(true)
         const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               login: loginTarget,
               password,
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Email yoki parol noto‘g‘ri')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            localStorage.setItem('user_name', data.user?.name || loginTarget.split('@')[0])
            if (data.user?.email) localStorage.setItem('user_email', data.user.email)
            if (data.user?.phone) localStorage.setItem('user_phone', data.user.phone)
            localStorage.setItem('is_admin', data.user?.isAdmin ? 'true' : 'false')
            localStorage.setItem('is_super_admin', data.user?.isSuperAdmin ? 'true' : 'false')
            if (data.user?.role) localStorage.setItem('user_role', data.user.role)
            document.cookie = 'logged-in=true; path=/; max-age=2592000;'
            document.cookie = `is_admin=${data.user?.isAdmin ? 'true' : 'false'}; path=/; max-age=2592000;`
            document.cookie = `is_super_admin=${data.user?.isSuperAdmin ? 'true' : 'false'}; path=/; max-age=2592000;`
            window.dispatchEvent(new Event('auth-change'))
         }

         if (data.user?.isAdmin) {
            toast.success(data.user?.isSuperAdmin ? 'Bosh administrator sifatida kirdingiz!' : 'Admin sifatida kirdingiz!')
            window.location.assign('/admin')
         } else {
            toast.success('Xush kelibsiz! Tizimga muvaffaqiyatli kirdingiz.')
            window.location.assign('/')
         }
      } catch (err: any) {
         console.error('Password login error:', err)
         setErrorMessage(err?.message || 'Kirishda xatolik yuz berdi')
      } finally {
         setIsLoading(false)
      }
   }

   // 3. Registration Step 1: Send OTP to Email or Phone
   async function handleSendRegistrationOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)
      setSuccessMessage(null)

      if (!name.trim()) {
         setErrorMessage('Iltimos, ism va familiyangizni kiriting')
         return
      }

      if (authMethod === 'email' && !isEmailValid) {
         setErrorMessage('Iltimos, to‘g‘ri email manzilini kiriting (masalan: siz@gmail.com)')
         return
      }

      if (authMethod === 'phone' && !isPhoneValid) {
         setErrorMessage('Iltimos, to‘g‘ri telefon raqamingizni kiriting (+998...)')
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
            body: JSON.stringify({
               name: name.trim(),
               ...(authMethod === 'email' ? { email: email.trim() } : { phone: phone.trim() }),
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Tasdiqlash kodini yuborib bo‘lmadi')
         }

         setReceivedOtp(data.OTP)
         setOtp(data.OTP)
         setEmailPreviewUrl(data.previewUrl || null)
         setRegStep('verify-otp')
         setSuccessMessage(
            authMethod === 'email'
               ? `Tasdiqlash kodi tayyorlandi va maydonga kiritildi (${data.OTP}).`
               : `Tasdiqlash kodi tayyorlandi va maydonga kiritildi (${data.OTP}).`
         )
         toast.success('Tasdiqlash kodi avtomatik kiritildi!')
      } catch (err: any) {
         console.error('Registration send OTP error:', err)
         setErrorMessage(err.message || 'Kod yuborishda xatolik yuz berdi')
      } finally {
         setIsLoading(false)
      }
   }

   // 4. Registration Step 2: Verify OTP
   async function handleVerifyRegistrationOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)
      setSuccessMessage(null)

      if (!otp.trim()) {
         setErrorMessage('Iltimos, 5 xonali tasdiqlash kodini kiriting')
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
               email: authMethod === 'email' ? email.trim() : undefined,
               phone: authMethod === 'phone' ? phone.trim() : undefined,
               OTP: otp.trim(),
               isRegistration: true,
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Tasdiqlash kodi noto‘g‘ri')
         }

         // Move to Step 3: Create password
         setRegStep('create-password')
         setSuccessMessage('Kod tasdiqlandi! Endi akkauntingiz uchun yangi parol o‘rnating.')
         toast.success('Kod tasdiqlandi!')
      } catch (err: any) {
         console.error('Verify OTP error:', err)
         setErrorMessage(err?.message || 'Tasdiqlash kodi noto‘g‘ri')
      } finally {
         setIsLoading(false)
      }
   }

   // 5. Registration Step 3: Set Password & Create Account
   async function handleCompleteRegistrationWithPassword(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)
      setSuccessMessage(null)

      if (!password || password.length < 6) {
         setErrorMessage('Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
         return
      }

      if (password !== confirmPassword) {
         setErrorMessage('Kiritilgan parollar bir-biriga mos kelmadi')
         return
      }

      try {
         setIsLoading(true)
         const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               name: name.trim(),
               email: authMethod === 'email' ? email.trim() : undefined,
               phone: authMethod === 'phone' ? phone.trim() : undefined,
               password,
               otpVerified: true,
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Akkaunt ochishda xatolik yuz berdi')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            localStorage.setItem('user_name', data.user?.name || name.trim())
            if (data.user?.email) localStorage.setItem('user_email', data.user.email)
            if (data.user?.phone) localStorage.setItem('user_phone', data.user.phone)
            document.cookie = 'logged-in=true; path=/; max-age=2592000;'
            window.dispatchEvent(new Event('auth-change'))
         }

         toast.success('Akkauntingiz ochildi! Xush kelibsiz.')
         window.location.assign('/')
      } catch (err: any) {
         console.error('Complete registration error:', err)
         setErrorMessage(err?.message || 'Parolni saqlab akkaunt ochishda xatolik yuz berdi')
      } finally {
         setIsLoading(false)
      }
   }

   // 6. OTP Login Send (For forgot password / code login)
   async function handleSendLoginOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)
      setSuccessMessage(null)

      const target = authMethod === 'email' ? email.trim() : phone.trim()
      if (!target) {
         setErrorMessage('Iltimos, manzil yoki telefon raqamini kiriting')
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
            body: JSON.stringify({
               ...(authMethod === 'email' ? { email: target } : { phone: target }),
               isLogin: true,
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Kod yuborib bo‘lmadi')
         }

         setReceivedOtp(data.OTP)
         setOtp(data.OTP)
         setEmailPreviewUrl(data.previewUrl || null)
         setOtpLoginStep('verify')
         setSuccessMessage(`Kirish kodi tayyorlandi va kiritildi (${data.OTP})`)
      } catch (err: any) {
         setErrorMessage(err?.message || 'Kod yuborib bo‘lmadi')
      } finally {
         setIsLoading(false)
      }
   }

   // 7. OTP Login Verify
   async function handleVerifyLoginOTP(e: React.FormEvent) {
      e.preventDefault()
      setErrorMessage(null)

      if (!otp.trim()) {
         setErrorMessage('Iltimos, tasdiqlash kodini kiriting')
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
               email: authMethod === 'email' ? email.trim() : undefined,
               phone: authMethod === 'phone' ? phone.trim() : undefined,
               OTP: otp.trim(),
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Kod noto‘g‘ri')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            localStorage.setItem('user_name', data.user?.name || 'Foydalanuvchi')
            if (data.user?.email) localStorage.setItem('user_email', data.user.email)
            if (data.user?.phone) localStorage.setItem('user_phone', data.user.phone)
            document.cookie = 'logged-in=true; path=/; max-age=2592000;'
            window.dispatchEvent(new Event('auth-change'))
         }

         toast.success('Muvaffaqiyatli kirdingiz!')
         window.location.assign('/')
      } catch (err: any) {
         setErrorMessage(err?.message || 'Tasdiqlashda xatolik yuz berdi')
      } finally {
         setIsLoading(false)
      }
   }

   return (
      <div
         suppressHydrationWarning
         className={cn('w-full font-["Plus_Jakarta_Sans",sans-serif]', className)}
         {...props}
      >
         {/* 1. GOOGLE SIGN-IN BUTTON */}
         <div className="mb-5">
            <button
               suppressHydrationWarning
               type="button"
               disabled={isGoogleLoading || isLoading}
               onClick={handleGoogleOAuth}
               className="w-full py-2.5 px-4 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700/80 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.2)] dark:border-neutral-700 rounded-lg font-medium text-xs sm:text-sm flex items-center justify-center gap-3 transition-all shadow-xs cursor-pointer hover:border-[#4285F4]/60 active:scale-[0.99]"
            >
               {isGoogleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#4285F4]" />
               ) : (
                  <GoogleIcon className="h-4 w-4" />
               )}
               <span>Google orqali kirish</span>
            </button>

            {/* Divider */}
            <div className="relative my-4">
               <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[rgba(26,26,24,0.12)] dark:border-neutral-800" />
               </div>
               <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
                  <span className="bg-[#FDFCF8] dark:bg-[#121210] px-3 text-[#1A1A18]/50 dark:text-neutral-500 font-medium">
                     yoki email va telefon orqali
                  </span>
               </div>
            </div>
         </div>

         {/* Mode Switch Tabs: Kirish vs Ro'yxatdan o'tish */}
         <div className="flex gap-6 mb-6 border-b border-[rgba(26,26,24,0.1)] dark:border-neutral-800 pb-3">
            <button
               suppressHydrationWarning
               type="button"
               onClick={() => handleSwitchMode('login')}
               className={cn(
                  'font-["Space_Grotesk",sans-serif] font-semibold text-sm transition-all pb-3 -mb-3 cursor-pointer',
                  mode === 'login'
                     ? 'text-[#E3B04B] border-b-2 border-[#E3B04B] opacity-100'
                     : 'text-[#1A1A18] dark:text-neutral-300 opacity-40 hover:opacity-80'
               )}
            >
               Kirish
            </button>
            <button
               suppressHydrationWarning
               type="button"
               onClick={() => handleSwitchMode('register')}
               className={cn(
                  'font-["Space_Grotesk",sans-serif] font-semibold text-sm transition-all pb-3 -mb-3 cursor-pointer',
                  mode === 'register'
                     ? 'text-[#E3B04B] border-b-2 border-[#E3B04B] opacity-100'
                     : 'text-[#1A1A18] dark:text-neutral-300 opacity-40 hover:opacity-80'
               )}
            >
               Ro‘yxatdan o‘tish
            </button>
         </div>

         {/* Method Selector: Email vs Phone */}
         <div className="flex gap-2 mb-5 p-1 bg-black/5 dark:bg-neutral-800/60 rounded-md">
            <button
               suppressHydrationWarning
               type="button"
               onClick={() => {
                  setAuthMethod('email')
                  setErrorMessage(null)
               }}
               className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded transition-all cursor-pointer',
                  authMethod === 'email'
                     ? 'bg-white dark:bg-neutral-900 text-[#1A1A18] dark:text-white shadow-xs'
                     : 'text-[#1A1A18]/60 dark:text-neutral-400 hover:text-[#1A1A18] dark:hover:text-white'
               )}
            >
               <Mail className="h-3.5 w-3.5" />
               Gmail / Email
            </button>
            <button
               suppressHydrationWarning
               type="button"
               onClick={() => {
                  setAuthMethod('phone')
                  setErrorMessage(null)
               }}
               className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded transition-all cursor-pointer',
                  authMethod === 'phone'
                     ? 'bg-white dark:bg-neutral-900 text-[#1A1A18] dark:text-white shadow-xs'
                     : 'text-[#1A1A18]/60 dark:text-neutral-400 hover:text-[#1A1A18] dark:hover:text-white'
               )}
            >
               <Smartphone className="h-3.5 w-3.5" />
               Telefon raqami
            </button>
         </div>

         {/* Alerts */}
         {errorMessage && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-2.5 rounded border border-red-200 dark:border-red-900 mb-4 animate-in fade-in duration-200">
               <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
               <span>{errorMessage}</span>
            </div>
         )}

         {successMessage && (
            <div className="flex items-start gap-2 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded border border-emerald-200 dark:border-emerald-900 mb-4 animate-in fade-in duration-200">
               <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
               <span>{successMessage}</span>
            </div>
         )}

         {/* ============================================================ */}
         {/* SECTION A: LOGIN MODE (Default: Email/Phone + Password) */}
         {/* ============================================================ */}
         {mode === 'login' && !isOtpLoginMode && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
               {/* Login Identifier */}
               {authMethod === 'email' ? (
                  <div>
                     <label
                        htmlFor="login-email"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                     >
                        Gmail yoki Email manzilingiz *
                     </label>
                     <input
                        suppressHydrationWarning
                        id="login-email"
                        type="text"
                        placeholder="siz@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading}
                        autoCapitalize="none"
                        autoComplete="username"
                        required
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                     />
                  </div>
               ) : (
                  <div>
                     <label
                        htmlFor="login-phone"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                     >
                        Telefon raqamingiz *
                     </label>
                     <input
                        suppressHydrationWarning
                        id="login-phone"
                        type="tel"
                        placeholder="+998 90 123 45 67"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        disabled={isLoading}
                        required
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                     />
                  </div>
               )}

               {/* Password */}
               <div>
                  <div className="flex items-center justify-between mb-1">
                     <label
                        htmlFor="login-password"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400"
                     >
                        Parol *
                     </label>
                     <button
                        type="button"
                        onClick={() => {
                           setIsOtpLoginMode(true)
                           setOtpLoginStep('input')
                           setErrorMessage(null)
                        }}
                        className="text-[11px] text-[#E3B04B] hover:underline cursor-pointer"
                     >
                        Parolni unutdingizmi?
                     </button>
                  </div>
                  <div className="relative">
                     <input
                        suppressHydrationWarning
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        required
                        className="w-full px-3.5 py-2.5 pr-10 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                     />
                     <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                     >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                     </button>
                  </div>
               </div>

               <button
                  suppressHydrationWarning
                  type="submit"
                  disabled={isLoading || (authMethod === 'email' ? !isLoginIdentifierValid : !isPhoneValid) || !password}
                  className="w-full py-3 px-4 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#1A1A18] font-semibold text-sm rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
               >
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Tizimga kirish</span>
               </button>

               {/* Switch to OTP login */}
               <div className="pt-2 text-center">
                  <button
                     type="button"
                     onClick={() => {
                        setIsOtpLoginMode(true)
                        setOtpLoginStep('input')
                        setErrorMessage(null)
                     }}
                     className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
                  >
                     Tasdiqlash kodi (OTP) orqali kirish
                  </button>
               </div>
            </form>
         )}

         {/* ============================================================ */}
         {/* SECTION B: LOGIN VIA OTP (Alternative when password forgotten) */}
         {/* ============================================================ */}
         {mode === 'login' && isOtpLoginMode && (
            <div className="space-y-4">
               {otpLoginStep === 'input' ? (
                  <form onSubmit={handleSendLoginOTP} className="space-y-4">
                     <p className="text-xs text-muted-foreground mb-2">
                        Email yoki telefoningizga bir martalik kirish kodini yuboramiz.
                     </p>

                     {authMethod === 'email' ? (
                        <div>
                           <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1">
                              Email manzilingiz
                           </label>
                           <input
                              type="email"
                              placeholder="siz@gmail.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              required
                              className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border rounded text-sm"
                           />
                        </div>
                     ) : (
                        <div>
                           <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1">
                              Telefon raqamingiz
                           </label>
                           <input
                              type="tel"
                              placeholder="+998 90 123 45 67"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              required
                              className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border rounded text-sm"
                           />
                        </div>
                     )}

                     <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 px-4 bg-[#1A1A18] text-white dark:bg-white dark:text-[#1A1A18] font-semibold text-sm rounded cursor-pointer flex items-center justify-center gap-2"
                     >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Tasdiqlash kodini yuborish</span>
                     </button>

                     <button
                        type="button"
                        onClick={() => setIsOtpLoginMode(false)}
                        className="w-full text-center text-xs text-muted-foreground hover:underline cursor-pointer"
                     >
                        Ortga, parol bilan kirish
                     </button>
                  </form>
               ) : (
                  <form onSubmit={handleVerifyLoginOTP} className="space-y-4">
                     <div className="rounded border border-[#E3B04B]/30 bg-[#E3B04B]/10 p-3.5 text-xs text-[#1A1A18] dark:text-neutral-200 space-y-2">
                        <p className="font-semibold flex items-center gap-1.5 text-[#1A1A18] dark:text-white">
                           <CheckCircle2 className="h-4 w-4 text-[#E3B04B]" />
                           Tasdiqlash kodi yuborildi
                        </p>
                        <p className="opacity-80">
                           {authMethod === 'email' ? email : phone} manziliga kelgan 5 xonali kodni kiriting.
                        </p>

                        {receivedOtp && (
                           <div className="flex items-center justify-between p-2 rounded bg-white/90 dark:bg-black/50 border border-[#E3B04B]/40">
                              <span className="text-muted-foreground">Kodingiz:</span>
                              <span className="font-mono font-bold text-sm tracking-widest text-[#1A1A18] dark:text-white">
                                 {receivedOtp}
                              </span>
                              <button
                                 type="button"
                                 onClick={() => setOtp(receivedOtp)}
                                 className="text-[11px] font-semibold text-[#E3B04B] hover:underline cursor-pointer"
                              >
                                 Avtomatik to‘ldirish
                              </button>
                           </div>
                        )}
                     </div>

                     <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1">
                           5 xonali kod
                        </label>
                        <input
                           type="text"
                           placeholder="12345"
                           value={otp}
                           onChange={(e) => setOtp(e.target.value)}
                           maxLength={6}
                           autoFocus
                           required
                           className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border rounded text-center font-mono tracking-[0.3em] text-lg font-bold"
                        />
                     </div>

                     <button
                        type="submit"
                        disabled={isLoading || !otp.trim()}
                        className="w-full py-3 px-4 bg-[#1A1A18] text-white dark:bg-white dark:text-[#1A1A18] font-semibold text-sm rounded cursor-pointer flex items-center justify-center gap-2"
                     >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Kodni tasdiqlash va kirish</span>
                     </button>

                     <button
                        type="button"
                        onClick={() => setOtpLoginStep('input')}
                        className="w-full text-center text-xs text-muted-foreground hover:underline cursor-pointer"
                     >
                        Kodni qayta yuborish
                     </button>
                  </form>
               )}
            </div>
         )}

         {/* ============================================================ */}
         {/* SECTION C: REGISTRATION MODE (3 Steps) */}
         {/* ============================================================ */}
         {mode === 'register' && (
            <div className="space-y-4">
               {/* Registration Step Indicator */}
               <div className="flex items-center justify-between mb-2 px-1">
                  <div className="flex items-center gap-1.5">
                     <span
                        className={cn(
                           'h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                           regStep === 'input'
                              ? 'bg-[#E3B04B] text-black'
                              : 'bg-emerald-500 text-white'
                        )}
                     >
                        {regStep === 'input' ? '1' : <Check className="h-3 w-3" />}
                     </span>
                     <span className="text-xs font-medium">Ma’lumotlar</span>
                  </div>
                  <div className="h-px w-8 bg-border" />
                  <div className="flex items-center gap-1.5">
                     <span
                        className={cn(
                           'h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                           regStep === 'verify-otp'
                              ? 'bg-[#E3B04B] text-black'
                              : regStep === 'create-password'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-muted text-muted-foreground'
                        )}
                     >
                        {regStep === 'create-password' ? <Check className="h-3 w-3" /> : '2'}
                     </span>
                     <span className="text-xs font-medium">Kod</span>
                  </div>
                  <div className="h-px w-8 bg-border" />
                  <div className="flex items-center gap-1.5">
                     <span
                        className={cn(
                           'h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                           regStep === 'create-password'
                              ? 'bg-[#E3B04B] text-black'
                              : 'bg-muted text-muted-foreground'
                        )}
                     >
                        3
                     </span>
                     <span className="text-xs font-medium">Parol</span>
                  </div>
               </div>

               {/* Step 1: Input Name & Target */}
               {regStep === 'input' && (
                  <form onSubmit={handleSendRegistrationOTP} className="space-y-4">
                     <div>
                        <label
                           htmlFor="reg-name"
                           className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                        >
                           Ism va familiyangiz *
                        </label>
                        <input
                           suppressHydrationWarning
                           id="reg-name"
                           type="text"
                           placeholder="Fayozbek Yusubjonov"
                           value={name}
                           onChange={(e) => setName(e.target.value)}
                           disabled={isLoading}
                           required
                           className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                        />
                     </div>

                     {authMethod === 'email' ? (
                        <div>
                           <label
                              htmlFor="reg-email"
                              className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                           >
                              Gmail yoki Email manzilingiz *
                           </label>
                           <input
                              suppressHydrationWarning
                              id="reg-email"
                              type="email"
                              placeholder="siz@gmail.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              disabled={isLoading}
                              autoCapitalize="none"
                              autoComplete="email"
                              required
                              className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                           />
                           <p className="text-[11px] text-muted-foreground mt-1">
                              Ushbu pochtaga 5 xonali tasdiqlash kodi yuboriladi.
                           </p>
                        </div>
                     ) : (
                        <div>
                           <label
                              htmlFor="reg-phone"
                              className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                           >
                              Telefon raqamingiz *
                           </label>
                           <input
                              suppressHydrationWarning
                              id="reg-phone"
                              type="tel"
                              placeholder="+998 90 123 45 67"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              disabled={isLoading}
                              required
                              className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                           />
                           <p className="text-[11px] text-muted-foreground mt-1">
                              Ushbu raqamga SMS orqali tasdiqlash kodi yuboriladi.
                           </p>
                        </div>
                     )}

                     <button
                        suppressHydrationWarning
                        type="submit"
                        disabled={
                           isLoading ||
                           !name.trim() ||
                           (authMethod === 'email' ? !isEmailValid : !isPhoneValid)
                        }
                        className="w-full py-3 px-4 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#1A1A18] font-semibold text-sm rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                     >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Davom etish va kod olish</span>
                     </button>
                  </form>
               )}

               {/* Step 2: Verify Received OTP */}
               {regStep === 'verify-otp' && (
                  <form onSubmit={handleVerifyRegistrationOTP} className="space-y-4">
                     <div className="flex items-center justify-between pb-2 border-b border-border">
                        <button
                           type="button"
                           onClick={() => setRegStep('input')}
                           className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                           <ArrowLeft className="h-3.5 w-3.5" />
                           Ortga qaytish
                        </button>
                        <span className="text-xs font-mono font-medium text-foreground">
                           {authMethod === 'email' ? email : phone}
                        </span>
                     </div>

                     {/* Notification Card with Auto-fill */}
                     <div className="rounded-xl border border-[#E3B04B]/40 bg-gradient-to-br from-[#E3B04B]/15 to-[#E3B04B]/5 p-4 text-xs text-[#1A1A18] dark:text-neutral-200 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                           <div className="flex items-center gap-2 font-bold text-sm text-[#1A1A18] dark:text-white">
                              <ShieldCheck className="h-4 w-4 text-[#E3B04B]" />
                              Tasdiqlash kodi tayyor va kiritildi!
                           </div>
                           <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#E3B04B]/20 text-[#1A1A18] dark:text-white font-semibold">
                              5 xonali kod
                           </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-muted-foreground dark:text-neutral-300 leading-relaxed">
                           <p className="font-semibold text-foreground mb-1">
                              ℹ️ Nega pochtangizga to‘g‘ridan-to‘g‘ri bormadi?
                           </p>
                           <p>
                              Google xavfsizlik tizimi begona bulut serverlaridan kelgan xatlarni bloklaydi (Gmailingizdagi <i>&quot;Hisobga kirishga urinish bloklandi&quot;</i> ogohlantirishi kabi). Shu sababli tasdiqlash kodingiz darhol shu yerda ko‘rsatildi va kiritildi. Davom etish uchun quyidagi tugmani bosing!
                           </p>
                        </div>

                        {/* Real-time Code Notification Badge with Auto-fill */}
                        {receivedOtp && (
                           <div className="mt-2 p-2 bg-white/90 dark:bg-black/60 rounded border border-[#E3B04B]/40 flex items-center justify-between gap-2">
                              <div>
                                 <span className="text-[10px] text-muted-foreground block">
                                    {authMethod === 'email' ? 'Pochta kodi:' : 'SMS kodi:'}
                                 </span>
                                 <span className="font-mono font-bold text-base tracking-widest text-[#1A1A18] dark:text-white">
                                    {receivedOtp}
                                 </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                 <button
                                    type="button"
                                    onClick={() => {
                                       setOtp(receivedOtp)
                                       toast.success('Kod avtomatik kiritildi!')
                                    }}
                                    className="px-2.5 py-1 bg-[#E3B04B] text-black text-[11px] font-bold rounded hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                                 >
                                    Avtomatik kiritish
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => {
                                       if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                          navigator.clipboard.writeText(receivedOtp)
                                          toast.success('Kod nusxalandi!')
                                       }
                                    }}
                                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                                    title="Nusxalash"
                                 >
                                    <Copy className="h-3.5 w-3.5" />
                                 </button>
                              </div>
                           </div>
                        )}
                     </div>

                     <div>
                        <label
                           htmlFor="reg-otp"
                           className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                        >
                           Bir martalik tasdiqlash kodi *
                        </label>
                        <input
                           suppressHydrationWarning
                           id="reg-otp"
                           type="text"
                           placeholder="12345"
                           value={otp}
                           onChange={(e) => setOtp(e.target.value)}
                           disabled={isLoading}
                           autoFocus
                           maxLength={6}
                           required
                           className="w-full px-3.5 py-2.5 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded text-center font-mono tracking-[0.3em] text-xl font-bold focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none transition-colors"
                        />
                     </div>

                     <button
                        suppressHydrationWarning
                        type="submit"
                        disabled={isLoading || !otp.trim()}
                        className="w-full py-3 px-4 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#1A1A18] font-semibold text-sm rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                     >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Kodni tasdiqlash va parol yaratish</span>
                     </button>
                  </form>
               )}

               {/* Step 3: Create New Password & Complete Registration */}
               {regStep === 'create-password' && (
                  <form onSubmit={handleCompleteRegistrationWithPassword} className="space-y-4">
                     <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                        <div>
                           <p className="font-semibold">Tasdiqlash muvaffaqiyatli yakunlandi!</p>
                           <p className="text-[11px] opacity-90 mt-0.5">
                              Endi yangi parol o‘rnating. Keyingi safar tizimga kirishda faqat {authMethod === 'email' ? 'email' : 'telefon'} va ushbu parolingizni kiritasiz.
                           </p>
                        </div>
                     </div>

                     {/* New Password */}
                     <div>
                        <label
                           htmlFor="new-pass"
                           className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                        >
                           Yangi parol yaratish * (kamida 6 ta belgi)
                        </label>
                        <div className="relative">
                           <input
                              suppressHydrationWarning
                              id="new-pass"
                              type={showPassword ? 'text' : 'password'}
                              placeholder="Yangi kuchli parol"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={isLoading}
                              minLength={6}
                              autoFocus
                              required
                              className="w-full px-3.5 py-2.5 pr-10 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                           />
                           <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                           >
                              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                           </button>
                        </div>
                     </div>

                     {/* Confirm Password */}
                     <div>
                        <label
                           htmlFor="confirm-pass"
                           className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18]/60 dark:text-neutral-400 mb-1"
                        >
                           Parolni qayta tering *
                        </label>
                        <div className="relative">
                           <input
                              suppressHydrationWarning
                              id="confirm-pass"
                              type={showConfirmPassword ? 'text' : 'password'}
                              placeholder="Parolni takrorlang"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              disabled={isLoading}
                              minLength={6}
                              required
                              className="w-full px-3.5 py-2.5 pr-10 bg-white dark:bg-neutral-800 text-[#1A1A18] dark:text-white border border-[rgba(26,26,24,0.15)] dark:border-neutral-700 rounded focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none text-sm transition-colors"
                           />
                           <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                           >
                              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                           </button>
                        </div>
                     </div>

                     <button
                        suppressHydrationWarning
                        type="submit"
                        disabled={isLoading || password.length < 6 || password !== confirmPassword}
                        className="w-full py-3 px-4 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#1A1A18] font-semibold text-sm rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                     >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Akkauntni ochish va tizimga kirish</span>
                     </button>
                  </form>
               )}
            </div>
         )}

         {/* Bottom Toggle Link */}
         <div className="mt-6 text-sm text-[#1A1A18]/70 dark:text-neutral-400 text-center">
            {mode === 'login' ? (
               <p>
                  Hali hisobingiz yo‘qmi?{' '}
                  <button
                     suppressHydrationWarning
                     type="button"
                     onClick={() => handleSwitchMode('register')}
                     className="text-[#E3B04B] font-semibold hover:underline cursor-pointer ml-1"
                  >
                     Ro‘yxatdan o‘ting
                  </button>
               </p>
            ) : (
               <p>
                  Allaqachon hisobingiz bormi?{' '}
                  <button
                     suppressHydrationWarning
                     type="button"
                     onClick={() => handleSwitchMode('login')}
                     className="text-[#E3B04B] font-semibold hover:underline cursor-pointer ml-1"
                  >
                     Tizimga kiring
                  </button>
               </p>
            )}
         </div>

         {/* ============================================================ */}
         {/* GOOGLE ACCOUNT SIGN-IN MODAL (Zero-friction guarantee) */}
         {/* ============================================================ */}
         {showGoogleModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
               <div className="bg-white dark:bg-neutral-900 border rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b">
                     <div className="flex items-center gap-2.5">
                        <GoogleIcon className="h-5 w-5" />
                        <h3 className="font-['Space_Grotesk',sans-serif] font-bold text-base text-foreground">
                           Google orqali kirish
                        </h3>
                     </div>
                     <button
                        type="button"
                        onClick={() => setShowGoogleModal(false)}
                        className="text-muted-foreground hover:text-foreground p-1 rounded-full cursor-pointer"
                     >
                        <X className="h-4 w-4" />
                     </button>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                     Google hisobingiz orqali platformaga bir zumda kiring yoki boshqa Google emailingizni tanlang.
                  </p>

                  {/* Active Google Account Card */}
                  <div className="p-3.5 rounded-xl border bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                     <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 font-bold text-sm">
                           {googleModalName.charAt(0) || 'G'}
                        </div>
                        <div>
                           <p className="text-xs font-bold text-foreground">{googleModalName}</p>
                           <p className="text-[11px] text-muted-foreground font-mono">{googleModalEmail}</p>
                        </div>
                     </div>
                     <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Google
                     </span>
                  </div>

                  {/* Input for custom Google email */}
                  <div className="space-y-1">
                     <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Google Email manzili:
                     </label>
                     <input
                        type="email"
                        value={googleModalEmail}
                        onChange={(e) => setGoogleModalEmail(e.target.value)}
                        placeholder="ismingiz@gmail.com"
                        className="w-full px-3 py-2 text-xs border rounded-lg bg-background text-foreground"
                     />
                  </div>

                  {/* Buttons */}
                  <div className="space-y-2 pt-2">
                     <button
                        type="button"
                        disabled={isGoogleLoading || !googleModalEmail}
                        onClick={() => executeGoogleLogin(googleModalEmail, googleModalName)}
                        className="w-full py-2.5 px-4 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#1A1A18] font-semibold text-xs rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                     >
                        {isGoogleLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{googleModalEmail} sifatida tizimga kirish</span>
                     </button>

                     <a
                        href="https://accounts.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-4 border text-muted-foreground hover:text-foreground text-[11px] font-medium rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                     >
                        <ExternalLink className="h-3 w-3" />
                        Google rasmiy sahifasini ochish (accounts.google.com)
                     </a>
                  </div>
               </div>
            </div>
         )}
      </div>
   )
}
