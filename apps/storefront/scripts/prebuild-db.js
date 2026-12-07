#!/usr/bin/env node
const { execSync } = require('child_process')
const path = require('path')

const storefrontDir = path.resolve(__dirname, '..')
const dbUrl = (process.env.DATABASE_URL || '').trim()
const isRender = Boolean(
   process.env.RENDER || process.env.RENDER_SERVICE_ID || process.env.IS_RENDER
)
const isUnreachableInternal =
   !isRender && dbUrl.includes('dpg-') && !dbUrl.includes('.render.com')

console.log('[Prebuild DB] Generating Prisma Client...')
execSync('npx prisma generate', {
   stdio: 'inherit',
   cwd: storefrontDir,
   env: process.env,
})

if (dbUrl && dbUrl.startsWith('postgres') && !isUnreachableInternal) {
   console.log(
      '[Prebuild DB] PostgreSQL DATABASE_URL detected. Synchronizing schema safely with prisma db push (no reset)...'
   )
   try {
      execSync('npx prisma db push --skip-generate', {
         stdio: 'inherit',
         cwd: storefrontDir,
         env: process.env,
      })
      console.log('[Prebuild DB] PostgreSQL schema tables are ready.')
   } catch (err) {
      // If build container cannot reach private DB network, start.js will push at runtime;
      // fail only if schema syntax itself was invalid (caught by prisma generate above).
      console.warn(
         '[Prebuild DB] Could not push schema during build (will retry on server startup):',
         err?.message || err
      )
   }
} else {
   console.log('[Prebuild DB] No reachable PostgreSQL DATABASE_URL at build time; skipping db push.')
}
