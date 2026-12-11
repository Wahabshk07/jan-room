"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const GENRES = ["Pop", "Hip-hop", "R&B", "Rock", "Electronic", "Indie", "Classical", "Folk", "Qawwali", "Other"];

function errorMessage(data: { message?: string | string[] | { message?: string } }) {
  const message = data.message;
  if (Array.isArray(message)) return message.join(", ");
  if (message && typeof message === "object") return message.message ?? "Could not submit your application.";
  return message ?? "Could not submit your application.";
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    displayName: "", email: "", password: "", stageName: "", city: "Lahore", bio: "",
    instagramUrl: "", spotifyUrl: "", youtubeUrl: "", genres: [] as string[],
  });
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const toggleGenre = (genre: string) => setForm((current) => ({
    ...current,
    genres: current.genres.includes(genre) ? current.genres.filter((item) => item !== genre) : [...current.genres, genre],
  }));

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bff/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName,
          email: form.email,
          password: form.password,
          stageName: form.stageName,
          city: form.city,
          genres: form.genres,
          bio: form.bio || undefined,
          instagramUrl: form.instagramUrl || undefined,
          spotifyUrl: form.spotifyUrl || undefined,
          youtubeUrl: form.youtubeUrl || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(errorMessage(data));
      router.push("/application-pending");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "38px 22px 80px" }}>
      <Link href="/" className="artist-brand">orpheo</Link>
      <div style={{ marginTop: 54 }}>
        <div className="eyebrow">ARTIST REGISTRATION · STEP {step} OF 2</div>
        <h1 className="display" style={{ fontSize: 48, margin: "14px 0 8px" }}>
          {step === 1 ? "Start with you." : "Tell us about your sound."}
        </h1>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}>
          {step === 1
            ? "Create your Orpheo account. After review, you can manage your artist presence here."
            : "Add the details operators use to review your application."}
        </p>
      </div>
      <div style={{ height: 3, background: "var(--soft)", margin: "28px 0 30px" }}>
        <div style={{ height: 3, width: step === 1 ? "50%" : "100%", background: "var(--accent)", transition: "width .2s" }} />
      </div>
      {step === 1 ? (
        <section style={{ display: "grid", gap: 18 }}>
          <div className="field"><label htmlFor="displayName">Your name</label><input id="displayName" autoComplete="name" value={form.displayName} onChange={(e) => update("displayName", e.target.value)} required minLength={2} /></div>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} required /></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={form.password} onChange={(e) => update("password", e.target.value)} required /><small className="muted">Use at least 10 characters.</small></div>
          <button className="primary" onClick={() => {
            if (form.displayName.trim().length < 2 || !form.email.includes("@") || form.password.length < 10) {
              setError("Enter your name, a valid email and a password of at least 10 characters.");
              return;
            }
            setError("");
            setStep(2);
          }}>Continue to artist profile →</button>
        </section>
      ) : (
        <section style={{ display: "grid", gap: 18 }}>
          <div className="field"><label htmlFor="stageName">Artist / stage name</label><input id="stageName" value={form.stageName} onChange={(e) => update("stageName", e.target.value)} required minLength={2} /></div>
          <div className="field"><label htmlFor="city">City</label><input id="city" value={form.city} onChange={(e) => update("city", e.target.value)} required /></div>
          <div className="field"><label>Genres</label><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{GENRES.map((genre) => <button type="button" className="genre" aria-pressed={form.genres.includes(genre)} key={genre} onClick={() => toggleGenre(genre)}>{genre}</button>)}</div></div>
          <div className="field"><label htmlFor="bio">Short artist bio <span className="muted">(optional)</span></label><textarea id="bio" maxLength={500} value={form.bio} onChange={(e) => update("bio", e.target.value)} placeholder="A few lines about your sound and story." /></div>
          <div className="field"><label htmlFor="instagram">Instagram URL <span className="muted">(optional)</span></label><input id="instagram" type="url" value={form.instagramUrl} onChange={(e) => update("instagramUrl", e.target.value)} placeholder="https://instagram.com/…" /></div>
          <div className="field"><label htmlFor="spotify">Spotify artist link <span className="muted">(optional)</span></label><input id="spotify" type="url" value={form.spotifyUrl} onChange={(e) => update("spotifyUrl", e.target.value)} placeholder="https://open.spotify.com/artist/…" /></div>
          <div className="field"><label htmlFor="youtube">YouTube channel <span className="muted">(optional)</span></label><input id="youtube" type="url" value={form.youtubeUrl} onChange={(e) => update("youtubeUrl", e.target.value)} placeholder="https://youtube.com/@…" /></div>
        </section>
      )}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13, marginTop: 18 }}>{error}</p>}
      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        {step === 2 && <button className="secondary" onClick={() => setStep(1)} disabled={busy}>Back</button>}
        {step === 2 && (
          <button className="primary" disabled={busy || form.stageName.trim().length < 2 || form.city.trim().length < 2 || form.genres.length === 0} onClick={submit}>
            {busy ? "Submitting application…" : "Submit application"}
          </button>
        )}
      </div>
      <p className="muted" style={{ fontSize: 12, lineHeight: 1.7, marginTop: 28 }}>
        By registering, you confirm that the details are accurate and that you have permission to share the links provided. Registration is free; verification, opportunities and earnings are not guaranteed. Already registered? <Link href="/login" style={{ color: "var(--accent)" }}>Sign in</Link>.
      </p>
    </main>
  );
}
