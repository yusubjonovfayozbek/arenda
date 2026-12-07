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
   ownerId: string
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
   ownerId: o.id,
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

function toIso(val: unknown): string {
   if (!val) return new Date().toISOString()
   if (val instanceof Date) return val.toISOString()
   return String(val)
}

function mapUnifiedDbSeller(owner: any, profile?: any): SellerProfileRecord {
   const sp = profile || owner?.sellerProfile || null
   const canonicalId = owner?.id || sp?.ownerId || sp?.id
   return {
      id: canonicalId,
      ownerId: canonicalId,
      userId: sp?.userId || owner?.userId || canonicalId,
      email: owner?.email || `${canonicalId}@arenda.uz`,
      phone: sp?.phone || owner?.phone || '',
      fullName: sp?.fullName || owner?.name || sp?.shopName || owner?.shopName || '',
      shopName: sp?.shopName || owner?.shopName || owner?.name || '',
      region: sp?.region || owner?.region || 'Toshkent, Chilonzor',
      address: sp?.address ?? owner?.address ?? '',
      bio: sp?.bio ?? owner?.bio ?? '',
      categoryFocus: sp?.categoryFocus ?? owner?.categoryFocus ?? 'Umumiy ijaralar',
      documentId: owner?.documentId || undefined,
      avatar: owner?.avatar ?? null,
      status: ((sp?.status || owner?.status || 'PENDING') as SellerStatus),
      rejectionReason: sp?.rejectionReason ?? owner?.rejectionReason ?? null,
      commissionRate:
         typeof sp?.commissionRate === 'number'
            ? sp.commissionRate
            : typeof owner?.commissionRate === 'number'
              ? owner.commissionRate
              : 10,
      reviewedBy: sp?.reviewedBy ?? owner?.reviewedBy ?? null,
      reviewedAt: sp?.reviewedAt ? toIso(sp.reviewedAt) : owner?.reviewedAt ? toIso(owner.reviewedAt) : null,
      createdAt: toIso(sp?.createdAt || owner?.createdAt),
      updatedAt: toIso(sp?.updatedAt || owner?.updatedAt),
   }
}

// Local disk fallback helpers — used ONLY when isDatabaseConfigured() === false
function loadFallbackSellers(): SellerProfileRecord[] {
   if (!global.__storefrontSellers) {
      const fromDisk = safeReadJson<SellerProfileRecord[]>('sellers.json', [])
      if (Array.isArray(fromDisk) && fromDisk.length > 0) {
         const map = new Map<string, SellerProfileRecord>()
         seedSellers.forEach((s) => map.set(s.id, s))
         fromDisk.forEach((s) => map.set(s.id, { ...s, ownerId: s.ownerId || s.id }))
         global.__storefrontSellers = Array.from(map.values())
      } else {
         global.__storefrontSellers = [...seedSellers]
      }
      safeWriteJson('sellers.json', global.__storefrontSellers)
   }
   return global.__storefrontSellers
}

function saveFallbackSellers(): void {
   safeWriteJson('sellers.json', loadFallbackSellers())
}

function loadFallbackMarketplaceSettings(): MarketplaceSettingsRecord {
   if (!global.__storefrontMarketplaceSettings) {
      const saved = safeReadJson<MarketplaceSettingsRecord | null>('marketplace-settings.json', null)
      global.__storefrontMarketplaceSettings =
         saved && typeof saved.defaultCommissionRate === 'number'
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

export function getMarketplaceSettings(): MarketplaceSettingsRecord {
   return loadFallbackMarketplaceSettings()
}

export async function getMarketplaceSettingsAsync(): Promise<MarketplaceSettingsRecord> {
   if (!isDatabaseConfigured()) {
      return loadFallbackMarketplaceSettings()
   }

   const row = await prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: {
         id: 'default',
         defaultCommissionRate: 10,
         autoApproveProducts: true,
      },
   })

   return {
      defaultCommissionRate: Number(row.defaultCommissionRate ?? 10),
      autoApproveProducts: Boolean(row.autoApproveProducts ?? true),
      updatedAt: toIso(row.updatedAt),
   }
}

export async function updateMarketplaceSettings(input: {
   defaultCommissionRate?: number
   autoApproveProducts?: boolean
}): Promise<MarketplaceSettingsRecord> {
   if (isDatabaseConfigured()) {
      const current = await getMarketplaceSettingsAsync()
      const rate =
         typeof input.defaultCommissionRate === 'number' && Number.isFinite(input.defaultCommissionRate)
            ? Math.min(50, Math.max(0, Math.round(input.defaultCommissionRate * 10) / 10))
            : current.defaultCommissionRate

      const autoApprove =
         typeof input.autoApproveProducts === 'boolean'
            ? input.autoApproveProducts
            : current.autoApproveProducts

      const row = await prisma.platformSettings.upsert({
         where: { id: 'default' },
         update: {
            defaultCommissionRate: rate,
            autoApproveProducts: autoApprove,
         },
         create: {
            id: 'default',
            defaultCommissionRate: rate,
            autoApproveProducts: autoApprove,
         },
      })

      return {
         defaultCommissionRate: Number(row.defaultCommissionRate),
         autoApproveProducts: Boolean(row.autoApproveProducts),
         updatedAt: toIso(row.updatedAt),
      }
   }

   const current = loadFallbackMarketplaceSettings()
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
   return updated
}

// Synchronous read helpers kept ONLY for mockProxy / non-DB local fallback
export function getAllSellers(): SellerProfileRecord[] {
   return loadFallbackSellers()
}

export function getSellerById(id?: string | null): SellerProfileRecord | null {
   if (!id) return null
   return loadFallbackSellers().find((s) => s.id === id || s.ownerId === id) || null
}

export function getSellerByUser(user?: Pick<UserRecord, 'id' | 'email'> | null): SellerProfileRecord | null {
   if (!user) return null
   const sellers = loadFallbackSellers()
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

// Authoritative PostgreSQL-first async readers
export async function getAllSellersAsync(): Promise<SellerProfileRecord[]> {
   if (!isDatabaseConfigured()) {
      return loadFallbackSellers()
   }

   const owners = await prisma.owner.findMany({
      include: { sellerProfile: true },
      orderBy: { createdAt: 'desc' },
   })

   const mapped = owners.map((o: any) => mapUnifiedDbSeller(o, o.sellerProfile))
   const knownIds = new Set(mapped.map((s: SellerProfileRecord) => s.id))

   const orphanProfiles = await prisma.sellerProfile.findMany({
      where: knownIds.size > 0 ? { ownerId: { notIn: Array.from(knownIds) } } : undefined,
      include: { owner: true },
   })

   for (const sp of orphanProfiles) {
      mapped.push(mapUnifiedDbSeller(sp.owner, sp))
   }

   return mapped
}

export async function getSellerByIdAsync(id?: string | null): Promise<SellerProfileRecord | null> {
   if (!id) return null
   if (!isDatabaseConfigured()) {
      return getSellerById(id)
   }

   const owner = await prisma.owner.findUnique({
      where: { id },
      include: { sellerProfile: true },
   })
   if (owner) {
      return mapUnifiedDbSeller(owner, owner.sellerProfile)
   }

   const sp = await prisma.sellerProfile.findFirst({
      where: { OR: [{ id }, { ownerId: id }] },
      include: { owner: true },
   })
   return sp ? mapUnifiedDbSeller(sp.owner, sp) : null
}

export async function getSellerByUserAsync(
   user?: Pick<UserRecord, 'id' | 'email'> | null
): Promise<SellerProfileRecord | null> {
   if (!user) return null
   if (!isDatabaseConfigured()) {
      return getSellerByUser(user)
   }

   const byProfile = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
      include: { owner: true },
   })
   if (byProfile) {
      return mapUnifiedDbSeller(byProfile.owner, byProfile)
   }

   const normEmail = normalizeEmail(user.email)
   const owner = await prisma.owner.findFirst({
      where: {
         OR: [{ userId: user.id }, ...(normEmail ? [{ email: normEmail }] : [])],
      },
      include: { sellerProfile: true },
   })

   return owner ? mapUnifiedDbSeller(owner, owner.sellerProfile) : null
}

export async function isApprovedSellerAsync(
   user?: Pick<UserRecord, 'id' | 'email' | 'role'> | null
): Promise<boolean> {
   if (!user) return false
   const profile = await getSellerByUserAsync(user)
   return profile?.status === 'APPROVED'
}

async function ensureDbUserTx(tx: any, user: Pick<UserRecord, 'id' | 'name' | 'email' | 'phone' | 'image' | 'role'>) {
   const cleanEmail = normalizeEmail(user.email) || `${user.id}@arenda.uz`
   const existingById = await tx.user.findUnique({ where: { id: user.id } })
   if (existingById) return existingById

   const existingByEmail = await tx.user.findUnique({ where: { email: cleanEmail } })
   if (existingByEmail) return existingByEmail

   return await tx.user.create({
      data: {
         id: user.id,
         name: user.name || cleanEmail.split('@')[0],
         email: cleanEmail,
         phone: user.phone || null,
         image: user.image || null,
         role: user.role || 'USER',
         isEmailVerified: true,
      },
   })
}

export async function syncSellerToPostgres(seller: SellerProfileRecord): Promise<void> {
   if (!isDatabaseConfigured()) return

   await prisma.$transaction(async (tx: any) => {
      const canonicalId = seller.ownerId || seller.id
      const cleanEmail = normalizeEmail(seller.email) || `${canonicalId}@arenda.uz`
      const dbUser = await ensureDbUserTx(tx, {
         id: seller.userId || canonicalId,
         name: seller.fullName,
         email: cleanEmail,
         phone: seller.phone,
         image: seller.avatar || undefined,
         role: seller.status === 'APPROVED' ? 'SELLER' : 'USER',
      })

      const ownerData = {
         userId: dbUser.id,
         email: cleanEmail,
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
      }

      await tx.owner.upsert({
         where: { id: canonicalId },
         update: ownerData,
         create: {
            id: canonicalId,
            ...ownerData,
         },
      })

      const profileData = {
         ownerId: canonicalId,
         userId: dbUser.id,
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
      }

      await tx.sellerProfile.upsert({
         where: { ownerId: canonicalId },
         update: profileData,
         create: {
            id: canonicalId,
            ...profileData,
         },
      })
   })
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
   const cleanEmail = normalizeEmail(user.email) || `${user.id}@arenda.uz`
   const resolvedFullName = (input.fullName || user.name || input.shopName).trim()
   const resolvedAddress = (input.address || input.region || '').trim()
   const resolvedBio = (
      input.bio || `${input.shopName.trim()} — ${input.region.trim()} hududida ijara xizmati`
   ).trim()
   const resolvedCategory = (input.categoryFocus || 'Umumiy ijaralar').trim()

   if (isDatabaseConfigured()) {
      return await prisma.$transaction(async (tx: any) => {
         const dbUser = await ensureDbUserTx(tx, user)

         const existingProfile = await tx.sellerProfile.findUnique({
            where: { userId: dbUser.id },
            include: { owner: true },
         })
         const existingOwner =
            existingProfile?.owner ||
            (await tx.owner.findFirst({
               where: { OR: [{ userId: dbUser.id }, { email: cleanEmail }] },
               include: { sellerProfile: true },
            }))

         if (existingProfile?.status === 'APPROVED' || existingOwner?.status === 'APPROVED') {
            return mapUnifiedDbSeller(existingOwner, existingProfile)
         }

         const settingsRow = await tx.platformSettings.findUnique({ where: { id: 'default' } })
         const defaultRate = Number(settingsRow?.defaultCommissionRate ?? 10)

         const canonicalId =
            existingOwner?.id ||
            existingProfile?.ownerId ||
            existingProfile?.id ||
            `seller_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`

         const owner = await tx.owner.upsert({
            where: { id: canonicalId },
            update: {
               userId: dbUser.id,
               email: cleanEmail,
               phone: input.phone.trim(),
               name: resolvedFullName,
               shopName: input.shopName.trim(),
               avatar: user.image || existingOwner?.avatar || null,
               region: input.region.trim(),
               address: resolvedAddress,
               bio: resolvedBio,
               categoryFocus: resolvedCategory,
               documentId: input.documentId?.trim() || existingOwner?.documentId || null,
               status: 'PENDING',
               rejectionReason: null,
               reviewedBy: null,
               reviewedAt: null,
            },
            create: {
               id: canonicalId,
               userId: dbUser.id,
               email: cleanEmail,
               phone: input.phone.trim(),
               name: resolvedFullName,
               shopName: input.shopName.trim(),
               avatar: user.image || null,
               region: input.region.trim(),
               address: resolvedAddress,
               bio: resolvedBio,
               categoryFocus: resolvedCategory,
               documentId: input.documentId?.trim() || null,
               status: 'PENDING',
               rejectionReason: null,
               commissionRate: defaultRate,
               reviewedBy: null,
               reviewedAt: null,
            },
         })

         const profile = await tx.sellerProfile.upsert({
            where: { userId: dbUser.id },
            update: {
               ownerId: canonicalId,
               fullName: resolvedFullName,
               shopName: input.shopName.trim(),
               phone: input.phone.trim(),
               region: input.region.trim(),
               address: resolvedAddress,
               categoryFocus: resolvedCategory,
               bio: resolvedBio,
               status: 'PENDING',
               rejectionReason: null,
               reviewedBy: null,
               reviewedAt: null,
            },
            create: {
               id: canonicalId,
               ownerId: canonicalId,
               userId: dbUser.id,
               fullName: resolvedFullName,
               shopName: input.shopName.trim(),
               phone: input.phone.trim(),
               region: input.region.trim(),
               address: resolvedAddress,
               categoryFocus: resolvedCategory,
               bio: resolvedBio,
               status: 'PENDING',
               rejectionReason: null,
               commissionRate: owner.commissionRate ?? defaultRate,
               reviewedBy: null,
               reviewedAt: null,
            },
         })

         return mapUnifiedDbSeller(owner, profile)
      })
   }

   // Local preview fallback ONLY when DATABASE_URL is not configured
   const sellers = loadFallbackSellers()
   const existing = getSellerByUser(user)
   const settings = loadFallbackMarketplaceSettings()
   const now = new Date().toISOString()

   if (existing && existing.status === 'APPROVED') {
      return existing
   }

   if (existing) {
      const updated: SellerProfileRecord = {
         ...existing,
         ownerId: existing.ownerId || existing.id,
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
      saveFallbackSellers()
      return updated
   }

   const canonicalId = `seller_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
   const created: SellerProfileRecord = {
      id: canonicalId,
      ownerId: canonicalId,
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
   saveFallbackSellers()
   return created
}

export async function reviewSellerApplication(params: {
   sellerId: string
   status: SellerStatus
   rejectionReason?: string | null
   commissionRate?: number
   adminIdentifier: string
}): Promise<SellerProfileRecord | null> {
   const cleanReason =
      params.status === 'REJECTED' || params.status === 'SUSPENDED'
         ? (params.rejectionReason || '').trim() || null
         : null

   if (isDatabaseConfigured()) {
      return await prisma.$transaction(async (tx: any) => {
         let owner = await tx.owner.findUnique({
            where: { id: params.sellerId },
            include: { sellerProfile: true },
         })
         let profile = owner?.sellerProfile || null

         if (!owner) {
            profile = await tx.sellerProfile.findFirst({
               where: { OR: [{ id: params.sellerId }, { ownerId: params.sellerId }] },
               include: { owner: true },
            })
            owner = profile?.owner || null
         }

         if (!owner && !profile) return null

         const canonicalId = owner?.id || profile.ownerId || profile.id
         const currentRate = Number(profile?.commissionRate ?? owner?.commissionRate ?? 10)
         const nextRate =
            typeof params.commissionRate === 'number' && Number.isFinite(params.commissionRate)
               ? Math.min(50, Math.max(0, Math.round(params.commissionRate * 10) / 10))
               : currentRate
         const nowDate = new Date()

         const targetUserId = profile?.userId || owner?.userId
         const dbUser = targetUserId
            ? await tx.user.findUnique({ where: { id: targetUserId } })
            : await tx.user.findUnique({ where: { email: owner?.email } })

         const updatedOwner = await tx.owner.upsert({
            where: { id: canonicalId },
            update: {
               status: params.status,
               rejectionReason: cleanReason,
               commissionRate: nextRate,
               reviewedBy: params.adminIdentifier,
               reviewedAt: nowDate,
            },
            create: {
               id: canonicalId,
               userId: dbUser?.id || canonicalId,
               email: owner?.email || dbUser?.email || `${canonicalId}@arenda.uz`,
               phone: profile?.phone || owner?.phone || null,
               name: profile?.fullName || owner?.name || profile?.shopName || 'Ijarachi',
               shopName: profile?.shopName || owner?.shopName || 'Do‘kon',
               region: profile?.region || owner?.region || 'Toshkent',
               status: params.status,
               rejectionReason: cleanReason,
               commissionRate: nextRate,
               reviewedBy: params.adminIdentifier,
               reviewedAt: nowDate,
            },
         })

         let updatedProfile = profile
         if (dbUser) {
            updatedProfile = await tx.sellerProfile.upsert({
               where: { ownerId: canonicalId },
               update: {
                  status: params.status,
                  rejectionReason: cleanReason,
                  commissionRate: nextRate,
                  reviewedBy: params.adminIdentifier,
                  reviewedAt: nowDate,
               },
               create: {
                  id: canonicalId,
                  ownerId: canonicalId,
                  userId: dbUser.id,
                  fullName: updatedOwner.name || null,
                  shopName: updatedOwner.shopName || updatedOwner.name || 'Do‘kon',
                  phone: updatedOwner.phone || '',
                  region: updatedOwner.region || 'Toshkent',
                  address: updatedOwner.address || null,
                  categoryFocus: updatedOwner.categoryFocus || null,
                  bio: updatedOwner.bio || null,
                  status: params.status,
                  rejectionReason: cleanReason,
                  commissionRate: nextRate,
                  reviewedBy: params.adminIdentifier,
                  reviewedAt: nowDate,
               },
            })

            if (params.status === 'APPROVED' && (!dbUser.role || dbUser.role === 'USER')) {
               await tx.user.update({
                  where: { id: dbUser.id },
                  data: { role: 'SELLER' },
               })
               updateUser(dbUser.id, { role: 'SELLER' })
            } else if (
               (params.status === 'REJECTED' || params.status === 'SUSPENDED') &&
               dbUser.role === 'SELLER'
            ) {
               await tx.user.update({
                  where: { id: dbUser.id },
                  data: { role: 'USER' },
               })
               updateUser(dbUser.id, { role: 'USER' })
            }
         }

         return mapUnifiedDbSeller(updatedOwner, updatedProfile)
      })
   }

   const sellers = loadFallbackSellers()
   const idx = sellers.findIndex((s) => s.id === params.sellerId || s.ownerId === params.sellerId)
   if (idx === -1) return null

   const current = sellers[idx]
   const now = new Date().toISOString()
   const nextRate =
      typeof params.commissionRate === 'number' && Number.isFinite(params.commissionRate)
         ? Math.min(50, Math.max(0, Math.round(params.commissionRate * 10) / 10))
         : current.commissionRate

   const updated: SellerProfileRecord = {
      ...current,
      ownerId: current.ownerId || current.id,
      status: params.status,
      rejectionReason: cleanReason,
      commissionRate: nextRate,
      reviewedBy: params.adminIdentifier,
      reviewedAt: now,
      updatedAt: now,
   }

   sellers[idx] = updated
   saveFallbackSellers()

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
   }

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
   if (isDatabaseConfigured()) {
      return await prisma.$transaction(async (tx: any) => {
         const existingOwner = await tx.owner.findUnique({
            where: { id: sellerId },
            include: { sellerProfile: true },
         })
         const existingProfile =
            existingOwner?.sellerProfile ||
            (await tx.sellerProfile.findFirst({
               where: { OR: [{ id: sellerId }, { ownerId: sellerId }] },
               include: { owner: true },
            }))

         const baseOwner = existingOwner || existingProfile?.owner
         if (!baseOwner && !existingProfile) return null

         const canonicalId = baseOwner?.id || existingProfile.ownerId || existingProfile.id
         const nextShopName =
            typeof updates.shopName === 'string' && updates.shopName.trim()
               ? updates.shopName.trim()
               : existingProfile?.shopName || baseOwner?.shopName || ''
         const nextFullName =
            typeof updates.fullName === 'string' && updates.fullName.trim()
               ? updates.fullName.trim()
               : existingProfile?.fullName || baseOwner?.name || ''
         const nextPhone =
            typeof updates.phone === 'string' && updates.phone.trim()
               ? updates.phone.trim()
               : existingProfile?.phone || baseOwner?.phone || ''
         const nextRegion =
            typeof updates.region === 'string' && updates.region.trim()
               ? updates.region.trim()
               : existingProfile?.region || baseOwner?.region || ''
         const nextAddress =
            typeof updates.address === 'string'
               ? updates.address.trim()
               : existingProfile?.address ?? baseOwner?.address ?? ''
         const nextBio =
            typeof updates.bio === 'string'
               ? updates.bio.trim()
               : existingProfile?.bio ?? baseOwner?.bio ?? ''
         const nextCategory =
            typeof updates.categoryFocus === 'string' && updates.categoryFocus.trim()
               ? updates.categoryFocus.trim()
               : existingProfile?.categoryFocus || baseOwner?.categoryFocus || 'Umumiy ijaralar'
         const nextAvatar =
            typeof updates.avatar === 'string' ? updates.avatar.trim() || null : baseOwner?.avatar ?? null

         const updatedOwner = await tx.owner.update({
            where: { id: canonicalId },
            data: {
               shopName: nextShopName,
               name: nextFullName,
               phone: nextPhone || null,
               region: nextRegion,
               address: nextAddress,
               bio: nextBio,
               categoryFocus: nextCategory,
               avatar: nextAvatar,
            },
         })

         const updatedProfile = existingProfile
            ? await tx.sellerProfile.update({
                 where: { ownerId: canonicalId },
                 data: {
                    shopName: nextShopName,
                    fullName: nextFullName,
                    phone: nextPhone,
                    region: nextRegion,
                    address: nextAddress,
                    bio: nextBio,
                    categoryFocus: nextCategory,
                 },
              })
            : null

         return mapUnifiedDbSeller(updatedOwner, updatedProfile)
      })
   }

   const sellers = loadFallbackSellers()
   const idx = sellers.findIndex((s) => s.id === sellerId || s.ownerId === sellerId)
   if (idx === -1) return null

   const cur = sellers[idx]
   const updated: SellerProfileRecord = {
      ...cur,
      ownerId: cur.ownerId || cur.id,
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
   saveFallbackSellers()
   return updated
}

export function getSellerCommissionRate(ownerId?: string | null): number {
   if (ownerId) {
      const seller = getSellerById(ownerId)
      if (seller && typeof seller.commissionRate === 'number') {
         return seller.commissionRate
      }
   }
   return loadFallbackMarketplaceSettings().defaultCommissionRate
}

export async function getSellerCommissionRateAsync(ownerId?: string | null): Promise<number> {
   if (!isDatabaseConfigured()) {
      return getSellerCommissionRate(ownerId)
   }

   if (ownerId) {
      const seller = await getSellerByIdAsync(ownerId)
      if (seller && typeof seller.commissionRate === 'number') {
         return seller.commissionRate
      }
   }

   const settings = await getMarketplaceSettingsAsync()
   return settings.defaultCommissionRate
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
