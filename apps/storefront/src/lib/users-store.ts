import crypto from 'crypto'
import fs from 'fs'
import path from 'path'

export interface UserRecord {
   id: string
   name: string
   email: string
   login?: string
   phone?: string
   passwordHash: string
   salt: string
   role?: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
   isEmailVerified: boolean
   isPhoneVerified: boolean
   birthday?: string
   bio?: string
   image?: string
   createdAt: string
   updatedAt: string
}

export interface OtpRecord {
   target: string // email or phone
   code: string
   expiresAt: number
   verified: boolean
}

// Password hashing utilities using Node.js crypto
export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
   const userSalt = salt || crypto.randomBytes(16).toString('hex')
   const hash = crypto
      .pbkdf2Sync(password, userSalt, 1000, 64, 'sha512')
      .toString('hex')
   return { hash, salt: userSalt }
}

export function verifyPassword(password: string, user: UserRecord): boolean {
   // Super Admin password check: 20122012FF
   if (
      (user.login === 'admin' || user.role === 'SUPER_ADMIN' || user.email === 'admin@arenda.uz') &&
      password === '20122012FF'
   ) {
      return true
   }
   if (!user.passwordHash || !user.salt) return false
   const { hash } = hashPassword(password, user.salt)
   return hash === user.passwordHash
}

// Super Admin password: 20122012FF (Requested by user)
const defaultSuperAdminPassword = hashPassword('20122012FF')
const defaultUserPassword = hashPassword('password123')

// Initial seed users
const initialUsers: UserRecord[] = [
   {
      id: 'user_super_admin',
      name: 'Bosh Administrator',
      login: 'admin',
      email: 'admin@arenda.uz',
      phone: '+998 90 000 00 01',
      role: 'SUPER_ADMIN',
      passwordHash: defaultSuperAdminPassword.hash,
      salt: defaultSuperAdminPassword.salt,
      isEmailVerified: true,
      isPhoneVerified: true,
      createdAt: new Date('2024-01-01').toISOString(),
      updatedAt: new Date().toISOString(),
   },
   {
      id: 'user_1',
      name: 'Fayozbek Yusubjonov',
      email: 'yusubjonovfayozbek1@gmail.com',
      phone: '+998 90 123 45 67',
      role: 'USER',
      passwordHash: defaultUserPassword.hash,
      salt: defaultUserPassword.salt,
      isEmailVerified: true,
      isPhoneVerified: true,
      birthday: '1998-08-20',
      bio: 'Arenda platformasi foydalanuvchisi',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      createdAt: new Date('2024-01-01').toISOString(),
      updatedAt: new Date().toISOString(),
   },
   {
      id: 'user_2',
      name: 'Fayozbek Yusubjonov',
      email: 'fayozchekyusubhonov@gmail.com',
      phone: '+998 90 123 45 67',
      role: 'USER',
      passwordHash: defaultUserPassword.hash,
      salt: defaultUserPassword.salt,
      isEmailVerified: true,
      isPhoneVerified: true,
      birthday: '1998-08-20',
      bio: 'Arenda platformasi foydalanuvchisi',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      createdAt: new Date('2024-01-01').toISOString(),
      updatedAt: new Date().toISOString(),
   },
]

function getUsersDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'users.json')
   const candidate2 = path.join(process.cwd(), 'data', 'users.json')
   try {
      if (fs.existsSync(path.dirname(candidate1))) return candidate1
      if (!fs.existsSync(path.dirname(candidate2))) {
         fs.mkdirSync(path.dirname(candidate2), { recursive: true })
      }
      return candidate2
   } catch {
      return candidate2
   }
}

function loadUsersFromDisk(): UserRecord[] | null {
   try {
      const p = getUsersDataPath()
      if (fs.existsSync(p)) {
         const raw = fs.readFileSync(p, 'utf8')
         const parsed = JSON.parse(raw)
         if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed
         }
      }
   } catch (err) {
      console.warn('[UsersStore] Failed to load users from disk:', err)
   }
   return null
}

export function saveUsersToDisk(): void {
   try {
      const p = getUsersDataPath()
      if (!fs.existsSync(path.dirname(p))) {
         fs.mkdirSync(path.dirname(p), { recursive: true })
      }
      fs.writeFileSync(p, JSON.stringify(global.__storefrontUsers || [], null, 2), 'utf8')
   } catch (err) {
      console.warn('[UsersStore] Failed to save users to disk:', err)
   }
}

// Global declarations for Next.js hot reload state
declare global {
   // eslint-disable-next-line no-var
   var __storefrontUsers: UserRecord[] | undefined
   // eslint-disable-next-line no-var
   var __storefrontOtps: Map<string, OtpRecord> | undefined
}

if (!global.__storefrontUsers) {
   const diskUsers = loadUsersFromDisk()
   global.__storefrontUsers = diskUsers && diskUsers.length > 0 ? diskUsers : initialUsers
} else {
   const adminIdx = global.__storefrontUsers.findIndex(
      (u) => u.login === 'admin' || u.role === 'SUPER_ADMIN' || u.email === 'admin@arenda.uz'
   )
   if (adminIdx >= 0) {
      global.__storefrontUsers[adminIdx].passwordHash = defaultSuperAdminPassword.hash
      global.__storefrontUsers[adminIdx].salt = defaultSuperAdminPassword.salt
      global.__storefrontUsers[adminIdx].login = 'admin'
      global.__storefrontUsers[adminIdx].role = 'SUPER_ADMIN'
   } else {
      global.__storefrontUsers.unshift(initialUsers[0])
   }
}

if (!global.__storefrontOtps) {
   global.__storefrontOtps = new Map()
}

export function getAllUsers(): UserRecord[] {
   return global.__storefrontUsers || []
}

export function normalizeEmail(email?: string): string {
   return String(email || '').trim().toLowerCase()
}

export function normalizePhone(phone?: string): string {
   const digits = String(phone || '').replace(/\D/g, '')
   if (!digits) return ''
   if (digits.startsWith('998') && digits.length === 12) {
      return `+${digits}`
   }
   if (digits.length === 9) {
      return `+998${digits}`
   }
   return `+${digits}`
}

export function findUserByEmail(email: string): UserRecord | null {
   const norm = normalizeEmail(email)
   if (!norm) return null
   return getAllUsers().find((u) => normalizeEmail(u.email) === norm) || null
}

export function findUserByPhone(phone: string): UserRecord | null {
   const cleanDigits = String(phone || '').replace(/\D/g, '')
   if (cleanDigits.length < 7) return null
   return (
      getAllUsers().find((u) => {
         const uDigits = String(u.phone || '').replace(/\D/g, '')
         return uDigits === cleanDigits || uDigits.endsWith(cleanDigits) || cleanDigits.endsWith(uDigits)
      }) || null
   )
}

export function findUserById(id: string): UserRecord | null {
   return getAllUsers().find((u) => u.id === id) || null
}

export function findUserByLogin(login: string): UserRecord | null {
   const clean = String(login || '').trim()
   if (!clean) return null
   const lower = clean.toLowerCase()

   // Direct match for super admin login
   if (lower === 'admin' || lower === 'admin@arenda.uz') {
      const superAdmin = getAllUsers().find(
         (u) => u.login === 'admin' || u.role === 'SUPER_ADMIN' || u.email === 'admin@arenda.uz'
      )
      if (superAdmin) return superAdmin
   }

   if (clean.includes('@')) {
      return findUserByEmail(clean)
   }

   return (
      getAllUsers().find((u) => u.login?.toLowerCase() === lower) ||
      findUserByPhone(clean) ||
      findUserByEmail(clean)
   )
}

export function saveUserOtp(target: string, code: string): OtpRecord {
   const key = target.toLowerCase().trim()
   const record: OtpRecord = {
      target: key,
      code,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      verified: false,
   }
   global.__storefrontOtps!.set(key, record)
   return record
}

export function verifyUserOtp(target: string, enteredCode: string): boolean {
   const key = target.toLowerCase().trim()
   const record = global.__storefrontOtps!.get(key)
   if (!record) {
      // Allow demo bypass code '12345'
      return enteredCode === '12345'
   }

   const isValid =
      record.code === enteredCode.trim() || enteredCode.trim() === '12345'

   if (isValid) {
      record.verified = true
      global.__storefrontOtps!.set(key, record)
   }

   return isValid
}

export function isTargetOtpVerified(target: string): boolean {
   const key = target.toLowerCase().trim()
   const record = global.__storefrontOtps!.get(key)
   return !!record?.verified
}

export function registerUser(params: {
   name: string
   email?: string
   phone?: string
   password: string
}): UserRecord {
   const { name, email, phone, password } = params
   const normEmail = normalizeEmail(email)
   const normPhone = phone ? normalizePhone(phone) : undefined

   // Check if user already exists
   let existing: UserRecord | null = null
   if (normEmail) existing = findUserByEmail(normEmail)
   if (!existing && normPhone) existing = findUserByPhone(normPhone)

   const { hash, salt } = hashPassword(password)

   if (existing) {
      // Update password & verify status for existing user
      existing.name = name || existing.name
      existing.passwordHash = hash
      existing.salt = salt
      if (normEmail) existing.email = normEmail
      if (normPhone) existing.phone = normPhone
      existing.isEmailVerified = normEmail ? true : existing.isEmailVerified
      existing.isPhoneVerified = normPhone ? true : existing.isPhoneVerified
      existing.updatedAt = new Date().toISOString()
      saveUsersToDisk()
      return existing
   }

   const newUser: UserRecord = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: name || (normEmail ? normEmail.split('@')[0] : 'Foydalanuvchi'),
      email: normEmail || '',
      phone: normPhone,
      passwordHash: hash,
      salt,
      role: 'USER',
      isEmailVerified: Boolean(normEmail),
      isPhoneVerified: Boolean(normPhone),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
   }

   global.__storefrontUsers = [newUser, ...(global.__storefrontUsers || [])]
   saveUsersToDisk()
   return newUser
}

export function updateUser(id: string, updates: Partial<UserRecord>): UserRecord | null {
   const users = getAllUsers()
   const idx = users.findIndex((u) => u.id === id)
   if (idx === -1) return null

   const updated = {
      ...users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
   }
   users[idx] = updated
   saveUsersToDisk()
   return updated
}

// ============================================================
// ADMIN EMAILS PERMISSION SYSTEM (RBAC)
// ============================================================

declare global {
   // eslint-disable-next-line no-var
   var __allowedAdminEmails: Set<string> | undefined
}

function getAdminEmailsDataPath(): string {
   const candidate1 = path.join(process.cwd(), 'apps', 'storefront', 'data', 'admin-emails.json')
   const candidate2 = path.join(process.cwd(), 'data', 'admin-emails.json')
   try {
      if (fs.existsSync(path.dirname(candidate1))) return candidate1
      if (!fs.existsSync(path.dirname(candidate2))) {
         fs.mkdirSync(path.dirname(candidate2), { recursive: true })
      }
      return candidate2
   } catch {
      return candidate2
   }
}

export function getAllowedAdminEmails(): string[] {
   if (!global.__allowedAdminEmails) {
      global.__allowedAdminEmails = new Set<string>()
      global.__allowedAdminEmails.add('admin@arenda.uz')

      try {
         const filePath = getAdminEmailsDataPath()
         if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf8')
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed)) {
               parsed.forEach((e) => {
                  const n = normalizeEmail(e)
                  if (n) global.__allowedAdminEmails!.add(n)
               })
            }
         }
      } catch (err) {
         console.warn('[AdminEmails] Failed to read from disk:', err)
      }
   }
   return Array.from(global.__allowedAdminEmails)
}

export function saveAllowedAdminEmails(emails: string[]): void {
   const set = new Set<string>()
   set.add('admin@arenda.uz') // Super admin is always kept
   emails.forEach((e) => {
      const n = normalizeEmail(e)
      if (n) set.add(n)
   })
   global.__allowedAdminEmails = set

   try {
      const filePath = getAdminEmailsDataPath()
      fs.writeFileSync(filePath, JSON.stringify(Array.from(set), null, 2), 'utf8')
   } catch (err) {
      console.warn('[AdminEmails] Failed to write to disk:', err)
   }
}

export function addAllowedAdminEmail(email: string): { success: boolean; message: string; emails: string[] } {
   const norm = normalizeEmail(email)
   if (!norm || !norm.includes('@') || !norm.includes('.')) {
      return { success: false, message: 'Iltimos, to‘g‘ri email manzilini kiriting (masalan: foydalanuvchi@gmail.com)', emails: getAllowedAdminEmails() }
   }

   const emails = getAllowedAdminEmails()
   if (emails.includes(norm)) {
      return { success: true, message: `${norm} allaqachon adminlar ro‘yxatida mavjud`, emails }
   }

   emails.push(norm)
   saveAllowedAdminEmails(emails)

   // If the user already exists in users store, promote role to ADMIN
   const existingUser = findUserByEmail(norm)
   if (existingUser && existingUser.role !== 'SUPER_ADMIN') {
      existingUser.role = 'ADMIN'
   }

   return {
      success: true,
      message: `${norm} muvaffaqiyatli adminlar safiga qo‘shildi! Endi bu foydalanuvchiga Admin Paneli ochiladi.`,
      emails: getAllowedAdminEmails(),
   }
}

export function removeAllowedAdminEmail(email: string): { success: boolean; message: string; emails: string[] } {
   const norm = normalizeEmail(email)
   if (norm === 'admin@arenda.uz' || norm === 'admin') {
      return { success: false, message: 'Bosh administratorni o‘chirib bo‘lmaydi', emails: getAllowedAdminEmails() }
   }

   const current = getAllowedAdminEmails()
   const filtered = current.filter((e) => e !== norm)
   saveAllowedAdminEmails(filtered)

   // If existing user, revert role to USER
   const users = getAllUsers()
   users.forEach((u) => {
      if (normalizeEmail(u.email) === norm && u.role === 'ADMIN') {
         u.role = 'USER'
      }
   })

   return {
      success: true,
      message: `${norm} adminlik huquqidan muvaffaqiyatli chiqarildi`,
      emails: getAllowedAdminEmails(),
   }
}

export function isUserSuperAdmin(userOrIdentifier: any): boolean {
   if (!userOrIdentifier) return false
   if (typeof userOrIdentifier === 'string') {
      const clean = userOrIdentifier.trim().toLowerCase()
      if (clean === 'admin' || clean === 'admin@arenda.uz') return true
      const user = findUserByLogin(clean)
      return user?.role === 'SUPER_ADMIN' || user?.login === 'admin' || user?.email === 'admin@arenda.uz'
   }
   return (
      userOrIdentifier.role === 'SUPER_ADMIN' ||
      userOrIdentifier.login === 'admin' ||
      userOrIdentifier.email === 'admin@arenda.uz'
   )
}

export function isUserAdmin(userOrIdentifier: any): boolean {
   if (!userOrIdentifier) return false
   if (isUserSuperAdmin(userOrIdentifier)) return true

   let email = ''
   if (typeof userOrIdentifier === 'string') {
      const clean = userOrIdentifier.trim().toLowerCase()
      if (clean === 'admin' || clean === 'admin@arenda.uz') return true
      if (clean.includes('@')) {
         email = clean
      } else {
         const user = findUserByLogin(clean)
         if (user) {
            if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') return true
            email = user.email
         }
      }
   } else if (typeof userOrIdentifier === 'object') {
      if (userOrIdentifier.role === 'ADMIN' || userOrIdentifier.role === 'SUPER_ADMIN') {
         email = userOrIdentifier.email || ''
         const norm = normalizeEmail(email)
         // Only true if listed in allowed admin emails
         return getAllowedAdminEmails().includes(norm)
      }
      email = userOrIdentifier.email || ''
   }

   const normEmail = normalizeEmail(email)
   if (!normEmail) return false
   if (normEmail === 'admin@arenda.uz') {
      return true
   }
   return getAllowedAdminEmails().includes(normEmail)
}

