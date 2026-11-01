import { SignJWT, jwtVerify } from 'jose'

export const signJWT = async (
   payload: { sub: string },
   options: { exp: string }
) => {
   try {
      const secret = new TextEncoder().encode(
         process.env.JWT_SECRET_KEY || 'default-secret-key-32-chars-long-arenda'
      )
      const alg = 'HS256'
      return new SignJWT(payload)
         .setProtectedHeader({ alg })
         .setExpirationTime(options.exp)
         .setIssuedAt()
         .setSubject(payload.sub)
         .sign(secret)
   } catch (error) {
      throw error
   }
}

export const verifyJWT = async <T>(token: string): Promise<T> => {
   try {
      return (
         await jwtVerify(
            token,
            new TextEncoder().encode(
               process.env.JWT_SECRET_KEY || 'default-secret-key-32-chars-long-arenda'
            )
         )
      ).payload as T
   } catch (error) {
      console.error({ error })
   }
}
