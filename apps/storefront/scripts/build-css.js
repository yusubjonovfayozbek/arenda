#!/usr/bin/env node
const fs = require('fs')
const path = require('path')

const storefrontDir = path.resolve(__dirname, '..')
process.chdir(storefrontDir)

if (process.argv.includes('--clean-prod')) {
  const nextDir = path.join(storefrontDir, '.next')
  if (fs.existsSync(nextDir)) {
    for (const entry of fs.readdirSync(nextDir)) {
      if (entry === 'dev' || entry === 'cache') continue
      try {
        fs.rmSync(path.join(nextDir, entry), { recursive: true, force: true })
      } catch (e) {}
    }
  }
}

try {
  const postcss = require('postcss')
  const tailwindcss = require('tailwindcss')
  const autoprefixer = require('autoprefixer')

  const cssPath = path.join(storefrontDir, 'src/app/globals.css')
  const outPath = path.join(storefrontDir, 'public/globals.css')
  const configPath = path.join(storefrontDir, 'tailwind.config.js')

  const css = fs.readFileSync(cssPath, 'utf8')
  postcss([
    tailwindcss(configPath),
    autoprefixer
  ])
  .process(css, { from: cssPath, to: outPath })
  .then(result => {
    fs.writeFileSync(outPath, result.css)
    console.log(`[build-css] Generated public/globals.css (${result.css.length} bytes)`)
  })
  .catch(err => {
    console.error('[build-css] Error compiling CSS:', err)
  })
} catch (e) {
  console.warn('[build-css] Skipped or failed:', e.message)
}
