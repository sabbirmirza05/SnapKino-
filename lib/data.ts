import 'server-only'
import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/server'
import {
  SIZES,
  type LookbookCard,
  type PaymentMethod,
  type Product,
  type Size,
  type StoreSettings,
} from '@/lib/types'

export const PRODUCT_COLUMNS =
  'id, slug, name, category, description, fit_notes, price, compare_at_price, front_image, back_image, colors, size_guide, on_rail, rail_order, active, product_stock(size, stock)'

type ProductRow = Omit<Product, 'stock'> & { product_stock: { size: Size; stock: number }[] }

export function toProduct(row: ProductRow): Product {
  const stock = Object.fromEntries(SIZES.map((s) => [s, 0])) as Record<Size, number>
  for (const s of row.product_stock ?? []) stock[s.size] = s.stock
  const { product_stock: _ignored, ...rest } = row
  return { ...rest, price: Number(rest.price), stock }
}

const FALLBACK_SETTINGS: StoreSettings = {
  store_name: 'SnapKino',
  tagline: '',
  logo_url: null,
  favicon_url: null,
  default_theme: 'cyan',
  support_phone: '',
  support_email: '',
  facebook_url: '',
  instagram_url: '',
  tiktok_url: '',
  size_guide: [],
  return_policy: '',
  privacy_policy: '',
  terms: '',
  inside_dhaka_fee: 70,
  outside_dhaka_fee: 130,
  free_delivery_threshold: 3000,
}

export const getSettings = cache(async (): Promise<StoreSettings> => {
  const { data, error } = await createPublicClient()
    .from('store_settings')
    .select(
      'store_name, tagline, logo_url, favicon_url, default_theme, support_phone, support_email, facebook_url, instagram_url, tiktok_url, size_guide, return_policy, privacy_policy, terms, inside_dhaka_fee, outside_dhaka_fee, free_delivery_threshold',
    )
    .eq('id', 1)
    .maybeSingle()
  if (error) console.error('getSettings failed', error.message)
  return (data as StoreSettings | null) ?? FALLBACK_SETTINGS
})

export const getProducts = cache(async (): Promise<Product[]> => {
  const { data, error } = await createPublicClient()
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('active', true)
    .order('rail_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) {
    console.error('getProducts failed', error.message)
    return []
  }
  return (data as unknown as ProductRow[]).map(toProduct)
})

export const getLookbook = cache(async (): Promise<LookbookCard[]> => {
  const { data, error } = await createPublicClient()
    .from('lookbook_cards')
    .select('id, eyebrow, title, body, image_url, link_url, link_label, sort_order, active')
    .eq('active', true)
    .order('sort_order')
  if (error) console.error('getLookbook failed', error.message)
  return (data as LookbookCard[] | null) ?? []
})

export const getPaymentMethods = cache(async (): Promise<PaymentMethod[]> => {
  const { data, error } = await createPublicClient()
    .from('payment_methods')
    .select('code, label, enabled, account_number, account_type, instructions, requires_trx, sort_order')
    .order('sort_order')
  if (error) console.error('getPaymentMethods failed', error.message)
  return (data as PaymentMethod[] | null) ?? []
})
