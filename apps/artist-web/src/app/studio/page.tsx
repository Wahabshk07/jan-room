"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type ArtistProfile = {
  stageName: string;
  city: string;
  genres: string[];
  bio: string | null;
  instagramUrl: string | null;
  spotifyUrl: string | null;
  youtubeUrl: string | null;
} | null;

function pendingCode(data: { message?: string | { code?: string } }) {
  const message = data.message;
  return message && typeof message === "object" ? message.code : undefined;
}

export default function StudioPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ArtistProfile>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        let refreshed = await fetch("/api/bff/auth/refresh", { method: "POST", signal: controller.signal });
        let data = await refreshed.json();
        // One retry covers refresh-token rotation races from React Strict Mode double-mount.
        if (!refreshed.ok && pendingCode(data) !== "ARTIST_APPLICATION_PENDING") {
          await new Promise((resolve) => setTimeout(resolve, 150));
          if (controller.signal.aborted) return;
          refreshed = await fetch("/api/bff/auth/refresh", { method: "POST", signal: controller.signal });
          data = await refreshed.json();
        }
        if (!refreshed.ok) {
          if (pendingCode(data) === "ARTIST_APPLICATION_PENDING") {
            router.replace("/application-pending");
            return;
          }
          throw new Error("Your session has expired. Please sign in again.");
        }
        const token = data.accessToken as string | undefined;
        if (!token) throw new Error("Your session has expired. Please sign in again.");
        if (data.portalRole === "OPERATOR" || data.portalRole === "ADMIN") {
          router.replace("/operator");
          return;
        }
        const response = await fetch("/api/bff/artists/me", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 401) throw new Error("Your session has expired. Please sign in again.");
        if (response.status === 403) {
          const body = await response.json().catch(() => ({}));
          if (pendingCode(body) === "ARTIST_APPLICATION_PENDING") {
            router.replace("/application-pending");
            return;
          }
        }
        if (!response.ok) throw new Error("Could not load your artist profile.");
        setProfile((await response.json()) as ArtistProfile);
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Unable to load studio.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [router]);

  async function logout() {
    await fetch("/api/bff/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="artist-shell">
      <aside className="artist-sidebar">
        <Link href="/" className="artist-brand">orpheo</Link>
        <div>
          <div className="eyebrow">YOUR WORKSPACE</div>
          <nav className="artist-nav" style={{ marginTop: 12 }}>
            <a className="active" href="/studio">Overview</a>
            <a href="#profile">Artist profile</a>
            <a href="#music">Music manager</a>
            <a href="#analytics">Analytics</a>
            <a href="#opportunities">Opportunities</a>
          </nav>
        </div>
        <div style={{ marginTop: "auto" }}>
          <button className="secondary" style={{ width: "100%" }} onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="artist-main">
        <header className="artist-topbar">
          <span className="muted" style={{ fontSize: 12 }}>Artist Studio</span>
          <span className="eyebrow">ORPHEO</span>
        </header>
        <main className="artist-content">
          <div className="eyebrow">OVERVIEW</div>
          <h1 className="display" style={{ fontSize: 48, margin: "12px 0" }}>
            {profile ? `Welcome, ${profile.stageName}.` : "Your artist space."}
          </h1>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.7, maxWidth: 600 }}>
            Manage your artist identity and get ready to share your music with the Orpheo community.
          </p>
          {loading ? (
            <p className="muted" style={{ marginTop: 30 }}>Loading your studio…</p>
          ) : error ? (
            <section className="panel" style={{ marginTop: 28 }}>
              <p role="alert" style={{ fontSize: 13 }}>{error}</p>
              <Link href="/login" style={{ color: "var(--accent)", fontSize: 13 }}>Sign in again</Link>
            </section>
          ) : (
            <>
              <section id="profile" className="panel" style={{ marginTop: 30 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div className="eyebrow">ARTIST PROFILE</div>
                    <h2 style={{ fontSize: 20, margin: "10px 0 5px" }}>{profile?.stageName ?? "Complete your artist profile"}</h2>
                    <p className="muted" style={{ fontSize: 13, margin: 0 }}>{profile?.city ?? "Add your artist details to get started."}</p>
                  </div>
                  <span className="muted" style={{ fontSize: 11 }}>Profile saved</span>
                </div>
                {profile && (
                  <>
                    <p className="muted" style={{ fontSize: 13, lineHeight: 1.7 }}>{profile.bio || "No artist bio added yet."}</p>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {profile.genres.map((genre) => <span className="genre" key={genre}>{genre}</span>)}
                    </div>
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 18, fontSize: 12 }}>
                      {profile.instagramUrl && <a href={profile.instagramUrl} target="_blank" rel="noreferrer">Instagram ↗</a>}
                      {profile.spotifyUrl && <a href={profile.spotifyUrl} target="_blank" rel="noreferrer">Spotify ↗</a>}
                      {profile.youtubeUrl && <a href={profile.youtubeUrl} target="_blank" rel="noreferrer">YouTube ↗</a>}
                    </div>
                  </>
                )}
              </section>
              <section style={{ marginTop: 34 }}>
                <div className="eyebrow">NEXT IN YOUR STUDIO</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, marginTop: 14 }}>
                  {([
                    ["Music manager", "Upload and manage releases", "Coming next"],
                    ["Listening analytics", "Understand your real audience", "Not available yet"],
                    ["Artist opportunities", "Apply for Orpheo projects", "Programme setup"],
                  ] as const).map(([title, desc, status]) => (
                    <article
                      className="panel"
                      id={title === "Music manager" ? "music" : title === "Listening analytics" ? "analytics" : "opportunities"}
                      key={title}
                    >
                      <h3 style={{ fontSize: 15, margin: "0 0 8px" }}>{title}</h3>
                      <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, minHeight: 38 }}>{desc}</p>
                      <span className="muted" style={{ fontSize: 11 }}>{status}</span>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
