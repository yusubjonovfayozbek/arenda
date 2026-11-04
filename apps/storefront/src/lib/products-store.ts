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

export interface ProductItem {
   id: string
   title: string
   brandId?: string
   brand?: ProductBrand
   categories?: ProductCategory[]
   keywords?: string[]
   price: number
   discount: number
   deposit?: number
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

export const initialProducts: ProductItem[] = [
   {
      id: 'prod_1',
      title: 'BKID Pipe',
      brandId: 'brand_bkid',
      brand: defaultBrands[0],
      categories: [defaultCategories[6]],
      keywords: ['pipe', 'brushed', 'wood'],
      price: 69.99,
      discount: 5.0,
      deposit: 35.0,
      metadata: { deposit: 35.0 },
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
      categories: [defaultCategories[0]],
      keywords: ['speaker', 'audio', 'bluetooth'],
      price: 249.99,
      discount: 20.0,
      deposit: 125.0,
      metadata: { deposit: 125.0 },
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
      categories: [defaultCategories[0]],
      keywords: ['turntable', 'vinyl', 'analog'],
      price: 199.99,
      discount: 15.0,
      deposit: 100.0,
      metadata: { deposit: 100.0 },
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
      categories: [defaultCategories[1]],
      keywords: ['sneakers', 'shoes', 'footwear'],
      price: 120.0,
      discount: 10.0,
      deposit: 60.0,
      metadata: { deposit: 60.0 },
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
      categories: [defaultCategories[6]],
      keywords: ['watch', 'horology', 'minimal'],
      price: 185.0,
      discount: 0,
      deposit: 90.0,
      metadata: { deposit: 90.0 },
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
      categories: [defaultCategories[0]],
      keywords: ['scanner', 'desktop', 'minimal'],
      price: 89.99,
      discount: 0,
      deposit: 45.0,
      metadata: { deposit: 45.0 },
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

function getProductsDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'products.json')
   const candidate2 = path.join(process.cwd(), 'data', 'products.json')
   try {
      if (fs.existsSync(path.dirname(candidate1))) return candidate1
      if (!fs.existsSync(path.dirname(candidate2))) {
         fs.mkdirSync(path.dirname(candidate2), { recursive: true })
      }
      return candidate2
   } catch {
      return candidate2
   }
}

function getCategoriesDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'categories.json')
   const candidate2 = path.join(process.cwd(), 'data', 'categories.json')
   try {
      if (fs.existsSync(path.dirname(candidate1))) return candidate1
      if (!fs.existsSync(path.dirname(candidate2))) {
         fs.mkdirSync(path.dirname(candidate2), { recursive: true })
      }
      return candidate2
   } catch {
      return candidate2
   }
}

function getBrandsDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'brands.json')
   const candidate2 = path.join(process.cwd(), 'data', 'brands.json')
   try {
      if (fs.existsSync(path.dirname(candidate1))) return candidate1
      if (!fs.existsSync(path.dirname(candidate2))) {
         fs.mkdirSync(path.dirname(candidate2), { recursive: true })
      }
      return candidate2
   } catch {
      return candidate2
   }
}

function loadProductsFromDisk(): ProductItem[] | null {
   try {
      const p = getProductsDataPath()
      if (fs.existsSync(p)) {
         const raw = fs.readFileSync(p, 'utf8')
         const parsed = JSON.parse(raw)
         if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
         }
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load from disk:', err)
   }
   return null
}

function loadCategoriesFromDisk(): ProductCategory[] | null {
   try {
      const p = getCategoriesDataPath()
      if (fs.existsSync(p)) {
         const raw = fs.readFileSync(p, 'utf8')
         const parsed = JSON.parse(raw)
         if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
         }
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load categories from disk:', err)
   }
   return null
}

function loadBrandsFromDisk(): ProductBrand[] | null {
   try {
      const p = getBrandsDataPath()
      if (fs.existsSync(p)) {
         const raw = fs.readFileSync(p, 'utf8')
         const parsed = JSON.parse(raw)
         if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
         }
      }
   } catch (err) {
      console.warn('[ProductsStore] Failed to load brands from disk:', err)
   }
   return null
}

export function saveProductsToDisk(): void {
   try {
      const p = getProductsDataPath()
      if (!fs.existsSync(path.dirname(p))) {
         fs.mkdirSync(path.dirname(p), { recursive: true })
      }
      fs.writeFileSync(p, JSON.stringify(getStorefrontProducts(), null, 2), 'utf8')
   } catch (err) {
      console.warn('[ProductsStore] Failed to write products to disk:', err)
   }
}

export function saveCategoriesToDisk(): void {
   try {
      const p = getCategoriesDataPath()
      if (!fs.existsSync(path.dirname(p))) {
         fs.mkdirSync(path.dirname(p), { recursive: true })
      }
      fs.writeFileSync(p, JSON.stringify(getAllCategories(), null, 2), 'utf8')
   } catch (err) {
      console.warn('[ProductsStore] Failed to write categories to disk:', err)
   }
}

export function saveBrandsToDisk(): void {
   try {
      const p = getBrandsDataPath()
      if (!fs.existsSync(path.dirname(p))) {
         fs.mkdirSync(path.dirname(p), { recursive: true })
      }
      fs.writeFileSync(p, JSON.stringify(getAllBrands(), null, 2), 'utf8')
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
      global.__storefrontCategoriesList = fromDisk && fromDisk.length > 0 ? fromDisk : [...defaultCategories]
      saveCategoriesToDisk()
   }
   return global.__storefrontCategoriesList
}

export function getAllBrands(): ProductBrand[] {
   if (!global.__storefrontBrandsList) {
      const fromDisk = loadBrandsFromDisk()
      global.__storefrontBrandsList = fromDisk && fromDisk.length > 0 ? fromDisk : [...defaultBrands]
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
      global.__storefrontProductsList = fromDisk && fromDisk.length > 0 ? fromDisk : [...initialProducts]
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
   discount?: number | string
   deposit?: number | string
   stock?: number | string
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
   const numPrice = Number(data.price) || 50
   const numDiscount = Number(data.discount) || 0
   const numDeposit = Number(data.deposit) || Math.max(20, Math.round(numPrice * 0.5))
   const numStock = Number(data.stock) || 1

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
      categories,
      keywords: [cleanTitle.toLowerCase(), brand.title.toLowerCase()],
      price: numPrice,
      discount: numDiscount,
      deposit: numDeposit,
      metadata: { deposit: numDeposit },
      stock: numStock,
      isPhysical: true,
      isAvailable: data.isAvailable !== false,
      isFeatured: Boolean(data.isFeatured),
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
