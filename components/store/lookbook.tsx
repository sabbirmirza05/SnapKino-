import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { LookbookCard } from '@/lib/types'
import { cn } from '@/lib/utils'

function safeHref(url: string) {
  if (url.startsWith('/') || url.startsWith('#') || url.startsWith('https://')) return url
  return '#catalog'
}

export function Lookbook({ cards }: { cards: LookbookCard[] }) {
  if (cards.length === 0) return null

  return (
    <section id="lookbook" aria-labelledby="lookbook-heading" className="scroll-mt-24 px-3 pb-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="flex max-w-2xl flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Lookbook</p>
          <h2 id="lookbook-heading" className="text-balance text-3xl font-bold tracking-tight md:text-5xl">
            Garments in Motion &amp; Light
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          {cards.map((card, i) => (
            <article
              key={card.id}
              className={cn(
                'group relative flex min-h-96 flex-col justify-end overflow-hidden rounded-3xl border border-border bg-foreground',
                i === 0 && 'md:col-span-2 md:row-span-2 md:min-h-[38rem]',
              )}
            >
              {card.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.image_url}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : null}
              <div className="relative m-3 flex flex-col gap-2 rounded-2xl glass p-5">
                {card.eyebrow ? (
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{card.eyebrow}</p>
                ) : null}
                <h3 className={cn('text-balance font-bold', i === 0 ? 'text-3xl' : 'text-xl')}>{card.title}</h3>
                {card.body ? <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{card.body}</p> : null}
                {card.link_url ? (
                  <Link
                    href={safeHref(card.link_url)}
                    className="mt-1 inline-flex items-center gap-1 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    {card.link_label || 'Explore'}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
