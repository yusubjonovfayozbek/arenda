'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
   ArrowRight,
   CheckCircle2,
   Clock,
   Loader2,
   MapPin,
   Phone,
   Store,
   XCircle,
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { UZBEK_REGIONS } from '@/lib/rental-pricing'

export interface ProfileSellerApplication {
   id: string
   userId: string
   fullName?: string
   shopName: string
   phone: string
   region: string
   address?: string
   categoryFocus?: string
   bio?: string
   status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
   rejectionReason?: string | null
   commissionRate?: number
   createdAt?: string
}

interface BecomeSellerSectionProps {
   userName?: string
   userPhone?: string
   isSeller?: boolean
   externalOpen?: boolean
   onExternalOpenChange?: (open: boolean) => void
}

export function BecomeSellerSection({
   userName = '',
   userPhone = '',
   isSeller = false,
   externalOpen,
   onExternalOpenChange,
}: BecomeSellerSectionProps) {
   const [loading, setLoading] = useState(true)
   const [submitting, setSubmitting] = useState(false)
   const [sellerProfile, setSellerProfile] = useState<ProfileSellerApplication | null>(null)
   const [internalOpen, setInternalOpen] = useState(false)
   const [formError, setFormError] = useState('')

   const [shopName, setShopName] = useState('')
   const [phone, setPhone] = useState('')
   const [region, setRegion] = useState<string>(UZBEK_REGIONS[0])
   const [fullName, setFullName] = useState('')
   const [address, setAddress] = useState('')
   const [categoryFocus, setCategoryFocus] = useState('')
   const [bio, setBio] = useState('')

   const isModalOpen = externalOpen !== undefined ? externalOpen : internalOpen
   const setModalOpen = (next: boolean) => {
      if (onExternalOpenChange) onExternalOpenChange(next)
      else setInternalOpen(next)
   }

   const syncFormFields = useCallback(
      (profile: ProfileSellerApplication | null) => {
         if (profile) {
            setShopName(profile.shopName || '')
            setPhone(profile.phone || userPhone || '')
            setRegion(profile.region || UZBEK_REGIONS[0])
            setFullName(profile.fullName || userName || '')
            setAddress(profile.address || '')
            setCategoryFocus(profile.categoryFocus || '')
            setBio(profile.bio || '')
         } else {
            setPhone((prev) => prev || userPhone || '')
            setFullName((prev) => prev || userName || '')
         }
      },
      [userName, userPhone]
   )

   const fetchSellerProfile = useCallback(async () => {
      try {
         setLoading(true)
         const res = await fetch('/api/seller-profile', {
            cache: 'no-store',
            credentials: 'same-origin',
         })
         if (res.ok) {
            const data = await res.json()
            const profile: ProfileSellerApplication | null = data.sellerProfile || null
            setSellerProfile(profile)
            syncFormFields(profile)
         }
      } catch {
         // Ignore initial fetch error
      } finally {
         setLoading(false)
      }
   }, [syncFormFields])

   useEffect(() => {
      fetchSellerProfile()
   }, [fetchSellerProfile])

   useEffect(() => {
      if (!sellerProfile) {
         if (userName && !fullName) setFullName(userName)
         if (userPhone && !phone) setPhone(userPhone)
      }
   }, [userName, userPhone, sellerProfile, fullName, phone])

   async function handleSubmit(e: React.FormEvent) {
      e.preventDefault()
      setFormError('')

      if (shopName.trim().length < 2) {
         setFormError('Iltimos, do‘kon nomini kiriting (kamida 2 ta belgi).')
         return
      }
      if (phone.trim().length < 7) {
         setFormError('Iltimos, telefon raqamingizni to‘g‘ri kiriting.')
         return
      }
      if (!region.trim()) {
         setFormError('Iltimos, hududingizni tanlang.')
         return
      }

      try {
         setSubmitting(true)
         const res = await fetch('/api/seller-profile', {
            method: 'POST',
            headers: {
               'Content-Type': 'application/json',
               'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
            body: JSON.stringify({
               shopName: shopName.trim(),
               phone: phone.trim(),
               region: region.trim(),
               fullName: (fullName || userName || shopName).trim(),
               address: address.trim(),
               categoryFocus: categoryFocus.trim(),
               bio: bio.trim(),
            }),
         })

         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFormError(data.error || 'Ma’lumotlarni saqlashda xatolik yuz berdi.')
            return
         }

         if (data.sellerProfile) {
            setSellerProfile(data.sellerProfile)
            syncFormFields(data.sellerProfile)
         }
         setModalOpen(false)
         toast.success(data.message || 'Ijarachi ma’lumotlaringiz saqlandi!')
         if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('auth-change'))
         }
      } catch {
         setFormError('Server bilan aloqa o‘rnatib bo‘lmadi.')
      } finally {
         setSubmitting(false)
      }
   }

   const isApproved = sellerProfile?.status === 'APPROVED' || isSeller
   const isPending = sellerProfile?.status === 'PENDING'
   const isRejected = sellerProfile?.status === 'REJECTED'
   const isSuspended = sellerProfile?.status === 'SUSPENDED'

   return (
      <>
         <Card className="border border-neutral-200 dark:border-neutral-800 bg-card shadow-xs">
            <CardHeader className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
               <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                     <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                        <Store className="h-4.5 w-4.5 text-[#E3B04B]" />
                        Ijarachi maqomi va do‘kon profili
                     </CardTitle>
                     <CardDescription className="text-xs mt-1">
                        O‘z mahsulotlaringizni Arenda marketplace orqali ijaraga qo‘yish uchun
                        do‘kon ma’lumotlaringizni kiriting.
                     </CardDescription>
                  </div>

                  {!loading && isApproved ? (
                     <Link href="/seller" className="shrink-0">
                        <Button className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold text-xs h-9 px-4 gap-1.5 cursor-pointer">
                           <span>Ijarachi kabineti</span>
                           <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                     </Link>
                  ) : !loading && !isSuspended ? (
                     <Button
                        type="button"
                        onClick={() => {
                           setFormError('')
                           setModalOpen(true)
                        }}
                        className="bg-[#1A1A18] text-white hover:bg-[#2a2a26] dark:bg-[#E3B04B] dark:text-[#1A1A18] dark:hover:bg-[#d4a03a] font-semibold text-xs h-9 px-4 gap-1.5 shrink-0 cursor-pointer"
                     >
                        <Store className="h-3.5 w-3.5" />
                        {isPending
                           ? 'Ariza ma’lumotlarini tahrirlash'
                           : isRejected
                             ? 'Qayta ariza topshirish'
                             : 'Ijarachi bo‘lish'}
                     </Button>
                  ) : null}
               </div>
            </CardHeader>

            <CardContent className="pt-5">
               {loading ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                     <Loader2 className="h-4 w-4 animate-spin text-[#E3B04B]" />
                     <span>Ijarachi holati tekshirilmoqda...</span>
                  </div>
               ) : isApproved ? (
                  <div className="space-y-4">
                     <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Tasdiqlangan ijarachi</span>
                     </div>
                     {sellerProfile && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
                           <div>
                              <p className="text-muted-foreground">Do‘kon nomi</p>
                              <p className="font-semibold text-foreground mt-0.5">
                                 {sellerProfile.shopName}
                              </p>
                           </div>
                           <div>
                              <p className="text-muted-foreground">Hudud</p>
                              <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1">
                                 <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                 {sellerProfile.region}
                              </p>
                           </div>
                           <div>
                              <p className="text-muted-foreground">Telefon</p>
                              <p className="font-semibold font-mono tabular-nums text-foreground mt-0.5 flex items-center gap-1">
                                 <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                 {sellerProfile.phone}
                              </p>
                           </div>
                        </div>
                     )}
                  </div>
               ) : isPending && sellerProfile ? (
                  <div className="space-y-4">
                     <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>Arizangiz admin tekshiruvida</span>
                     </div>
                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                           <p className="text-muted-foreground">Do‘kon nomi</p>
                           <p className="font-semibold text-foreground mt-0.5">
                              {sellerProfile.shopName}
                           </p>
                        </div>
                        <div>
                           <p className="text-muted-foreground">Hudud</p>
                           <p className="font-semibold text-foreground mt-0.5">
                              {sellerProfile.region}
                           </p>
                        </div>
                        <div>
                           <p className="text-muted-foreground">Telefon</p>
                           <p className="font-semibold font-mono tabular-nums text-foreground mt-0.5">
                              {sellerProfile.phone}
                           </p>
                        </div>
                     </div>
                  </div>
               ) : (isRejected || isSuspended) && sellerProfile ? (
                  <div className="space-y-3">
                     <div className="flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-400">
                        <XCircle className="h-4 w-4 shrink-0" />
                        <span>
                           {isSuspended
                              ? 'Ijarachi akkauntingiz vaqtincha to‘xtatilgan'
                              : 'Oldingi arizangiz rad etilgan'}
                        </span>
                     </div>
                     {sellerProfile.rejectionReason && (
                        <p className="text-xs text-muted-foreground bg-muted/60 rounded-lg px-3 py-2 border border-neutral-200 dark:border-neutral-800">
                           Sabab: {sellerProfile.rejectionReason}
                        </p>
                     )}
                  </div>
               ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
                     <p className="leading-relaxed max-w-xl">
                        Siz hozircha oddiy mijoz hisobidasiz. &ldquo;Ijarachi bo‘lish&rdquo;
                        tugmasini bosib do‘kon nomi, telefon va hududingizni kiritsangiz, admin
                        tasdiqlaganidan so‘ng mahsulot joylashingiz mumkin bo‘ladi.
                     </p>
                  </div>
               )}
            </CardContent>
         </Card>

         {/* Become Seller Modal Form */}
         <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
            <DialogContent className="sm:max-w-lg bg-card border-neutral-200 dark:border-neutral-800">
               <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
                     <Store className="h-5 w-5 text-[#E3B04B]" />
                     Ijarachi bo‘lish (Do‘kon ma’lumotlari)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                     Do‘kon nomi, telefon raqamingiz va hududingizni kiriting. Ma’lumotlar
                     administrator tekshiruvidan so‘ng faollashtiriladi.
                  </DialogDescription>
               </DialogHeader>

               <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                  {formError && (
                     <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
                        {formError}
                     </div>
                  )}

                  <div className="space-y-1.5">
                     <Label htmlFor="sp-shop-name" className="text-xs font-semibold">
                        Do‘kon nomi *
                     </Label>
                     <Input
                        id="sp-shop-name"
                        required
                        placeholder="Masalan: ProRent Toshkent"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        disabled={submitting}
                        className="h-10 text-sm bg-background"
                     />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <Label htmlFor="sp-phone" className="text-xs font-semibold">
                           Telefon raqami *
                        </Label>
                        <Input
                           id="sp-phone"
                           type="tel"
                           required
                           placeholder="+998 90 123 45 67"
                           value={phone}
                           onChange={(e) => setPhone(e.target.value)}
                           disabled={submitting}
                           className="h-10 text-sm bg-background font-mono tabular-nums"
                        />
                     </div>

                     <div className="space-y-1.5">
                        <Label htmlFor="sp-region" className="text-xs font-semibold">
                           Hudud *
                        </Label>
                        <select
                           id="sp-region"
                           value={region}
                           onChange={(e) => setRegion(e.target.value)}
                           disabled={submitting}
                           className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                           {UZBEK_REGIONS.map((item) => (
                              <option key={item} value={item}>
                                 {item}
                              </option>
                           ))}
                        </select>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <Label htmlFor="sp-full-name" className="text-xs font-semibold">
                           Mas’ul shaxs ismi
                        </Label>
                        <Input
                           id="sp-full-name"
                           placeholder="To‘liq ism-familiya"
                           value={fullName}
                           onChange={(e) => setFullName(e.target.value)}
                           disabled={submitting}
                           className="h-10 text-sm bg-background"
                        />
                     </div>
                     <div className="space-y-1.5">
                        <Label htmlFor="sp-address" className="text-xs font-semibold">
                           Manzil (ixtiyoriy)
                        </Label>
                        <Input
                           id="sp-address"
                           placeholder="Ko‘cha, uy yoki mo‘ljal"
                           value={address}
                           onChange={(e) => setAddress(e.target.value)}
                           disabled={submitting}
                           className="h-10 text-sm bg-background"
                        />
                     </div>
                  </div>

                  <div className="space-y-1.5">
                     <Label htmlFor="sp-category" className="text-xs font-semibold">
                        Asosiy mahsulot yo‘nalishi (ixtiyoriy)
                     </Label>
                     <Input
                        id="sp-category"
                        placeholder="Elektronika, foto-video, asbob-uskunalar..."
                        value={categoryFocus}
                        onChange={(e) => setCategoryFocus(e.target.value)}
                        disabled={submitting}
                        className="h-10 text-sm bg-background"
                     />
                  </div>

                  <div className="space-y-1.5">
                     <Label htmlFor="sp-bio" className="text-xs font-semibold">
                        Qisqacha izoh (ixtiyoriy)
                     </Label>
                     <Textarea
                        id="sp-bio"
                        rows={3}
                        placeholder="Qanday mahsulotlar ijaraga berishingiz haqida qisqacha yozing..."
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        disabled={submitting}
                        className="text-sm bg-background resize-none"
                     />
                  </div>

                  <DialogFooter className="pt-2 gap-2">
                     <Button
                        type="button"
                        variant="outline"
                        onClick={() => setModalOpen(false)}
                        disabled={submitting}
                        className="text-xs h-9"
                     >
                        Bekor qilish
                     </Button>
                     <Button
                        type="submit"
                        disabled={submitting}
                        className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold text-xs h-9 px-5 cursor-pointer"
                     >
                        {submitting ? (
                           <>
                              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                              Saqlanmoqda...
                           </>
                        ) : (
                           'Ariza yuborish'
                        )}
                     </Button>
                  </DialogFooter>
               </form>
            </DialogContent>
         </Dialog>
      </>
   )
}
