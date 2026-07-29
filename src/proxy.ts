import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // `api` is excluded deliberately: redirecting an API request to the login
    // page returns 200 HTML, so `fetch` sees a successful response and blows up
    // on `res.json()`. API routes do their own auth check and return 401.
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
