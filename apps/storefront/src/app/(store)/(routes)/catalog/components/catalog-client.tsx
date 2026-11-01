'use client'

import React, { useState, useMemo } from 'react'
import { Search, X, Sparkles, Layers } from 'lucide-react'
import { Product } from '@/components/native/Product'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface CategoryItem {
   id: string
   title: string
   uzTitle?: string
   icon?: string
}

interface CatalogClientProps {
   initialProducts: any[]
   categories: CategoryItem[]
}

// Category display mapping for nice Uzbek names and icons
const CATEGORY_MAP: Record<string, { uz: string; icon: string }> = {
   All: { uz: 'Barcha kategoriyalar', icon: '✨' },
   Electronics: { uz: 'Elektronika & Gadjetlar', icon: '⚡' },
   'Home & Kitchen': { uz: 'Uy va Oshxona', icon: '🏠' },
   Accessories: { uz: 'Aksessuarlar', icon: '🎒' },
   Clothing: { uz: 'Kiyim-kechak', icon: '👕' },
   Books: { uz: 'Kitoblar', icon: '📚' },
   Toys: { uz: 'O‘yinchoqlar', icon: '🎮' },
   Jewelery: { uz: 'Zargarlik buyumlari', icon: '💎' },
   Photography: { uz: 'Foto & Video', icon: '📷' },
   Tools: { uz: 'Qurilish & Ta’mirlash', icon: '🛠️' },
   Sports: { uz: 'Sport & Dam olish', icon: '⚽' },
}

export function CatalogClient({ initialProducts, categories }: CatalogClientProps) {
   const [searchQuery, setSearchQuery] = useState('')
   const [selectedCategory, setSelectedCategory] = useState<string>('All')

   // Build category list with "All" first, then the database categories
   const allCategories = useMemo(() => {
      const uniqueTitles = Array.from(
         new Set(categories.map((c) => c.title).filter(Boolean))
      )
      return ['All', ...uniqueTitles]
   }, [categories])

   // Split categories into exactly 2 rows as requested ("pastida kategoriyalar 2 qatorda")
   const halfLength = Math.ceil(allCategories.length / 2)
   const row1 = allCategories.slice(0, halfLength)
   const row2 = allCategories.slice(halfLength)

   // Filter products based on search and selected category
   const filteredProducts = useMemo(() => {
      return initialProducts.filter((product) => {
         const matchSearch =
            !searchQuery.trim() ||
            product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (product.description &&
               product.description.toLowerCase().includes(searchQuery.toLowerCase()))

         const matchCategory =
            selectedCategory === 'All' ||
            (product.categories &&
               product.categories.some(
                  (c: any) => c.title.toLowerCase() === selectedCategory.toLowerCase()
               ))

         return matchSearch && matchCategory
      })
   }, [initialProducts, searchQuery, selectedCategory])

   function getCategoryLabel(cat: string) {
      if (CATEGORY_MAP[cat]) {
         return `${CATEGORY_MAP[cat].icon} ${CATEGORY_MAP[cat].uz}`
      }
      return cat
   }

   return (
      <div className="space-y-6">
         {/* 1. TEPADA QIDIRUV (Search bar at the top) */}
         <div className="relative max-w-2xl mx-auto">
            <div className="relative flex items-center">
               <Search className="absolute left-4 h-5 w-5 text-muted-foreground pointer-events-none" />
               <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buyumlar, texnika yoki jihoz nomini qidirish..."
                  className="w-full pl-12 pr-10 py-3.5 bg-background border border-border rounded-xl text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#E3B04B] focus:border-[#E3B04B] transition-all"
               />
               {searchQuery && (
                  <button
                     type="button"
                     onClick={() => setSearchQuery('')}
                     className="absolute right-3.5 p-1 rounded-full text-muted-foreground hover:text-foreground"
                  >
                     <X className="h-4 w-4" />
                  </button>
               )}
            </div>
         </div>

         {/* 2. PASTIDA KATEGORIYALAR 2 QATORDA (Categories arranged in 2 rows below search) */}
         <div className="space-y-2.5 max-w-4xl mx-auto bg-muted/40 p-4 rounded-2xl border border-border/60">
            <div className="flex items-center justify-between px-1 mb-1">
               <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  Kategoriyalar
               </span>
               <span className="text-xs text-muted-foreground">
                  {filteredProducts.length} ta buyum topildi
               </span>
            </div>

            {/* Row 1 */}
            <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 scrollbar-none">
               {row1.map((cat) => {
                  const isActive = selectedCategory === cat
                  return (
                     <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                           'whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer border',
                           isActive
                              ? 'bg-[#1A1A18] text-white border-[#1A1A18] shadow-sm dark:bg-white dark:text-[#1A1A18]'
                              : 'bg-background hover:bg-muted text-foreground border-border hover:border-border/80'
                        )}
                     >
                        {getCategoryLabel(cat)}
                     </button>
                  )
               })}
            </div>

            {/* Row 2 */}
            <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pt-0.5 scrollbar-none">
               {row2.map((cat) => {
                  const isActive = selectedCategory === cat
                  return (
                     <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                           'whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer border',
                           isActive
                              ? 'bg-[#1A1A18] text-white border-[#1A1A18] shadow-sm dark:bg-white dark:text-[#1A1A18]'
                              : 'bg-background hover:bg-muted text-foreground border-border hover:border-border/80'
                        )}
                     >
                        {getCategoryLabel(cat)}
                     </button>
                  )
               })}
            </div>
         </div>

         {/* 3. MAHSULOTLAR RO‘YXATI (Products Grid) */}
         <div className="pt-4">
            {filteredProducts.length === 0 ? (
               <div className="text-center py-16 px-4 border border-dashed rounded-2xl bg-card">
                  <div className="h-12 w-12 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground mb-3">
                     <Search className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold">Hech narsa topilmadi</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
                     Tanlangan kategoriya yoki qidiruv so‘rovi bo‘yicha hozircha buyumlar mavjud emas.
                  </p>
                  <button
                     type="button"
                     onClick={() => {
                        setSelectedCategory('All')
                        setSearchQuery('')
                     }}
                     className="text-xs font-semibold text-primary underline underline-offset-4"
                  >
                     Barcha kategoriyalarni ko‘rish
                  </button>
               </div>
            ) : (
               <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  {filteredProducts.map((product) => (
                     <Product product={product} key={product.id} />
                  ))}
               </div>
            )}
         </div>
      </div>
   )
}
