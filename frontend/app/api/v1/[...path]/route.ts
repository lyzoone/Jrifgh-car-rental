import { NextRequest } from "next/server";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const API_ORIGIN =
  process.env.NODE_ENV === "production"
    ? "https://api.jrifghcar.com"
    : (process.env.JRIFGH_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
): Promise<Response> {
  const { path } = await context.params;
  const target = new URL(
    `/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`,
    API_ORIGIN,
  );

  // Forward the browser's first-party session cookies explicitly. This avoids
  // relying on cross-origin rewrite behavior for admin requests and uploads.
  const requestHeaders = new Headers(request.headers);
  for (const name of HOP_BY_HOP_HEADERS) requestHeaders.delete(name);
  requestHeaders.delete("accept-encoding");

  // This endpoint is same-origin with the JRIFGH website. Set the trusted
  // browser origin explicitly so the backend CSRF middleware receives the
  // canonical website origin even when an iOS browser/proxy omits Origin.
  // Never synthesize an origin for an unapproved host.
  const requestUrl = new URL(request.url);
  const trustedOriginByHost = new Map([
    ["www.jrifghcar.com", "https://www.jrifghcar.com"],
    ["jrifghcar.com", "https://jrifghcar.com"],
    // The PR preview uses a separate Amplify hostname and its own host-only
    // admin session cookie. Map only this exact preview host to the canonical
    // site origin accepted by the production API's CSRF allowlist.
    ["pr-3-57ph--jrifgh-car-rental.amplify.app", "https://www.jrifghcar.com"],
  ]);
  const trustedOrigin = trustedOriginByHost.get(requestUrl.hostname.toLowerCase());
  if (trustedOrigin) {
    requestHeaders.set("origin", trustedOrigin);
  }

  const method = request.method.toUpperCase();
  let body: BodyInit | undefined;
  let upstream: Response;
  try {
    if (method !== "GET" && method !== "HEAD") {
      // Read the incoming body inside the guarded block. On some hosted
      // runtimes, reading a streamed multipart request can fail before fetch.
      body = await request.arrayBuffer();
    }

    upstream = await fetch(target, {
      method,
      headers: requestHeaders,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown request forwarding error";
    const bodyReadFailure = body === undefined && method !== "GET" && method !== "HEAD";
    return Response.json(
      {
        detail: bodyReadFailure
          ? `JRIFGH could not read the incoming upload request: ${reason.slice(0, 240)}`
          : `JRIFGH could not connect to the backend: ${reason.slice(0, 240)}`,
      },
      {
        status: 502,
        headers: {
          "x-jrifgh-proxy-reached": "yes",
          "x-jrifgh-failure-stage": bodyReadFailure ? "incoming-body" : "backend-fetch",
        },
      },
    );
  }

  const responseHeaders = new Headers();
  // Temporary routing marker: proves whether this Next.js proxy handled the request.
  responseHeaders.set("x-jrifgh-proxy-reached", "yes");
  upstream.headers.forEach((value, name) => {
    if (
      name.toLowerCase() !== "set-cookie" &&
      !HOP_BY_HOP_HEADERS.has(name.toLowerCase()) &&
      name.toLowerCase() !== "content-encoding"
    ) {
      responseHeaders.set(name, value);
    }
  });

  // Expose safe upstream diagnostics on rejected requests so an empty
  // 403 can be attributed to the API, load balancer, or an edge proxy.
  if (upstream.status === 403) {
    responseHeaders.set("x-jrifgh-upstream-status", String(upstream.status));
    for (const name of ["server", "via", "x-cache", "x-amzn-errortype", "x-amzn-requestid", "x-amz-cf-id", "cf-ray", "content-type"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(`x-jrifgh-upstream-${name}`, value.slice(0, 200));
    }
  }

  // Preserve each Set-Cookie header independently (including HttpOnly and
  // the shared JRIFGH domain cookie) so login/logout work through this proxy.
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const HEAD = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
