'use client'

import { useState } from 'react'
import { Lock, Ruler } from 'lucide-react'
import { toast } from 'sonner'
import { formatBDT } from '@/lib/format'
import { SIZES, type Product, type Size } from '@/lib/types'
import { cn } from '@/lib/utils'
import { NativeDialog } from './native-dialog'
import { QtyStepper } from './bag-drawer'
import { MAX_QTY_PER_LINE, useStore } from './store-provider'

export function QuickView() {
  const { quickView, closeQuickView } = useStore()
  return (
    <NativeDialog open={quickView !== null} onClose={closeQuickView} title={quickView?.name ?? 'Quick view'}>
      {quickView ? <QuickViewBody key={quickView.id} product={quickView} /> : null}
    </NativeDialog>
  )
}

function QuickViewBody({ product }: { product: Product }) {
  const { addItem, closeQuickView, setBagOpen, settings } = useStore()
  const [side, setSide] = useState<'front' | 'back'>('front')
  const firstInStock = SIZES.find((s) => product.stock[s] > 0) ?? null
  const [size, setSize] = useState<Size | null>(firstInStock)
  const [color, setColor] = useState(product.colors[0]?.name ?? '')
  const [qty, setQty] = useState(1)
  const [showGuide, setShowGuide] = useState(false)

  const available = size ? product.stock[size] : 0
  const maxQty = Math.max(1, Math.min(MAX_QTY_PER_LINE, available))
  const guide = product.size_guide?.length ? product.size_guide : settings.size_guide
  const image = side === 'back' && product.back_image ? product.back_image : product.front_image

  function add() {
    if (!size || available <= 0) return
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.front_image,
      size,
      color,
      price: product.price,
      quantity: Math.min(qty, maxQty),
    })
    toast.success(`${product.name} (${size}) added to bag`)
    closeQuickView()
    setBagOpen(true)
  }

  return (
    <div className="grid max-h-[92dvh] overflow-y-auto md:grid-cols-2">
      <div className="relative bg-secondary">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={`${product.name} — ${side} view`}
            className="aspect-[4/5] w-full object-cover md:aspect-auto md:h-full"
          />
        ) : (
          <div className="aspect-[4/5] w-full" />
        )}
        <div
          role="radiogroup"
          aria-label="Garment side"
          className="glass absolute bottom-4 left-1/2 flex -translate-x-1/2 rounded-full border border-border p-1"
        >
          {(['front', 'back'] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={side === s}
              disabled={s === 'back' && !product.back_image}
              onClick={() => setSide(s)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors disabled:opacity-40',
                side === s ? 'bg-primary text-primary-foreground' : 'text-foreground',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6 md:p-8">
        <div className="flex flex-col gap-2 pr-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{product.category}</p>
          <h2 className="text-balance text-2xl font-bold leading-tight md:text-3xl">{product.name}</h2>
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-2xl font-bold">{formatBDT(product.price)}</span>
            {product.compare_at_price && product.compare_at_price > product.price ? (
              <span className="text-muted-foreground line-through">{formatBDT(product.compare_at_price)}</span>
            ) : null}
          </div>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        </div>

        {product.fit_notes ? (
          <div className="rounded-xl bg-secondary/70 p-3 text-sm leading-relaxed">
            <span className="font-semibold">Fit notes: </span>
            {product.fit_notes}
          </div>
        ) : null}

        {product.colors.length > 0 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">
              Colour: <span className="font-normal text-muted-foreground">{color}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <label key={c.name} className="cursor-pointer">
                  <input
                    type="radio"
                    name="color"
                    value={c.name}
                    checked={color === c.name}
                    onChange={() => setColor(c.name)}
                    className="peer sr-only"
                  />
                  <span
                    className="block size-9 rounded-full border-2 border-border shadow-inner transition-all peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-2 peer-checked:ring-offset-card peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="sr-only">{c.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <legend className="text-sm font-semibold">Size</legend>
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-expanded={showGuide}
              className="flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <Ruler className="size-4" aria-hidden="true" />
              Size guide
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {SIZES.map((s) => {
              const out = product.stock[s] <= 0
              return (
                <label key={s} className={cn(out ? 'cursor-not-allowed' : 'cursor-pointer')}>
                  <input
                    type="radio"
                    name="size"
                    value={s}
                    disabled={out}
                    checked={size === s}
                    onChange={() => {
                      setSize(s)
                      setQty(1)
                    }}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      'flex h-14 flex-col items-center justify-center rounded-xl border-2 border-border text-sm font-bold transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                      out && 'bg-muted text-muted-foreground line-through decoration-2',
                    )}
                  >
                    {s}
                    {out ? (
                      <span className="flex items-center gap-0.5 text-[10px] font-medium no-underline">
                        <Lock className="size-2.5" aria-hidden="true" /> Out of Stock
                      </span>
                    ) : product.stock[s] <= 3 ? (
                      <span className="text-[10px] font-medium">{product.stock[s]} left</span>
                    ) : null}
                  </span>
                </label>
              )
            })}
          </div>
          {showGuide && guide.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <caption className="sr-only">Size guide in inches</caption>
                <thead className="bg-secondary text-left">
                  <tr>
                    <th scope="col" className="px-3 py-2">Size</th>
                    <th scope="col" className="px-3 py-2">Chest</th>
                    <th scope="col" className="px-3 py-2">Length</th>
                    <th scope="col" className="px-3 py-2">Shoulder</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.map((row) => (
                    <tr key={row.size} className="border-t border-border">
                      <th scope="row" className="px-3 py-2 text-left">{row.size}</th>
                      <td className="px-3 py-2">{row.chest}&quot;</td>
                      <td className="px-3 py-2">{row.length}&quot;</td>
                      <td className="px-3 py-2">{row.shoulder}&quot;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </fieldset>

        <div className="mt-auto flex items-center gap-3">
          <QtyStepper value={qty} onChange={setQty} max={maxQty} label={product.name} />
          <button
            type="button"
            onClick={add}
            disabled={!size || available <= 0}
            className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!size || available <= 0 ? 'Out of Stock' : `Add to Bag · ${formatBDT(product.price * qty)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
