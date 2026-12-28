// Server-only value (no NEXT_PUBLIC_ prefix). Fails closed when unset.
export function isOwnerEmail(email?: string | null) {
  const owner = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return Boolean(owner && email && email.trim().toLowerCase() === owner)
}
