import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
const ROLES = ['order_manager', 'super_admin']
const done = (m: string): never => { revalidatePath('/admin/team'); redirect(`/admin/team?msg=${encodeURIComponent(m)}`) }
async function create(f: FormData) {
  'use server'
  const { user } = await requireAdmin()
  const email = String(f.get('email')).trim()
  const password = String(f.get('password'))
  const role = String(f.get('role'))
  if (password.length < 10 || !ROLES.includes(role)) done('Use a password of 10+ characters')
  const service = createServiceClient()
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true })
  if (error || !data.user) done(error?.message ?? 'Could not create user')
  const id = data.user!.id
  const res = await service.from('admin_users').insert({ user_id: id, email, role, updated_by: user.id })
  if (res.error) await service.auth.admin.deleteUser(id)
  done(res.error?.message ?? 'Account created')
}
async function change(id: string, f: FormData) {
  'use server'
  const { user } = await requireAdmin()
  const role = String(f.get('role'))
  if (id === user.id || !ROLES.includes(role)) done('You cannot change your own access')
  const { error } = await createServiceClient().from('admin_users').update({ role, active: f.has('active'), updated_by: user.id }).eq('user_id', id)
  done(error?.message ?? 'Saved')
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { user } = await requireAdmin()
  const { data } = await createServiceClient().from('admin_users').select('user_id, email, role, active').order('created_at')
  const box = 'rounded-lg border bg-card p-2'
  const roles = (v: string) => <select name="role" defaultValue={v} className={box}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
  return (
    <div className="flex flex-col gap-3">
      <p role="status">{(await searchParams).msg}</p>
      <form action={create} className="flex flex-col gap-2">
        <input name="email" type="email" required placeholder="Email" className={box} />
        <input name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="Password (10+ characters)" className={box} />
        {roles('order_manager')}
        <button className="rounded-lg bg-primary p-2 text-primary-foreground">Create account</button>
      </form>
      {data?.map((m) => (
        <form key={m.user_id} action={change.bind(null, m.user_id)} className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
          <span className="w-full">{m.email}{m.user_id === user.id && ' (you)'}</span>
          {roles(m.role)}
          <label><input type="checkbox" name="active" defaultChecked={m.active} /> Active</label>
          {m.user_id !== user.id && <button className="underline">Save</button>}
        </form>
      ))}
    </div>
  )
}
