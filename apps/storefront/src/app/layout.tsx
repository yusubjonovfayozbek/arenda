import { ModalProvider } from '@/providers/modal-provider'
import { ThemeProvider } from '@/providers/theme-provider'
import { ToastProvider } from '@/providers/toast-provider'
import { Inter } from 'next/font/google'

import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
   title: 'Arenda Platformasi',
   description:
      'Onlayn arenda va ijara platformasi: buyumlarni qulay muddatga bron qilish, zalog nazorati va arenda jadvali.',
   keywords: ['Arenda', 'Ijara', 'Rentals', 'Buyumlar arendasi'],
   authors: [{ name: 'Arenda' }],
   creator: 'Arenda',
   publisher: 'Arenda',
}

export default async function RootLayout({
   children,
}: {
   children: React.ReactNode
}) {
   return (
      <html lang="uz" suppressHydrationWarning>
         <body className={inter.className}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
               <ToastProvider />
               <ModalProvider />
               {children}
            </ThemeProvider>
         </body>
      </html>
   )
}
