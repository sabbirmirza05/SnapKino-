'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Product, Size, StoreSettings, ThemeName } from '@/lib/types'

export type BagItem = {
  key: string
  productId: string
  slug: string
  name: string
  image: string | null
  size: Size
  color: string
  price: number
  quantity: number
}

export const MAX_QTY_PER_LINE = 10
const BAG_KEY = 'sk-bag'
const THEME_KEY = 'sk-theme'

type StoreContextValue = {
  settings: Pick<
    StoreSettings,
    'store_name' | 'logo_url' | 'free_delivery_threshold' | 'size_guide' | 'default_theme'
  >
  items: BagItem[]
  count: number
  subtotal: number
  hydrated: boolean
  addItem: (item: Omit<BagItem, 'key'>) => void
  setQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  clear: () => void
  bagOpen: boolean
  setBagOpen: (open: boolean) => void
  quickView: Product | null
  openQuickView: (product: Product) => void
  closeQuickView: () => void
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

function isBagItem(value: unknown): value is BagItem {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.key === 'string' &&
    typeof v.productId === 'string' &&
    typeof v.name === 'string' &&
    typeof v.size === 'string' &&
    typeof v.price === 'number' &&
    typeof v.quantity === 'number'
  )
}

export function StoreProvider({
  settings,
  children,
}: {
  settings: StoreContextValue['settings']
  children: React.ReactNode
}) {
  const [items, setItems] = useState<BagItem[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [quickView, setQuickView] = useState<Product | null>(null)
  const [theme, setThemeState] = useState<ThemeName>(settings.default_theme)

  // Restore the guest bag and backdrop preference from the browser.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BAG_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) setItems(parsed.filter(isBagItem).slice(0, 30))
      const saved = localStorage.getItem(THEME_KEY)
      if (saved === 'cyan' || saved === 'sand' || saved === 'sky') setThemeState(saved)
    } catch {
      // Corrupt storage — start with an empty bag.
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) localStorage.setItem(BAG_KEY, JSON.stringify(items))
  }, [items, hydrated])

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next)
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {}
  }, [])

  const addItem = useCallback((item: Omit<BagItem, 'key'>) => {
    const key = `${item.productId}:${item.size}:${item.color}`
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: Math.min(MAX_QTY_PER_LINE, i.quantity + item.quantity), price: item.price }
            : i,
        )
      }
      return [...prev, { ...item, key, quantity: Math.min(MAX_QTY_PER_LINE, item.quantity) }]
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY_PER_LINE, quantity)) } : i,
      ),
    )
  }, [])

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      hydrated,
      addItem,
      setQuantity,
      removeItem,
      clear,
      bagOpen,
      setBagOpen,
      quickView,
      openQuickView: setQuickView,
      closeQuickView: () => setQuickView(null),
      theme,
      setTheme,
    }),
    [settings, items, hydrated, addItem, setQuantity, removeItem, clear, bagOpen, quickView, theme, setTheme],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
