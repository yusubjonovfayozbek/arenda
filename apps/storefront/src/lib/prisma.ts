// Prisma client wrapper with in-memory fallback

// In-memory fallback mock dataset
const categoriesData = [
   { id: 'cat_electronics', title: 'Electronics', description: 'Gadgets and electronic devices', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_clothing', title: 'Clothing', description: 'Apparel and fashion wear', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_books', title: 'Books', description: 'Books and literature', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_home', title: 'Home & Kitchen', description: 'Home appliances and decor', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_toys', title: 'Toys', description: 'Toys and games', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_jewelery', title: 'Jewelery', description: 'Precious items and jewelry', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
   { id: 'cat_accessories', title: 'Accessories', description: 'Everyday accessories', createdAt: new Date('2023-01-01'), updatedAt: new Date('2023-01-01') },
]

const brandsData = [
   { id: 'brand_bkid', title: 'BKID', description: 'Design studio accessories', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_bo', title: 'Bang and Olufsen', description: 'High-end audio products', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_at', title: 'Audio Technica', description: 'Audio equipment specialist', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_monocle', title: 'Monocle', description: 'Lifestyle footwear and apparel', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_zone2', title: 'Zone2', description: 'Watches and timepieces', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_ch', title: 'Carl Hauser', description: 'Minimalist industrial technology', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
   { id: 'brand_bright', title: 'Bright', description: 'Vibrant protective gear', logo: 'https://cdn.logojoy.com/wp-content/uploads/20221122125557/morridge-coffee-vintage-logo-600x392.png', products: [] },
]

const bannersData = [
   {
      id: 'banner_1',
      label: 'Special Offer',
      image: 'https://marketplace.canva.com/EAFgoIbXL34/1/0/1600w/canva-beige-minimalist-mother%27s-day-sale-promotional-banner-YpclZeIn87Q.jpg',
      createdAt: new Date('2023-01-01'),
      updatedAt: new Date('2023-01-01'),
      categories: [categoriesData[0]],
   },
   {
      id: 'banner_2',
      label: 'Sound & Living',
      image: 'https://globaltv.es/wp-content/uploads/2022/10/bang-olufsen-salon.webp',
      createdAt: new Date('2023-01-02'),
      updatedAt: new Date('2023-01-02'),
      categories: [categoriesData[0]],
   },
   {
      id: 'banner_3',
      label: 'Summer Collection',
      image: 'https://marketplace.canva.com/EAFhXw50O8Q/1/0/1600w/canva-beige-minimalist-fashion-collection-photo-collage-banner-VTuOcmKhSd4.jpg',
      createdAt: new Date('2023-01-03'),
      updatedAt: new Date('2023-01-03'),
      categories: [categoriesData[1]],
   },
   {
      id: 'banner_4',
      label: 'Featured Products',
      image: 'https://marketplace.canva.com/EAFOMzwkPtk/1/0/1600w/canva-chic-website-homepage-fashion-collage-banner-QtOtaBX5FCE.jpg',
      createdAt: new Date('2023-01-04'),
      updatedAt: new Date('2023-01-04'),
      categories: [categoriesData[6]],
   },
]

const authorData = {
   id: 'author_1',
   name: 'Amirhossein Mohammadi',
   email: 'sesto@post.com',
   phone: '+123456789',
   avatar: 'https://avatars.githubusercontent.com/u/10000000?v=4',
   createdAt: new Date('2023-01-01'),
   updatedAt: new Date('2023-01-01'),
}

const blogsData = [
   {
      slug: 'how-can-ai',
      title: 'How can AI be used to generate revenue in the cryptocurrency space',
      description: 'In this article, we explore how decentralized organizations leverage AI tools to automate workflows and optimize returns.',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      categories: ['technology', 'architecture'],
      keywords: ['ai', 'crypto', 'technology'],
      content: "In this blog post we will explore how AI can be used to generate revenue in the digital commerce space.\n\n### Automation at Scale\nModern tools allow organizations to scale operations without proportional cost increases.\n\n### Future Outlook\nIntegrated systems will continue to evolve.",
      authorId: authorData.id,
      author: authorData,
      createdAt: new Date('2023-03-01'),
      updatedAt: new Date('2023-03-01'),
   },
   {
      slug: 'how-ai-generated',
      title: 'How AI-Generated Content Will Impact the Future of Architectural Engineering',
      description: 'Discover how computer vision and diffusion models are revolutionizing modern product design and structure evaluation.',
      image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
      categories: ['technology', 'design'],
      keywords: ['design', 'architecture', 'engineering'],
      content: "Architectural engineering has always adapted to new drafting methodologies.\n\n### Precision Modeling\nModern generative algorithms assist architects with structural analysis and lighting simulations.",
      authorId: authorData.id,
      author: authorData,
      createdAt: new Date('2023-03-10'),
      updatedAt: new Date('2023-03-10'),
   },
   {
      slug: 'sci-fi-environmental',
      title: 'Sci-Fi Environmental Concept Art with Midjourney',
      description: 'Examples of how AI generated imagery can enhance conceptual product aesthetics and immersive storefront experiences.',
      image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80',
      categories: ['technology', 'design', 'game-design'],
      keywords: ['concept', 'art', 'scifi'],
      content: "Concept art shapes how modern consumer goods are envisioned before hitting the production floor.\n\n### Conceptual Exploration\nIterative prototyping accelerates aesthetic alignment.",
      authorId: authorData.id,
      author: authorData,
      createdAt: new Date('2023-03-20'),
      updatedAt: new Date('2023-03-20'),
   },
]

const productsData = [
   {
      id: 'prod_1',
      title: 'BKID Pipe',
      brandId: brandsData[0].id,
      brand: brandsData[0],
      categories: [categoriesData[6]],
      keywords: ['pipe', 'brushed', 'wood'],
      price: 69.99,
      discount: 5.0,
      stock: 12,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Brushed wood ergonomic design pipe with smooth matte finish.',
      images: ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-01'),
      updatedAt: new Date('2023-02-01'),
   },
   {
      id: 'prod_2',
      title: 'Bang and Olufsen Speaker',
      brandId: brandsData[1].id,
      brand: brandsData[1],
      categories: [categoriesData[0]],
      keywords: ['speaker', 'audio', 'bluetooth'],
      price: 249.99,
      discount: 20.0,
      stock: 8,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Portable Bluetooth speaker with acoustic precision and brushed aluminum grille.',
      images: ['https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-02'),
      updatedAt: new Date('2023-02-02'),
   },
   {
      id: 'prod_3',
      title: 'Audio Technica Turn-table',
      brandId: brandsData[2].id,
      brand: brandsData[2],
      categories: [categoriesData[0]],
      keywords: ['turntable', 'vinyl', 'analog'],
      price: 199.99,
      discount: 15.0,
      stock: 5,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Direct-drive analog turntable delivering high-fidelity vinyl playback.',
      images: ['https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-03'),
      updatedAt: new Date('2023-02-03'),
   },
   {
      id: 'prod_4',
      title: 'Monocle Sneakers',
      brandId: brandsData[3].id,
      brand: brandsData[3],
      categories: [categoriesData[1]],
      keywords: ['sneakers', 'shoes', 'footwear'],
      price: 120.0,
      discount: 10.0,
      stock: 15,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Minimalist leather lace-up sneakers designed for all-day comfort.',
      images: ['https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-04'),
      updatedAt: new Date('2023-02-04'),
   },
   {
      id: 'prod_5',
      title: 'Zone2 Mens Watch',
      brandId: brandsData[4].id,
      brand: brandsData[4],
      categories: [categoriesData[6]],
      keywords: ['watch', 'horology', 'minimal'],
      price: 185.0,
      discount: 0,
      stock: 10,
      isPhysical: true,
      isAvailable: true,
      isFeatured: true,
      description: 'Swiss movement stainless steel analog watch with genuine leather strap.',
      images: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-05'),
      updatedAt: new Date('2023-02-05'),
   },
   {
      id: 'prod_6',
      title: 'Carl Hauser Scanner',
      brandId: brandsData[5].id,
      brand: brandsData[5],
      categories: [categoriesData[0]],
      keywords: ['scanner', 'desktop', 'minimal'],
      price: 89.99,
      discount: 0,
      stock: 7,
      isPhysical: true,
      isAvailable: true,
      isFeatured: false,
      description: 'Ultra-slim high-resolution portable document scanner.',
      images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'],
      orders: [],
      createdAt: new Date('2023-02-06'),
      updatedAt: new Date('2023-02-06'),
   },
]

const addressesData = [
   {
      id: 'addr_1',
      userId: 'user_1',
      country: 'USA',
      address: '123 Market St, Suite 400',
      city: 'San Francisco',
      phone: '+14155552671',
      postalCode: '94103',
      createdAt: new Date('2023-01-10'),
   },
]

const ordersData = [
   {
      id: 'order_1',
      number: 1001,
      status: 'Delivered',
      total: 120.0,
      shipping: 10.0,
      payable: 130.0,
      tax: 0,
      discount: 0,
      isPaid: true,
      isCompleted: true,
      userId: 'user_1',
      address: addressesData[0],
      addressId: addressesData[0].id,
      orderItems: [
         {
            id: 'item_1',
            orderId: 'order_1',
            productId: productsData[3].id,
            product: productsData[3],
            count: 1,
            price: productsData[3].price,
            discount: 0,
         },
      ],
      payments: [
         {
            id: 'pay_1',
            number: 501,
            status: 'Paid',
            refId: 'ref_987654',
            payable: 130.0,
            isSuccessful: true,
            createdAt: new Date('2023-02-15'),
            updatedAt: new Date('2023-02-15'),
         },
      ],
      createdAt: new Date('2023-02-15'),
      updatedAt: new Date('2023-02-15'),
   },
]

const userData = {
   id: 'user_1',
   email: 'sesto@post.com',
   phone: '+14155552671',
   name: 'Amirhossein Mohammadi',
   birthday: '1995-05-12',
   isEmailVerified: true,
   isPhoneVerified: true,
   isEmailSubscribed: true,
   isPhoneSubscribed: false,
   cart: {
      userId: 'user_1',
      items: [
         {
            cartId: 'user_1',
            productId: productsData[0].id,
            product: productsData[0],
            count: 1,
         },
      ],
      createdAt: new Date('2023-01-01'),
      updatedAt: new Date('2023-01-01'),
   },
   wishlist: [productsData[1]],
   orders: ordersData,
   addresses: addressesData,
   payments: [],
   notifications: [],
   productReviews: [],
   createdAt: new Date('2023-01-01'),
   updatedAt: new Date('2023-01-01'),
}

function createModelHandler(modelName: string) {
   return {
      findMany: async (args?: any) => {
         if (modelName === 'product') {
            const { getAllProducts } = require('./products-store')
            let list = [...getAllProducts()]
            if (args?.where?.brand?.title?.contains) {
               const val = String(args.where.brand.title.contains).toLowerCase()
               list = list.filter((p) => p.brand?.title?.toLowerCase().includes(val))
            }
            if (args?.where?.categories?.some?.title?.contains) {
               const val = String(args.where.categories.some.title.contains).toLowerCase()
               list = list.filter((p) => p.categories?.some((c: any) => c.title?.toLowerCase().includes(val)))
            }
            if (args?.where?.isAvailable !== undefined) {
               list = list.filter((p) => p.isAvailable === args.where.isAvailable)
            }
            if (args?.skip) list = list.slice(args.skip)
            if (args?.take) list = list.slice(0, args.take)
            return list
         }
         if (modelName === 'banner') return bannersData
         if (modelName === 'blog') {
            const { getAllBlogs } = require('./news-store')
            let list = getAllBlogs()
            if (args?.take) list = list.slice(0, args.take)
            return list
         }
         if (modelName === 'category') {
            const { getAllCategories } = require('./products-store')
            return getAllCategories()
         }
         if (modelName === 'brand') {
            const { getAllBrands } = require('./products-store')
            return getAllBrands()
         }
         if (modelName === 'address') return addressesData
         if (modelName === 'order') return ordersData
         if (modelName === 'rental') {
            const { getAllRentals } = require('./rentals-store')
            return getAllRentals()
         }
         if (modelName === 'user') {
            const { getAllUsers } = require('./users-store')
            return getAllUsers()
         }
         if (modelName === 'owner') return [authorData]
         return []
      },
      findUnique: async (args?: any) => {
         const where = args?.where ?? {}
         if (modelName === 'product') {
            const { getProductById, getAllProducts } = require('./products-store')
            return getProductById(where.id) ?? getAllProducts()[0]
         }
         if (modelName === 'blog') {
            const { getBlogBySlug, getAllBlogs } = require('./news-store')
            if (where.slug) return getBlogBySlug(where.slug) ?? getAllBlogs()[0]
            return getAllBlogs()[0]
         }
         if (modelName === 'rental') {
            const { getAllRentals } = require('./rentals-store')
            const list = getAllRentals()
            return list.find((r: any) => r.id === where.id) || null
         }
         if (modelName === 'category') {
            const { getAllCategories } = require('./products-store')
            const list = getAllCategories()
            return list.find((c: any) => c.id === where.id) ?? list[0]
         }
         if (modelName === 'brand') {
            const { getAllBrands } = require('./products-store')
            const list = getAllBrands()
            return list.find((b: any) => b.id === where.id) ?? list[0]
         }
         if (modelName === 'banner') {
            return bannersData.find((b) => b.id === where.id) ?? bannersData[0]
         }
         if (modelName === 'author') {
            return authorData
         }
         if (modelName === 'user') {
            const { findUserByEmail, findUserByPhone, findUserById } = require('./users-store')
            if (where.id) return findUserById(where.id)
            if (where.email) return findUserByEmail(where.email)
            if (where.phone) return findUserByPhone(where.phone)
            return userData
         }
         if (modelName === 'cart') return userData.cart
         if (modelName === 'address') {
            return addressesData.find((a) => a.id === where.id) ?? addressesData[0]
         }
         if (modelName === 'order') {
            return ordersData.find((o) => o.id === where.id) ?? ordersData[0]
         }
         return null
      },
      findUniqueOrThrow: async (args?: any) => {
         const res = await createModelHandler(modelName).findUnique(args)
         if (!res) throw new Error(`Record not found in mock ${modelName}`)
         return res
      },
      findFirst: async (args?: any) => {
         const where = args?.where ?? {}
         if (modelName === 'rental') {
            const { getAllRentals } = require('./rentals-store')
            const list = getAllRentals()
            if (where.id) return list.find((r: any) => r.id === where.id) || null
            return list[0] || null
         }
         if (modelName === 'user') {
            const { findUserByEmail, findUserByPhone, findUserById, getAllUsers } = require('./users-store')
            if (where.id) return findUserById(where.id)
            if (where.email) return findUserByEmail(where.email)
            if (where.phone) return findUserByPhone(where.phone)
            const list = getAllUsers()
            return list[0] ?? userData
         }
         const list = await createModelHandler(modelName).findMany(args)
         return list[0] ?? null
      },
      create: async (args?: any) => {
         const data = args?.data ?? {}
         if (modelName === 'user') {
            const { registerUser } = require('./users-store')
            return registerUser({
               name: data.name,
               email: data.email,
               phone: data.phone,
               password: data.password || 'password123',
            })
         }
         if (modelName === 'product') {
            const { createProduct } = require('./products-store')
            return createProduct(data)
         }
         if (modelName === 'category') {
            const { createCategory } = require('./products-store')
            return createCategory(data)
         }
         if (modelName === 'brand') {
            const { createBrand } = require('./products-store')
            return createBrand(data)
         }
         if (modelName === 'blog') {
            const { createBlog } = require('./news-store')
            return createBlog(data)
         }
         if (modelName === 'rental') {
            const { createNewRental } = require('./rentals-store')
            return createNewRental(data)
         }
         return data
      },
      createMany: async (args?: any) => ({ count: args?.data?.length ?? 0 }),
      update: async (args?: any) => {
         const where = args?.where ?? {}
         const data = args?.data ?? {}
         if (modelName === 'product') {
            const { updateProduct } = require('./products-store')
            if (where.id) return updateProduct(where.id, data)
            return data
         }
         if (modelName === 'category') {
            const { updateCategory } = require('./products-store')
            if (where.id) return updateCategory(where.id, data)
            return data
         }
         if (modelName === 'brand') {
            const { updateBrand } = require('./products-store')
            if (where.id) return updateBrand(where.id, data)
            return data
         }
         if (modelName === 'blog') {
            const { updateBlog } = require('./news-store')
            const slug = where.slug || where.id
            if (slug) return updateBlog(slug, data)
            return data
         }
         if (modelName === 'rental') {
            const { updateRental } = require('./rentals-store')
            if (where.id) return updateRental(where.id, data)
            return data
         }
         if (modelName === 'user') {
            const { updateUser, findUserByEmail, findUserByPhone } = require('./users-store')
            let u = null
            if (where.id) u = updateUser(where.id, data)
            else if (where.email) {
               const found = findUserByEmail(where.email)
               if (found) u = updateUser(found.id, data)
            } else if (where.phone) {
               const found = findUserByPhone(where.phone)
               if (found) u = updateUser(found.id, data)
            }
            return u || { ...data }
         }
         return { ...args?.data }
      },
      upsert: async (args?: any) => {
         const where = args?.where ?? {}
         const update = args?.update ?? {}
         const create = args?.create ?? {}
         if (modelName === 'user') {
            const { findUserByEmail, findUserByPhone, registerUser, updateUser } = require('./users-store')
            let existing = null
            if (where.email) existing = findUserByEmail(where.email)
            if (!existing && where.phone) existing = findUserByPhone(where.phone)
            if (existing) {
               return updateUser(existing.id, update)
            }
            return registerUser({
               name: create.name,
               email: create.email,
               phone: create.phone,
               password: create.password || 'password123',
            })
         }
         if (modelName === 'product') {
            const { getProductById, createProduct, updateProduct } = require('./products-store')
            const id = where.id || create.id
            const existing = id ? getProductById(id) : null
            if (existing) {
               return updateProduct(existing.id, update)
            }
            return createProduct(create)
         }
         if (modelName === 'category') {
            const { getAllCategories, createCategory, updateCategory } = require('./products-store')
            const list = getAllCategories()
            const existing = list.find((c: any) => c.id === where.id || c.title?.toLowerCase() === (where.title || create.title)?.toLowerCase())
            if (existing) {
               return updateCategory(existing.id, update)
            }
            return createCategory(create)
         }
         if (modelName === 'brand') {
            const { getAllBrands, createBrand, updateBrand } = require('./products-store')
            const list = getAllBrands()
            const existing = list.find((b: any) => b.id === where.id || b.title?.toLowerCase() === (where.title || create.title)?.toLowerCase())
            if (existing) {
               return updateBrand(existing.id, update)
            }
            return createBrand(create)
         }
         if (modelName === 'blog') {
            const { getBlogBySlug, createBlog, updateBlog } = require('./news-store')
            const slug = where.slug || create.slug
            const existing = slug ? getBlogBySlug(slug) : null
            if (existing) {
               return updateBlog(existing.slug, update)
            }
            return createBlog(create)
         }
         if (modelName === 'rental') {
            const { getAllRentals, createNewRental, updateRental } = require('./rentals-store')
            const list = getAllRentals()
            const id = where.id || create.id
            const existing = id ? list.find((r: any) => r.id === id) : null
            if (existing) {
               return updateRental(existing.id, update)
            }
            return createNewRental(create)
         }
         return { ...args?.update, ...args?.create }
      },
      delete: async (args?: any) => {
         if (modelName === 'product') {
            const { deleteProduct } = require('./products-store')
            if (args?.where?.id) deleteProduct(args.where.id)
            return { id: args?.where?.id }
         }
         if (modelName === 'category') {
            const { deleteCategory } = require('./products-store')
            if (args?.where?.id) deleteCategory(args.where.id)
            return { id: args?.where?.id }
         }
         if (modelName === 'brand') {
            const { deleteBrand } = require('./products-store')
            if (args?.where?.id) deleteBrand(args.where.id)
            return { id: args?.where?.id }
         }
         if (modelName === 'blog') {
            const { deleteBlog } = require('./news-store')
            if (args?.where?.slug) deleteBlog(args.where.slug)
            return { slug: args?.where?.slug }
         }
         if (modelName === 'rental') {
            const { deleteRental } = require('./rentals-store')
            if (args?.where?.id) deleteRental(args.where.id)
            return { id: args?.where?.id }
         }
         return { id: args?.where?.id }
      },
      deleteMany: async () => ({ count: 0 }),
      count: async () => {
         if (modelName === 'product') {
            const { getAllProducts } = require('./products-store')
            return getAllProducts().length
         }
         if (modelName === 'blog') {
            const { getAllBlogs } = require('./news-store')
            return getAllBlogs().length
         }
         if (modelName === 'rental') {
            const { getAllRentals } = require('./rentals-store')
            return getAllRentals().length
         }
         if (modelName === 'category') {
            const { getAllCategories } = require('./products-store')
            return getAllCategories().length
         }
         if (modelName === 'brand') {
            const { getAllBrands } = require('./products-store')
            return getAllBrands().length
         }
         return 10
      },
   }
}

// Fallback mock proxy adhering to AI Studio mock template
const mockProxy = new Proxy(
   {},
   {
      get: (_, prop: string) => {
         if (prop === '$connect' || prop === '$disconnect') return async () => {}
         return createModelHandler(prop.toLowerCase())
      },
   }
)

let prismaInstance: any
let dbBootstrapStarted = false

async function bootstrapDatabase(db: any) {
   if (dbBootstrapStarted) return
   dbBootstrapStarted = true
   try {
      console.log('[Prisma DB] Initializing database core seeds...')
      // 1. Ensure Default Author exists for Blogs
      await db.author.upsert({
         where: { id: authorData.id },
         update: {
            name: authorData.name,
            email: authorData.email,
         },
         create: {
            id: authorData.id,
            name: authorData.name,
            email: authorData.email,
            phone: authorData.phone,
            avatar: authorData.avatar,
         },
      }).catch(() => {})

      // 2. Ensure Default Brands exist
      for (const brand of brandsData) {
         await db.brand.upsert({
            where: { id: brand.id },
            update: { title: brand.title },
            create: {
               id: brand.id,
               title: brand.title,
               description: brand.description,
               logo: brand.logo,
            },
         }).catch(() => {})
      }

      // Also ensure generic brand exists
      await db.brand.upsert({
         where: { id: 'brand_general' },
         update: { title: 'Arenda' },
         create: {
            id: 'brand_general',
            title: 'Arenda',
            description: 'Arenda mahsulotlari brendi',
         },
      }).catch(() => {})

      // 3. Ensure Default Categories exist
      for (const cat of categoriesData) {
         await db.category.upsert({
            where: { id: cat.id },
            update: { title: cat.title },
            create: {
               id: cat.id,
               title: cat.title,
               description: cat.description,
            },
         }).catch(() => {})
      }

      // 4. Ensure Super Admin User exists
      const { getAllUsers } = require('./users-store')
      const superAdmin = getAllUsers().find((u: any) => u.login === 'admin' || u.role === 'SUPER_ADMIN')
      if (superAdmin) {
         await db.user.upsert({
            where: { email: superAdmin.email },
            update: {
               name: superAdmin.name,
               role: 'SUPER_ADMIN',
               passwordHash: superAdmin.passwordHash,
               salt: superAdmin.salt,
            },
            create: {
               id: superAdmin.id,
               name: superAdmin.name,
               email: superAdmin.email,
               phone: superAdmin.phone,
               role: 'SUPER_ADMIN',
               passwordHash: superAdmin.passwordHash,
               salt: superAdmin.salt,
               isEmailVerified: true,
               isPhoneVerified: true,
            },
         }).catch(() => {})
      }

      // 5. Seed initial products if DB table has 0 products
      try {
         const count = await db.product.count()
         if (count === 0) {
            console.log('[Prisma DB] Seeding all existing products (including custom products)...')
            const { getAllProducts } = require('./products-store')
            for (const p of getAllProducts()) {
               await db.product.create({
                  data: {
                     id: p.id,
                     title: p.title,
                     price: p.price,
                     discount: p.discount,
                     deposit: p.deposit || Math.round(p.price * 0.5),
                     stock: p.stock,
                     description: p.description,
                     images: p.images,
                     isAvailable: p.isAvailable,
                     isFeatured: p.isFeatured,
                     brandId: p.brandId || 'brand_bkid',
                     categories: {
                        connect: p.categories?.map((c: any) => ({ id: c.id })) || [{ id: 'cat_electronics' }],
                     },
                  },
               }).catch(() => {})
            }
         }
      } catch {}

      // 6. Seed initial blogs if DB table has 0 blogs
      try {
         const blogCount = await db.blog.count()
         if (blogCount === 0) {
            console.log('[Prisma DB] Seeding initial news/blogs...')
            for (const b of blogsData) {
               await db.blog.create({
                  data: {
                     slug: b.slug,
                     title: b.title,
                     description: b.description,
                     content: b.content,
                     image: b.image,
                     categories: b.categories,
                     keywords: b.keywords,
                     authorId: authorData.id,
                  },
               }).catch(() => {})
            }
         }
      } catch {}

      console.log('[Prisma DB] Database bootstrap complete!')
   } catch (err) {
      console.warn('[Prisma DB] Bootstrap skipped or error:', err)
   }
}

try {
   const dbUrl = process.env.DATABASE_URL || ''
   const isRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID || process.env.IS_RENDER)
   const isUnreachableInternal = !isRender && dbUrl.includes('dpg-') && !dbUrl.includes('.render.com')

   if (dbUrl && dbUrl.startsWith('postgres') && !isUnreachableInternal) {
      const { PrismaClient } = require('@prisma/client')
      const realPrisma = new PrismaClient()

      // Launch bootstrap in background
      bootstrapDatabase(realPrisma).catch(() => {})

      prismaInstance = new Proxy(realPrisma, {
         get(target, prop: string) {
            const original = (target as any)[prop]
            if (typeof original === 'object' && original !== null) {
               return new Proxy(original, {
                  get(modelTarget, method: string) {
                     const originalMethod = modelTarget[method]
                     if (typeof originalMethod === 'function') {
                        return async (...args: any[]) => {
                           try {
                              const result = await originalMethod.apply(modelTarget, args)
                              // If write operation succeeded, also sync to memory/disk store
                              if (['create', 'update', 'upsert', 'delete'].includes(method)) {
                                 try {
                                    const mockHandler = createModelHandler(prop.toLowerCase()) as any
                                    if (typeof mockHandler[method] === 'function') {
                                       await mockHandler[method](...args)
                                    }
                                 } catch {}
                              }
                              return result
                           } catch (err: any) {
                              console.warn(`[Prisma DB] Operation ${prop}.${method} failed, using fallback:`, err?.message || err)
                              const mockHandler = createModelHandler(prop.toLowerCase()) as any
                              if (typeof mockHandler[method] === 'function') {
                                 return await mockHandler[method](...args)
                              }
                              return null
                           }
                        }
                     }
                     return originalMethod
                  },
               })
            }
            return original
         },
      })
   } else {
      prismaInstance = mockProxy
   }
} catch (initErr) {
   console.warn('[Prisma] Initialization failed, using mock proxy:', initErr)
   prismaInstance = mockProxy
}

export const prisma = prismaInstance
export default prismaInstance
