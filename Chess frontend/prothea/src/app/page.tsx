import Link from "next/link";
import { ArrowRightIcon, BoltIcon, ChartBarIcon, ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

const features = [
  { icon: BoltIcon, title: "Play live", text: "Find an opponent and take your seat at the board.", color: "text-amber-300 bg-amber-300/10" },
  { icon: ChartBarIcon, title: "Improve", text: "Review your games, explore openings, and sharpen your ideas.", color: "text-sky-300 bg-sky-300/10" },
  { icon: ChatBubbleLeftRightIcon, title: "Stay connected", text: "Add friends and chat while you build your chess community.", color: "text-emerald-300 bg-emerald-300/10" },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#0b0d0c] text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_12%,rgba(163,130,75,0.16),transparent_38%),radial-gradient(ellipse_at_12%_70%,rgba(50,86,70,0.16),transparent_38%)]" />
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="Prothea home">
          <span className="text-lg font-semibold tracking-[0.22em]">PROTHEA</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link href="/login" className="rounded-lg px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:text-white">Sign in</Link>
          <Link href="/register" className="rounded-lg border border-amber-100/20 bg-amber-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-50">Create account</Link>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-7xl grid-cols-1 items-center px-6 pb-20 pt-12 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="max-w-3xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-100/15 bg-white/[0.03] px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-amber-100/80"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Your next move starts here</p>
          <h1 className="font-[family-name:var(--font-heading)] text-5xl leading-[1.05] tracking-tight text-zinc-50 sm:text-6xl lg:text-7xl">Play with purpose.<br /><span className="text-amber-200">Grow every game.</span></h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">A thoughtful home for competitive chess. Find a match, study your games, and share the journey with friends.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/register" className="group inline-flex items-center gap-2 rounded-lg bg-amber-100 px-5 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-50">Start playing <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" /></Link>
            <Link href="/login" className="rounded-lg border border-zinc-700 bg-white/[0.03] px-5 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-white/[0.06]">I already have an account</Link>
          </div>
        </div>
      </section>

      <section className="relative border-t border-white/[0.07] bg-black/10">
        <div className="mx-auto grid max-w-7xl gap-4 px-6 py-12 sm:grid-cols-3 lg:px-10 lg:py-16">
          {features.map(({ icon: Icon, title, text, color }) => <article key={title} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-5"><span className={`grid h-10 w-10 place-items-center rounded-lg ${color}`}><Icon className="h-5 w-5" /></span><h2 className="mt-4 font-semibold text-zinc-100">{title}</h2><p className="mt-2 text-sm leading-6 text-zinc-500">{text}</p></article>)}
        </div>
      </section>
      <footer className="relative border-t border-white/[0.07] px-6 py-6 text-center text-xs tracking-wide text-zinc-600">PROTHEA · A better place to play chess</footer>
    </main>
  );
}
