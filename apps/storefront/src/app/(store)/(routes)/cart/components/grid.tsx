'use client'

import React from 'react'
import Link from 'next/link'
import { ShoppingBag, ArrowRight } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { isVariableValid } from '@/lib/utils'
import { useCartContext } from '@/state/Cart'

import { Item } from './item'
import { Receipt } from './receipt'
import { Skeleton } from './skeleton'

export const CartGrid = () => {
   const { loading, cart } = useCartContext()

   const items = cart?.items || []

   if (!loading && items.length === 0) {
      return (
         <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
               <Card className="border-dashed">
                  <CardContent className="p-12 text-center flex flex-col items-center justify-center">
                     <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-4">
                        <ShoppingBag className="h-8 w-8" />
                     </div>
                     <h3 className="text-lg font-bold">Arenda savati bo‘sh</h3>
                     <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
                        Siz hali birorta ham buyumni arendaga olish uchun savatga qo‘shmadingiz. Mahsulotlar katalogidan o‘zingizga keraklisini tanlang.
                     </p>
                     <Link href="/products">
                        <Button className="text-xs font-semibold">
                           Mahsulotlar katalogiga o‘tish
                           <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                        </Button>
                     </Link>
                  </CardContent>
               </Card>
            </div>
            <Receipt />
         </div>
      )
   }

   return (
      <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="md:col-span-2 space-y-3">
            {loading ? (
               [...Array(3)].map((_, index) => <Skeleton key={index} />)
            ) : (
               items.map((cartItem: any, index: number) => (
                  <Item cartItem={cartItem} index={index} key={cartItem.id || index} />
               ))
            )}
         </div>
         <Receipt />
      </div>
   )
}
