'use client'

import {
   NavigationMenu,
   NavigationMenuItem,
   NavigationMenuLink,
   NavigationMenuList,
   navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React from 'react'

export function MainNav() {
   const { authenticated } = useAuthenticated()
   const router = useRouter()

   const handleLogoClick = (e: React.MouseEvent) => {
      if (!authenticated) {
         e.preventDefault()
         router.push('/login')
      }
   }

   return (
      <div className="flex items-center gap-4">
         <Link
            href={authenticated ? '/' : '/login'}
            onClick={handleLogoClick}
            className="flex items-center"
         >
            <span className="font-bold sm:inline-block text-primary text-base tracking-tight font-['Space_Grotesk',sans-serif]">
               ARENDA<span className="text-[#E3B04B]">.</span>
            </span>
         </Link>
      </div>
   )
}

export function NavMenu() {
   const { authenticated, isAdmin } = useAuthenticated()
   const router = useRouter()

   const handleNavClick = (e: React.MouseEvent, target: string) => {
      if (!authenticated) {
         e.preventDefault()
         router.push('/login')
      }
   }

   return (
      <NavigationMenu className="mx-auto">
         <NavigationMenuList className="flex items-center justify-center gap-1 sm:gap-2">
            {/* 1. Barcha buyumlar */}
            <NavigationMenuItem>
               <Link
                  href={authenticated ? '/products' : '/login'}
                  onClick={(e) => handleNavClick(e, '/products')}
                  legacyBehavior
                  passHref
               >
                  <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                     <div className="font-medium text-foreground/80 hover:text-foreground">
                        Barcha buyumlar
                     </div>
                  </NavigationMenuLink>
               </Link>
            </NavigationMenuItem>

            {/* 2. Katalog */}
            <NavigationMenuItem>
               <Link
                  href={authenticated ? '/catalog' : '/login'}
                  onClick={(e) => handleNavClick(e, '/catalog')}
                  legacyBehavior
                  passHref
               >
                  <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                     <div className="font-semibold text-primary">
                        Katalog
                     </div>
                  </NavigationMenuLink>
               </Link>
            </NavigationMenuItem>

            {/* 3. Mening arendalarim */}
            <NavigationMenuItem>
               <Link
                  href={authenticated ? '/my-rentals' : '/login'}
                  onClick={(e) => handleNavClick(e, '/my-rentals')}
                  legacyBehavior
                  passHref
               >
                  <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                     <div className="font-medium text-foreground/80 hover:text-foreground">
                        Mening arendalarim
                     </div>
                  </NavigationMenuLink>
               </Link>
            </NavigationMenuItem>

            {/* 4. Admin Panel (Faqat Admin hisoblarida ko'rinadi) */}
            {isAdmin && (
               <NavigationMenuItem>
                  <Link href="/admin" legacyBehavior passHref>
                     <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-md border border-amber-500/30 transition-all cursor-pointer">
                           <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
                           Admin Panel
                        </div>
                     </NavigationMenuLink>
                  </Link>
               </NavigationMenuItem>
            )}
         </NavigationMenuList>
      </NavigationMenu>
   )
}
