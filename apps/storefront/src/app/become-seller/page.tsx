'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
   ArrowRight,
   CheckCircle2,
   Clock,
   Loader2,
   MapPin,
   ShieldCheck,
   Store,
   XCircle,
} from 'lucide-react'
import Header from '@/components/native/nav/parent'
import Footer from '@/components/native/Footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { UZBEK_REGIONS } from '@/lib/rental-pricing'

interface SellerApplication {
   id: string
   fullName: string
   shopName: string
   phone: string
   region: string
   address: string
   bio: string
   categoryFocus: string
   documentId?: string
   status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
   rejectionReason?: string | null
   commissionRate: number
   createdAt: string
   updatedAt: string
}

export default function BecomeSellerPage() {
   const { authenticated, isLoadingAuth, userName, userPhone, isSeller } = useAuthenticated()

   const [loading, setLoading] = useState(true)
   const [submitting, setSubmitting] = useState(false)
   const [application, setApplication] = useState<SellerApplication | null>(null)
   const [errorMsg, setErrorMsg] = useState('')
   const [successMsg, setSuccessMsg] = useState('')
   const [allowResubmit, setAllowResubmit] = useState(false)

   const [fullName, setFullName] = useState('')
   const [shopName, setShopName] = useState('')
   const [phone, setPhone] = useState('')
   const [region, setRegion] = useState<string>(UZBEK_REGIONS[0])
   const [address, setAddress] = useState('')
   const [categoryFocus, setCategoryFocus] = useState('Elektronika va foto-video texnika')
   const [documentId, setDocumentId] = useState('')
   const [bio, setBio] = useState('')

   useEffect(() => {
      if (userName && !fullName) setFullName(userName)
      if (userPhone && !phone) setPhone(userPhone)
   }, [userName, userPhone, fullName, phone])

   async function fetchApplication() {
      setLoading(true)
      try {
         const res = await fetch('/api/seller/apply', { cache: 'no-store' })
         const data = await res.json().catch(() => ({}))
         if (res.ok && data.application) {
            setApplication(data.application)
            setFullName(data.application.fullName || userName || '')
            setShopName(data.application.shopName || '')
            setPhone(data.application.phone || userPhone || '')
            setRegion(data.application.region || UZBEK_REGIONS[0])
            setAddress(data.application.address || '')
            setCategoryFocus(data.application.categoryFocus || 'Elektronika va jihozlar')
            setDocumentId(data.application.documentId || '')
            setBio(data.application.bio || '')
         }
      } catch {
         // Ignore initial fetch error
      } finally {
         setLoading(false)
      }
   }

   useEffect(() => {
      if (!isLoadingAuth && authenticated) {
         fetchApplication()
      } else if (!isLoadingAuth && !authenticated) {
         setLoading(false)
      }
   }, [isLoadingAuth, authenticated])

   async function handleSubmit(e: React.FormEvent) {
      e.preventDefault()
      setErrorMsg('')
      setSuccessMsg('')
      setSubmitting(true)

      try {
         const res = await fetch('/api/seller/apply', {
            method: 'POST',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
               fullName,
               shopName,
               phone,
               region,
               address,
               categoryFocus,
               documentId,
               bio,
            }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setErrorMsg(data.error || 'Ariza yuborishda xatolik yuz berdi.')
            return
         }
         setApplication(data.application)
         setAllowResubmit(false)
         setSuccessMsg(data.message || 'Arizangiz admin ko‘rib chiqishi uchun yuborildi.')
         window.dispatchEvent(new Event('auth-change'))
      } catch {
         setErrorMsg('Server bilan aloqa o‘rnatib bo‘lmadi.')
      } finally {
         setSubmitting(false)
      }
   }

   const showForm =
      !application || (application.status === 'REJECTED' && allowResubmit)

   return (
      <div className="min-h-screen flex flex-col bg-background">
         <Header />

         <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12">
            <div className="mb-8">
               <p className="text-xs font-semibold uppercase tracking-widest text-[#E3B04B] mb-2">
                  Arenda Marketplace Hamkorlik
               </p>
               <h1 className="font-['Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Arendachi bo‘lish va mahsulotlaringizni ijaraga qo‘yish
               </h1>
               <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
                  O‘zingiz va ijara do‘koningiz haqidagi ma’lumotlarni yuboring. Administrator
                  tekshirib tasdiqlagach, shaxsiy ijarachi kabinetingiz ochiladi va
                  mahsulot joylashingiz mumkin bo‘ladi.
               </p>
            </div>

            {isLoadingAuth || loading ? (
               <div className="flex items-center justify-center py-20 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card">
                  <Loader2 className="h-6 w-6 animate-spin text-[#E3B04B]" />
                  <span className="ml-2.5 text-sm text-muted-foreground">
                     Ma’lumotlar yuklanmoqda...
                  </span>
               </div>
            ) : !authenticated ? (
               <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 sm:p-8 text-center max-w-xl">
                  <Store className="h-10 w-10 text-[#E3B04B] mx-auto mb-3" />
                  <h2 className="text-lg font-bold text-foreground">
                     Davom etish uchun tizimga kiring
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1.5 mb-5">
                     Arendachi sifatida ariza topshirish uchun avval akkauntingizga kirishingiz
                     yoki ro‘yxatdan o‘tishingiz kerak.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                     <Link href="/login">
                        <Button className="font-semibold">Tizimga kirish</Button>
                     </Link>
                     <Link href="/register">
                        <Button variant="outline">Ro‘yxatdan o‘tish</Button>
                     </Link>
                  </div>
               </div>
            ) : (application?.status === 'APPROVED' || isSeller) ? (
               <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 sm:p-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
                     <div className="flex items-start gap-3">
                        <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                           <h2 className="text-xl font-bold text-foreground">
                              Siz tasdiqlangan ijarachisiz!
                           </h2>
                           <p className="text-sm text-muted-foreground mt-1">
                              Do‘koningiz faol. Mahsulot joylash, narxlarni sozlash va
                              buyurtmalarni boshqarish uchun ijarachi kabinetiga o‘ting.
                           </p>
                        </div>
                     </div>
                     <Link href="/seller" className="shrink-0">
                        <Button className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold flex items-center gap-2">
                           <span>Ijarachi kabineti</span>
                           <ArrowRight className="h-4 w-4" />
                        </Button>
                     </Link>
                  </div>

                  {application && (
                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 text-sm">
                        <div>
                           <p className="text-xs text-muted-foreground">Do‘kon nomi</p>
                           <p className="font-semibold text-foreground mt-0.5">
                              {application.shopName}
                           </p>
                        </div>
                        <div>
                           <p className="text-xs text-muted-foreground">Hudud</p>
                           <p className="font-semibold text-foreground mt-0.5">
                              {application.region}
                           </p>
                        </div>
                        <div>
                           <p className="text-xs text-muted-foreground">Platforma komissiyasi</p>
                           <p className="font-semibold font-mono tabular-nums text-foreground mt-0.5">
                              {application.commissionRate}%
                           </p>
                        </div>
                     </div>
                  )}
               </div>
            ) : application?.status === 'PENDING' ? (
               <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 sm:p-8">
                  <div className="flex items-start gap-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
                     <Clock className="h-7 w-7 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                     <div>
                        <h2 className="text-xl font-bold text-foreground">
                           Arizangiz admin tekshiruvida
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                           Ma’lumotlaringiz muvaffaqiyatli qabul qilindi. Admin arizangizni
                           tasdiqlashi bilan yuqori burchakda &ldquo;Ijarachi kabineti&rdquo;
                           tugmasi faollashadi.
                        </p>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 py-6 text-sm">
                     <div>
                        <p className="text-xs text-muted-foreground">Do‘kon nomi</p>
                        <p className="font-semibold text-foreground mt-0.5">{application.shopName}</p>
                     </div>
                     <div>
                        <p className="text-xs text-muted-foreground">Mas’ul shaxs</p>
                        <p className="font-semibold text-foreground mt-0.5">{application.fullName}</p>
                     </div>
                     <div>
                        <p className="text-xs text-muted-foreground">Telefon</p>
                        <p className="font-semibold font-mono tabular-nums text-foreground mt-0.5">
                           {application.phone}
                        </p>
                     </div>
                     <div>
                        <p className="text-xs text-muted-foreground">Hudud</p>
                        <p className="font-semibold text-foreground mt-0.5">{application.region}</p>
                     </div>
                     <div>
                        <p className="text-xs text-muted-foreground">Yo‘nalish</p>
                        <p className="font-semibold text-foreground mt-0.5">
                           {application.categoryFocus}
                        </p>
                     </div>
                     <div>
                        <p className="text-xs text-muted-foreground">Yuborilgan sana</p>
                        <p className="font-semibold font-mono tabular-nums text-foreground mt-0.5">
                           {new Date(application.createdAt).toLocaleDateString('uz-UZ')}
                        </p>
                     </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                     <Link href="/catalog">
                        <Button variant="outline">Katalogga qaytish</Button>
                     </Link>
                  </div>
               </div>
            ) : !showForm && application ? (
               <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                     <XCircle className="h-7 w-7 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                     <div className="flex-1">
                        <h2 className="text-xl font-bold text-foreground">
                           {application.status === 'SUSPENDED'
                              ? 'Ijarachi akkauntingiz vaqtincha to‘xtatilgan'
                              : 'Arizangiz rad etildi'}
                        </h2>
                        {application.rejectionReason && (
                           <p className="text-sm text-foreground bg-muted/60 border border-neutral-200 dark:border-neutral-800 rounded-lg px-4 py-3 mt-3">
                              <span className="font-semibold">Sabab: </span>
                              {application.rejectionReason}
                           </p>
                        )}
                        <div className="mt-5 flex gap-3">
                           {application.status === 'REJECTED' && (
                              <Button onClick={() => setAllowResubmit(true)}>
                                 Ma’lumotlarni tahrirlab qayta yuborish
                              </Button>
                           )}
                           <Link href="/">
                              <Button variant="outline">Bosh sahifaga</Button>
                           </Link>
                        </div>
                     </div>
                  </div>
               </div>
            ) : (
               <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <form
                     onSubmit={handleSubmit}
                     className="lg:col-span-8 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 sm:p-8 space-y-5"
                  >
                     <h2 className="text-lg font-bold text-foreground">
                        Ijarachi anketasi
                     </h2>

                     {errorMsg && (
                        <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                           {errorMsg}
                        </div>
                     )}
                     {successMsg && (
                        <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
                           {successMsg}
                        </div>
                     )}

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <Label htmlFor="fullName">To‘liq ism-familiya *</Label>
                           <Input
                              id="fullName"
                              required
                              placeholder="Masalan: Jasur Karimov"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                           />
                        </div>
                        <div className="space-y-1.5">
                           <Label htmlFor="shopName">Do‘kon yoki ijara nomi *</Label>
                           <Input
                              id="shopName"
                              required
                              placeholder="Masalan: ProRent Tashkent"
                              value={shopName}
                              onChange={(e) => setShopName(e.target.value)}
                           />
                        </div>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <Label htmlFor="phone">Telefon raqami *</Label>
                           <Input
                              id="phone"
                              required
                              placeholder="+998 90 123 45 67"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                           />
                        </div>
                        <div className="space-y-1.5">
                           <Label htmlFor="region">Hudud *</Label>
                           <select
                              id="region"
                              value={region}
                              onChange={(e) => setRegion(e.target.value)}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                           >
                              {UZBEK_REGIONS.map((r) => (
                                 <option key={r} value={r}>
                                    {r}
                                 </option>
                              ))}
                           </select>
                        </div>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <Label htmlFor="address">Aniq manzil / olish punkti</Label>
                           <Input
                              id="address"
                              placeholder="Chilonzor 9-kvartal, 14-uy"
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                           />
                        </div>
                        <div className="space-y-1.5">
                           <Label htmlFor="categoryFocus">Asosiy mahsulot turi</Label>
                           <Input
                              id="categoryFocus"
                              placeholder="Elektronika, foto-video, asboblar..."
                              value={categoryFocus}
                              onChange={(e) => setCategoryFocus(e.target.value)}
                           />
                        </div>
                     </div>

                     <div className="space-y-1.5">
                        <Label htmlFor="documentId">
                           Pasport seriyasi yoki STIR (ixtiyoriy)
                        </Label>
                        <Input
                           id="documentId"
                           placeholder="Masalan: AD1234567 yoki STIR 305123456"
                           value={documentId}
                           onChange={(e) => setDocumentId(e.target.value)}
                        />
                     </div>

                     <div className="space-y-1.5">
                        <Label htmlFor="bio">
                           O‘zingiz va mahsulotlaringiz haqida *
                        </Label>
                        <Textarea
                           id="bio"
                           required
                           rows={4}
                           placeholder="Qanday buyumlarni ijaraga berasiz, yetkazib berish yoki olib ketish shartlaringiz qanday?"
                           value={bio}
                           onChange={(e) => setBio(e.target.value)}
                        />
                     </div>

                     <div className="flex items-center justify-end gap-3 pt-2">
                        {allowResubmit && (
                           <Button
                              type="button"
                              variant="outline"
                              onClick={() => setAllowResubmit(false)}
                           >
                              Bekor qilish
                           </Button>
                        )}
                        <Button
                           type="submit"
                           disabled={submitting}
                           className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold px-6"
                        >
                           {submitting ? (
                              <>
                                 <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                 Yuborilmoqda...
                              </>
                           ) : (
                              'Ariza yuborish'
                           )}
                        </Button>
                     </div>
                  </form>

                  <aside className="lg:col-span-4 space-y-4">
                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 space-y-4">
                        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                           <ShieldCheck className="h-5 w-5 text-[#E3B04B]" />
                           Qanday ishlaydi?
                        </h3>
                        <ol className="space-y-3 text-sm text-muted-foreground">
                           <li>
                              <span className="font-semibold text-foreground">
                                 1. Ma’lumotlarni to‘ldiring
                              </span>
                              <p className="text-xs mt-0.5">
                                 Do‘kon nomi, hududingiz va ijaraga beriladigan mahsulotlar
                                 haqida yozing.
                              </p>
                           </li>
                           <li>
                              <span className="font-semibold text-foreground">
                                 2. Admin tekshiruvi
                              </span>
                              <p className="text-xs mt-0.5">
                                 Administrator arizangizni ko‘rib chiqadi va ma’qul topsa
                                 ijarachi huquqini beradi.
                              </p>
                           </li>
                           <li>
                              <span className="font-semibold text-foreground">
                                 3. Kabinetdan boshqaring
                              </span>
                              <p className="text-xs mt-0.5">
                                 Tasdiqlangach, mahsulot qo‘shasiz, kunlik/haftalik/oylik
                                 narxlar belgilaysiz va buyurtmalarni qabul qilasiz.
                              </p>
                           </li>
                        </ol>
                     </div>

                     <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-card p-6 space-y-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                           <MapPin className="h-4 w-4 text-[#E3B04B]" />
                           Shaffof komissiya tizimi
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                           Zalog summasi to‘liq mijozga qaytariladigan kafolat hisoblanadi.
                           Platforma komissiyasi faqat sof ijara tushumidan hisoblanadi.
                        </p>
                     </div>
                  </aside>
               </div>
            )}
         </main>

         <Footer />
      </div>
   )
}
