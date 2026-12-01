import { NextRequest } from "next/server";
import { authProxy } from "@/lib/bff-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return authProxy(request, "register");
}
