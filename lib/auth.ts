import 'server-only'
import { isOwnerEmail } from '@/lib/admin-email'
import { createClient } from '@/lib/supabase/server'

export async function getAdminSession() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, isAdmin: false, isStaff: false }

  if (!isOwnerEmail(user.email)) return { supabase, user, isAdmin: false, isStaff: false }

  const { data } = await supabase
    .from('admin_users')
    .select('role, active')
    .eq('user_id', user.id)
    .maybeSingle()

  return { supabase, user, isAdmin: Boolean(data?.active && data.role === 'super_admin'), isStaff: Boolean(data?.active) }
}

export class ForbiddenError extends Error {
  constructor() {
    super('FORBIDDEN')
  }
}

/** Use at the top of every admin server action / API route. Fails closed. */
export async function requireAdmin() {
  const session = await getAdminSession()
  if (!session.user || !session.isAdmin) throw new ForbiddenError()
  return session as typeof session & { user: NonNullable<typeof session.user> }
}

export async function requireStaff() {
  const session = await getAdminSession()
  if (!session.user || !session.isStaff) throw new ForbiddenError()
  return session as typeof session & { user: NonNullable<typeof session.user> }
}
