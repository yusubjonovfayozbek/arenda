/**
 * Shared currency formatting utility for Arenda.uz platform.
 * Formats all numbers into Uzbek So'm (so‘m).
 * Example: formatPrice(150000) => "150 000 so‘m"
 */

export function formatPrice(amount: number | string | undefined | null): string {
   if (amount === undefined || amount === null || amount === '') return '0 so‘m'
   const num = Number(amount)
   if (isNaN(num)) return '0 so‘m'

   // If any legacy small number (< 1000) is passed, normalize to realistic so'm
   const normalized = num > 0 && num < 1000 ? Math.round(num * 1000) : Math.round(num)
   return `${normalized.toLocaleString('uz-UZ')} so‘m`
}

export function formatPriceNumber(amount: number | string | undefined | null): string {
   if (amount === undefined || amount === null || amount === '') return '0'
   const num = Number(amount)
   if (isNaN(num)) return '0'
   const normalized = num > 0 && num < 1000 ? Math.round(num * 1000) : Math.round(num)
   return normalized.toLocaleString('uz-UZ')
}

export const CURRENCY_LABEL = 'so‘m'
