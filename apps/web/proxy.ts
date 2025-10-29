import { NextResponse, type NextRequest } from 'next/server';

/**
 * Next.js 16 replaces middleware.ts with proxy.ts to clarify the network boundary.
 * This stub keeps the door open for future redirects or rewrites while preserving the
 * default pass-through behaviour today.
 */
export default function proxy(request: NextRequest) {
  // Example: health checks can stay edge-friendly without extra client hops.
  if (request.nextUrl.pathname === '/healthz') {
    return NextResponse.redirect(new URL('/api/health', request.url));
  }

  return NextResponse.next();
}
