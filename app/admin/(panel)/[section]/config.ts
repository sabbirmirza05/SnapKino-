type Kind = 'text' | 'long' | 'num' | 'bool' | 'json' | 'image'
const f = (kind: Kind, names: string) => names.split(' ').map((name) => ({ name, kind }))
export const CONFIG: Record<string, { table: string; key: string; create: boolean; fields: { name: string; kind: Kind }[] }> = {
  products: { table: 'products', key: 'id', create: true, fields: [...f('text', 'name slug category'), ...f('num', 'price compare_at_price rail_order'), ...f('long', 'description fit_notes'), ...f('json', 'colors size_guide'), ...f('image', 'front_image back_image'), ...f('bool', 'on_rail active')] },
  lookbook: { table: 'lookbook_cards', key: 'id', create: true, fields: [...f('text', 'title eyebrow link_url link_label'), ...f('long', 'body'), ...f('image', 'image_url'), ...f('num', 'sort_order'), ...f('bool', 'active')] },
  settings: { table: 'store_settings', key: 'id', create: false, fields: [...f('text', 'store_name tagline default_theme support_phone support_email facebook_url instagram_url tiktok_url'), ...f('image', 'logo_url favicon_url'), ...f('num', 'inside_dhaka_fee outside_dhaka_fee free_delivery_threshold'), ...f('json', 'size_guide'), ...f('long', 'return_policy privacy_policy terms')] },
  payments: { table: 'payment_methods', key: 'code', create: false, fields: [...f('text', 'label account_number account_type'), ...f('long', 'instructions'), ...f('num', 'sort_order'), ...f('bool', 'enabled requires_trx')] },
  coupons: { table: 'coupons', key: 'code', create: true, fields: [...f('text', 'code description discount_type starts_at expires_at'), ...f('num', 'value max_discount min_subtotal max_uses'), ...f('bool', 'active')] },
}
