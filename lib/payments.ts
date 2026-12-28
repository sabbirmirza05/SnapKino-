import 'server-only'

/**
 * Optional payment-provider hooks. Each is inert until its env vars are set,
 * so manual bKash/Nagad TrxID verification by an admin remains the default.
 *
 * Expected verify endpoint contract (your own proxy to the provider API):
 *   POST { trxId, amount, orderCode } -> { verified: boolean }
 */
type MobileMethod = 'bkash' | 'nagad'

const MOBILE_ENV: Record<MobileMethod, { url?: string; token?: string }> = {
  bkash: { url: process.env.BKASH_VERIFY_URL, token: process.env.BKASH_VERIFY_TOKEN },
  nagad: { url: process.env.NAGAD_VERIFY_URL, token: process.env.NAGAD_VERIFY_TOKEN },
}

export async function verifyMobileTransaction(
  method: MobileMethod,
  input: { trxId: string; amount: number; orderCode: string },
): Promise<boolean | null> {
  const { url, token } = MOBILE_ENV[method]
  if (!url || !token) return null
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const body = (await res.json()) as { verified?: unknown }
    return body.verified === true
  } catch (error) {
    console.error(`${method} verify hook failed`, error)
    return null
  }
}

export function isCardGatewayConfigured() {
  return Boolean(process.env.CARD_GATEWAY_URL && process.env.CARD_GATEWAY_TOKEN)
}

/**
 * Card gateway hook (e.g. SSLCommerz / aamarPay / ShurjoPay via your own proxy).
 * POST { orderCode, amount, customer } -> { redirectUrl }
 * Paid status must be confirmed by a signed server-to-server callback — never by the redirect.
 */
export async function createCardSession(input: {
  orderCode: string
  amount: number
  customer: { name: string; phone: string }
}): Promise<string | null> {
  if (!isCardGatewayConfigured()) return null
  try {
    const res = await fetch(process.env.CARD_GATEWAY_URL!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.CARD_GATEWAY_TOKEN}`,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const body = (await res.json()) as { redirectUrl?: unknown }
    return typeof body.redirectUrl === 'string' && body.redirectUrl.startsWith('https://')
      ? body.redirectUrl
      : null
  } catch (error) {
    console.error('card gateway hook failed', error)
    return null
  }
}
