import Link from "next/link";
import { Logo } from "./Logo";
import { LEGAL } from "@/lib/legal";

const PAGES: [string, string][] = [["/pricing", "Pricing"], ["/terms", "Terms of Service"], ["/privacy", "Privacy Policy"], ["/refund", "Refund Policy"]];

/** Shared shell for the public legal and pricing pages: plain, readable, linkable. */
export function LegalPage({ title, intro, children, wide = false }: { title: string; intro?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" aria-label="FinderLead home"><Logo height={28} className="text-fg" /></Link>
          <Link href="/" className="rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Open FinderLead</Link>
        </div>
      </header>
      <main className={`mx-auto px-4 py-12 sm:px-6 sm:py-16 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 text-lg text-muted-fg">{intro}</p>}
        {!wide && <p className="mt-2 text-sm text-muted-fg">Last updated: {LEGAL.updated}</p>}
        <div className="legal mt-10">{children}</div>
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm sm:px-6">
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            {PAGES.map(([href, label]) => <Link key={href} href={href} className="font-medium text-muted-fg hover:text-fg">{label}</Link>)}
          </nav>
          <p className="text-muted-fg">© {new Date().getFullYear()} {LEGAL.seller}{LEGAL.email && <> · <a className="hover:text-fg" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></>}</p>
        </div>
      </footer>
    </div>
  );
}

export function Contact() {
  return LEGAL.email ? <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : <>the contact email listed on our website</>;
}
