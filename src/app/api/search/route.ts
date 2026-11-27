import { NextResponse } from "next/server";
import { demoResults } from "@/lib/demo-data";
import { hasKey, searchWithoutWebsite } from "@/lib/places";
import { findCategory } from "@/lib/categories";
import type { SearchResponse } from "@/lib/types";
import { currentUser, effectivePlan } from "@/lib/auth";
import { gateResults } from "@/lib/gate";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  const { category = "", city = "" } = await req.json().catch(() => ({}));
  const cat = findCategory(category);
  if (!cat) return NextResponse.json({ error: "Izaberi delatnost sa liste." }, { status: 400 });
  if (!String(city).trim()) return NextResponse.json({ error: "Upiši grad ili kraj." }, { status: 400 });

  const me = await currentUser();
  const plan = effectivePlan(me);
  if (me) store.countScan(me.id).catch(() => {});

  if (!hasKey()) {
    const all = demoResults(cat, String(city));
    const body: SearchResponse = { mode: "demo", scanned: all.length ? 12 : 0, plan, ...gateResults(all, plan) };
    return NextResponse.json(body);
  }

  try {
    const { scanned, results } = await searchWithoutWebsite(cat, String(city).trim());
    const body: SearchResponse = { mode: "live", scanned, plan, ...gateResults(results, plan) };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
