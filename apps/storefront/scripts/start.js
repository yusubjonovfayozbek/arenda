#!/usr/bin/env node
const { execSync, spawn } = require('child_process')

console.log('[Storefront Startup] Initializing application...')

const dbUrl = process.env.DATABASE_URL || ''
const isRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID || process.env.IS_RENDER)
const isUnreachableInternal = !isRender && dbUrl.includes('dpg-') && !dbUrl.includes('.render.com')

const path = require('path')
const storefrontDir = path.resolve(__dirname, '..')

if (dbUrl && dbUrl.startsWith('postgres') && !isUnreachableInternal) {
   console.log('[Storefront Startup] PostgreSQL DATABASE_URL detected. Synchronizing Prisma schema...')
   try {
      execSync('npx prisma db push --accept-data-loss --skip-generate', {
         stdio: 'inherit',
         cwd: storefrontDir,
         env: process.env,
      })
      console.log('[Storefront Startup] Prisma database schema synchronized successfully!')
   } catch (err) {
      console.warn('[Storefront Startup] Note: Prisma db push warning or skipped:', err.message || err)
   }
} else {
   console.log('[Storefront Startup] Running with persistent local database store.')
}

try {
   execSync('node scripts/build-css.js', { stdio: 'inherit', cwd: storefrontDir })
} catch (cssErr) {
   console.warn('[Storefront Startup] build-css notice:', cssErr.message || cssErr)
}

const port = process.env.PORT || '3000'
console.log(`[Storefront Startup] Launching Next.js server on port ${port}...`)

const nextProc = spawn('npx', ['next', 'start', '-p', port, '-H', '0.0.0.0'], {
   stdio: 'inherit',
   cwd: storefrontDir,
   env: process.env,
})

nextProc.on('exit', (code) => {
   process.exit(code || 0)
})

process.on('SIGINT', () => nextProc.kill('SIGINT'))
process.on('SIGTERM', () => nextProc.kill('SIGTERM'))
