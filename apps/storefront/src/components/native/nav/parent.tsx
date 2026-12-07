'use client'

import { CommandMenu } from '@/components/composites/command'
import { MobileNav } from '@/components/native/nav/mobile'
import { UserNav } from '@/components/native/nav/user'
import { MainNav, NavMenu } from '@/components/native/nav/desktop'
import { Button } from '@/components/ui/button'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { LogInIcon, MoonIcon, ShoppingBasketIcon, Store, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { useEffect, useState } from 'react'

import { MobileBottomBar } from '@/components/native/nav/bottom-bar'

export default function Header() {
   const { authenticated, isSeller, sellerStatus } = useAuthenticated()

   return (
      <>
         <header className="supports-backdrop-blur:bg-background/90 sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur mb-4">
            <div className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 md:px-8 lg:px-10 flex h-14 items-center justify-between gap-2">
               {/* Left: Brand / Logo & Mobile Menu Drawer */}
               <div className="flex items-center gap-1.5 sm:gap-2">
                  <MobileNav />
                  <MainNav />
               </div>

               {/* Center: Desktop Navigation Links */}
               <div className="hidden md:flex items-center justify-center flex-1 px-4">
                  <NavMenu />
               </div>

               {/* Right: Actions */}
               <div className="flex items-center gap-1.5 sm:gap-2 justify-end shrink-0">
                  <div className="flex-none">
                     <CommandMenu />
                  </div>
                  <CartNav />
                  <ThemeToggle />
                  {authenticated && (
                     <Link
                        href={isSeller ? '/seller' : '/become-seller'}
                        className="shrink-0"
                     >
                        <Button
                           variant="outline"
                           className="h-9 px-2.5 sm:px-3 text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 border-[#E3B04B]/45 bg-[#E3B04B]/10 hover:bg-[#E3B04B]/20 text-foreground"
                        >
                           <Store className="h-3.5 w-3.5 text-[#E3B04B] shrink-0" />
                           <span className="hidden sm:inline">
                              {isSeller
                                 ? 'Ijarachi kabineti'
                                 : sellerStatus === 'PENDING'
                                   ? 'Ariza holati'
                                   : 'Arendachi bo‘lish'}
                           </span>
                           <span className="sm:hidden">
                              {isSeller ? 'Kabinet' : 'Arendachi'}
                           </span>
                        </Button>
                     </Link>
                  )}
                  {authenticated ? <UserNav /> : <LoginDialog />}
               </div>
            </div>
         </header>
         <MobileBottomBar />
      </>
   )
}

export function CartNav() {
   const { authenticated } = useAuthenticated()
   const router = useRouter()

   const handleCartClick = (e: React.MouseEvent) => {
      if (!authenticated) {
         e.preventDefault()
         router.push('/login')
      }
   }

   return (
      <Link
         href={authenticated ? '/cart' : '/login'}
         onClick={handleCartClick}
      >
         <Button size="icon" variant="outline" className="h-9" title="Arenda savati">
            <ShoppingBasketIcon className="h-4" />
         </Button>
      </Link>
   )
}

function LoginDialog() {
   return (
      <Link href="/login">
         <Button className="font-semibold text-xs flex gap-2 h-9 px-3">
            <LogInIcon className="h-3.5 w-3.5" />
            <span>Kirish</span>
         </Button>
      </Link>
   )
}

function ThemeToggle() {
   const { resolvedTheme, setTheme } = useTheme()
   const [mounted, setMounted] = useState(false)

   useEffect(() => {
      setMounted(true)
   }, [])

   const handleToggle = () => {
      const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
      setTheme(nextTheme)
   }

   return (
      <Button
         variant="outline"
         size="icon"
         className="relative h-9 w-9 overflow-hidden"
         onClick={handleToggle}
         title="Mavzuni o'zgartirish"
         aria-label="Mavzuni almashtirish"
         suppressHydrationWarning
      >
         <SunIcon className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
         <MoonIcon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
         <span className="sr-only">Mavzuni almashtirish</span>
      </Button>
   )
}

