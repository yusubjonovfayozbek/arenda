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
   const [isSeller, setIsSeller] = useState<boolean>(false)
   const [sellerStatus, setSellerStatus] = useState<string>('NONE')
   const [sellerId, setSellerId] = useState<string | null>(null)
   const [shopName, setShopName] = useState<string | null>(null)
   const [userRole, setUserRole] = useState<string>('USER')
   const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true)

   useEffect(() => {
      let active = true

      async function checkAuth() {
         if (typeof window === 'undefined') return

         // Seed non-sensitive display cache immediately to avoid flicker
         const cachedName = localStorage.getItem('user_name') || ''
         const cachedEmail = (localStorage.getItem('user_email') || '').toLowerCase().trim()
         const cachedPhone = localStorage.getItem('user_phone') || ''
         const cachedImage = localStorage.getItem('user_image') || ''

         try {
            const res = await fetch('/api/admin/check-access', {
               cache: 'no-store',
               credentials: 'same-origin',
            })
            const data = res.ok ? await res.json() : null
            if (!active) return

            if (data?.authenticated && data.user) {
               const verifiedAdmin = Boolean(data.isAdmin)
               const verifiedSuper = Boolean(data.isSuperAdmin)
               const verifiedSeller = Boolean(data.isSeller)
               const resolvedSellerStatus = String(data.sellerStatus || 'NONE')
               const resolvedSellerId = data.sellerId ? String(data.sellerId) : null
               const resolvedShopName = data.shopName ? String(data.shopName) : null
               const resolvedName = data.user.name || cachedName || ''
               const resolvedEmail = (data.user.email || cachedEmail || '').toLowerCase().trim()
               const resolvedPhone = data.user.phone || cachedPhone || ''
               const resolvedRole =
                  data.user.role ||
                  (verifiedSuper
                     ? 'SUPER_ADMIN'
                     : verifiedAdmin
                       ? 'ADMIN'
                       : verifiedSeller
                         ? 'SELLER'
                         : 'USER')

               setAuthenticated(true)
               setUserName(resolvedName)
               setUserEmail(resolvedEmail)
               setUserPhone(resolvedPhone)
               setUserImage(cachedImage)
               setIsAdmin(verifiedAdmin)
               setIsSuperAdmin(verifiedSuper)
               setIsSeller(verifiedSeller)
               setSellerStatus(resolvedSellerStatus)
               setSellerId(resolvedSellerId)
               setShopName(resolvedShopName)
               setUserRole(resolvedRole)

               localStorage.setItem('logged_in', 'true')
               if (resolvedName) localStorage.setItem('user_name', resolvedName)
               if (resolvedEmail) localStorage.setItem('user_email', resolvedEmail)
               if (resolvedPhone) localStorage.setItem('user_phone', resolvedPhone)
               localStorage.setItem('user_role', resolvedRole)
               localStorage.setItem('is_admin', verifiedAdmin ? 'true' : 'false')
               localStorage.setItem('is_super_admin', verifiedSuper ? 'true' : 'false')
            } else {
               setAuthenticated(false)
               setUserName('')
               setUserEmail('')
               setUserPhone('')
               setUserImage('')
               setIsAdmin(false)
               setIsSuperAdmin(false)
               setIsSeller(false)
               setSellerStatus('NONE')
               setSellerId(null)
               setShopName(null)
               setUserRole('USER')

               localStorage.removeItem('logged_in')
               localStorage.removeItem('is_admin')
               localStorage.removeItem('is_super_admin')
               localStorage.removeItem('user_role')
            }
         } catch {
            if (!active) return
            setAuthenticated(false)
            setIsAdmin(false)
            setIsSuperAdmin(false)
            setIsSeller(false)
            setSellerStatus('NONE')
            setSellerId(null)
            setShopName(null)
         } finally {
            if (active) {
               setIsLoadingAuth(false)
            }
         }
      }

      checkAuth()

      const handleAuthSync = () => {
         checkAuth()
      }

      window.addEventListener('storage', handleAuthSync)
      window.addEventListener('auth-change', handleAuthSync)

      return () => {
         active = false
         window.removeEventListener('storage', handleAuthSync)
         window.removeEventListener('auth-change', handleAuthSync)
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
      isSeller,
      sellerStatus,
      sellerId,
      shopName,
      userRole,
      isLoadingAuth,
   }
}

export const useAuthenticated = useAuthentication

