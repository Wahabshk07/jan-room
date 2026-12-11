import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { getSiteSettings } from "@/lib/sanity/client";
import { fallbackSettings } from "@/lib/sanity/fallbacks";

export const revalidate = 60;

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  const navLinks = settings.navLinks?.length ? settings.navLinks : fallbackSettings.navLinks!;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MarketingHeader siteName={settings.siteName} navLinks={navLinks} />
      <main className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">{children}</main>
      <MarketingFooter siteName={settings.siteName} footerText={settings.footerText} />
    </div>
  );
}
