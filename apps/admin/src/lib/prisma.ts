import { PrismaClient } from '@prisma/client'

// Fallback mock proxy adhering to AI Studio mock template
const noOp = {
   findMany: async () => [],
   findFirst: async () => null,
   findUnique: async () => null,
   findUniqueOrThrow: async () => null,
   create: async (d: any) => d?.data ?? {},
   createMany: async () => ({ count: 0 }),
   update: async (d: any) => d?.data ?? {},
   upsert: async (d: any) => ({ ...d?.update, ...d?.create }),
   delete: async () => ({}),
   deleteMany: async () => ({ count: 0 }),
   count: async () => 0,
}

const mockProxy = new Proxy(
   {},
   {
      get: (_, prop: string) => {
         if (prop === '$connect' || prop === '$disconnect') return async () => {}
         return noOp
      },
   }
)

let prisma: any

try {
   const dbUrl = process.env.DATABASE_URL || ''
   const isInternalUnreachable = dbUrl.includes('dpg-') && !dbUrl.includes('.render.com')

   if (dbUrl && dbUrl.startsWith('postgres') && !isInternalUnreachable) {
      prisma = new PrismaClient()
   } else {
      prisma = mockProxy
   }
} catch {
   prisma = mockProxy
}

export { prisma }
export default prisma
