import Link from "next/link";
import { ArrowUpRight, Headphones, LockKeyhole, Radio, Users, Waves } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { AdUnit } from "@/components/adsense/ad-unit";

const rooms = [
  { name: "Blue hour radio", host: "mila.wav", listeners: 18, genre: "ALT / INDIE", initials: "BH" },
  { name: "Sunday, slowly", host: "noah.fm", listeners: 12, genre: "SOUL / R&B", initials: "SS" },
  { name: "Objects in orbit", host: "ari.wav", listeners: 9, genre: "LEFT FIELD", initials: "OO" },
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-12 sm:px-8 lg:px-12">
      <SiteHeader />
      <section className="grid items-center gap-12 pb-20 pt-16 sm:pt-24 lg:grid-cols-[1fr_.9fr] lg:gap-16 lg:pb-28 lg:pt-24">
        <div className="relative z-10">
          <p className="jr-eyebrow mb-7 inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-success" /> A shared frequency</p>
          <h1 className="jr-display max-w-[700px] text-[clamp(3.5rem,7.4vw,6.8rem)] leading-[.94]">The good stuff<br />sounds better <em className="text-primary">together.</em></h1>
          <p className="mt-8 max-w-[490px] text-[15px] leading-7 text-muted-foreground">A listening room for the tracks you can’t keep to yourself. Bring your people, make a space, and set the tone for the next session.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="jr-button-primary">Start a listening room <ArrowUpRight size={16} /></Link>
            <Link href="/rooms" className="jr-button-secondary">Explore the rooms <Radio size={15} /></Link>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 border-t border-border pt-6 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-2"><Users size={14} className="text-primary" /> Up to 100 listeners</span>
            <span className="inline-flex items-center gap-2"><Waves size={14} className="text-primary" /> Host-led sessions</span>
            <span className="inline-flex items-center gap-2"><LockKeyhole size={13} className="text-primary" /> Private by invitation</span>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[540px]">
          <div className="absolute -inset-8 rounded-[48px] bg-primary/10 blur-[70px]" />
          <div className="jr-panel relative overflow-hidden p-5 shadow-xl sm:p-7">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div><p className="text-[9px] font-bold tracking-[.2em] text-primary">ROOM PREVIEW · 024</p><p className="mt-1.5 text-xs text-muted-foreground">The after-hours listening club</p></div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-[9px] font-bold tracking-[.14em] text-muted-foreground"><span className="size-1.5 rounded-full bg-success" /> PRIVATE</span>
            </div>
            <div className="jr-room-art mt-5 flex aspect-[1.18] flex-col justify-between rounded-[17px] p-6 text-white sm:p-8">
              <div className="flex items-center justify-between text-[9px] font-semibold tracking-[.2em] text-white/70"><span>THE LISTENING CLUB</span><span>EST. TONIGHT</span></div>
              <div><div className="mb-4 grid size-11 place-items-center rounded-full border border-white/25 bg-white/10"><Headphones size={20} /></div><p className="jr-display text-[clamp(2.6rem,5vw,4rem)] leading-[.9]">Stay a<br /><em>little longer.</em></p><p className="mt-4 text-[9px] font-semibold tracking-[.22em] text-white/70">A ROOM FOR THE NIGHT OWLS</p></div>
              <div className="flex items-end justify-between"><div className="flex -space-x-2">{["M", "A", "J", "S"].map((value) => <span key={value} className="grid size-8 place-items-center rounded-full border-2 border-white/30 bg-white/20 text-[10px] font-semibold">{value}</span>)}</div><span className="text-xs text-white/80">18 members</span></div>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4"><div><p className="text-xs font-semibold">A room for your people</p><p className="mt-1 text-[10px] text-muted-foreground">Private invites · Host managed</p></div><span className="rounded-lg bg-success/10 px-3 py-2 text-[9px] font-bold tracking-widest text-success">READY</span></div>
          </div>
        </div>
      </section>
      <AdUnit slot={process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT} className="my-8" />
      <section id="rooms" className="border-t border-border py-16 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="jr-eyebrow">A few open doors</p><h2 className="jr-display mt-3 text-4xl sm:text-5xl">Find your frequency.</h2><p className="mt-3 text-sm text-muted-foreground">A glimpse into the kind of rooms waiting for you.</p></div>
          <Link href="/rooms" className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">Browse every room <ArrowUpRight size={15} /></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {rooms.map((room) => <article key={room.name} className="jr-panel group p-3 transition hover:-translate-y-1 hover:border-ring">
            <div className="jr-room-art flex aspect-[1.55] items-end justify-between rounded-[13px] p-5 text-white"><span className="jr-display text-5xl">{room.initials}</span><span className="rounded-full border border-white/25 bg-black/20 px-2.5 py-1.5 text-[9px] font-semibold tracking-[.14em] text-white/80">{room.genre}</span></div>
            <div className="flex items-start justify-between gap-3 px-2 pb-2 pt-4"><div><h3 className="text-sm font-semibold">{room.name}</h3><p className="mt-1.5 text-[11px] text-muted-foreground">Hosted by {room.host}</p></div><span className="inline-flex items-center gap-1.5 pt-1 text-[11px] text-muted-foreground"><Users size={13} />{room.listeners}</span></div>
          </article>)}
        </div>
      </section>
      <section id="how" className="grid gap-8 border-t border-border py-16 sm:grid-cols-3 sm:py-20">
        {[{ title: "Make the room", body: "Set the mood, choose who gets in, and give your session a name." }, { title: "Bring your people", body: "Share a private invite or leave the door open for new listeners." }, { title: "Start the session", body: "You host the space. Your people bring the music and the conversation." }].map((item, index) => <div key={item.title} className="border-l border-border pl-5"><span className="jr-eyebrow">{["Create", "Connect", "Gather"][index]}</span><h3 className="mt-4 text-base font-semibold">{item.title}</h3><p className="mt-2 max-w-xs text-[13px] leading-6 text-muted-foreground">{item.body}</p></div>)}
      </section>
      <footer className="flex flex-col justify-between gap-3 border-t border-border py-7 text-[11px] text-muted-foreground sm:flex-row"><span className="font-semibold tracking-tight text-foreground">jan<span className="text-primary">room</span></span><span>Made for the moments music brings us together.</span><span>© {new Date().getFullYear()} Jan Room</span></footer>
    </main>
  );
}
