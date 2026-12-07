'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
   Calendar,
   Check,
   CheckCircle2,
   Clock,
   DollarSign,
   Edit3,
   Loader2,
   Package,
   Plus,
   Settings,
   ShoppingBag,
   Store,
   Trash2,
   X,
} from 'lucide-react'
import Header from '@/components/native/nav/parent'
import Footer from '@/components/native/Footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { UZBEK_REGIONS } from '@/lib/rental-pricing'

type TabKey = 'overview' | 'products' | 'orders' | 'profile'

const PRESET_IMAGES = [
   {
      label: 'Kamera / Foto',
      url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
   },
   {
      label: 'Audio / Kolonka',
      url: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80',
   },
   {
      label: 'Asbob / Texnika',
      url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
   },
]

function formatUzs(val?: number | null): string {
   const num = Math.round(Number(val) || 0)
   const normalized = num > 0 && num < 1000 ? num * 1000 : num
   return `${normalized.toLocaleString('uz-UZ')} so‘m`
}

export default function SellerCabinetPage() {
   const {
      authenticated,
      isLoadingAuth,
      isSeller,
      isAdmin,
      sellerStatus,
      shopName: authShopName,
   } = useAuthenticated()

   const [activeTab, setActiveTab] = useState<TabKey>('overview')
   const [loading, setLoading] = useState(true)
   const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

   const [profile, setProfile] = useState<any>(null)
   const [products, setProducts] = useState<any[]>([])
   const [categories, setCategories] = useState<any[]>([])
   const [brands, setBrands] = useState<any[]>([])
   const [rentals, setRentals] = useState<any[]>([])
   const [bookedByProduct, setBookedByProduct] = useState<Record<string, any[]>>({})
   const [databaseConfigured, setDatabaseConfigured] = useState(true)
   const [summary, setSummary] = useState({
      totalOrders: 0,
      activeOrders: 0,
      pendingOrders: 0,
      returnedOrders: 0,
      grossRentalRevenue: 0,
      totalCommission: 0,
      netSellerPayout: 0,
   })
   const [commissionRate, setCommissionRate] = useState(10)

   // Add product state
   const [showAddForm, setShowAddForm] = useState(false)
   const [savingProduct, setSavingProduct] = useState(false)
   const [newTitle, setNewTitle] = useState('')
   const [newPrice, setNewPrice] = useState('')
   const [newWeeklyPrice, setNewWeeklyPrice] = useState('')
   const [newMonthlyPrice, setNewMonthlyPrice] = useState('')
   const [newDeposit, setNewDeposit] = useState('')
   const [newStock, setNewStock] = useState('1')
   const [newRegion, setNewRegion] = useState<string>(UZBEK_REGIONS[0])
   const [newRentalMode, setNewRentalMode] = useState<'daily' | 'monthly' | 'both'>('both')
   const [newCategoryId, setNewCategoryId] = useState('')
   const [newBrandId, setNewBrandId] = useState('')
   const [newImage, setNewImage] = useState(PRESET_IMAGES[0].url)
   const [newDescription, setNewDescription] = useState('')

   // Edit product state
   const [editingProduct, setEditingProduct] = useState<any>(null)
   const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

   // Return / deposit modal state
   const [returnModalRental, setReturnModalRental] = useState<any>(null)
   const [returnLateFee, setReturnLateFee] = useState('0')
   const [returnRefundAmount, setReturnRefundAmount] = useState('0')
   const [returnRefundDone, setReturnRefundDone] = useState(true)
   const [returnNotesInput, setReturnNotesInput] = useState('')
   const [updatingRentalId, setUpdatingRentalId] = useState<string | null>(null)

   // Profile form state
   const [profileSaving, setProfileSaving] = useState(false)
   const [shopForm, setShopForm] = useState({
      shopName: '',
      fullName: '',
      phone: '',
      region: UZBEK_REGIONS[0] as string,
      address: '',
      categoryFocus: '',
      bio: '',
   })

   const loadSellerData = useCallback(async () => {
      setLoading(true)
      try {
         const [profRes, prodRes, rentRes] = await Promise.all([
            fetch('/api/seller/profile', { cache: 'no-store' }),
            fetch('/api/seller/products', { cache: 'no-store' }),
            fetch('/api/seller/rentals', { cache: 'no-store' }),
         ])

         if (profRes.ok) {
            const pData = await profRes.json()
            if (pData.profile) {
               setProfile(pData.profile)
               setShopForm({
                  shopName: pData.profile.shopName || '',
                  fullName: pData.profile.fullName || '',
                  phone: pData.profile.phone || '',
                  region: pData.profile.region || UZBEK_REGIONS[0],
                  address: pData.profile.address || '',
                  categoryFocus: pData.profile.categoryFocus || '',
                  bio: pData.profile.bio || '',
               })
               if (pData.profile.region) setNewRegion(pData.profile.region)
            }
         }

         if (prodRes.ok) {
            const d = await prodRes.json()
            setProducts(d.products || [])
            setCategories(d.categories || [])
            setBrands(d.brands || [])
            if (d.categories?.[0]?.id && !newCategoryId) setNewCategoryId(d.categories[0].id)
            if (d.brands?.[0]?.id && !newBrandId) setNewBrandId(d.brands[0].id)
         }

         if (rentRes.ok) {
            const r = await rentRes.json()
            setDatabaseConfigured(r.databaseConfigured !== false)
            setRentals(r.rentals || [])
            setBookedByProduct(r.bookedByProduct || {})
            if (r.summary) setSummary(r.summary)
            if (typeof r.commissionRate === 'number') setCommissionRate(r.commissionRate)
         }
      } catch {
         setFeedback({ type: 'error', text: 'Kabinet ma’lumotlarini yuklashda xatolik.' })
      } finally {
         setLoading(false)
      }
   }, [newCategoryId, newBrandId])

   useEffect(() => {
      if (!isLoadingAuth && authenticated && (isSeller || isAdmin)) {
         loadSellerData()
      } else if (!isLoadingAuth) {
         setLoading(false)
      }
   }, [isLoadingAuth, authenticated, isSeller, isAdmin, loadSellerData])

   async function handleCreateProduct(e: React.FormEvent) {
      e.preventDefault()
      setFeedback(null)
      setSavingProduct(true)
      try {
         const res = await fetch('/api/seller/products', {
            method: 'POST',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
               title: newTitle,
               price: Number(newPrice),
               weeklyPrice: newWeeklyPrice ? Number(newWeeklyPrice) : undefined,
               monthlyPrice: newMonthlyPrice ? Number(newMonthlyPrice) : undefined,
               deposit: newDeposit ? Number(newDeposit) : undefined,
               stock: Number(newStock) || 1,
               region: newRegion,
               rentalMode: newRentalMode,
               categoryIds: newCategoryId ? [newCategoryId] : undefined,
               brandId: newBrandId || undefined,
               images: newImage ? [newImage] : undefined,
               description: newDescription,
            }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFeedback({ type: 'error', text: data.error || 'Mahsulot qo‘shib bo‘lmadi.' })
            return
         }
         setFeedback({ type: 'success', text: data.message || 'Mahsulot joylandi!' })
         setNewTitle('')
         setNewPrice('')
         setNewWeeklyPrice('')
         setNewMonthlyPrice('')
         setNewDeposit('')
         setNewDescription('')
         setShowAddForm(false)
         await loadSellerData()
      } catch {
         setFeedback({ type: 'error', text: 'Server xatoligi yuz berdi.' })
      } finally {
         setSavingProduct(false)
      }
   }

   async function handleSaveEditProduct(e: React.FormEvent) {
      e.preventDefault()
      if (!editingProduct) return
      setSavingProduct(true)
      setFeedback(null)
      try {
         const res = await fetch(`/api/seller/products/${editingProduct.id}`, {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
               title: editingProduct.title,
               price: Number(editingProduct.price),
               weeklyPrice: editingProduct.weeklyPrice ? Number(editingProduct.weeklyPrice) : null,
               monthlyPrice: editingProduct.monthlyPrice ? Number(editingProduct.monthlyPrice) : null,
               deposit: Number(editingProduct.deposit) || 0,
               stock: Number(editingProduct.stock) || 1,
               region: editingProduct.region,
               rentalMode: editingProduct.rentalMode || 'both',
               description: editingProduct.description,
               images: editingProduct.images,
               isAvailable: editingProduct.isAvailable,
            }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFeedback({ type: 'error', text: data.error || 'Saqlashda xatolik.' })
            return
         }
         setEditingProduct(null)
         setFeedback({ type: 'success', text: 'Mahsulot ma’lumotlari yangilandi.' })
         await loadSellerData()
      } finally {
         setSavingProduct(false)
      }
   }

   async function handleToggleAvailability(product: any) {
      setFeedback(null)
      const res = await fetch(`/api/seller/products/${product.id}`, {
         method: 'PATCH',
         headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
         },
         body: JSON.stringify({ isAvailable: !product.isAvailable }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
         setFeedback({ type: 'error', text: data.error || 'Holatni o‘zgartirib bo‘lmadi.' })
         return
      }
      await loadSellerData()
   }

   async function handleDeleteProduct(id: string) {
      setFeedback(null)
      const res = await fetch(`/api/seller/products/${id}`, {
         method: 'DELETE',
         headers: { 'X-Requested-With': 'XMLHttpRequest' },
      })
      const data = await res.json().catch(() => ({}))
      setConfirmDeleteId(null)
      if (!res.ok) {
         setFeedback({ type: 'error', text: data.error || 'O‘chirishda xatolik.' })
         return
      }
      setFeedback({ type: 'success', text: 'Mahsulot o‘chirildi.' })
      await loadSellerData()
   }

   async function handleRentalAction(rentalId: string, payload: Record<string, any>) {
      setUpdatingRentalId(rentalId)
      setFeedback(null)
      try {
         const res = await fetch(`/api/seller/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify(payload),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFeedback({ type: 'error', text: data.error || 'Buyurtmani yangilab bo‘lmadi.' })
            return
         }
         setFeedback({ type: 'success', text: data.message || 'Buyurtma yangilandi.' })
         setReturnModalRental(null)
         await loadSellerData()
      } finally {
         setUpdatingRentalId(null)
      }
   }

   async function handleSaveShopProfile(e: React.FormEvent) {
      e.preventDefault()
      setProfileSaving(true)
      setFeedback(null)
      try {
         const res = await fetch('/api/seller/profile', {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify(shopForm),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFeedback({ type: 'error', text: data.error || 'Profil saqlanmadi.' })
            return
         }
         setProfile(data.profile)
         setFeedback({ type: 'success', text: 'Do‘kon profili saqlandi.' })
         window.dispatchEvent(new Event('auth-change'))
      } finally {
         setProfileSaving(false)
      }
   }

   if (isLoadingAuth || loading) {
      return (
         <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <div className="flex-1 flex items-center justify-center py-24">
               <Loader2 className="h-7 w-7 animate-spin text-[#E3B04B]" />
               <span className="ml-3 text-sm text-muted-foreground">Kabinet yuklanmoqda...</span>
            </div>
            <Footer />
         </div>
      )
   }

   if (!authenticated) {
      return (
         <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
               <Store className="h-10 w-10 text-[#E3B04B] mx-auto mb-3" />
               <h1 className="text-2xl font-bold text-foreground">Tizimga kiring</h1>
               <p className="text-sm text-muted-foreground mt-2 mb-6">
                  Ijarachi kabinetidan foydalanish uchun avval tizimga kiring.
               </p>
               <Link href="/login">
                  <Button>Kirish</Button>
               </Link>
            </main>
            <Footer />
         </div>
      )
   }

   if (!isSeller && !isAdmin) {
      return (
         <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
               <Clock className="h-10 w-10 text-[#E3B04B] mx-auto mb-3" />
               <h1 className="text-2xl font-bold text-foreground">
                  {sellerStatus === 'PENDING'
                     ? 'Arizangiz hali tasdiqlanmagan'
                     : 'Ijarachi huquqi faollashtirilmagan'}
               </h1>
               <p className="text-sm text-muted-foreground mt-2 mb-6">
                  {sellerStatus === 'PENDING'
                     ? 'Admin arizangizni tekshirmoqda. Tasdiqlangach barcha kabinet funksiyalari ochiladi.'
                     : 'Ijarachi kabinetidan foydalanish uchun avval arendachi bo‘lishga ariza topshiring.'}
               </p>
               <Link href="/become-seller">
                  <Button className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold">
                     Arendachi sahifasiga o‘tish
                  </Button>
               </Link>
            </main>
            <Footer />
         </div>
      )
   }

   const tabs: Array<{ key: TabKey; label: string; icon: any; count?: number }> = [
      { key: 'overview', label: 'Umumiy & Daromad', icon: DollarSign },
      { key: 'products', label: 'Mening mahsulotlarim', icon: Package, count: products.length },
      { key: 'orders', label: 'Buyurtmalar & Kalendar', icon: Calendar, count: rentals.length },
      { key: 'profile', label: 'Do‘kon profili', icon: Settings },
   ]

   return (
      <div className="min-h-screen flex flex-col bg-background">
         <Header />

         <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-5">
               <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#E3B04B]">
                     Ijarachi Kabineti
                  </p>
                  <h1 className="font-['Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-foreground mt-1">
                     {profile?.shopName || authShopName || 'Mening ijara do‘konim'}
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                     Hudud: {profile?.region || 'Toshkent'} · Platforma komissiyasi:{' '}
                     <span className="font-mono font-semibold tabular-nums text-foreground">
                        {commissionRate}%
                     </span>
                  </p>
               </div>

               <div className="flex items-center gap-2">
                  <Button
                     onClick={() => {
                        setActiveTab('products')
                        setShowAddForm(true)
                     }}
                     className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold flex items-center gap-1.5"
                  >
                     <Plus className="h-4 w-4" />
                     <span>Mahsulot qo‘shish</span>
                  </Button>
               </div>
            </div>

            {feedback && (
               <div
                  className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between ${
                     feedback.type === 'success'
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                        : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                  }`}
               >
                  <span>{feedback.text}</span>
                  <button onClick={() => setFeedback(null)} className="ml-4 opacity-70 hover:opacity-100">
                     <X className="h-4 w-4" />
                  </button>
               </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
               {tabs.map((t) => {
                  const Icon = t.icon
                  const isActive = activeTab === t.key
                  return (
                     <button
                        key={t.key}
                        onClick={() => setActiveTab(t.key)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                           isActive
                              ? 'bg-foreground text-background border-foreground'
                              : 'bg-card text-muted-foreground border-neutral-200 dark:border-neutral-800 hover:text-foreground'
                        }`}
                     >
                        <Icon className="h-4 w-4" />
                        <span>{t.label}</span>
                        {t.count !== undefined && (
                           <span
                              className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                                 isActive ? 'bg-background/20' : 'bg-muted'
                              }`}
                           >
                              {t.count}
                           </span>
                        )}
                     </button>
                  )
               })}
            </div>

            {!databaseConfigured && (
               <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                  Eslatma: Tranzaksion buyurtmalar (PostgreSQL) hozir ulanmagan muhitda ishlamoqda.
                  Mahsulotlaringiz va do‘kon sozlamalaringiz to‘liq saqlanadi.
               </div>
            )}

            {/* TAB 1: OVERVIEW & EARNINGS */}
            {activeTab === 'overview' && (
               <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-5">
                        <p className="text-xs font-medium text-muted-foreground">
                           Jami ijara tushumi
                        </p>
                        <p className="text-xl font-bold font-mono tabular-nums text-foreground mt-2">
                           {formatUzs(summary.grossRentalRevenue)}
                        </p>
                     </div>
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-5">
                        <p className="text-xs font-medium text-muted-foreground">
                           Platforma komissiyasi ({commissionRate}%)
                        </p>
                        <p className="text-xl font-bold font-mono tabular-nums text-foreground mt-2">
                           {formatUzs(summary.totalCommission)}
                        </p>
                     </div>
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-5">
                        <p className="text-xs font-medium text-muted-foreground">
                           Sof daromadingiz
                        </p>
                        <p className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-2">
                           {formatUzs(summary.netSellerPayout)}
                        </p>
                     </div>
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-5">
                        <p className="text-xs font-medium text-muted-foreground">
                           Buyurtmalar / Mahsulotlar
                        </p>
                        <p className="text-xl font-bold font-mono tabular-nums text-foreground mt-2">
                           {summary.totalOrders} ta / {products.length} ta
                        </p>
                     </div>
                  </div>

                  <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card overflow-hidden">
                     <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                        <h2 className="font-bold text-sm sm:text-base text-foreground">
                           Daromad va komissiya tarixi
                        </h2>
                        <span className="text-xs text-muted-foreground font-mono tabular-nums">
                           {rentals.length} ta buyurtma
                        </span>
                     </div>

                     {rentals.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                           Hozircha buyurtmalar mavjud emas. Mahsulotlaringiz mijozlar tomonidan
                           band qilinganda daromad hisoboti shu yerda ko‘rinadi.
                        </div>
                     ) : (
                        <div className="overflow-x-auto">
                           <table className="w-full text-xs sm:text-sm text-left">
                              <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                 <tr>
                                    <th className="px-4 py-3 font-medium">Mahsulot</th>
                                    <th className="px-4 py-3 font-medium">Sana</th>
                                    <th className="px-4 py-3 font-medium">Ijara summasi</th>
                                    <th className="px-4 py-3 font-medium">Zalog</th>
                                    <th className="px-4 py-3 font-medium">Komissiya</th>
                                    <th className="px-4 py-3 font-medium">Sof ulush</th>
                                    <th className="px-4 py-3 font-medium">Holat</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                                 {rentals.map((r) => {
                                    const rentalNet = Math.max(
                                       0,
                                       Number(r.totalAmount || 0) - Number(r.deposit || 0)
                                    )
                                    return (
                                       <tr key={r.id}>
                                          <td className="px-4 py-3 font-medium text-foreground">
                                             {r.productTitle}
                                             <div className="text-[11px] text-muted-foreground font-normal">
                                                {r.customerName}
                                             </div>
                                          </td>
                                          <td className="px-4 py-3 font-mono tabular-nums text-xs text-muted-foreground">
                                             {r.startDate} — {r.endDate}
                                          </td>
                                          <td className="px-4 py-3 font-mono tabular-nums">
                                             {formatUzs(rentalNet)}
                                          </td>
                                          <td className="px-4 py-3 font-mono tabular-nums text-muted-foreground">
                                             {formatUzs(r.deposit)}
                                          </td>
                                          <td className="px-4 py-3 font-mono tabular-nums text-amber-700 dark:text-amber-400">
                                             -{formatUzs(r.commissionAmount)} ({r.commissionRate ?? commissionRate}%)
                                          </td>
                                          <td className="px-4 py-3 font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                                             {formatUzs(r.sellerPayout)}
                                          </td>
                                          <td className="px-4 py-3 text-xs font-semibold">
                                             {r.status}
                                          </td>
                                       </tr>
                                    )
                                 })}
                              </tbody>
                           </table>
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* TAB 2: MY PRODUCTS */}
            {activeTab === 'products' && (
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                     <h2 className="text-lg font-bold text-foreground">
                        Mening ijaraga qo‘ygan mahsulotlarim
                     </h2>
                     <Button
                        variant={showAddForm ? 'outline' : 'default'}
                        onClick={() => setShowAddForm(!showAddForm)}
                        className="flex items-center gap-1.5 text-xs sm:text-sm"
                     >
                        {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        <span>{showAddForm ? 'Yopish' : 'Yangi mahsulot'}</span>
                     </Button>
                  </div>

                  {showAddForm && (
                     <form
                        onSubmit={handleCreateProduct}
                        className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 space-y-4"
                     >
                        <h3 className="font-bold text-base text-foreground">
                           Yangi arenda mahsuloti joylash
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                           <div className="space-y-1.5">
                              <Label>Mahsulot nomi *</Label>
                              <Input
                                 required
                                 placeholder="Masalan: Sony A7 III kamera"
                                 value={newTitle}
                                 onChange={(e) => setNewTitle(e.target.value)}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label>Kategoriya</Label>
                              <select
                                 value={newCategoryId}
                                 onChange={(e) => setNewCategoryId(e.target.value)}
                                 className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                              >
                                 {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                       {c.title}
                                    </option>
                                 ))}
                              </select>
                           </div>
                           <div className="space-y-1.5">
                              <Label>Brend</Label>
                              <select
                                 value={newBrandId}
                                 onChange={(e) => setNewBrandId(e.target.value)}
                                 className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                              >
                                 {brands.map((b) => (
                                    <option key={b.id} value={b.id}>
                                       {b.title}
                                    </option>
                                 ))}
                              </select>
                           </div>
                           <div className="space-y-1.5">
                              <Label>Kunlik narx (so‘m) *</Label>
                              <Input
                                 type="number"
                                 required
                                 min={1000}
                                 placeholder="150000"
                                 value={newPrice}
                                 onChange={(e) => setNewPrice(e.target.value)}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label>Haftalik narx (so‘m, ixtiyoriy)</Label>
                              <Input
                                 type="number"
                                 min={0}
                                 placeholder="900000"
                                 value={newWeeklyPrice}
                                 onChange={(e) => setNewWeeklyPrice(e.target.value)}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label>Oylik narx (so‘m, ixtiyoriy)</Label>
                              <Input
                                 type="number"
                                 min={0}
                                 placeholder="3000000"
                                 value={newMonthlyPrice}
                                 onChange={(e) => setNewMonthlyPrice(e.target.value)}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label>Zalog / Depozit (so‘m)</Label>
                              <Input
                                 type="number"
                                 min={0}
                                 placeholder="300000"
                                 value={newDeposit}
                                 onChange={(e) => setNewDeposit(e.target.value)}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label>Hudud</Label>
                              <select
                                 value={newRegion}
                                 onChange={(e) => setNewRegion(e.target.value)}
                                 className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                              >
                                 {UZBEK_REGIONS.map((r) => (
                                    <option key={r} value={r}>
                                       {r}
                                    </option>
                                 ))}
                              </select>
                           </div>
                           <div className="space-y-1.5">
                              <Label>Ijara tartibi / Soni</Label>
                              <div className="flex gap-2">
                                 <select
                                    value={newRentalMode}
                                    onChange={(e) =>
                                       setNewRentalMode(e.target.value as 'daily' | 'monthly' | 'both')
                                    }
                                    className="flex h-10 flex-1 rounded-md border border-input bg-background px-2 text-sm"
                                 >
                                    <option value="both">Kunlik & Oylik</option>
                                    <option value="daily">Faqat kunlik</option>
                                    <option value="monthly">Faqat oylik</option>
                                 </select>
                                 <Input
                                    type="number"
                                    min={1}
                                    className="w-20"
                                    value={newStock}
                                    onChange={(e) => setNewStock(e.target.value)}
                                    title="Mavjud soni"
                                 />
                              </div>
                           </div>
                        </div>

                        <div className="space-y-1.5">
                           <Label>Rasm havolasi (URL)</Label>
                           <Input
                              placeholder="https://..."
                              value={newImage}
                              onChange={(e) => setNewImage(e.target.value)}
                           />
                           <div className="flex flex-wrap gap-2 pt-1">
                              {PRESET_IMAGES.map((img) => (
                                 <button
                                    key={img.url}
                                    type="button"
                                    onClick={() => setNewImage(img.url)}
                                    className="text-[11px] px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-800 hover:bg-muted text-muted-foreground"
                                 >
                                    {img.label}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-1.5">
                           <Label>Tavsif</Label>
                           <Textarea
                              rows={3}
                              placeholder="Mahsulot holati, komplektatsiyasi va topshirish shartlari..."
                              value={newDescription}
                              onChange={(e) => setNewDescription(e.target.value)}
                           />
                        </div>

                        <div className="flex justify-end gap-2">
                           <Button
                              type="button"
                              variant="outline"
                              onClick={() => setShowAddForm(false)}
                           >
                              Bekor qilish
                           </Button>
                           <Button
                              type="submit"
                              disabled={savingProduct}
                              className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold"
                           >
                              {savingProduct ? 'Saqlanmoqda...' : 'Mahsulotni joylash'}
                           </Button>
                        </div>
                     </form>
                  )}

                  {products.length === 0 ? (
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-10 text-center">
                        <ShoppingBag className="h-9 w-9 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm font-medium text-foreground">
                           Hozircha mahsulotlaringiz yo‘q
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 mb-4">
                           Birinchi ijaraga beriladigan mahsulotingizni qo‘shing.
                        </p>
                        <Button onClick={() => setShowAddForm(true)} size="sm">
                           Mahsulot qo‘shish
                        </Button>
                     </div>
                  ) : (
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {products.map((p) => (
                           <div
                              key={p.id}
                              className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card overflow-hidden flex flex-col"
                           >
                              <div className="aspect-[16/10] bg-muted relative overflow-hidden">
                                 {p.images?.[0] ? (
                                    <img
                                       src={p.images[0]}
                                       alt={p.title}
                                       className="w-full h-full object-cover"
                                    />
                                 ) : (
                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                                       Rasm yo‘q
                                    </div>
                                 )}
                              </div>

                              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                 <div>
                                    <div className="flex items-start justify-between gap-2">
                                       <h3 className="font-bold text-sm text-foreground line-clamp-1">
                                          {p.title}
                                       </h3>
                                       <span
                                          className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                                             p.moderationStatus === 'PENDING_REVIEW'
                                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                                : p.moderationStatus === 'REJECTED'
                                                  ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                                                  : p.isAvailable
                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                    : 'bg-neutral-500/15 text-muted-foreground'
                                          }`}
                                       >
                                          {p.moderationStatus === 'PENDING_REVIEW'
                                             ? 'Tekshiruvda'
                                             : p.moderationStatus === 'REJECTED'
                                               ? 'Rad etilgan'
                                               : p.isAvailable
                                                 ? 'Faol'
                                                 : 'Nofaol'}
                                       </span>
                                    </div>

                                    <div className="mt-2 space-y-1 text-xs text-muted-foreground font-mono tabular-nums">
                                       <div>
                                          Kunlik:{' '}
                                          <span className="text-foreground font-semibold">
                                             {formatUzs(p.price)}
                                          </span>
                                       </div>
                                       {p.weeklyPrice ? (
                                          <div>Haftalik: {formatUzs(p.weeklyPrice)}</div>
                                       ) : null}
                                       {p.monthlyPrice ? (
                                          <div>Oylik: {formatUzs(p.monthlyPrice)}</div>
                                       ) : null}
                                       <div>
                                          Zalog: {formatUzs(p.deposit)} · Hudud: {p.region || profile?.region || 'Toshkent'}
                                       </div>
                                    </div>
                                 </div>

                                 <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                                    <Button
                                       size="sm"
                                       variant="outline"
                                       className="text-xs h-8"
                                       onClick={() => handleToggleAvailability(p)}
                                    >
                                       {p.isAvailable ? 'Yopish' : 'Yoqish'}
                                    </Button>

                                    <div className="flex items-center gap-1.5">
                                       <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-8 w-8"
                                          title="Tahrirlash"
                                          onClick={() => setEditingProduct({ ...p })}
                                       >
                                          <Edit3 className="h-3.5 w-3.5" />
                                       </Button>

                                       {confirmDeleteId === p.id ? (
                                          <Button
                                             size="sm"
                                             variant="destructive"
                                             className="h-8 text-xs px-2"
                                             onClick={() => handleDeleteProduct(p.id)}
                                          >
                                             O‘chirish?
                                          </Button>
                                       ) : (
                                          <Button
                                             size="icon"
                                             variant="outline"
                                             className="h-8 w-8 text-destructive hover:text-destructive"
                                             title="O‘chirish"
                                             onClick={() => setConfirmDeleteId(p.id)}
                                          >
                                             <Trash2 className="h-3.5 w-3.5" />
                                          </Button>
                                       )}
                                    </div>
                                 </div>
                              </div>
                           </div>
                        ))}
                     </div>
                  )}
               </div>
            )}

            {/* TAB 3: ORDERS & BOOKED CALENDAR */}
            {activeTab === 'orders' && (
               <div className="space-y-6">
                  {/* Booked Dates Overview */}
                  <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-5 space-y-3">
                     <h2 className="font-bold text-sm sm:text-base text-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#E3B04B]" />
                        Band qilingan sanalar kalendari
                     </h2>
                     {Object.keys(bookedByProduct).length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                           Hozircha faol band qilingan sanalar yo‘q.
                        </p>
                     ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                           {Object.entries(bookedByProduct).map(([pid, ranges]) => {
                              const prod = products.find((p) => p.id === pid)
                              return (
                                 <div
                                    key={pid}
                                    className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1.5"
                                 >
                                    <p className="font-bold text-foreground">
                                       {prod?.title || pid}
                                    </p>
                                    <div className="space-y-1">
                                       {ranges.map((rng) => (
                                          <div
                                             key={rng.id}
                                             className="flex items-center justify-between text-muted-foreground font-mono tabular-nums"
                                          >
                                             <span>
                                                {rng.startDate} → {rng.endDate}
                                             </span>
                                             <span className="font-sans font-semibold text-foreground">
                                                {rng.customerName} ({rng.status})
                                             </span>
                                          </div>
                                       ))}
                                    </div>
                                 </div>
                              )
                           })}
                        </div>
                     )}
                  </div>

                  {/* Orders Table */}
                  <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card overflow-hidden">
                     <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
                        <h2 className="font-bold text-sm sm:text-base text-foreground">
                           Buyurtmalarni boshqarish
                        </h2>
                     </div>

                     {rentals.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                           Hozircha sizning mahsulotlaringizga buyurtma tushmagan.
                        </div>
                     ) : (
                        <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                           {rentals.map((r) => (
                              <div
                                 key={r.id}
                                 className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                              >
                                 <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <span className="font-bold text-sm text-foreground">
                                          {r.productTitle}
                                       </span>
                                       <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-foreground">
                                          {r.status}
                                       </span>
                                       <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                                          {r.paymentMethod?.toUpperCase()} · {r.paymentStatus}
                                       </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                       Mijoz: <span className="text-foreground font-medium">{r.customerName}</span> ·{' '}
                                       <span className="font-mono tabular-nums">{r.customerPhone}</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground font-mono tabular-nums">
                                       Muddat: {r.startDate} — {r.endDate} ({r.days} kun) · Jami:{' '}
                                       <span className="text-foreground font-semibold">
                                          {formatUzs(r.totalAmount)}
                                       </span>{' '}
                                       (Zalog: {formatUzs(r.deposit)}) · Sof ulush:{' '}
                                       <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                          {formatUzs(r.sellerPayout)}
                                       </span>
                                    </p>
                                    {r.lateFee ? (
                                       <p className="text-xs text-red-600 dark:text-red-400 font-mono tabular-nums">
                                          Kechikish jarimasi: {formatUzs(r.lateFee)}
                                       </p>
                                    ) : null}
                                 </div>

                                 <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {r.paymentMethod === 'cash' && r.paymentStatus !== 'PAID' && r.status !== 'CANCELLED' && (
                                       <Button
                                          size="sm"
                                          variant="outline"
                                          disabled={updatingRentalId === r.id}
                                          onClick={() =>
                                             handleRentalAction(r.id, { confirmCashPayment: true })
                                          }
                                       >
                                          Naqd to‘lovni tasdiqlash
                                       </Button>
                                    )}

                                    {r.status === 'PENDING' && (
                                       <>
                                          <Button
                                             size="sm"
                                             disabled={updatingRentalId === r.id}
                                             onClick={() =>
                                                handleRentalAction(r.id, { status: 'ACTIVE' })
                                             }
                                             className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                          >
                                             <Check className="h-3.5 w-3.5 mr-1" />
                                             Tasdiqlash
                                          </Button>
                                          <Button
                                             size="sm"
                                             variant="outline"
                                             disabled={updatingRentalId === r.id}
                                             onClick={() =>
                                                handleRentalAction(r.id, { status: 'CANCELLED' })
                                             }
                                          >
                                             Rad etish
                                          </Button>
                                       </>
                                    )}

                                    {r.status === 'ACTIVE' && (
                                       <Button
                                          size="sm"
                                          onClick={() => {
                                             setReturnModalRental(r)
                                             setReturnLateFee('0')
                                             setReturnRefundAmount(String(r.deposit || 0))
                                             setReturnRefundDone(true)
                                             setReturnNotesInput('')
                                          }}
                                       >
                                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                          Qaytarib olish & Zalog
                                       </Button>
                                    )}
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </div>
            )}

            {/* TAB 4: SHOP PROFILE */}
            {activeTab === 'profile' && (
               <form
                  onSubmit={handleSaveShopProfile}
                  className="max-w-2xl border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 space-y-4"
               >
                  <h2 className="text-lg font-bold text-foreground">Do‘kon ma’lumotlari</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <Label>Do‘kon nomi</Label>
                        <Input
                           required
                           value={shopForm.shopName}
                           onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
                        />
                     </div>
                     <div className="space-y-1.5">
                        <Label>Mas’ul shaxs</Label>
                        <Input
                           required
                           value={shopForm.fullName}
                           onChange={(e) => setShopForm({ ...shopForm, fullName: e.target.value })}
                        />
                     </div>
                     <div className="space-y-1.5">
                        <Label>Telefon raqami</Label>
                        <Input
                           required
                           value={shopForm.phone}
                           onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                        />
                     </div>
                     <div className="space-y-1.5">
                        <Label>Hudud</Label>
                        <select
                           value={shopForm.region}
                           onChange={(e) => setShopForm({ ...shopForm, region: e.target.value })}
                           className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                           {UZBEK_REGIONS.map((r) => (
                              <option key={r} value={r}>
                                 {r}
                              </option>
                           ))}
                        </select>
                     </div>
                  </div>

                  <div className="space-y-1.5">
                     <Label>Olib ketish manzili</Label>
                     <Input
                        value={shopForm.address}
                        onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
                     />
                  </div>

                  <div className="space-y-1.5">
                     <Label>Yo‘nalish</Label>
                     <Input
                        value={shopForm.categoryFocus}
                        onChange={(e) =>
                           setShopForm({ ...shopForm, categoryFocus: e.target.value })
                        }
                     />
                  </div>

                  <div className="space-y-1.5">
                     <Label>Do‘kon haqida</Label>
                     <Textarea
                        rows={3}
                        value={shopForm.bio}
                        onChange={(e) => setShopForm({ ...shopForm, bio: e.target.value })}
                     />
                  </div>

                  <div className="flex justify-end pt-2">
                     <Button
                        type="submit"
                        disabled={profileSaving}
                        className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold"
                     >
                        {profileSaving ? 'Saqlanmoqda...' : 'Saqlash'}
                     </Button>
                  </div>
               </form>
            )}
         </main>

         {/* Edit Product Modal */}
         {editingProduct && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
               <form
                  onSubmit={handleSaveEditProduct}
                  className="w-full max-w-lg rounded-xl border border-neutral-200 dark:border-neutral-800 bg-card p-6 space-y-4 max-h-[90vh] overflow-y-auto"
               >
                  <div className="flex items-center justify-between">
                     <h3 className="font-bold text-lg text-foreground">Mahsulotni tahrirlash</h3>
                     <button
                        type="button"
                        onClick={() => setEditingProduct(null)}
                        className="text-muted-foreground hover:text-foreground"
                     >
                        <X className="h-5 w-5" />
                     </button>
                  </div>

                  <div className="space-y-3">
                     <div className="space-y-1">
                        <Label>Nomi</Label>
                        <Input
                           required
                           value={editingProduct.title || ''}
                           onChange={(e) =>
                              setEditingProduct({ ...editingProduct, title: e.target.value })
                           }
                        />
                     </div>
                     <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                           <Label>Kunlik narx</Label>
                           <Input
                              type="number"
                              required
                              value={editingProduct.price || 0}
                              onChange={(e) =>
                                 setEditingProduct({ ...editingProduct, price: e.target.value })
                              }
                           />
                        </div>
                        <div className="space-y-1">
                           <Label>Haftalik narx</Label>
                           <Input
                              type="number"
                              value={editingProduct.weeklyPrice || ''}
                              onChange={(e) =>
                                 setEditingProduct({
                                    ...editingProduct,
                                    weeklyPrice: e.target.value,
                                 })
                              }
                           />
                        </div>
                        <div className="space-y-1">
                           <Label>Oylik narx</Label>
                           <Input
                              type="number"
                              value={editingProduct.monthlyPrice || ''}
                              onChange={(e) =>
                                 setEditingProduct({
                                    ...editingProduct,
                                    monthlyPrice: e.target.value,
                                 })
                              }
                           />
                        </div>
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                           <Label>Zalog</Label>
                           <Input
                              type="number"
                              value={editingProduct.deposit || 0}
                              onChange={(e) =>
                                 setEditingProduct({ ...editingProduct, deposit: e.target.value })
                              }
                           />
                        </div>
                        <div className="space-y-1">
                           <Label>Hudud</Label>
                           <select
                              value={editingProduct.region || UZBEK_REGIONS[0]}
                              onChange={(e) =>
                                 setEditingProduct({ ...editingProduct, region: e.target.value })
                              }
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                           >
                              {UZBEK_REGIONS.map((r) => (
                                 <option key={r} value={r}>
                                    {r}
                                 </option>
                              ))}
                           </select>
                        </div>
                     </div>
                     <div className="space-y-1">
                        <Label>Tavsif</Label>
                        <Textarea
                           rows={3}
                           value={editingProduct.description || ''}
                           onChange={(e) =>
                              setEditingProduct({
                                 ...editingProduct,
                                 description: e.target.value,
                              })
                           }
                        />
                     </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                     <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditingProduct(null)}
                     >
                        Bekor qilish
                     </Button>
                     <Button type="submit" disabled={savingProduct}>
                        {savingProduct ? 'Saqlanmoqda...' : 'Saqlash'}
                     </Button>
                  </div>
               </form>
            </div>
         )}

         {/* Return & Deposit Settlement Modal */}
         {returnModalRental && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
               <div className="w-full max-w-md rounded-xl border border-neutral-200 dark:border-neutral-800 bg-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                     <h3 className="font-bold text-lg text-foreground">
                        Qaytarish va zalog hisobi
                     </h3>
                     <button
                        type="button"
                        onClick={() => setReturnModalRental(null)}
                        className="text-muted-foreground hover:text-foreground"
                     >
                        <X className="h-5 w-5" />
                     </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                     Mahsulot: <span className="font-semibold text-foreground">{returnModalRental.productTitle}</span> ·
                     Zalog: <span className="font-mono">{formatUzs(returnModalRental.deposit)}</span>
                  </p>
                  <div className="space-y-3">
                     <div className="space-y-1">
                        <Label>Kechikish yoki zarar jarimasi (so‘m)</Label>
                        <Input
                           type="number"
                           min={0}
                           value={returnLateFee}
                           onChange={(e) => setReturnLateFee(e.target.value)}
                        />
                     </div>
                     <div className="space-y-1">
                        <Label>Mijozga qaytariladigan zalog summasi (so‘m)</Label>
                        <Input
                           type="number"
                           min={0}
                           value={returnRefundAmount}
                           onChange={(e) => setReturnRefundAmount(e.target.value)}
                        />
                     </div>
                     <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                        <input
                           type="checkbox"
                           checked={returnRefundDone}
                           onChange={(e) => setReturnRefundDone(e.target.checked)}
                        />
                        Zalog mijozga qaytarildi deb belgilash
                     </label>
                     <div className="space-y-1">
                        <Label>Qaytarish izohi</Label>
                        <Textarea
                           rows={2}
                           placeholder="Buyum holati haqida qisqa izoh..."
                           value={returnNotesInput}
                           onChange={(e) => setReturnNotesInput(e.target.value)}
                        />
                     </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                     <Button variant="outline" onClick={() => setReturnModalRental(null)}>
                        Bekor qilish
                     </Button>
                     <Button
                        disabled={updatingRentalId === returnModalRental.id}
                        onClick={() =>
                           handleRentalAction(returnModalRental.id, {
                              status: 'RETURNED',
                              lateFee: Number(returnLateFee) || 0,
                              depositRefundAmount: Number(returnRefundAmount) || 0,
                              isDepositRefunded: returnRefundDone,
                              returnNotes: returnNotesInput,
                           })
                        }
                     >
                        Tasdiqlash
                     </Button>
                  </div>
               </div>
            </div>
         )}

         <Footer />
      </div>
   )
}
