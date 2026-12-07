import crypto from 'crypto'
import { SignJWT, jwtVerify } from 'jose'

declare global {
   // eslint-disable-next-line no-var
   var __arendaJwtSecret: string | undefined
}

function getJwtSecret(): Uint8Array {
   const envSecret = process.env.JWT_SECRET_KEY?.trim()
   if (envSecret && envSecret.length >= 16) {
      return new TextEncoder().encode(envSecret)
   }
   if (!globalThis.__arendaJwtSecret) {
      globalThis.__arendaJwtSecret = crypto.randomBytes(32).toString('hex')
   }
   return new TextEncoder().encode(globalThis.__arendaJwtSecret)
}

export const signJWT = async (
   payload: { sub: string },
   options: { exp: string }
) => {
   const secret = getJwtSecret()
   const alg = 'HS256'
   return new SignJWT(payload)
      .setProtectedHeader({ alg })
      .setExpirationTime(options.exp)
      .setIssuedAt()
      .setSubject(payload.sub)
      .sign(secret)
}

export const verifyJWT = async <T>(token: string): Promise<T> => {
   const { payload } = await jwtVerify(token, getJwtSecret())
   return payload as T
}
