"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

function authError(data: { message?: unknown; code?: string }) {
  const message = data.message;
  if (Array.isArray(message)) return { text: message.join(", ") };
  if (message && typeof message === "object") {
    const body = message as { code?: string; message?: string };
    return { code: body.code, text: body.message ?? "Unable to sign in." };
  }
  return { code: data.code, text: typeof message === "string" ? message : "Unable to sign in." };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bff/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.accessToken) {
        const parsed = authError(data);
        if (parsed.code === "ARTIST_APPLICATION_PENDING") {
          router.push("/application-pending");
          return;
        }
        throw new Error(parsed.text);
      }
      router.push(data.portalRole === "OPERATOR" || data.portalRole === "ADMIN" ? "/operator" : "/studio");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 440, margin: "10vh auto", padding: "0 22px" }}>
      <Link href="/" className="artist-brand">orpheo</Link>
      <div className="eyebrow" style={{ marginTop: 54 }}>ARTIST STUDIO</div>
      <h1 className="display" style={{ fontSize: 48 }}>Welcome back.</h1>
      <div style={{ display: "grid", gap: 18, marginTop: 28 }}>
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="primary" disabled={busy || !email || !password} onClick={submit}>{busy ? "Signing in…" : "Sign in"}</button>
        {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>{error}</p>}
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 24 }}>
        New to Orpheo? <Link href="/register" style={{ color: "var(--accent)" }}>Register as an artist</Link>
      </p>
    </main>
  );
}
