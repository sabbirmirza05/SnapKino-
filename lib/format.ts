const bdt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export function formatBDT(value: number) {
  return `৳${bdt.format(Math.round(value))}`
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Dhaka',
  }).format(new Date(iso))
}

export const BD_PHONE_RE = /^01[3-9]\d{8}$/
export const TRX_RE = /^[A-Z0-9]{6,20}$/

export const ZONE_LABEL = {
  inside_dhaka: 'Inside Dhaka',
  outside_dhaka: 'Outside Dhaka',
} as const

export const PAYMENT_LABEL = {
  bkash: 'bKash',
  nagad: 'Nagad',
  cod: 'Cash on Delivery',
  card: 'Card',
} as const
