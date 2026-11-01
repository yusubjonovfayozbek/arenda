import { Separator } from '@/components/native/separator'
import config from '@/config/site'
import { InstagramIcon, TwitterIcon, Send } from 'lucide-react'
import Link from 'next/link'

const data = [
   {
      label: 'HUQUQIY',
      links: [
         {
            label: 'Maxfiylik siyosati',
            url: '/privacy',
         },
         {
            label: 'Arenda shartlari',
            url: '/privacy',
         },
      ],
   },
   {
      label: 'MANBALAR',
      links: [
         {
            label: 'Arenda katalogi',
            url: '/products',
         },
         {
            label: 'Arenda jadvali',
            url: '/rentals',
         },
         {
            label: 'Foydali maqolalar',
            url: '/blog',
         },
      ],
   },
   {
      label: 'BOG‘LANISH',
      links: [
         {
            label: 'Telegram',
            url: 'https://t.me',
         },
         {
            label: 'Yordam va Savollar',
            url: '/contact',
         },
      ],
   },
]

export default function Footer() {
   return (
      <footer className="w-full mt-12">
         <Separator className="my-8" />
         <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-10 flex flex-col md:flex-row justify-between gap-8">
            <Trademark />
            <Links />
         </div>
         <Separator className="mt-8 mb-6" />
         <Socials />
      </footer>
   )
}

function Links() {
   return (
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-6 text-left md:text-end">
         {data.map(({ label, links }) => (
            <div key={label}>
               <h2 className="mb-3 text-xs font-bold tracking-wider uppercase text-foreground">{label}</h2>
               <ul className="block space-y-1.5">
                  {links.map(({ label, url }) => (
                     <li key={label}>
                        <Link
                           href={url}
                           className="text-xs transition duration-200 text-muted-foreground hover:text-foreground"
                        >
                           {label}
                        </Link>
                     </li>
                  ))}
               </ul>
            </div>
         ))}
      </div>
   )
}

function Trademark() {
   return (
      <div className="mb-6 md:mb-0">
         <span className="flex flex-col">
            <h2 className="whitespace-nowrap text-sm font-bold uppercase text-primary">
               {config.name}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground max-w-xs">
               O‘zbekistonda qulay, ishonchli va xavfsiz arenda xizmatlari.
            </p>
            <span className="mt-3 text-xs text-muted-foreground">
               © {new Date().getFullYear()} {config.name}. Barcha huquqlar himoyalangan.
            </span>
         </span>
      </div>
   )
}

function Socials() {
   return (
      <div className="mb-6 flex justify-center space-x-6 text-muted-foreground">
         <a
            href="https://t.me"
            target="_blank"
            rel="noreferrer"
            className="hover:text-primary transition-colors"
         >
            <Send className="h-4 w-4" />
            <span className="sr-only">Telegram</span>
         </a>
         <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="hover:text-primary transition-colors"
         >
            <InstagramIcon className="h-4 w-4" />
            <span className="sr-only">Instagram</span>
         </a>
         <a
            href="https://twitter.com"
            target="_blank"
            rel="noreferrer"
            className="hover:text-primary transition-colors"
         >
            <TwitterIcon className="h-4 w-4" />
            <span className="sr-only">Twitter</span>
         </a>
      </div>
   )
}
