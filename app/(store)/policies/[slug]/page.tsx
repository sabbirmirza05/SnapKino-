import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getSettings } from '@/lib/data'

const POLICIES = {
  returns: { title: 'Return & Refund Policy', field: 'return_policy' },
  privacy: { title: 'Privacy Policy', field: 'privacy_policy' },
  terms: { title: 'Terms & Conditions', field: 'terms' },
} as const

type Slug = keyof typeof POLICIES

export const revalidate = 300

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const policy = POLICIES[slug as Slug]
  return { title: policy?.title ?? 'Policy' }
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const policy = POLICIES[slug as Slug]
  if (!policy) notFound()
  const settings = await getSettings()
  const text = settings[policy.field]

  return (
    <article className="mx-auto max-w-3xl px-3 py-12">
      <div className="glass rounded-3xl border border-border p-6 md:p-10">
        <h1 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">{policy.title}</h1>
        <div className="mt-6 flex flex-col gap-4 leading-relaxed text-muted-foreground">
          {text ? (
            text.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="whitespace-pre-line text-pretty">
                {para}
              </p>
            ))
          ) : (
            <p>This page has not been written yet.</p>
          )}
        </div>
      </div>
    </article>
  )
}
