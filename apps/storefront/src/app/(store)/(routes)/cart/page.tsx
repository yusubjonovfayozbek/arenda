'use client'

import { Heading } from '@/components/native/heading'
import { CartContextProvider } from '@/state/Cart'

import { CartGrid } from './components/grid'

export default function Cart() {
   return (
      <CartContextProvider>
         <Heading
            title="Arenda Savati"
            description="Quyida arendaga olish uchun tanlangan buyumlar va hisob-kitoblar ko‘rsatilgan."
         />
         <CartGrid />
      </CartContextProvider>
   )
}
