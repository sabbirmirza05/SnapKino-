import { requireStaff } from '@/lib/auth'
export async function GET() {
  const session = await requireStaff().catch(() => null)
  if (!session) return new Response('Forbidden', { status: 403 })
  const cols = ['order_code', 'created_at', 'customer_name', 'phone', 'district', 'thana', 'address', 'payment_method', 'payment_status', 'trx_id', 'status', 'total', 'tracking_id']
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await session.supabase.from('orders').select(cols.join(',')).order('created_at').range(from, from + 999)
    if (error) return new Response('Export failed', { status: 500 })
    rows.push(...(data as unknown as Record<string, unknown>[]))
    if (data.length < 1000) break
  }
  // Prefix formula characters so spreadsheets never execute customer input.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n')
  return new Response('\uFEFF' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' } })
}
