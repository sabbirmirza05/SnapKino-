import { Truck } from 'lucide-react'
import { formatBDT } from '@/lib/format'

export function FreeDeliveryBar({ amount, threshold }: { amount: number; threshold: number }) {
  if (!threshold || threshold <= 0) return null
  const pct = Math.min(100, Math.round((amount / threshold) * 100))
  const remaining = Math.max(0, threshold - amount)

  return (
    <div className="rounded-xl border border-border bg-secondary/60 p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <Truck className="size-4 text-primary" aria-hidden="true" />
        {remaining > 0 ? (
          <span>
            Add <strong>{formatBDT(remaining)}</strong> more for free delivery
          </span>
        ) : (
          <span>You&apos;ve unlocked free delivery</span>
        )}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-card"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Progress to free delivery"
      >
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
