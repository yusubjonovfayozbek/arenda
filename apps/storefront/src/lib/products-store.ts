import fs from 'fs'
import path from 'path'

export interface ProductCategory {
   id: string
   title: string
   description?: string
   createdAt?: Date | string
   updatedAt?: Date | string
}

export interface ProductBrand {
   id: string
   title: string
   description?: string
   logo?: string
   products?: any[]
}

export interface ProductOwner {
   id: string
   userId?: string
   name: string
   shopName?: string
   email?: string
   phone?: string
   region?: string
   bio?: string
   avatar?: string | null
}

export interface ProductItem {
   id: string
   title: string
   brandId?: string
   brand?: ProductBrand
   ownerId?: string
   owner?: ProductOwner
   categories?: ProductCategory[]
   keywords?: string[]
   price: number
   weeklyPrice?: number
   monthlyPrice?: number
   discount: number
   deposit?: number
   region?: string
   rentalMode?: 'daily' | 'monthly' | 'both'
   moderationStatus?: 'APPROVED' | 'PENDING_REVIEW' | 'REJECTED'
   metadata?: {
      deposit?: number
      [key: string]: any
   }
   stock: number
   isPhysical: boolean
   isAvailable: boolean
   isFeatured: boolean
   description: string
   images: string[]
   orders?: any[]
   createdAt: Date | string
   updatedAt: Date | string
}

export const defaultCategories: ProductCategory[] = [
   { id: 'cat_electronics', title: 'Electronics', description: 'Gadgets and electronic devices' },
   { id: 'cat_clothing', title: 'Clothing', description: 'Apparel and fashion wear' },
   { id: 'cat_books', title: 'Books', description: 'Books and literature' },
   { id: 'cat_home', title: 'Home & Kitchen', description: 'Home appliances and decor' },
   { id: 'cat_toys', title: 'Toys', description: 'Toys and games' },
   { id: 'cat_jewelery', title: 'Jewelery', description: 'Precious items and jewelry' },
   { id: 'cat_accessories', title: 'Accessories', description: 'Everyday accessories' },
]

export const defaultBrands: ProductBrand[] = [
   { id: 'brand_bkid', title: 'BKID', description: 'Design studio accessories', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_bo', title: 'Bang and Olufsen', description: 'High-end audio products', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_at', title: 'Audio Technica', description: 'Audio equipment specialist', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_monocle', title: 'Monocle', description: 'Lifestyle footwear and apparel', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_zone2', title: 'Zone2', description: 'Watches and timepieces', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_ch', title: 'Carl Hauser', description: 'Minimalist industrial technology', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
   { id: 'brand_bright', title: 'Bright', description: 'Vibrant protective gear', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png' },
]

export const defaultOwners: ProductOwner[] = [
   {
      id: 'owner_tashkent_1',
      name: 'Sardor Tech Rental',
      email: 'sardor.owner@arenda.uz',
      region: 'Toshkent, Chilonzor',
      avatar: null,
   },
   {
      id: 'owner_tashkent_2',
      name: 'Yunusobod Studio Pro',
      email: 'studio.owner@arenda.uz',
      region: 'Toshkent, Yunusobod',
      avatar: null,
   },
   {
      id: 'owner_samarkand_1',
      name: 'Samarqand Jihozlar Markazi',
      email: 'samarkand.owner@arenda.uz',
      region: 'Samarqand',
      avatar: null,
   },
]

export const initialProducts: ProductItem[] = [
   {
      id: 'prod_1',
      title: 'BKID Pipe',
      brandId: 'brand_bkid',
      brand: defaultBrands[0],
      ownerId: defaultOwners[0].id,
      owner: defaultOwners[0],
      categories: [defaultCategories[6]],
      keywords: ['pipe', 'brushed', 'wood'],
      price: 85000,
      monthlyPrice: 1650000,
      discount: 5000,
      deposit: 45000,
      region: 'Toshkent, Chilonzor',
      rentalMode: 'both',
      metadata: { deposit: 45000 },
      stock: 12,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Brushed wood ergonomic design pipe with smooth matte finish.',
      images: ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
   },
   {
      id: 'prod_2',
      title: 'Bang and Olufsen Speaker',
      brandId: 'brand_bo',
      brand: defaultBrands[1],
      ownerId: defaultOwners[1].id,
      owner: defaultOwners[1],
      categories: [defaultCategories[0]],
      keywords: ['speaker', 'audio', 'bluetooth'],
      price: 250000,
      monthlyPrice: 4400000,
      discount: 30000,
      deposit: 120000,
      region: 'Toshkent, Yunusobod',
      rentalMode: 'both',
      metadata: { deposit: 120000 },
      stock: 8,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Portable Bluetooth speaker with acoustic precision and brushed aluminum grille.',
      images: ['https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-02T00:00:00.000Z',
      updatedAt: '2024-01-02T00:00:00.000Z',
   },
   {
      id: 'prod_3',
      title: 'Audio Technica Turn-table',
      brandId: 'brand_at',
      brand: defaultBrands[2],
      ownerId: defaultOwners[1].id,
      owner: defaultOwners[1],
      categories: [defaultCategories[0]],
      keywords: ['turntable', 'vinyl', 'analog'],
      price: 200000,
      monthlyPrice: 3600000,
      discount: 20000,
      deposit: 100000,
      region: 'Toshkent, Mirzo Ulug‘bek',
      rentalMode: 'both',
      metadata: { deposit: 100000 },
      stock: 5,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Direct-drive analog turntable delivering high-fidelity vinyl playback.',
      images: ['https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-03T00:00:00.000Z',
      updatedAt: '2024-01-03T00:00:00.000Z',
   },
   {
      id: 'prod_4',
      title: 'Monocle Sneakers',
      brandId: 'brand_monocle',
      brand: defaultBrands[3],
      ownerId: defaultOwners[2].id,
      owner: defaultOwners[2],
      categories: [defaultCategories[1]],
      keywords: ['sneakers', 'shoes', 'footwear'],
      price: 120000,
      monthlyPrice: 2100000,
      discount: 15000,
      deposit: 60000,
      region: 'Samarqand',
      rentalMode: 'daily',
      metadata: { deposit: 60000 },
      stock: 15,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Minimalist leather lace-up sneakers designed for all-day comfort.',
      images: ['https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-04T00:00:00.000Z',
      updatedAt: '2024-01-04T00:00:00.000Z',
   },
   {
      id: 'prod_5',
      title: 'Zone2 Mens Watch',
      brandId: 'brand_zone2',
      brand: defaultBrands[4],
      ownerId: defaultOwners[0].id,
      owner: defaultOwners[0],
      categories: [defaultCategories[6]],
      keywords: ['watch', 'horology', 'minimal'],
      price: 180000,
      monthlyPrice: 3200000,
      discount: 0,
      deposit: 90000,
      region: 'Toshkent, Chilonzor',
      rentalMode: 'both',
      metadata: { deposit: 90000 },
      stock: 10,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Swiss movement stainless steel analog watch with genuine leather strap.',
      images: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-05T00:00:00.000Z',
      updatedAt: '2024-01-05T00:00:00.000Z',
   },
   {
      id: 'prod_6',
      title: 'Carl Hauser Scanner',
      brandId: 'brand_ch',
      brand: defaultBrands[5],
      ownerId: defaultOwners[2].id,
      owner: defaultOwners[2],
      categories: [defaultCategories[0]],
      keywords: ['scanner', 'desktop', 'minimal'],
      price: 90000,
      monthlyPrice: 1700000,
      discount: 0,
      deposit: 45000,
      region: 'Buxoro',
      rentalMode: 'monthly',
      metadata: { deposit: 45000 },
      stock: 7,
      isPhysical: true,
      isAvailable: true,
      isFeatured: false,
      description: 'Ultra-slim high-resolution portable document scanner.',
      images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: '2024-01-06T00:00:00.000Z',
      updatedAt: '2024-01-06T00:00:00.000Z',
   },
]

import { getDataFilePath, safeReadJson, safeWriteJson } from './data-dir'

function loadProductsFromDisk(): ProductItem[] | null {
   try {
      const parsed = safeReadJson<ProductItem[]>('products.json', [])
      if (Array.isArray(parsed) && parsed.length > 0) {
         const regionDefaults = [
            'Toshkent, Chilonzor',
            'Toshkent, Yunusobod',
            'Toshkent, Mirzo Ulug‘bek',
            'Samarqand',
            'Buxoro',
            'Farg‘ona',
         ]
         return parsed.map((item: any, idx: number) => {
            const price = Number(item.price) || 150000
            const normPrice = price > 0 && price < 1000 ? Math.round(price * 1000) : Math.round(price)
            const dep = Number(item.deposit) || Math.round(normPrice * 0.5)
            const normDeposit = dep > 0 && dep < 1000 ? Math.round(dep * 1000) : Math.round(dep)
            const disc = Number(item.discount) || 0
            const normDiscount = disc > 0 && disc < 1000 ? Math.round(disc * 1000) : Math.round(disc)
            const effDaily = Math.max(1000, normPrice - (normDiscount < normPrice ? normDiscount : 0))
            const rawMonthly = Number(item.monthlyPrice) || 0
            const normMonthly = rawMonthly > 0
               ? rawMonthly < 1000 ? Math.round(rawMonthly * 1000) : Math.round(rawMonthly)
               : Math.round(effDaily * 20)

            let cats = item.categories
            if (!Array.isArray(cats)) {
               if (cats?.set && Array.isArray(cats.set)) {
                  cats = cats.set.map((c: any) => defaultCategories.find((dc) => dc.id === c.id) || defaultCategories[0])
               } else {
                  cats = [defaultCategories[0]]
               }
            }

            const owner =
               item.owner ||
               defaultOwners.find((o) => o.id === item.ownerId) ||
               defaultOwners[idx % defaultOwners.length]

            return {
               ...item,
               price: normPrice,
               monthlyPrice: normMonthly,
               deposit: normDeposit,
               discount: normDiscount,
               region: item.region || owner.region || regionDefaults[idx % regionDefaults.length],
               rentalMode: item.rentalMode || 'both',
               ownerId: item.ownerId || owner.id,
               owner,
               categories: cats,
               metadata: {
                  ...item.metadata,
                  deposit: normDeposit,
               },
            }
         })
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load from disk:', err)
   }
   return null
}

function loadCategoriesFromDisk(): ProductCategory[] | null {
   try {
      const parsed = safeReadJson<ProductCategory[]>('categories.json', [])
      if (Array.isArray(parsed) && parsed.length > 0) {
         return parsed
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load categories from disk:', err)
   }
   return null
}

function loadBrandsFromDisk(): ProductBrand[] | null {
   try {
      const parsed = safeReadJson<ProductBrand[]>('brands.json', [])
      if (Array.isArray(parsed) && parsed.length > 0) {
         return parsed
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load brands from disk:', err)
   }
   return null
}

export function saveProductsToDisk(): void {
   try {
      safeWriteJson('products.json', getStorefrontProducts())
   } catch (err) {
      console.warn('[ProductsStore] Failed to write products to disk:', err)
   }
}

export function saveCategoriesToDisk(): void {
   try {
      safeWriteJson('categories.json', getAllCategories())
   } catch (err) {
      console.warn('[ProductsStore] Failed to write categories to disk:', err)
   }
}

export function saveBrandsToDisk(): void {
   try {
      safeWriteJson('brands.json', getAllBrands())
   } catch (err) {
      console.warn('[ProductsStore] Failed to write brands to disk:', err)
   }
}

declare global {
   // eslint-disable-next-line no-var
   var __storefrontProductsList: ProductItem[] | undefined
   // eslint-disable-next-line no-var
   var __storefrontCategoriesList: ProductCategory[] | undefined
   // eslint-disable-next-line no-var
   var __storefrontBrandsList: ProductBrand[] | undefined
}

export function getAllCategories(): ProductCategory[] {
   if (!global.__storefrontCategoriesList) {
      const fromDisk = loadCategoriesFromDisk()
      if (fromDisk && fromDisk.length > 0) {
         const catMap = new Map<string, ProductCategory>()
         defaultCategories.forEach((c) => catMap.set(c.id, c))
         fromDisk.forEach((c) => catMap.set(c.id, c))
         global.__storefrontCategoriesList = Array.from(catMap.values())
      } else {
         global.__storefrontCategoriesList = [...defaultCategories]
      }
      saveCategoriesToDisk()
   }
   return global.__storefrontCategoriesList
}

export function getAllBrands(): ProductBrand[] {
   if (!global.__storefrontBrandsList) {
      const fromDisk = loadBrandsFromDisk()
      if (fromDisk && fromDisk.length > 0) {
         const brandMap = new Map<string, ProductBrand>()
         defaultBrands.forEach((b) => brandMap.set(b.id, b))
         fromDisk.forEach((b) => brandMap.set(b.id, b))
         global.__storefrontBrandsList = Array.from(brandMap.values())
      } else {
         global.__storefrontBrandsList = [...defaultBrands]
      }
      saveBrandsToDisk()
   }
   return global.__storefrontBrandsList
}

export function createCategory(data: {
   title: string
   description?: string
}): ProductCategory {
   const categories = getAllCategories()
   const cleanTitle = String(data.title || '').trim() || 'Yangi kategoriya'
   const cleanDesc = String(data.description || '').trim()

   // Generate ID
   const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'cat'
   const id = `cat_${slug}_${Math.random().toString(36).substring(2, 6)}`

   const newCat: ProductCategory = {
      id,
      title: cleanTitle,
      description: cleanDesc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
   }

   categories.push(newCat)
   saveCategoriesToDisk()
   return newCat
}

export function updateCategory(id: string, updates: Partial<ProductCategory>): ProductCategory | null {
   const categories = getAllCategories()
   const idx = categories.findIndex((c) => String(c.id).toLowerCase() === String(id).toLowerCase())
   if (idx === -1) return null

   const updated: ProductCategory = {
      ...categories[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
   }
   categories[idx] = updated
   saveCategoriesToDisk()
   return updated
}

export function deleteCategory(id: string): boolean {
   const categories = getAllCategories()
   const idx = categories.findIndex((c) => String(c.id).toLowerCase() === String(id).toLowerCase())
   if (idx !== -1) {
      categories.splice(idx, 1)
      saveCategoriesToDisk()
      return true
   }
   return false
}

export function createBrand(data: {
   title: string
   description?: string
   logo?: string
}): ProductBrand {
   const brands = getAllBrands()
   const cleanTitle = String(data.title || '').trim() || 'Yangi brend'
   const cleanDesc = String(data.description || '').trim()
   const cleanLogo = String(data.logo || '').trim() || 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png'

   const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'brand'
   const id = `brand_${slug}_${Math.random().toString(36).substring(2, 6)}`

   const newBrand: ProductBrand = {
      id,
      title: cleanTitle,
      description: cleanDesc,
      logo: cleanLogo,
      products: [],
   }

   brands.push(newBrand)
   saveBrandsToDisk()
   return newBrand
}

export function updateBrand(id: string, updates: Partial<ProductBrand>): ProductBrand | null {
   const brands = getAllBrands()
   const idx = brands.findIndex((b) => String(b.id).toLowerCase() === String(id).toLowerCase())
   if (idx === -1) return null

   const updated: ProductBrand = {
      ...brands[idx],
      ...updates,
   }
   brands[idx] = updated
   saveBrandsToDisk()
   return updated
}

export function deleteBrand(id: string): boolean {
   const brands = getAllBrands()
   const idx = brands.findIndex((b) => String(b.id).toLowerCase() === String(id).toLowerCase())
   if (idx !== -1) {
      brands.splice(idx, 1)
      saveBrandsToDisk()
      return true
   }
   return false
}

export function getStorefrontProducts(): ProductItem[] {
   if (!global.__storefrontProductsList) {
      const fromDisk = loadProductsFromDisk()
      if (fromDisk && fromDisk.length > 0) {
         const productMap = new Map<string, ProductItem>()
         initialProducts.forEach((p) => productMap.set(p.id, p))
         fromDisk.forEach((p) => productMap.set(p.id, p))
         global.__storefrontProductsList = Array.from(productMap.values())
      } else {
         global.__storefrontProductsList = [...initialProducts]
      }
      saveProductsToDisk()
   }
   return global.__storefrontProductsList
}

export function getAllProducts(): ProductItem[] {
   return getStorefrontProducts()
}

export function getProductById(id: string): ProductItem | undefined {
   const list = getStorefrontProducts()
   return list.find((p) => String(p.id).toLowerCase() === String(id).toLowerCase())
}

export function createProduct(data: {
   title: string
   price: number | string
   weeklyPrice?: number | string
   monthlyPrice?: number | string
   discount?: number | string
   deposit?: number | string
   stock?: number | string
   region?: string
   rentalMode?: 'daily' | 'monthly' | 'both'
   moderationStatus?: 'APPROVED' | 'PENDING_REVIEW' | 'REJECTED'
   ownerId?: string
   owner?: ProductOwner
   brandId?: string
   categoryIds?: string[] | string
   description?: string
   images?: string[] | string
   isFeatured?: boolean
   isAvailable?: boolean
}): ProductItem {
   const products = getStorefrontProducts()
   const allBrands = getAllBrands()
   const allCategories = getAllCategories()

   const cleanTitle = String(data.title || '').trim() || 'Yangi mahsulot'
   const numPrice = Number(data.price) || 150000
   const numDiscount = Number(data.discount) || 0
   const effDaily = Math.max(1000, numPrice - (numDiscount < numPrice ? numDiscount : 0))
   const numWeeklyPrice = Number(data.weeklyPrice) > 0 ? Number(data.weeklyPrice) : Math.round(effDaily * 6)
   const numMonthlyPrice = Number(data.monthlyPrice) > 0 ? Number(data.monthlyPrice) : Math.round(effDaily * 20)
   const numDeposit = Number(data.deposit) || Math.max(20000, Math.round(numPrice * 0.5))
   const numStock = Number(data.stock) || 1
   const owner = data.owner || defaultOwners.find((o) => o.id === data.ownerId) || defaultOwners[0]
   const cleanRegion = String(data.region || owner.region || 'Toshkent, Chilonzor').trim()
   const cleanRentalMode =
      data.rentalMode === 'daily' || data.rentalMode === 'monthly' || data.rentalMode === 'both'
         ? data.rentalMode
         : 'both'
   const cleanModeration =
      data.moderationStatus === 'PENDING_REVIEW' || data.moderationStatus === 'REJECTED'
         ? data.moderationStatus
         : 'APPROVED'

   // Resolve Brand
   let brand = allBrands.find((b) => b.id === data.brandId)
   if (!brand) {
      brand = allBrands.find((b) => b.title.toLowerCase() === String(data.brandId || '').toLowerCase())
   }
   if (!brand) {
      brand = allBrands[0] || defaultBrands[0]
   }

   // Resolve Categories
   let categories: ProductCategory[] = []
   if (Array.isArray(data.categoryIds) && data.categoryIds.length > 0) {
      categories = allCategories.filter((c) => data.categoryIds?.includes(c.id))
   } else if (typeof data.categoryIds === 'string' && data.categoryIds.trim()) {
      const parts = data.categoryIds.split(',').map((s) => s.trim().toLowerCase())
      categories = allCategories.filter((c) => parts.includes(c.id.toLowerCase()) || parts.includes(c.title.toLowerCase()))
   }
   if (categories.length === 0) {
      categories = [allCategories[0] || defaultCategories[0]]
   }

   // Resolve Images
   let cleanImages: string[] = []
   if (Array.isArray(data.images) && data.images.length > 0) {
      cleanImages = data.images.filter(Boolean).map((s) => String(s).trim())
   } else if (typeof data.images === 'string' && data.images.trim()) {
      cleanImages = data.images.split(',').map((s) => s.trim()).filter(Boolean)
   }
   if (cleanImages.length === 0) {
      cleanImages = [
         'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
      ]
   }

   const newId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`

   const newProduct: ProductItem = {
      id: newId,
      title: cleanTitle,
      brandId: brand.id,
      brand,
      ownerId: owner.id,
      owner,
      categories,
      keywords: [cleanTitle.toLowerCase(), brand.title.toLowerCase(), cleanRegion.toLowerCase()],
      price: numPrice,
      weeklyPrice: numWeeklyPrice,
      monthlyPrice: numMonthlyPrice,
      discount: numDiscount,
      deposit: numDeposit,
      region: cleanRegion,
      rentalMode: cleanRentalMode,
      moderationStatus: cleanModeration,
      metadata: { deposit: numDeposit },
      stock: numStock,
      isPhysical: true,
      isAvailable: data.isAvailable !== false,
      isFeatured: Boolean(isFeaturedOrDefault(data.isFeatured)),
      description: String(data.description || '').trim(),
      images: cleanImages,
      orders: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
   }

   products.unshift(newProduct)
   saveProductsToDisk()
   return newProduct
}

function isFeaturedOrDefault(val?: boolean) {
   return Boolean(val)
}

export function updateProduct(id: string, updates: Partial<ProductItem>): ProductItem | null {
   const products = getStorefrontProducts()
   const idx = products.findIndex((p) => String(p.id).toLowerCase() === String(id).toLowerCase())
   if (idx === -1) return null

   const updated = {
      ...products[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
   }
   products[idx] = updated
   saveProductsToDisk()
   return updated
}

export function deleteProduct(id: string): boolean {
   const products = getStorefrontProducts()
   const idx = products.findIndex((p) => String(p.id).toLowerCase() === String(id).toLowerCase())
   if (idx !== -1) {
      products.splice(idx, 1)
      saveProductsToDisk()
      return true
   }
   return false
}

export function getProductsByOwnerId(ownerId: string): ProductItem[] {
   if (!ownerId) return []
   return getStorefrontProducts().filter(
      (p) => p.ownerId === ownerId || p.owner?.id === ownerId
   )
}

