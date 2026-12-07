'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Loader } from '@/components/ui/loader'
import { Button } from '@/components/ui/button'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { UserForm } from './components/user-form'
import { BecomeSellerSection } from './components/become-seller-section'
import { UserCheck, ShieldAlert, LogIn, Clock, ShoppingBag, Store } from 'lucide-react'
import Link from 'next/link'

export default function UserProfileEditPage() {
   const { authenticated, isLoadingAuth, isSeller, userName, userPhone } = useAuthenticated()
   const [user, setUser] = useState<any>(null)
   const [loading, setLoading] = useState(true)
   const [sellerModalOpen, setSellerModalOpen] = useState(false)

   useEffect(() => {
      if (isLoadingAuth) return
      if (!authenticated) {
         setLoading(false)
         return
      }
      async function fetchProfile() {
         try {
            setLoading(true)
            const res = await fetch('/api/profile', { cache: 'no-store' })
            if (res.ok) {
               const data = await res.json()
               setUser(data)
            }
         } catch (err) {
            console.error('Failed to load profile:', err)
         } finally {
            setLoading(false)
         }
      }

      fetchProfile()
   }, [authenticated, isLoadingAuth])

   return (
      <div className="max-w-4xl mx-auto py-6 space-y-6">
         {/* Page Header */}
         <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b">
            <div>
               <h1 className="font-['Space_Grotesk',sans-serif] text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <UserCheck className="h-6 w-6 text-[#E3B04B]" />
                  Profil ma’lumotlari
               </h1>
               <p className="text-xs text-muted-foreground mt-1">
                  Profilingiz rasmi, ismi, telefon raqami va ijarachi maqomingizni boshqaring.
               </p>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap items-center gap-2">
               {authenticated && !isSeller && (
                  <Button
                     type="button"
                     size="sm"
                     onClick={() => setSellerModalOpen(true)}
                     className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold text-xs flex items-center gap-1.5 h-8 cursor-pointer"
                  >
                     <Store className="h-3.5 w-3.5" />
                     Ijarachi bo‘lish
                  </Button>
               )}
               {authenticated && isSeller && (
                  <Link href="/seller">
                     <Button
                        size="sm"
                        className="bg-[#E3B04B] text-[#1A1A18] hover:bg-[#d4a03a] font-bold text-xs flex items-center gap-1.5 h-8"
                     >
                        <Store className="h-3.5 w-3.5" />
                        Ijarachi kabineti
                     </Button>
                  </Link>
               )}
               <Link href="/my-rentals">
                  <Button variant="outline" size="sm" className="text-xs flex items-center gap-1.5 h-8">
                     <Clock className="h-3.5 w-3.5 text-primary" />
                     Mening arendalarim
                  </Button>
               </Link>
               <Link href="/cart">
                  <Button variant="outline" size="sm" className="text-xs flex items-center gap-1.5 h-8">
                     <ShoppingBag className="h-3.5 w-3.5" />
                     Savat
                  </Button>
               </Link>
            </div>
         </div>

         {/* Auth loading or unauthenticated notice */}
         {isLoadingAuth || (authenticated && loading && !user) ? (
            <Card className="border bg-card">
               <CardContent className="py-16 flex items-center justify-center">
                  <Loader />
               </CardContent>
            </Card>
         ) : !authenticated ? (
            <Card className="border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20">
               <CardContent className="py-8 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                     <ShieldAlert className="h-6 w-6" />
                  </div>
                  <div>
                     <h3 className="font-bold text-sm text-foreground">
                        Tizimga kirilmagan
                     </h3>
                     <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                        Profil ma’lumotlarini ko‘rish va o‘zgartirish uchun avval tizimga kiring.
                     </p>
                  </div>
                  <Link href="/login">
                     <Button className="font-semibold text-xs h-9 px-6 gap-2">
                        <LogIn className="h-4 w-4" />
                        Kirish
                     </Button>
                  </Link>
               </CardContent>
            </Card>
         ) : (
            <div className="space-y-6">
               <BecomeSellerSection
                  userName={user?.name || userName}
                  userPhone={user?.phone || userPhone}
                  isSeller={isSeller}
                  externalOpen={sellerModalOpen}
                  onExternalOpenChange={setSellerModalOpen}
               />

               <Card className="border shadow-xs bg-card">
                  <CardHeader className="pb-4 border-b">
                     <CardTitle className="text-base font-bold">
                        Shaxsiy ma’lumotlarni tahrirlash
                     </CardTitle>
                     <CardDescription className="text-xs">
                        O‘zgartirilgan ma’lumotlar buyurtmalar va hisobingizda avtomatik aks etadi.
                     </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                     <UserForm initialData={user} />
                  </CardContent>
               </Card>
            </div>
         )}
      </div>
   )
}
