#!/usr/bin/env node
const http = require('http')
const fs = require('fs')
const path = require('path')
const { spawn, execSync } = require('child_process')

const storefrontDir = path.resolve(__dirname, '..')
const cssPath = path.join(storefrontDir, 'public/globals.css')
const devDistDir = '.next/dev'

// 1. Clean up any legacy .next-dev directory outside .next
const legacyDevDir = path.join(storefrontDir, '.next-dev')
if (fs.existsSync(legacyDevDir)) {
  try {
    fs.rmSync(legacyDevDir, { recursive: true, force: true })
  } catch (e) {}
}

// Clean up stale production BUILD_ID in devDistDir if it somehow exists (never touches production .next)
const devBuildIdPath = path.join(storefrontDir, devDistDir, 'BUILD_ID')
if (fs.existsSync(devBuildIdPath)) {
  try {
    fs.rmSync(path.join(storefrontDir, devDistDir), { recursive: true, force: true })
    console.log(`[Dev Proxy] Cleared stale ${devDistDir} directory`)
  } catch (e) {
    console.warn(`[Dev Proxy] Failed to clean ${devDistDir}:`, e.message)
  }
}

// 2. Build static fallback CSS once on startup for stale timestamped CSS URLs
try {
  execSync('node scripts/build-css.js', { stdio: 'inherit', cwd: storefrontDir })
} catch (e) {
  console.warn('[Dev Proxy] build-css notice:', e.message)
}

function getFallbackCssBuffer() {
  try {
    if (fs.existsSync(cssPath)) {
      return fs.readFileSync(cssPath)
    }
  } catch (e) {}
  return Buffer.from('/* css fallback */')
}

// 3. Start Next.js dev server on internal port 3001 with isolated NEXT_DIST_DIR=.next-dev
const INTERNAL_PORT = 3001
const PUBLIC_PORT = parseInt(process.env.PORT || '3000', 10)

console.log(`[Dev Proxy] Launching internal Next.js dev server on port ${INTERNAL_PORT} (distDir=${devDistDir})...`)
const nextDev = spawn('npx', ['next', 'dev', '-p', String(INTERNAL_PORT), '-H', '127.0.0.1'], {
  stdio: 'inherit',
  cwd: storefrontDir,
  env: {
    ...process.env,
    PORT: String(INTERNAL_PORT),
    NEXT_DIST_DIR: devDistDir,
  },
})

nextDev.on('exit', (code) => {
  console.log(`[Dev Proxy] Internal Next.js exited with code ${code}`)
  process.exit(code || 0)
})

process.on('SIGINT', () => nextDev.kill('SIGINT'))
process.on('SIGTERM', () => nextDev.kill('SIGTERM'))

// 4. Create HTTP Proxy on PUBLIC_PORT (3000)
const server = http.createServer((req, res) => {
  const url = req.url || '/'
  const pathname = url.split('?')[0]
  const isCssRequest =
    pathname.startsWith('/_next/static/css/') ||
    pathname === '/globals.css' ||
    (pathname.endsWith('.css') && !pathname.includes('/api/'))

  function serveFallbackCss() {
    const cssBuffer = getFallbackCssBuffer()
    res.writeHead(200, {
      'Content-Type': 'text/css; charset=UTF-8',
      'Content-Length': Buffer.byteLength(cssBuffer),
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    })
    res.end(cssBuffer)
  }

  // Proxy to internal Next.js server with retries if still booting
  function proxyRequest(retriesLeft = 25) {
    const clientReq = http.request(
      {
        host: '127.0.0.1',
        port: INTERNAL_PORT,
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (clientRes) => {
        // If browser asks for a stale CSS URL (?v=old) after restart and Next.js returns 404, serve fallback CSS
        if (isCssRequest && clientRes.statusCode >= 400) {
          clientRes.resume()
          return serveFallbackCss()
        }
        res.writeHead(clientRes.statusCode || 200, clientRes.headers)
        clientRes.pipe(res)
      }
    )

    clientReq.on('error', (err) => {
      if ((err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') && retriesLeft > 0) {
        setTimeout(() => proxyRequest(retriesLeft - 1), 300)
      } else if (isCssRequest) {
        serveFallbackCss()
      } else {
        res.writeHead(503, { 'Content-Type': 'text/plain' })
        res.end('Dev server starting up, please refresh in a moment...')
      }
    })

    req.pipe(clientReq)
  }

  proxyRequest()
})

// Forward WebSocket upgrade requests
server.on('upgrade', (req, socket, head) => {
  const clientReq = http.request({
    host: '127.0.0.1',
    port: INTERNAL_PORT,
    path: req.url,
    method: req.method,
    headers: req.headers,
  })

  clientReq.on('upgrade', (clientRes, clientSocket, clientHead) => {
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\n` +
        Object.entries(clientRes.headers)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\r\n') +
        '\r\n\r\n'
    )
    if (clientHead && clientHead.length) socket.write(clientHead)
    clientSocket.pipe(socket)
    socket.pipe(clientSocket)
  })

  clientReq.on('error', () => {
    socket.destroy()
  })

  clientReq.end()
})

server.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`[Dev Proxy] Ready on http://0.0.0.0:${PUBLIC_PORT} -> Next.js dev (${INTERNAL_PORT}, ${devDistDir})`)
})
