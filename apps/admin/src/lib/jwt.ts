import { SignJWT, jwtVerify } from 'jose'

const globalForAdminJwt = globalThis as unknown as {
   __adminJwtSecret?: string
}

function getJwtSecretBytes(): Uint8Array {
   if (process.env.JWT_SECRET_KEY && process.env.JWT_SECRET_KEY.trim().length > 0) {
      return new TextEncoder().encode(process.env.JWT_SECRET_KEY)
   }
   if (!globalForAdminJwt.__adminJwtSecret) {
      const bytes = new Uint8Array(32)
      globalThis.crypto.getRandomValues(bytes)
      globalForAdminJwt.__adminJwtSecret = Array.from(bytes, (b) =>
         b.toString(16).padStart(2, '0')
      ).join('')
   }
   return new TextEncoder().encode(globalForAdminJwt.__adminJwtSecret)
}

export const signJWT = async (
   payload: { sub: string },
   options: { exp: string }
) => {
   const secret = getJwtSecretBytes()
   const alg = 'HS256'
   return new SignJWT(payload)
      .setProtectedHeader({ alg })
      .setExpirationTime(options.exp)
      .setIssuedAt()
      .setSubject(payload.sub)
      .sign(secret)
}

export const verifyJWT = async <T>(token: string): Promise<T> => {
   return (await jwtVerify(token, getJwtSecretBytes())).payload as T
}

