export const SIZES = ['S', 'M', 'L', 'XL'] as const
export type Size = (typeof SIZES)[number]

export type ThemeName = 'cyan' | 'sand' | 'sky'
export const THEMES: { value: ThemeName; label: string; swatch: string }[] = [
  { value: 'cyan', label: 'Cyan Checkerboard Glow', swatch: '#3fc8cc' },
  { value: 'sand', label: 'Warm Sand', swatch: '#c9a877' },
  { value: 'sky', label: 'Soft Sky', swatch: '#8ab8e8' },
]

export type ProductColor = { name: string; hex: string }
export type SizeGuideRow = { size: Size; chest: string; length: string; shoulder: string }

export type Product = {
  id: string
  slug: string
  name: string
  category: string
  description: string
  fit_notes: string
  price: number
  compare_at_price: number | null
  front_image: string | null
  back_image: string | null
  colors: ProductColor[]
  size_guide: SizeGuideRow[] | null
  on_rail: boolean
  rail_order: number
  active: boolean
  stock: Record<Size, number>
}

export type StoreSettings = {
  store_name: string
  tagline: string
  logo_url: string | null
  favicon_url: string | null
  default_theme: ThemeName
  support_phone: string
  support_email: string
  facebook_url: string
  instagram_url: string
  tiktok_url: string
  size_guide: SizeGuideRow[]
  return_policy: string
  privacy_policy: string
  terms: string
  inside_dhaka_fee: number
  outside_dhaka_fee: number
  free_delivery_threshold: number
}

export type PaymentCode = 'bkash' | 'nagad' | 'cod' | 'card'

export type PaymentMethod = {
  code: PaymentCode
  label: string
  enabled: boolean
  account_number: string
  account_type: string
  instructions: string
  requires_trx: boolean
  sort_order: number
}

export type LookbookCard = {
  id: string
  eyebrow: string
  title: string
  body: string
  image_url: string | null
  link_url: string
  link_label: string
  sort_order: number
  active: boolean
}

export type Coupon = {
  code: string
  description: string
  discount_type: 'percent' | 'fixed'
  value: number
  max_discount: number | null
  min_subtotal: number
  max_uses: number | null
  used_count: number
  starts_at: string | null
  expires_at: string | null
  active: boolean
}

export const ORDER_STATUSES = [
  'pending',
  'payment_verified',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PAYMENT_STATUSES = ['unpaid', 'pending', 'verified', 'rejected'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  payment_verified: 'Payment / TrxID Verified',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid (COD)',
  pending: 'Awaiting verification',
  verified: 'Verified',
  rejected: 'Rejected',
}

export type Zone = 'inside_dhaka' | 'outside_dhaka'

export type OrderItem = {
  product_name: string
  size: Size
  color: string
  unit_price: number
  quantity: number
  line_total: number
}

export type Receipt = {
  order_code: string
  status: OrderStatus
  status_history: { status: OrderStatus; at: string }[]
  payment_method: PaymentCode
  payment_status: PaymentStatus
  trx_id: string | null
  customer_name: string
  phone: string
  district: string
  thana: string
  address: string
  note: string
  zone: Zone
  subtotal: number
  discount: number
  shipping_fee: number
  total: number
  coupon_code: string | null
  courier_name: string
  tracking_id: string
  tracking_note: string
  created_at: string
  items: OrderItem[]
}

export type AdminOrder = Omit<Receipt, 'items'> & {
  id: string
  sender_number: string | null
  admin_note: string
  order_items: OrderItem[]
}
