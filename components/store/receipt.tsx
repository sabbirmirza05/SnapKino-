'use client'

import { Printer } from 'lucide-react'
import { formatBDT, formatDate, PAYMENT_LABEL, ZONE_LABEL } from '@/lib/format'
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type Receipt } from '@/lib/types'

export function ReceiptCard({ receipt, storeName }: { receipt: Receipt; storeName: string }) {
  return (
    <section
      aria-label={`Invoice for order ${receipt.order_code}`}
      className="rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm print:border-0 print:p-0 print:shadow-none md:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-border pb-5">
        <div>
          <p className="font-heading text-xl font-bold">{storeName}</p>
          <p className="text-sm text-muted-foreground">Invoice / Receipt</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Order ID</p>
          <p className="font-mono text-lg font-bold">{receipt.order_code}</p>
          <p className="text-xs text-muted-foreground">{formatDate(receipt.created_at)}</p>
        </div>
      </div>

      <div className="grid gap-4 border-b border-dashed border-border py-5 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Deliver to</p>
          <p className="font-semibold">{receipt.customer_name}</p>
          <p>{receipt.phone}</p>
          <p className="leading-relaxed">
            {receipt.address}, {receipt.thana}, {receipt.district}
          </p>
          <p className="text-muted-foreground">{ZONE_LABEL[receipt.zone]}</p>
          {receipt.note ? <p className="text-muted-foreground">Note: {receipt.note}</p> : null}
        </div>
        <div className="flex flex-col gap-0.5 sm:text-right">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Payment</p>
          <p className="font-semibold">{PAYMENT_LABEL[receipt.payment_method]}</p>
          <p>{PAYMENT_STATUS_LABEL[receipt.payment_status]}</p>
          {receipt.trx_id ? <p className="font-mono">TrxID: {receipt.trx_id}</p> : null}
          <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">Status</p>
          <p className="font-semibold">{ORDER_STATUS_LABEL[receipt.status]}</p>
        </div>
      </div>

      <table className="w-full text-sm">
        <caption className="sr-only">Order items</caption>
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th scope="col" className="py-3 font-medium">Item</th>
            <th scope="col" className="py-3 text-center font-medium">Qty</th>
            <th scope="col" className="py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {receipt.items.map((item, i) => (
            <tr key={i} className="border-t border-border">
              <td className="py-3">
                <p className="font-medium">{item.product_name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.size}
                  {item.color ? ` · ${item.color}` : ''} · {formatBDT(item.unit_price)}
                </p>
              </td>
              <td className="py-3 text-center tabular-nums">{item.quantity}</td>
              <td className="py-3 text-right tabular-nums">{formatBDT(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-2 flex flex-col gap-1.5 border-t border-dashed border-border pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular-nums">{formatBDT(receipt.subtotal)}</dd>
        </div>
        {receipt.discount > 0 ? (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Discount{receipt.coupon_code ? ` (${receipt.coupon_code})` : ''}</dt>
            <dd className="tabular-nums">-{formatBDT(receipt.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="tabular-nums">{receipt.shipping_fee > 0 ? formatBDT(receipt.shipping_fee) : 'Free'}</dd>
        </div>
        <div className="mt-1 flex justify-between font-heading text-lg font-bold">
          <dt>{receipt.payment_method === 'cod' ? 'Payable on delivery' : 'Total'}</dt>
          <dd className="tabular-nums">{formatBDT(receipt.total)}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => window.print()}
        className="mt-6 flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-secondary print:hidden"
      >
        <Printer className="size-4" aria-hidden="true" />
        Print invoice
      </button>
    </section>
  )
}
