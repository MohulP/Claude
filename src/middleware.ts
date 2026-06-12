import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

/**
 * Protects all /dashboard and /api/plaid routes behind authentication.
 * NextAuth's JWT session cookie is verified before the request reaches
 * the route handler; unauthenticated requests are redirected to /login
 * (pages) or rejected with 401 (API routes).
 */
export default withAuth(
  function middleware() {
    return NextResponse.next();
  },
  {
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: ["/dashboard/:path*", "/api/plaid/:path*", "/api/insights/:path*"],
};
