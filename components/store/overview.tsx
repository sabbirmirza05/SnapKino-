import { Banknote, PackageCheck, Truck } from 'lucide-react'
import { formatBDT } from '@/lib/format'
import type { PaymentMethod, StoreSettings } from '@/lib/types'

export function Overview({ settings, methods }: { settings: StoreSettings; methods: PaymentMethod[] }) {
  const payLabels = methods.filter((m) => m.enabled).map((m) => m.label)

  const facts = [
    {
      icon: Truck,
      title: 'Nationwide delivery',
      body: `${formatBDT(settings.inside_dhaka_fee)} inside Dhaka, ${formatBDT(settings.outside_dhaka_fee)} outside.${
        settings.free_delivery_threshold > 0 ? ` Free over ${formatBDT(settings.free_delivery_threshold)}.` : ''
      }`,
    },
    {
      icon: Banknote,
      title: 'Pay your way',
      body: payLabels.length ? payLabels.join(', ') + '.' : 'Payment options coming soon.',
    },
    {
      icon: PackageCheck,
      title: 'Easy 7-day exchange',
      body: 'Wrong size? Message us with your Order ID and we will swap it.',
    },
  ]

  return (
    <section id="overview" aria-label="Store overview" className="scroll-mt-24 px-3 pt-10">
      <ul className="mx-auto grid max-w-6xl gap-3 md:grid-cols-3">
        {facts.map(({ icon: Icon, title, body }) => (
          <li key={title} className="glass flex items-start gap-3 rounded-2xl border border-border/80 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-heading font-semibold">{title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
