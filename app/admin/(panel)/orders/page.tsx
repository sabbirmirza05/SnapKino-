import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/auth'
import { formatBDT, formatDate } from '@/lib/format'
import { ORDER_STATUSES, PAYMENT_STATUSES, type AdminOrder } from '@/lib/types'
import { Copy } from './copy'
async function update(id: string, f: FormData) {
  'use server'
  const { supabase } = await requireStaff()
  const pay = String(f.get('pay') ?? '')
  const status = String(f.get('status') ?? '')
  const results = []
  if (pay !== f.get('old_pay')) results.push(await supabase.rpc('admin_set_payment_status', { p_order_id: id, p_payment_status: pay }))
  if (status !== f.get('old_status')) results.push(await supabase.rpc('admin_set_order_status', { p_order_id: id, p_status: status }))
  results.push(await supabase.from('orders').update({ ...Object.fromEntries(['customer_name', 'phone', 'district', 'thana', 'address', 'note', 'admin_note'].map((k) => [k, String(f.get(k) ?? '').trim()])), archived_at: f.has('archive') ? String(f.get('old_archived') || new Date().toISOString()) : null, courier_name: f.get('courier_name'), tracking_id: f.get('tracking_id'), tracking_note: f.get('tracking_note') }).eq('id', id))
  revalidatePath('/admin/orders')
  redirect(`/admin/orders?msg=${encodeURIComponent(results.find((r) => r.error)?.error?.message ?? 'Saved')}`)
}
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; pay?: string; q?: string; archived?: string; msg?: string }> }) {
  const q = await searchParams
  const { supabase } = await requireStaff()
  let query = supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(100)
  if (q.status) query = query.eq('status', q.status)
  if (q.pay) query = query.eq('payment_status', q.pay)
  const term = q.q?.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim()
  if (term) query = query.or(`order_code.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`)
  query = q.archived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
  const { data } = await query
  const box = 'rounded-lg border bg-card p-2'
  const select = (name: string, list: readonly string[], value?: string, all?: boolean) => (
    <select name={name} defaultValue={value ?? ''} className={box}>{all && <option value="">All {name}</option>}{list.map((s) => <option key={s}>{s}</option>)}</select>
  )
  return (
    <div className="flex flex-col gap-3">
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q.q} placeholder="Order, name or phone" className={box} />
        <label><input type="checkbox" name="archived" defaultChecked={!!q.archived} /> Archived</label>
        {select('status', ORDER_STATUSES, q.status, true)}{select('pay', PAYMENT_STATUSES, q.pay, true)}
        <button className={box}>Filter</button>
        <a href="/api/admin/export" className={box}>Export CSV</a>
      </form>
      <p role="status">{q.msg}</p>
      {!data?.length && <p>No orders match.</p>}
      {((data ?? []) as AdminOrder[]).map((o) => {
        const items = o.order_items.map((i) => `${i.product_name} ${i.size} ${i.color} x${i.quantity}`).join(', ')
        return (
          <details key={o.id} className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer">{o.order_code}, {o.customer_name}, {formatBDT(o.total)} ({o.status})</summary>
            <p className="my-2 text-sm">{formatDate(o.created_at)}<br />{o.phone}, {o.address}, {o.thana}, {o.district}<br />{items}<br />{o.payment_method} {o.trx_id && `TrxID ${o.trx_id}`} {o.sender_number}<br />{o.note}</p>
            <a href={`/admin/print/${o.id}`} className="mr-4 underline">Print</a>
            <Copy text={`Order: ${o.order_code}\nName: ${o.customer_name}\nPhone: ${o.phone}\nAddress: ${o.address}, ${o.thana}, ${o.district}\nItems: ${items}\nCollect: ${o.payment_status === 'verified' ? 0 : o.total} BDT`} />
            <form action={update.bind(null, o.id)} className="mt-3 flex flex-col gap-2">
              <input type="hidden" name="old_pay" value={o.payment_status} /><input type="hidden" name="old_status" value={o.status} />
              <label>Payment {select('pay', PAYMENT_STATUSES, o.payment_status)}</label>
              <label>Status {select('status', ORDER_STATUSES, o.status)}</label>
              {(['customer_name', 'phone', 'district', 'thana', 'address', 'note', 'admin_note'] as const).map((k) => (
                <label key={k} className="text-sm">{k.replace('_', ' ')}<input name={k} defaultValue={(o as unknown as Record<string, string>)[k] ?? ''} className={`${box} w-full`} /></label>
              ))}
              <input type="hidden" name="old_archived" value={(o as unknown as { archived_at: string | null }).archived_at ?? ''} />
              <label><input type="checkbox" name="archive" defaultChecked={!!(o as unknown as { archived_at: string | null }).archived_at} /> Archive this order</label>
              <input name="courier_name" placeholder="Courier" defaultValue={o.courier_name} className={box} />
              <input name="tracking_id" placeholder="Tracking ID" defaultValue={o.tracking_id} className={box} />
              <input name="tracking_note" placeholder="Note for customer" defaultValue={o.tracking_note} className={box} />
              <button className="rounded-lg bg-primary p-2 text-primary-foreground">Save</button>
            </form>
          </details>
        )
      })}
    </div>
  )
}
