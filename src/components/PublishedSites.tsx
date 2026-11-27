"use client";

import { useEffect, useState } from "react";
import { Copy, ExternalLink, Globe, Trash2 } from "lucide-react";
import type { PublishedSite } from "@/lib/types";
import { useAuth } from "@/lib/client";

/** The signed-in person's published sites, with their public links. */
export function PublishedSites() {
  const { plan, openUpgrade } = useAuth();
  const [sites, setSites] = useState<PublishedSite[] | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/sites").then((r) => r.json()).then((j) => setSites(j.sites ?? [])).catch(() => setSites([]));
  }, []);

  const link = (slug: string) => `${window.location.origin}/s/${slug}`;
  async function remove(slug: string) {
    const r = await fetch(`/api/sites?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setSites(j.sites ?? []);
    setConfirm(null);
  }

  const limit = Number.isFinite(plan.publishedSites) ? plan.publishedSites : null;

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Objavljeni sajtovi</h2>
          <p className="text-sm text-muted-fg">
            {plan.publishedSites === 0 ? "Objavljivanje je u Pro i Ultra planu." : `${sites?.length ?? 0}${limit !== null ? ` od ${limit}` : ""} objavljeno`}
          </p>
        </div>
        {plan.publishedSites === 0 && <button onClick={() => openUpgrade("Objavljuj sajtove online uz Pro plan")} className="btn-primary h-10 cursor-pointer rounded-xl px-4 text-sm font-bold">Nadogradi</button>}
      </div>
      {sites === null ? (
        <div className="mt-4 h-16 animate-pulse rounded-2xl bg-muted" />
      ) : sites.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-bg p-5 text-sm text-muted-fg">Još nema objavljenih sajtova. Otvori biznis → <b>Sajt i prompt</b> → <b>Otvori editor</b> → <b>Objavi sajt</b>.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {sites.map((x) => (
            <li key={x.slug} className="flex flex-wrap items-center gap-3 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Globe className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{x.name}</p>
                <a href={`/s/${x.slug}`} target="_blank" rel="noopener" className="block truncate font-mono text-xs text-muted-fg hover:text-primary">/s/{x.slug}</a>
              </div>
              <button onClick={() => navigator.clipboard.writeText(link(x.slug)).then(() => { setCopied(x.slug); setTimeout(() => setCopied(null), 1500); }).catch(() => {})} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted">
                <Copy className="size-4" aria-hidden />{copied === x.slug ? "Kopirano" : "Link"}
              </button>
              <a href={`/s/${x.slug}`} target="_blank" rel="noopener" className="grid size-10 place-items-center rounded-xl hover:bg-muted" aria-label={`Otvori ${x.name}`}><ExternalLink className="size-4" /></a>
              {confirm === x.slug ? (
                <span className="flex items-center gap-1">
                  <button onClick={() => remove(x.slug)} className="h-10 cursor-pointer rounded-xl bg-danger px-3 text-sm font-bold text-white">Ukloni</button>
                  <button onClick={() => setConfirm(null)} className="h-10 cursor-pointer rounded-xl px-3 text-sm font-semibold hover:bg-muted">Otkaži</button>
                </span>
              ) : (
                <button onClick={() => setConfirm(x.slug)} className="grid size-10 cursor-pointer place-items-center rounded-xl text-muted-fg hover:bg-danger-soft hover:text-danger" aria-label={`Ukloni ${x.name} sa interneta`}><Trash2 className="size-4" /></button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
