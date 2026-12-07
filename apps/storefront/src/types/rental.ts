export type PaymentMethodType = 'payme' | 'click' | 'uzum' | 'cash'

export type PaymentStatusType =
   | 'AWAITING_PAYMENT'
   | 'AWAITING_CASH_PAYMENT'
   | 'PROCESSING'
   | 'PAID'
   | 'FAILED'
   | 'CANCELLED'
   | 'REFUNDED'

export type BillingPeriodType = 'daily' | 'monthly'

export type RentalStatusType = 'PENDING' | 'ACTIVE' | 'RETURNED' | 'CANCELLED'

export interface RentalAgreementDetails {
   damageLiability: boolean
   criminalLiabilityWarning: boolean
   acceptedByCustomer: boolean
}

export interface RentalRecord {
   id: string
   userId?: string | null
   productId: string
   productTitle: string
   productImage: string
   customerName: string
   customerEmail: string
   customerPhone: string
   startDate: string // YYYY-MM-DD
   endDate: string // YYYY-MM-DD
   days: number
   billingPeriod?: BillingPeriodType
   months?: number | null
   dailyPrice: number
   deposit: number
   totalAmount: number
   status: RentalStatusType
   isDepositRefunded: boolean
   depositRefundedAt?: string | null
   depositRefundAmount?: number | null
   createdAt: string

   renterAgreed?: boolean
   renterAgreedAt?: string | null
   agreementDetails?: RentalAgreementDetails | null

   handoverPhotos?: string[]
   handoverNotes?: string | null
   handedOverAt?: string | null

   returnPhotos?: string[]
   returnNotes?: string | null
   returnedAt?: string | null

   paymentMethod: PaymentMethodType
   paymentStatus: PaymentStatusType
   paymentProvider?: string | null
   transactionId?: string | null
   providerTransactionId?: string | null
   paidAt?: string | null
   paidAmountUzs?: number | null
   paymeReceiptUrl?: string | null
   expiresAt?: string | null

   ownerId?: string | null
   commissionRate?: number | null
   commissionAmount?: number | null
   sellerPayout?: number | null
   lateFee?: number | null
}
