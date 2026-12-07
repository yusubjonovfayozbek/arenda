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

declare global {
   // eslint-disable-next-line no-var
   var __adminPrismaClient: PrismaClient | undefined
}

let prisma: any
let databaseConfigured = false

const dbUrl = process.env.DATABASE_URL || ''
const isRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID || process.env.IS_RENDER)
const isInternalUnreachable = !isRender && dbUrl.includes('dpg-') && !dbUrl.includes('.render.com')

if (dbUrl && dbUrl.startsWith('postgres') && !isInternalUnreachable) {
   if (!global.__adminPrismaClient) {
      global.__adminPrismaClient = new PrismaClient()
   }
   prisma = global.__adminPrismaClient
   databaseConfigured = true
} else {
   prisma = mockProxy
   databaseConfigured = false
}

export function isDatabaseConfigured(): boolean {
   return databaseConfigured
}

export { prisma }
export default prisma

