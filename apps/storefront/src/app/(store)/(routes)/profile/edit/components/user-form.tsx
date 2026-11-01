'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
   Camera,
   Check,
   Loader2,
   Mail,
   Phone,
   Sparkles,
   Trash2,
   User,
   FileText,
   Image as ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'react-hot-toast'

interface UserFormProps {
   initialData?: {
      name?: string
      phone?: string
      email?: string
      image?: string
      bio?: string
   } | null
}

const PRESET_AVATARS = [
   'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
   'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
   'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80',
   'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
]

export const UserForm: React.FC<UserFormProps> = ({ initialData }) => {
   const [name, setName] = useState('')
   const [phone, setPhone] = useState('')
   const [email, setEmail] = useState('')
   const [image, setImage] = useState('')
   const [bio, setBio] = useState('')
   const [loading, setLoading] = useState(false)
   const [savedSuccess, setSavedSuccess] = useState(false)
   const fileInputRef = useRef<HTMLInputElement>(null)

   // Populate form with initialData or localStorage
   useEffect(() => {
      const localName = typeof window !== 'undefined' ? localStorage.getItem('user_name') : ''
      const localPhone = typeof window !== 'undefined' ? localStorage.getItem('user_phone') : ''
      const localEmail = typeof window !== 'undefined' ? localStorage.getItem('user_email') : ''
      const localImage = typeof window !== 'undefined' ? localStorage.getItem('user_image') : ''
      const localBio = typeof window !== 'undefined' ? localStorage.getItem('user_bio') : ''

      setName(initialData?.name || localName || 'Fayozbek Yusubjonov')
      setPhone(initialData?.phone || localPhone || '+998 90 123 45 67')
      setEmail(initialData?.email || localEmail || 'fayozchekyusubhonov@gmail.com')
      setImage(
         initialData?.image ||
            localImage ||
            PRESET_AVATARS[0]
      )
      setBio(
         initialData?.bio ||
            localBio ||
            'Arenda platformasi faol a’zosi. Fotosessiya va sifatli texnika jihozlariga qiziqaman.'
      )
   }, [initialData])

   // Handle local file upload (converts to base64 for instant, lossless preview and storage)
   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      if (file.size > 5 * 1024 * 1024) {
         toast.error('Rasm hajmi 5MB dan oshmasligi kerak')
         return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
         const base64String = reader.result as string
         setImage(base64String)
         toast.success('Rasm yuklandi!')
      }
      reader.readAsDataURL(file)
   }

   const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      try {
         setLoading(true)
         setSavedSuccess(false)

         const res = await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
               name: name.trim(),
               phone: phone.trim(),
               image: image.trim(),
               bio: bio.trim(),
            }),
         })

         const data = await res.json()

         if (!res.ok) {
            throw new Error(data.error || 'Saqlashda xatolik yuz berdi')
         }

         // Update localStorage so the navbar updates instantly
         if (typeof window !== 'undefined') {
            localStorage.setItem('user_name', name.trim())
            localStorage.setItem('user_phone', phone.trim())
            localStorage.setItem('user_image', image.trim())
            localStorage.setItem('user_bio', bio.trim())
            localStorage.setItem('logged_in', 'true')
            window.dispatchEvent(new Event('auth-change'))
         }

         setSavedSuccess(true)
         toast.success('Profil ma’lumotlari muvaffaqiyatli saqlandi!')
         setTimeout(() => setSavedSuccess(false), 4000)
      } catch (error: any) {
         console.error('Save profile error:', error)
         toast.error(error?.message || 'Xatolik yuz berdi')
      } finally {
         setLoading(false)
      }
   }

   return (
      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
         {/* Success Banner */}
         {savedSuccess && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 p-3 text-xs text-emerald-800 dark:text-emerald-300 animate-in fade-in">
               <Check className="h-4 w-4 shrink-0 text-emerald-600" />
               <span className="font-medium">
                  Barcha ma’lumotlar (rasm, ism, telefon va bio) muvaffaqiyatli saqlandi!
               </span>
            </div>
         )}

         {/* 1. Profil Rasmi (Avatar) */}
         <div className="space-y-3">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
               <ImageIcon className="h-3.5 w-3.5 text-primary" />
               Profil Rasmi (Avatar)
            </Label>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl border bg-card">
               {/* Photo Preview */}
               <div className="relative group shrink-0">
                  <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-[#E3B04B] shadow-md bg-muted flex items-center justify-center">
                     {image ? (
                        <img
                           src={image}
                           alt="Avatar preview"
                           className="h-full w-full object-cover"
                        />
                     ) : (
                        <div className="h-full w-full flex items-center justify-center bg-primary/10 text-primary text-2xl font-bold">
                           {(name.charAt(0) || 'F').toUpperCase()}
                        </div>
                     )}
                  </div>

                  {/* Camera overlay trigger */}
                  <button
                     type="button"
                     onClick={() => fileInputRef.current?.click()}
                     title="Rasmni almashtirish"
                     className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-[#1A1A18] dark:bg-white text-white dark:text-[#1A1A18] flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer border-2 border-background"
                  >
                     <Camera className="h-3.5 w-3.5" />
                  </button>
               </div>

               {/* Hidden file input */}
               <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
               />

               {/* Controls */}
               <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                     <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs h-8 flex items-center gap-1.5 cursor-pointer"
                     >
                        <Camera className="h-3.5 w-3.5" />
                        Qurilmadan rasm yuklash
                     </Button>
                     {image && (
                        <Button
                           type="button"
                           size="sm"
                           variant="ghost"
                           onClick={() => setImage('')}
                           className="text-xs h-8 text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                        >
                           <Trash2 className="h-3.5 w-3.5 mr-1" />
                           O‘chirish
                        </Button>
                     )}
                  </div>

                  {/* Preset Avatars */}
                  <div className="pt-1">
                     <span className="text-[11px] text-muted-foreground block mb-1.5">
                        Yoki tayyor avatarlardan birini tanlang:
                     </span>
                     <div className="flex items-center gap-2">
                        {PRESET_AVATARS.map((preset, idx) => (
                           <button
                              key={idx}
                              type="button"
                              onClick={() => setImage(preset)}
                              className={`h-9 w-9 rounded-full overflow-hidden border-2 transition-all cursor-pointer hover:scale-105 ${
                                 image === preset
                                    ? 'border-[#E3B04B] ring-2 ring-[#E3B04B]/30'
                                    : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                           >
                              <img
                                 src={preset}
                                 alt={`Avatar ${idx + 1}`}
                                 className="h-full w-full object-cover"
                              />
                           </button>
                        ))}
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* 2. Ism va Familiya */}
         <div className="space-y-1.5">
            <Label htmlFor="user-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
               <User className="h-3.5 w-3.5 text-primary" />
               Ism va familiyangiz *
            </Label>
            <Input
               id="user-name"
               type="text"
               placeholder="Sardor Rustamov"
               value={name}
               onChange={(e) => setName(e.target.value)}
               disabled={loading}
               required
               className="h-10 text-xs sm:text-sm bg-background"
            />
         </div>

         {/* 3. Telefon Raqami */}
         <div className="space-y-1.5">
            <Label htmlFor="user-phone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
               <Phone className="h-3.5 w-3.5 text-primary" />
               Telefon raqamingiz *
            </Label>
            <Input
               id="user-phone"
               type="tel"
               placeholder="+998 90 123 45 67"
               value={phone}
               onChange={(e) => setPhone(e.target.value)}
               disabled={loading}
               required
               className="h-10 text-xs sm:text-sm bg-background font-mono"
            />
         </div>

         {/* 4. Elektron Pochta (Read-only / bog‘langan) */}
         <div className="space-y-1.5">
            <Label htmlFor="user-email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
               <Mail className="h-3.5 w-3.5 text-primary" />
               Elektron pochta (Email)
            </Label>
            <Input
               id="user-email"
               type="email"
               value={email}
               onChange={(e) => setEmail(e.target.value)}
               disabled={loading}
               className="h-10 text-xs sm:text-sm bg-background opacity-90"
            />
         </div>

         {/* 5. Bio (Haqida ma’lumot) */}
         <div className="space-y-1.5">
            <div className="flex items-center justify-between">
               <Label htmlFor="user-bio" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  Bio (O‘zingiz haqingizda)
               </Label>
               <span className="text-[11px] text-muted-foreground font-mono">
                  {bio.length}/300 ta belgi
               </span>
            </div>
            <Textarea
               id="user-bio"
               rows={4}
               maxLength={300}
               placeholder="O‘zingiz haqingizda qisqacha ma’lumot, arendaga oladigan sohangiz yoki afzalliklaringiz..."
               value={bio}
               onChange={(e) => setBio(e.target.value)}
               disabled={loading}
               className="text-xs sm:text-sm bg-background resize-none leading-relaxed"
            />
         </div>

         {/* Submit Button */}
         <div className="pt-2">
            <Button
               type="submit"
               disabled={loading || !name.trim() || !phone.trim()}
               className="w-full sm:w-auto min-w-[200px] h-11 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
               {loading ? (
                  <>
                     <Loader2 className="h-4 w-4 animate-spin" />
                     Saqlanmoqda...
                  </>
               ) : (
                  <>
                     <Sparkles className="h-4 w-4 text-[#E3B04B]" />
                     O‘zgarishlarni saqlash
                  </>
               )}
            </Button>
         </div>
      </form>
   )
}
