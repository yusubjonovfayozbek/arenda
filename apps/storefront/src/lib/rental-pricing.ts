export const UZBEK_REGIONS = [
   'Toshkent, Chilonzor',
   'Toshkent, Yunusobod',
   'Toshkent, Mirzo Ulug‘bek',
   'Toshkent, Yakkasaroy',
   'Samarqand',
   'Buxoro',
   'Farg‘ona',
   'Andijon',
   'Namangan',
] as const

export function getEffectiveDailyPrice(price: number, discount?: number | null): number {
   const base = Number(price) || 0
   const disc = Number(discount) || 0
   const raw = disc > 0 && disc < base ? base - disc : base
   return raw > 0 && raw < 1000 ? Math.round(raw * 1000) : Math.round(raw)
}

export function getEffectiveMonthlyPrice(
   price: number,
   discount?: number | null,
   monthlyPrice?: number | null
): number {
   const explicit = Number(monthlyPrice) || 0
   if (explicit > 0) {
      return explicit < 1000 ? Math.round(explicit * 1000) : Math.round(explicit)
   }
   const daily = getEffectiveDailyPrice(price, discount)
   // Default monthly rate offers ~33% discount vs 30 daily rates (20x daily)
   return Math.round(daily * 20)
}

export function getEffectiveDeposit(
   price: number,
   discount?: number | null,
   deposit?: number | null
): number {
   const explicit = Number(deposit) || 0
   if (explicit > 0) {
      return explicit < 1000 ? Math.round(explicit * 1000) : Math.round(explicit)
   }
   const daily = getEffectiveDailyPrice(price, discount)
   return Math.max(30000, Math.round(daily * 0.5))
}
