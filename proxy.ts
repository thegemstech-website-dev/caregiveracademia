import { NextResponse, type NextRequest } from "next/server";

/**
 * First check for the customer area: no session cookie, no account page.
 * It is only a quick screen. Each page and action still asks the CMS who the
 * customer is, and the CMS filters every booking by that customer.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // The staff area: CMS users only. Pages check the CMS again on every request.
  if (pathname.startsWith("/admin")) {
    if (/^\/admin\/login(\/|$)/.test(pathname) || request.cookies.has("admin_session"))
      return NextResponse.next();
    const login = new URL("/admin/login/", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  const open = /^\/account\/(login|register)(\/|$)/.test(pathname);
  if (!open && !request.cookies.has("customer_session")) {
    const login = new URL("/account/login/", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/account/:path*", "/admin/:path*"] };
