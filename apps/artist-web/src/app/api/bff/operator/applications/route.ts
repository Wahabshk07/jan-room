import { NextRequest, NextResponse } from "next/server";
const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
function allowed(request: NextRequest) {
  const origin = request.headers.get("origin");
  return (!origin || origin === request.nextUrl.origin) && request.headers.get("sec-fetch-site") !== "cross-site";
}
function token(request: NextRequest) {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value : null;
}
export async function GET(request: NextRequest) {
  if (!allowed(request)) return NextResponse.json({ message: "Request blocked" }, { status: 403 });
  const authorization = token(request);
  if (!authorization) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  try {
    const response = await fetch(`${API_URL}/api/v1/artists/operator/applications`, { headers: { Authorization: authorization, Accept: "application/json" }, cache: "no-store" });
    return NextResponse.json(await response.json(), { status: response.status, headers: { "Cache-Control": "no-store, private" } });
  } catch { return NextResponse.json({ message: "Operator service unavailable" }, { status: 503 }); }
}
export async function PATCH(request: NextRequest) {
  if (!allowed(request)) return NextResponse.json({ message: "Request blocked" }, { status: 403 });
  const authorization = token(request);
  if (!authorization) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  const body = await request.json().catch(() => null) as { applicationId?: string; action?: string; note?: string } | null;
  if (!body?.applicationId || !/^[0-9a-f-]{36}$/i.test(body.applicationId) || !["APPROVE", "REJECT", "REQUEST_INFORMATION", "SUSPEND", "RESTORE"].includes(body.action ?? "")) {
    return NextResponse.json({ message: "Invalid review request" }, { status: 400 });
  }
  try {
    const response = await fetch(`${API_URL}/api/v1/artists/operator/applications/${body.applicationId}/review`, {
      method: "PATCH", headers: { Authorization: authorization, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ action: body.action, note: body.note }), cache: "no-store",
    });
    return NextResponse.json(await response.json(), { status: response.status, headers: { "Cache-Control": "no-store, private" } });
  } catch { return NextResponse.json({ message: "Operator service unavailable" }, { status: 503 }); }
}