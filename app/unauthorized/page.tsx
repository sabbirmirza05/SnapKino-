import Link from 'next/link'
export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-4 py-24">
      <h1 className="text-2xl font-bold">Unauthorized</h1>
      <p className="my-3">This account cannot access the admin panel.</p>
      <Link href="/" className="mr-4 underline">Go to the store</Link>
      <Link href="/login?switch=1" className="underline">Switch account</Link>
    </main>
  )
}
