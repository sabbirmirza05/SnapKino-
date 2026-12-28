'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { SIZES } from '@/lib/types'
import { CONFIG } from './config'
export async function save(section: string, id: string | null, form: FormData) {
  const { supabase } = await requireAdmin()
  const c = CONFIG[section]
  let message = 'Saved'
  try {
    if (form.get('intent') === 'delete') {
      if (!c.create || !id) throw new Error('Not allowed')
      const { error } = await supabase.from(c.table).delete().eq(c.key, id)
      if (error) throw error
      message = 'Deleted'
    } else {
      const row: Record<string, unknown> = {}
      for (const { name, kind } of c.fields) {
        const v = String(form.get(name) ?? '').trim()
        if (kind === 'bool') row[name] = form.has(name)
        else if (kind === 'num') { if (v) row[name] = Number(v); else if (['compare_at_price', 'max_discount', 'max_uses'].includes(name)) row[name] = null }
        else if (kind === 'json') row[name] = v ? JSON.parse(v) : name === 'size_guide' && section === 'products' ? null : []
        else if (kind === 'image') {
          const file = form.get(name) as File | null
          if (file?.size) {
            const path = `${section}/${crypto.randomUUID()}.${file.name.split('.').pop()}`
            const { error } = await supabase.storage.from('store-assets').upload(path, file, { contentType: file.type })
            if (error) throw error
            row[name] = supabase.storage.from('store-assets').getPublicUrl(path).data.publicUrl
          }
        } else row[name] = ['starts_at', 'expires_at'].includes(name) && !v ? null : name === 'code' ? v.toUpperCase() : v
      }
      const q = id ? supabase.from(c.table).update(row).eq(c.key, id) : supabase.from(c.table).insert(row)
      const { data, error } = await q.select().single()
      if (error) throw error
      if (section === 'products') {
        const { error: e } = await supabase.from('product_stock').upsert(SIZES.map((size) => ({ product_id: data.id, size, stock: Number(form.get(`stock_${size}`) || 0) })))
        if (e) throw e
      }
    }
  } catch (e) {
    message = (e as { message?: string }).message ?? 'Could not save'
  }
  revalidatePath('/', 'layout')
  redirect(`/admin/${section}?msg=${encodeURIComponent(message)}`)
}
