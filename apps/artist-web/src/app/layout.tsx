import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orpheo for Artists",
  description: "Your music, your profile, your next opportunity.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
