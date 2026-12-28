import Link from 'next/link'
import type { StoreSettings } from '@/lib/types'

function external(url: string) {
  return url.startsWith('https://') ? url : null
}

export function Footer({ settings }: { settings: StoreSettings }) {
  const socials = [
    { label: 'Facebook', href: external(settings.facebook_url) },
    { label: 'Instagram', href: external(settings.instagram_url) },
    { label: 'TikTok', href: external(settings.tiktok_url) },
  ].filter((s) => s.href)

  return (
    <footer className="border-t border-border bg-card/80 px-3 py-12 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4">
        <div className="flex flex-col gap-2 md:col-span-2">
          <p className="font-heading text-xl font-bold">{settings.store_name}</p>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{settings.tagline}</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Support</p>
          {settings.support_phone ? (
            <a href={`tel:${settings.support_phone}`} className="text-muted-foreground hover:text-foreground">
              {settings.support_phone}
            </a>
          ) : null}
          {settings.support_email ? (
            <a href={`mailto:${settings.support_email}`} className="text-muted-foreground hover:text-foreground">
              {settings.support_email}
            </a>
          ) : null}
          <Link href="/track-order" className="text-muted-foreground hover:text-foreground">
            Track your order
          </Link>
          {socials.map((s) => (
            <a key={s.label} href={s.href!} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
              {s.label}
            </a>
          ))}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Policies</p>
          <Link href="/policies/returns" className="text-muted-foreground hover:text-foreground">
            Return &amp; Refund
          </Link>
          <Link href="/policies/privacy" className="text-muted-foreground hover:text-foreground">
            Privacy
          </Link>
          <Link href="/policies/terms" className="text-muted-foreground hover:text-foreground">
            Terms
          </Link>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-6xl text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} {settings.store_name}. Prices in BDT (৳).
      </p>
    </footer>
  )
}
