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

   // 1. Shartnoma va qonuniy javobgarlik roziligi
   renterAgreed?: boolean
   renterAgreedAt?: string
   agreementDetails?: {
      damageLiability: boolean
      criminalLiabilityWarning: boolean
      acceptedByCustomer: boolean
   }

   // 2. Berish paytidagi mahsulot holati rasmlari (Orqa, oldi, yonbosh)
   handoverPhotos?: string[]
   handoverNotes?: string
   handedOverAt?: string

   // 3. Qaytarib olishdagi mahsulot holati rasmlari va zalog
   returnPhotos?: string[]
   returnNotes?: string
   returnedAt?: string
   depositRefundAmount?: number

   // 4. To‘lov tizimi (Payme / Click / Uzum) integratsiyasi
   paymentMethod?: 'payme' | 'click' | 'uzum' | 'cash'
   paymentStatus?: 'PAID' | 'PENDING' | 'FAILED'
   transactionId?: string
   paidAt?: string
   paidAmountUzs?: number
   paymeReceiptUrl?: string
}

// Helper to get formatted date string (YYYY-MM-DD)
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

// Initial pre-seeded rental bookings
const globalRentals: RentalRecord[] = [
   {
      id: 'rent_101',
      productId: 'prod_2',
      productTitle: 'Bang and Olufsen Speaker',
      productImage: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80',
      customerName: 'Fayozbek Yusubjonov',
      customerEmail: 'fayozchekyusubhonov@gmail.com',
      customerPhone: '+998 90 123 45 67',
      startDate: formatDateString(threeDaysAgo),
      endDate: formatDateString(tomorrow), // Return due tomorrow!
      days: 4,
      dailyPrice: 200000,
      deposit: 100000,
      totalAmount: 4 * 200000 + 100000,
      status: 'ACTIVE',
      isDepositRefunded: false,
      createdAt: new Date(threeDaysAgo.getTime() - 10000).toISOString(),
      renterAgreed: true,
      renterAgreedAt: new Date(threeDaysAgo.getTime()).toISOString(),
      handoverPhotos: [
         'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600&auto=format&fit=crop&q=80',
         'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
         'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=600&auto=format&fit=crop&q=80',
      ],
      handedOverAt: new Date(threeDaysAgo.getTime()).toISOString(),
      paymentMethod: 'payme',
      paymentStatus: 'PAID',
      transactionId: 'PAYME_101_INIT',
      paidAt: new Date(threeDaysAgo.getTime() - 10000).toISOString(),
      paidAmountUzs: 4 * 200000 + 100000,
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
      dailyPrice: 90000,
      deposit: 50000,
      totalAmount: 6 * 90000 + 50000,
      status: 'ACTIVE',
      isDepositRefunded: false,
      createdAt: new Date(yesterday.getTime() - 50000).toISOString(),
      renterAgreed: true,
      renterAgreedAt: new Date(yesterday.getTime()).toISOString(),
      handoverPhotos: [
         'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
         'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&auto=format&fit=crop&q=80',
      ],
      handedOverAt: new Date(yesterday.getTime()).toISOString(),
      paymentMethod: 'payme',
      paymentStatus: 'PAID',
      transactionId: 'PAYME_102_INIT',
      paidAt: new Date(yesterday.getTime() - 50000).toISOString(),
      paidAmountUzs: 6 * 90000 + 50000,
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
      dailyPrice: 120000,
      deposit: 60000,
      totalAmount: 6 * 120000 + 60000,
      status: 'RETURNED', // Returned, awaiting deposit refund!
      isDepositRefunded: true,
      depositRefundedAt: new Date().toISOString(),
      createdAt: new Date(today.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      renterAgreed: true,
      handoverPhotos: [
         'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80',
      ],
      returnPhotos: [
         'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80',
      ],
      returnedAt: new Date(today.getTime() - 100000).toISOString(),
      depositRefundAmount: 60000,
      paymentMethod: 'payme',
      paymentStatus: 'PAID',
      transactionId: 'PAYME_103_INIT',
      paidAt: new Date(today.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      paidAmountUzs: 6 * 120000 + 60000,
   },
]

import { getDataFilePath, safeReadJson, safeWriteJson } from './data-dir'

function normalizeRentalPrice(val: number): number {
   if (!val || isNaN(val)) return 100000
   if (val < 1000) return Math.round(val * 1000)
   return Math.round(val)
}

function loadRentalsFromDisk(): RentalRecord[] | null {
   try {
      const parsed = safeReadJson<RentalRecord[]>('rentals.json', [])
      if (Array.isArray(parsed) && parsed.length > 0) {
         return parsed.map((r: RentalRecord) => {
            const dailyPrice = normalizeRentalPrice(r.dailyPrice)
            const deposit = normalizeRentalPrice(r.deposit)
            const days = r.days || 1
            const totalAmount = r.totalAmount < 1000 ? (dailyPrice * days + deposit) : Math.round(r.totalAmount)
            return {
               ...r,
               dailyPrice,
               deposit,
               totalAmount,
            }
         })
      }
   } catch (err) {
      console.warn('[RentalsStore] Failed to load from disk:', err)
   }
   return null
}

export function saveRentalsToDisk(): void {
   try {
      safeWriteJson('rentals.json', getAllRentals())
   } catch (err) {
      console.warn('[RentalsStore] Failed to save to disk:', err)
   }
}

// Attach to global for Next.js hot reload persistence
declare global {
   // eslint-disable-next-line no-var
   var __storefrontRentals: RentalRecord[] | undefined
}

if (!global.__storefrontRentals) {
   const fromDisk = loadRentalsFromDisk()
   if (fromDisk && fromDisk.length > 0) {
      const rentalMap = new Map<string, RentalRecord>()
      globalRentals.forEach((r) => rentalMap.set(r.id, r))
      fromDisk.forEach((r) => rentalMap.set(r.id, r))
      global.__storefrontRentals = Array.from(rentalMap.values())
   } else {
      global.__storefrontRentals = [...globalRentals]
   }
   saveRentalsToDisk()
}

export function getAllRentals(): RentalRecord[] {
   return global.__storefrontRentals || []
}

export function getRentalsByProductId(productId: string): RentalRecord[] {
   return getAllRentals().filter(
      (r) =>
         r.productId === productId &&
         r.status !== 'CANCELLED' &&
         r.paymentStatus === 'PAID'
   )
}

export function checkDatesOverlap(
   startA: string,
   endA: string,
   startB: string,
   endB: string
): boolean {
   return startA <= endB && endA >= startB
}

export function isRangeAvailable(
   productId: string,
   startDate: string,
   endDate: string,
   excludeRentalId?: string
): { available: boolean; conflictingRental?: RentalRecord } {
   const existing = getRentalsByProductId(productId)
   for (const rental of existing) {
      if (excludeRentalId && rental.id === excludeRentalId) continue
      if (checkDatesOverlap(startDate, endDate, rental.startDate, rental.endDate)) {
         return { available: false, conflictingRental: rental }
      }
   }
   return { available: true }
}

export function createNewRental(data: Omit<RentalRecord, 'id' | 'createdAt'>): RentalRecord {
   const newRental: RentalRecord = {
      ...data,
      id: `rent_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
   }
   global.__storefrontRentals = [newRental, ...(global.__storefrontRentals || [])]
   saveRentalsToDisk()
   return newRental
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
   saveRentalsToDisk()
   return updated
}

export function deleteRental(id: string): boolean {
   const rentals = getAllRentals()
   const idx = rentals.findIndex((r) => r.id === id)
   if (idx !== -1) {
      rentals.splice(idx, 1)
      saveRentalsToDisk()
      return true
   }
   return false
}
