export interface RentalCartItem {
   id: string
   productId: string
   product: any
   count: number
   startDate: string
   endDate: string
   days: number
   dailyPrice: number
   deposit: number
   totalAmount: number
}

export interface LocalCartState {
   items: RentalCartItem[]
}

export function writeLocalCart(cart: LocalCartState | any) {
   if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('Cart', JSON.stringify(cart))
      // Dispatch storage event so all components listening update
      window.dispatchEvent(new Event('cart-updated'))
   }
}

export function getLocalCart(): LocalCartState {
   if (typeof window !== 'undefined' && window.localStorage) {
      try {
         const item = window.localStorage.getItem('Cart')
         if (item) {
            const parsed = JSON.parse(item)
            if (Array.isArray(parsed?.items)) {
               return parsed
            }
         }
      } catch (error) {
         console.error('Error reading cart from localStorage', error)
      }
   }
   return { items: [] }
}

export function addRentalToLocalCart(rentalItem: {
   productId: string
   product: any
   startDate: string
   endDate: string
   days: number
   dailyPrice: number
   deposit: number
   totalAmount: number
}): LocalCartState {
   const currentCart = getLocalCart()
   const newItem: RentalCartItem = {
      id: `rc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      productId: rentalItem.productId,
      product: rentalItem.product,
      count: 1,
      startDate: rentalItem.startDate,
      endDate: rentalItem.endDate,
      days: rentalItem.days,
      dailyPrice: rentalItem.dailyPrice,
      deposit: rentalItem.deposit,
      totalAmount: rentalItem.totalAmount,
   }

   // Append item
   currentCart.items.push(newItem)
   writeLocalCart(currentCart)
   return currentCart
}

export function removeRentalFromLocalCart(itemIdOrIndex: string | number): LocalCartState {
   const currentCart = getLocalCart()
   if (typeof itemIdOrIndex === 'string') {
      currentCart.items = currentCart.items.filter((item) => item.id !== itemIdOrIndex)
   } else {
      currentCart.items.splice(itemIdOrIndex, 1)
   }
   writeLocalCart(currentCart)
   return currentCart
}

export function clearLocalCart(): LocalCartState {
   const emptyCart: LocalCartState = { items: [] }
   writeLocalCart(emptyCart)
   return emptyCart
}

export function getCountInCart({ cartItems, productId }: { cartItems?: any[]; productId: string }): number {
   try {
      if (!cartItems || !Array.isArray(cartItems)) return 0
      return cartItems.filter((i) => i?.productId === productId).length
   } catch (error) {
      console.error({ error })
      return 0
   }
}

export function calculateRentalTotals(items: any[]) {
   if (!Array.isArray(items) || items.length === 0) {
      return {
         itemCount: 0,
         rentalCost: 0,
         depositTotal: 0,
         grandTotal: 0,
      }
   }

   let rentalCost = 0
   let depositTotal = 0
   let grandTotal = 0

   for (const item of items) {
      const days = item.days || 1
      const fallbackDaily = (Number(item.product?.price) || 0) - (Number(item.product?.discount) || 0)
      const dailyPrice = Number(item.dailyPrice ?? fallbackDaily)
      const deposit = Number(item.deposit ?? 50)
      const itemRental = days * dailyPrice
      const itemTotal = Number(item.totalAmount ?? (itemRental + deposit))

      rentalCost += itemRental
      depositTotal += deposit
      grandTotal += itemTotal
   }

   return {
      itemCount: items.length,
      rentalCost: Number(rentalCost.toFixed(2)),
      depositTotal: Number(depositTotal.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
   }
}
