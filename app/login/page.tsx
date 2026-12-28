import { redirect } from 'next/navigation'
import { isOwnerEmail } from '@/lib/admin-email'
import { createClient } from '@/lib/supabase/server'
// Only same-site admin paths are allowed, to prevent open redirects
const safeNext = (v: unknown) => (/^\/admin(\/[\w\-/]*)?$/.test(String(v)) ? String(v) : '/admin')
async function login(f: FormData) {
  'use server'
  const next = safeNext(f.get('next'))
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
  if (error) redirect(`/login?error=1&next=${encodeURIComponent(next)}`)
  if (!isOwnerEmail(data.user.email)) redirect('/unauthorized')
  await supabase.rpc('claim_first_admin')
  redirect(next)
}
async function signOut() {
  'use server'
  await (await createClient()).auth.signOut()
  redirect('/login')
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; switch?: string }> }) {
  const q = await searchParams
  if (q.switch) {
    return (
      <form action={signOut} className="mx-auto max-w-sm px-4 py-24">
        <button className="rounded-lg bg-primary p-3 text-primary-foreground">Sign out and use another account</button>
      </form>
    )
  }
  return (
    <form action={login} className="mx-auto flex max-w-sm flex-col gap-3 px-4 py-24">
      <h1 className="text-2xl font-bold">Admin sign in</h1>
      {q.error && <p role="alert">Wrong email or password.</p>}
      <input type="hidden" name="next" value={safeNext(q.next)} />
      <input name="email" type="email" required autoComplete="email" placeholder="Email" className="rounded-lg border p-3" />
      <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className="rounded-lg border p-3" />
      <button className="rounded-lg bg-primary p-3 text-primary-foreground">Sign in</button>
    </form>
  )
}
