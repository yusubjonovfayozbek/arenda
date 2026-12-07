import {
   BlogPostCard,
   BlogPostGrid,
   BlogPostSkeletonGrid,
} from '@/components/native/BlogCard'
import Carousel from '@/components/native/Carousel'
import { ProductGrid, ProductSkeletonGrid } from '@/components/native/Product'
import { Heading } from '@/components/native/heading'
import { Separator } from '@/components/native/separator'
import prisma from '@/lib/prisma'
import { isVariableValid } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function Index() {
   const products = await prisma.product.findMany({
      include: {
         brand: true,
         categories: true,
      },
   })

   const blogs = await prisma.blog.findMany({
      include: { author: true },
      take: 3,
   })

   const rawBanners = await prisma.banner.findMany()
   const safeBannerFallback =
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&auto=format&fit=crop&q=80'
   const bannerImages = rawBanners.map((obj) =>
      obj.image && !obj.image.includes('globaltv.es') ? obj.image : safeBannerFallback
   )

   return (
      <div className="flex flex-col border-neutral-200 dark:border-neutral-700">
         <Carousel images={bannerImages} />
         <Separator className="my-8" />
         <Heading
            title="Arenda Katalogi"
            description="Qisqa yoki uzoq muddatli arendaga beriladigan barcha buyumlar va jihozlar to‘plami."
         />
         {isVariableValid(products) ? (
            <ProductGrid products={products} />
         ) : (
            <ProductSkeletonGrid />
         )}
         <Separator className="my-8" />
         <Heading
            title="Foydali Maqolalar"
            description="Arenda va jihozlardan to‘g‘ri foydalanish bo‘yicha qo‘llanmalar."
         />
         {isVariableValid(blogs) ? (
            <BlogPostGrid blogs={blogs} />
         ) : (
            <BlogPostSkeletonGrid />
         )}
      </div>
   )
}
