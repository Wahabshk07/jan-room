import { NextRequest, NextResponse } from "next/server";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const COOKIE = "jam_room_artist_refresh";
const ACTIONS = new Set(["register", "login", "refresh", "logout"]);

export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!ACTIONS.has(action)) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ message: "Invalid request origin" }, { status: 403 });

  const refreshToken = request.cookies.get(COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: string | undefined;
  if (action === "register" || action === "login") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(await request.json());
  } else if (refreshToken) {
    headers.Cookie = `jam_room_refresh=${refreshToken}`;
  }

  try {
    const upstream = await fetch(`${API_URL}/api/v1/auth/${action}`, { method: "POST", headers, body, cache: "no-store" });
    const data = await upstream.json().catch(() => ({ message: "Authentication service unavailable" }));
    const response = NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store, private" } });
    const cookieHeader = upstream.headers.get("set-cookie");
    const token = cookieHeader?.match(/jam_room_refresh=([^;]+)/)?.[1];
    if (upstream.ok && token) response.cookies.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/bff/auth", maxAge: 60 * 60 * 24 * 30 });
    if (action === "logout" || (action === "refresh" && upstream.status === 401)) response.cookies.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/bff/auth", maxAge: 0 });
    return response;
  } catch {
    return NextResponse.json({ message: "Authentication service is temporarily unavailable" }, { status: 503 });
  }
}