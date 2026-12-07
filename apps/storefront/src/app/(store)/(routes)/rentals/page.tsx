'use client'

import React, { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import {
   Calendar as CalendarIcon,
   Clock,
   CheckCircle2,
   AlertTriangle,
   Coins,
   Phone,
   User,
   RotateCcw,
   ShieldCheck,
   Check,
   Search,
   Plus,
   Camera,
   FileText,
   Upload,
   Eye,
   ArrowRight,
   X,
   Sparkles,
   ShieldAlert,
   CheckCircle,
   Package,
   Layers,
   Scale,
} from 'lucide-react'

import { Heading } from '@/components/native/heading'
import { Separator } from '@/components/native/separator'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'react-hot-toast'
import type { RentalRecord, PaymentMethodType, PaymentStatusType } from '@/types/rental'
import { formatPrice } from '@/lib/currency'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { Banknote, ShieldOff, AlertCircle } from 'lucide-react'

const PAYMENT_STATUS_TEXT: Record<PaymentStatusType, string> = {
   PAID: 'To‘langan',
   AWAITING_CASH_PAYMENT: 'Naqd kutilmoqda',
   AWAITING_PAYMENT: 'Onlayn to‘lov kutilmoqda',
   PROCESSING: 'Tekshirilmoqda',
   FAILED: 'Xato',
   CANCELLED: 'Bekor qilingan',
   REFUNDED: 'Qaytarilgan',
}

const METHOD_TEXT: Record<PaymentMethodType, string> = {
   payme: 'Payme',
   click: 'CLICK',
   uzum: 'Uzum',
   cash: 'Naqd',
}

type CollateralOfferAdmin = {
   id: string
   itemName: string
   itemType: string
   condition: string
   estimatedValue: number
   photos: string[]
   status: string
   sellerDecisionNote?: string | null
}

type CustodyRecordAdmin = {
   id: string
   assetType: string
   storageCode: string
   conditionNotes?: string | null
   receivedAt: string
   releasedAt?: string | null
   releasedTo?: string | null
}

function RentalCollateralManager({ rentalId, allowCustody }: { rentalId: string; allowCustody: boolean }) {
   const [offers, setOffers] = useState<CollateralOfferAdmin[]>([])
   const [records, setRecords] = useState<CustodyRecordAdmin[]>([])
   const [expanded, setExpanded] = useState(false)
   const [loading, setLoading] = useState(false)
   const [busy, setBusy] = useState(false)
   const [note, setNote] = useState('')
   const [assetType, setAssetType] = useState('RENTED_PRODUCT')
   const [storageCode, setStorageCode] = useState('')
   const [conditionNotes, setConditionNotes] = useState('')
   const [receivedPhoto, setReceivedPhoto] = useState('')

   async function load() {
      setLoading(true)
      try {
         const [offerRes, custodyRes] = await Promise.all([
            fetch(`/api/rentals/${rentalId}/collateral`, { cache: 'no-store' }),
            allowCustody ? fetch(`/api/rentals/${rentalId}/custody`, { cache: 'no-store' }) : Promise.resolve(null),
         ])
         const offerData = await offerRes.json().catch(() => [])
         if (offerRes.ok) setOffers(Array.isArray(offerData) ? offerData : [])
         if (custodyRes) {
            const custodyData = await custodyRes.json().catch(() => [])
            if (custodyRes.ok) setRecords(Array.isArray(custodyData) ? custodyData : [])
         }
      } catch {
         toast.error('Garov yoki ombor ma’lumotlarini yuklab bo‘lmadi.')
      } finally {
         setLoading(false)
      }
   }

   useEffect(() => { if (expanded) load() }, [expanded, rentalId])

   async function decide(offerId: string, status: string) {
      setBusy(true)
      try {
         const res = await fetch(`/api/rentals/${rentalId}/collateral`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ offerId, status, sellerDecisionNote: note }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(data.error || 'Qarorni saqlab bo‘lmadi.')
         toast.success('Garov bo‘yicha qaror saqlandi.')
         setNote('')
         await load()
      } catch (error: any) { toast.error(error?.message || 'Xatolik yuz berdi.') }
      finally { setBusy(false) }
   }

   async function receiveAsset(e: React.FormEvent) {
      e.preventDefault()
      setBusy(true)
      try {
         const res = await fetch(`/api/rentals/${rentalId}/custody`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               assetType, storageCode, conditionNotes,
               photos: receivedPhoto ? [receivedPhoto] : [],
            }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(data.error || 'Omborga qabul qilib bo‘lmadi.')
         toast.success('Saqlash qaydi yaratildi.')
         setStorageCode(''); setConditionNotes(''); setReceivedPhoto('')
         await load()
      } catch (error: any) { toast.error(error?.message || 'Xatolik yuz berdi.') }
      finally { setBusy(false) }
   }

   async function releaseAsset(recordId: string) {
      const releasedTo = window.prompt('Buyumni kim qabul qilib olmoqda?')
      if (!releasedTo?.trim()) return
      setBusy(true)
      try {
         const res = await fetch(`/api/rentals/${rentalId}/custody`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recordId, releasedTo: releasedTo.trim() }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(data.error || 'Topshirish qayd etilmadi.')
         toast.success('Buyum topshirilgani qayd etildi.')
         await load()
      } catch (error: any) { toast.error(error?.message || 'Xatolik yuz berdi.') }
      finally { setBusy(false) }
   }

   function readReceivedPhoto(file?: File) {
      if (!file) return
      if (file.size > 5 * 1024 * 1024) { toast.error('Rasm hajmi 5 MB dan oshmasin.'); return }
      const reader = new FileReader()
      reader.onload = () => setReceivedPhoto(String(reader.result || ''))
      reader.readAsDataURL(file)
   }

   return (
      <div className="border-t px-4 py-3 space-y-3">
         <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => setExpanded((value) => !value)}>
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5" /> Garov va ombor nazorati {expanded ? 'yopish' : 'ochish'}
         </Button>
         {expanded && (
            <div className="space-y-4 rounded-lg bg-muted/30 p-3">
               <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Garov takliflari</h4>
                  {loading ? <p className="text-xs text-muted-foreground">Yuklanmoqda...</p> : offers.length === 0 ? (
                     <p className="text-xs text-muted-foreground">Hozircha garov taklifi yo‘q.</p>
                  ) : offers.map((offer) => (
                     <div key={offer.id} className="rounded-lg border bg-background p-3 space-y-2">
                        <div className="flex flex-wrap justify-between gap-2">
                           <strong className="text-sm">{offer.itemName} · {offer.itemType}</strong>
                           <Badge variant={offer.status === 'ACCEPTED' ? 'default' : 'outline'}>{offer.status}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Qiymati: {formatPrice(offer.estimatedValue)} · Holati: {offer.condition}</p>
                        {offer.photos?.map((photo, index) => <img key={index} src={photo} alt="Garov buyumi" className="h-20 w-20 rounded-md border object-cover" />)}
                        {offer.sellerDecisionNote && <p className="text-xs">{offer.sellerDecisionNote}</p>}
                        {['SUBMITTED', 'CHANGES_REQUESTED'].includes(offer.status) && (
                           <div className="space-y-2">
                              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Izoh (ixtiyoriy)" />
                              <div className="flex flex-wrap gap-2">
                                 <Button size="sm" disabled={busy} onClick={() => decide(offer.id, 'ACCEPTED')}>Qabul qilish</Button>
                                 <Button size="sm" variant="outline" disabled={busy} onClick={() => decide(offer.id, 'CHANGES_REQUESTED')}>O‘zgartirish so‘rash</Button>
                                 <Button size="sm" variant="destructive" disabled={busy} onClick={() => decide(offer.id, 'REJECTED')}>Rad etish</Button>
                              </div>
                           </div>
                        )}
                     </div>
                  ))}
               </section>
               {allowCustody && (
                  <section className="space-y-3 border-t pt-3">
                     <h4 className="text-sm font-semibold">Omborga qabul qilish va topshirish</h4>
                     <p className="text-xs text-muted-foreground">Mahsulot va qabul qilingan garov uchun alohida saqlash kodi kiriting. Bu qayd ombor mavjudligini o‘zi tasdiqlamaydi.</p>
                     <form onSubmit={receiveAsset} className="grid gap-2 sm:grid-cols-2">
                        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={assetType} onChange={(e) => setAssetType(e.target.value)}>
                           <option value="RENTED_PRODUCT">Arendaga beriladigan mahsulot</option>
                           <option value="COLLATERAL">Garov buyumi</option>
                        </select>
                        <Input required value={storageCode} onChange={(e) => setStorageCode(e.target.value)} placeholder="Saqlash kodi" />
                        <Input value={conditionNotes} onChange={(e) => setConditionNotes(e.target.value)} placeholder="Qabul paytidagi holati" />
                        <Input type="file" accept="image/*" onChange={(e) => readReceivedPhoto(e.target.files?.[0])} />
                        <Button type="submit" disabled={busy} className="sm:col-span-2">Omborga qabul qilinganini qayd etish</Button>
                     </form>
                     {receivedPhoto && <img src={receivedPhoto} alt="Qabul qilish rasmi" className="h-20 w-20 rounded-md border object-cover" />}
                     <div className="space-y-2">
                        {records.map((record) => (
                           <div key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background p-3 text-xs">
                              <div><strong>{record.assetType === 'COLLATERAL' ? 'Garov' : 'Arenda mahsuloti'}</strong><p className="text-muted-foreground">Kod: {record.storageCode} · {record.conditionNotes || 'Holat qaydi yo‘q'}</p><p>{record.releasedAt ? `Topshirildi: ${record.releasedTo || ''}` : 'Saqlashda'}</p></div>
                              {!record.releasedAt && <Button size="sm" variant="outline" disabled={busy} onClick={() => releaseAsset(record.id)}>Topshirishni qayd etish</Button>}
                           </div>
                        ))}
                     </div>
                  </section>
               )}
            </div>
         )}
      </div>
   )
}

export default function RentalsAdminPage() {
   const { authenticated, isAdmin, isSuperAdmin, isLoadingAuth } = useAuthenticated()
   const canManage = authenticated && (isAdmin || isSuperAdmin)

   const [rentals, setRentals] = useState<RentalRecord[]>([])
   const [loading, setLoading] = useState(true)
   const [loadError, setLoadError] = useState<string | null>(null)
   const [searchQuery, setSearchQuery] = useState('')
   const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PENDING' | 'RETURNED'>('ALL')

   // Modals state
   const [isAddProductOpen, setIsAddProductOpen] = useState(false)
   const [isHandoverOpen, setIsHandoverOpen] = useState(false)
   const [isReturnOpen, setIsReturnOpen] = useState(false)

   // Handover (Berish) Workflow state
   const [handoverStep, setHandoverStep] = useState<'SELECT' | 'AGREEMENT' | 'PHOTOS' | 'SUCCESS'>('SELECT')
   const [selectedRentalForHandover, setSelectedRentalForHandover] = useState<RentalRecord | null>(null)
   const [handoverSearchId, setHandoverSearchId] = useState('')
   const [renterAgreedChecked, setRenterAgreedChecked] = useState(false)
   const [frontPhoto, setFrontPhoto] = useState('')
   const [backPhoto, setBackPhoto] = useState('')
   const [sidePhoto, setSidePhoto] = useState('')
   const [handoverNotes, setHandoverNotes] = useState('')
   const [isSubmittingHandover, setIsSubmittingHandover] = useState(false)

   // Return (Qaytib olish) Workflow state
   const [returnStep, setReturnStep] = useState<'SELECT' | 'INSPECT_AND_PHOTOS' | 'REFUND_DEPOSIT' | 'SUCCESS'>('SELECT')
   const [selectedRentalForReturn, setSelectedRentalForReturn] = useState<RentalRecord | null>(null)
   const [returnSearchId, setReturnSearchId] = useState('')
   const [returnFrontPhoto, setReturnFrontPhoto] = useState('')
   const [returnBackPhoto, setReturnBackPhoto] = useState('')
   const [returnNotes, setReturnNotes] = useState('')
   const [isDepositRefundConfirmed, setIsDepositRefundConfirmed] = useState(false)
   const [isSubmittingReturn, setIsSubmittingReturn] = useState(false)

   // Add Product form state
   const [newProdTitle, setNewProdTitle] = useState('')
   const [newProdPrice, setNewProdPrice] = useState('')
   const [newProdDeposit, setNewProdDeposit] = useState('')
   const [newProdStock, setNewProdStock] = useState('1')
   const [newProdDesc, setNewProdDesc] = useState('')
   const [newProdImage, setNewProdImage] = useState('')
   const [isAddingProduct, setIsAddingProduct] = useState(false)

   async function fetchRentals() {
      try {
         setLoading(true)
         setLoadError(null)
         const res = await fetch('/api/rentals', { cache: 'no-store' })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setLoadError(data.error || 'Arendalar ro‘yxatini yuklab bo‘lmadi.')
            setRentals([])
            return
         }
         setRentals(Array.isArray(data) ? data : [])
      } catch (err) {
         console.error('Failed to fetch rentals:', err)
         setLoadError('Server bilan bog‘lanishda xatolik.')
      } finally {
         setLoading(false)
      }
   }

   async function handleConfirmCashPayment(rentalId: string) {
      try {
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentStatus: 'PAID' }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || 'To‘lovni tasdiqlab bo‘lmadi')
         }
         toast.success('Naqd to‘lov qabul qilindi!')
         await fetchRentals()
      } catch (err: any) {
         toast.error(err?.message || 'Xatolik yuz berdi')
      }
   }

   useEffect(() => {
      if (isLoadingAuth) return
      if (!canManage) {
         setLoading(false)
         return
      }
      fetchRentals()
   }, [isLoadingAuth, canManage])

   // Start Handover flow
   function startHandoverFlow(rental?: RentalRecord) {
      if (rental) {
         setSelectedRentalForHandover(rental)
         setHandoverStep('AGREEMENT')
      } else {
         setSelectedRentalForHandover(null)
         setHandoverSearchId('')
         setHandoverStep('SELECT')
      }
      setRenterAgreedChecked(false)
      setFrontPhoto('')
      setBackPhoto('')
      setSidePhoto('')
      setHandoverNotes('')
      setIsHandoverOpen(true)
   }

   // Start Return flow
   function startReturnFlow(rental?: RentalRecord) {
      if (rental) {
         setSelectedRentalForReturn(rental)
         setReturnStep('INSPECT_AND_PHOTOS')
      } else {
         setSelectedRentalForReturn(null)
         setReturnSearchId('')
         setReturnStep('SELECT')
      }
      setReturnFrontPhoto('')
      setReturnBackPhoto('')
      setReturnNotes('')
      setIsDepositRefundConfirmed(false)
      setIsReturnOpen(true)
   }

   // Handle Handover Submission
   async function handleCompleteHandover() {
      if (!selectedRentalForHandover) return
      try {
         setIsSubmittingHandover(true)
         const photos = [frontPhoto, backPhoto, sidePhoto].filter(Boolean)
         if (photos.length === 0) {
            // default fallback photos if user didn't upload
            photos.push(selectedRentalForHandover.productImage)
         }

         const res = await fetch(`/api/rentals/${selectedRentalForHandover.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               status: 'ACTIVE',
               renterAgreed: true,
               agreementDetails: {
                  damageLiability: true,
                  criminalLiabilityWarning: true,
                  acceptedByCustomer: true,
               },
               handoverPhotos: photos,
               handoverNotes: handoverNotes.trim(),
            }),
         })

         if (!res.ok) {
            throw new Error('Topshirish ma’lumotlarini saqlab bo‘lmadi')
         }

         setHandoverStep('SUCCESS')
         await fetchRentals()
         toast.success('Mahsulot muvaffaqiyatli arendaga berildi!')
      } catch (err: any) {
         console.error('Handover error:', err)
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingHandover(false)
      }
   }

   // Handle Return Submission
   async function handleCompleteReturn() {
      if (!selectedRentalForReturn) return
      try {
         setIsSubmittingReturn(true)
         const photos = [returnFrontPhoto, returnBackPhoto].filter(Boolean)
         if (photos.length === 0) {
            photos.push(selectedRentalForReturn.productImage)
         }

         const res = await fetch(`/api/rentals/${selectedRentalForReturn.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               status: 'RETURNED',
               isDepositRefunded: true,
               depositRefundAmount: selectedRentalForReturn.deposit,
               returnPhotos: photos,
               returnNotes: returnNotes.trim(),
            }),
         })

         if (!res.ok) {
            throw new Error('Qaytarish ma’lumotlarini saqlab bo‘lmadi')
         }

         setReturnStep('SUCCESS')
         await fetchRentals()
         toast.success('Mahsulot topshirildi va zalog qaytarildi!')
      } catch (err: any) {
         console.error('Return error:', err)
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsSubmittingReturn(false)
      }
   }

   // Handle Add Product Submit
   async function handleAddProductSubmit(e: React.FormEvent) {
      e.preventDefault()
      try {
         setIsAddingProduct(true)
         const res = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               title: newProdTitle.trim(),
               price: Number(newProdPrice),
               deposit: Number(newProdDeposit) || Number(newProdPrice) * 0.5,
               stock: Number(newProdStock) || 1,
               description: newProdDesc.trim(),
               images: newProdImage ? [newProdImage.trim()] : undefined,
            }),
         })

         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error || data.message || 'Mahsulot qo‘shib bo‘lmadi')
         }

         toast.success('Yangi arenda mahsuloti muvaffaqiyatli qo‘shildi!')
         setIsAddProductOpen(false)
         // Reset form
         setNewProdTitle('')
         setNewProdPrice('')
         setNewProdDeposit('')
         setNewProdStock('1')
         setNewProdDesc('')
         setNewProdImage('')
      } catch (err: any) {
         console.error('Add product error:', err)
         toast.error(err?.message || 'Xatolik yuz berdi')
      } finally {
         setIsAddingProduct(false)
      }
   }

   // File reader helper for photos
   const handleImageUpload = (
      e: React.ChangeEvent<HTMLInputElement>,
      setter: (val: string) => void
   ) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onloadend = () => {
         setter(reader.result as string)
      }
      reader.readAsDataURL(file)
   }

   // Filter logic
   const filteredRentals = rentals.filter((r) => {
      const matchesSearch =
         r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
         r.productTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
         r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
         r.customerPhone.toLowerCase().includes(searchQuery.toLowerCase())

      if (!matchesSearch) return false

      if (statusFilter === 'ACTIVE') return r.status === 'ACTIVE'
      if (statusFilter === 'PENDING') return r.status === 'PENDING'
      if (statusFilter === 'RETURNED') return r.status === 'RETURNED'
      return true
   })

   if (isLoadingAuth) {
      return (
         <div className="max-w-7xl mx-auto py-16 text-center text-sm text-muted-foreground">
            Huquqlar tekshirilmoqda...
         </div>
      )
   }

   if (!canManage) {
      return (
         <div className="max-w-lg mx-auto my-16 p-8 border rounded-2xl text-center space-y-4 bg-card">
            <div className="h-14 w-14 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 mx-auto flex items-center justify-center">
               <ShieldOff className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold">Kirish taqiqlangan</h2>
            <p className="text-xs text-muted-foreground">
               Ushbu sahifa faqat administratorlar uchun mo‘ljallangan. Agar administrator bo‘lsangiz, admin paneli orqali kiring.
            </p>
            <div className="flex gap-2 justify-center">
               <Link href="/my-rentals">
                  <Button variant="outline" className="text-xs">Mening arendalarim</Button>
               </Link>
               <Link href="/admin">
                  <Button className="text-xs font-bold">Admin paneliga o‘tish</Button>
               </Link>
            </div>
         </div>
      )
   }

   return (
      <div className="space-y-6 max-w-7xl mx-auto pb-16 font-['Plus_Jakarta_Sans',sans-serif]">
         {loadError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs">
               <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
               <span>{loadError}</span>
            </div>
         )}
         {/* Top Header */}
         <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b pb-5">
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="bg-[#E3B04B]/15 text-[#B8860B] dark:text-[#E3B04B] border-[#E3B04B]/30 font-mono text-[11px]">
                     ADMIN & SOTUVCHI PANELI
                  </Badge>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[11px] font-semibold gap-1">
                     <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                     PostgreSQL asosiy baza
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">
                     Jami: {rentals.length} ta arenda
                  </span>
               </div>
               <h1 className="font-['Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
                  <Package className="h-7 w-7 text-primary" />
                  Arenda Boshqaruvi va Topshirish Tizimi
               </h1>
               <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl">
                  Mahsulot qo‘shish, arendani qonuniy shartnoma va foto-fiksatsiya bilan berish hamda qaytarib olish.
               </p>
            </div>

            {/* 3 Main Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
               <Button
                  onClick={() => setIsAddProductOpen(true)}
                  className="text-xs font-bold gap-1.5 h-10 px-4 bg-[#1A1A18] dark:bg-white text-white dark:text-[#1A1A18] hover:opacity-90 shadow-xs cursor-pointer"
               >
                  <Plus className="h-4 w-4" />
                  Mahsulot qo‘shish
               </Button>

               <Button
                  onClick={() => startHandoverFlow()}
                  className="text-xs font-bold gap-1.5 h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
               >
                  <Camera className="h-4 w-4" />
                  Arendani berish
               </Button>

               <Button
                  onClick={() => startReturnFlow()}
                  variant="outline"
                  className="text-xs font-bold gap-1.5 h-10 px-4 border-[#E3B04B] text-[#B8860B] dark:text-[#E3B04B] hover:bg-[#E3B04B]/10 cursor-pointer"
               >
                  <RotateCcw className="h-4 w-4" />
                  Qaytarib olish
               </Button>
            </div>
         </div>

         {/* Stats Row */}
         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card className="bg-muted/40 border">
               <CardContent className="p-4">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Faol Arendalar</p>
                  <p className="text-2xl font-bold font-mono mt-1 text-emerald-600">
                     {rentals.filter((r) => r.status === 'ACTIVE').length} ta
                  </p>
               </CardContent>
            </Card>
            <Card className="bg-muted/40 border">
               <CardContent className="p-4">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Topshirilishi kutilayotgan</p>
                  <p className="text-2xl font-bold font-mono mt-1 text-amber-600">
                     {rentals.filter((r) => r.status === 'PENDING').length} ta
                  </p>
               </CardContent>
            </Card>
            <Card className="bg-muted/40 border">
               <CardContent className="p-4">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Qaytarib olingan</p>
                  <p className="text-2xl font-bold font-mono mt-1 text-blue-600">
                     {rentals.filter((r) => r.status === 'RETURNED').length} ta
                  </p>
               </CardContent>
            </Card>
            <Card className="bg-muted/40 border">
               <CardContent className="p-4">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Depozitlar (Zalog)</p>
                  <p className="text-2xl font-bold font-mono mt-1 text-[#E3B04B]">
                     {formatPrice(rentals.reduce((acc, r) => acc + (r.deposit || 0), 0))}
                  </p>
               </CardContent>
            </Card>
         </div>

         {/* Search & Status Filters */}
         <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 max-w-md">
               <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
               <Input
                  placeholder="ID raqami, mahsulot nomi yoki mijoz bo‘yicha qidirish..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-xs sm:text-sm bg-background"
               />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
               <Button
                  size="sm"
                  variant={statusFilter === 'ALL' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('ALL')}
                  className="text-xs h-8"
               >
                  Barchasi
               </Button>
               <Button
                  size="sm"
                  variant={statusFilter === 'ACTIVE' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('ACTIVE')}
                  className="text-xs h-8 text-emerald-600"
               >
                  Berilgan (Faol)
               </Button>
               <Button
                  size="sm"
                  variant={statusFilter === 'PENDING' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('PENDING')}
                  className="text-xs h-8 text-amber-600"
               >
                  Kutilmoqda
               </Button>
               <Button
                  size="sm"
                  variant={statusFilter === 'RETURNED' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('RETURNED')}
                  className="text-xs h-8 text-blue-600"
               >
                  Qaytarilgan
               </Button>
            </div>
         </div>

         {/* Rentals Table / List */}
         <div className="space-y-3">
            {loading ? (
               <Card className="p-12 text-center text-sm text-muted-foreground">
                  Arendalar ro‘yxati yuklanmoqda...
               </Card>
            ) : filteredRentals.length === 0 ? (
               <Card className="p-12 text-center text-sm text-muted-foreground space-y-2">
                  <p>Hech qanday arenda topilmadi.</p>
                  <Button
                     size="sm"
                     variant="outline"
                     onClick={() => startHandoverFlow()}
                     className="text-xs"
                  >
                     Yangi arendani rasmiylashtirish
                  </Button>
               </Card>
            ) : (
               filteredRentals.map((rental) => {
                  const hasHandoverPhotos = (rental.handoverPhotos?.length || 0) > 0
                  const hasReturnPhotos = (rental.returnPhotos?.length || 0) > 0

                  return (
                     <Card
                        key={rental.id}
                        className="overflow-hidden border hover:border-primary/40 transition-colors shadow-xs"
                     >
                        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                           {/* Left info */}
                           <div className="flex items-start gap-4">
                              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg overflow-hidden bg-muted border shrink-0">
                                 <img
                                    src={rental.productImage}
                                    alt={rental.productTitle}
                                    className="h-full w-full object-cover"
                                 />
                              </div>

                              <div className="space-y-1">
                                 <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-muted text-foreground">
                                       #{rental.id}
                                    </span>
                                    {rental.status === 'ACTIVE' && (
                                       <Badge className="bg-emerald-600 text-white text-[10px]">
                                          Berilgan / Arendada
                                       </Badge>
                                    )}
                                    {rental.status === 'PENDING' && (
                                       <Badge className="bg-amber-600 text-white text-[10px]">
                                          Topshirilishi kutilmoqda
                                       </Badge>
                                    )}
                                    {rental.status === 'RETURNED' && (
                                       <Badge className="bg-blue-600 text-white text-[10px]">
                                          Qaytarib topshirilgan
                                       </Badge>
                                    )}
                                    {rental.renterAgreed && (
                                       <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-[10px] gap-1">
                                          <Check className="h-3 w-3" /> Shartnoma imzolangan
                                       </Badge>
                                    )}
                                    <Badge
                                       variant="outline"
                                       className={`text-[10px] font-mono ${
                                          rental.paymentStatus === 'PAID'
                                             ? 'border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                                             : rental.paymentStatus === 'AWAITING_CASH_PAYMENT'
                                             ? 'border-amber-500/50 text-amber-700 dark:text-amber-300'
                                             : 'border-blue-500/50 text-blue-700 dark:text-blue-300'
                                       }`}
                                    >
                                       {METHOD_TEXT[rental.paymentMethod] || rental.paymentMethod}:{' '}
                                       {PAYMENT_STATUS_TEXT[rental.paymentStatus] || rental.paymentStatus}
                                    </Badge>
                                 </div>

                                 <h3 className="font-semibold text-base text-foreground">
                                    {rental.productTitle}
                                 </h3>

                                 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-0.5">
                                    <span className="flex items-center gap-1">
                                       <User className="h-3.5 w-3.5 text-primary" />
                                       {rental.customerName}
                                    </span>
                                    <span className="flex items-center gap-1 font-mono">
                                       <Phone className="h-3.5 w-3.5" />
                                       {rental.customerPhone}
                                    </span>
                                    <span className="flex items-center gap-1">
                                       <CalendarIcon className="h-3.5 w-3.5 text-amber-500" />
                                       {rental.startDate} — {rental.endDate} ({rental.days} kun)
                                    </span>
                                 </div>

                                 {/* Photo Badges */}
                                 <div className="flex items-center gap-2 pt-1 text-[11px]">
                                    {hasHandoverPhotos ? (
                                       <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                                          <Camera className="h-3 w-3" /> Berish rasmlari: {rental.handoverPhotos?.length} ta
                                       </span>
                                    ) : (
                                       <span className="text-muted-foreground italic">
                                          Berish rasmi olinmagan
                                       </span>
                                    )}
                                    {hasReturnPhotos && (
                                       <span className="text-blue-700 dark:text-blue-400 font-medium flex items-center gap-1">
                                          <CheckCircle className="h-3 w-3" /> Qaytarish rasmlari: {rental.returnPhotos?.length} ta
                                       </span>
                                    )}
                                 </div>
                              </div>
                           </div>

                           {/* Right Financials & Action Buttons */}
                           <div className="flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 shrink-0">
                              <div className="text-left sm:text-right">
                                 <p className="text-xs text-muted-foreground">
                                    Jami: <span className="font-bold text-foreground font-mono text-sm">{formatPrice(rental.totalAmount)}</span>
                                 </p>
                                 <p className="text-xs text-muted-foreground">
                                    Zalog (Depozit): <span className="font-semibold text-[#E3B04B] font-mono">{formatPrice(rental.deposit)}</span>
                                    {rental.isDepositRefunded ? (
                                       <span className="text-emerald-600 font-medium ml-1.5">(Qaytarilgan)</span>
                                    ) : (
                                       <span className="text-amber-600 font-medium ml-1.5">(Omborda)</span>
                                    )}
                                 </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                 {rental.paymentStatus === 'AWAITING_CASH_PAYMENT' && (
                                    <Button
                                       size="sm"
                                       variant="outline"
                                       onClick={() => handleConfirmCashPayment(rental.id)}
                                       className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-xs h-8 gap-1.5 cursor-pointer"
                                    >
                                       <Banknote className="h-3.5 w-3.5" />
                                       Naqd to‘lovni tasdiqlash
                                    </Button>
                                 )}
                                 {/* If Pending: Can Handover */}
                                 {rental.status === 'PENDING' && (
                                    <Button
                                       size="sm"
                                       onClick={() => startHandoverFlow(rental)}
                                       className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 gap-1.5 cursor-pointer"
                                    >
                                       <Camera className="h-3.5 w-3.5" />
                                       Arendaga berish
                                    </Button>
                                 )}

                                 {/* If Active: Can Return */}
                                 {rental.status === 'ACTIVE' && (
                                    <Button
                                       size="sm"
                                       onClick={() => startReturnFlow(rental)}
                                       className="bg-[#E3B04B] hover:bg-[#d4a03a] text-[#1A1A18] font-bold text-xs h-8 gap-1.5 cursor-pointer"
                                    >
                                       <RotateCcw className="h-3.5 w-3.5" />
                                       Qaytarib olish
                                    </Button>
                                 )}

                                 {/* View Photos & Details */}
                                 {(hasHandoverPhotos || hasReturnPhotos) && (
                                    <Button
                                       size="sm"
                                       variant="outline"
                                       onClick={() => {
                                          setSelectedRentalForReturn(rental)
                                          setReturnStep('INSPECT_AND_PHOTOS')
                                          setIsReturnOpen(true)
                                       }}
                                       className="text-xs h-8 gap-1 cursor-pointer"
                                    >
                                       <Eye className="h-3.5 w-3.5" />
                                       Rasmlar
                                    </Button>
                                 )}
                              </div>
                           </div>
                        </div>
                        <RentalCollateralManager rentalId={rental.id} allowCustody={isAdmin || isSuperAdmin} />
                     </Card>
                  )
               })
            )}
         </div>

         {/* ========================================================================= */}
         {/* 1. MODAL: MAHSULOT QO'SHISH (ADD PRODUCT)                                */}
         {/* ========================================================================= */}
         {isAddProductOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
               <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-2xl border max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                  <button
                     onClick={() => setIsAddProductOpen(false)}
                     className="absolute right-4 top-4 p-1 rounded-full text-muted-foreground hover:bg-muted"
                  >
                     <X className="h-5 w-5" />
                  </button>

                  <div className="mb-5 space-y-1">
                     <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                        <Plus className="h-5 w-5" />
                     </div>
                     <h2 className="font-['Space_Grotesk',sans-serif] text-xl font-bold">
                        Yangi arenda mahsuloti qo‘shish
                     </h2>
                     <p className="text-xs text-muted-foreground">
                        Katalogga yangi buyum qo‘shing. U darhol mijozlar va arenda ro‘yxatida paydo bo‘ladi.
                     </p>
                  </div>

                  <form onSubmit={handleAddProductSubmit} className="space-y-4">
                     <div>
                        <Label className="text-xs font-semibold">Mahsulot nomi *</Label>
                        <Input
                           placeholder="Masalan: Sony Alpha A7 IV Kamera"
                           value={newProdTitle}
                           onChange={(e) => setNewProdTitle(e.target.value)}
                           required
                           className="text-xs sm:text-sm mt-1"
                        />
                     </div>

                     <div className="grid grid-cols-2 gap-3">
                        <div>
                           <Label className="text-xs font-semibold">Kunlik arenda narxi (so‘m) *</Label>
                           <Input
                              type="number"
                              step="1000"
                              placeholder="150000"
                              value={newProdPrice}
                              onChange={(e) => setNewProdPrice(e.target.value)}
                              required
                              className="text-xs sm:text-sm mt-1 font-mono"
                           />
                        </div>
                        <div>
                           <Label className="text-xs font-semibold">Zalog summasi (so‘m)</Label>
                           <Input
                              type="number"
                              step="1000"
                              placeholder="75000"
                              value={newProdDeposit}
                              onChange={(e) => setNewProdDeposit(e.target.value)}
                              className="text-xs sm:text-sm mt-1 font-mono"
                           />
                        </div>
                     </div>

                     <div>
                        <Label className="text-xs font-semibold">Mavjud miqdori (Omborda)</Label>
                        <Input
                           type="number"
                           value={newProdStock}
                           onChange={(e) => setNewProdStock(e.target.value)}
                           className="text-xs sm:text-sm mt-1 font-mono"
                        />
                     </div>

                     <div>
                        <Label className="text-xs font-semibold">Mahsulot rasmi</Label>
                        <div className="space-y-2 mt-1">
                           <Input
                              placeholder="Rasm URL manzili yoki pastdan fayl yuklang"
                              value={newProdImage}
                              onChange={(e) => setNewProdImage(e.target.value)}
                              className="text-xs"
                           />
                           <div className="flex items-center gap-2">
                              <label className="flex-1 cursor-pointer">
                                 <div className="border border-dashed rounded-lg py-2.5 px-3 text-center text-xs text-muted-foreground hover:bg-muted/50 flex items-center justify-center gap-2">
                                    <Upload className="h-4 w-4" />
                                    <span>Qurilmadan rasm yuklash</span>
                                 </div>
                                 <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleImageUpload(e, setNewProdImage)}
                                 />
                              </label>
                           </div>
                           {newProdImage && (
                              <div className="h-20 w-20 rounded border overflow-hidden mt-2">
                                 <img src={newProdImage} alt="Preview" className="h-full w-full object-cover" />
                              </div>
                           )}
                        </div>
                     </div>

                     <div>
                        <Label className="text-xs font-semibold">Qisqacha tavsif</Label>
                        <Textarea
                           rows={3}
                           placeholder="Mahsulotning texnik holati, komplekti va qo‘shimchalari..."
                           value={newProdDesc}
                           onChange={(e) => setNewProdDesc(e.target.value)}
                           className="text-xs resize-none"
                        />
                     </div>

                     <div className="pt-2 flex justify-end gap-2">
                        <Button
                           type="button"
                           variant="outline"
                           onClick={() => setIsAddProductOpen(false)}
                           className="text-xs"
                        >
                           Bekor qilish
                        </Button>
                        <Button
                           type="submit"
                           disabled={isAddingProduct || !newProdTitle.trim() || !newProdPrice}
                           className="text-xs font-bold gap-2"
                        >
                           <Check className="h-4 w-4" />
                           {isAddingProduct ? 'Qo‘shilmoqda...' : 'Katalogga saqlash'}
                        </Button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {/* ========================================================================= */}
         {/* 2. MODAL: ARENDANI BERISH (HANDOVER WORKFLOW)                             */}
         {/* ========================================================================= */}
         {isHandoverOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
               <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-900 p-6 sm:p-7 shadow-2xl border max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                  <button
                     onClick={() => setIsHandoverOpen(false)}
                     className="absolute right-4 top-4 p-1 rounded-full text-muted-foreground hover:bg-muted"
                  >
                     <X className="h-5 w-5" />
                  </button>

                  {/* Flow Header */}
                  <div className="mb-6 pb-3 border-b flex items-center justify-between">
                     <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                           {handoverStep === 'SELECT' && '1'}
                           {handoverStep === 'AGREEMENT' && '2'}
                           {handoverStep === 'PHOTOS' && '3'}
                           {handoverStep === 'SUCCESS' && '✓'}
                        </div>
                        <div>
                           <h2 className="font-['Space_Grotesk',sans-serif] text-lg font-bold">
                              Arendani Berish Jarayoni
                           </h2>
                           <p className="text-[11px] text-muted-foreground">
                              {handoverStep === 'SELECT' && '1-qadam: Mahsulot yoki arenda raqamini kiriting'}
                              {handoverStep === 'AGREEMENT' && '2-qadam: Mijozning moddiy va jinoiy javobgarlik shartnomasi'}
                              {handoverStep === 'PHOTOS' && '3-qadam: Mahsulot holatini rasmga olish (Oldi, orqa, yonbosh)'}
                              {handoverStep === 'SUCCESS' && 'Mahsulot muvaffaqiyatli topshirildi!'}
                           </p>
                        </div>
                     </div>
                  </div>

                  {/* STEP 1: SELECT RENTAL BY ID */}
                  {handoverStep === 'SELECT' && (
                     <div className="space-y-4">
                        <p className="text-xs text-muted-foreground">
                           Mijoz aytgan arenda raqamini (ID) kiriting yoki pastdagi ro‘yxatdan tanlang:
                        </p>
                        <div className="flex gap-2">
                           <Input
                              placeholder="Masalan: rent_101 yoki mijoz ismi"
                              value={handoverSearchId}
                              onChange={(e) => setHandoverSearchId(e.target.value)}
                              className="text-xs sm:text-sm font-mono"
                           />
                           <Button
                              onClick={() => {
                                 const found = rentals.find(
                                    (r) =>
                                       r.id.toLowerCase() === handoverSearchId.trim().toLowerCase() ||
                                       r.customerName.toLowerCase().includes(handoverSearchId.trim().toLowerCase())
                                 )
                                 if (found) {
                                    setSelectedRentalForHandover(found)
                                    setHandoverStep('AGREEMENT')
                                 } else {
                                    toast.error('Bunday ID bo‘yicha arenda topilmadi')
                                 }
                              }}
                              className="text-xs font-bold"
                           >
                              Topish va Berish
                           </Button>
                        </div>

                        <div className="pt-2">
                           <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                              Yoki kutilayotgan arendalardan tanlang:
                           </span>
                           <div className="space-y-2 max-h-60 overflow-y-auto">
                              {rentals
                                 .filter((r) => r.status === 'PENDING' || r.status === 'ACTIVE')
                                 .map((r) => (
                                    <div
                                       key={r.id}
                                       onClick={() => {
                                          setSelectedRentalForHandover(r)
                                          setHandoverStep('AGREEMENT')
                                       }}
                                       className="p-3 rounded-lg border hover:border-emerald-500 bg-muted/30 hover:bg-muted/60 flex items-center justify-between cursor-pointer transition-all"
                                    >
                                       <div>
                                          <p className="font-semibold text-xs text-foreground">
                                             #{r.id} — {r.productTitle}
                                          </p>
                                          <p className="text-[11px] text-muted-foreground">
                                             Mijoz: {r.customerName} ({r.customerPhone})
                                          </p>
                                       </div>
                                       <ArrowRight className="h-4 w-4 text-emerald-600" />
                                    </div>
                                 ))}
                           </div>
                        </div>
                     </div>
                  )}

                  {/* STEP 2: LEGAL AGREEMENT & RESPONSIBILITY */}
                  {handoverStep === 'AGREEMENT' && selectedRentalForHandover && (
                     <div className="space-y-5 animate-in fade-in">
                        {/* Summary banner */}
                        <div className="p-3 rounded-lg bg-muted/60 border flex items-center justify-between">
                           <div>
                              <p className="font-bold text-xs text-foreground">
                                 #{selectedRentalForHandover.id} — {selectedRentalForHandover.productTitle}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                 Arenda oluvchi: {selectedRentalForHandover.customerName} ({selectedRentalForHandover.customerPhone})
                              </p>
                           </div>
                           <Badge variant="outline" className="font-mono text-xs">
                              Zalog: {formatPrice(selectedRentalForHandover.deposit)}
                           </Badge>
                        </div>

                        {/* Exact Required Legal Text */}
                        <div className="rounded-xl border-2 border-amber-300 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3.5">
                           <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                              <ShieldAlert className="h-4 w-4" />
                              Arendani qabul qiluvchining rasmiy majburiyati va ogohlantirish
                           </div>

                           <div className="space-y-3 text-xs text-[#1A1A18] dark:text-neutral-200 leading-relaxed">
                              {/* Requirement 1 */}
                              <div className="p-3 rounded-lg bg-white dark:bg-neutral-900 border">
                                 <span className="font-bold text-primary block mb-1">
                                    1. Moddiy javobgarlik sharti:
                                 </span>
                                 <p className="font-medium">
                                    «Men mahsulot shikastlansa, nosoz holatga kelsa yoki yo‘qolsa, barcha moddiy javobgarlikni to‘liq o‘z zimmamga olishga roziman va uning yangisini olib beraman yoki yetkazilgan zararni to‘liq qoplayman.»
                                 </p>
                              </div>

                              {/* Requirement 2 */}
                              <div className="p-3 rounded-lg bg-white dark:bg-neutral-900 border">
                                 <span className="font-bold text-red-600 dark:text-red-400 block mb-1">
                                    2. Qonuniy va jinoiy javobgarlik ogohlantirishi:
                                 </span>
                                 <p className="font-medium">
                                    «Agar arendaga olingan mahsulotni belgilangan muddatda qaytarmasam yoki o‘zlashtirib yuborsam, O‘zbekiston Respublikasi Jinoyat Kodeksining 168-moddasi (Firibgarlik) va 167-moddasi (O‘zlashtirish yoki rastrata qilish) bo‘yicha to‘g‘ridan-to‘g‘ri jinoiy javobgarlikka tortilishim haqida menga tushuntirildi va ogohlantirildim.»
                                 </p>
                              </div>
                           </div>

                           {/* Agreement Checkbox */}
                           <label className="flex items-start gap-2.5 pt-2 cursor-pointer select-none">
                              <input
                                 type="checkbox"
                                 checked={renterAgreedChecked}
                                 onChange={(e) => setRenterAgreedChecked(e.target.checked)}
                                 className="mt-0.5 h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span className="text-xs font-bold text-foreground">
                                 Yuqoridagi moddiy va jinoiy javobgarlik shartlarini o‘qib chiqdim, to‘liq tushundim va roziman.
                              </span>
                           </label>
                        </div>

                        <div className="flex justify-between items-center pt-2">
                           <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setHandoverStep('SELECT')}
                              className="text-xs"
                           >
                              Ortga
                           </Button>

                           <Button
                              disabled={!renterAgreedChecked}
                              onClick={() => setHandoverStep('PHOTOS')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 cursor-pointer"
                           >
                              <Check className="h-4 w-4" />
                              O‘qib chiqdim, roziman (Rasmga olishga o‘tish)
                           </Button>
                        </div>
                     </div>
                  )}

                  {/* STEP 3: CAPTURE PHOTOS (ORQA, OLDI, YONBOSH) */}
                  {handoverStep === 'PHOTOS' && selectedRentalForHandover && (
                     <div className="space-y-5 animate-in fade-in">
                        <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                           <p className="font-bold flex items-center gap-1.5">
                              <Camera className="h-4 w-4" />
                              Mahsulot holatini rasmga oling
                           </p>
                           <p className="text-[11px] opacity-90 mt-0.5">
                              Topshirilayotgan mahsulotning oldi, orqasi va yonbosh tomonlarini rasmga oling. Ushbu rasmlar databazaga saqlanadi va qaytarishda tekshiriladi.
                           </p>
                        </div>

                        {/* 3 Photo slots */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                           {/* 1. Oldi tomoni */}
                           <div className="border rounded-xl p-3 bg-muted/30 text-center space-y-2">
                              <span className="font-semibold text-xs text-foreground block">
                                 1. Old tomoni rasmi
                              </span>
                              <div className="h-32 rounded-lg border bg-background overflow-hidden flex items-center justify-center relative">
                                 {frontPhoto ? (
                                    <img src={frontPhoto} alt="Oldi" className="h-full w-full object-cover" />
                                 ) : (
                                    <div className="text-muted-foreground text-xs flex flex-col items-center gap-1 p-2">
                                       <Camera className="h-6 w-6 opacity-40" />
                                       <span>Oldi rasm</span>
                                    </div>
                                 )}
                              </div>
                              <label className="block cursor-pointer">
                                 <div className="w-full py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded text-center transition-colors">
                                    {frontPhoto ? 'O‘zgartirish' : 'Rasmga olish'}
                                 </div>
                                 <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleImageUpload(e, setFrontPhoto)}
                                 />
                              </label>
                           </div>

                           {/* 2. Orqa tomoni */}
                           <div className="border rounded-xl p-3 bg-muted/30 text-center space-y-2">
                              <span className="font-semibold text-xs text-foreground block">
                                 2. Orqa tomoni rasmi
                              </span>
                              <div className="h-32 rounded-lg border bg-background overflow-hidden flex items-center justify-center relative">
                                 {backPhoto ? (
                                    <img src={backPhoto} alt="Orqa" className="h-full w-full object-cover" />
                                 ) : (
                                    <div className="text-muted-foreground text-xs flex flex-col items-center gap-1 p-2">
                                       <Camera className="h-6 w-6 opacity-40" />
                                       <span>Orqa rasm</span>
                                    </div>
                                 )}
                              </div>
                              <label className="block cursor-pointer">
                                 <div className="w-full py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded text-center transition-colors">
                                    {backPhoto ? 'O‘zgartirish' : 'Rasmga olish'}
                                 </div>
                                 <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleImageUpload(e, setBackPhoto)}
                                 />
                              </label>
                           </div>

                           {/* 3. Yonbosh tomoni */}
                           <div className="border rounded-xl p-3 bg-muted/30 text-center space-y-2">
                              <span className="font-semibold text-xs text-foreground block">
                                 3. Yonbosh / Nuqsonlar
                              </span>
                              <div className="h-32 rounded-lg border bg-background overflow-hidden flex items-center justify-center relative">
                                 {sidePhoto ? (
                                    <img src={sidePhoto} alt="Yonbosh" className="h-full w-full object-cover" />
                                 ) : (
                                    <div className="text-muted-foreground text-xs flex flex-col items-center gap-1 p-2">
                                       <Camera className="h-6 w-6 opacity-40" />
                                       <span>Yonbosh rasm</span>
                                    </div>
                                 )}
                              </div>
                              <label className="block cursor-pointer">
                                 <div className="w-full py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded text-center transition-colors">
                                    {sidePhoto ? 'O‘zgartirish' : 'Rasmga olish'}
                                 </div>
                                 <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleImageUpload(e, setSidePhoto)}
                                 />
                              </label>
                           </div>
                        </div>

                        {/* Quick preset filler button for testing/demo */}
                        {(!frontPhoto || !backPhoto || !sidePhoto) && (
                           <button
                              type="button"
                              onClick={() => {
                                 setFrontPhoto(selectedRentalForHandover.productImage)
                                 setBackPhoto('https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80')
                                 setSidePhoto('https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=600&auto=format&fit=crop&q=80')
                              }}
                              className="text-[11px] text-muted-foreground underline hover:text-primary block text-right"
                           >
                              (Demo: Namunaviy rasmlarni avtomatik joylash)
                           </button>
                        )}

                        <div>
                           <Label className="text-xs font-semibold">Qo‘shimcha izoh yoki mavjud chiziqlar haqida qayd:</Label>
                           <Input
                              placeholder="Masalan: Korpusda kichik mikroskopik chiziq bor, qolgan joyi butun"
                              value={handoverNotes}
                              onChange={(e) => setHandoverNotes(e.target.value)}
                              className="text-xs mt-1"
                           />
                        </div>

                        <div className="flex justify-between items-center pt-2">
                           <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setHandoverStep('AGREEMENT')}
                              className="text-xs"
                           >
                              Ortga
                           </Button>

                           <Button
                              disabled={isSubmittingHandover}
                              onClick={handleCompleteHandover}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 cursor-pointer h-10 px-6 shadow-sm"
                           >
                              <CheckCircle className="h-4 w-4" />
                              {isSubmittingHandover ? 'Saqlanmoqda...' : 'Rasmlarni saqlash va mahsulotni berish'}
                           </Button>
                        </div>
                     </div>
                  )}

                  {/* STEP 4: SUCCESS WITH CHECKMARK (GALOCHKA) */}
                  {handoverStep === 'SUCCESS' && (
                     <div className="py-8 text-center space-y-4 animate-in zoom-in-95">
                        <div className="h-20 w-20 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 mx-auto flex items-center justify-center border-4 border-emerald-500/20 shadow-lg">
                           <Check className="h-10 w-10 stroke-[3]" />
                        </div>

                        <div className="space-y-1">
                           <h3 className="font-['Space_Grotesk',sans-serif] text-2xl font-bold text-emerald-600">
                              Mahsulot muvaffaqiyatli berildi!
                           </h3>
                           <p className="text-xs text-muted-foreground max-w-md mx-auto">
                              Mijozning javobgarlik roziligi va mahsulotning ayni paytdagi holat rasmlari databazaga saqlab qo‘yildi. Arenda faol holatga o‘tdi.
                           </p>
                        </div>

                        <div className="pt-4">
                           <Button
                              onClick={() => setIsHandoverOpen(false)}
                              className="text-xs font-bold px-8 h-10 cursor-pointer"
                           >
                              Yopish
                           </Button>
                        </div>
                     </div>
                  )}
               </div>
            </div>
         )}

         {/* ========================================================================= */}
         {/* 3. MODAL: ARENDANI QAYTIB OLISH (RETURN WORKFLOW)                         */}
         {/* ========================================================================= */}
         {isReturnOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
               <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-900 p-6 sm:p-7 shadow-2xl border max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                  <button
                     onClick={() => setIsReturnOpen(false)}
                     className="absolute right-4 top-4 p-1 rounded-full text-muted-foreground hover:bg-muted"
                  >
                     <X className="h-5 w-5" />
                  </button>

                  {/* Header */}
                  <div className="mb-6 pb-3 border-b flex items-center justify-between">
                     <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center font-bold text-xs">
                           <RotateCcw className="h-4 w-4" />
                        </div>
                        <div>
                           <h2 className="font-['Space_Grotesk',sans-serif] text-lg font-bold">
                              Arendani Qaytib Olish Jarayoni
                           </h2>
                           <p className="text-[11px] text-muted-foreground">
                              Eski rasmlar bilan solishtirish, yangi holatni rasmga olish va zalog qaytarish.
                           </p>
                        </div>
                     </div>
                  </div>

                  {/* STEP 1: SELECT RENTAL BY ID */}
                  {returnStep === 'SELECT' && (
                     <div className="space-y-4">
                        <p className="text-xs text-muted-foreground">
                           Qaytarilayotgan mahsulot yoki arenda ID raqamini kiriting:
                        </p>
                        <div className="flex gap-2">
                           <Input
                              placeholder="Masalan: rent_101 yoki mijoz ismi"
                              value={returnSearchId}
                              onChange={(e) => setReturnSearchId(e.target.value)}
                              className="text-xs sm:text-sm font-mono"
                           />
                           <Button
                              onClick={() => {
                                 const found = rentals.find(
                                    (r) =>
                                       r.id.toLowerCase() === returnSearchId.trim().toLowerCase() ||
                                       r.customerName.toLowerCase().includes(returnSearchId.trim().toLowerCase())
                                 )
                                 if (found) {
                                    setSelectedRentalForReturn(found)
                                    setReturnStep('INSPECT_AND_PHOTOS')
                                 } else {
                                    toast.error('Bunday ID bo‘yicha arenda topilmadi')
                                 }
                              }}
                              className="text-xs font-bold"
                           >
                              Topish va Qaytarish
                           </Button>
                        </div>

                        <div className="pt-2">
                           <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                              Arendada turgan faol mahsulotlar:
                           </span>
                           <div className="space-y-2 max-h-60 overflow-y-auto">
                              {rentals
                                 .filter((r) => r.status === 'ACTIVE')
                                 .map((r) => (
                                    <div
                                       key={r.id}
                                       onClick={() => {
                                          setSelectedRentalForReturn(r)
                                          setReturnStep('INSPECT_AND_PHOTOS')
                                       }}
                                       className="p-3 rounded-lg border hover:border-[#E3B04B] bg-muted/30 hover:bg-muted/60 flex items-center justify-between cursor-pointer transition-all"
                                    >
                                       <div>
                                          <p className="font-semibold text-xs text-foreground">
                                             #{r.id} — {r.productTitle}
                                          </p>
                                          <p className="text-[11px] text-muted-foreground">
                                             Mijoz: {r.customerName} | Zalog: {formatPrice(r.deposit)}
                                          </p>
                                       </div>
                                       <Badge className="text-xs">Tanlash</Badge>
                                    </div>
                                 ))}
                           </div>
                        </div>
                     </div>
                  )}

                  {/* STEP 2: COMPARE OLD PHOTOS AND TAKE NEW RETURN PHOTOS */}
                  {returnStep === 'INSPECT_AND_PHOTOS' && selectedRentalForReturn && (
                     <div className="space-y-5 animate-in fade-in">
                        {/* Summary */}
                        <div className="p-3 rounded-lg bg-muted/60 border flex items-center justify-between">
                           <div>
                              <p className="font-bold text-xs text-foreground">
                                 #{selectedRentalForReturn.id} — {selectedRentalForReturn.productTitle}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                 Mijoz: {selectedRentalForReturn.customerName} ({selectedRentalForReturn.customerPhone})
                              </p>
                           </div>
                           <Badge className="bg-[#E3B04B] text-[#1A1A18] font-bold text-xs">
                              Zalog: {formatPrice(selectedRentalForReturn.deposit)}
                           </Badge>
                        </div>

                        {/* SECTION A: ESKI RASMLAR (TOPShIRISH VAQTIDAGI HOLATI) */}
                        <div className="space-y-2">
                           <div className="flex items-center justify-between">
                              <span className="font-bold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                 <Clock className="h-3.5 w-3.5 text-primary" />
                                 Topshirilayotgan paytda olingan eski rasmlar:
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                 {selectedRentalForReturn.handedOverAt ? 'Sanasi qayd etilgan' : 'Eski holat arxivi'}
                              </span>
                           </div>

                           <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {(selectedRentalForReturn.handoverPhotos && selectedRentalForReturn.handoverPhotos.length > 0
                                 ? selectedRentalForReturn.handoverPhotos
                                 : [selectedRentalForReturn.productImage]
                              ).map((photoUrl, idx) => (
                                 <div key={idx} className="space-y-1">
                                    <div className="h-28 rounded-lg border overflow-hidden bg-background">
                                       <img src={photoUrl} alt={`Eski rasm ${idx + 1}`} className="h-full w-full object-cover" />
                                    </div>
                                    <p className="text-[10px] text-muted-foreground text-center">
                                       {idx === 0 ? 'Oldi holati' : idx === 1 ? 'Orqa holati' : 'Yonbosh holati'}
                                    </p>
                                 </div>
                              ))}
                           </div>
                        </div>

                        {/* SECTION B: HOZIRGI QAYTARILAYOTGAN HOLAT RASMI (YANGI RASMLAR) */}
                        <div className="space-y-2 pt-2 border-t">
                           <span className="font-bold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                              <Camera className="h-3.5 w-3.5 text-[#E3B04B]" />
                              Qaytarilishdagi yangi holat rasmini oling:
                           </span>
                           <p className="text-[11px] text-muted-foreground">
                              Eski rasmlar bilan solishtirib yangi shikastlanish yo‘qligini tekshiring va qaytarilgan holatni rasmga oling:
                           </p>

                           <div className="grid grid-cols-2 gap-3">
                              <div className="border rounded-xl p-3 bg-muted/30 text-center space-y-2">
                                 <span className="font-semibold text-xs text-foreground block">
                                    Qaytarilgan old tomoni
                                 </span>
                                 <div className="h-28 rounded-lg border bg-background overflow-hidden flex items-center justify-center">
                                    {returnFrontPhoto ? (
                                       <img src={returnFrontPhoto} alt="Qaytgan oldi" className="h-full w-full object-cover" />
                                    ) : (
                                       <Camera className="h-6 w-6 text-muted-foreground opacity-40" />
                                    )}
                                 </div>
                                 <label className="block cursor-pointer">
                                    <div className="w-full py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded text-center">
                                       {returnFrontPhoto ? 'O‘zgartirish' : 'Rasmga olish'}
                                    </div>
                                    <input
                                       type="file"
                                       accept="image/*"
                                       className="hidden"
                                       onChange={(e) => handleImageUpload(e, setReturnFrontPhoto)}
                                    />
                                 </label>
                              </div>

                              <div className="border rounded-xl p-3 bg-muted/30 text-center space-y-2">
                                 <span className="font-semibold text-xs text-foreground block">
                                    Qaytarilgan orqa/yon tomoni
                                 </span>
                                 <div className="h-28 rounded-lg border bg-background overflow-hidden flex items-center justify-center">
                                    {returnBackPhoto ? (
                                       <img src={returnBackPhoto} alt="Qaytgan orqa" className="h-full w-full object-cover" />
                                    ) : (
                                       <Camera className="h-6 w-6 text-muted-foreground opacity-40" />
                                    )}
                                 </div>
                                 <label className="block cursor-pointer">
                                    <div className="w-full py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded text-center">
                                       {returnBackPhoto ? 'O‘zgartirish' : 'Rasmga olish'}
                                    </div>
                                    <input
                                       type="file"
                                       accept="image/*"
                                       className="hidden"
                                       onChange={(e) => handleImageUpload(e, setReturnBackPhoto)}
                                    />
                                 </label>
                              </div>
                           </div>

                           {!returnFrontPhoto && (
                              <button
                                 type="button"
                                 onClick={() => {
                                    setReturnFrontPhoto(selectedRentalForReturn.productImage)
                                    setReturnBackPhoto(selectedRentalForReturn.productImage)
                                 }}
                                 className="text-[11px] text-muted-foreground underline hover:text-primary block text-right pt-1"
                              >
                                 (Demo: Tekshiruv rasmini avtomatik to‘ldirish)
                              </button>
                           )}
                        </div>

                        {/* SECTION C: ZALOGNI QAYTARISH */}
                        <div className="p-4 rounded-xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
                           <div className="flex items-center justify-between">
                              <span className="font-bold text-xs uppercase text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                                 <Coins className="h-4 w-4" />
                                 Zalog (Depozit) qaytarish
                              </span>
                              <span className="font-mono font-bold text-lg text-foreground">
                                 {formatPrice(selectedRentalForReturn.deposit)}
                              </span>
                           </div>

                           <label className="flex items-start gap-2.5 cursor-pointer select-none">
                              <input
                                 type="checkbox"
                                 checked={isDepositRefundConfirmed}
                                 onChange={(e) => setIsDepositRefundConfirmed(e.target.checked)}
                                 className="mt-0.5 h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span className="text-xs font-bold text-foreground">
                                 Mahsulot soz holatda qabul qilindi va {formatPrice(selectedRentalForReturn.deposit)} zalog mijozga to‘liq qaytarildi.
                              </span>
                           </label>
                        </div>

                        <div className="flex justify-between items-center pt-2">
                           <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setReturnStep('SELECT')}
                              className="text-xs"
                           >
                              Ortga
                           </Button>

                           <Button
                              disabled={!isDepositRefundConfirmed || isSubmittingReturn}
                              onClick={handleCompleteReturn}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 cursor-pointer h-10 px-6 shadow-sm"
                           >
                              <CheckCircle className="h-4 w-4" />
                              {isSubmittingReturn ? 'Yakunlanmoqda...' : 'Zalog qaytarildi va mahsulot topshirildi'}
                           </Button>
                        </div>
                     </div>
                  )}

                  {/* STEP 4: SUCCESS GALOCHKA */}
                  {returnStep === 'SUCCESS' && (
                     <div className="py-8 text-center space-y-4 animate-in zoom-in-95">
                        <div className="h-20 w-20 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 mx-auto flex items-center justify-center border-4 border-emerald-500/20 shadow-lg">
                           <Check className="h-10 w-10 stroke-[3]" />
                        </div>

                        <div className="space-y-1">
                           <h3 className="font-['Space_Grotesk',sans-serif] text-2xl font-bold text-emerald-600">
                              Mahsulot muvaffaqiyatli topshirildi!
                           </h3>
                           <p className="text-xs text-muted-foreground max-w-md mx-auto">
                              Eski va yangi holat rasmlari solishtirildi, zalog mijozga to‘liq qaytarildi va arenda muvaffaqiyatli yakunlandi.
                           </p>
                        </div>

                        <div className="pt-4">
                           <Button
                              onClick={() => setIsReturnOpen(false)}
                              className="text-xs font-bold px-8 h-10 cursor-pointer"
                           >
                              Yopish
                           </Button>
                        </div>
                     </div>
                  )}
               </div>
            </div>
         )}
      </div>
   )
}
