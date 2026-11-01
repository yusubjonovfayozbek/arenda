export interface RentalRecord {
   id: string
   productId: string
   productTitle: string
   productImage: string
   customerName: string
   customerEmail: string
   customerPhone: string
   startDate: string // YYYY-MM-DD
   endDate: string   // YYYY-MM-DD
   days: number
   dailyPrice: number
   deposit: number
   totalAmount: number
   status: 'PENDING' | 'ACTIVE' | 'RETURNED' | 'CANCELLED'
   isDepositRefunded: boolean
   depositRefundedAt?: string | null
   createdAt: string
}

function formatDateString(date: Date): string {
   const y = date.getFullYear()
   const m = String(date.getMonth() + 1).padStart(2, '0')
   const d = String(date.getDate()).padStart(2, '0')
   return `${y}-${m}-${d}`
}

const today = new Date()
const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)
const inFiveDays = new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000)
const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000)

const globalRentals: RentalRecord[] = [
   {
      id: 'rent_101',
      productId: 'prod_2',
      productTitle: 'Bang and Olufsen Speaker',
      productImage: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80',
      customerName: 'Malika Karimova',
      customerEmail: 'malika@example.com',
      customerPhone: '+998 93 987 65 43',
      startDate: formatDateString(threeDaysAgo),
      endDate: formatDateString(tomorrow),
      days: 4,
      dailyPrice: 229.99,
      deposit: 100.0,
      totalAmount: 4 * 229.99 + 100.0,
      status: 'ACTIVE',
      isDepositRefunded: false,
      createdAt: new Date(threeDaysAgo.getTime() - 10000).toISOString(),
   },
   {
      id: 'rent_102',
      productId: 'prod_6',
      productTitle: 'Carl Hauser Scanner',
      productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      customerName: 'Ali Vohidov',
      customerEmail: 'ali.v@example.com',
      customerPhone: '+998 90 123 45 67',
      startDate: formatDateString(yesterday),
      endDate: formatDateString(inFiveDays),
      days: 6,
      dailyPrice: 89.99,
      deposit: 50.0,
      totalAmount: 6 * 89.99 + 50.0,
      status: 'ACTIVE',
      isDepositRefunded: false,
      createdAt: new Date(yesterday.getTime() - 50000).toISOString(),
   },
   {
      id: 'rent_103',
      productId: 'prod_4',
      productTitle: 'Monocle Sneakers',
      productImage: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
      customerName: 'Jasur Ergashev',
      customerEmail: 'jasur@example.com',
      customerPhone: '+998 91 555 12 34',
      startDate: formatDateString(new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)),
      endDate: formatDateString(yesterday),
      days: 6,
      dailyPrice: 110.0,
      deposit: 40.0,
      totalAmount: 6 * 110.0 + 40.0,
      status: 'RETURNED',
      isDepositRefunded: false,
      createdAt: new Date(today.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
   },
]

declare global {
   // eslint-disable-next-line no-var
   var __adminRentals: RentalRecord[] | undefined
}

if (!global.__adminRentals) {
   global.__adminRentals = globalRentals
}

export function getAllRentals(): RentalRecord[] {
   return global.__adminRentals || []
}

export function updateRental(
   id: string,
   updates: Partial<RentalRecord>
): RentalRecord | null {
   const rentals = getAllRentals()
   const idx = rentals.findIndex((r) => r.id === id)
   if (idx === -1) return null

   const updated = {
      ...rentals[idx],
      ...updates,
   }
   rentals[idx] = updated
   return updated
}
