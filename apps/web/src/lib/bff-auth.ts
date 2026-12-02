import { NextRequest, NextResponse } from "next/server";

const COOKIE = "jam_room_refresh";
const API_URL = process.env.API_INTERNAL_URL
  ?? process.env.NEXT_PUBLIC_API_URL
  ?? (process.env.NODE_ENV === "development"
    ? "http://localhost:4000"
    : "https://api-production-7a4c9033.up.railway.app");

function clearCookie(response: NextResponse) {
  response.cookies.set(COOKIE, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/api/bff/auth", maxAge: 0,
  });
}

function rotateCookie(response: NextResponse, upstream: Response) {
  const header = upstream.headers.get("set-cookie");
  const pair = header?.split(";")[0];
  const separator = pair?.indexOf("=") ?? -1;
  if (!pair || separator < 1) return;
  const value = pair.slice(separator + 1);
  const expires = header?.match(/expires=([^;]+)/i)?.[1];
  response.cookies.set(COOKIE, value, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/api/bff/auth",
    ...(expires ? { expires: new Date(expires) } : {}),
  });
}

function normalizeOrigin(value: string | null | undefined) {
  return value?.trim().replace(/\/$/, "") ?? "";
}

export async function authProxy(request: NextRequest, action: "login" | "register" | "refresh" | "logout") {
  // Same-origin BFF calls may omit Origin; when present it must match a trusted host
  // (LAN IP, localhost, or a forwarded/tunnel URL that differs from nextUrl.origin).
  const origin = normalizeOrigin(request.headers.get("origin"));
  const trustedOrigins = new Set([
    request.nextUrl.origin,
    process.env.WEB_URL,
    ...(process.env.CORS_ORIGINS ?? "").split(","),
  ].map(normalizeOrigin).filter(Boolean));
  if (origin && !trustedOrigins.has(origin)) {
    return NextResponse.json({ message: "Invalid request origin" }, { status: 403 });
  }

  const refreshToken = request.cookies.get(COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: string | undefined;

  if (action === "login" || action === "register") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(await request.json());
  } else if (refreshToken) {
    headers.Cookie = `${COOKIE}=${refreshToken}`;
  }

  try {
    const upstream = await fetch(`${API_URL}/api/v1/auth/${action}`, {
      method: "POST", headers, body, cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ message: "Authentication service unavailable" }));
    const response = NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store, private" } });

    if (upstream.ok && action !== "logout") rotateCookie(response, upstream);
    if (action === "logout" || (action === "refresh" && upstream.status === 401)) clearCookie(response);
    return response;
  } catch {
    return NextResponse.json({ message: "Authentication service is temporarily unavailable" }, { status: 503 });
  }
}


export async function authActionProxy(request: NextRequest, action: "forgot-password" | "reset-password") {
  const origin = normalizeOrigin(request.headers.get("origin"));
  const trustedOrigins = new Set([
    request.nextUrl.origin, process.env.WEB_URL, ...(process.env.CORS_ORIGINS ?? "").split(","),
  ].map(normalizeOrigin).filter(Boolean));
  if (origin && !trustedOrigins.has(origin)) {
    return NextResponse.json({ message: "Invalid request origin" }, { status: 403 });
  }
  try {
    const upstream = await fetch(`${API_URL}/api/v1/auth/${action}`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(await request.json()),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ message: "Authentication service unavailable" }));
    const response = NextResponse.json(data, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store, private" },
    });
    if (action === "reset-password" && upstream.ok) {
      response.cookies.set(COOKIE, "", {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/api/bff/auth", maxAge: 0,
      });
    }
    return response;
  } catch {
    return NextResponse.json({ message: "Authentication service is temporarily unavailable" }, { status: 503 });
  }
}
