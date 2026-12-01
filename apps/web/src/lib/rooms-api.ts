import { authenticatedFetch } from "@/lib/auth-session";

export type Room = {
  id: string;
  name: string;
  description: string | null;
  visibility: "PUBLIC" | "PRIVATE";
  capacity: number;
  memberCount: number;
  createdAt: string;
  host: { id: string; displayName: string | null; avatarUrl: string | null };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://api-production-7a4c9033.up.railway.app");

export async function roomsRequest<T>(
  path: string,
  accessToken?: string | null,
  init: RequestInit = {},
): Promise<T> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/rooms${path}`, {
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    credentials: "omit",
    cache: "no-store",
  }, accessToken);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(" ") : body?.message;
    throw new Error(message ?? "The request could not be completed.");
  }
  return body as T;
}
