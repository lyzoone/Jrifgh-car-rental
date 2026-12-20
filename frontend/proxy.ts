import { NextRequest, NextResponse } from "next/server";

const ACCESS_COOKIE = "jrifgh_preview_access";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // These pages and the password endpoint must remain reachable without access.
  if (
    pathname === "/coming-soon" ||
    pathname === "/private-access" ||
    pathname === "/api/coming-soon/access" ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    /\.[^/]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const expectedToken = process.env.COMING_SOON_ACCESS_TOKEN;
  const suppliedToken = request.cookies.get(ACCESS_COOKIE)?.value;

  if (expectedToken && suppliedToken === expectedToken) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/coming-soon";
  url.search = "";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api/).*)"],
};
