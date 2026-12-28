'use client'

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye } from 'lucide-react'
import { formatBDT } from '@/lib/format'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useStore } from './store-provider'

export function GarmentRail({ products, tagline }: { products: Product[]; tagline: string }) {
  const { openQuickView } = useStore()
  const [active, setActive] = useState(0)
  const [swaying, setSwaying] = useState<number | null>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  if (products.length === 0) return null
  const current = products[active]

  function go(delta: number) {
    const next = (active + delta + products.length) % products.length
    setActive(next)
    setSwaying(next)
    itemRefs.current[next]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }

  return (
    <section id="pool-rail" aria-labelledby="rail-heading" className="scroll-mt-24 px-3 pt-8 md:pt-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-xl flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">The Pool Rail</p>
            <h1 id="rail-heading" className="text-balance text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Pull a garment off the rail.
            </h1>
            <p className="text-pretty leading-relaxed text-muted-foreground">{tagline}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              className="flex size-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-colors hover:bg-secondary"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
              <span className="sr-only">Previous garment</span>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="flex size-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-colors hover:bg-secondary"
            >
              <ArrowRight className="size-5" aria-hidden="true" />
              <span className="sr-only">Next garment</span>
            </button>
          </div>
        </div>

        <div className="glass relative overflow-hidden rounded-3xl border border-border/80 shadow-sm">
          {/* the chrome rail */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-8 h-2.5 bg-gradient-to-b from-foreground/25 via-foreground/10 to-foreground/30 shadow-[0_2px_6px_rgb(0_0_0/0.15)]"
          />
          <ul
            className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-6 pt-5 [scrollbar-width:none] md:gap-8 md:px-10"
            aria-label="Garments on the rail"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                go(1)
                itemRefs.current[(active + 1) % products.length]?.focus()
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                go(-1)
                itemRefs.current[(active - 1 + products.length) % products.length]?.focus()
              }
            }}
          >
            {products.map((p, i) => {
              const soldOut = Object.values(p.stock).every((s) => s <= 0)
              return (
                <li key={p.id} className="shrink-0 snap-center">
                  <button
                    ref={(el) => {
                      itemRefs.current[i] = el
                    }}
                    type="button"
                    tabIndex={i === active ? 0 : -1}
                    onClick={() => {
                      setActive(i)
                      openQuickView(p)
                    }}
                    onMouseEnter={() => setSwaying(i)}
                    onAnimationEnd={() => setSwaying(null)}
                    className={cn(
                      'group flex w-40 flex-col items-center text-left outline-none md:w-52',
                      swaying === i && 'animate-sway',
                    )}
                    aria-label={`Quick view ${p.name}, ${formatBDT(p.price)}`}
                  >
                    {/* hanger */}
                    <span aria-hidden="true" className="flex flex-col items-center">
                      <span className="h-5 w-4 rounded-t-full border-2 border-b-0 border-foreground/60" />
                      <span className="h-0.5 w-28 rounded-full bg-foreground/60 md:w-36" />
                    </span>
                    <span
                      className={cn(
                        'relative mt-1 block aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 bg-card transition-all duration-300',
                        i === active
                          ? 'border-primary shadow-[0_18px_40px_-12px_var(--glow)]'
                          : 'border-transparent group-hover:-translate-y-1',
                        'group-focus-visible:ring-4 group-focus-visible:ring-ring',
                      )}
                    >
                      {p.front_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.front_image}
                          alt=""
                          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : null}
                      {soldOut ? (
                        <span className="absolute left-2 top-2 rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
                          Sold out
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-3 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground shadow-sm">
                      {formatBDT(p.price)}
                    </span>
                    <span className="mt-1.5 line-clamp-1 text-center text-sm font-medium">{p.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-col gap-3 border-t border-border/80 bg-card/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
            <div className="flex min-w-0 flex-col" aria-live="polite">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                {active + 1} / {products.length} · {current.category}
              </span>
              <span className="truncate font-heading text-lg font-semibold">{current.name}</span>
            </div>
            <button
              type="button"
              onClick={() => openQuickView(current)}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Eye className="size-4" aria-hidden="true" />
              Quick view
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
