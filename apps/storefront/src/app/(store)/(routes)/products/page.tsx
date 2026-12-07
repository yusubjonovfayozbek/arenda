import { ProductGrid, ProductSkeletonGrid } from '@/components/native/Product'
import { Heading } from '@/components/native/heading'
import { Separator } from '@/components/native/separator'
import prisma from '@/lib/prisma'
import { isVariableValid } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function ProductsPage({ searchParams }: { searchParams?: any }) {
   const { page = 1 } = searchParams ?? {}

   const products = await prisma.product.findMany({
      where: {
         isAvailable: true,
      },
      orderBy: {
         orders: {
            _count: 'desc',
         },
      },
      skip: (page - 1) * 24,
      take: 24,
      include: {
         brand: true,
         categories: true,
      },
   })

   return (
      <div className="space-y-6 my-6">
         <Heading
            title="Barcha buyumlar"
            description="Platformada arendaga beriladigan barcha buyumlar va jihozlar ro‘yxati."
         />
         <Separator />
         {isVariableValid(products) ? (
            <ProductGrid products={products} />
         ) : (
            <ProductSkeletonGrid />
         )}
      </div>
   )
}
