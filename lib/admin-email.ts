// Server-only value (no NEXT_PUBLIC_ prefix).
// The default must match the email in supabase/004_single_owner.sql.
const DEFAULT_OWNER = 'sabbirmirza05@gmail.com'

const clean = (v?: string | null) =>
  (v ?? '').trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase()

export function ownerEmail() {
  return clean(process.env.ADMIN_EMAIL) || DEFAULT_OWNER
}

export function isOwnerEmail(email?: string | null) {
  return clean(email) === ownerEmail()
}
