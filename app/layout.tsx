import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { DM_Sans, Space_Grotesk } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { getSettings } from '@/lib/data'
import './globals.css'

const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' })

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  const name = settings.store_name || 'SnapKino'
  return {
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
    title: { default: `${name} — Clothing for Bangladesh`, template: `%s | ${name}` },
    description:
      settings.tagline ||
      'Linen shirts, boxy tees, overshirts and panjabi designed in Dhaka. Pay with bKash, Nagad or cash on delivery.',
    icons: settings.favicon_url ? { icon: settings.favicon_url } : { icon: '/icon.svg' },
    openGraph: { siteName: name, type: 'website', locale: 'en_BD' },
  }
}

export const viewport: Viewport = {
  themeColor: '#0b5c66',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSettings()
  const defaultTheme = settings.default_theme ?? 'cyan'

  return (
    <html
      lang="en"
      data-theme={defaultTheme}
      suppressHydrationWarning
      className={`${body.variable} ${display.variable} bg-background`}
    >
      <head>
        <script
          // Applies a visitor's saved backdrop before paint to avoid a theme flash.
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('sk-theme');if(t==='cyan'||t==='sand'||t==='sky')document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">
        {children}
        <Toaster position="top-center" richColors />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
