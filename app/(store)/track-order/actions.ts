'use server'
import { createServiceClient } from '@/lib/supabase/server'
import type { Receipt } from '@/lib/types'
export async function track(code: string, phone: string) {
  const { data } = await createServiceClient().rpc('track_order', { p_code: code, p_phone: phone })
  return data as Receipt | null
}
