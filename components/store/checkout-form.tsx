'use client'

import Link from 'next/link'
import { useMemo, useState, useTransition } from 'react'
import useSWR from 'swr'
import { AlertTriangle, CheckCircle2, Loader2, Tag } from 'lucide-react'
import { placeOrderAction, quoteAction } from '@/app/(store)/checkout/actions'
import { BD_DISTRICTS } from '@/lib/districts'
import { formatBDT } from '@/lib/format'
import type { PaymentMethod, Receipt, Zone } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FreeDeliveryBar } from './free-delivery-bar'
import { ReceiptCard } from './receipt'
import { useStore } from './store-provider'

type Fees = { inside: number; outside: number; threshold: number }

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive'

export function CheckoutForm({ methods, fees, storeName }: { methods: PaymentMethod[]; fees: Fees; storeName: string }) {
  const { items, hydrated, clear, removeItem } = useStore()
  const [zone, setZone] = useState<Zone>('inside_dhaka')
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState('')
  const [method, setMethod] = useState(methods[0]?.code ?? 'cod')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [pending, startTransition] = useTransition()

  const lines = useMemo(
    () => items.map((i) => ({ product_id: i.productId, size: i.size, color: i.color, quantity: i.quantity })),
    [items],
  )

  const { data: quote, isLoading: quoting } = useSWR(
    hydrated && lines.length ? ['quote', JSON.stringify(lines), zone, coupon] : null,
    () => quoteAction({ items: lines, zone, coupon }),
    { keepPreviousData: true, revalidateOnFocus: false },
  )

  const selected = methods.find((m) => m.code === method)
  const localSubtotal = items.reduce((n, i) => n + i.price * i.quantity, 0)
  const subtotal = quote?.subtotal ?? localSubtotal
  const discount = quote?.discount ?? 0
  const shipping = quote?.shipping_fee ?? (zone === 'inside_dhaka' ? fees.inside : fees.outside)
  const total = quote?.total ?? subtotal + shipping
  const unavailable = quote?.lines.filter((l) => !l.ok) ?? []

  if (receipt) {
    return (
      <div className="mx-auto mt-8 flex max-w-2xl flex-col gap-6">
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5 print:hidden">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-heading text-lg font-bold">Thank you, your order is placed.</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Save your Order ID <span className="font-mono font-semibold text-foreground">{receipt.order_code}</span>.{' '}
              {receipt.payment_method === 'cod'
                ? 'We will call you to confirm before dispatch.'
                : 'We will verify your TrxID shortly.'}
            </p>
            <Link
              href={`/track-order?code=${encodeURIComponent(receipt.order_code)}`}
              className="mt-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Track this order
            </Link>
          </div>
        </div>
        <ReceiptCard receipt={receipt} storeName={storeName} />
      </div>
    )
  }

  if (hydrated && items.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-8">
        <p className="font-heading text-xl font-semibold">Your bag is empty</p>
        <Link href="/#catalog" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
          Browse the collection
        </Link>
      </div>
    )
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '')
    setFormError(null)
    setErrors({})

    startTransition(async () => {
      const result = await placeOrderAction({
        idempotency_key: idempotencyKey,
        items: lines,
        zone,
        coupon_code: quote?.coupon?.status === 'applied' ? coupon : '',
        customer_name: get('customer_name'),
        phone: get('phone').replace(/[\s-]/g, '').replace(/^\+?88/, ''),
        district: get('district'),
        thana: get('thana'),
        address: get('address'),
        note: get('note'),
        payment_method: method,
        sender_number: get('sender_number').replace(/[\s-]/g, '').replace(/^\+?88/, ''),
        trx_id: get('trx_id'),
      })
      if (!result.ok) {
        setFormError(result.error)
        setErrors(result.fieldErrors ?? {})
        if (!result.fieldErrors) setIdempotencyKey(crypto.randomUUID())
        return
      }
      clear()
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl
        return
      }
      setReceipt(result.receipt)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_400px]">
      <div className="flex flex-col gap-6">
        <Panel title="Delivery details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="customer_name" error={errors.customer_name}>
              <input id="customer_name" name="customer_name" autoComplete="name" required maxLength={80} className={inputClass} aria-invalid={!!errors.customer_name} />
            </Field>
            <Field label="Phone (01XXXXXXXXX)" name="phone" error={errors.phone}>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="01XXXXXXXXX"
                required
                maxLength={14}
                className={inputClass}
                aria-invalid={!!errors.phone}
              />
            </Field>
            <Field label="District" name="district" error={errors.district}>
              <select
                id="district"
                name="district"
                required
                defaultValue=""
                className={inputClass}
                aria-invalid={!!errors.district}
                onChange={(e) => setZone(e.target.value === 'Dhaka' ? 'inside_dhaka' : 'outside_dhaka')}
              >
                <option value="" disabled>
                  Select district
                </option>
                {BD_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Thana / Upazila" name="thana" error={errors.thana}>
              <input id="thana" name="thana" required maxLength={60} className={inputClass} aria-invalid={!!errors.thana} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Full address" name="address" error={errors.address}>
                <textarea
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  required
                  maxLength={300}
                  rows={2}
                  placeholder="House, road, area"
                  className={cn(inputClass, 'h-auto py-2.5')}
                  aria-invalid={!!errors.address}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Delivery note (optional)" name="note" error={errors.note}>
                <input id="note" name="note" maxLength={300} placeholder="e.g. Call before arriving" className={inputClass} />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Shipping zone">
          <div role="radiogroup" aria-label="Shipping zone" className="grid gap-3 sm:grid-cols-2">
            {(
              [
                { value: 'inside_dhaka', label: 'Inside Dhaka', fee: fees.inside, eta: '1–2 days' },
                { value: 'outside_dhaka', label: 'Outside Dhaka', fee: fees.outside, eta: '2–4 days' },
              ] as const
            ).map((z) => (
              <OptionCard key={z.value} name="zone" checked={zone === z.value} onSelect={() => setZone(z.value)}>
                <span className="font-semibold">{z.label}</span>
                <span className="text-sm text-muted-foreground">
                  {formatBDT(z.fee)} · {z.eta}
                </span>
              </OptionCard>
            ))}
          </div>
        </Panel>

        <Panel title="Payment">
          {methods.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payment methods are available right now.</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
                {methods.map((m) => (
                  <OptionCard key={m.code} name="payment" checked={method === m.code} onSelect={() => setMethod(m.code)}>
                    <span className="font-semibold">{m.label}</span>
                    <span className="text-sm text-muted-foreground">
                      {m.code === 'cod' ? 'Pay when it arrives' : m.code === 'card' ? 'Visa / Mastercard' : 'Send Money + TrxID'}
                    </span>
                  </OptionCard>
                ))}
              </div>

              {selected?.requires_trx ? (
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-secondary/50 p-4">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-muted-foreground">
                      Send <strong className="text-foreground">{formatBDT(total)}</strong> to this {selected.label}{' '}
                      {selected.account_type ? `(${selected.account_type})` : ''} number:
                    </p>
                    <p className="font-mono text-2xl font-bold tracking-wider">{selected.account_number}</p>
                    {selected.instructions ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">{selected.instructions}</p>
                    ) : null}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={`Your ${selected.label} number`} name="sender_number" error={errors.sender_number}>
                      <input
                        id="sender_number"
                        name="sender_number"
                        type="tel"
                        inputMode="numeric"
                        placeholder="01XXXXXXXXX"
                        maxLength={14}
                        className={inputClass}
                        aria-invalid={!!errors.sender_number}
                      />
                    </Field>
                    <Field label="Transaction ID (TrxID)" name="trx_id" error={errors.trx_id}>
                      <input
                        id="trx_id"
                        name="trx_id"
                        autoCapitalize="characters"
                        autoComplete="off"
                        maxLength={20}
                        placeholder="e.g. 9BG4XK2LPQ"
                        className={cn(inputClass, 'font-mono uppercase')}
                        aria-invalid={!!errors.trx_id}
                      />
                    </Field>
                  </div>
                </div>
              ) : selected ? (
                <p className="rounded-2xl border border-border bg-secondary/50 p-4 text-sm leading-relaxed text-muted-foreground">
                  {selected.instructions}
                </p>
              ) : null}
            </div>
          )}
        </Panel>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <Panel title="Order summary">
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const bad = unavailable.find((l) => l.product_id === item.productId && l.size === item.size)
              return (
                <li key={item.key} className="flex gap-3">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="size-14 shrink-0 rounded-lg bg-secondary object-cover" />
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{item.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.size} · Qty {item.quantity}
                    </span>
                    {bad ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                        <AlertTriangle className="size-3" aria-hidden="true" />
                        {bad.available > 0 ? `Only ${bad.available} left` : 'Out of stock'}
                        <button type="button" onClick={() => removeItem(item.key)} className="underline">
                          Remove
                        </button>
                      </span>
                    ) : null}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatBDT(item.price * item.quantity)}</span>
                </li>
              )
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor="coupon" className="flex items-center gap-1.5 text-sm font-medium">
              <Tag className="size-4" aria-hidden="true" />
              Coupon code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                    e.preventDefault()
                    setCoupon(couponInput.trim())
                  }
                }}
                maxLength={32}
                placeholder="WELCOME10"
                className={cn(inputClass, 'font-mono uppercase')}
              />
              <button
                type="button"
                onClick={() => setCoupon(couponInput.trim())}
                className="h-11 shrink-0 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-secondary"
              >
                Apply
              </button>
            </div>
            {quote?.coupon ? (
              <p
                className={cn(
                  'text-sm',
                  quote.coupon.status === 'applied' ? 'text-success' : 'text-destructive',
                )}
                role="status"
              >
                {quote.coupon.status === 'applied'
                  ? `${quote.coupon.code} applied — you save ${formatBDT(discount)}`
                  : quote.coupon.status === 'min_not_met'
                    ? `Spend ${formatBDT(quote.coupon.min_subtotal ?? 0)} to use this code`
                    : 'This code is invalid or expired'}
              </p>
            ) : null}
          </div>

          <div className="mt-4">
            <FreeDeliveryBar amount={subtotal - discount} threshold={quote?.free_delivery_threshold ?? fees.threshold} />
          </div>

          <dl className="mt-4 flex flex-col gap-2 border-t border-border pt-4 text-sm">
            <Row label="Subtotal" value={formatBDT(subtotal)} />
            {discount > 0 ? <Row label="Discount" value={`-${formatBDT(discount)}`} /> : null}
            <Row label="Delivery" value={shipping > 0 ? formatBDT(shipping) : 'Free'} />
            <div className="flex items-center justify-between pt-1 font-heading text-xl font-bold">
              <dt>Total</dt>
              <dd className="flex items-center gap-2 tabular-nums">
                {quoting ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Updating" /> : null}
                {formatBDT(total)}
              </dd>
            </div>
          </dl>

          {formError ? (
            <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending || !hydrated || methods.length === 0 || unavailable.length > 0}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? 'Placing order…' : `Place order · ${formatBDT(total)}`}
          </button>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            By placing this order you agree to our{' '}
            <Link href="/policies/terms" className="underline">
              terms
            </Link>{' '}
            and{' '}
            <Link href="/policies/returns" className="underline">
              return policy
            </Link>
            .
          </p>
        </Panel>
      </aside>
    </form>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-3xl border border-border/80 p-5 md:p-6">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function OptionCard({
  name,
  checked,
  onSelect,
  children,
}: {
  name: string
  checked: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        checked ? 'border-primary' : 'border-border hover:border-accent',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="mt-1 accent-[var(--primary)]" />
      <span className="flex flex-col gap-0.5">{children}</span>
    </label>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}
