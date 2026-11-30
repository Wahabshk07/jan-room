import { ArrowUpRight, Headphones, LockKeyhole, Radio, Users, Waves } from 'lucide-react';

const rooms = [
  { name: 'Late night frequencies', host: 'mila.wav', listeners: 18, genre: 'ALT / INDIE', initials: 'LN', art: 'from-orange-500/40 to-rose-950' },
  { name: 'Sunday slowdowns', host: 'noah', listeners: 12, genre: 'SOUL / R&B', initials: 'SS', art: 'from-amber-500/30 to-stone-900' },
  { name: 'The discovery club', host: 'ari.fm', listeners: 9, genre: 'LEFT FIELD', initials: 'DC', art: 'from-violet-500/30 to-slate-950' },
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-14 sm:px-8 lg:px-12">
      <header className="flex h-20 items-center justify-between border-b border-white/10">
        <a href="/" className="flex items-center gap-2.5 font-semibold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fe6603] text-black"><Waves size={20}/></span><span className="text-lg">jam<span className="text-[#fe6603]">room</span></span></a>
        <nav className="hidden gap-8 text-sm text-zinc-400 md:flex"><a href="#rooms" className="hover:text-white">Discover rooms</a><a href="#how" className="hover:text-white">How it works</a></nav>
        <div className="flex items-center gap-4"><a href="#login" className="hidden text-sm text-zinc-300 sm:block">Log in</a><a href="#create" className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-orange-100">Get started <ArrowUpRight className="ml-1 inline" size={15}/></a></div>
      </header>

      <section className="grid items-center gap-14 py-20 md:grid-cols-[1.08fr_.92fr] md:py-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/[.07] px-3 py-1.5 text-xs font-medium tracking-wide text-orange-200"><span className="h-1.5 w-1.5 rounded-full bg-[#fe6603]"/> YOUR MUSIC. YOUR PEOPLE. IN SYNC.</div>
          <h1 className="text-5xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl lg:text-[76px]">Good music is<br/>better <span className="text-[#fe6603]">together.</span></h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">A shared listening room for the tracks, people, and moments worth pressing play on. Wherever everyone is, hear it together.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row"><a id="create" href="#rooms" className="rounded-full bg-[#fe6603] px-6 py-3.5 text-center text-sm font-semibold text-black shadow-lg shadow-orange-950/30 hover:bg-orange-400">Create your room <ArrowUpRight className="ml-2 inline" size={16}/></a><a href="#rooms" className="rounded-full border border-white/15 px-6 py-3.5 text-center text-sm font-medium hover:bg-white/5">Explore public rooms</a></div>
          <div className="mt-12 flex flex-wrap items-center gap-5 text-xs text-zinc-500"><span className="flex items-center gap-2"><Users size={15}/> Listen with friends</span><span className="flex items-center gap-2"><Radio size={15}/> Real-time sync</span><span className="flex items-center gap-2"><LockKeyhole size={14}/> Private rooms</span></div>
        </div>
        <div className="relative mx-auto w-full max-w-[510px]">
          <div className="absolute -inset-8 rounded-[40px] bg-orange-500/[.08] blur-3xl"/>
          <div className="relative rounded-[30px] border border-white/10 bg-[#151515] p-5 shadow-2xl shadow-black/50 sm:p-7">
            <div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold tracking-[.2em] text-orange-300">NOW LISTENING</p><p className="mt-1 text-sm text-zinc-400">A room with your kind of people</p></div><span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] text-emerald-300">● LIVE</span></div>
            <div className="my-6 aspect-square rounded-2xl bg-gradient-to-br from-orange-400 via-red-950 to-[#160e19] p-7"><div className="flex h-full flex-col justify-between rounded-xl border border-white/15 bg-black/10 p-5"><div className="flex justify-between text-[10px] tracking-[.2em] text-white/70"><span>JAM SESSION 024</span><span>01 / 12</span></div><div><div className="mb-3 grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-white/10"><Headphones size={22}/></div><p className="text-4xl font-semibold tracking-[-.05em]">After<br/>hours.</p><p className="mt-2 text-xs tracking-[.18em] text-white/70">A LITTLE LESS ORDINARY</p></div><div className="flex items-center justify-between"><div className="flex -space-x-2">{['M','A','J','+'].map((v,i)=><span key={i} className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#8d321c] bg-white/20 text-[10px] font-semibold">{v}</span>)}</div><span className="text-xs text-white/80">18 listening</span></div></div></div>
            <div className="flex items-center gap-4"><div className="h-11 w-11 rounded-xl bg-gradient-to-br from-orange-300 to-rose-950"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">The night we met</p><p className="mt-1 text-xs text-zinc-500">Lord Huron · Strange Trails</p></div><div className="flex h-8 items-end gap-1">{[12,22,15,28,18,25,11,20].map((h,i)=><span key={i} className="w-1 rounded-full bg-[#fe6603]" style={{height:h}}/>)}</div></div>
            <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[38%] rounded-full bg-[#fe6603]"/></div><div className="mt-2 flex justify-between text-[10px] text-zinc-500"><span>1:24</span><span>3:28</span></div>
          </div>
        </div>
      </section>

      <section id="rooms" className="border-t border-white/10 py-16">
        <div className="mb-8"><p className="text-xs font-semibold tracking-[.18em] text-[#fe6603]">FIND YOUR FREQUENCY</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">Rooms worth dropping into</h2><p className="mt-2 text-sm text-zinc-500">A preview of what the community is listening to.</p></div>
        <div className="grid gap-4 md:grid-cols-3">{rooms.map(room=><article key={room.name} className="group rounded-2xl border border-white/[.09] bg-white/[.025] p-4 transition hover:-translate-y-1 hover:border-white/20"><div className={'flex aspect-[1.65] items-end justify-between rounded-xl bg-gradient-to-br '+room.art+' p-4'}><span className="text-4xl font-semibold tracking-[-.06em]">{room.initials}</span><span className="rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[9px] tracking-widest">{room.genre}</span></div><div className="mt-4 flex justify-between"><div><h3 className="font-medium">{room.name}</h3><p className="mt-1 text-xs text-zinc-500">Hosted by {room.host}</p></div><span className="flex items-center gap-1.5 text-xs text-zinc-400"><Users size={13}/>{room.listeners}</span></div><div className="mt-4 flex justify-between border-t border-white/[.08] pt-3 text-xs"><span className="text-zinc-500">OPEN ROOM</span><span className="text-orange-300">Preview <ArrowUpRight className="ml-1 inline" size={13}/></span></div></article>)}</div>
      </section>
      <section id="how" className="grid gap-5 border-t border-white/10 py-16 sm:grid-cols-3">{[{n:'01',title:'Start a room',body:'Create a public hangout or keep it between your friends.'},{n:'02',title:'Bring your people',body:'Share an invite and let everyone join the same listening space.'},{n:'03',title:'Press play together',body:'The host leads. Everyone stays in sync, wherever they are.'}].map(item=><div key={item.n} className="rounded-2xl border border-white/[.08] bg-white/[.02] p-6"><span className="text-xs font-semibold tracking-widest text-[#fe6603]">{item.n}</span><h3 className="mt-5 text-lg font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-zinc-500">{item.body}</p></div>)}</section>
      <footer className="flex flex-col justify-between gap-3 border-t border-white/10 py-7 text-xs text-zinc-600 sm:flex-row"><span>jam<span className="text-[#fe6603]">room</span></span><span>Made for the moments music brings us together.</span><span>© {new Date().getFullYear()} Jam Room</span></footer>
    </main>
  );
}
