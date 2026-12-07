import Link from "next/link";
import { Headphones } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthLayout({ eyebrow, title, description, children, footer }: Props) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-6xl overflow-hidden border border-border bg-card lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-charcoal p-10 text-white lg:flex xl:p-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-white/10" />
          <Link href="/" aria-label="Jam Room home" className="relative inline-flex w-fit items-center gap-3">
            <span className="grid size-10 place-items-center rounded-md bg-primary text-primary-foreground">
              <Headphones size={19} />
            </span>
            <span className="text-lg font-semibold tracking-tight">jam<span className="text-primary">room</span></span>
          </Link>
          <div className="relative max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Your music. Your people.</p>
            <h2 className="mt-6 font-serif text-5xl font-normal leading-[1.04] tracking-tight xl:text-6xl">
              Good music is better together.
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-7 text-white/65">
              Make a room, invite your people, and listen in sync.
            </p>
          </div>
          <p className="relative text-[10px] uppercase tracking-[0.16em] text-white/45">Listen together, wherever you are</p>
        </aside>

        <section className="flex min-h-[calc(100svh-4rem)] flex-col justify-center px-5 py-10 sm:px-12 lg:px-14 xl:px-20">
          <Link href="/" className="mb-12 inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground lg:hidden">
            <Headphones size={17} /> Jam Room
          </Link>
          <div className="mx-auto w-full max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
            <h1 className="mt-3 font-serif text-4xl font-normal leading-tight tracking-tight text-foreground sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
            <div className="mt-9">{children}</div>
            {footer && <div className="mt-7 text-center text-sm text-muted-foreground">{footer}</div>}
          </div>
          <p className="mt-12 text-center text-xs text-muted-foreground lg:hidden">Your music. Your people. In sync.</p>
        </section>
      </div>
    </main>
  );
}
