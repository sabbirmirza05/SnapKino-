import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isOwnerEmail } from '@/lib/admin-email'

const PUBLIC_ADMIN_PATHS = ['/admin/login']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === 'production' },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // Coarse gate only: the admin role itself is verified server-side in the
  // admin layout, every admin server action, the export API, and by RLS.
  if (pathname.startsWith('/api/admin') && !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (
    pathname.startsWith('/admin') &&
    !PUBLIC_ADMIN_PATHS.some((p) => pathname.startsWith(p)) &&
    !user
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    url.searchParams.set('next', pathname)
    const redirect = NextResponse.redirect(url)
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }

  if (user && !isOwnerEmail(user.email) && !PUBLIC_ADMIN_PATHS.includes(pathname)) {
    return pathname.startsWith('/api/admin')
      ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      : NextResponse.rewrite(new URL('/unauthorized', request.url), { status: 403 })
  }

  return response
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
