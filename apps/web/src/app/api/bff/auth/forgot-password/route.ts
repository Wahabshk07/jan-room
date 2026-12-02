import { NextRequest, NextResponse } from "next/server";
import { authActionProxy } from "@/lib/bff-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return authActionProxy(request, "forgot-password");
}
