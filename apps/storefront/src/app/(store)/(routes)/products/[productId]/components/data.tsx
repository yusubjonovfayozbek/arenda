import { Separator } from '@/components/native/separator'
import { Badge } from '@/components/ui/badge'
import type { ProductWithIncludes } from '@/types/prisma'
import Link from 'next/link'

import { formatPrice } from '@/lib/currency'
import CartButton from './cart_button'
import RentalBooking from './rental-booking'
import WishlistButton from './wishlist_button'

export const DataSection = async ({
   product,
}: {
   product: ProductWithIncludes
}) => {
   function Price() {
      if (product?.discount > 0) {
         const price = product?.price - product?.discount
         const percentage = (product?.discount / product?.price) * 100
         return (
            <div className="flex gap-2 items-center">
               <Badge className="flex gap-2" variant="destructive">
                  <div className="line-through">{formatPrice(product?.price)} / kun</div>
                  <div>-%{percentage.toFixed(0)}</div>
               </Badge>
               <h2 className="text-xl font-bold">{formatPrice(price)} <span className="text-sm font-normal text-muted-foreground">/ kunlik arenda</span></h2>
            </div>
         )
      }

      return <h2 className="text-xl font-bold">{formatPrice(product?.price)} <span className="text-sm font-normal text-muted-foreground">/ kunlik arenda</span></h2>
   }

   return (
      <div className="col-span-1 md:col-span-2 w-full rounded-2xl bg-neutral-100 dark:bg-neutral-900 p-4 sm:p-6">
         <div className="flex items-start justify-between">
            <h3 className="mb-2 text-2xl font-bold">{product.title}</h3>
            <WishlistButton product={product} />
         </div>
         <Separator />
         <div className="flex gap-2 mb-2 items-center text-xs">
            <span className="text-muted-foreground">Brend:</span>
            <Link href={`/products?brand=${product?.brand?.title}`}>
               <Badge variant="outline">{product?.brand?.title}</Badge>
            </Link>
         </div>
         <div className="flex gap-2 items-center text-xs">
            <span className="text-muted-foreground">Kategoriyalar:</span>
            {product.categories.map(({ title }, index) => (
               <Link key={index} href={`/products?category=${title}`}>
                  <Badge variant="outline">{title}</Badge>
               </Link>
            ))}
         </div>
         <Separator />
         <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>

         <Separator />
         <div className="block space-y-4">
            <Price />
            <RentalBooking product={product} />
         </div>
      </div>
   )
}
