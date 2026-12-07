import prisma, { isDatabaseConfigured } from './prisma'
import { safeReadJson, safeWriteJson } from './data-dir'
import { defaultOwners } from './products-store'
import {
   findUserByEmail,
   findUserById,
   normalizeEmail,
   updateUser,
   type UserRecord,
} from './users-store'

export type SellerStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'

export interface SellerProfileRecord {
   id: string
   userId: string
   email: string
   phone: string
   fullName: string
   shopName: string
   region: string
   address: string
   bio: string
   categoryFocus: string
   documentId?: string
   avatar?: string | null
   status: SellerStatus
   rejectionReason?: string | null
   commissionRate: number
   reviewedBy?: string | null
   reviewedAt?: string | null
   createdAt: string
   updatedAt: string
}

export interface MarketplaceSettingsRecord {
   defaultCommissionRate: number
   autoApproveProducts: boolean
   updatedAt: string
}

export interface DisputeRecord {
   id: string
   rentalId: string
   userId: string
   ownerId?: string | null
   reason: string
   description: string
   status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED'
   resolution?: string | null
   createdAt: string
   updatedAt: string
}

declare global {
   // eslint-disable-next-line no-var
   var __storefrontSellers: SellerProfileRecord[] | undefined
   // eslint-disable-next-line no-var
   var __storefrontMarketplaceSettings: MarketplaceSettingsRecord | undefined
   // eslint-disable-next-line no-var
   var __storefrontDisputes: DisputeRecord[] | undefined
}

const seedSellers: SellerProfileRecord[] = defaultOwners.map((o) => ({
   id: o.id,
   userId: o.userId || o.id,
   email: o.email || `${o.id}@arenda.uz`,
   phone: o.phone || '+998 90 000 00 00',
   fullName: o.name,
   shopName: o.shopName || o.name,
   region: o.region || 'Toshkent, Chilonzor',
   address: o.region || 'Toshkent shahri',
   bio: o.bio || 'Tasdiqlangan arenda hamkori',
   categoryFocus: 'Elektronika va jihozlar',
   avatar: o.avatar || null,
   status: 'APPROVED',
   rejectionReason: null,
   commissionRate: 10,
   reviewedBy: 'admin@arenda.uz',
   reviewedAt: new Date('2024-01-01').toISOString(),
   createdAt: new Date('2024-01-01').toISOString(),
   updatedAt: new Date('2024-01-01').toISOString(),
}))

function loadSellers(): SellerProfileRecord[] {
   if (!global.__storefrontSellers) {
      const fromDisk = safeReadJson<SellerProfileRecord[]>('sellers.json', [])
      if (Array.isArray(fromDisk) && fromDisk.length > 0) {
         const map = new Map<string, SellerProfileRecord>()
         seedSellers.forEach((s) => map.set(s.id, s))
         fromDisk.forEach((s) => map.set(s.id, s))
         global.__storefrontSellers = Array.from(map.values())
      } else {
         global.__storefrontSellers = [...seedSellers]
      }
      safeWriteJson('sellers.json', global.__storefrontSellers)
   }
   return global.__storefrontSellers
}

function saveSellers(): void {
   safeWriteJson('sellers.json', loadSellers())
}

export function getMarketplaceSettings(): MarketplaceSettingsRecord {
   if (!global.__storefrontMarketplaceSettings) {
      const saved = safeReadJson<MarketplaceSettingsRecord | null>('marketplace-settings.json', null)
      global.__storefrontMarketplaceSettings = saved && typeof saved.defaultCommissionRate === 'number'
         ? saved
         : {
              defaultCommissionRate: 10,
              autoApproveProducts: true,
              updatedAt: new Date().toISOString(),
           }
      safeWriteJson('marketplace-settings.json', global.__storefrontMarketplaceSettings)
   }
   return global.__storefrontMarketplaceSettings
}

export async function updateMarketplaceSettings(input: {
   defaultCommissionRate?: number
   autoApproveProducts?: boolean
}): Promise<MarketplaceSettingsRecord> {
   const current = getMarketplaceSettings()
   const rate =
      typeof input.defaultCommissionRate === 'number' && Number.isFinite(input.defaultCommissionRate)
         ? Math.min(50, Math.max(0, Math.round(input.defaultCommissionRate * 10) / 10))
         : current.defaultCommissionRate

   const updated: MarketplaceSettingsRecord = {
      defaultCommissionRate: rate,
      autoApproveProducts:
         typeof input.autoApproveProducts === 'boolean'
            ? input.autoApproveProducts
            : current.autoApproveProducts,
      updatedAt: new Date().toISOString(),
   }

   global.__storefrontMarketplaceSettings = updated
   safeWriteJson('marketplace-settings.json', updated)

   if (isDatabaseConfigured()) {
      try {
         await prisma.platformSettings.upsert({
            where: { id: 'default' },
            update: {
               defaultCommissionRate: updated.defaultCommissionRate,
               autoApproveProducts: updated.autoApproveProducts,
            },
            create: {
               id: 'default',
               defaultCommissionRate: updated.defaultCommissionRate,
               autoApproveProducts: updated.autoApproveProducts,
            },
         })
      } catch {
         // Non-fatal if DB table isn't migrated yet
      }
   }

   return updated
}

export function getAllSellers(): SellerProfileRecord[] {
   return loadSellers()
}

export function getSellerById(id?: string | null): SellerProfileRecord | null {
   if (!id) return null
   return loadSellers().find((s) => s.id === id) || null
}

export function getSellerByUser(user?: Pick<UserRecord, 'id' | 'email'> | null): SellerProfileRecord | null {
   if (!user) return null
   const sellers = loadSellers()
   const byUserId = sellers.find((s) => s.userId === user.id)
   if (byUserId) return byUserId
   const normEmail = normalizeEmail(user.email)
   if (normEmail) {
      return sellers.find((s) => normalizeEmail(s.email) === normEmail) || null
   }
   return null
}

export function isApprovedSeller(user?: Pick<UserRecord, 'id' | 'email' | 'role'> | null): boolean {
   if (!user) return false
   const profile = getSellerByUser(user)
   return profile?.status === 'APPROVED'
}

export async function syncSellerToPostgres(seller: SellerProfileRecord): Promise<void> {
   if (!isDatabaseConfigured()) return
   try {
      await prisma.owner.upsert({
         where: { id: seller.id },
         update: {
            userId: seller.userId,
            email: seller.email,
            phone: seller.phone || null,
            name: seller.fullName,
            shopName: seller.shopName,
            avatar: seller.avatar || null,
            region: seller.region,
            address: seller.address,
            bio: seller.bio,
            categoryFocus: seller.categoryFocus,
            documentId: seller.documentId || null,
            status: seller.status,
            rejectionReason: seller.rejectionReason || null,
            commissionRate: seller.commissionRate,
            reviewedBy: seller.reviewedBy || null,
            reviewedAt: seller.reviewedAt ? new Date(seller.reviewedAt) : null,
         },
         create: {
            id: seller.id,
            userId: seller.userId,
            email: seller.email,
            phone: seller.phone || null,
            name: seller.fullName,
            shopName: seller.shopName,
            avatar: seller.avatar || null,
            region: seller.region,
            address: seller.address,
            bio: seller.bio,
            categoryFocus: seller.categoryFocus,
            documentId: seller.documentId || null,
            status: seller.status,
            rejectionReason: seller.rejectionReason || null,
            commissionRate: seller.commissionRate,
            reviewedBy: seller.reviewedBy || null,
            reviewedAt: seller.reviewedAt ? new Date(seller.reviewedAt) : null,
         },
      })
   } catch (err) {
      console.warn('[SellerStore] Prisma owner sync skipped:', err)
   }

   if (seller.userId) {
      try {
         const existingDbUser = await prisma.user.findUnique({
            where: { id: seller.userId },
            select: { id: true },
         })
         if (existingDbUser) {
            await prisma.sellerProfile.upsert({
               where: { userId: seller.userId },
               update: {
                  fullName: seller.fullName || null,
                  shopName: seller.shopName,
                  phone: seller.phone,
                  region: seller.region,
                  address: seller.address || null,
                  categoryFocus: seller.categoryFocus || null,
                  bio: seller.bio || null,
                  status: seller.status,
                  rejectionReason: seller.rejectionReason || null,
                  commissionRate: seller.commissionRate,
                  reviewedBy: seller.reviewedBy || null,
                  reviewedAt: seller.reviewedAt ? new Date(seller.reviewedAt) : null,
               },
               create: {
                  userId: seller.userId,
                  fullName: seller.fullName || null,
                  shopName: seller.shopName,
                  phone: seller.phone,
                  region: seller.region,
                  address: seller.address || null,
                  categoryFocus: seller.categoryFocus || null,
                  bio: seller.bio || null,
                  status: seller.status,
                  rejectionReason: seller.rejectionReason || null,
                  commissionRate: seller.commissionRate,
                  reviewedBy: seller.reviewedBy || null,
                  reviewedAt: seller.reviewedAt ? new Date(seller.reviewedAt) : null,
               },
            })
         }
      } catch (err) {
         console.warn('[SellerStore] Prisma sellerProfile sync skipped:', err)
      }
   }
}

export async function submitSellerApplication(
   user: UserRecord,
   input: {
      fullName?: string
      shopName: string
      phone: string
      region: string
      address?: string
      bio?: string
      categoryFocus?: string
      documentId?: string
   }
): Promise<SellerProfileRecord> {
   const sellers = loadSellers()
   const existing = getSellerByUser(user)
   const settings = getMarketplaceSettings()
   const now = new Date().toISOString()

   if (existing && existing.status === 'APPROVED') {
      return existing
   }

   const cleanEmail = normalizeEmail(user.email) || `${user.id}@arenda.uz`
   const resolvedFullName = (input.fullName || user.name || input.shopName).trim()
   const resolvedAddress = (input.address || input.region || '').trim()
   const resolvedBio = (input.bio || `${input.shopName.trim()} — ${input.region.trim()} hududida ijara xizmati`).trim()
   const resolvedCategory = (input.categoryFocus || 'Umumiy ijaralar').trim()

   if (existing) {
      const updated: SellerProfileRecord = {
         ...existing,
         userId: user.id,
         email: cleanEmail,
         fullName: resolvedFullName,
         shopName: input.shopName.trim(),
         phone: input.phone.trim(),
         region: input.region.trim(),
         address: resolvedAddress,
         bio: resolvedBio,
         categoryFocus: resolvedCategory,
         documentId: input.documentId?.trim() || existing.documentId,
         status: 'PENDING',
         rejectionReason: null,
         reviewedBy: null,
         reviewedAt: null,
         updatedAt: now,
      }
      const idx = sellers.findIndex((s) => s.id === existing.id)
      sellers[idx] = updated
      saveSellers()
      await syncSellerToPostgres(updated)
      return updated
   }

   const created: SellerProfileRecord = {
      id: `seller_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: user.id,
      email: cleanEmail,
      phone: input.phone.trim(),
      fullName: resolvedFullName,
      shopName: input.shopName.trim(),
      region: input.region.trim(),
      address: resolvedAddress,
      bio: resolvedBio,
      categoryFocus: resolvedCategory,
      documentId: input.documentId?.trim(),
      avatar: user.image || null,
      status: 'PENDING',
      rejectionReason: null,
      commissionRate: settings.defaultCommissionRate,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
   }

   sellers.unshift(created)
   saveSellers()
   await syncSellerToPostgres(created)
   return created
}

export async function reviewSellerApplication(params: {
   sellerId: string
   status: SellerStatus
   rejectionReason?: string | null
   commissionRate?: number
   adminIdentifier: string
}): Promise<SellerProfileRecord | null> {
   const sellers = loadSellers()
   const idx = sellers.findIndex((s) => s.id === params.sellerId)
   if (idx === -1) return null

   const current = sellers[idx]
   const now = new Date().toISOString()
   const nextRate =
      typeof params.commissionRate === 'number' && Number.isFinite(params.commissionRate)
         ? Math.min(50, Math.max(0, Math.round(params.commissionRate * 10) / 10))
         : current.commissionRate

   const updated: SellerProfileRecord = {
      ...current,
      status: params.status,
      rejectionReason:
         params.status === 'REJECTED' || params.status === 'SUSPENDED'
            ? (params.rejectionReason || '').trim() || null
            : null,
      commissionRate: nextRate,
      reviewedBy: params.adminIdentifier,
      reviewedAt: now,
      updatedAt: now,
   }

   sellers[idx] = updated
   saveSellers()

   // Update user role (only promote USER -> SELLER; keep ADMIN/SUPER_ADMIN intact)
   const targetUser = findUserById(updated.userId) || findUserByEmail(updated.email)
   if (targetUser) {
      if (params.status === 'APPROVED' && (!targetUser.role || targetUser.role === 'USER')) {
         updateUser(targetUser.id, { role: 'SELLER' })
      } else if (
         (params.status === 'REJECTED' || params.status === 'SUSPENDED') &&
         targetUser.role === 'SELLER'
      ) {
         updateUser(targetUser.id, { role: 'USER' })
      }

      if (isDatabaseConfigured()) {
         try {
            if (params.status === 'APPROVED' && targetUser.role === 'SELLER') {
               await prisma.user.updateMany({
                  where: { id: targetUser.id, role: 'USER' },
                  data: { role: 'SELLER' },
               })
            } else if (
               (params.status === 'REJECTED' || params.status === 'SUSPENDED') &&
               targetUser.role === 'USER'
            ) {
               await prisma.user.updateMany({
                  where: { id: targetUser.id, role: 'SELLER' },
                  data: { role: 'USER' },
               })
            }
         } catch {
            // ignore DB role sync errors
         }
      }
   }

   await syncSellerToPostgres(updated)
   return updated
}

export async function updateSellerShopProfile(
   sellerId: string,
   updates: {
      shopName?: string
      fullName?: string
      phone?: string
      region?: string
      address?: string
      bio?: string
      categoryFocus?: string
      avatar?: string
   }
): Promise<SellerProfileRecord | null> {
   const sellers = loadSellers()
   const idx = sellers.findIndex((s) => s.id === sellerId)
   if (idx === -1) return null

   const cur = sellers[idx]
   const updated: SellerProfileRecord = {
      ...cur,
      shopName: typeof updates.shopName === 'string' && updates.shopName.trim() ? updates.shopName.trim() : cur.shopName,
      fullName: typeof updates.fullName === 'string' && updates.fullName.trim() ? updates.fullName.trim() : cur.fullName,
      phone: typeof updates.phone === 'string' && updates.phone.trim() ? updates.phone.trim() : cur.phone,
      region: typeof updates.region === 'string' && updates.region.trim() ? updates.region.trim() : cur.region,
      address: typeof updates.address === 'string' ? updates.address.trim() : cur.address,
      bio: typeof updates.bio === 'string' ? updates.bio.trim() : cur.bio,
      categoryFocus:
         typeof updates.categoryFocus === 'string' && updates.categoryFocus.trim()
            ? updates.categoryFocus.trim()
            : cur.categoryFocus,
      avatar: typeof updates.avatar === 'string' ? updates.avatar.trim() || null : cur.avatar,
      updatedAt: new Date().toISOString(),
   }

   sellers[idx] = updated
   saveSellers()
   await syncSellerToPostgres(updated)
   return updated
}

export function getSellerCommissionRate(ownerId?: string | null): number {
   if (ownerId) {
      const seller = getSellerById(ownerId)
      if (seller && typeof seller.commissionRate === 'number') {
         return seller.commissionRate
      }
   }
   return getMarketplaceSettings().defaultCommissionRate
}

export function calculateCommissionAndPayout(
   totalAmount: number,
   deposit: number,
   commissionRate: number
): {
   commissionRate: number
   commissionAmount: number
   sellerPayout: number
} {
   const rate = Math.min(50, Math.max(0, Number(commissionRate) || 0))
   const rentalRevenue = Math.max(0, (Number(totalAmount) || 0) - (Number(deposit) || 0))
   const commissionAmount = Math.round((rentalRevenue * rate) / 100)
   const sellerPayout = Math.max(0, rentalRevenue - commissionAmount)
   return {
      commissionRate: rate,
      commissionAmount,
      sellerPayout,
   }
}

export function getAllDisputes(): DisputeRecord[] {
   if (!global.__storefrontDisputes) {
      const fromDisk = safeReadJson<DisputeRecord[]>('disputes.json', [])
      global.__storefrontDisputes = Array.isArray(fromDisk) ? fromDisk : []
   }
   return global.__storefrontDisputes
}

export function createDispute(input: {
   rentalId: string
   userId: string
   ownerId?: string | null
   reason: string
   description: string
}): DisputeRecord {
   const list = getAllDisputes()
   const now = new Date().toISOString()
   const rec: DisputeRecord = {
      id: `disp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      rentalId: input.rentalId,
      userId: input.userId,
      ownerId: input.ownerId || null,
      reason: input.reason.trim(),
      description: input.description.trim(),
      status: 'OPEN',
      resolution: null,
      createdAt: now,
      updatedAt: now,
   }
   list.unshift(rec)
   safeWriteJson('disputes.json', list)
   return rec
}

export function updateDisputeStatus(
   id: string,
   status: DisputeRecord['status'],
   resolution?: string
): DisputeRecord | null {
   const list = getAllDisputes()
   const idx = list.findIndex((d) => d.id === id)
   if (idx === -1) return null
   list[idx] = {
      ...list[idx],
      status,
      resolution: resolution !== undefined ? resolution.trim() || null : list[idx].resolution,
      updatedAt: new Date().toISOString(),
   }
   safeWriteJson('disputes.json', list)
   return list[idx]
}
