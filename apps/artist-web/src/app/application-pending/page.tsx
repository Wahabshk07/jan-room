import Link from "next/link";

export default function PendingPage() {
  return (
    <main style={{ maxWidth: 600, margin: "12vh auto", padding: "0 24px" }}>
      <div className="eyebrow">APPLICATION STATUS</div>
      <h1 className="display" style={{ fontSize: 48 }}>Your application is in review.</h1>
      <p className="muted" style={{ fontSize: 14, lineHeight: 1.8 }}>
        Thanks for applying to Orpheo. An operator must approve your artist application before you can enter Artist Studio. Sign in again after you receive an update.
      </p>
      <Link href="/login" className="secondary" style={{ display: "inline-flex", alignItems: "center", marginTop: 18 }}>Back to sign in</Link>
    </main>
  );
}
