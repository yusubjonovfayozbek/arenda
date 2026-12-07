'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
   Search,
   Package,
   Layers,
   Clock,
   Tag,
   Newspaper,
   ArrowRight,
   Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
   CommandDialog,
   CommandEmpty,
   CommandGroup,
   CommandInput,
   CommandItem,
   CommandList,
   CommandSeparator,
} from '@/components/ui/command'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/currency'

interface ProductItem {
   id: string
   title: string
   price: number
   discount?: number
   deposit?: number
   description?: string
   images: string[]
   brand?: { title: string }
   categories?: { title: string }[]
}

export function CommandMenu({ ...props }: any) {
   const router = useRouter()
   const [open, setOpen] = React.useState(false)
   const [products, setProducts] = React.useState<ProductItem[]>([])
   const [isLoading, setIsLoading] = React.useState(false)
   const [searchQuery, setSearchQuery] = React.useState('')

   // Fetch all products for live instant search
   React.useEffect(() => {
      async function loadProducts() {
         try {
            setIsLoading(true)
            const res = await fetch('/api/products', { cache: 'no-store' })
            if (res.ok) {
               const data = await res.json()
               if (Array.isArray(data)) {
                  setProducts(data)
               }
            }
         } catch (err) {
            console.error('Failed to load products for search:', err)
         } finally {
            setIsLoading(false)
         }
      }

      loadProducts()
   }, [])

   // Keyboard shortcut: Ctrl+K or Cmd+K
   React.useEffect(() => {
      const down = (e: KeyboardEvent) => {
         if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            setOpen((prev) => !prev)
         }
      }

      document.addEventListener('keydown', down)
      return () => document.removeEventListener('keydown', down)
   }, [])

   const runCommand = React.useCallback((command: () => unknown) => {
      setOpen(false)
      command()
   }, [])

   return (
      <>
         {/* Search Trigger Button in Header */}
         <Button
            variant="outline"
            className={cn(
               'relative h-9 justify-between text-xs font-normal text-muted-foreground bg-muted/30 hover:bg-muted/60 border-border/70 hover:border-border px-3 w-32 sm:w-44 md:w-56 lg:w-64 rounded-xl shadow-xs transition-all cursor-pointer'
            )}
            onClick={() => setOpen(true)}
            {...props}
         >
            <div className="flex items-center gap-2 truncate">
               <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
               <span className="truncate">Mahsulotlarni qidirish...</span>
            </div>
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-flex">
               ⌘K
            </kbd>
         </Button>

         {/* Search Modal Dialog */}
         <CommandDialog open={open} onOpenChange={setOpen}>
            <div className="flex items-center border-b px-3">
               <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
               <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Mahsulot yoki jihoz nomini yozing (masalan: Sony, Kamera, DJI)..."
                  className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  autoFocus
               />
               {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground ml-2" />}
            </div>

            <CommandList className="max-h-[420px] p-2 overflow-y-auto">
               {/* Empty Result */}
               {products.filter((p) => {
                  if (!searchQuery.trim()) return true
                  const q = searchQuery.toLowerCase().trim()
                  const title = p.title?.toLowerCase() || ''
                  const brand = p.brand?.title?.toLowerCase() || ''
                  const cats = p.categories?.map((c) => c.title.toLowerCase()).join(' ') || ''
                  const desc = p.description?.toLowerCase() || ''
                  return title.includes(q) || brand.includes(q) || cats.includes(q) || desc.includes(q)
               }).length === 0 && (
                  <div className="py-10 text-center space-y-2">
                     <p className="text-sm font-semibold text-foreground">
                        «{searchQuery}» bo‘yicha mahsulot topilmadi
                     </p>
                     <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                        Boshqa nom yoki kategoriya bo‘yicha qidirib ko‘ring.
                     </p>
                     <button
                        type="button"
                        onClick={() => runCommand(() => router.push('/catalog'))}
                        className="text-xs font-semibold text-[#E3B04B] hover:underline pt-2 block mx-auto cursor-pointer"
                     >
                        Barcha mahsulotlar katalogini ochish →
                     </button>
                  </div>
               )}

               {/* Matching Products Group */}
               <CommandGroup
                  heading={
                     searchQuery.trim()
                        ? `Topilgan mahsulotlar`
                        : `Mavjud arenda mahsulotlari (${products.length} ta)`
                  }
               >
                  {products
                     .filter((p) => {
                        if (!searchQuery.trim()) return true
                        const q = searchQuery.toLowerCase().trim()
                        const title = p.title?.toLowerCase() || ''
                        const brand = p.brand?.title?.toLowerCase() || ''
                        const cats = p.categories?.map((c) => c.title.toLowerCase()).join(' ') || ''
                        const desc = p.description?.toLowerCase() || ''
                        return title.includes(q) || brand.includes(q) || cats.includes(q) || desc.includes(q)
                     })
                     .map((product) => {
                        const price = product.discount && product.discount > 0
                           ? product.price - product.discount
                           : product.price
                        const img = product.images?.[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=200'

                        return (
                           <div
                              key={product.id}
                              onClick={() => {
                                 runCommand(() => router.push(`/products/${product.id}`))
                              }}
                              className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer select-none group"
                           >
                              <div className="flex items-center gap-3 min-w-0">
                                 <div className="relative h-11 w-11 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-border/80">
                                    <img
                                       src={img}
                                       alt={product.title}
                                       className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                                       onError={(e) => {
                                          ;(e.currentTarget as HTMLImageElement).src =
                                             'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=200'
                                       }}
                                    />
                                 </div>
                                 <div className="min-w-0">
                                    <p className="font-semibold text-xs sm:text-sm text-foreground truncate group-hover:text-[#E3B04B] transition-colors">
                                       {product.title}
                                    </p>
                                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                                       {product.brand?.title && (
                                          <span className="font-medium text-foreground/80">{product.brand.title}</span>
                                       )}
                                       {product.categories?.[0]?.title && (
                                          <>
                                             <span>·</span>
                                             <span>{product.categories[0].title}</span>
                                          </>
                                       )}
                                       {product.deposit ? (
                                          <>
                                             <span>·</span>
                                             <span className="text-emerald-600 dark:text-emerald-400 font-medium">Zalog mavjud</span>
                                          </>
                                       ) : null}
                                    </div>
                                 </div>
                              </div>

                              <div className="text-right shrink-0">
                                 <div className="font-bold font-mono text-xs sm:text-sm text-foreground">
                                    {formatPrice(price)}
                                 </div>
                                 <span className="text-[10px] text-muted-foreground block">/kunlik arenda</span>
                              </div>
                           </div>
                        )
                     })}
               </CommandGroup>

               {/* Quick Navigation Sections */}
               <CommandSeparator className="my-2" />
               <CommandGroup heading="Bo‘limlar va Sahifalar">
                  <div
                     onClick={() => runCommand(() => router.push('/catalog'))}
                     className="flex items-center justify-between p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-xs font-medium text-foreground transition-colors"
                  >
                     <div className="flex items-center gap-2.5">
                        <Layers className="h-4 w-4 text-[#E3B04B]" />
                        <span>Katalog (Barcha buyumlar va filtrlar)</span>
                     </div>
                     <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>

                  <div
                     onClick={() => runCommand(() => router.push('/my-rentals'))}
                     className="flex items-center justify-between p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-xs font-medium text-foreground transition-colors"
                  >
                     <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 text-blue-500" />
                        <span>Mening arendalarim</span>
                     </div>
                     <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>

                  <div
                     onClick={() => runCommand(() => router.push('/blog'))}
                     className="flex items-center justify-between p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-xs font-medium text-foreground transition-colors"
                  >
                     <div className="flex items-center gap-2.5">
                        <Newspaper className="h-4 w-4 text-purple-500" />
                        <span>Yangiliklar va Qo‘llanmalar (Blog)</span>
                     </div>
                     <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
               </CommandGroup>
            </CommandList>
         </CommandDialog>
      </>
   )
}
