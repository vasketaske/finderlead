import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Serves a published site. The sandbox CSP gives the page an opaque origin, so a published
 * page can run its own scripts but can never read FinderLead cookies or call its API as a visitor.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await store.getSite(slug).catch(() => null);
  if (!site) {
    return new Response("<!doctype html><meta charset=utf-8><title>Sajt nije pronađen</title><body style=\"font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0\"><p>Ovaj sajt ne postoji ili je uklonjen.</p></body>", {
      status: 404, headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new Response(site.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms",
      "X-Frame-Options": "SAMEORIGIN",
      "Cache-Control": "public, max-age=60",
    },
  });
}
