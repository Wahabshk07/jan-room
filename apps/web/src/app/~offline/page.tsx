import Link from "next/link";

export const metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-16">
      <p className="jr-eyebrow">Offline</p>
      <h1 className="jr-display mt-4 text-4xl">You’re offline.</h1>
      <p className="mt-4 text-[15px] leading-7 text-muted-foreground">
        Marketing pages may still load from cache. Live rooms and synchronized listening need a network connection.
      </p>
      <Link href="/" className="jr-button-primary mt-8 w-fit">Back home</Link>
    </main>
  );
}
