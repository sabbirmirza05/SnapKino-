'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { THEMES } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useStore } from './store-provider'

const NAV = [
  { href: '/#overview', label: 'Overview' },
  { href: '/#catalog', label: 'Catalog' },
  { href: '/#pool-rail', label: 'Pool Rail' },
  { href: '/#lookbook', label: 'Lookbook' },
  { href: '/track-order', label: 'Track Order' },
]

export function Navbar() {
  const { settings, count, hydrated, setBagOpen, theme, setTheme } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 print:hidden">
      <nav
        aria-label="Main"
        className="glass mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl border border-border/80 px-3 py-2 shadow-sm md:px-5"
      >
        <Link href="/" className="flex items-center gap-2" aria-label={`${settings.store_name} home`}>
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logo_url} alt="" className="h-8 w-auto max-w-32 object-contain" />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary font-heading text-sm font-bold text-primary-foreground">
              SK
            </span>
          )}
          <span className="font-heading text-lg font-bold tracking-tight">{settings.store_name}</span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <ThemeSwitcher theme={theme} onChange={setTheme} className="hidden sm:flex" />
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="relative flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span>Bag</span>
            <span
              className="flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground"
              aria-label={`${hydrated ? count : 0} items in bag`}
            >
              {hydrated ? count : 0}
            </span>
          </button>
          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-xl border border-border lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div id="mobile-nav" className="glass mx-auto mt-2 max-w-6xl rounded-2xl border border-border p-3 lg:hidden">
          <ul className="flex flex-col">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-secondary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 border-t border-border pt-3">
            <ThemeSwitcher theme={theme} onChange={setTheme} showLabel />
          </div>
        </div>
      ) : null}
    </header>
  )
}

function ThemeSwitcher({
  theme,
  onChange,
  className,
  showLabel,
}: {
  theme: string
  onChange: (t: (typeof THEMES)[number]['value']) => void
  className?: string
  showLabel?: boolean
}) {
  return (
    <div role="radiogroup" aria-label="Backdrop theme" className={cn('flex items-center gap-2', className)}>
      {showLabel ? <span className="text-sm text-muted-foreground">Backdrop</span> : null}
      <div className="flex items-center gap-1 rounded-xl border border-border bg-card/70 p-1">
        {THEMES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={theme === t.value}
            title={t.label}
            onClick={() => onChange(t.value)}
            className={cn(
              'flex size-7 items-center justify-center rounded-lg transition-all',
              theme === t.value ? 'ring-2 ring-primary' : 'opacity-70 hover:opacity-100',
            )}
          >
            <span className="size-4 rounded-full border border-foreground/10" style={{ backgroundColor: t.swatch }} />
            <span className="sr-only">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
