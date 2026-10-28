import { NextResponse, type NextRequest } from "next/server";
import { processAuthMiddleware } from "@neondatabase/auth/server";

/**
 * Routes that do not require a workspace session.
 *
 * `/login` is where unauthenticated staff land. `/api/auth` is the Neon Auth
 * proxy itself; it must be reachable to sign in, and the route handler blocks
 * self-signup and admin proxy paths. `/request` is the public order-request
 * form: it creates an inbox item only, never an order.
 */
const SKIP_ROUTES = ["/login", "/api/auth", "/request"] as const;

export async function middleware(request: NextRequest) {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();

  if (!baseUrl || !cookieSecret || cookieSecret.length < 32) {
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.next();
    }

    return new NextResponse(
      "Jagruti Foods is not configured. Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET (32+ characters).",
      { status: 503 },
    );
  }

  const pathname = request.nextUrl.pathname;

  let result: Awaited<ReturnType<typeof processAuthMiddleware>>;

  try {
    result = await processAuthMiddleware({
      request,
      pathname,
      skipRoutes: SKIP_ROUTES,
      loginUrl: "/login",
      baseUrl,
      cookieSecret,
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[middleware] Neon Auth session check failed", error);
      return NextResponse.next();
    }

    return new NextResponse(
      "Authentication is temporarily unavailable. Please try again.",
      { status: 503 },
    );
  }

  switch (result.action) {
    case "allow": {
      const headers = new Headers(request.headers);
      if (result.headers) {
        for (const [key, value] of Object.entries(result.headers)) {
          headers.set(key, value);
        }
      }

      const response = NextResponse.next({ request: { headers } });
      if (result.cookies) {
        for (const cookie of result.cookies) {
          response.headers.append("Set-Cookie", cookie);
        }
      }
      return response;
    }

    case "redirect_oauth":
    case "redirect_login": {
      const response = NextResponse.redirect(result.redirectUrl);
      if ("cookies" in result && result.cookies) {
        for (const cookie of result.cookies) {
          response.headers.append("Set-Cookie", cookie);
        }
      }
      return response;
    }

    default:
      return NextResponse.next();
  }
}

export const config = {
  // Skip Next.js internals and static files in /brand and /products. The app
  // routes themselves (including /products and /orders) stay protected.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|products/|.*\\.[^/]+$).*)",
  ],
};
