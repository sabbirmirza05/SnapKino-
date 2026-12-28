import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { SIZES } from '@/lib/types'
import { save } from './actions'
import { CONFIG } from './config'
export default async function Page({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { section } = await params
  const c = CONFIG[section]
  if (!c) notFound()
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from(c.table).select(section === 'products' ? '*, product_stock(size, stock)' : '*').order(c.key)
  const rows = [...((data ?? []) as any[]), ...(c.create ? [null] : [])]
  const box = 'w-full rounded-lg border p-2'
  return (
    <div className="flex flex-col gap-3">
      <p role="status">{(await searchParams).msg ?? error?.message}</p>
      {rows.map((r) => (
        <details key={r?.[c.key] ?? 'new'} className="rounded-xl border bg-card p-4">
          <summary className="cursor-pointer font-semibold">{r ? r.name ?? r.title ?? r.store_name ?? r.label ?? r.code : '+ Add new'}</summary>
          <form action={save.bind(null, section, r ? String(r[c.key]) : null)} className="mt-3 flex flex-col gap-3">
            {c.fields.map(({ name, kind }) => {
              const v = r?.[name]
              return (
                <label key={name} className="text-sm">
                  {name.replaceAll('_', ' ')}
                  {kind === 'bool' ? <input type="checkbox" name={name} defaultChecked={r ? v : name !== 'on_rail'} className="ml-2" />
                    : kind === 'long' || kind === 'json' ? <textarea name={name} rows={4} className={box} defaultValue={kind === 'json' ? (v ? JSON.stringify(v) : '') : v ?? ''} />
                    : kind === 'image' ? <>{v && <img src={v} alt="" className="my-1 h-20" />}<input type="file" name={name} accept="image/*" className={box} /></>
                    : <input name={name} type={kind === 'num' ? 'number' : 'text'} step="any" defaultValue={v ?? ''} className={box} />}
                </label>
              )
            })}
            {section === 'products' && (
              <fieldset className="grid grid-cols-4 gap-2">
                {SIZES.map((s) => <label key={s} className="text-sm">Stock {s}<input type="number" min={0} name={`stock_${s}`} defaultValue={r?.product_stock?.find((x: any) => x.size === s)?.stock ?? 0} className={box} /></label>)}
              </fieldset>
            )}
            <button className="rounded-lg bg-primary p-2 text-primary-foreground">Save</button>
            {r && c.create && <details><summary>Delete</summary><button name="intent" value="delete" formNoValidate className="underline">Confirm delete</button></details>}
          </form>
        </details>
      ))}
    </div>
  )
}
