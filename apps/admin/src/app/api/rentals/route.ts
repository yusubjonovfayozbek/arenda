import { NextResponse } from 'next/server'
import { getAllRentals } from '@/lib/rentals-store'

export async function GET() {
   return NextResponse.json(getAllRentals())
}
