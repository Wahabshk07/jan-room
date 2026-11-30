import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jam Room — Listen together',
  description: 'Create a room, invite your people, and experience music in sync.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
