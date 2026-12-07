'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Calendar, Trash2, ShieldCheck } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { removeRentalFromLocalCart } from '@/lib/cart'
import { useCartContext } from '@/state/Cart'

import { formatPrice } from '@/lib/currency'

export const Item = ({ cartItem, index }: { cartItem: any; index: number }) => {
   const { dispatchCart } = useCartContext()

   const product = cartItem?.product || {}
   const productId = cartItem?.productId || product?.id
   const days = cartItem?.days || 1
   const fallbackDaily = (Number(product?.price) || 0) - (Number(product?.discount) || 0)
   const dailyPrice = Number(cartItem?.dailyPrice ?? fallbackDaily)
   const deposit = Number(cartItem?.deposit ?? 50)
   const totalAmount = Number(cartItem?.totalAmount ?? (days * dailyPrice + deposit))
   const imageSrc =
      (product?.images && product.images[0]) ||
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=600&q=80'

   function handleRemove() {
      const updated = removeRentalFromLocalCart(cartItem.id || index)
      dispatchCart(updated)
   }

   return (
      <Card className="mb-3 overflow-hidden border shadow-xs hover:border-primary/40 transition-colors">
         <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
               {/* Product Image */}
               <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-800">
                  <Link href={`/products/${productId}`}>
                     <Image
                        src={imageSrc}
                        alt={product?.title || 'Rental Item'}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100px, 120px"
                     />
                  </Link>
               </div>

               {/* Details */}
               <div className="flex-1 min-w-0 space-y-1.5 w-full">
                  <div className="flex items-start justify-between gap-2">
                     <Link
                        href={`/products/${productId}`}
                        className="font-semibold text-base hover:text-primary transition-colors line-clamp-1"
                     >
                        {product?.title || 'Arenda Mahsuloti'}
                     </Link>
                     <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleRemove}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                        title="O‘chirish"
                     >
                        <Trash2 className="h-4 w-4" />
                     </Button>
                  </div>

                  {/* Rental Dates Badge */}
                  {cartItem?.startDate && cartItem?.endDate ? (
                     <div className="flex items-center gap-1.5 text-xs text-primary font-medium bg-primary/10 w-fit px-2.5 py-1 rounded-md">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                           {cartItem.startDate} — {cartItem.endDate} ({days} kun)
                        </span>
                     </div>
                  ) : (
                     <Badge variant="outline" className="text-xs">
                        Kunlik arenda ({days} kun)
                     </Badge>
                  )}

                  {/* Financial Breakdown */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                     <div>
                        Kunlik narx: <span className="font-semibold text-foreground">{formatPrice(dailyPrice)}</span>
                     </div>
                     <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Zalog: <span className="font-semibold">{formatPrice(deposit)}</span>
                     </div>
                     <div className="ml-auto font-bold text-sm text-foreground">
                        Jami: <span className="text-primary">{formatPrice(totalAmount)}</span>
                     </div>
                  </div>
               </div>
            </div>
         </CardContent>
      </Card>
   )
}
