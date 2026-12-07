'use client'

import React, { useEffect, useState } from 'react'
import { format, isToday, isTomorrow, parseISO, isPast } from 'date-fns'
import {
   Clock,
   CheckCircle2,
   AlertTriangle,
   DollarSign,
   Phone,
   User,
   RotateCcw,
   ShieldCheck,
   Check,
} from 'lucide-react'

import { Heading } from '@/components/ui/heading'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'

interface RentalRecord {
   id: string
   productId: string
   productTitle: string
   customerName: string
   customerEmail: string
   customerPhone: string
   startDate: string
   endDate: string
   days: number
   dailyPrice: number
   deposit: number
   totalAmount: number
   status: 'PENDING' | 'ACTIVE' | 'RETURNED' | 'CANCELLED'
   paymentMethod?: string
   paymentStatus?: string
   paidAmountUzs?: number | null
   isDepositRefunded: boolean
   depositRefundedAt?: string | null
   createdAt: string
}

export default function AdminRentalsPage() {
   const [rentals, setRentals] = useState<RentalRecord[]>([])
   const [loading, setLoading] = useState(true)
   const [fetchError, setFetchError] = useState<string | null>(null)
   const [searchQuery, setSearchQuery] = useState('')
   const [actionLoading, setActionLoading] = useState<string | null>(null)

   async function fetchRentals() {
      try {
         setLoading(true)
         setFetchError(null)
         const res = await fetch('/api/rentals', { cache: 'no-store' })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            setFetchError(data.error || 'Arendalar ro‘yxatini yuklab bo‘lmadi.')
            setRentals([])
            return
         }
         setRentals(Array.isArray(data) ? data : [])
      } catch (err) {
         console.error('Failed to fetch rentals:', err)
         setFetchError('Server bilan bog‘lanishda xatolik.')
      } finally {
         setLoading(false)
      }
   }

   useEffect(() => {
      fetchRentals()
   }, [])

   async function handleUpdateStatus(rentalId: string, newStatus: string) {
      try {
         setActionLoading(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
         })
         if (res.ok) {
            await fetchRentals()
         }
      } catch (err) {
         console.error('Error updating status:', err)
      } finally {
         setActionLoading(null)
      }
   }

   async function handleRefundDeposit(rentalId: string) {
      try {
         setActionLoading(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isDepositRefunded: true }),
         })
         if (res.ok) {
            await fetchRentals()
         }
      } catch (err) {
         console.error('Error refunding deposit:', err)
      } finally {
         setActionLoading(null)
      }
   }

   async function handleConfirmCashPayment(rentalId: string) {
      try {
         setActionLoading(rentalId)
         const res = await fetch(`/api/rentals/${rentalId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentStatus: 'PAID' }),
         })
         if (res.ok) {
            await fetchRentals()
         }
      } catch (err) {
         console.error('Error confirming payment:', err)
      } finally {
         setActionLoading(null)
      }
   }

   const filteredRentals = rentals.filter((r) => {
      return (
         r.productTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
         r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
         r.customerPhone.toLowerCase().includes(searchQuery.toLowerCase())
      )
   })

   // 1. Hozir qo'lda/aktiv turganlar (Active Rentals)
   const activeRentals = filteredRentals.filter((r) => r.status === 'ACTIVE')

   // 2. Qaytarish vaqti kelganlar (Returns due today or tomorrow)
   const returnsDue = filteredRentals.filter((r) => {
      if (r.status !== 'ACTIVE') return false
      try {
         const end = parseISO(r.endDate)
         return isToday(end) || isTomorrow(end) || (isPast(end) && !isToday(end))
      } catch {
         return false
      }
   })

   // 3. Zalog nazorati (Deposit Control)
   const depositList = filteredRentals.filter(
      (r) => r.status === 'RETURNED' || r.status === 'ACTIVE'
   )

   return (
      <div className="space-y-6 my-6">
         <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <Heading
               title="Arenda boshqaruvi (Rentals Calendar / Management)"
               description="Aktiv buyumlar, qaytarish muddatlari va zalog pullari nazorati."
            />
            <div className="flex items-center gap-2">
               <Input
                  placeholder="Qidiruv..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
               />
               <Button variant="outline" onClick={fetchRentals}>
                  Yangilash
               </Button>
            </div>
         </div>

         {fetchError && (
            <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
               {fetchError}
            </div>
         )}

         {/* Metric cards */}
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
               <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium">Hozir qo‘lda (Aktiv)</CardTitle>
                  <Clock className="h-4 w-4 text-blue-500" />
               </CardHeader>
               <CardContent>
                  <div className="text-2xl font-bold">{activeRentals.length} ta</div>
                  <p className="text-xs text-muted-foreground mt-1">Mijozlar qo‘lidagi buyumlar</p>
               </CardContent>
            </Card>

            <Card>
               <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium">Qaytarish vaqti kelganlar</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
               </CardHeader>
               <CardContent>
                  <div className="text-2xl font-bold text-amber-600">{returnsDue.length} ta</div>
                  <p className="text-xs text-muted-foreground mt-1">Bugun/ertaga qaytishi kerak</p>
               </CardContent>
            </Card>

            <Card>
               <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium">Qaytarilmagan zaloglar</CardTitle>
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
               </CardHeader>
               <CardContent>
                  <div className="text-2xl font-bold text-emerald-600">
                     $
                     {depositList
                        .filter((r) => !r.isDepositRefunded)
                        .reduce((acc, curr) => acc + curr.deposit, 0)
                        .toFixed(0)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Kutilayotgan qaytarishlar</p>
               </CardContent>
            </Card>
         </div>

         <Separator />

         <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-3 max-w-xl">
               <TabsTrigger value="active">Hozir qo‘lda ({activeRentals.length})</TabsTrigger>
               <TabsTrigger value="returns">Qaytarish vaqti ({returnsDue.length})</TabsTrigger>
               <TabsTrigger value="deposits">Zalog nazorati</TabsTrigger>
            </TabsList>

            {/* TAB 1 */}
            <TabsContent value="active" className="space-y-4 pt-4">
               {activeRentals.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-8 text-center text-muted-foreground text-sm">
                     Aktiv arendalar yo‘q
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                     {activeRentals.map((r) => (
                        <Card key={r.id} className="border">
                           <CardHeader className="pb-2">
                              <div className="flex justify-between items-center">
                                 <Badge variant="outline">ID: {r.id}</Badge>
                                 <Badge className="bg-blue-600">Aktiv</Badge>
                              </div>
                              <CardTitle className="text-base font-bold mt-2">{r.productTitle}</CardTitle>
                              <CardDescription className="text-xs">
                                 Mijoz: {r.customerName} ({r.customerPhone})
                              </CardDescription>
                           </CardHeader>
                           <CardContent className="space-y-3 text-xs">
                              <div className="bg-muted p-2.5 rounded space-y-1">
                                 <div className="flex justify-between">
                                    <span className="text-muted-foreground">Olingan:</span>
                                    <span>{r.startDate}</span>
                                 </div>
                                 <div className="flex justify-between font-bold text-blue-600 dark:text-blue-400">
                                    <span>Qaytarish (Due):</span>
                                    <span>{r.endDate} ({r.days} kun)</span>
                                 </div>
                              </div>
                              <div className="flex justify-between font-medium">
                                 <span>Zalog: ${r.deposit}</span>
                                 <span>Jami: ${r.totalAmount}</span>
                              </div>
                              <div className="flex justify-between items-center text-[11px]">
                                 <span className="text-muted-foreground">To‘lov:</span>
                                 <Badge variant="outline" className="text-[10px]">
                                    {(r.paymentMethod || 'cash').toUpperCase()} • {r.paymentStatus || 'AWAITING_CASH_PAYMENT'}
                                 </Badge>
                              </div>
                              {r.paymentStatus === 'AWAITING_CASH_PAYMENT' && (
                                 <Button
                                    size="sm"
                                    variant="secondary"
                                    className="w-full text-xs"
                                    disabled={actionLoading === r.id}
                                    onClick={() => handleConfirmCashPayment(r.id)}
                                 >
                                    Naqd to‘lovni tasdiqlash
                                 </Button>
                              )}
                              <Button
                                 size="sm"
                                 variant="outline"
                                 className="w-full text-xs"
                                 disabled={actionLoading === r.id}
                                 onClick={() => handleUpdateStatus(r.id, 'RETURNED')}
                              >
                                 <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                 Qaytarildi deb belgilash
                              </Button>
                           </CardContent>
                        </Card>
                     ))}
                  </div>
               )}
            </TabsContent>

            {/* TAB 2 */}
            <TabsContent value="returns" className="space-y-4 pt-4">
               {returnsDue.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-8 text-center text-muted-foreground text-sm">
                     Bugun yoki ertaga qaytarilishi kerak bo‘lgan buyumlar yo‘q.
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                     {returnsDue.map((r) => {
                        const end = parseISO(r.endDate)
                        const returnToday = isToday(end)
                        return (
                           <Card key={r.id} className="border-2 border-amber-500/60">
                              <CardHeader className="pb-2">
                                 <div className="flex justify-between items-center">
                                    <Badge variant="destructive">
                                       {returnToday ? 'BUGUN QAYTISHI KERAK' : 'ERTAGA QAYTISHI KERAK'}
                                    </Badge>
                                    <Badge variant="outline">Zalog: ${r.deposit}</Badge>
                                 </div>
                                 <CardTitle className="text-base font-bold mt-2">{r.productTitle}</CardTitle>
                                 <CardDescription className="text-xs">
                                    Mijoz: {r.customerName}
                                 </CardDescription>
                              </CardHeader>
                              <CardContent className="space-y-3 text-xs">
                                 <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded border border-amber-200">
                                    <div className="font-semibold text-amber-800 dark:text-amber-300">
                                       Muddati: {r.endDate}
                                    </div>
                                    <div className="flex items-center gap-1 mt-1 font-bold">
                                       <Phone className="h-3 w-3" />
                                       <a href={`tel:${r.customerPhone}`} className="text-blue-600 underline">
                                          {r.customerPhone}
                                       </a>
                                    </div>
                                 </div>
                                 <Button
                                    size="sm"
                                    className="w-full text-xs"
                                    disabled={actionLoading === r.id}
                                    onClick={() => handleUpdateStatus(r.id, 'RETURNED')}
                                 >
                                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                    Qabul qilib olish (Qaytarildi)
                                 </Button>
                              </CardContent>
                           </Card>
                        )
                     })}
                  </div>
               )}
            </TabsContent>

            {/* TAB 3 */}
            <TabsContent value="deposits" className="space-y-4 pt-4">
               <div className="border rounded-lg p-4 bg-card divide-y text-xs">
                  {depositList.map((r) => (
                     <div key={r.id} className="py-3 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                        <div>
                           <div className="font-semibold text-sm">{r.productTitle}</div>
                           <div className="text-muted-foreground">
                              Mijoz: {r.customerName} ({r.customerPhone}) • Status: {r.status}
                           </div>
                        </div>
                        <div className="flex items-center gap-4">
                           <div className="text-right">
                              <div className="font-bold text-sm">${r.deposit}</div>
                              <div className="text-[11px] text-muted-foreground">
                                 {r.isDepositRefunded ? 'Zalog qaytarilgan' : 'Qaytarilmagan'}
                              </div>
                           </div>
                           {r.isDepositRefunded ? (
                              <Badge variant="outline" className="text-emerald-600 py-1 px-2.5">
                                 <Check className="h-3 w-3 mr-1" /> Qaytarildi
                              </Badge>
                           ) : (
                              <Button
                                 size="sm"
                                 variant="outline"
                                 className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 text-xs font-semibold"
                                 disabled={actionLoading === r.id}
                                 onClick={() => handleRefundDeposit(r.id)}
                              >
                                 <DollarSign className="h-3.5 w-3.5 mr-1" />
                                 Refund Deposit
                              </Button>
                           )}
                        </div>
                     </div>
                  ))}
               </div>
            </TabsContent>
         </Tabs>
      </div>
   )
}
