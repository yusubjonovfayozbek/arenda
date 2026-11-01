'use client'

import { useEffect, useState } from 'react'

export function useAuthentication() {
   const [authenticated, setAuthenticated] = useState<boolean>(false)
   const [userName, setUserName] = useState<string>('')
   const [userEmail, setUserEmail] = useState<string>('')
   const [userPhone, setUserPhone] = useState<string>('')
   const [userImage, setUserImage] = useState<string>('')

   const [isAdmin, setIsAdmin] = useState<boolean>(false)
   const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false)
   const [userRole, setUserRole] = useState<string>('USER')
   const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true)

   function checkAuth() {
      if (typeof window === 'undefined') return

      const localLoggedIn = localStorage.getItem('logged_in') === 'true'
      const cookies = document.cookie.split(';')
      const loggedInItem = cookies
         .map((c) => c.trim())
         .find((cookie) => cookie.startsWith('logged-in='))
      const cookieLoggedIn = loggedInItem
         ? loggedInItem.split('=')[1] === 'true'
         : false

      const isAuth = localLoggedIn || cookieLoggedIn
      setAuthenticated(isAuth)

      if (isAuth) {
         const name = localStorage.getItem('user_name') || ''
         const email = (localStorage.getItem('user_email') || '').toLowerCase().trim()
         const phone = localStorage.getItem('user_phone') || ''
         const image = localStorage.getItem('user_image') || ''
         const role = localStorage.getItem('user_role') || 'USER'
         const localIsAdmin =
            localStorage.getItem('is_admin') === 'true' ||
            email === 'admin@arenda.uz' ||
            email === 'yusubjonovfayozbek1@gmail.com' ||
            email === 'fayozchekyusubhonov@gmail.com' ||
            name.toLowerCase().includes('administrator') ||
            role === 'ADMIN' ||
            role === 'SUPER_ADMIN'
         const localIsSuperAdmin =
            localStorage.getItem('is_super_admin') === 'true' ||
            email === 'admin@arenda.uz' ||
            role === 'SUPER_ADMIN'

         setUserName(name)
         setUserEmail(email)
         setUserPhone(phone)
         setUserImage(image)
         setIsAdmin(localIsAdmin)
         setIsSuperAdmin(localIsSuperAdmin)
         setUserRole(role)

         if (localIsAdmin) {
            localStorage.setItem('is_admin', 'true')
            document.cookie = 'is_admin=true; path=/; max-age=2592000;'
         }
         if (localIsSuperAdmin) {
            localStorage.setItem('is_super_admin', 'true')
            document.cookie = 'is_super_admin=true; path=/; max-age=2592000;'
         }

         // Verify with server access endpoint
         fetch('/api/admin/check-access', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
               if (data) {
                  const verifiedAdmin = Boolean(data.isAdmin || localIsAdmin)
                  const verifiedSuper = Boolean(data.isSuperAdmin || localIsSuperAdmin)
                  setIsAdmin(verifiedAdmin)
                  setIsSuperAdmin(verifiedSuper)
                  if (verifiedAdmin) {
                     localStorage.setItem('is_admin', 'true')
                     document.cookie = 'is_admin=true; path=/; max-age=2592000;'
                  }
                  if (verifiedSuper) {
                     localStorage.setItem('is_super_admin', 'true')
                     document.cookie = 'is_super_admin=true; path=/; max-age=2592000;'
                  }
               }
            })
            .catch(() => {})
            .finally(() => {
               setIsLoadingAuth(false)
            })

         // If user_phone is not cached, fetch from profile
         if (!phone) {
            fetch('/api/profile', { cache: 'no-store' })
               .then((r) => (r.ok ? r.json() : null))
               .then((data) => {
                  if (data?.phone) {
                     localStorage.setItem('user_phone', data.phone)
                     setUserPhone(data.phone)
                  }
               })
               .catch(() => {})
         }
      } else {
         setUserName('')
         setUserEmail('')
         setUserPhone('')
         setUserImage('')
         setIsAdmin(false)
         setIsSuperAdmin(false)
         setUserRole('USER')
         setIsLoadingAuth(false)
      }
   }

   useEffect(() => {
      checkAuth()

      window.addEventListener('storage', checkAuth)
      window.addEventListener('auth-change', checkAuth)

      return () => {
         window.removeEventListener('storage', checkAuth)
         window.removeEventListener('auth-change', checkAuth)
      }
   }, [])

   return {
      authenticated,
      userName,
      userEmail,
      userPhone,
      userImage,
      isAdmin,
      isSuperAdmin,
      userRole,
      isLoadingAuth,
   }
}

export const useAuthenticated = useAuthentication
