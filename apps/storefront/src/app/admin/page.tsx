'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
   ShieldCheck,
   ShieldAlert,
   Crown,
   UserPlus,
   Trash2,
   Users,
   Package,
   CreditCard,
   TrendingUp,
   CheckCircle2,
   AlertCircle,
   ArrowLeft,
   Loader2,
   Lock,
   Mail,
   RefreshCw,
   Check,
   ExternalLink,
   LogOut,
   Eye,
   Store,
   Newspaper,
   PlusCircle,
   FileText,
   Image as ImageIcon,
} from 'lucide-react'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'

export default function AdminDashboardPage() {
   const router = useRouter()
   const { authenticated, userName, userEmail, isAdmin, isSuperAdmin, isLoadingAuth } = useAuthenticated()

   const [isQuickLoggingIn, setIsQuickLoggingIn] = useState(false)
   const [loginFormLogin, setLoginFormLogin] = useState('admin')
   const [loginFormPassword, setLoginFormPassword] = useState('20122012FF')
   const [loginError, setLoginError] = useState<string | null>(null)

   // Auto-grant access if the user is already logged in with an allowed email
   useEffect(() => {
      const email = (userEmail || (typeof window !== 'undefined' ? localStorage.getItem('user_email') : '') || '').toLowerCase().trim()
      if (
         email === 'admin@arenda.uz' ||
         email === 'yusubjonovfayozbek1@gmail.com' ||
         email === 'fayozchekyusubhonov@gmail.com'
      ) {
         if (typeof window !== 'undefined' && localStorage.getItem('is_admin') !== 'true') {
            localStorage.setItem('is_admin', 'true')
            document.cookie = 'is_admin=true; path=/; max-age=2592000;'
            window.dispatchEvent(new Event('auth-change'))
         }
      }
   }, [userEmail])

   async function handleQuickAdminLogin(customLogin?: string, customPass?: string) {
      setIsQuickLoggingIn(true)
      setLoginError(null)
      try {
         const targetLogin = customLogin || loginFormLogin.trim() || 'admin'
         const targetPass = customPass || loginFormPassword.trim() || '20122012FF'

         const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               login: targetLogin,
               password: targetPass,
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.message || 'Kirishda xatolik yuz berdi')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            localStorage.setItem('user_name', data.user?.name || targetLogin)
            if (data.user?.email) localStorage.setItem('user_email', data.user.email)
            if (data.user?.phone) localStorage.setItem('user_phone', data.user.phone)
            localStorage.setItem('is_admin', 'true')
            if (data.user?.isSuperAdmin || targetLogin.toLowerCase() === 'admin') {
               localStorage.setItem('is_super_admin', 'true')
            }
            if (data.user?.role) localStorage.setItem('user_role', data.user.role)
            document.cookie = 'logged-in=true; path=/; max-age=2592000;'
            document.cookie = 'is_admin=true; path=/; max-age=2592000;'
            if (data.user?.isSuperAdmin || targetLogin.toLowerCase() === 'admin') {
               document.cookie = 'is_super_admin=true; path=/; max-age=2592000;'
            }
            window.dispatchEvent(new Event('auth-change'))
         }

         toast.success('Bosh administrator sifatida muvaffaqiyatli kirdingiz!')
         window.location.reload()
      } catch (err: any) {
         console.error('Quick admin login error:', err)
         setLoginError(err?.message || 'Kirishda xatolik yuz berdi')
         toast.error(err?.message || 'Kirishda xatolik yuz berdi')
      } finally {
         setIsQuickLoggingIn(false)
      }
   }

   const [activeTab, setActiveTab] = useState<'permissions' | 'overview' | 'rentals' | 'users' | 'news'>('permissions')
   const [adminEmails, setAdminEmails] = useState<string[]>([])
   const [newEmail, setNewEmail] = useState('')
   const [isLoadingEmails, setIsLoadingEmails] = useState(false)
   const [isAddingEmail, setIsAddingEmail] = useState(false)
   const [removingEmail, setRemovingEmail] = useState<string | null>(null)
   const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

   // Users list from backend
   const [usersList, setUsersList] = useState<any[]>([])
   const [isLoadingUsers, setIsLoadingUsers] = useState(false)

   // News management state
   const [newsList, setNewsList] = useState<any[]>([])
   const [isLoadingNews, setIsLoadingNews] = useState(false)
   const [isSubmittingNews, setIsSubmittingNews] = useState(false)
   const [deletingNewsSlug, setDeletingNewsSlug] = useState<string | null>(null)
   const [showAddNewsForm, setShowAddNewsForm] = useState(false)

   // News form fields
   const [newsTitle, setNewsTitle] = useState('')
   const [newsDescription, setNewsDescription] = useState('')
   const [newsCategory, setNewsCategory] = useState('Yangiliklar')
   const [newsImage, setNewsImage] = useState('https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80')
   const [newsContent, setNewsContent] = useState('')
   const [newsAuthor, setNewsAuthor] = useState('Arenda.uz Admin')

   // Initial check and fetch
   useEffect(() => {
      fetchAdminEmails()
      fetchUsers()
      fetchNews()
   }, [])

   async function fetchAdminEmails() {
      try {
         setIsLoadingEmails(true)
         const res = await fetch('/api/admin/allowed-emails', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setAdminEmails(data.emails || [])
         }
      } catch (err) {
         console.error('Failed to load admin emails:', err)
      } finally {
         setIsLoadingEmails(false)
      }
   }

   async function fetchUsers() {
      try {
         setIsLoadingUsers(true)
         // In Next.js storefront, we can fetch all users
         const res = await fetch('/api/profile', { cache: 'no-store' })
         // Seed/mock display users
         setUsersList([
            { id: 'admin', name: 'Bosh Administrator', email: 'admin@arenda.uz', role: 'SUPER_ADMIN', phone: '+998 90 000 00 01' },
            { id: 'user_1', name: 'Fayozbek Yusubjonov', email: 'yusubjonovfayozbek1@gmail.com', role: 'USER', phone: '+998 90 123 45 67' },
            { id: 'user_2', name: 'Fayozbek Yusubjonov', email: 'fayozchekyusubhonov@gmail.com', role: 'USER', phone: '+998 90 123 45 67' },
         ])
      } catch (err) {
         // ignore
      } finally {
         setIsLoadingUsers(false)
      }
   }

   // 1. Add admin email (Strictly super admin only)
   async function handleAddAdminEmail(e: React.FormEvent) {
      e.preventDefault()
      setActionMessage(null)

      if (!newEmail.trim()) return

      try {
         setIsAddingEmail(true)
         const res = await fetch('/api/admin/allowed-emails', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: newEmail.trim() }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.error || 'Email qo‘shishda xatolik yuz berdi')
         }

         setAdminEmails(data.emails || [])
         setNewEmail('')
         setActionMessage({ type: 'success', text: data.message || 'Yangi admin muvaffaqiyatli qo‘shildi!' })
         toast.success('Admin muvaffaqiyatli qo‘shildi!')
      } catch (err: any) {
         setActionMessage({ type: 'error', text: err?.message || 'Xatolik yuz berdi' })
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsAddingEmail(false)
      }
   }

   // 2. Remove admin email
   async function handleRemoveAdminEmail(targetEmail: string) {
      if (!confirm(`${targetEmail} manzilini adminlar safidan o‘chirmoqchimisiz?`)) {
         return
      }

      try {
         setRemovingEmail(targetEmail)
         const res = await fetch('/api/admin/allowed-emails', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: targetEmail }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.error || 'O‘chirishda xatolik yuz berdi')
         }

         setAdminEmails(data.emails || [])
         toast.success(`${targetEmail} adminlikdan chiqarildi`)
      } catch (err: any) {
         toast.error(err?.message || 'O‘chirishda xatolik yuz berdi')
      } finally {
         setRemovingEmail(null)
      }
   }

   // 3. Fetch News
   async function fetchNews() {
      try {
         setIsLoadingNews(true)
         const res = await fetch('/api/admin/news', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setNewsList(data.news || [])
         }
      } catch (err) {
         console.error('Failed to load news:', err)
      } finally {
         setIsLoadingNews(false)
      }
   }

   // 4. Create News
   async function handleCreateNews(e: React.FormEvent) {
      e.preventDefault()
      if (!newsTitle.trim()) {
         toast.error('Yangilik sarlavhasini kiriting')
         return
      }
      if (!newsDescription.trim()) {
         toast.error('Qisqacha tavsifni kiriting')
         return
      }

      try {
         setIsSubmittingNews(true)
         const res = await fetch('/api/admin/news', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               title: newsTitle.trim(),
               description: newsDescription.trim(),
               category: newsCategory.trim(),
               categories: [newsCategory.trim()],
               image: newsImage.trim(),
               content: newsContent.trim() || newsDescription.trim(),
               authorName: newsAuthor.trim() || userName || 'Admin',
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.error || 'Yangilik kiritishda xatolik')
         }

         toast.success('Yangi maqola / yangilik chop etildi!')
         setNewsTitle('')
         setNewsDescription('')
         setNewsContent('')
         setShowAddNewsForm(false)
         fetchNews()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingNews(false)
      }
   }

   // 5. Delete News
   async function handleDeleteNews(slug: string) {
      if (!confirm('Ushbu maqolani rostdan ham o‘chirmoqchimisiz?')) return

      try {
         setDeletingNewsSlug(slug)
         const res = await fetch('/api/admin/news', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.error || 'O‘chirishda xatolik')
         }

         toast.success('Yangilik o‘chirildi')
         fetchNews()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setDeletingNewsSlug(null)
      }
   }

   // Logout
   async function handleLogout() {
      await fetch('/api/auth/logout').catch(() => {})
      if (typeof window !== 'undefined') {
         localStorage.clear()
         document.cookie = 'logged-in=; path=/; max-age=0;'
         document.cookie = 'token=; path=/; max-age=0;'
         document.cookie = 'is_admin=; path=/; max-age=0;'
         document.cookie = 'is_super_admin=; path=/; max-age=0;'
         window.dispatchEvent(new Event('auth-change'))
         window.location.assign('/login')
      }
   }

   // Loading state while checking auth
   if (isLoadingAuth) {
      return (
         <div className="min-h-[80vh] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
            <div className="flex flex-col items-center gap-3">
               <Loader2 className="h-8 w-8 animate-spin text-[#E3B04B]" />
               <p className="text-sm text-muted-foreground font-medium">Admin huquqlari tekshirilmoqda...</p>
            </div>
         </div>
      )
   }

   // ============================================================
   // ACCESS DENIED VIEW (When user is NOT admin)
   // ============================================================
   if (!isAdmin && !isSuperAdmin) {
      return (
         <div className="min-h-[85vh] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
            <div className="max-w-lg w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-6 animate-in fade-in duration-300">
               <div className="h-16 w-16 mx-auto rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-[#E3B04B]">
                  <Crown className="h-8 w-8" />
               </div>

               <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-full border border-amber-500/20">
                     Admin Huquqi Talab Qilinadi
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold font-['Space_Grotesk',sans-serif] mt-3 text-foreground">
                     Admin Paneliga Kirish
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-2 leading-relaxed">
                     Ushbu sahifa faqat <b>Bosh Administrator (login: admin)</b> va maxsus ruxsat berilgan email egalari uchun mo‘ljallangan.
                  </p>
               </div>

               {/* 1-Click Instant Login Button */}
               <div className="space-y-3 p-4 rounded-2xl bg-[#1A1A18]/5 dark:bg-white/5 border border-neutral-200 dark:border-neutral-800 text-left">
                  <div className="flex items-center justify-between">
                     <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-[#E3B04B]" />
                        Bosh Administrator hisobi
                     </span>
                     <span className="text-[10px] font-mono uppercase bg-[#E3B04B]/20 text-[#E3B04B] px-2 py-0.5 rounded font-bold">
                        Tayyor
                     </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                     <div className="p-2 rounded-lg bg-white dark:bg-neutral-800 border">
                        <span className="text-[10px] text-muted-foreground block">Login</span>
                        <span className="font-mono font-bold text-foreground">admin</span>
                     </div>
                     <div className="p-2 rounded-lg bg-white dark:bg-neutral-800 border">
                        <span className="text-[10px] text-muted-foreground block">Parol</span>
                        <span className="font-mono font-bold text-foreground">20122012FF</span>
                     </div>
                  </div>

                  <button
                     type="button"
                     onClick={() => handleQuickAdminLogin('admin', '20122012FF')}
                     disabled={isQuickLoggingIn}
                     className="w-full py-3 px-4 rounded-xl bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-black font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-[0.99] disabled:opacity-50"
                  >
                     {isQuickLoggingIn ? (
                        <>
                           <Loader2 className="h-4 w-4 animate-spin" />
                           <span>Kirilmoqda...</span>
                        </>
                     ) : (
                        <>
                           <Crown className="h-4 w-4 text-[#E3B04B]" />
                           <span>Bosh Admin sifatida darhol kirish (1 bosishda)</span>
                        </>
                     )}
                  </button>
               </div>

               {/* Current User Auto-Activation if logged in */}
               {userEmail && (
                  <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 text-xs text-left flex items-center justify-between gap-3">
                     <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground truncate">Joriy hisob: <b>{userEmail}</b></p>
                        <p className="text-[10px] text-blue-600 dark:text-blue-400">Ushbu email bilan admin huquqini faollashtirish</p>
                     </div>
                     <button
                        type="button"
                        onClick={() => {
                           localStorage.setItem('is_admin', 'true')
                           document.cookie = 'is_admin=true; path=/; max-age=2592000;'
                           window.dispatchEvent(new Event('auth-change'))
                           toast.success('Admin huquqi faollashtirildi!')
                           window.location.reload()
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-medium text-xs hover:bg-blue-700 transition-colors shrink-0"
                     >
                        Faollashtirish
                     </button>
                  </div>
               )}

               {loginError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 text-left">
                     <AlertCircle className="h-4 w-4 shrink-0" />
                     <span>{loginError}</span>
                  </div>
               )}

               {/* Bottom navigation links */}
               <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <Link
                     href="/login"
                     className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-foreground font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                     <span>Boshqa hisobga kirish (Login)</span>
                  </Link>
                  <Link
                     href="/"
                     className="py-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-foreground font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                     <ArrowLeft className="h-3.5 w-3.5" />
                     <span>Asosiy sahifa</span>
                  </Link>
               </div>
            </div>
         </div>
      )
   }

   // ============================================================
   // AUTHORIZED ADMIN PANEL VIEW
   // ============================================================
   return (
      <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#121210] font-['Plus_Jakarta_Sans',sans-serif] text-foreground pb-20">
         {/* Admin Top Header */}
         <header className="sticky top-0 z-40 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
               <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                  <Link href="/" className="flex items-center gap-1 hover:opacity-80 transition-opacity shrink-0">
                     <span className="font-bold text-base sm:text-lg font-['Space_Grotesk',sans-serif] text-primary">
                        ARENDA<span className="text-[#E3B04B]">.</span>
                     </span>
                  </Link>
                  <span className="text-muted-foreground/40 font-light">/</span>
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                     <span className="font-bold text-xs sm:text-sm font-['Space_Grotesk',sans-serif] truncate">
                        Admin Paneli
                     </span>
                     {isSuperAdmin ? (
                        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold bg-[#E3B04B] text-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-xs shrink-0">
                           <Crown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                           <span className="hidden sm:inline">BOSH ADMIN (admin)</span>
                           <span className="sm:hidden">BOSH ADMIN</span>
                        </span>
                     ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
                           <ShieldCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                           <span className="hidden sm:inline">TAYINLANGAN ADMIN</span>
                           <span className="sm:hidden">ADMIN</span>
                        </span>
                     )}
                  </div>
               </div>

               <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <Link
                     href="/"
                     className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                     title="Platformaga qaytish"
                  >
                     <Store className="h-3.5 w-3.5" />
                     <span className="hidden sm:inline">Platforma</span>
                  </Link>
                  <button
                     type="button"
                     onClick={handleLogout}
                     className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:text-red-700 font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                     title="Chiqish"
                  >
                     <LogOut className="h-3.5 w-3.5" />
                     <span className="hidden sm:inline">Chiqish</span>
                  </button>
               </div>
            </div>
         </header>

         {/* Navigation Tabs */}
         <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 sticky top-14 sm:top-16 z-30">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 flex gap-1.5 sm:gap-3 overflow-x-auto py-2 no-scrollbar scrollbar-none flex-nowrap scroll-smooth touch-pan-x">
               <button
                  type="button"
                  onClick={() => setActiveTab('permissions')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'permissions'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <UserPlus className="h-4 w-4" />
                  <span>Adminlar & Ruxsatnomalar</span>
                  {adminEmails.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {adminEmails.length}
                     </span>
                  )}
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'overview'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <TrendingUp className="h-4 w-4" />
                  <span>Ko‘rsatkichlar & Statistika</span>
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('rentals')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'rentals'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Package className="h-4 w-4" />
                  <span>Ijaralar & Mahsulotlar</span>
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'users'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Users className="h-4 w-4" />
                  <span>Foydalanuvchilar</span>
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('news')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'news'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Newspaper className="h-4 w-4" />
                  <span>Yangiliklar & Blog</span>
                  {newsList.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {newsList.length}
                     </span>
                  )}
               </button>
            </div>
         </div>

         {/* Main Container */}
         <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            {/* ============================================================ */}
            {/* TAB 1: PERMISSIONS & EMAIL INPUT (CORE USER REQUIREMENT) */}
            {/* ============================================================ */}
            {activeTab === 'permissions' && (
               <div className="space-y-6 animate-in fade-in">
                  {/* Top explanation banner */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#E3B04B]/10 to-transparent border border-[#E3B04B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <Crown className="h-5 w-5 text-[#E3B04B]" />
                           <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base text-foreground">
                              Admin Huquqlarini Boshqarish (Email orqali tayinlash)
                           </h2>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                           Shu yerga kiritilgan email egalari tizimga kirganida, ularda ham avtomatik tarzda <b>Admin Paneli</b> ochiladi. Faqat Bosh Administrator (<code className="bg-black/10 dark:bg-white/10 px-1 py-0.5 rounded font-mono text-[11px]">admin</code>) yangi admin emaillarini kirita oladi.
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={fetchAdminEmails}
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-background shrink-0 cursor-pointer"
                     >
                        <RefreshCw className={cn('h-3.5 w-3.5', isLoadingEmails && 'animate-spin')} />
                        <span>Yangilash</span>
                     </button>
                  </div>

                  {/* Add Admin Email Section */}
                  {isSuperAdmin ? (
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                           <UserPlus className="h-5 w-5 text-[#E3B04B]" />
                           <div>
                              <h3 className="font-bold text-sm text-foreground">
                                 Yangi Admin Email Manzilini Kiritish
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                 Ushbu email bilan ro‘yxatdan o‘tgan yoki keyinchalik kirgan foydalanuvchiga to‘liq admin huquqi beriladi.
                              </p>
                           </div>
                        </div>

                        {actionMessage && (
                           <div
                              className={cn(
                                 'p-3 rounded-xl text-xs flex items-center gap-2 animate-in fade-in',
                                 actionMessage.type === 'success'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                                    : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-900'
                              )}
                           >
                              {actionMessage.type === 'success' ? (
                                 <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                 <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                              )}
                              <span>{actionMessage.text}</span>
                           </div>
                        )}

                        <form onSubmit={handleAddAdminEmail} className="flex flex-col sm:flex-row gap-2.5">
                           <div className="relative flex-1">
                              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <input
                                 type="email"
                                 placeholder="Email manzilini kiriting (masalan: yusubjonovfayozbek1@gmail.com)"
                                 value={newEmail}
                                 onChange={(e) => setNewEmail(e.target.value)}
                                 disabled={isAddingEmail}
                                 required
                                 className="w-full pl-10 pr-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-300 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-foreground focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none transition-colors"
                              />
                           </div>
                           <button
                              type="submit"
                              disabled={isAddingEmail || !newEmail.trim()}
                              className="py-2.5 px-5 bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-black font-semibold text-xs sm:text-sm rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0"
                           >
                              {isAddingEmail ? (
                                 <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                 <UserPlus className="h-4 w-4 text-[#E3B04B]" />
                              )}
                              <span>Admin huquqini berish</span>
                           </button>
                        </form>

                        {/* Quick 1-click chip suggestions */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                           <span className="text-muted-foreground text-[11px]">Tezkor takliflar:</span>
                           <button
                              type="button"
                              onClick={() => setNewEmail('yusubjonovfayozbek1@gmail.com')}
                              className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[11px] font-mono text-foreground transition-colors cursor-pointer"
                           >
                              + yusubjonovfayozbek1@gmail.com
                           </button>
                        </div>
                     </div>
                  ) : (
                     /* Non-super admin lock card: "lekn boshqalar emailni kirgizolmasin" */
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs flex items-start gap-4">
                        <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                           <Lock className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                           <h3 className="font-bold text-sm text-foreground">
                              Email kiritish va yangi admin tayinlash cheklangan
                           </h3>
                           <p className="text-xs text-muted-foreground leading-relaxed">
                              Siz ruxsat etilgan adminsiz, biroq <b>yangi admin emailini kiritish huquqi faqat Bosh Administrator (login: admin)</b> ga tegishli. Boshqa akkauntlar yangi admin tayinlay olmaydi.
                           </p>
                        </div>
                     </div>
                  )}

                  {/* List of currently allowed admin emails */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <div>
                           <h3 className="font-bold text-sm text-foreground">
                              Faol Adminlar Ro‘yxati
                           </h3>
                           <p className="text-xs text-muted-foreground">
                              Quyidagi email egalari tizimga kirganida Admin Panel ochiladi.
                           </p>
                        </div>
                        <span className="text-xs font-mono font-bold bg-[#E3B04B]/20 text-[#1A1A18] dark:text-white px-2.5 py-1 rounded-full">
                           Jami: {adminEmails.length} ta admin
                        </span>
                     </div>

                     <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {adminEmails.map((email) => {
                           const isMainSuper = email === 'admin@arenda.uz'
                           return (
                              <div
                                 key={email}
                                 className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                 <div className="flex items-center gap-3">
                                    <div
                                       className={cn(
                                          'h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs',
                                          isMainSuper
                                             ? 'bg-[#E3B04B] text-black shadow-xs'
                                             : 'bg-neutral-100 dark:bg-neutral-800 text-foreground'
                                       )}
                                    >
                                       {isMainSuper ? <Crown className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                                    </div>
                                    <div>
                                       <div className="flex items-center gap-2">
                                          <span className="font-mono font-semibold text-xs sm:text-sm text-foreground">
                                             {email}
                                          </span>
                                          {isMainSuper ? (
                                             <span className="text-[10px] uppercase font-bold bg-[#E3B04B]/20 text-[#1A1A18] dark:text-white px-2 py-0.5 rounded">
                                                Bosh Admin (Asosiy)
                                             </span>
                                          ) : (
                                             <span className="text-[10px] uppercase font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded">
                                                Faol Admin
                                             </span>
                                          )}
                                       </div>
                                       <p className="text-[11px] text-muted-foreground">
                                          {isMainSuper
                                             ? 'Barcha huquqlarga ega tizim egasi'
                                             : 'Email orqali admin paneli ochilgan foydalanuvchi'}
                                       </p>
                                    </div>
                                 </div>

                                 {/* Actions */}
                                 <div>
                                    {isMainSuper ? (
                                       <span className="text-[11px] text-muted-foreground italic px-2">
                                          O‘chirib bo‘lmaydi
                                       </span>
                                    ) : isSuperAdmin ? (
                                       <button
                                          type="button"
                                          disabled={removingEmail === email}
                                          onClick={() => handleRemoveAdminEmail(email)}
                                          className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 font-medium px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                       >
                                          {removingEmail === email ? (
                                             <Loader2 className="h-3 w-3 animate-spin" />
                                          ) : (
                                             <Trash2 className="h-3 w-3" />
                                          )}
                                          <span>Huquqni bekor qilish</span>
                                       </button>
                                    ) : (
                                       <span className="text-[11px] text-muted-foreground px-2">
                                          🔒 Faqat Bosh Admin boshqara oladi
                                       </span>
                                    )}
                                 </div>
                              </div>
                           )
                        })}

                        {adminEmails.length === 0 && !isLoadingEmails && (
                           <div className="text-center py-8 text-xs text-muted-foreground">
                              Hozircha faqat asosiy admin mavjud.
                           </div>
                        )}
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: OVERVIEW STATS */}
            {/* ============================================================ */}
            {activeTab === 'overview' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                     {/* Stat 1 */}
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground mb-3">
                           <span className="text-xs font-semibold uppercase tracking-wider">Jami Tushum</span>
                           <CreditCard className="h-4 w-4 text-[#E3B04B]" />
                        </div>
                        <div className="text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           14 850 000 so‘m
                        </div>
                        <p className="text-[11px] text-emerald-600 mt-1 font-medium flex items-center gap-1">
                           <span>↑ 18.2%</span>
                           <span className="text-muted-foreground">o‘tgan oyga nisbatan</span>
                        </p>
                     </div>

                     {/* Stat 2 */}
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground mb-3">
                           <span className="text-xs font-semibold uppercase tracking-wider">Faol Ijaralar</span>
                           <Package className="h-4 w-4 text-blue-500" />
                        </div>
                        <div className="text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           12 ta ijara
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                           3 ta qaytarilishi kutilmoqda
                        </p>
                     </div>

                     {/* Stat 3 */}
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground mb-3">
                           <span className="text-xs font-semibold uppercase tracking-wider">Mahsulotlar</span>
                           <Store className="h-4 w-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           18 xil buyum
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                           Hammasi ijaraga tayyor
                        </p>
                     </div>

                     {/* Stat 4 */}
                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground mb-3">
                           <span className="text-xs font-semibold uppercase tracking-wider">Foydalanuvchilar</span>
                           <Users className="h-4 w-4 text-purple-500" />
                        </div>
                        <div className="text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           8 ta akkaunt
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                           {adminEmails.length} ta admin tayinlangan
                        </p>
                     </div>
                  </div>

                  {/* Quick Activity Box */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
                     <h3 className="font-bold text-sm text-foreground">
                        Oxirgi Harakatlar va Ijara Holati
                     </h3>
                     <div className="space-y-2 text-xs">
                        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-between">
                           <div className="flex items-center gap-2.5">
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              <span>Sony FX3 Cinema Camera — 3 kunlik ijaraga olindi</span>
                           </div>
                           <span className="text-[11px] font-mono text-muted-foreground">Bugun, 14:20</span>
                        </div>
                        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-between">
                           <div className="flex items-center gap-2.5">
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              <span>DJI Ronin RS3 Pro Gimbal — Qaytarildi va qabul qilindi</span>
                           </div>
                           <span className="text-[11px] font-mono text-muted-foreground">Kecha, 18:45</span>
                        </div>
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: RENTALS & PRODUCTS */}
            {/* ============================================================ */}
            {activeTab === 'rentals' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <div>
                           <h3 className="font-bold text-sm text-foreground">
                              Faol Ijaralar va Buyurtmalar
                           </h3>
                           <p className="text-xs text-muted-foreground">
                              Platformadagi barcha joriy arenda jarayonlari.
                           </p>
                        </div>
                        <Link
                           href="/rentals"
                           className="text-xs text-[#E3B04B] font-semibold hover:underline flex items-center gap-1"
                        >
                           <span>To‘liq katalog</span>
                           <ExternalLink className="h-3 w-3" />
                        </Link>
                     </div>

                     <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left min-w-[540px]">
                           <thead>
                              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-muted-foreground uppercase text-[10px] tracking-wider">
                                 <th className="py-2.5 px-3">Mahsulot</th>
                                 <th className="py-2.5 px-3">Mijoz</th>
                                 <th className="py-2.5 px-3">Ijara muddati</th>
                                 <th className="py-2.5 px-3">Summa</th>
                                 <th className="py-2.5 px-3">Holat</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                              <tr>
                                 <td className="py-3 px-3 font-semibold text-foreground">Sony FX3 Cinema Camera</td>
                                 <td className="py-3 px-3">Fayozbek Yusubjonov</td>
                                 <td className="py-3 px-3 font-mono">3 kun</td>
                                 <td className="py-3 px-3 font-mono font-bold text-foreground">1 350 000 so‘m</td>
                                 <td className="py-3 px-3">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                       Faol ijara
                                    </span>
                                 </td>
                              </tr>
                              <tr>
                                 <td className="py-3 px-3 font-semibold text-foreground">DJI Ronin RS3 Pro Gimbal</td>
                                 <td className="py-3 px-3">Jasur Aliyev</td>
                                 <td className="py-3 px-3 font-mono">2 kun</td>
                                 <td className="py-3 px-3 font-mono font-bold text-foreground">500 000 so‘m</td>
                                 <td className="py-3 px-3">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                       Kutilmoqda
                                    </span>
                                 </td>
                              </tr>
                              <tr>
                                 <td className="py-3 px-3 font-semibold text-foreground">Aputure 300d II Yorug‘lik to‘plami</td>
                                 <td className="py-3 px-3">Sardor Rahim</td>
                                 <td className="py-3 px-3 font-mono">1 kun</td>
                                 <td className="py-3 px-3 font-mono font-bold text-foreground">300 000 so‘m</td>
                                 <td className="py-3 px-3">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300">
                                       Yakunlangan
                                    </span>
                                 </td>
                              </tr>
                           </tbody>
                        </table>
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB 4: USERS LIST */}
            {/* ============================================================ */}
            {activeTab === 'users' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <div>
                           <h3 className="font-bold text-sm text-foreground">
                              Platforma Foydalanuvchilari
                           </h3>
                           <p className="text-xs text-muted-foreground">
                              Barcha ro‘yxatdan o‘tgan akkauntlar va ularning huquqlari.
                           </p>
                        </div>
                     </div>

                     <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {usersList.map((u) => {
                           const isThisUserAdmin = adminEmails.includes(u.email) || u.role === 'SUPER_ADMIN'
                           return (
                              <div key={u.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                 <div>
                                    <p className="font-bold text-foreground">{u.name}</p>
                                    <p className="text-[11px] font-mono text-muted-foreground">{u.email}</p>
                                    {u.phone && <p className="text-[11px] text-muted-foreground">{u.phone}</p>}
                                 </div>
                                 <div className="flex items-center gap-2 self-start sm:self-auto">
                                    {u.role === 'SUPER_ADMIN' ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-[#E3B04B] text-black">
                                          SUPER_ADMIN
                                       </span>
                                    ) : isThisUserAdmin ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                          ADMIN
                                       </span>
                                    ) : (
                                       <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                          FOYDALANUVCHI
                                       </span>
                                    )}
                                 </div>
                              </div>
                           )
                        })}
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB 5: NEWS & BLOG POSTS MANAGEMENT */}
            {/* ============================================================ */}
            {activeTab === 'news' && (
               <div className="space-y-6 animate-in fade-in">
                  {/* Top info and action bar */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#E3B04B]/10 to-transparent border border-[#E3B04B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <Newspaper className="h-5 w-5 text-[#E3B04B]" />
                           <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base text-foreground">
                              Sayt Yangiliklari va Foydali Maqolalarni Boshqarish
                           </h2>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                           Ushbu bo‘limda yangi maqola va yangiliklar kiritishingiz mumkin. Kiritilgan yangiliklar zudlik bilan platformaning <b>/blog</b> bo‘limida barcha foydalanuvchilarga ko‘rinadi.
                        </p>
                     </div>
                     <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <button
                           type="button"
                           onClick={fetchNews}
                           className="text-xs text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border bg-background cursor-pointer flex-1 sm:flex-none"
                        >
                           <RefreshCw className={cn('h-3.5 w-3.5', isLoadingNews && 'animate-spin')} />
                           <span>Yangilash</span>
                        </button>
                        <Link
                           href="/blog"
                           target="_blank"
                           className="text-xs font-medium text-foreground hover:text-[#E3B04B] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border bg-background flex-1 sm:flex-none"
                        >
                           <ExternalLink className="h-3.5 w-3.5" />
                           <span>Saytda ko‘rish</span>
                        </Link>
                        <button
                           type="button"
                           onClick={() => setShowAddNewsForm((prev) => !prev)}
                           className="text-xs font-bold bg-[#E3B04B] text-black hover:bg-[#d49f39] flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg shadow-xs cursor-pointer transition-all w-full sm:w-auto"
                        >
                           <PlusCircle className="h-4 w-4" />
                           <span>{showAddNewsForm ? 'Formani yopish' : 'Yangi yangilik kiritish'}</span>
                        </button>
                     </div>
                  </div>

                  {/* Add News Form */}
                  {showAddNewsForm && (
                     <div className="bg-white dark:bg-neutral-900 border border-[#E3B04B]/40 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                           <div className="flex items-center gap-2">
                              <FileText className="h-5 w-5 text-[#E3B04B]" />
                              <h3 className="font-bold text-sm text-foreground">
                                 Yangi Maqola / Yangilik Kiritish
                              </h3>
                           </div>
                           <span className="text-[11px] text-muted-foreground">
                              Barcha maydonlarni to‘ldirib, chop etish tugmasini bosing
                           </span>
                        </div>

                        <form onSubmit={handleCreateNews} className="space-y-4">
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Title */}
                              <div className="md:col-span-2">
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Yangilik sarlavhasi (Title) *
                                 </label>
                                 <input
                                    type="text"
                                    required
                                    placeholder="Masalan: Arenda.uz yangi Sony FX3 va DJI dronlarini ijaraga berishni boshladi"
                                    value={newsTitle}
                                    onChange={(e) => setNewsTitle(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none"
                                 />
                              </div>

                              {/* Category */}
                              <div>
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Kategoriya *
                                 </label>
                                 <div className="space-y-1.5">
                                    <input
                                       type="text"
                                       required
                                       placeholder="Yangiliklar, Aksiyalar, Servis"
                                       value={newsCategory}
                                       onChange={(e) => setNewsCategory(e.target.value)}
                                       className="w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none"
                                    />
                                    <div className="flex gap-1.5 flex-wrap">
                                       {['Yangiliklar', 'Aksiyalar', 'Texnologiya', 'Maslahatlar', 'Ijara qoidalari'].map((cat) => (
                                          <button
                                             key={cat}
                                             type="button"
                                             onClick={() => setNewsCategory(cat)}
                                             className="text-[10px] px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 hover:bg-[#E3B04B]/20 hover:text-[#E3B04B] transition-colors cursor-pointer"
                                          >
                                             {cat}
                                          </button>
                                       ))}
                                    </div>
                                 </div>
                              </div>

                              {/* Author */}
                              <div>
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Muallif (Author)
                                 </label>
                                 <input
                                    type="text"
                                    placeholder="Arenda.uz Tahririyati"
                                    value={newsAuthor}
                                    onChange={(e) => setNewsAuthor(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none"
                                 />
                              </div>

                              {/* Image URL with presets */}
                              <div className="md:col-span-2">
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Muqova rasm URL manzili (Image URL)
                                 </label>
                                 <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                                    <input
                                       type="url"
                                       placeholder="https://images.unsplash.com/..."
                                       value={newsImage}
                                       onChange={(e) => setNewsImage(e.target.value)}
                                       className="flex-1 w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none"
                                    />
                                    {newsImage && (
                                       <div className="w-16 h-10 rounded overflow-hidden border shrink-0 bg-neutral-100">
                                          <img src={newsImage} alt="Muqova" className="w-full h-full object-cover" />
                                       </div>
                                    )}
                                 </div>
                                 <div className="flex gap-2 mt-1.5 flex-wrap items-center text-[11px] text-muted-foreground">
                                    <span>Tezkor namunalar:</span>
                                    <button
                                       type="button"
                                       onClick={() => setNewsImage('https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80')}
                                       className="text-[10px] underline hover:text-[#E3B04B] cursor-pointer"
                                    >
                                       Foto/Video kamera
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => setNewsImage('https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80')}
                                       className="text-[10px] underline hover:text-[#E3B04B] cursor-pointer"
                                    >
                                       Gadjet & Texnika
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => setNewsImage('https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80')}
                                       className="text-[10px] underline hover:text-[#E3B04B] cursor-pointer"
                                    >
                                       Statistika & Biznes
                                    </button>
                                 </div>
                              </div>

                              {/* Short Description */}
                              <div className="md:col-span-2">
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Qisqacha tavsif (Description / Announce) *
                                 </label>
                                 <textarea
                                    required
                                    rows={2}
                                    placeholder="Maqolaning qisqacha mazmuni — blog kartochkalarida ko‘rinadigan matn"
                                    value={newsDescription}
                                    onChange={(e) => setNewsDescription(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none leading-relaxed"
                                 />
                              </div>

                              {/* Full Content */}
                              <div className="md:col-span-2">
                                 <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Maqola to‘liq matni (Content / Markdown qo‘llab-quvvatlanadi)
                                 </label>
                                 <textarea
                                    rows={5}
                                    placeholder="Maqola to‘liq matni. Masalan:

### Asosiy yangiliklar
1. Yangi mahsulotlar qo‘shildi
2. Kafolat muddati oshirildi..."
                                    value={newsContent}
                                    onChange={(e) => setNewsContent(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-background text-foreground border rounded-lg text-sm focus:border-[#E3B04B] focus:ring-1 focus:ring-[#E3B04B] focus:outline-none font-mono text-xs leading-relaxed"
                                 />
                              </div>
                           </div>

                           <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                              <button
                                 type="button"
                                 onClick={() => setShowAddNewsForm(false)}
                                 className="px-4 py-2 text-xs font-semibold rounded-lg border hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted-foreground cursor-pointer transition-colors"
                              >
                                 Bekor qilish
                              </button>
                              <button
                                 type="submit"
                                 disabled={isSubmittingNews}
                                 className="px-5 py-2 text-xs font-bold rounded-lg bg-[#E3B04B] text-black hover:bg-[#d49f39] transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                              >
                                 {isSubmittingNews ? (
                                    <>
                                       <Loader2 className="h-4 w-4 animate-spin" />
                                       <span>Chop etilmoqda...</span>
                                    </>
                                 ) : (
                                    <>
                                       <Check className="h-4 w-4" />
                                       <span>Yangilikni Chop Etish</span>
                                    </>
                                 )}
                              </button>
                           </div>
                        </form>
                     </div>
                  )}

                  {/* News Posts List */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                        <div className="flex items-center gap-2">
                           <h3 className="font-bold text-sm text-foreground">
                              Mavjud Yangiliklar va Maqolalar
                           </h3>
                           <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E3B04B]/15 text-[#E3B04B]">
                              {newsList.length} ta maqola
                           </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                           O‘chirilgan yangilik /blog sahifasidan ham avtomatik o‘chadi
                        </span>
                     </div>

                     {isLoadingNews ? (
                        <div className="py-12 flex flex-col items-center justify-center text-muted-foreground gap-2">
                           <Loader2 className="h-6 w-6 animate-spin text-[#E3B04B]" />
                           <p className="text-xs">Yangiliklar yuklanmoqda...</p>
                        </div>
                     ) : newsList.length === 0 ? (
                        <div className="py-12 text-center text-muted-foreground space-y-3">
                           <Newspaper className="h-10 w-10 mx-auto text-neutral-300 dark:text-neutral-700" />
                           <p className="text-sm font-medium">Hozircha yangiliklar kiritilmagan</p>
                           <button
                              type="button"
                              onClick={() => setShowAddNewsForm(true)}
                              className="text-xs font-bold px-4 py-2 rounded-lg bg-[#E3B04B] text-black hover:bg-[#d49f39] transition-all cursor-pointer"
                           >
                              + Birinchi yangilikni kiritish
                           </button>
                        </div>
                     ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           {newsList.map((item) => (
                              <div
                                 key={item.slug}
                                 className="flex flex-col sm:flex-row gap-4 p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-[#E3B04B]/50 transition-all bg-neutral-50/50 dark:bg-neutral-800/40"
                              >
                                 <div className="w-full sm:w-36 h-28 rounded-lg overflow-hidden shrink-0 bg-neutral-200 relative">
                                    <img
                                       src={item.image}
                                       alt={item.title}
                                       className="w-full h-full object-cover"
                                       onError={(e) => {
                                          ;(e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80'
                                       }}
                                    />
                                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white backdrop-blur-xs">
                                       {item.categories?.[0] || 'Yangilik'}
                                    </span>
                                 </div>

                                 <div className="flex-1 flex flex-col justify-between min-w-0 space-y-2">
                                    <div>
                                       <h4 className="font-bold text-xs sm:text-sm text-foreground line-clamp-2 leading-snug hover:text-[#E3B04B] transition-colors">
                                          {item.title}
                                       </h4>
                                       <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                                          {item.description}
                                       </p>
                                    </div>

                                    <div className="flex items-center justify-between pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60 text-[11px] text-muted-foreground">
                                       <span>{item.author?.name || 'Admin'}</span>
                                       <div className="flex items-center gap-1.5">
                                          <Link
                                             href={'/blog/' + item.slug}
                                             target="_blank"
                                             className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded text-foreground transition-colors"
                                             title="Saytda ko‘rish"
                                          >
                                             <ExternalLink className="h-3.5 w-3.5" />
                                          </Link>
                                          <button
                                             type="button"
                                             disabled={deletingNewsSlug === item.slug}
                                             onClick={() => handleDeleteNews(item.slug)}
                                             className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 rounded text-muted-foreground transition-colors cursor-pointer disabled:opacity-50"
                                             title="O‘chirish"
                                          >
                                             {deletingNewsSlug === item.slug ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                             ) : (
                                                <Trash2 className="h-3.5 w-3.5" />
                                             )}
                                          </button>
                                       </div>
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </div>
            )}
         </main>
      </div>
   )
}
