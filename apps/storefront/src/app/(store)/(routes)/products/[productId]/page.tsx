import Carousel from '@/components/native/Carousel'
import prisma from '@/lib/prisma'
import { isVariableValid } from '@/lib/utils'
import { ChevronRightIcon } from 'lucide-react'
import type { Metadata, ResolvingMetadata } from 'next'
import Link from 'next/link'

import { DataSection } from './components/data'

export const dynamic = 'force-dynamic'

type Props = {
   params: { productId: string }
   searchParams: { [key: string]: string | string[] | undefined }
}

export async function generateMetadata(
   { params }: Props,
   parent: ResolvingMetadata
): Promise<Metadata> {
   try {
      const product = await prisma.product.findUnique({
         where: {
            id: params.productId,
         },
      })

      return {
         title: product?.title ? `${product.title} | Arenda` : 'Mahsulot | Arenda',
         description: product?.description || 'Arenda platformasi mahsuloti',
         keywords: product?.keywords || [],
         openGraph: {
            images: product?.images || [],
         },
      }
   } catch {
      return {
         title: 'Mahsulot | Arenda',
      }
   }
}

export default async function Product({
   params,
}: {
   params: { productId: string }
}) {
   let product = null
   try {
      product = await prisma.product.findUnique({
         where: {
            id: params.productId,
         },
         include: {
            brand: true,
            categories: true,
         },
      })
   } catch {
      product = null
   }

   if (product && isVariableValid(product)) {
      return (
         <>
            <Breadcrumbs product={product} />
            <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
               <ImageColumn product={product} />
               <DataSection product={product} />
            </div>
         </>
      )
   }

   return (
      <div className="py-20 text-center space-y-4">
         <h2 className="text-2xl font-bold">Mahsulot topilmadi</h2>
         <p className="text-muted-foreground text-sm">
            Qidirilayotgan mahsulot mavjud emas yoki o‘chirilgan bo‘lishi mumkin.
         </p>
         <Link
            href="/catalog"
            className="inline-block px-4 py-2 bg-[#E3B04B] text-black font-semibold text-sm rounded-lg"
         >
            Katalogga qaytish
         </Link>
      </div>
   )
}

const ImageColumn = ({ product }) => {
   return (
      <div className="relative w-full col-span-1 rounded-2xl overflow-hidden">
         <Carousel images={product?.images} />
      </div>
   )
}

const Breadcrumbs = ({ product }) => {
   return (
      <nav className="flex text-muted-foreground" aria-label="Breadcrumb">
         <ol className="inline-flex items-center gap-2">
            <li className="inline-flex items-center">
               <Link
                  href="/"
                  className="inline-flex items-center text-sm font-medium"
               >
                  Home
               </Link>
            </li>
            <li>
               <div className="flex items-center gap-2">
                  <ChevronRightIcon className="h-4" />
                  <Link className="text-sm font-medium" href="/products">
                     Products
                  </Link>
               </div>
            </li>
            <li aria-current="page">
               <div className="flex items-center gap-2">
                  <ChevronRightIcon className="h-4" />
                  <span className="text-sm font-medium">{product?.title}</span>
               </div>
            </li>
         </ol>
      </nav>
   )
}
