import { NextRequest, NextResponse } from "next/server";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function proxy(request: NextRequest, method: "GET" | "PUT") {
  const origin = request.headers.get("origin");
  if ((origin && origin !== request.nextUrl.origin) || request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ message: "Invalid request origin" }, { status: 403 });
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  try {
    const upstream = await fetch(`${API_URL}/api/v1/artists/me`, {
      method, headers: { Accept: "application/json", Authorization: authorization, ...(method === "PUT" ? { "Content-Type": "application/json" } : {}) },
      body: method === "PUT" ? JSON.stringify(await request.json()) : undefined, cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ message: "Artist service is temporarily unavailable" }, { status: 503 });
  }
}
export function GET(request: NextRequest) { return proxy(request, "GET"); }
export function PUT(request: NextRequest) { return proxy(request, "PUT"); }