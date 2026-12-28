'use client'
import { useState } from 'react'
import { ReceiptCard } from '@/components/store/receipt'
import { ORDER_STATUSES, ORDER_STATUS_LABEL, type Receipt } from '@/lib/types'
import { track } from './actions'
export function TrackForm({ code, storeName }: { code: string; storeName: string }) {
  const [r, setR] = useState<Receipt | null>(null)
  const [msg, setMsg] = useState('')
  const input = 'rounded-xl border border-border bg-card p-3'
  async function submit(f: FormData) {
    setMsg('')
    const res = await track(String(f.get('code')), String(f.get('phone'))).catch(() => null)
    setR(res)
    if (!res) setMsg('No order found. Check your Order ID and phone number.')
  }
  const steps = ORDER_STATUSES.filter((s) => s !== 'cancelled')
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="font-heading text-3xl font-bold print:hidden">Track your order</h1>
      <form action={submit} className="flex flex-col gap-3 print:hidden">
        <input name="code" required defaultValue={code} placeholder="Order ID" className={input} />
        <input name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" className={input} />
        <button className="rounded-xl bg-primary p-3 font-semibold text-primary-foreground">Track order</button>
      </form>
      <p role="status">{msg}</p>
      {r && (
        <>
          {r.status === 'cancelled' ? <p>This order was cancelled.</p> : (
            <ol className="flex flex-col gap-2 print:hidden">
              {steps.map((s, i) => (
                <li key={s} className={i <= steps.indexOf(r.status as (typeof steps)[number]) ? 'font-semibold' : 'opacity-40'}>
                  {i <= steps.indexOf(r.status as (typeof steps)[number]) ? '●' : '○'} {ORDER_STATUS_LABEL[s]}
                </li>
              ))}
            </ol>
          )}
          {(r.tracking_id || r.tracking_note) && <p>{[r.courier_name, r.tracking_id, r.tracking_note].filter(Boolean).join(', ')}</p>}
          <ReceiptCard receipt={r} storeName={storeName} />
        </>
      )}
    </div>
  )
}
