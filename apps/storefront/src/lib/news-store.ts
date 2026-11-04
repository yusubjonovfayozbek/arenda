// In-memory persistent news/blogs store for Storefront and Admin Panel

export interface BlogPost {
   id?: string
   slug: string
   title: string
   description: string
   content: string
   image: string
   categories: string[]
   keywords?: string[]
   authorId?: string
   author?: {
      id: string
      name: string
      email: string
      phone?: string
      avatar?: string
   }
   createdAt: Date
   updatedAt: Date
}

const defaultAuthor = {
   id: 'author_admin',
   name: 'Arenda.uz Tahririyati',
   email: 'admin@arenda.uz',
   phone: '+998 71 200 00 00',
   avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
}

const initialBlogs: BlogPost[] = [
   {
      slug: 'arenda-uz-yangi-filiallar',
      title: 'Arenda.uz platformasida yangi qulayliklar va kengaytirilgan kafolat tizimi',
      description: 'Platformamizda endi barcha ijara mahsulotlari uchun tezkor yetkazib berish va 100% holat kafolati yo‘lga qo‘yildi.',
      image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
      categories: ['Yangiliklar', 'Aksiya', 'Servis'],
      keywords: ['arenda', 'yangiliklar', 'kafolat'],
      content: `Arenda.uz mijozlari uchun katta yangilik!

Biz har bir mijozimizning qulayligi va xavfsizligini ta'minlash maqsadida yangi xizmatlarni joriy qildik:

### 1. Tezkor yetkazib berish
Toshkent shahrida 2 soat ichida, viloyat markazlarida esa 24 soat ichida buyurtmangiz eshagingizgacha yetkazib beriladi.

### 2. Tekshirilgan uskunalar
Har bir elektronika, kamera va audio uskunasi topshirilishidan oldin to'liq diagnostikadan o'tkaziladi.

### 3. Moslashuvchan tariflar
Uzoq muddatli ijarada kunlik to'lovlar 40% gacha arzonlashadi.`,
      authorId: defaultAuthor.id,
      author: defaultAuthor,
      createdAt: new Date('2024-04-15'),
      updatedAt: new Date('2024-04-15'),
   },
   {
      slug: 'how-can-ai',
      title: 'How can AI be used to generate revenue in the cryptocurrency space',
      description: 'In this article, we explore how decentralized organizations leverage AI tools to automate workflows and optimize returns.',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      categories: ['technology', 'architecture'],
      keywords: ['ai', 'crypto', 'technology'],
      content: `In this blog post we will explore how AI can be used to generate revenue in the digital commerce space.

### Automation at Scale
Modern tools allow organizations to scale operations without proportional cost increases.

### Future Outlook
Integrated systems will continue to evolve and adapt to real-time market demands.`,
      authorId: defaultAuthor.id,
      author: defaultAuthor,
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
      content: `Architectural engineering has always adapted to new drafting methodologies.

### Precision Modeling
Modern generative algorithms assist architects with structural analysis and lighting simulations.

### Sustainable Architecture
Energy efficiency calculations can now run autonomously in early blueprint stages.`,
      authorId: defaultAuthor.id,
      author: defaultAuthor,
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
      content: `Concept art shapes how modern consumer goods are envisioned before hitting the production floor.

### Conceptual Exploration
Iterative prototyping accelerates aesthetic alignment and inspires novel form factors.`,
      authorId: defaultAuthor.id,
      author: defaultAuthor,
      createdAt: new Date('2023-03-20'),
      updatedAt: new Date('2023-03-20'),
   },
]

import fs from 'fs'
import path from 'path'

function getBlogsDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'blogs.json')
   const candidate2 = path.join(process.cwd(), 'data', 'blogs.json')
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

function loadBlogsFromDisk(): BlogPost[] | null {
   try {
      const p = getBlogsDataPath()
      if (fs.existsSync(p)) {
         const raw = fs.readFileSync(p, 'utf8')
         const parsed = JSON.parse(raw)
         if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
         }
      }
   } catch (err) {
      console.warn('[NewsStore] Failed to load blogs from disk:', err)
   }
   return null
}

export function saveBlogsToDisk(): void {
   try {
      const p = getBlogsDataPath()
      if (!fs.existsSync(path.dirname(p))) {
         fs.mkdirSync(path.dirname(p), { recursive: true })
      }
      fs.writeFileSync(p, JSON.stringify(getGlobalBlogs(), null, 2), 'utf8')
   } catch (err) {
      console.warn('[NewsStore] Failed to save blogs to disk:', err)
   }
}

function getGlobalBlogs(): BlogPost[] {
   if (!(global as any).__storefrontBlogs) {
      const fromDisk = loadBlogsFromDisk()
      ;(global as any).__storefrontBlogs = fromDisk && fromDisk.length > 0 ? fromDisk : [...initialBlogs]
      saveBlogsToDisk()
   }
   return (global as any).__storefrontBlogs
}

export function getAllBlogs(): BlogPost[] {
   return getGlobalBlogs()
}

export function getBlogBySlug(slug: string): BlogPost | undefined {
   const blogs = getGlobalBlogs()
   return blogs.find((b) => b.slug.toLowerCase() === slug.toLowerCase())
}

function slugify(text: string): string {
   const cyrillicToLatin: Record<string, string> = {
      а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j',
      з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
      п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts',
      ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu',
      я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
   }

   const lower = text.toLowerCase()
   let converted = ''
   for (const char of lower) {
      converted += cyrillicToLatin[char] ?? char
   }

   return converted
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `post-${Date.now()}`
}

export function createBlog(data: {
   title: string
   description: string
   content: string
   image?: string
   categories?: string[] | string
   keywords?: string[]
   authorName?: string
}): BlogPost {
   const blogs = getGlobalBlogs()
   
   let baseSlug = slugify(data.title)
   let finalSlug = baseSlug
   let counter = 1
   while (blogs.some((b) => b.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`
   }

   let parsedCategories: string[] = ['Yangiliklar']
   if (Array.isArray(data.categories)) {
      parsedCategories = data.categories.filter(Boolean)
   } else if (typeof data.categories === 'string' && data.categories.trim()) {
      parsedCategories = data.categories.split(',').map((c) => c.trim()).filter(Boolean)
   }

   const fallbackImages = [
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
   ]

   const randomImg = fallbackImages[Math.floor(Math.random() * fallbackImages.length)]

   const newPost: BlogPost = {
      slug: finalSlug,
      title: data.title.trim(),
      description: data.description.trim(),
      content: data.content.trim(),
      image: data.image?.trim() || randomImg,
      categories: parsedCategories.length > 0 ? parsedCategories : ['Yangiliklar'],
      keywords: data.keywords || ['arenda', 'yangilik'],
      authorId: defaultAuthor.id,
      author: {
         ...defaultAuthor,
         name: data.authorName?.trim() || defaultAuthor.name,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
   }

   blogs.unshift(newPost)
   saveBlogsToDisk()
   return newPost
}

export function deleteBlog(slug: string): boolean {
   const blogs = getGlobalBlogs()
   const idx = blogs.findIndex((b) => b.slug.toLowerCase() === slug.toLowerCase())
   if (idx !== -1) {
      blogs.splice(idx, 1)
      saveBlogsToDisk()
      return true
   }
   return false
}
