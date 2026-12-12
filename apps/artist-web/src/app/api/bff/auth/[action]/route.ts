import { NextRequest, NextResponse } from "next/server";

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const COOKIE = "orpheo_artist_refresh";
const ACTIONS = new Set(["register", "login", "refresh", "logout"]);

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true as const,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/bff/auth",
    ...(typeof maxAge === "number" ? { maxAge } : {}),
  };
}

export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!ACTIONS.has(action)) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ message: "Invalid request origin" }, { status: 403 });
  }

  const refreshToken = request.cookies.get(COOKIE)?.value;
  const headers: Record<string, string> = {
    Accept: "application/json",
    Origin: request.nextUrl.origin,
  };
  let body: string | undefined;

  if (action === "register" || action === "login") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(await request.json());
  } else if (refreshToken) {
    headers.Cookie = `${COOKIE}=${refreshToken}`;
  }

  try {
    const upstream = await fetch(`${API_URL}/api/v1/artists/portal/${action}`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({ message: "Authentication service unavailable" }));
    const response = NextResponse.json(data, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store, private" },
    });

    const cookieHeader = upstream.headers.get("set-cookie");
    const token = cookieHeader?.match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
    if (upstream.ok && token) {
      response.cookies.set(COOKIE, token, cookieOptions(60 * 60 * 24 * 30));
    }
    // Clear on logout always. Clear on failed login so a bad password cannot keep a prior session.
    // Do not clear on failed refresh: React Strict Mode can overlap two refresh calls; the loser
    // would otherwise wipe the winner's newly rotated cookie.
    if (action === "logout" || (action === "login" && !upstream.ok)) {
      response.cookies.set(COOKIE, "", cookieOptions(0));
    }
    return response;
  } catch {
    return NextResponse.json({ message: "Authentication service is temporarily unavailable" }, { status: 503 });
  }
}
