'use client'

import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import Config from '@/config/site'
import { cn } from '@/lib/utils'
import { Menu, ShoppingBag, Layers, Clock, ShieldCheck, Heart, UserIcon, LogIn, Crown, Newspaper, Store } from 'lucide-react'
import Link, { LinkProps } from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuthenticated } from '@/hooks/useAuthentication'

export function MobileNav() {
   const [open, setOpen] = useState(false)
   const { authenticated, userName, userEmail, isAdmin, isSuperAdmin, isSeller } = useAuthenticated()

   return (
      <Sheet open={open} onOpenChange={setOpen}>
         <SheetTrigger asChild>
            <Button
               variant="ghost"
               className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
            >
               <Menu className="h-5 w-5" />
               <span className="sr-only">Menyuni ochish</span>
            </Button>
         </SheetTrigger>
         <SheetContent side="left" className="pr-0">
            <MobileLink
               href="/"
               className="flex items-center"
               onOpenChange={setOpen}
            >
               <div className="font-['Space_Grotesk',sans-serif] text-xl font-bold tracking-tight text-primary">
                  ARENDA<span className="text-[#E3B04B]">.</span>
               </div>
            </MobileLink>
            <ScrollArea className="my-6 h-[calc(100vh-8rem)] pb-10 pl-2 pr-6">
               <div className="flex flex-col space-y-3">
                  <MobileLink
                     href="/products"
                     onOpenChange={setOpen}
                     className="flex items-center gap-2.5 py-2 text-sm font-medium hover:text-primary transition-colors"
                  >
                     <ShoppingBag className="h-4 w-4" />
                     Barcha buyumlar
                  </MobileLink>
                  <MobileLink
                     href="/catalog"
                     onOpenChange={setOpen}
                     className="flex items-center gap-2.5 py-2 text-sm font-semibold text-primary transition-colors"
                  >
                     <Layers className="h-4 w-4" />
                     Katalog (Qidiruv & Kategoriyalar)
                  </MobileLink>
                  <MobileLink
                     href="/my-rentals"
                     onOpenChange={setOpen}
                     className="flex items-center gap-2.5 py-2 text-sm font-medium hover:text-primary transition-colors"
                  >
                     <Clock className="h-4 w-4" />
                     Mening arendalarim
                  </MobileLink>
                  <MobileLink
                     href="/wishlist"
                     onOpenChange={setOpen}
                     className="flex items-center gap-2.5 py-2 text-sm font-medium hover:text-primary transition-colors"
                  >
                     <Heart className="h-4 w-4" />
                     Sevimlilar
                  </MobileLink>
                  <MobileLink
                     href="/blog"
                     onOpenChange={setOpen}
                     className="flex items-center gap-2.5 py-2 text-sm font-medium hover:text-primary transition-colors"
                  >
                     <Newspaper className="h-4 w-4" />
                     Yangiliklar & Blog
                  </MobileLink>
                  {authenticated && (
                     <MobileLink
                        href={isSeller ? '/seller' : '/become-seller'}
                        onOpenChange={setOpen}
                        className="flex items-center gap-2.5 py-2.5 px-3 text-sm font-semibold rounded-xl border border-[#E3B04B]/40 bg-[#E3B04B]/10 text-foreground"
                     >
                        <Store className="h-4 w-4 text-[#E3B04B]" />
                        {isSeller ? 'Ijarachi kabineti' : 'Arendachi bo‘lish'}
                     </MobileLink>
                  )}

                  {(isAdmin || isSuperAdmin) && (
                     <div className="pt-3 border-t">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-[#E3B04B] block mb-2">
                           Administrator
                        </span>
                        <MobileLink
                           href="/admin"
                           onOpenChange={setOpen}
                           className="flex items-center gap-2.5 py-2.5 text-xs font-bold text-foreground bg-[#E3B04B]/15 border border-[#E3B04B]/40 rounded-xl px-3"
                        >
                           <Crown className="h-4 w-4 text-[#E3B04B]" />
                           <span>Admin Paneli</span>
                        </MobileLink>
                     </div>
                  )}

                  <div className="pt-3 border-t">
                     <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground block mb-2">
                        Boshqaruv
                     </span>
                     <MobileLink
                        href="/rentals"
                        onOpenChange={setOpen}
                        className="flex items-center gap-2.5 py-2 text-xs font-semibold text-primary bg-primary/5 rounded-lg px-2"
                     >
                        <ShieldCheck className="h-4 w-4" />
                        Arenda jadvali
                     </MobileLink>
                  </div>

                  <div className="pt-3 border-t">
                     {authenticated ? (
                        <div className="space-y-1">
                           <div className="px-2 py-1.5 rounded-lg bg-muted text-xs">
                              <p className="font-semibold text-foreground truncate">
                                 {userName || 'Profilim'}
                              </p>
                              {userEmail && (
                                 <p className="text-[10px] text-muted-foreground truncate">
                                    {userEmail}
                                 </p>
                              )}
                           </div>
                           <MobileLink
                              href="/profile/edit"
                              onOpenChange={setOpen}
                              className="flex items-center gap-2 py-2 text-xs text-muted-foreground hover:text-foreground px-2"
                           >
                              <UserIcon className="h-3.5 w-3.5" />
                              Profilni tahrirlash
                           </MobileLink>
                        </div>
                     ) : (
                        <MobileLink
                           href="/login"
                           onOpenChange={setOpen}
                           className="flex items-center justify-center gap-2 py-2.5 text-xs font-bold bg-primary text-primary-foreground rounded-lg"
                        >
                           <LogIn className="h-3.5 w-3.5" />
                           Kirish
                        </MobileLink>
                     )}
                  </div>
               </div>
            </ScrollArea>
         </SheetContent>
      </Sheet>
   )
}

interface MobileLinkProps extends LinkProps {
   onOpenChange?: (open: boolean) => void
   children: React.ReactNode
   className?: string
}

function MobileLink({
   href,
   onOpenChange,
   className,
   children,
   ...props
}: MobileLinkProps) {
   const router = useRouter()
   const { authenticated } = useAuthenticated()

   const targetHref = authenticated || href === '/login' ? href.toString() : '/login'

   return (
      <Link
         href={targetHref}
         onClick={(e) => {
            if (!authenticated && href !== '/login') {
               e.preventDefault()
               router.push('/login')
            } else {
               router.push(href.toString())
            }
            onOpenChange?.(false)
         }}
         className={cn(className)}
         {...props}
      >
         {children}
      </Link>
   )
}
