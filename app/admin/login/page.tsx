import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
async function login(f: FormData) {
  'use server'
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
  if (!error) await supabase.rpc('claim_first_admin')
  redirect(error ? '/admin/login?error=1' : '/admin/orders')
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <form action={login} className="mx-auto flex max-w-sm flex-col gap-3 px-4 py-24">
      <h1 className="text-2xl font-bold">Admin sign in</h1>
      {(await searchParams).error && <p role="alert">Wrong email or password.</p>}
      <input name="email" type="email" required placeholder="Email" className="rounded-lg border p-3" />
      <input name="password" type="password" required placeholder="Password" className="rounded-lg border p-3" />
      <button className="rounded-lg bg-primary p-3 text-primary-foreground">Sign in</button>
    </form>
  )
}
