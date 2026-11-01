'use client'

import React, { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { CartContextProvider } from '@/state/Cart'
import { Heading } from '@/components/native/heading'
import { CartGrid } from '../cart/components/grid'

export default function CheckoutPage() {
   const router = useRouter()

   return (
      <CartContextProvider>
         <div className="space-y-4">
            <Heading
               title="Arendani rasmiylashtirish"
               description="Savatdagi arenda buyumlarini tekshiring va ma'lumotlaringizni kiritib tasdiqlang."
            />
            <CartGrid />
         </div>
      </CartContextProvider>
   )
}
