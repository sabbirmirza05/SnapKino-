import { z } from 'zod'
import { BD_PHONE_RE, TRX_RE } from '@/lib/format'
import { SIZES } from '@/lib/types'

export const cartLineSchema = z.object({
  product_id: z.uuid(),
  size: z.enum(SIZES),
  color: z.string().trim().max(40).default(''),
  quantity: z.number().int().min(1).max(10),
})

export const quoteSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(30),
  zone: z.enum(['inside_dhaka', 'outside_dhaka']),
  coupon: z.string().trim().toUpperCase().max(32).optional().default(''),
})

export const checkoutSchema = z
  .object({
    idempotency_key: z.uuid(),
    items: z.array(cartLineSchema).min(1).max(30),
    zone: z.enum(['inside_dhaka', 'outside_dhaka']),
    coupon_code: z.string().trim().toUpperCase().max(32).optional().default(''),
    customer_name: z.string().trim().min(2, 'Enter your full name').max(80),
    phone: z.string().trim().regex(BD_PHONE_RE, 'Use a valid BD number: 01XXXXXXXXX'),
    district: z.string().trim().min(2, 'Select your district').max(60),
    thana: z.string().trim().min(2, 'Enter your thana / upazila').max(60),
    address: z.string().trim().min(5, 'Enter your full address').max(300),
    note: z.string().trim().max(300).optional().default(''),
    payment_method: z.enum(['bkash', 'nagad', 'cod', 'card']),
    sender_number: z.string().trim().optional().default(''),
    trx_id: z.string().trim().toUpperCase().optional().default(''),
  })
  .superRefine((v, ctx) => {
    if (v.payment_method === 'bkash' || v.payment_method === 'nagad') {
      if (!TRX_RE.test(v.trx_id)) {
        ctx.addIssue({ code: 'custom', path: ['trx_id'], message: 'Enter the 6–20 character TrxID from your SMS' })
      }
      if (!BD_PHONE_RE.test(v.sender_number)) {
        ctx.addIssue({ code: 'custom', path: ['sender_number'], message: 'Enter the number you paid from' })
      }
    }
  })

export type CheckoutInput = z.input<typeof checkoutSchema>

export type Quote = {
  lines: { product_id: string; size: string; quantity: number; unit_price: number | null; available: number; ok: boolean }[]
  subtotal: number
  discount: number
  shipping_fee: number
  total: number
  free_delivery_threshold: number
  coupon: { code: string; status: 'applied' | 'invalid' | 'min_not_met'; min_subtotal: number | null } | null
}
