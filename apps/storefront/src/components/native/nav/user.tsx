'use client'

import { Button } from '@/components/ui/button'
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuGroup,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthenticated } from '@/hooks/useAuthentication'
import {
   HeartIcon,
   ListOrderedIcon,
   LogOutIcon,
   UserIcon,
   ShieldCheck,
   ShoppingBasketIcon,
   Store,
} from 'lucide-react'
import Link from 'next/link'

export function UserNav() {
   const { userName, userEmail, userImage, isAdmin, isSuperAdmin, isSeller, sellerStatus } =
      useAuthenticated()

   async function onLogout() {
      try {
         await fetch('/api/auth/logout', {
            method: 'POST',
            cache: 'no-store',
         }).catch(() => {})

         if (typeof window !== 'undefined') {
            localStorage.removeItem('logged_in')
            localStorage.removeItem('user_name')
            localStorage.removeItem('user_email')
            localStorage.removeItem('user_image')
            localStorage.removeItem('user_phone')
            localStorage.removeItem('user_bio')
            localStorage.removeItem('user_role')
            localStorage.removeItem('is_admin')
            localStorage.removeItem('is_super_admin')
            window.dispatchEvent(new Event('auth-change'))
            window.location.assign('/')
         }
      } catch (error) {
         console.error({ error })
      }
   }

   const displayName = userName || 'Profilim'
   const userInitial = (displayName.charAt(0) || 'P').toUpperCase()

   return (
      <DropdownMenu>
         <DropdownMenuTrigger asChild>
            <Button
               variant="outline"
               size="icon"
               className="h-9 w-9 rounded-full p-0 border-primary/20 hover:border-primary/40 bg-background shadow-xs cursor-pointer overflow-hidden"
               title={displayName}
            >
               <div className="h-full w-full rounded-full overflow-hidden flex items-center justify-center shrink-0 bg-muted">
                  {userImage ? (
                     <img src={userImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                     <span className="bg-[#E3B04B] text-[#1A1A18] font-bold text-xs h-full w-full flex items-center justify-center">
                        {userInitial}
                     </span>
                  )}
               </div>
            </Button>
         </DropdownMenuTrigger>
         <DropdownMenuContent className="w-60 text-xs p-1" align="end" forceMount>
            {/* User Account Header */}
            <DropdownMenuLabel className="font-normal px-2 py-2">
               <div className="flex flex-col space-y-0.5">
                  <p className="text-xs font-bold leading-none text-foreground flex items-center gap-1.5">
                     <span>{displayName}</span>
                  </p>
                  {userEmail && (
                     <p className="text-[11px] leading-none text-muted-foreground truncate pt-0.5">
                        {userEmail}
                     </p>
                  )}
               </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
               <Link href="/my-rentals">
                  <DropdownMenuItem className="flex gap-2.5 py-2 cursor-pointer font-medium">
                     <ListOrderedIcon className="h-4 w-4 text-primary" />
                     Mening arendalarim
                  </DropdownMenuItem>
               </Link>
               <Link href="/cart">
                  <DropdownMenuItem className="flex gap-2.5 py-2 cursor-pointer">
                     <ShoppingBasketIcon className="h-4 w-4" />
                     Arenda Savati
                  </DropdownMenuItem>
               </Link>
               <Link href="/wishlist">
                  <DropdownMenuItem className="flex gap-2.5 py-2 cursor-pointer">
                     <HeartIcon className="h-4 w-4" />
                     Sevimlilar
                  </DropdownMenuItem>
               </Link>
               <Link href="/profile/edit">
                  <DropdownMenuItem className="flex gap-2.5 py-2 cursor-pointer">
                     <UserIcon className="h-4 w-4" />
                     Profil ma’lumotlari
                  </DropdownMenuItem>
               </Link>
               <Link href={isSeller ? '/seller' : '/become-seller'}>
                  <DropdownMenuItem className="flex items-center justify-between gap-2 py-2 cursor-pointer font-medium">
                     <span className="flex items-center gap-2.5">
                        <Store className="h-4 w-4 text-[#E3B04B]" />
                        {isSeller ? 'Ijarachi kabineti' : 'Arendachi bo‘lish'}
                     </span>
                     {!isSeller && sellerStatus === 'PENDING' && (
                        <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                           Kutilmoqda
                        </span>
                     )}
                  </DropdownMenuItem>
               </Link>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Admin Paneli - Faqat Admin va Super Admin hisoblarida ko'rinadi */}
            {isAdmin && (
               <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                     <Link href="/admin">
                        <DropdownMenuItem className="flex items-center gap-2.5 py-2 cursor-pointer font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 rounded-md">
                           <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                           <span className="flex-1">Admin Paneli</span>
                           {isSuperAdmin && (
                              <span className="text-[9px] bg-amber-500/30 text-amber-900 dark:text-amber-200 px-1.5 py-0.5 rounded font-mono font-bold tracking-wider">
                                 BOSH ADMIN
                              </span>
                           )}
                        </DropdownMenuItem>
                     </Link>
                  </DropdownMenuGroup>
               </>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem
               className="flex gap-2.5 py-2 text-destructive hover:text-destructive cursor-pointer"
               onClick={onLogout}
            >
               <LogOutIcon className="h-4 w-4" />
               Tizimdan chiqish
            </DropdownMenuItem>
         </DropdownMenuContent>
      </DropdownMenu>
   )
}
