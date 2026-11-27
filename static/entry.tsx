// Browser-only build: serves the API from demo data and a browser-local account store,
// so the app runs without a server. Accounts here live only in this browser.
import { createRoot } from "react-dom/client";
import Home from "@/app/page";
import { DEMO, demoResults, inCity } from "@/lib/demo-data";
import { findCategory } from "@/lib/categories";

window.__GF_DEMO__ = true;

type U = { id: string; name: string; email: string; pw: string; createdAt: string };
type Store = { users: U[]; session: string | null; leads: Record<string, Record<string, unknown>[]> };

let mem: Store = { users: [], session: null, leads: {} };
const KEY = "finderlead-demo-v1";
const load = (): Store => { try { return JSON.parse(localStorage.getItem(KEY) || "") as Store; } catch { return mem; } };
const save = (s: Store) => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep in memory */ } };
const pub = (u: U) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt });
// Not real security — demo only. The server version hashes passwords with scrypt.
const digest = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("gf:" + s)))).map((b) => b.toString(16).padStart(2, "0")).join("");

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const realFetch = window.fetch.bind(window);
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.startsWith("/api/")) return realFetch(input, init);
  const method = (init?.method ?? "GET").toUpperCase();
  const body = (() => { try { return JSON.parse(String(init?.body ?? "{}")); } catch { return {}; } })();
  const s = load();
  const me = s.users.find((u) => u.id === s.session) ?? null;

  if (url.startsWith("/api/search")) {
    const cat = findCategory(String(body.category ?? ""));
    if (!cat) return json({ error: "Izaberi delatnost sa liste." }, 400);
    const results = demoResults(cat, String(body.city ?? ""));
    await wait(1400);
    return json({ mode: "demo", scanned: results.length ? 12 : 0, results });
  }
  if (url.startsWith("/api/details")) {
    const u = new URL(url, "http://x");
    const b = DEMO.find((d) => d.id === u.searchParams.get("id"));
    const city = u.searchParams.get("city");
    await wait(250);
    return b ? json(city ? inCity(b, city) : b) : json({ error: "Nije pronađeno." }, 404);
  }
  if (url.startsWith("/api/generate")) return json({ enabled: false });

  if (url.startsWith("/api/auth/me")) return json({ user: me ? pub(me) : null });
  if (url.startsWith("/api/auth/logout")) { save({ ...s, session: null }); return json({ ok: true }); }
  if (url.startsWith("/api/auth/register")) {
    await wait(400);
    const email = String(body.email ?? "").trim().toLowerCase();
    if (String(body.name ?? "").trim().length < 2) return json({ error: "Upiši ime (bar 2 slova).", field: "name" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Email adresa nije ispravna.", field: "email" }, 400);
    if (String(body.password ?? "").length < 8) return json({ error: "Lozinka mora imati bar 8 znakova.", field: "password" }, 400);
    if (s.users.some((u) => u.email === email)) return json({ error: "Nalog sa ovim emailom već postoji. Prijavi se.", field: "email" }, 409);
    const u: U = { id: crypto.randomUUID(), name: String(body.name).trim(), email, pw: await digest(body.password), createdAt: new Date().toISOString() };
    save({ ...s, users: [...s.users, u], session: u.id });
    return json({ user: pub(u) });
  }
  if (url.startsWith("/api/auth/login")) {
    await wait(400);
    const u = s.users.find((x) => x.email === String(body.email ?? "").trim().toLowerCase());
    if (!u || u.pw !== (await digest(String(body.password ?? "")))) return json({ error: "Pogrešan email ili lozinka.", field: "password" }, 401);
    save({ ...s, session: u.id });
    return json({ user: pub(u) });
  }
  if (url.startsWith("/api/leads")) {
    if (!me) return json({ error: "Prijavi se da bi video sačuvane lidove." }, 401);
    let list = s.leads[me.id] ?? [];
    if (method === "POST" && !list.some((l) => l.id === body.business?.id)) list = [{ ...body.business, status: "new", note: "", savedAt: new Date().toISOString() }, ...list];
    if (method === "PATCH") list = list.map((l) => (l.id === body.id ? { ...l, ...(body.status ? { status: body.status } : {}), ...(typeof body.note === "string" ? { note: body.note } : {}) } : l));
    if (method === "DELETE") { const id = new URL(url, "http://x").searchParams.get("id"); list = list.filter((l) => l.id !== id); }
    save({ ...s, leads: { ...s.leads, [me.id]: list } });
    return json({ leads: list });
  }
  return json({ error: "Nepoznata ruta" }, 404);
}) as typeof fetch;

createRoot(document.getElementById("root")!).render(<Home />);
