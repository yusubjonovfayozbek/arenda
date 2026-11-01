'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
   Home,
   Layers,
   Clock,
   ShoppingBasket,
   Crown,
   User,
   Newspaper,
} from 'lucide-react'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { cn } from '@/lib/utils'

export function MobileBottomBar() {
   const pathname = usePathname()
   const { authenticated, isAdmin, isSuperAdmin } = useAuthenticated()

   // Don't show bottom bar if in admin panel (admin has its own responsive layout)
   if (pathname?.startsWith('/admin')) {
      return null
   }

   const navItems = [
      {
         title: 'Asosiy',
         href: '/',
         icon: Home,
         isActive: pathname === '/',
      },
      {
         title: 'Katalog',
         href: '/catalog',
         icon: Layers,
         isActive: pathname === '/catalog' || pathname === '/products',
      },
      {
         title: 'Ijaralarim',
         href: authenticated ? '/my-rentals' : '/login',
         icon: Clock,
         isActive: pathname === '/my-rentals',
      },
      {
         title: 'Blog',
         href: '/blog',
         icon: Newspaper,
         isActive: pathname?.startsWith('/blog'),
      },
      isAdmin || isSuperAdmin
         ? {
              title: 'Admin',
              href: '/admin',
              icon: Crown,
              isActive: pathname === '/admin',
              highlight: true,
           }
         : {
              title: authenticated ? 'Profil' : 'Kirish',
              href: authenticated ? '/profile/edit' : '/login',
              icon: User,
              isActive: pathname?.startsWith('/profile') || pathname === '/login',
           },
   ]

   return (
      <nav
         aria-label="Mobil pastki menyu"
         className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur-md border-t border-border/80 px-2 py-1.5 safe-area-bottom shadow-lg"
      >
         <div className="grid grid-cols-5 items-center justify-around">
            {navItems.map((item) => {
               const Icon = item.icon
               return (
                  <Link
                     key={item.title}
                     href={item.href}
                     className={cn(
                        'flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-200 select-none min-h-[48px]',
                        item.isActive
                           ? item.highlight
                              ? 'text-[#E3B04B]'
                              : 'text-primary font-bold'
                           : 'text-muted-foreground hover:text-foreground'
                     )}
                  >
                     <div
                        className={cn(
                           'p-1 rounded-lg transition-transform',
                           item.isActive && 'scale-110',
                           item.highlight && 'bg-[#E3B04B]/10 text-[#E3B04B]'
                        )}
                     >
                        <Icon className="h-5 w-5" />
                     </div>
                     <span className="text-[10px] tracking-tight mt-0.5 truncate max-w-[64px]">
                        {item.title}
                     </span>
                  </Link>
               )
            })}
         </div>
      </nav>
   )
}
