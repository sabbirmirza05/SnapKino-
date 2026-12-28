import type { Metadata } from 'next'
import { CheckoutForm } from '@/components/store/checkout-form'
import { getPaymentMethods, getSettings } from '@/lib/data'
import { isCardGatewayConfigured } from '@/lib/payments'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const [settings, methods] = await Promise.all([getSettings(), getPaymentMethods()])
  const available = methods.filter((m) => m.enabled && (m.code !== 'card' || isCardGatewayConfigured()))

  return (
    <div className="mx-auto max-w-6xl px-3 py-8 md:py-12">
      <h1 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">Checkout</h1>
      <CheckoutForm
        methods={available}
        storeName={settings.store_name}
        fees={{
          inside: Number(settings.inside_dhaka_fee),
          outside: Number(settings.outside_dhaka_fee),
          threshold: Number(settings.free_delivery_threshold),
        }}
      />
    </div>
  )
}
