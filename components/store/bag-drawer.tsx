'use client'

import Link from 'next/link'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { formatBDT } from '@/lib/format'
import { NativeDialog } from './native-dialog'
import { useStore } from './store-provider'
import { FreeDeliveryBar } from './free-delivery-bar'

export function BagDrawer() {
  const { bagOpen, setBagOpen, items, subtotal, setQuantity, removeItem, settings } = useStore()

  return (
    <NativeDialog open={bagOpen} onClose={() => setBagOpen(false)} title="Your bag" variant="drawer">
      <div className="flex items-center gap-2 border-b border-border px-5 py-4 pr-14">
        <ShoppingBag className="size-5 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-bold">Your Bag</h2>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="font-heading text-lg font-semibold">Your bag is empty</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Pick a garment from the rail to get started.
          </p>
          <button
            type="button"
            onClick={() => setBagOpen(false)}
            className="mt-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Continue shopping
          </button>
        </div>
      ) : (
        <>
          <div className="px-5 pt-4">
            <FreeDeliveryBar amount={subtotal} threshold={settings.free_delivery_threshold} />
          </div>
          <ul className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 rounded-xl border border-border bg-background/60 p-3">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt="" className="size-20 shrink-0 rounded-lg bg-secondary object-cover" />
                ) : (
                  <div className="size-20 shrink-0 rounded-lg bg-secondary" />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Size {item.size}
                    {item.color ? ` · ${item.color}` : ''}
                  </p>
                  <div className="mt-auto flex items-center justify-between">
                    <QtyStepper
                      value={item.quantity}
                      onChange={(q) => setQuantity(item.key, q)}
                      label={item.name}
                    />
                    <span className="font-semibold">{formatBDT(item.price * item.quantity)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  className="self-start rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  <span className="sr-only">Remove {item.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 border-t border-border px-5 py-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-heading text-xl font-bold">{formatBDT(subtotal)}</span>
            </div>
            <p className="text-xs text-muted-foreground">Delivery and coupons are calculated at checkout.</p>
            <Link
              href="/checkout"
              onClick={() => setBagOpen(false)}
              className="flex h-12 items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Checkout
            </Link>
          </div>
        </>
      )}
    </NativeDialog>
  )
}

export function QtyStepper({
  value,
  onChange,
  max = 10,
  label,
}: {
  value: number
  onChange: (v: number) => void
  max?: number
  label: string
}) {
  return (
    <div className="flex items-center rounded-lg border border-border bg-card" role="group" aria-label={`Quantity for ${label}`}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className="flex size-8 items-center justify-center disabled:opacity-40"
      >
        <Minus className="size-3.5" aria-hidden="true" />
        <span className="sr-only">Decrease</span>
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        className="flex size-8 items-center justify-center disabled:opacity-40"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        <span className="sr-only">Increase</span>
      </button>
    </div>
  )
}
