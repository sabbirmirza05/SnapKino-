import { BagDrawer } from '@/components/store/bag-drawer'
import { Footer } from '@/components/store/footer'
import { Navbar } from '@/components/store/navbar'
import { QuickView } from '@/components/store/quick-view'
import { StoreProvider } from '@/components/store/store-provider'
import { getSettings } from '@/lib/data'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()

  return (
    <StoreProvider
      settings={{
        store_name: settings.store_name,
        logo_url: settings.logo_url,
        free_delivery_threshold: Number(settings.free_delivery_threshold),
        size_guide: settings.size_guide,
        default_theme: settings.default_theme,
      }}
    >
      <div className="backdrop-tiles flex min-h-dvh flex-col print:bg-none">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </div>
      <BagDrawer />
      <QuickView />
    </StoreProvider>
  )
}
