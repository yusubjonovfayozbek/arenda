import { initializeApp, getApps, getApp } from 'firebase/app'
import {
   getAuth,
   signInWithPopup,
   GoogleAuthProvider,
   signOut,
   User,
} from 'firebase/auth'

import firebaseConfig from '../../../../firebase-applet-config.json'

const clientConfig = {
   apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || firebaseConfig.apiKey,
   authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
   projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
   storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
   messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
   appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || firebaseConfig.appId,
}

const app = !getApps().length ? initializeApp(clientConfig) : getApp()
export const auth = getAuth(app)

const googleProvider = new GoogleAuthProvider()
googleProvider.addScope('https://www.googleapis.com/auth/userinfo.email')
googleProvider.addScope('https://www.googleapis.com/auth/userinfo.profile')
googleProvider.setCustomParameters({
   prompt: 'select_account',
})

export async function signInWithGoogleAuth(): Promise<{
   user: User
   idToken: string
   email: string
   displayName: string
} | null> {
   try {
      const result = await signInWithPopup(auth, googleProvider)
      const user = result.user
      const idToken = await user.getIdToken()

      return {
         user,
         idToken,
         email: user.email || '',
         displayName: user.displayName || user.email?.split('@')[0] || 'Google Foydalanuvchisi',
      }
   } catch (error: any) {
      if (
         error?.code === 'auth/popup-closed-by-user' ||
         error?.code === 'auth/cancelled-popup-request'
      ) {
         // User closed popup without signing in - handle gracefully
         return null
      }
      console.warn('Google Auth popup notice:', error?.message || error)
      throw error
   }
}

export async function logOutGoogle() {
   try {
      await signOut(auth)
   } catch (err) {
      console.error('Google SignOut Error:', err)
   }
}
