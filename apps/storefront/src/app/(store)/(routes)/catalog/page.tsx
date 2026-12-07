import React from 'react'
import { Metadata } from 'next'
import { Heading } from '@/components/native/heading'
import prisma from '@/lib/prisma'
import { CatalogClient } from './components/catalog-client'

export const metadata: Metadata = {
   title: 'Arenda Katalogi | Arenda Platformasi',
   description: 'Kategoriyalar bo‘yicha saralangan barcha arenda buyumlari.',
}

export const dynamic = 'force-dynamic'

export default async function CatalogPage() {
   const categories = await prisma.category.findMany({
      orderBy: { title: 'asc' },
   })

   const products = await prisma.product.findMany({
      where: {
         isAvailable: true,
      },
      orderBy: {
         orders: {
            _count: 'desc',
         },
      },
      include: {
         brand: true,
         categories: true,
      },
   })

   return (
      <div className="space-y-6 my-6">
         <div className="text-center max-w-xl mx-auto space-y-1">
            <h1 className="text-3xl font-bold tracking-tight font-['Space_Grotesk',sans-serif]">
               Arenda Katalogi
            </h1>
            <p className="text-xs text-muted-foreground">
               O‘zingizga kerakli texnika va buyumlarni qidirib toping yoki kategoriyalar orqali tanlang.
            </p>
         </div>

         <CatalogClient initialProducts={products} categories={categories} />
      </div>
   )
}
