import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function Page() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser()
  return (
    <main className="mx-auto max-w-sm px-4 py-24">
      <h1 className="text-2xl font-bold">Unauthorized</h1>
      <p className="my-3">This account cannot access the admin panel.</p>
      {user?.email && (
        <p className="my-3 break-all">
          Signed in as <strong>{user.email}</strong>
        </p>
      )}
      <Link href="/" className="mr-4 underline">Go to the store</Link>
      <Link href="/login?switch=1" className="underline">Switch account</Link>
    </main>
  )
}
