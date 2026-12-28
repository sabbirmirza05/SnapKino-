import { CollectionGrid } from '@/components/store/collection-grid'
import { GarmentRail } from '@/components/store/garment-rail'
import { Lookbook } from '@/components/store/lookbook'
import { Overview } from '@/components/store/overview'
import { getLookbook, getPaymentMethods, getProducts, getSettings } from '@/lib/data'

export const revalidate = 60

export default async function HomePage() {
  const [settings, products, lookbook, methods] = await Promise.all([
    getSettings(),
    getProducts(),
    getLookbook(),
    getPaymentMethods(),
  ])
  const railProducts = products.filter((p) => p.on_rail)

  return (
    <>
      <GarmentRail products={railProducts.length ? railProducts : products} tagline={settings.tagline} />
      <Overview settings={settings} methods={methods} />
      <CollectionGrid products={products} />
      <Lookbook cards={lookbook} />
    </>
  )
}
