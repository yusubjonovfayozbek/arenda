import { ImageSkeleton } from '@/components/native/icons'
import { Badge } from '@/components/ui/badge'
import {
   Card,
   CardContent,
   CardFooter,
   CardHeader,
} from '@/components/ui/card'
import { ProductWithIncludes } from '@/types/prisma'
import Image from 'next/image'
import Link from 'next/link'

export const ProductGrid = ({
   products,
}: {
   products: ProductWithIncludes[]
}) => {
   return (
      <div className="mb-6 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
         {products.map((product) => (
            <Product product={product} key={product.id} />
         ))}
      </div>
   )
}

export const ProductSkeletonGrid = () => {
   return (
      <div className="mb-6 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
         {[...Array(8)].map((_, index) => (
            <ProductSkeleton key={`product-skeleton-${index}`} />
         ))}
      </div>
   )
}

import { formatPrice } from '@/lib/currency'

export const Product = ({ product }: { product: ProductWithIncludes }) => {
   function Price() {
      if (product?.discount > 0) {
         const price = product?.price - product?.discount
         const percentage = (product?.discount / product?.price) * 100
         return (
            <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center">
               <Badge className="flex gap-1 text-[10px] sm:text-xs px-1.5 py-0.5" variant="destructive">
                  <span className="line-through">{formatPrice(product?.price)}</span>
                  <span>-%{percentage.toFixed(0)}</span>
               </Badge>
               <h2 className="font-bold text-xs sm:text-sm text-foreground">
                  {formatPrice(price)}<span className="text-[10px] sm:text-xs font-normal text-muted-foreground">/kun</span>
               </h2>
            </div>
         )
      }

      return (
         <h2 className="font-bold text-xs sm:text-sm text-foreground">
            {formatPrice(product?.price)}<span className="text-[10px] sm:text-xs font-normal text-muted-foreground">/kun</span>
         </h2>
      )
   }

   return (
      <Link className="group block h-full" href={`/products/${product.id}`}>
         <Card className="h-full border border-border/80 hover:border-primary/50 transition-all shadow-xs flex flex-col justify-between overflow-hidden rounded-xl">
            <div>
               <CardHeader className="p-0">
                  <div className="relative h-36 sm:h-48 md:h-52 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                     <Image
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        src={product?.images[0]}
                        alt={product.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                     />
                  </div>
               </CardHeader>
               <CardContent className="p-2.5 sm:p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                     <Badge variant="outline" className="text-[10px] sm:text-xs px-1.5 py-0 text-muted-foreground truncate max-w-[110px]">
                        {product?.categories[0]?.title || 'Arenda'}
                     </Badge>
                     <span className="text-[9px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                        Zalog
                     </span>
                  </div>

                  <h3 className="font-bold text-xs sm:text-sm text-foreground line-clamp-1 group-hover:text-[#E3B04B] transition-colors">
                     {product.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                     {product.description}
                  </p>
               </CardContent>
            </div>
            <CardFooter className="pt-0 pb-3 sm:pb-4 px-2.5 sm:px-4 flex justify-between items-center border-t border-border/40 mt-1">
               <Price />
            </CardFooter>
         </Card>
      </Link>
   )
}

export function ProductSkeleton() {
   return (
      <Link href="#">
         <div className="animate-pulse rounded-lg border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800">
            <div className="relative h-full w-full">
               <div className="flex h-40 w-full items-center justify-center rounded bg-neutral-300 dark:bg-neutral-700 ">
                  <ImageSkeleton />
               </div>
            </div>
            <div className="p-5">
               <div className="w-full">
                  <div className="mb-4 h-2.5 w-48 rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
                  <div className="mb-2.5 h-2 max-w-[480px] rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
                  <div className="mb-2.5 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
                  <div className="mb-2.5 h-2 max-w-[440px] rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
                  <div className="mb-2.5 h-2 max-w-[460px] rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
                  <div className="h-2 max-w-[360px] rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
               </div>
            </div>
         </div>
      </Link>
   )
}
