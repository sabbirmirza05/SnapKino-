import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/auth'
export const dynamic = 'force-dynamic'
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isStaff } = await getAdminSession()
  if (!user) redirect('/login?next=/admin')
  if (!isStaff) return <p className="p-10">Access denied. This account is not an admin.</p>
  async function logout() {
    'use server'
    const { supabase } = await getAdminSession()
    await supabase.auth.signOut()
    redirect('/login')
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <nav className="mb-6 flex flex-wrap gap-4 font-semibold">
        {(isAdmin ? ['orders', 'products', 'lookbook', 'settings', 'payments', 'coupons'] : ['orders']).map((s) => <Link key={s} href={`/admin/${s}`} className="capitalize">{s}</Link>)}
        <form action={logout}><button>Sign out</button></form>
      </nav>
      {children}
    </div>
  )
}
