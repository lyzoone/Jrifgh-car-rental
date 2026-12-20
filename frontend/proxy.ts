import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const ACCESS_COOKIE = "jrifgh_preview_access";

function createAccessToken(password: string): string {
  return createHmac("sha256", password)
    .update("jrifgh-preview-access")
    .digest("hex");
}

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

  const password = process.env.COMING_SOON_PASSWORD;
  const suppliedToken = request.cookies.get(ACCESS_COOKIE)?.value;

  if (password && suppliedToken === createAccessToken(password)) {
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
