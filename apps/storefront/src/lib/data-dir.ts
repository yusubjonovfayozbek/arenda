import fs from 'fs'
import path from 'path'

export function getDataFilePath(fileName: string): string {
   const candidates = [
      '/app/applet/apps/storefront/data',
      path.resolve(process.cwd(), 'apps', 'storefront', 'data'),
      path.resolve(process.cwd(), 'data'),
      path.resolve(__dirname, '../../data'),
      path.resolve(__dirname, '../data'),
   ]

   let targetDir = ''
   for (const dir of candidates) {
      if (fs.existsSync(dir)) {
         targetDir = dir
         break
      }
   }

   if (!targetDir) {
      targetDir = fs.existsSync('/app/applet/apps/storefront')
         ? '/app/applet/apps/storefront/data'
         : path.resolve(process.cwd(), 'data')
   }

   if (!fs.existsSync(targetDir)) {
      try {
         fs.mkdirSync(targetDir, { recursive: true })
      } catch {}
   }

   return path.join(targetDir, fileName)
}

export function safeReadJson<T>(fileName: string, fallback: T): T {
   try {
      const filePath = getDataFilePath(fileName)
      if (fs.existsSync(filePath)) {
         const raw = fs.readFileSync(filePath, 'utf8')
         const parsed = JSON.parse(raw)
         if (parsed !== null && parsed !== undefined) {
            return parsed as T
         }
      }
   } catch (err) {
      console.warn(`[SafeData] Failed reading ${fileName}:`, err)
   }
   return fallback
}

export function safeWriteJson<T>(fileName: string, data: T): void {
   try {
      const filePath = getDataFilePath(fileName)
      const dir = path.dirname(filePath)
      if (!fs.existsSync(dir)) {
         fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
   } catch (err) {
      console.warn(`[SafeData] Failed writing ${fileName}:`, err)
   }
}
