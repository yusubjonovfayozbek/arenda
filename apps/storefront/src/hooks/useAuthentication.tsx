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
         const isRootSuperAdmin = email === 'admin@arenda.uz'
         const initialIsAdmin = isRootSuperAdmin || localStorage.getItem('is_admin') === 'true'
         const initialIsSuper = isRootSuperAdmin || localStorage.getItem('is_super_admin') === 'true'

         setUserName(name)
         setUserEmail(email)
         setUserPhone(phone)
         setUserImage(image)
         setIsAdmin(initialIsAdmin)
         setIsSuperAdmin(initialIsSuper)
         setUserRole(role)

         // Authoritative check with server endpoint
         fetch('/api/admin/check-access', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
               if (data && typeof data.isAdmin === 'boolean') {
                  const verifiedAdmin = Boolean(data.isAdmin)
                  const verifiedSuper = Boolean(data.isSuperAdmin)
                  setIsAdmin(verifiedAdmin)
                  setIsSuperAdmin(verifiedSuper)
                  if (data.user?.role) {
                     setUserRole(data.user.role)
                     localStorage.setItem('user_role', data.user.role)
                  }

                  // Synchronize local storage and cookies authoritatively
                  localStorage.setItem('is_admin', verifiedAdmin ? 'true' : 'false')
                  localStorage.setItem('is_super_admin', verifiedSuper ? 'true' : 'false')
                  document.cookie = `is_admin=${verifiedAdmin ? 'true' : 'false'}; path=/; max-age=2592000;`
                  document.cookie = `is_super_admin=${verifiedSuper ? 'true' : 'false'}; path=/; max-age=2592000;`
               }
            })
            .catch(() => {})
            .finally(() => {
               setIsLoadingAuth(false)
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
