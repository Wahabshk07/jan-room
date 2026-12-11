import Link from "next/link";

const legal = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Blog", href: "/blog" },
];

export function MarketingFooter({ siteName, footerText }: { siteName: string; footerText?: string | null }) {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-8 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <div className="flex flex-col gap-1">
          <span className="font-semibold tracking-tight text-foreground">{siteName}</span>
          <span>{footerText || "Made for the moments music brings us together."}</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-4">
          {legal.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-foreground">{item.label}</Link>
          ))}
        </nav>
        <span>© {new Date().getFullYear()} {siteName}</span>
      </div>
    </footer>
  );
}
