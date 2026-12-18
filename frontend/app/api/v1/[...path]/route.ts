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
  const allowedWebsiteHosts = new Set([
    "www.jrifghcar.com",
    "jrifghcar.com",
  ]);
  if (allowedWebsiteHosts.has(requestUrl.hostname.toLowerCase())) {
    requestHeaders.set("origin", requestUrl.origin);
  }

  const method = request.method.toUpperCase();
  let body: BodyInit | undefined;
  if (method !== "GET" && method !== "HEAD") {
    const isVehiclePhotoUpload =
      path.length >= 5 &&
      path[0] === "admin" &&
      path[1] === "vehicles" &&
      path[path.length - 2] === "photos" &&
      path[path.length - 1] === "upload";
    const isVehicleCreateWithPhoto =
      path.length === 3 &&
      path[0] === "admin" &&
      path[1] === "vehicles" &&
      path[2] === "with-photo";
    if (
      method === "POST" &&
      (isVehiclePhotoUpload || isVehicleCreateWithPhoto) &&
      request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data")
    ) {
      // Rebuild multipart data at the server boundary so the browser sends only
      // one same-origin request and the backend performs the S3 PutObject.
      const incomingForm = await request.formData();
      const forwardedForm = new FormData();
      for (const [name, value] of incomingForm.entries()) {
        forwardedForm.append(name, value);
      }
      requestHeaders.delete("content-type");
      body = forwardedForm;
    } else {
      body = await request.arrayBuffer();
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers: requestHeaders,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown upstream connection error";
    return Response.json(
      { detail: `JRIFGH proxy could not reach the backend: ${reason.slice(0, 300)}` },
      {
        status: 502,
        headers: { "x-jrifgh-proxy-reached": "yes" },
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
