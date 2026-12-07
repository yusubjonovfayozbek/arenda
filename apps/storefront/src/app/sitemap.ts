import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const URL = (process.env.NEXT_PUBLIC_URL || 'https://arenda.uz').replace(/\/$/, '')

export default async function sitemap() {
   const routes = ['', '/products', '/catalog', '/blog'].map((route) => ({
      url: `${URL}${route}`,
      lastModified: new Date().toISOString(),
   }))

   try {
      const [rawProducts, rawBlogs] = await Promise.all([
         prisma.product.findMany({
            select: { id: true, updatedAt: true },
         }),
         prisma.blog.findMany({
            select: { slug: true, updatedAt: true },
         }),
      ])

      const products = (rawProducts || []).map(({ id, updatedAt }: any) => ({
         url: `${URL}/products/${id}`,
         lastModified: updatedAt || new Date().toISOString(),
      }))

      const blogs = (rawBlogs || []).map(({ slug, updatedAt }: any) => ({
         url: `${URL}/blog/${slug}`,
         lastModified: updatedAt || new Date().toISOString(),
      }))

      return [...routes, ...products, ...blogs]
   } catch (error) {
      console.warn('[Sitemap] Skipping dynamic DB entries during unavailable DB:', error)
      return routes
   }
}
