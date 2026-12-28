import { notFound, redirect } from 'next/navigation'
import QRCode from 'qrcode'
import { getAdminSession } from '@/lib/auth'
import { formatBDT, formatDate } from '@/lib/format'
import type { AdminOrder } from '@/lib/types'
import { PrintButton } from './button'
export const dynamic = 'force-dynamic'
function waNumber(phone: string) {
  const d = phone.replace(/\D/g, '')
  return d.startsWith('880') ? d : `880${d.replace(/^0/, '')}`
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { isStaff, supabase } = await getAdminSession()
  if (!isStaff) redirect('/admin/login')
  const { data } = await supabase.from('orders').select('*, order_items(*)').eq('id', (await params).id).maybeSingle()
  if (!data) notFound()
  const o = data as AdminOrder
  const text = `Hello, I am the driver contacting you regarding your order #${o.order_code}.`
  const qr = await QRCode.toString(`https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(text)}`, { type: 'svg', margin: 4 })
  return (
    <main className="mx-auto min-h-screen max-w-xl bg-white p-6 text-black">
      <PrintButton />
      <h1 className="text-2xl font-bold">SnapKino, {o.order_code}</h1>
      <p>{formatDate(o.created_at)}</p>
      <p className="my-4">{o.customer_name}<br />{o.phone}<br />{o.address}, {o.thana}, {o.district}<br />{o.note}</p>
      <ul className="border-y py-2">{o.order_items.map((i, n) => <li key={n}>{i.product_name}, {i.size}, {i.color} × {i.quantity}</li>)}</ul>
      <p className="my-2 font-bold">Total {formatBDT(o.total)} ({o.payment_method}, {o.payment_status})</p>
      <div className="w-40" dangerouslySetInnerHTML={{ __html: qr }} />
      <p className="text-sm">Scan to message the customer on WhatsApp</p>
    </main>
  )
}
