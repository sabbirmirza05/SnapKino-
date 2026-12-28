'use client'

import { useMemo, useState } from 'react'
import { formatBDT } from '@/lib/format'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useStore } from './store-provider'

export function CollectionGrid({ products }: { products: Product[] }) {
  const { openQuickView } = useStore()
  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map((p) => p.category)))], [products])
  const [category, setCategory] = useState('All')
  const visible = category === 'All' ? products : products.filter((p) => p.category === category)

  return (
    <section id="catalog" aria-labelledby="catalog-heading" className="scroll-mt-24 px-3 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Catalog</p>
            <h2 id="catalog-heading" className="text-balance text-3xl font-bold tracking-tight md:text-5xl">
              The Pool Rail Collection
            </h2>
          </div>
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                  category === c
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card hover:bg-secondary',
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="text-muted-foreground">No garments in this category yet.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3">
            {visible.map((p) => {
              const soldOut = Object.values(p.stock).every((s) => s <= 0)
              const onSale = p.compare_at_price && p.compare_at_price > p.price
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => openQuickView(p)}
                    className="group flex w-full flex-col gap-3 text-left focus-visible:outline-none"
                  >
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-card group-focus-visible:ring-4 group-focus-visible:ring-ring">
                      {p.front_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.front_image}
                          alt={p.name}
                          loading="lazy"
                          className="absolute inset-0 size-full object-cover transition-opacity duration-500 group-hover:opacity-0"
                        />
                      ) : null}
                      {p.back_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.back_image}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                        />
                      ) : null}
                      <span className="absolute left-3 top-3 flex gap-1.5">
                        {soldOut ? (
                          <span className="rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background">
                            Sold out
                          </span>
                        ) : onSale ? (
                          <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                            Sale
                          </span>
                        ) : null}
                      </span>
                      <span className="glass absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-center rounded-xl py-2.5 text-sm font-semibold opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        Quick view
                      </span>
                    </span>
                    <span className="flex flex-col gap-0.5 px-1">
                      <span className="text-xs text-muted-foreground">{p.category}</span>
                      <span className="font-heading font-semibold leading-snug">{p.name}</span>
                      <span className="flex items-baseline gap-2">
                        <span className="font-semibold">{formatBDT(p.price)}</span>
                        {onSale ? (
                          <span className="text-sm text-muted-foreground line-through">
                            {formatBDT(p.compare_at_price!)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
