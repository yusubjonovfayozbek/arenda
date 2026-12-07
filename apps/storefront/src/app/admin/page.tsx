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
   Search,
   Filter,
   Sparkles,
   DollarSign,
   Layers,
   Tag,
   Box,
   Award,
   FolderPlus,
   X,
} from 'lucide-react'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/currency'

export default function AdminDashboardPage() {
   const router = useRouter()
   const { authenticated, userName, userEmail, isAdmin, isSuperAdmin, isLoadingAuth } = useAuthenticated()

   const [isQuickLoggingIn, setIsQuickLoggingIn] = useState(false)
   const [loginFormLogin, setLoginFormLogin] = useState('admin')
   const [loginFormPassword, setLoginFormPassword] = useState('')
   const [loginError, setLoginError] = useState<string | null>(null)

   // First-run admin password setup status
   const [adminSetupStatus, setAdminSetupStatus] = useState<{
      loading: boolean
      configured: boolean
      usesEnv: boolean
   }>({ loading: true, configured: true, usesEnv: false })
   const [setupPassword, setSetupPassword] = useState('')
   const [setupConfirmPassword, setSetupConfirmPassword] = useState('')
   const [isSettingUpAdmin, setIsSettingUpAdmin] = useState(false)

   useEffect(() => {
      if (isLoadingAuth || isAdmin || isSuperAdmin) return
      let cancelled = false
      setAdminSetupStatus((prev) => ({ ...prev, loading: true }))
      fetch('/api/auth/admin-setup', { cache: 'no-store' })
         .then((r) => (r.ok ? r.json() : null))
         .then((data) => {
            if (cancelled) return
            if (data && typeof data.configured === 'boolean') {
               setAdminSetupStatus({
                  loading: false,
                  configured: data.configured,
                  usesEnv: Boolean(data.usesEnv),
               })
            } else {
               setAdminSetupStatus({ loading: false, configured: true, usesEnv: false })
            }
         })
         .catch(() => {
            if (!cancelled) {
               setAdminSetupStatus({ loading: false, configured: true, usesEnv: false })
            }
         })
      return () => {
         cancelled = true
      }
   }, [isLoadingAuth, isAdmin, isSuperAdmin])

   async function handleAdminSetup(e: React.FormEvent) {
      e.preventDefault()
      setLoginError(null)
      if (setupPassword.length < 8) {
         setLoginError('Admin paroli kamida 8 ta belgidan iborat bo‘lishi kerak.')
         return
      }
      if (setupPassword !== setupConfirmPassword) {
         setLoginError('Parollar bir-biriga mos kelmadi.')
         return
      }

      setIsSettingUpAdmin(true)
      try {
         const res = await fetch('/api/auth/admin-setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: setupPassword }),
         })
         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Admin parolini o‘rnatishda xatolik yuz berdi')
         }

         if (typeof window !== 'undefined') {
            localStorage.setItem('logged_in', 'true')
            if (data.user?.name) localStorage.setItem('user_name', data.user.name)
            if (data.user?.email) localStorage.setItem('user_email', data.user.email)
            if (data.user?.role) localStorage.setItem('user_role', data.user.role)
            localStorage.setItem('is_admin', 'true')
            localStorage.setItem('is_super_admin', 'true')
            window.dispatchEvent(new Event('auth-change'))
         }

         setSetupPassword('')
         setSetupConfirmPassword('')
         toast.success('Bosh administrator paroli o‘rnatildi va tizimga kirildi!')
         router.refresh()
      } catch (err: any) {
         setLoginError(err?.message || 'Admin parolini o‘rnatishda xatolik yuz berdi')
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSettingUpAdmin(false)
      }
   }

   async function handleAdminLogin(e: React.FormEvent) {
      e.preventDefault()
      setLoginError(null)
      const targetLogin = loginFormLogin.trim()
      if (!targetLogin || !loginFormPassword) {
         setLoginError('Login va parolni kiriting.')
         return
      }

      setIsQuickLoggingIn(true)
      try {
         const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               login: targetLogin,
               password: loginFormPassword,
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
            if (data.user?.role) localStorage.setItem('user_role', data.user.role)
            localStorage.setItem('is_admin', data.user?.isAdmin ? 'true' : 'false')
            localStorage.setItem('is_super_admin', data.user?.isSuperAdmin ? 'true' : 'false')
            window.dispatchEvent(new Event('auth-change'))
         }

         setLoginFormPassword('')
         toast.success('Administrator sifatida muvaffaqiyatli kirdingiz!')
         router.refresh()
      } catch (err: any) {
         setLoginError(err?.message || 'Kirishda xatolik yuz berdi')
         toast.error(err?.message || 'Kirishda xatolik yuz berdi')
      } finally {
         setIsQuickLoggingIn(false)
      }
   }

   const [activeTab, setActiveTab] = useState<'products' | 'sellers' | 'categories' | 'brands' | 'rentals' | 'permissions' | 'overview' | 'users' | 'news'>('products')
   const [adminEmails, setAdminEmails] = useState<string[]>([])
   const [newEmail, setNewEmail] = useState('')
   const [isLoadingEmails, setIsLoadingEmails] = useState(false)
   const [isAddingEmail, setIsAddingEmail] = useState(false)
   const [removingEmail, setRemovingEmail] = useState<string | null>(null)
   const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

   // Sellers & Marketplace Settings state
   const [sellersList, setSellersList] = useState<any[]>([])
   const [sellerCounts, setSellerCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, suspended: 0 })
   const [sellerFilter, setSellerFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'>('ALL')
   const [isLoadingSellers, setIsLoadingSellers] = useState(false)
   const [reviewingSellerId, setReviewingSellerId] = useState<string | null>(null)
   const [rejectTargetId, setRejectTargetId] = useState<string | null>(null)
   const [rejectReasonText, setRejectReasonText] = useState('')
   const [sellerCommissionDrafts, setSellerCommissionDrafts] = useState<Record<string, string>>({})
   const [marketplaceSettings, setMarketplaceSettings] = useState<{ defaultCommissionRate: number; autoApproveProducts: boolean }>({
      defaultCommissionRate: 10,
      autoApproveProducts: true,
   })
   const [savingSettings, setSavingSettings] = useState(false)

   // Products state
   const [productsList, setProductsList] = useState<any[]>([])
   const [categoriesList, setCategoriesList] = useState<any[]>([])
   const [brandsList, setBrandsList] = useState<any[]>([])
   const [isLoadingProducts, setIsLoadingProducts] = useState(false)
   const [isSubmittingProduct, setIsSubmittingProduct] = useState(false)
   const [showAddProductForm, setShowAddProductForm] = useState(false)
   const [productSearch, setProductSearch] = useState('')
   const [productCategoryFilter, setProductCategoryFilter] = useState('all')
   const [deletingProductId, setDeletingProductId] = useState<string | null>(null)

   // Category management state
   const [isLoadingCategories, setIsLoadingCategories] = useState(false)
   const [isSubmittingCat, setIsSubmittingCat] = useState(false)
   const [deletingCatId, setDeletingCatId] = useState<string | null>(null)
   const [newCatTitle, setNewCatTitle] = useState('')
   const [newCatDesc, setNewCatDesc] = useState('')
   const [showAddCatModal, setShowAddCatModal] = useState(false)

   // Brand management state
   const [isLoadingBrands, setIsLoadingBrands] = useState(false)
   const [isSubmittingBrand, setIsSubmittingBrand] = useState(false)
   const [deletingBrandId, setDeletingBrandId] = useState<string | null>(null)
   const [newBrandTitle, setNewBrandTitle] = useState('')
   const [newBrandDesc, setNewBrandDesc] = useState('')
   const [newBrandLogo, setNewBrandLogo] = useState('https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png')
   const [showAddBrandModal, setShowAddBrandModal] = useState(false)

   // Product form fields
   const [prodTitle, setProdTitle] = useState('')
   const [prodPrice, setProdPrice] = useState('')
   const [prodDeposit, setProdDeposit] = useState('')
   const [prodDiscount, setProdDiscount] = useState('0')
   const [prodStock, setProdStock] = useState('1')
   const [prodBrandId, setProdBrandId] = useState('brand_bkid')
   const [prodCategoryId, setProdCategoryId] = useState('cat_electronics')
   const [prodDescription, setProdDescription] = useState('')
   const [prodImage, setProdImage] = useState('https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80')
   const [prodIsFeatured, setProdIsFeatured] = useState(false)
   const [prodIsAvailable, setProdIsAvailable] = useState(true)

   // Rentals state
   const [rentalsList, setRentalsList] = useState<any[]>([])
   const [isLoadingRentals, setIsLoadingRentals] = useState(false)
   const [rentalsError, setRentalsError] = useState<string | null>(null)
   const [confirmingPaymentId, setConfirmingPaymentId] = useState<string | null>(null)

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
      fetchProducts()
      fetchSellers()
      fetchCategories()
      fetchBrands()
      fetchRentals()
      fetchAdminEmails()
      fetchUsers()
      fetchNews()
   }, [])

   async function fetchSellers() {
      try {
         setIsLoadingSellers(true)
         const res = await fetch('/api/admin/sellers', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setSellersList(data.sellers || [])
            if (data.counts) setSellerCounts(data.counts)
            if (data.settings) setMarketplaceSettings(data.settings)
            const drafts: Record<string, string> = {}
            for (const s of data.sellers || []) {
               drafts[s.id] = String(s.commissionRate ?? 10)
            }
            setSellerCommissionDrafts(drafts)
         }
      } catch (err) {
         console.error('Failed to load sellers:', err)
      } finally {
         setIsLoadingSellers(false)
      }
   }

   async function handleReviewSeller(
      sellerId: string,
      status: 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'PENDING',
      rejectionReason?: string,
      commissionRate?: number
   ) {
      try {
         setReviewingSellerId(sellerId)
         const res = await fetch('/api/admin/sellers', {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
               sellerId,
               status,
               rejectionReason,
               commissionRate,
            }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'Ijarachi holatini yangilab bo‘lmadi')
         }
         toast.success(data.message || 'Ijarachi holati yangilandi')
         setRejectTargetId(null)
         setRejectReasonText('')
         await Promise.all([fetchSellers(), fetchUsers()])
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setReviewingSellerId(null)
      }
   }

   async function handleSavePlatformSettings(e: React.FormEvent) {
      e.preventDefault()
      try {
         setSavingSettings(true)
         const res = await fetch('/api/admin/settings', {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify(marketplaceSettings),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'Sozlamalarni saqlab bo‘lmadi')
         }
         if (data.settings) setMarketplaceSettings(data.settings)
         toast.success('Platforma komissiyasi va moderatsiya sozlamalari saqlandi!')
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setSavingSettings(false)
      }
   }

   async function handleModerateProduct(prod: any, moderationStatus: 'APPROVED' | 'REJECTED') {
      try {
         const res = await fetch('/api/admin/products', {
            method: 'PUT',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
               id: prod.id,
               moderationStatus,
               isAvailable: moderationStatus === 'APPROVED',
            }),
         })
         if (!res.ok) {
            throw new Error('Moderatsiya holatini saqlab bo‘lmadi')
         }
         toast.success(
            moderationStatus === 'APPROVED'
               ? `"${prod.title}" saytda ko‘rinishga tasdiqlandi`
               : `"${prod.title}" moderatsiyadan rad etildi`
         )
         await fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      }
   }

   async function handleUpdateRentalAdmin(rentalId: string, payload: Record<string, any>) {
      try {
         setConfirmingPaymentId(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify(payload),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'Buyurtmani yangilab bo‘lmadi')
         }
         toast.success('Buyurtma holati yangilandi')
         await fetchRentals()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setConfirmingPaymentId(null)
      }
   }

   async function fetchProducts() {
      try {
         setIsLoadingProducts(true)
         const res = await fetch('/api/admin/products', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setProductsList(data.products || [])
            setCategoriesList(data.categories || [])
            setBrandsList(data.brands || [])
            if (data.categories?.length && (!prodCategoryId || prodCategoryId === 'cat_electronics')) {
               setProdCategoryId(data.categories[0].id)
            }
            if (data.brands?.length && (!prodBrandId || prodBrandId === 'brand_bkid')) {
               setProdBrandId(data.brands[0].id)
            }
         }
      } catch (err) {
         console.error('Failed to load products:', err)
      } finally {
         setIsLoadingProducts(false)
      }
   }

   async function fetchCategories() {
      try {
         setIsLoadingCategories(true)
         const res = await fetch('/api/admin/categories', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setCategoriesList(data.categories || [])
         }
      } catch (err) {
         console.error('Failed to load categories:', err)
      } finally {
         setIsLoadingCategories(false)
      }
   }

   async function fetchBrands() {
      try {
         setIsLoadingBrands(true)
         const res = await fetch('/api/admin/brands', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setBrandsList(data.brands || [])
         }
      } catch (err) {
         console.error('Failed to load brands:', err)
      } finally {
         setIsLoadingBrands(false)
      }
   }

   async function handleCreateCategory(e?: React.FormEvent) {
      if (e) e.preventDefault()
      if (!newCatTitle.trim()) {
         toast.error('Kategoriya nomini kiriting')
         return
      }

      try {
         setIsSubmittingCat(true)
         const res = await fetch('/api/admin/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               title: newCatTitle.trim(),
               description: newCatDesc.trim(),
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Kategoriya kiritishda xatolik')
         }

         toast.success(data.message || 'Kategoriya muvaffaqiyatli saqlandi!')
         setNewCatTitle('')
         setNewCatDesc('')
         setShowAddCatModal(false)
         if (data.category?.id) {
            setProdCategoryId(data.category.id)
         }
         fetchCategories()
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingCat(false)
      }
   }

   async function handleDeleteCategory(id: string, title: string) {
      if (!confirm(`"${title}" kategoriyasini o‘chirmoqchimisiz?`)) return

      try {
         setDeletingCatId(id)
         const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'O‘chirishda xatolik')
         }

         toast.success('Kategoriya o‘chirildi')
         fetchCategories()
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setDeletingCatId(null)
      }
   }

   async function handleCreateBrand(e?: React.FormEvent) {
      if (e) e.preventDefault()
      if (!newBrandTitle.trim()) {
         toast.error('Brend nomini kiriting')
         return
      }

      try {
         setIsSubmittingBrand(true)
         const res = await fetch('/api/admin/brands', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               title: newBrandTitle.trim(),
               description: newBrandDesc.trim(),
               logo: newBrandLogo.trim(),
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Brend kiritishda xatolik')
         }

         toast.success(data.message || 'Brend muvaffaqiyatli saqlandi!')
         setNewBrandTitle('')
         setNewBrandDesc('')
         setShowAddBrandModal(false)
         if (data.brand?.id) {
            setProdBrandId(data.brand.id)
         }
         fetchBrands()
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingBrand(false)
      }
   }

   async function handleDeleteBrand(id: string, title: string) {
      if (!confirm(`"${title}" brendini o‘chirmoqchimisiz?`)) return

      try {
         setDeletingBrandId(id)
         const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'O‘chirishda xatolik')
         }

         toast.success('Brend o‘chirildi')
         fetchBrands()
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setDeletingBrandId(null)
      }
   }

   async function fetchRentals() {
      try {
         setIsLoadingRentals(true)
         setRentalsError(null)
         const res = await fetch('/api/rentals', { cache: 'no-store' })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setRentalsError(data.error || 'Arendalar ro‘yxatini yuklab bo‘lmadi.')
            setRentalsList([])
            return
         }
         setRentalsList(Array.isArray(data) ? data : [])
      } catch (err) {
         console.error('Failed to load rentals:', err)
         setRentalsError('Server bilan bog‘lanishda xatolik.')
      } finally {
         setIsLoadingRentals(false)
      }
   }

   async function handleConfirmCashPayment(rentalId: string) {
      try {
         setConfirmingPaymentId(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentStatus: 'PAID' }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'Naqd to‘lovni tasdiqlab bo‘lmadi')
         }
         toast.success('Naqd to‘lov qabul qilindi!')
         await fetchRentals()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setConfirmingPaymentId(null)
      }
   }

   async function handleCreateProduct(e: React.FormEvent) {
      e.preventDefault()
      if (!prodTitle.trim()) {
         toast.error('Mahsulot nomini kiriting')
         return
      }
      if (!prodPrice || isNaN(Number(prodPrice)) || Number(prodPrice) <= 0) {
         toast.error('Haqiqiy kunlik ijara narxini kiriting')
         return
      }

      try {
         setIsSubmittingProduct(true)
         const res = await fetch('/api/admin/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               title: prodTitle.trim(),
               price: Number(prodPrice),
               deposit: prodDeposit ? Number(prodDeposit) : Math.max(20, Math.round(Number(prodPrice) * 0.5)),
               discount: Number(prodDiscount) || 0,
               stock: Number(prodStock) || 1,
               brandId: prodBrandId,
               categoryIds: [prodCategoryId],
               description: prodDescription.trim(),
               images: prodImage.trim() ? [prodImage.trim()] : undefined,
               isFeatured: prodIsFeatured,
               isAvailable: prodIsAvailable,
            }),
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'Mahsulot kiritishda xatolik')
         }

         toast.success(data.message || 'Mahsulot muvaffaqiyatli saqlandi!')
         setProdTitle('')
         setProdPrice('')
         setProdDeposit('')
         setProdDiscount('0')
         setProdDescription('')
         setProdImage('https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80')
         setProdIsFeatured(false)
         setShowAddProductForm(false)
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingProduct(false)
      }
   }

   async function handleDeleteProduct(id: string, title: string) {
      if (!confirm(`"${title}" mahsulotini o‘chirib tashlamoqchimisiz?`)) return

      try {
         setDeletingProductId(id)
         const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
         })

         const data = await res.json()
         if (!res.ok) {
            throw new Error(data.message || 'O‘chirishda xatolik')
         }

         toast.success('Mahsulot muvaffaqiyatli o‘chirildi')
         fetchProducts()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setDeletingProductId(null)
      }
   }

   async function handleToggleProductAvailability(prod: any) {
      try {
         const res = await fetch('/api/admin/products', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               id: prod.id,
               isAvailable: !prod.isAvailable,
            }),
         })
         if (res.ok) {
            toast.success(prod.isAvailable ? 'Mahsulot "Band" holatiga o‘tkazildi' : 'Mahsulot "Mavjud" holatiga o‘tkazildi')
            fetchProducts()
         }
      } catch (err) {
         toast.error('Holatni o‘zgartirib bo‘lmadi')
      }
   }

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
         const res = await fetch('/api/admin/users', { cache: 'no-store' })
         if (res.ok) {
            const data = await res.json()
            setUsersList(data.users || [])
         }
      } catch {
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
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
      if (typeof window !== 'undefined') {
         localStorage.removeItem('logged_in')
         localStorage.removeItem('user_name')
         localStorage.removeItem('user_email')
         localStorage.removeItem('user_phone')
         localStorage.removeItem('user_image')
         localStorage.removeItem('user_role')
         localStorage.removeItem('is_admin')
         localStorage.removeItem('is_super_admin')
         window.dispatchEvent(new Event('auth-change'))
         router.push('/login')
         router.refresh()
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

               {adminSetupStatus.loading ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                     <Loader2 className="h-5 w-5 animate-spin text-[#E3B04B]" />
                     <span className="text-xs">Admin holati tekshirilmoqda...</span>
                  </div>
               ) : !adminSetupStatus.configured ? (
                  <form
                     onSubmit={handleAdminSetup}
                     className="space-y-3 p-4 rounded-2xl bg-[#1A1A18]/5 dark:bg-white/5 border border-neutral-200 dark:border-neutral-800 text-left"
                  >
                     <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                           <ShieldCheck className="h-3.5 w-3.5 text-[#E3B04B]" />
                           Birinchi martalik sozlash
                        </span>
                        <span className="text-[10px] font-mono uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded font-bold">
                           Parol o‘rnatilmagan
                        </span>
                     </div>
                     <p className="text-xs text-muted-foreground leading-relaxed">
                        Bosh administrator (<span className="font-mono font-semibold text-foreground">admin</span>) hisobi uchun kuchli parol o‘rnating (kamida 8 ta belgi).
                     </p>
                     <div className="space-y-2.5">
                        <div>
                           <label className="text-[11px] font-semibold text-foreground block mb-1">
                              Yangi admin paroli
                           </label>
                           <input
                              type="password"
                              value={setupPassword}
                              onChange={(e) => setSetupPassword(e.target.value)}
                              placeholder="Kamida 8 ta belgi"
                              minLength={8}
                              required
                              autoComplete="new-password"
                              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#E3B04B]"
                           />
                        </div>
                        <div>
                           <label className="text-[11px] font-semibold text-foreground block mb-1">
                              Parolni tasdiqlang
                           </label>
                           <input
                              type="password"
                              value={setupConfirmPassword}
                              onChange={(e) => setSetupConfirmPassword(e.target.value)}
                              placeholder="Parolni qayta kiriting"
                              minLength={8}
                              required
                              autoComplete="new-password"
                              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#E3B04B]"
                           />
                        </div>
                     </div>

                     <button
                        type="submit"
                        disabled={isSettingUpAdmin}
                        className="w-full py-3 px-4 rounded-xl bg-[#1A1A18] hover:bg-[#2A2A26] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-black font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-[0.99] disabled:opacity-50"
                     >
                        {isSettingUpAdmin ? (
                           <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Saqlanmoqda...</span>
                           </>
                        ) : (
                           <>
                              <Crown className="h-4 w-4 text-[#E3B04B]" />
                              <span>Parolni o‘rnatish va kirish</span>
                           </>
                        )}
                     </button>
                  </form>
               ) : (
                  <form
                     onSubmit={handleAdminLogin}
                     className="space-y-3 p-4 rounded-2xl bg-[#1A1A18]/5 dark:bg-white/5 border border-neutral-200 dark:border-neutral-800 text-left"
                  >
                     <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                           <Lock className="h-3.5 w-3.5 text-[#E3B04B]" />
                           Administrator hisobiga kirish
                        </span>
                     </div>
                     <div className="space-y-2.5">
                        <div>
                           <label className="text-[11px] font-semibold text-foreground block mb-1">
                              Login yoki Email
                           </label>
                           <input
                              type="text"
                              value={loginFormLogin}
                              onChange={(e) => setLoginFormLogin(e.target.value)}
                              placeholder="admin"
                              required
                              autoComplete="username"
                              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#E3B04B]"
                           />
                        </div>
                        <div>
                           <label className="text-[11px] font-semibold text-foreground block mb-1">
                              Parol
                           </label>
                           <input
                              type="password"
                              value={loginFormPassword}
                              onChange={(e) => setLoginFormPassword(e.target.value)}
                              placeholder="Parolingizni kiriting"
                              required
                              autoComplete="current-password"
                              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#E3B04B]"
                           />
                        </div>
                     </div>

                     <button
                        type="submit"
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
                              <span>Admin paneliga kirish</span>
                           </>
                        )}
                     </button>
                  </form>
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
                  onClick={() => setActiveTab('products')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'products'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Box className="h-4 w-4" />
                  <span>Mahsulotlar</span>
                  {productsList.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {productsList.length}
                     </span>
                  )}
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('sellers')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'sellers'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Store className="h-4 w-4" />
                  <span>Ijarachilar & Arizalar</span>
                  {sellerCounts.pending > 0 ? (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-red-600 text-white font-bold font-mono tabular-nums">
                        {sellerCounts.pending}
                     </span>
                  ) : sellerCounts.total > 0 ? (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20 font-mono tabular-nums">
                        {sellerCounts.total}
                     </span>
                  ) : null}
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('categories')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'categories'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Tag className="h-4 w-4" />
                  <span>Kategoriyalar</span>
                  {categoriesList.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {categoriesList.length}
                     </span>
                  )}
               </button>

               <button
                  type="button"
                  onClick={() => setActiveTab('brands')}
                  className={cn(
                     'px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0',
                     activeTab === 'brands'
                        ? 'bg-[#E3B04B] text-black shadow-xs font-bold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
               >
                  <Award className="h-4 w-4" />
                  <span>Brendlar</span>
                  {brandsList.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {brandsList.length}
                     </span>
                  )}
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
                  <Layers className="h-4 w-4" />
                  <span>Ijaralar & Buyurtmalar</span>
                  {rentalsList.length > 0 && (
                     <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/20">
                        {rentalsList.length}
                     </span>
                  )}
               </button>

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
            {/* TAB: SELLERS & APPLICATIONS (IJARACHILAR VA ARIZALAR) */}
            {/* ============================================================ */}
            {activeTab === 'sellers' && (
               <div className="space-y-6 animate-in fade-in">
                  {/* Platform Commission & Moderation Settings */}
                  <form
                     onSubmit={handleSavePlatformSettings}
                     className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                     <div className="space-y-1">
                        <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base text-foreground flex items-center gap-2">
                           <DollarSign className="h-4 w-4 text-[#E3B04B]" />
                           Platforma Komissiyasi va Moderatsiya Sozlamalari
                        </h2>
                        <p className="text-xs text-muted-foreground">
                           Yangi ijarachilar uchun standart komissiya foizi hamda mahsulot joylash tartibi.
                        </p>
                     </div>

                     <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                           <label className="text-xs font-medium text-foreground whitespace-nowrap">
                              Komissiya (%):
                           </label>
                           <input
                              type="number"
                              min={0}
                              max={50}
                              step={0.5}
                              value={marketplaceSettings.defaultCommissionRate}
                              onChange={(e) =>
                                 setMarketplaceSettings({
                                    ...marketplaceSettings,
                                    defaultCommissionRate: Number(e.target.value) || 0,
                                 })
                              }
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-background text-xs font-mono tabular-nums"
                           />
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                           <input
                              type="checkbox"
                              checked={marketplaceSettings.autoApproveProducts}
                              onChange={(e) =>
                                 setMarketplaceSettings({
                                    ...marketplaceSettings,
                                    autoApproveProducts: e.target.checked,
                                 })
                              }
                           />
                           <span>Mahsulotlarni avtomatik tasdiqlash</span>
                        </label>

                        <button
                           type="submit"
                           disabled={savingSettings}
                           className="px-4 py-2 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs cursor-pointer disabled:opacity-50"
                        >
                           {savingSettings ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}
                        </button>
                     </div>
                  </form>

                  {/* Filter Chips & Refresh */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                     <div className="flex flex-wrap gap-2">
                        {[
                           { key: 'ALL', label: `Barchasi (${sellerCounts.total})` },
                           { key: 'PENDING', label: `Kutilmoqda (${sellerCounts.pending})` },
                           { key: 'APPROVED', label: `Tasdiqlangan (${sellerCounts.approved})` },
                           { key: 'REJECTED', label: `Rad etilgan (${sellerCounts.rejected})` },
                           { key: 'SUSPENDED', label: `Bloklangan (${sellerCounts.suspended})` },
                        ].map((item) => (
                           <button
                              key={item.key}
                              type="button"
                              onClick={() => setSellerFilter(item.key as any)}
                              className={cn(
                                 'px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors',
                                 sellerFilter === item.key
                                    ? 'bg-foreground text-background border-foreground'
                                    : 'bg-white dark:bg-neutral-900 text-muted-foreground border-neutral-200 dark:border-neutral-800 hover:text-foreground'
                              )}
                           >
                              {item.label}
                           </button>
                        ))}
                     </div>

                     <button
                        type="button"
                        onClick={fetchSellers}
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-background cursor-pointer"
                     >
                        <RefreshCw className={cn('h-3.5 w-3.5', isLoadingSellers && 'animate-spin')} />
                        <span>Yangilash</span>
                     </button>
                  </div>

                  {/* Seller Cards */}
                  <div className="space-y-3">
                     {sellersList
                        .filter((s) => sellerFilter === 'ALL' || s.status === sellerFilter)
                        .map((s) => (
                           <div
                              key={s.id}
                              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-4"
                           >
                              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                                 <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <h3 className="font-bold text-sm sm:text-base text-foreground">
                                          {s.shopName}
                                       </h3>
                                       <span
                                          className={cn(
                                             'text-[10px] font-bold uppercase px-2 py-0.5 rounded',
                                             s.status === 'APPROVED'
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                : s.status === 'PENDING'
                                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                  : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                          )}
                                       >
                                          {s.status === 'PENDING'
                                             ? 'Kutilmoqda'
                                             : s.status === 'APPROVED'
                                               ? 'Tasdiqlangan'
                                               : s.status === 'SUSPENDED'
                                                 ? 'Bloklangan'
                                                 : 'Rad etilgan'}
                                       </span>
                                       <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                                          {s.productCount ?? 0} ta mahsulot
                                       </span>
                                    </div>

                                    <p className="text-xs text-muted-foreground">
                                       Ariza egasi: <span className="font-semibold text-foreground">{s.fullName}</span> ·{' '}
                                       <span className="font-mono">{s.email}</span> ·{' '}
                                       <span className="font-mono tabular-nums">{s.phone}</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                       Hudud: <span className="text-foreground font-medium">{s.region}</span>
                                       {s.address ? ` (${s.address})` : ''} · Yo‘nalish: {s.categoryFocus}
                                       {s.documentId ? ` · Hujjat: ${s.documentId}` : ''}
                                    </p>
                                    {s.bio && (
                                       <p className="text-xs text-foreground/90 bg-neutral-50 dark:bg-neutral-800/50 rounded-lg px-3 py-2 border border-neutral-200 dark:border-neutral-800">
                                          {s.bio}
                                       </p>
                                    )}
                                    {s.rejectionReason && (
                                       <p className="text-xs text-red-600 dark:text-red-400">
                                          Izoh / sabab: {s.rejectionReason}
                                       </p>
                                    )}
                                 </div>

                                 <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                                    <div className="flex items-center gap-1.5 text-xs">
                                       <span className="text-muted-foreground">Komissiya %:</span>
                                       <input
                                          type="number"
                                          min={0}
                                          max={50}
                                          step={0.5}
                                          value={sellerCommissionDrafts[s.id] ?? String(s.commissionRate ?? 10)}
                                          onChange={(e) =>
                                             setSellerCommissionDrafts({
                                                ...sellerCommissionDrafts,
                                                [s.id]: e.target.value,
                                             })
                                          }
                                          className="w-16 px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 bg-background font-mono tabular-nums text-xs"
                                       />
                                       <button
                                          type="button"
                                          disabled={reviewingSellerId === s.id}
                                          onClick={() =>
                                             handleReviewSeller(
                                                s.id,
                                                s.status,
                                                s.rejectionReason || undefined,
                                                Number(sellerCommissionDrafts[s.id] ?? s.commissionRate)
                                             )
                                          }
                                          className="px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-semibold cursor-pointer"
                                       >
                                          Saqlash
                                       </button>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                       {s.status !== 'APPROVED' && (
                                          <button
                                             type="button"
                                             disabled={reviewingSellerId === s.id}
                                             onClick={() =>
                                                handleReviewSeller(
                                                   s.id,
                                                   'APPROVED',
                                                   undefined,
                                                   Number(sellerCommissionDrafts[s.id] ?? s.commissionRate)
                                                )
                                             }
                                             className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                                          >
                                             Tasdiqlash
                                          </button>
                                       )}

                                       {s.status !== 'REJECTED' && (
                                          <button
                                             type="button"
                                             disabled={reviewingSellerId === s.id}
                                             onClick={() => {
                                                setRejectTargetId(s.id)
                                                setRejectReasonText(s.rejectionReason || '')
                                             }}
                                             className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold cursor-pointer"
                                          >
                                             Rad etish
                                          </button>
                                       )}

                                       {s.status === 'APPROVED' && (
                                          <button
                                             type="button"
                                             disabled={reviewingSellerId === s.id}
                                             onClick={() =>
                                                handleReviewSeller(s.id, 'SUSPENDED', 'Admin tomonidan vaqtincha bloklandi')
                                             }
                                             className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-semibold cursor-pointer"
                                          >
                                             Bloklash
                                          </button>
                                       )}
                                    </div>
                                 </div>
                              </div>

                              {rejectTargetId === s.id && (
                                 <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row gap-2">
                                    <input
                                       type="text"
                                       placeholder="Rad etish sababini yozing (foydalanuvchiga ko‘rinadi)..."
                                       value={rejectReasonText}
                                       onChange={(e) => setRejectReasonText(e.target.value)}
                                       className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-background text-xs"
                                    />
                                    <button
                                       type="button"
                                       onClick={() =>
                                          handleReviewSeller(
                                             s.id,
                                             'REJECTED',
                                             rejectReasonText || 'Ma’lumotlar talabga javob bermadi'
                                          )
                                       }
                                       className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                       Rad etishni tasdiqlash
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => setRejectTargetId(null)}
                                       className="px-3 py-2 rounded-lg border text-xs cursor-pointer"
                                    >
                                       Bekor
                                    </button>
                                 </div>
                              )}
                           </div>
                        ))}

                     {sellersList.filter((s) => sellerFilter === 'ALL' || s.status === sellerFilter).length === 0 && (
                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center text-xs text-muted-foreground">
                           Ushbu filtr bo‘yicha ijarachi yoki ariza topilmadi.
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: OVERVIEW STATS (DINAMIK HAQIQIY KO‘RSATKICHLAR) */}
            {/* ============================================================ */}
            {activeTab === 'overview' && (() => {
               const totalRevenue = rentalsList
                  .filter((r) => r.status !== 'CANCELLED')
                  .reduce((sum, r) => sum + Math.max(0, Number(r.totalAmount || 0) - Number(r.deposit || 0)), 0)
               const totalCommission = rentalsList
                  .filter((r) => r.status !== 'CANCELLED')
                  .reduce((sum, r) => sum + Number(r.commissionAmount || 0), 0)
               const activeRentalsCount = rentalsList.filter((r) => r.status === 'ACTIVE').length
               const pendingRentalsCount = rentalsList.filter((r) => r.status === 'PENDING').length
               const availableProductsCount = productsList.filter((p) => p.isAvailable).length

               return (
                  <div className="space-y-6 animate-in fade-in">
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                           <div className="flex items-center justify-between text-muted-foreground mb-3">
                              <span className="text-xs font-semibold uppercase tracking-wider">Jami Ijara Aylanmasi</span>
                              <CreditCard className="h-4 w-4 text-[#E3B04B]" />
                           </div>
                           <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                              {formatPrice(totalRevenue)}
                           </div>
                           <p className="text-[11px] text-muted-foreground mt-1 font-mono tabular-nums">
                              Platforma komissiyasi: {formatPrice(totalCommission)}
                           </p>
                        </div>

                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                           <div className="flex items-center justify-between text-muted-foreground mb-3">
                              <span className="text-xs font-semibold uppercase tracking-wider">Buyurtmalar</span>
                              <Package className="h-4 w-4 text-blue-500" />
                           </div>
                           <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                              {rentalsList.length} ta ijara
                           </div>
                           <p className="text-[11px] text-muted-foreground mt-1">
                              {activeRentalsCount} ta faol · {pendingRentalsCount} ta kutilmoqda
                           </p>
                        </div>

                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                           <div className="flex items-center justify-between text-muted-foreground mb-3">
                              <span className="text-xs font-semibold uppercase tracking-wider">Mahsulotlar</span>
                              <Store className="h-4 w-4 text-emerald-500" />
                           </div>
                           <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                              {productsList.length} xil buyum
                           </div>
                           <p className="text-[11px] text-muted-foreground mt-1">
                              {availableProductsCount} tasi ijaraga tayyor
                           </p>
                        </div>

                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs">
                           <div className="flex items-center justify-between text-muted-foreground mb-3">
                              <span className="text-xs font-semibold uppercase tracking-wider">Foydalanuvchi & Ijarachi</span>
                              <Users className="h-4 w-4 text-purple-500" />
                           </div>
                           <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                              {usersList.length} ta akkaunt
                           </div>
                           <p className="text-[11px] text-muted-foreground mt-1">
                              {sellerCounts.approved} ta ijarachi · {sellerCounts.pending} ta ariza
                           </p>
                        </div>
                     </div>

                     <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
                        <h3 className="font-bold text-sm text-foreground">
                           Oxirgi Buyurtmalar va Harakatlar
                        </h3>
                        {rentalsList.length === 0 ? (
                           <p className="text-xs text-muted-foreground py-3">
                              Hozircha platformada qayd etilgan buyurtmalar yo‘q.
                           </p>
                        ) : (
                           <div className="space-y-2 text-xs">
                              {rentalsList.slice(0, 5).map((r) => (
                                 <div key={r.id} className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                       <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                                       <span>
                                          <b>{r.productTitle}</b> — {r.customerName} ({r.days} kun · {r.status})
                                       </span>
                                    </div>
                                    <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                                       {r.startDate} → {r.endDate}
                                    </span>
                                 </div>
                              ))}
                           </div>
                        )}
                     </div>
                  </div>
               )
            })()}

            {/* ============================================================ */}
            {/* TAB: PRODUCTS MANAGEMENT (MAHSULOTLARNI KIRITISH VA BOSHQARISH) */}
            {/* ============================================================ */}
            {activeTab === 'products' && (
               <div className="space-y-6 animate-in fade-in">
                  {/* Top Header Card */}
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#E3B04B]/10 to-transparent border border-[#E3B04B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <Box className="h-5 w-5 text-[#E3B04B]" />
                           <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base sm:text-lg text-foreground">
                              Ijara Mahsulotlarini Kiritish va Boshqarish
                           </h2>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                           Ushbu bo‘limda yangi arenda mahsulotlarini kiritishingiz, narx va zaloglarini belgilashingiz hamda mavjudligini boshqarishingiz mumkin. Kiritilgan mahsulotlar <b>bosh sahifada</b> va <b>katalogda</b> darhol ko‘rinadi hamda diskda doimiy saqlanadi.
                        </p>
                     </div>
                     <div className="flex flex-wrap items-center gap-2">
                        <button
                           type="button"
                           onClick={() => setActiveTab('categories')}
                           className="py-2.5 px-3.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white/80 dark:bg-neutral-800 text-foreground font-semibold text-xs transition-all flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-700 cursor-pointer shadow-xs shrink-0"
                        >
                           <Tag className="h-3.5 w-3.5 text-[#E3B04B]" />
                           <span>Kategoriyalar ({categoriesList.length})</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => setActiveTab('brands')}
                           className="py-2.5 px-3.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white/80 dark:bg-neutral-800 text-foreground font-semibold text-xs transition-all flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-700 cursor-pointer shadow-xs shrink-0"
                        >
                           <Award className="h-3.5 w-3.5 text-[#E3B04B]" />
                           <span>Brendlar ({brandsList.length})</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => setShowAddProductForm(!showAddProductForm)}
                           className="py-2.5 px-4 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-95 shrink-0"
                        >
                           <PlusCircle className="h-4 w-4" />
                           <span>{showAddProductForm ? 'Formani yopish' : '+ Yangi mahsulot kiritish'}</span>
                        </button>
                     </div>
                  </div>

                  {/* Add Product Form (Collapsible) */}
                  {showAddProductForm && (
                     <div className="bg-white dark:bg-neutral-900 border border-[#E3B04B]/40 rounded-2xl p-5 sm:p-6 shadow-md space-y-5 animate-in slide-in-from-top-4 duration-200">
                        <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                           <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-[#E3B04B]" />
                              <h3 className="font-bold text-sm text-foreground">
                                 Yangi Ijara Mahsulotini Qo‘shish
                              </h3>
                           </div>
                           <span className="text-[11px] text-muted-foreground font-mono">
                              * Ma'lumotlar bazada doimiy saqlanadi
                           </span>
                        </div>

                        <form onSubmit={handleCreateProduct} className="space-y-4">
                           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {/* Title */}
                              <div className="sm:col-span-2 space-y-1.5">
                                 <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Mahsulot nomi *
                                 </label>
                                 <input
                                    type="text"
                                    required
                                    value={prodTitle}
                                    onChange={(e) => setProdTitle(e.target.value)}
                                    placeholder="Masalan: Sony FX3 Cinema Camera 4K"
                                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 />
                              </div>

                              {/* Brand */}
                              <div className="space-y-1.5">
                                 <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                       Brend / Ishlab chiqaruvchi
                                    </label>
                                    <button
                                       type="button"
                                       onClick={() => setShowAddBrandModal(true)}
                                       className="text-[10px] text-[#E3B04B] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                       <PlusCircle className="h-3 w-3" />
                                       <span>+ Yangi brend</span>
                                    </button>
                                 </div>
                                 <select
                                    value={prodBrandId}
                                    onChange={(e) => setProdBrandId(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 >
                                    {brandsList.map((b) => (
                                       <option key={b.id} value={b.id}>{b.title}</option>
                                    ))}
                                 </select>
                              </div>

                              {/* Price */}
                              <div className="space-y-1.5">
                                 <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Kunlik narx (so‘m / kun) *
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-muted-foreground text-[11px] font-medium">so‘m</span>
                                    <input
                                       type="number"
                                       required
                                       step="1000"
                                       min="1000"
                                       value={prodPrice}
                                       onChange={(e) => {
                                          setProdPrice(e.target.value)
                                          if (!prodDeposit && e.target.value) {
                                             setProdDeposit(String(Math.round(Number(e.target.value) * 0.5)))
                                          }
                                       }}
                                       placeholder="150 000"
                                       className="w-full pl-12 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                    />
                                 </div>
                              </div>

                              {/* Deposit */}
                              <div className="space-y-1.5">
                                 <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Garov (Zalog) summasi (so‘m)
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-muted-foreground text-[11px] font-medium">so‘m</span>
                                    <input
                                       type="number"
                                       step="1000"
                                       value={prodDeposit}
                                       onChange={(e) => setProdDeposit(e.target.value)}
                                       placeholder="75 000"
                                       className="w-full pl-12 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                    />
                                 </div>
                              </div>

                              {/* Stock */}
                              <div className="space-y-1.5">
                                 <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Zaxira soni (Mavjud dona)
                                 </label>
                                 <input
                                    type="number"
                                    min="1"
                                    value={prodStock}
                                    onChange={(e) => setProdStock(e.target.value)}
                                    placeholder="5"
                                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 />
                              </div>

                              {/* Category */}
                              <div className="sm:col-span-2 space-y-1.5">
                                 <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                       Kategoriya
                                    </label>
                                    <button
                                       type="button"
                                       onClick={() => setShowAddCatModal(true)}
                                       className="text-[10px] text-[#E3B04B] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                       <PlusCircle className="h-3 w-3" />
                                       <span>+ Yangi kategoriya</span>
                                    </button>
                                 </div>
                                 <select
                                    value={prodCategoryId}
                                    onChange={(e) => setProdCategoryId(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 >
                                    {categoriesList.map((c) => (
                                       <option key={c.id} value={c.id}>{c.title} — {c.description || ''}</option>
                                    ))}
                                 </select>
                              </div>

                              {/* Discount */}
                              <div className="space-y-1.5">
                                 <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Chegirma (so‘m / kun)
                                 </label>
                                 <input
                                    type="number"
                                    step="1000"
                                    min="0"
                                    value={prodDiscount}
                                    onChange={(e) => setProdDiscount(e.target.value)}
                                    placeholder="0"
                                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 />
                              </div>
                           </div>

                           {/* Image URL & Quick presets */}
                           <div className="space-y-2">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Mahsulot rasmi URL manzili
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                 <input
                                    type="url"
                                    value={prodImage}
                                    onChange={(e) => setProdImage(e.target.value)}
                                    placeholder="https://images.unsplash.com/photo-..."
                                    className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 />
                                 {prodImage && (
                                    <div className="h-10 w-10 rounded-lg overflow-hidden border shrink-0">
                                       <img src={prodImage} alt="Preview" className="h-full w-full object-cover" />
                                    </div>
                                 )}
                              </div>

                              {/* Quick template buttons */}
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                                 <span>Tezkor shablon rasmlar:</span>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    📸 Kamera
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    💻 MacBook
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    🔊 Akustika
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    🛸 Dron
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    ⌚ Soat
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setProdImage('https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80')}
                                    className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E3B04B]/20 text-foreground"
                                 >
                                    🎙️ Texnika
                                 </button>
                              </div>
                           </div>

                           {/* Description */}
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Batafsil tavsif va arenda shartlari
                              </label>
                              <textarea
                                 rows={3}
                                 value={prodDescription}
                                 onChange={(e) => setProdDescription(e.target.value)}
                                 placeholder="Ushbu mahsulotning texnik xususiyatlari, to‘plami va ijaraga berish talablari..."
                                 className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B] resize-none"
                              />
                           </div>

                           {/* Toggles */}
                           <div className="flex flex-wrap items-center gap-6 pt-1">
                              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                                 <input
                                    type="checkbox"
                                    checked={prodIsFeatured}
                                    onChange={(e) => setProdIsFeatured(e.target.checked)}
                                    className="h-4 w-4 rounded border-neutral-300 text-[#E3B04B] focus:ring-[#E3B04B]"
                                 />
                                 <span>Bosh sahifada ko‘rsatilsin (Featured)</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                                 <input
                                    type="checkbox"
                                    checked={prodIsAvailable}
                                    onChange={(e) => setProdIsAvailable(e.target.checked)}
                                    className="h-4 w-4 rounded border-neutral-300 text-[#E3B04B] focus:ring-[#E3B04B]"
                                 />
                                 <span>Hozir ijaraga tayyor / mavjud</span>
                              </label>
                           </div>

                           {/* Submit buttons */}
                           <div className="flex items-center gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                              <button
                                 type="submit"
                                 disabled={isSubmittingProduct}
                                 className="py-2.5 px-6 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98 disabled:opacity-50"
                              >
                                 {isSubmittingProduct ? (
                                    <>
                                       <Loader2 className="h-4 w-4 animate-spin" />
                                       <span>Bazaga saqlanmoqda...</span>
                                    </>
                                 ) : (
                                    <>
                                       <Check className="h-4 w-4" />
                                       <span>Mahsulotni bazaga saqlash</span>
                                    </>
                                 )}
                              </button>
                              <button
                                 type="button"
                                 onClick={() => setShowAddProductForm(false)}
                                 className="py-2.5 px-4 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                              >
                                 Bekor qilish
                              </button>
                           </div>
                        </form>
                     </div>
                  )}

                  {/* Stats Overview */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                     <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs">
                        <span className="text-[11px] font-semibold text-muted-foreground block">Jami mahsulotlar</span>
                        <span className="text-xl sm:text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           {productsList.length} ta
                        </span>
                     </div>
                     <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs">
                        <span className="text-[11px] font-semibold text-muted-foreground block">Ijaraga tayyor</span>
                        <span className="text-xl sm:text-2xl font-bold font-['Space_Grotesk',sans-serif] text-emerald-600 dark:text-emerald-400">
                           {productsList.filter((p) => p.isAvailable).length} ta
                        </span>
                     </div>
                     <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs">
                        <span className="text-[11px] font-semibold text-muted-foreground block">Bosh sahifada</span>
                        <span className="text-xl sm:text-2xl font-bold font-['Space_Grotesk',sans-serif] text-[#E3B04B]">
                           {productsList.filter((p) => p.isFeatured).length} ta
                        </span>
                     </div>
                     <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs">
                        <span className="text-[11px] font-semibold text-muted-foreground block">Kategoriyalar</span>
                        <span className="text-xl sm:text-2xl font-bold font-['Space_Grotesk',sans-serif] text-foreground">
                           {categoriesList.length} ta
                        </span>
                     </div>
                  </div>

                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                     <div className="relative flex-1">
                        <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
                        <input
                           type="text"
                           value={productSearch}
                           onChange={(e) => setProductSearch(e.target.value)}
                           placeholder="Mahsulot nomi yoki brend bo‘yicha qidirish..."
                           className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                        />
                     </div>

                     <div className="flex items-center gap-2">
                        <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <select
                           value={productCategoryFilter}
                           onChange={(e) => setProductCategoryFilter(e.target.value)}
                           className="px-3 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-foreground focus:outline-hidden"
                        >
                           <option value="all">Barcha kategoriyalar</option>
                           {categoriesList.map((c) => (
                              <option key={c.id} value={c.id}>{c.title}</option>
                           ))}
                        </select>

                        <button
                           type="button"
                           onClick={fetchProducts}
                           className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                           title="Yangilash"
                        >
                           <RefreshCw className={cn('h-4 w-4', isLoadingProducts && 'animate-spin text-[#E3B04B]')} />
                        </button>
                     </div>
                  </div>

                  {/* Products Table */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-hidden">
                     <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left min-w-[700px]">
                           <thead>
                              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 text-muted-foreground uppercase text-[10px] tracking-wider">
                                 <th className="py-3 px-4">Rasm & Nomi</th>
                                 <th className="py-3 px-4">Ijarachi / Egasi</th>
                                 <th className="py-3 px-4">Kategoriya</th>
                                 <th className="py-3 px-4">Kunlik narx</th>
                                 <th className="py-3 px-4">Garov (Zalog)</th>
                                 <th className="py-3 px-4">Holat</th>
                                 <th className="py-3 px-4 text-right">Amallar</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                              {productsList
                                 .filter((p) => {
                                    if (productSearch) {
                                       const q = productSearch.toLowerCase()
                                       const matchesTitle = p.title?.toLowerCase().includes(q)
                                       const matchesBrand = p.brand?.title?.toLowerCase().includes(q)
                                       const matchesOwner = (p.owner?.shopName || p.owner?.name || '').toLowerCase().includes(q)
                                       if (!matchesTitle && !matchesBrand && !matchesOwner) return false
                                    }
                                    if (productCategoryFilter !== 'all') {
                                       const matchesCat = p.categories?.some((c: any) => c.id === productCategoryFilter)
                                       if (!matchesCat) return false
                                    }
                                    return true
                                 })
                                 .map((p) => {
                                    const imgUrl = Array.isArray(p.images) && p.images[0]
                                       ? p.images[0]
                                       : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800&auto=format&fit=crop&q=80'
                                    const isDeleting = deletingProductId === p.id

                                    return (
                                       <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                                          <td className="py-3 px-4">
                                             <div className="flex items-center gap-3">
                                                <div className="h-11 w-11 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200 dark:border-neutral-700">
                                                   <img src={imgUrl} alt={p.title} className="h-full w-full object-cover" />
                                                </div>
                                                <div className="min-w-0">
                                                   <p className="font-bold text-foreground text-xs sm:text-sm line-clamp-1">{p.title}</p>
                                                   <div className="flex items-center gap-2 mt-0.5">
                                                      <span className="text-[10px] text-muted-foreground font-mono">{p.brand?.title || 'Brendsiz'}</span>
                                                      {p.isFeatured && (
                                                         <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                                            ★ Featured
                                                         </span>
                                                      )}
                                                   </div>
                                                </div>
                                             </div>
                                          </td>

                                          <td className="py-3 px-4">
                                             <span className="text-xs font-medium text-foreground block">
                                                {p.owner?.shopName || p.owner?.name || 'Platforma'}
                                             </span>
                                             {p.moderationStatus === 'PENDING_REVIEW' && (
                                                <span className="inline-block mt-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                                   Moderatsiya kutilmoqda
                                                </span>
                                             )}
                                             {p.moderationStatus === 'REJECTED' && (
                                                <span className="inline-block mt-0.5 text-[10px] font-bold text-red-600 dark:text-red-400">
                                                   Rad etilgan
                                                </span>
                                             )}
                                          </td>

                                          <td className="py-3 px-4">
                                             <span className="px-2 py-1 rounded-md text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-foreground">
                                                {p.categories?.[0]?.title || 'Umumiy'}
                                             </span>
                                          </td>

                                          <td className="py-3 px-4 font-mono tabular-nums font-bold text-foreground">
                                             {formatPrice(p.price)} <span className="text-[10px] font-normal text-muted-foreground">/ kun</span>
                                          </td>

                                          <td className="py-3 px-4 font-mono tabular-nums text-muted-foreground">
                                             {formatPrice(p.deposit || Math.round(Number(p.price) * 0.5))}
                                          </td>

                                          <td className="py-3 px-4 space-y-1">
                                             <button
                                                type="button"
                                                onClick={() => handleToggleProductAvailability(p)}
                                                className={cn(
                                                   'px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer inline-flex items-center gap-1',
                                                   p.isAvailable
                                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 hover:opacity-80'
                                                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 hover:opacity-80'
                                                )}
                                                title="Holatni o‘zgartirish uchun bosing"
                                             >
                                                <span>{p.isAvailable ? 'Mavjud' : 'Yopiq'}</span>
                                             </button>
                                             {(p.moderationStatus === 'PENDING_REVIEW' || p.moderationStatus === 'REJECTED') && (
                                                <button
                                                   type="button"
                                                   onClick={() => handleModerateProduct(p, 'APPROVED')}
                                                   className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                                >
                                                   Tasdiqlash
                                                </button>
                                             )}
                                             {p.moderationStatus !== 'REJECTED' && (
                                                <button
                                                   type="button"
                                                   onClick={() => handleModerateProduct(p, 'REJECTED')}
                                                   className="block text-[10px] font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                                                >
                                                   Rad etish
                                                </button>
                                             )}
                                          </td>

                                          <td className="py-3 px-4 text-right">
                                             <div className="flex items-center justify-end gap-1.5">
                                                <Link
                                                   href={`/products/${p.id}`}
                                                   target="_blank"
                                                   className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted-foreground hover:text-foreground transition-colors"
                                                   title="Saytda ko‘rish"
                                                >
                                                   <ExternalLink className="h-3.5 w-3.5" />
                                                </Link>
                                                <button
                                                   type="button"
                                                   disabled={isDeleting}
                                                   onClick={() => handleDeleteProduct(p.id, p.title)}
                                                   className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
                                                   title="Mahsulotni o‘chirish"
                                                >
                                                   {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                                </button>
                                             </div>
                                          </td>
                                       </tr>
                                    )
                                 })}
                           </tbody>
                        </table>
                     </div>

                     {productsList.length === 0 && !isLoadingProducts && (
                        <div className="text-center py-12 text-xs text-muted-foreground space-y-2">
                           <Box className="h-8 w-8 mx-auto text-muted-foreground/50" />
                           <p>Hozircha hech qanday mahsulot mavjud emas.</p>
                           <button
                              type="button"
                              onClick={() => setShowAddProductForm(true)}
                              className="text-[#E3B04B] font-bold hover:underline"
                           >
                              + Yangi mahsulot qo‘shish
                           </button>
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB: CATEGORIES MANAGEMENT (KATEGORIYALARNI BOSHQARISH) */}
            {/* ============================================================ */}
            {activeTab === 'categories' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#E3B04B]/10 to-transparent border border-[#E3B04B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <Tag className="h-5 w-5 text-[#E3B04B]" />
                           <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base sm:text-lg text-foreground">
                              Kategoriyalarni Boshqarish va Yangi Kategoriya Kiritish
                           </h2>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                           Ushbu bo‘limda yangi ijara kategoriyalarini yaratishingiz, ularning nomini va tavsifini boshqarishingiz yoki o‘chirishingiz mumkin. Kategoriya doimiy ravishda diskda saqlanadi va mahsulot kiritishda darhol tanlash imkoni bo‘ladi.
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={() => setShowAddCatModal(true)}
                        className="py-2.5 px-4 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-95 shrink-0"
                     >
                        <PlusCircle className="h-4 w-4" />
                        <span>+ Yangi kategoriya qo‘shish</span>
                     </button>
                  </div>

                  {/* Add Category Card / Inline Form */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <FolderPlus className="h-4 w-4 text-[#E3B04B]" />
                        <h3 className="font-bold text-sm text-foreground">
                           Yangi Kategoriya Yaratish
                        </h3>
                     </div>

                     <form onSubmit={handleCreateCategory} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Kategoriya Nomi *
                              </label>
                              <input
                                 type="text"
                                 required
                                 value={newCatTitle}
                                 onChange={(e) => setNewCatTitle(e.target.value)}
                                 placeholder="Masalan: Foto & Video Texnika"
                                 className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                              />
                           </div>
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Qisqacha Tavsif (Ixtiyoriy)
                              </label>
                              <input
                                 type="text"
                                 value={newCatDesc}
                                 onChange={(e) => setNewCatDesc(e.target.value)}
                                 placeholder="Masalan: Professional suratga olish va video uskunalar"
                                 className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                              />
                           </div>
                        </div>

                        <div className="flex justify-end">
                           <button
                              type="submit"
                              disabled={isSubmittingCat}
                              className="py-2.5 px-6 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98 disabled:opacity-50"
                           >
                              {isSubmittingCat ? (
                                 <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Saqlanmoqda...</span>
                                 </>
                              ) : (
                                 <>
                                    <Check className="h-4 w-4" />
                                    <span>Kategoriyani saqlash</span>
                                 </>
                              )}
                           </button>
                        </div>
                     </form>
                  </div>

                  {/* Categories Table */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
                     <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <Tag className="h-4 w-4 text-[#E3B04B]" />
                           <h3 className="font-bold text-sm text-foreground">
                              Mavjud Kategoriyalar ({categoriesList.length})
                           </h3>
                        </div>
                        <button
                           type="button"
                           onClick={fetchCategories}
                           className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted-foreground transition-colors cursor-pointer"
                           title="Yangilash"
                        >
                           <RefreshCw className={cn("h-3.5 w-3.5", isLoadingCategories && "animate-spin")} />
                        </button>
                     </div>

                     <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                           <thead>
                              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/50 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                                 <th className="py-3 px-4">Kategoriya Nomi</th>
                                 <th className="py-3 px-4">ID Identifikatori</th>
                                 <th className="py-3 px-4">Tavsifi</th>
                                 <th className="py-3 px-4">Mahsulotlar soni</th>
                                 <th className="py-3 px-4 text-right">Amallar</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                              {categoriesList.map((cat) => (
                                 <tr key={cat.id} className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 transition-colors">
                                    <td className="py-3 px-4 font-bold text-foreground">
                                       <div className="flex items-center gap-2">
                                          <span className="p-1.5 rounded-lg bg-[#E3B04B]/10 text-[#E3B04B]">
                                             <Tag className="h-3.5 w-3.5" />
                                          </span>
                                          <span>{cat.title}</span>
                                       </div>
                                    </td>
                                    <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground">
                                       {cat.id}
                                    </td>
                                    <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">
                                       {cat.description || '—'}
                                    </td>
                                    <td className="py-3 px-4">
                                       <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 dark:bg-neutral-800 text-foreground">
                                          {cat.productCount ?? productsList.filter(p => p.categories?.some((c: any) => c.id === cat.id)).length} ta mahsulot
                                       </span>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                       <button
                                          type="button"
                                          onClick={() => handleDeleteCategory(cat.id, cat.title)}
                                          disabled={deletingCatId === cat.id}
                                          className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
                                          title="O‘chirish"
                                       >
                                          {deletingCatId === cat.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                       </button>
                                    </td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB: BRANDS MANAGEMENT (BRENDLARNI BOSHQARISH) */}
            {/* ============================================================ */}
            {activeTab === 'brands' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#E3B04B]/10 to-transparent border border-[#E3B04B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <Award className="h-5 w-5 text-[#E3B04B]" />
                           <h2 className="font-['Space_Grotesk',sans-serif] font-bold text-base sm:text-lg text-foreground">
                              Brendlarni Boshqarish va Yangi Brend Kiritish
                           </h2>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                           Ushbu bo‘limda yangi brendlar (ishlab chiqaruvchilar)ni kiritishingiz, logotip va tavsiflarini boshqarishingiz mumkin. Barcha brendlar doimiy diskda saqlanadi va mahsulotlar kiritishda tanlanadi.
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={() => setShowAddBrandModal(true)}
                        className="py-2.5 px-4 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-95 shrink-0"
                     >
                        <PlusCircle className="h-4 w-4" />
                        <span>+ Yangi brend qo‘shish</span>
                     </button>
                  </div>

                  {/* Add Brand Card / Inline Form */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <Award className="h-4 w-4 text-[#E3B04B]" />
                        <h3 className="font-bold text-sm text-foreground">
                           Yangi Brend Qo‘shish
                        </h3>
                     </div>

                     <form onSubmit={handleCreateBrand} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Brend Nomi *
                              </label>
                              <input
                                 type="text"
                                 required
                                 value={newBrandTitle}
                                 onChange={(e) => setNewBrandTitle(e.target.value)}
                                 placeholder="Masalan: Sony, DJI, Canon, Apple"
                                 className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                              />
                           </div>
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Tavsifi (Ixtiyoriy)
                              </label>
                              <input
                                 type="text"
                                 value={newBrandDesc}
                                 onChange={(e) => setNewBrandDesc(e.target.value)}
                                 placeholder="Masalan: Professional video texnika ishlab chiqaruvchisi"
                                 className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                              />
                           </div>
                           <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                                 Logotip URL Manzili
                              </label>
                              <div className="flex gap-2">
                                 <input
                                    type="url"
                                    value={newBrandLogo}
                                    onChange={(e) => setNewBrandLogo(e.target.value)}
                                    placeholder="https://..."
                                    className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                                 />
                                 {newBrandLogo && (
                                    <div className="h-10 w-10 rounded-lg overflow-hidden border shrink-0 bg-white p-1">
                                       <img src={newBrandLogo} alt="Logo preview" className="h-full w-full object-contain" />
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>

                        <div className="flex justify-end">
                           <button
                              type="submit"
                              disabled={isSubmittingBrand}
                              className="py-2.5 px-6 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98 disabled:opacity-50"
                           >
                              {isSubmittingBrand ? (
                                 <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Saqlanmoqda...</span>
                                 </>
                              ) : (
                                 <>
                                    <Check className="h-4 w-4" />
                                    <span>Brendni saqlash</span>
                                 </>
                              )}
                           </button>
                        </div>
                     </form>
                  </div>

                  {/* Brands Grid */}
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
                     <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <Award className="h-4 w-4 text-[#E3B04B]" />
                           <h3 className="font-bold text-sm text-foreground">
                              Mavjud Brendlar ({brandsList.length})
                           </h3>
                        </div>
                        <button
                           type="button"
                           onClick={fetchBrands}
                           className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted-foreground transition-colors cursor-pointer"
                           title="Yangilash"
                        >
                           <RefreshCw className={cn("h-3.5 w-3.5", isLoadingBrands && "animate-spin")} />
                        </button>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-6">
                        {brandsList.map((brand) => (
                           <div
                              key={brand.id}
                              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30 hover:border-[#E3B04B]/50 transition-all flex flex-col justify-between gap-3"
                           >
                              <div className="flex items-start gap-3">
                                 <div className="h-12 w-12 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 p-2 shrink-0 flex items-center justify-center overflow-hidden">
                                    {brand.logo ? (
                                       <img src={brand.logo} alt={brand.title} className="max-h-full max-w-full object-contain" />
                                    ) : (
                                       <Award className="h-6 w-6 text-[#E3B04B]" />
                                    )}
                                 </div>
                                 <div className="min-w-0 flex-1">
                                    <h4 className="font-bold text-sm text-foreground truncate">{brand.title}</h4>
                                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                                       {brand.description || 'Tavsif mavjud emas'}
                                    </p>
                                    <span className="inline-block mt-2 font-mono text-[10px] text-muted-foreground bg-neutral-200/50 dark:bg-neutral-700/50 px-2 py-0.5 rounded-md">
                                       {brand.id}
                                    </span>
                                 </div>
                              </div>

                              <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between text-xs">
                                 <span className="text-[11px] font-medium text-muted-foreground">
                                    {brand.productCount ?? productsList.filter(p => String(p.brandId || p.brand?.id) === brand.id).length} ta mahsulot
                                 </span>
                                 <button
                                    type="button"
                                    onClick={() => handleDeleteBrand(brand.id, brand.title)}
                                    disabled={deletingBrandId === brand.id}
                                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
                                    title="Brendni o‘chirish"
                                 >
                                    {deletingBrandId === brand.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                 </button>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            )}

            {/* ============================================================ */}
            {/* TAB: RENTALS HISTORY & ORDERS (HAQIQIY IJARALAR BUYURTMALARI) */}
            {/* ============================================================ */}
            {activeTab === 'rentals' && (
               <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                     <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-neutral-800">
                        <div>
                           <h3 className="font-bold text-sm text-foreground">
                              Faol Ijaralar va Buyurtmalar Tarixi
                           </h3>
                           <p className="text-xs text-muted-foreground">
                              Platformadagi barcha rasmiylashtirilgan arenda buyurtmalari (diskda doimiy saqlanadi).
                           </p>
                        </div>
                        <Link
                           href="/rentals"
                           className="text-xs text-[#E3B04B] font-semibold hover:underline flex items-center gap-1"
                        >
                           <span>Katalogda ko‘rish</span>
                           <ExternalLink className="h-3 w-3" />
                        </Link>
                     </div>

                     {rentalsError && (
                        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs">
                           {rentalsError}
                        </div>
                     )}

                     <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left min-w-[780px]">
                           <thead>
                              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 text-muted-foreground uppercase text-[10px] tracking-wider">
                                 <th className="py-2.5 px-3">Mahsulot</th>
                                 <th className="py-2.5 px-3">Mijoz</th>
                                 <th className="py-2.5 px-3">Muddat</th>
                                 <th className="py-2.5 px-3">Kunlik / Zalog</th>
                                 <th className="py-2.5 px-3">To‘lov / Summa</th>
                                 <th className="py-2.5 px-3">Holat</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                              {rentalsList.map((rent) => (
                                 <tr key={rent.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                                    <td className="py-3 px-3">
                                       <div className="flex items-center gap-2.5">
                                          {rent.productImage && (
                                             <img src={rent.productImage} alt={rent.productTitle} className="h-8 w-8 rounded-md object-cover border" />
                                          )}
                                          <div>
                                             <p className="font-semibold text-foreground">{rent.productTitle}</p>
                                             <p className="text-[10px] font-mono text-muted-foreground">ID: {rent.id}</p>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="py-3 px-3">
                                       <p className="font-medium text-foreground">{rent.customerName}</p>
                                       <p className="text-[10px] text-muted-foreground">{rent.customerPhone || rent.customerEmail}</p>
                                    </td>
                                    <td className="py-3 px-3 font-mono">
                                       <span>{rent.startDate} → {rent.endDate}</span>
                                       <span className="block text-[10px] text-muted-foreground">({rent.days} kun)</span>
                                    </td>
                                    <td className="py-3 px-3 font-mono">
                                       <span>{formatPrice(rent.dailyPrice)}/kun</span>
                                       <span className="block text-[10px] text-muted-foreground">Zalog: {formatPrice(rent.deposit)}</span>
                                    </td>
                                    <td className="py-3 px-3 font-mono">
                                       <span className="font-bold text-foreground block">{formatPrice(rent.totalAmount)}</span>
                                       <span className={cn(
                                          'inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold',
                                          rent.paymentStatus === 'PAID'
                                             ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                             : rent.paymentStatus === 'AWAITING_CASH_PAYMENT'
                                             ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                             : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                       )}>
                                          {(rent.paymentMethod || 'cash').toUpperCase()} • {rent.paymentStatus || 'AWAITING_CASH_PAYMENT'}
                                       </span>
                                    </td>
                                    <td className="py-3 px-3 space-y-1.5">
                                       <span className={cn(
                                          'inline-block px-2 py-0.5 rounded-full text-[10px] font-bold',
                                          rent.status === 'ACTIVE'
                                             ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                             : rent.status === 'RETURNED'
                                             ? 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300'
                                             : rent.status === 'CANCELLED'
                                             ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                             : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                       )}>
                                          {rent.status === 'ACTIVE'
                                             ? 'Faol ijara'
                                             : rent.status === 'RETURNED'
                                             ? 'Qaytarilgan'
                                             : rent.status === 'CANCELLED'
                                             ? 'Bekor qilingan'
                                             : rent.status}
                                       </span>
                                       {typeof rent.commissionAmount === 'number' && (
                                          <p className="text-[10px] font-mono tabular-nums text-muted-foreground">
                                             Komissiya: {formatPrice(rent.commissionAmount)}
                                          </p>
                                       )}
                                       <div className="flex flex-wrap gap-1 pt-0.5">
                                          {rent.paymentStatus === 'AWAITING_CASH_PAYMENT' && (
                                             <button
                                                type="button"
                                                disabled={confirmingPaymentId === rent.id}
                                                onClick={() => handleConfirmCashPayment(rent.id)}
                                                className="px-2 py-1 rounded border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                             >
                                                Naqd to‘lov
                                             </button>
                                          )}
                                          {rent.status === 'PENDING' && (
                                             <>
                                                <button
                                                   type="button"
                                                   disabled={confirmingPaymentId === rent.id}
                                                   onClick={() => handleUpdateRentalAdmin(rent.id, { status: 'ACTIVE' })}
                                                   className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                                >
                                                   Faollashtirish
                                                </button>
                                                <button
                                                   type="button"
                                                   disabled={confirmingPaymentId === rent.id}
                                                   onClick={() => handleUpdateRentalAdmin(rent.id, { status: 'CANCELLED' })}
                                                   className="px-2 py-1 rounded border border-red-300 text-red-600 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                                >
                                                   Bekor qilish
                                                </button>
                                             </>
                                          )}
                                          {rent.status === 'ACTIVE' && (
                                             <button
                                                type="button"
                                                disabled={confirmingPaymentId === rent.id}
                                                onClick={() => handleUpdateRentalAdmin(rent.id, { status: 'RETURNED' })}
                                                className="px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                             >
                                                Qaytarildi
                                             </button>
                                          )}
                                          {rent.status === 'RETURNED' && !rent.isDepositRefunded && (
                                             <button
                                                type="button"
                                                disabled={confirmingPaymentId === rent.id}
                                                onClick={() =>
                                                   handleUpdateRentalAdmin(rent.id, {
                                                      isDepositRefunded: true,
                                                      depositRefundAmount: rent.deposit || 0,
                                                   })
                                                }
                                                className="px-2 py-1 rounded border border-blue-400 text-blue-600 dark:text-blue-400 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                             >
                                                Zalog qaytarildi
                                             </button>
                                          )}
                                       </div>
                                    </td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>

                     {rentalsList.length === 0 && !isLoadingRentals && !rentalsError && (
                        <div className="text-center py-8 text-xs text-muted-foreground">
                           Hozircha hech qanday arenda buyurtmasi yo‘q.
                        </div>
                     )}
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
                              Platforma Foydalanuvchilari ({usersList.length})
                           </h3>
                           <p className="text-xs text-muted-foreground">
                              Barcha ro‘yxatdan o‘tgan akkauntlar, ijarachilar va adminlar.
                           </p>
                        </div>
                        <button
                           type="button"
                           onClick={fetchUsers}
                           className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-background cursor-pointer"
                        >
                           <RefreshCw className={cn('h-3.5 w-3.5', isLoadingUsers && 'animate-spin')} />
                           <span>Yangilash</span>
                        </button>
                     </div>

                     <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {usersList.map((u) => {
                           const isThisUserAdmin = u.isAdmin || adminEmails.includes(u.email)
                           return (
                              <div key={u.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                 <div>
                                    <p className="font-bold text-foreground">{u.name}</p>
                                    <p className="text-[11px] font-mono text-muted-foreground">{u.email}</p>
                                    {u.phone && <p className="text-[11px] text-muted-foreground">{u.phone}</p>}
                                    {u.shopName && (
                                       <p className="text-[11px] text-[#E3B04B] font-medium">
                                          Do‘kon: {u.shopName}
                                       </p>
                                    )}
                                 </div>
                                 <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                                    {u.isSuperAdmin || u.role === 'SUPER_ADMIN' ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-[#E3B04B] text-black">
                                          SUPER_ADMIN
                                       </span>
                                    ) : isThisUserAdmin ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                          ADMIN
                                       </span>
                                    ) : u.sellerStatus === 'APPROVED' || u.role === 'SELLER' ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                          IJARACHI (SELLER)
                                       </span>
                                    ) : u.sellerStatus === 'PENDING' ? (
                                       <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                          ARIZA KUTILMOQDA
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

            {/* Quick Add Category Modal */}
            {showAddCatModal && (
               <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                     <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                        <div className="flex items-center gap-2">
                           <Tag className="h-5 w-5 text-[#E3B04B]" />
                           <h3 className="font-bold text-sm sm:text-base text-foreground">
                              Yangi Kategoriya Qo‘shish
                           </h3>
                        </div>
                        <button
                           type="button"
                           onClick={() => setShowAddCatModal(false)}
                           className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                           <X className="h-4 w-4" />
                        </button>
                     </div>

                     <form onSubmit={handleCreateCategory} className="space-y-4">
                        <div className="space-y-1.5">
                           <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                              Kategoriya Nomi *
                           </label>
                           <input
                              type="text"
                              required
                              autoFocus
                              value={newCatTitle}
                              onChange={(e) => setNewCatTitle(e.target.value)}
                              placeholder="Masalan: Foto & Video Texnika"
                              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                           />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                              Qisqacha Tavsif (Ixtiyoriy)
                           </label>
                           <input
                              type="text"
                              value={newCatDesc}
                              onChange={(e) => setNewCatDesc(e.target.value)}
                              placeholder="Masalan: Professional video va kameralar"
                              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                           />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                           <button
                              type="button"
                              onClick={() => setShowAddCatModal(false)}
                              className="py-2 px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                           >
                              Bekor qilish
                           </button>
                           <button
                              type="submit"
                              disabled={isSubmittingCat}
                              className="py-2 px-5 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                           >
                              {isSubmittingCat ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                              <span>Saqlash</span>
                           </button>
                        </div>
                     </form>
                  </div>
               </div>
            )}

            {/* Quick Add Brand Modal */}
            {showAddBrandModal && (
               <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
                  <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                     <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                        <div className="flex items-center gap-2">
                           <Award className="h-5 w-5 text-[#E3B04B]" />
                           <h3 className="font-bold text-sm sm:text-base text-foreground">
                              Yangi Brend Qo‘shish
                           </h3>
                        </div>
                        <button
                           type="button"
                           onClick={() => setShowAddBrandModal(false)}
                           className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                           <X className="h-4 w-4" />
                        </button>
                     </div>

                     <form onSubmit={handleCreateBrand} className="space-y-4">
                        <div className="space-y-1.5">
                           <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                              Brend Nomi *
                           </label>
                           <input
                              type="text"
                              required
                              autoFocus
                              value={newBrandTitle}
                              onChange={(e) => setNewBrandTitle(e.target.value)}
                              placeholder="Masalan: Sony, DJI, Canon"
                              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                           />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                              Tavsifi (Ixtiyoriy)
                           </label>
                           <input
                              type="text"
                              value={newBrandDesc}
                              onChange={(e) => setNewBrandDesc(e.target.value)}
                              placeholder="Masalan: Professional kino va surat uskunalari"
                              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                           />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                              Logotip URL Manzili
                           </label>
                           <div className="flex gap-2">
                              <input
                                 type="url"
                                 value={newBrandLogo}
                                 onChange={(e) => setNewBrandLogo(e.target.value)}
                                 placeholder="https://..."
                                 className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-foreground focus:outline-hidden focus:border-[#E3B04B]"
                              />
                              {newBrandLogo && (
                                 <div className="h-10 w-10 rounded-lg overflow-hidden border shrink-0 bg-white p-1">
                                    <img src={newBrandLogo} alt="Logo" className="h-full w-full object-contain" />
                                 </div>
                              )}
                           </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                           <button
                              type="button"
                              onClick={() => setShowAddBrandModal(false)}
                              className="py-2 px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                           >
                              Bekor qilish
                           </button>
                           <button
                              type="submit"
                              disabled={isSubmittingBrand}
                              className="py-2 px-5 rounded-xl bg-[#E3B04B] hover:bg-[#d6a23a] text-black font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                           >
                              {isSubmittingBrand ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                              <span>Saqlash</span>
                           </button>
                        </div>
                     </form>
                  </div>
               </div>
            )}
         </main>
      </div>
   )
}
