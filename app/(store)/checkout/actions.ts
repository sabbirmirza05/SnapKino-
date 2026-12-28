'use server'

import { revalidatePath } from 'next/cache'
import { checkoutSchema, quoteSchema, type CheckoutInput, type Quote } from '@/lib/order-schema'
import { createCardSession, isCardGatewayConfigured, verifyMobileTransaction } from '@/lib/payments'
import { createServiceClient } from '@/lib/supabase/server'
import type { Receipt } from '@/lib/types'

export async function quoteAction(input: unknown): Promise<Quote | null> {
  const parsed = quoteSchema.safeParse(input)
  if (!parsed.success) return null
  const { data, error } = await createServiceClient().rpc('quote_order', {
    p_items: parsed.data.items,
    p_zone: parsed.data.zone,
    p_coupon: parsed.data.coupon || null,
  })
  if (error) {
    console.error('quote_order failed', error.message)
    return null
  }
  return data as Quote
}

const ERROR_MESSAGES: Record<string, string> = {
  EMPTY_CART: 'Your bag is empty.',
  TOO_MANY_ITEMS: 'Too many different items in one order.',
  INVALID_PHONE: 'Please enter a valid BD phone number (01XXXXXXXXX).',
  INVALID_ZONE: 'Please choose a delivery zone.',
  INVALID_QUANTITY: 'Maximum 10 pieces per size per order.',
  PAYMENT_METHOD_UNAVAILABLE: 'That payment method is currently unavailable.',
  INVALID_TRX: 'Please enter a valid TrxID.',
  INVALID_SENDER: 'Please enter the number you paid from.',
  INVALID_SIZE: 'One of the selected sizes is invalid.',
  PRODUCT_UNAVAILABLE: 'An item in your bag is no longer available.',
  INVALID_COLOR: 'An item has an invalid colour selection.',
  INVALID_COUPON: 'This coupon is invalid or has expired.',
  COUPON_MIN_NOT_MET: 'Your order does not meet the coupon minimum.',
}

function mapDbError(message: string, code?: string): string {
  if (code === '23505' && message.includes('orders_trx_unique')) {
    return 'This TrxID has already been used for another order.'
  }
  const token = message.split(/\s/)[0] ?? ''
  if (token.startsWith('OUT_OF_STOCK')) {
    const [, name, size] = token.split(':')
    return `Sorry, ${name ?? 'an item'} in size ${size ?? ''} just sold out. Please update your bag.`
  }
  const known = Object.keys(ERROR_MESSAGES).find((k) => message.startsWith(k))
  return known ? ERROR_MESSAGES[known] : 'We could not place your order. Please try again.'
}

export type PlaceOrderResult =
  | { ok: true; receipt: Receipt; redirectUrl?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

export async function placeOrderAction(input: CheckoutInput): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      fieldErrors[key] ??= issue.message
    }
    return { ok: false, error: 'Please fix the highlighted fields.', fieldErrors }
  }
  const order = parsed.data

  if (order.payment_method === 'card' && !isCardGatewayConfigured()) {
    return { ok: false, error: 'Card payments are not available right now. Please choose another method.' }
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase.rpc('place_order', {
    p: {
      ...order,
      coupon_code: order.coupon_code || null,
      sender_number: order.sender_number || null,
      trx_id: order.trx_id || null,
    },
  })

  if (error) {
    console.error('place_order failed', error.code, error.message)
    return { ok: false, error: mapDbError(error.message, error.code) }
  }

  const placed = data as { order_code: string; total: number; duplicate: boolean }

  if (!placed.duplicate && (order.payment_method === 'bkash' || order.payment_method === 'nagad')) {
    const verified = await verifyMobileTransaction(order.payment_method, {
      trxId: order.trx_id,
      amount: Number(placed.total),
      orderCode: placed.order_code,
    })
    if (verified === true) {
      const { data: row } = await supabase
        .from('orders')
        .select('status_history')
        .eq('order_code', placed.order_code)
        .single()
      await supabase
        .from('orders')
        .update({
          payment_status: 'verified',
          status: 'payment_verified',
          status_history: [
            ...((row?.status_history as unknown[]) ?? []),
            { status: 'payment_verified', at: new Date().toISOString() },
          ],
        })
        .eq('order_code', placed.order_code)
        .eq('status', 'pending')
    }
  }

  const { data: receipt, error: receiptError } = await supabase.rpc('track_order', {
    p_code: placed.order_code,
    p_phone: order.phone,
  })
  if (receiptError || !receipt) {
    console.error('receipt lookup failed', receiptError?.message)
    return { ok: false, error: `Order ${placed.order_code} was placed, but the receipt could not be loaded.` }
  }

  revalidatePath('/')

  let redirectUrl: string | undefined
  if (order.payment_method === 'card' && !placed.duplicate) {
    redirectUrl =
      (await createCardSession({
        orderCode: placed.order_code,
        amount: Number(placed.total),
        customer: { name: order.customer_name, phone: order.phone },
      })) ?? undefined
  }

  return { ok: true, receipt: receipt as Receipt, redirectUrl }
}
