import Link from "next/link";

export default function Home() {
  return (
    <main style={{ maxWidth: 1040, margin: "0 auto", padding: "10vh 24px" }}>
      <div className="eyebrow">ORPHEO · ARTIST STUDIO</div>
      <h1 className="display" style={{ fontSize: "clamp(48px,8vw,88px)", lineHeight: ".98", maxWidth: 760, margin: "24px 0" }}>
        Make room for<br />your sound.
      </h1>
      <p className="muted" style={{ fontSize: 16, lineHeight: 1.8, maxWidth: 540 }}>
        A home for independent artists to introduce their music, build a presence and explore opportunities with Orpheo.
      </p>
      <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
        <Link className="primary" style={{ display: "inline-flex", alignItems: "center" }} href="/register">Apply as an artist</Link>
        <Link className="secondary" style={{ display: "inline-flex", alignItems: "center" }} href="/login">Sign in</Link>
      </div>
      <div style={{ borderTop: "1px solid var(--line)", marginTop: 80, paddingTop: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 24 }}>
        {[["01", "Build your artist profile"], ["02", "Connect your music links"], ["03", "Get considered for opportunities"]].map(([n, t]) => (
          <div key={n}>
            <div className="eyebrow">{n}</div>
            <p style={{ fontSize: 14, fontWeight: 650 }}>{t}</p>
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 52 }}>
        Artist registration is free. Profile submission does not guarantee verification, a partnership or earnings.
      </p>
    </main>
  );
}
