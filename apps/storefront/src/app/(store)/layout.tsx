import Footer from '@/components/native/Footer'
import Header from '@/components/native/nav/parent'

export const dynamic = 'force-dynamic'

export default function DashboardLayout({
   children,
}: {
   children: React.ReactNode
}) {
   return (
      <div className="min-h-screen flex flex-col justify-between">
         <Header />
         <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 md:px-8 lg:px-10 pb-20 md:pb-8">
            {children}
         </main>
         <Footer />
      </div>
   )
}
