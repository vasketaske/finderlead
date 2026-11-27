import { NextResponse } from "next/server";
import { demoResults } from "@/lib/demo-data";
import { hasKey, searchWithoutWebsite } from "@/lib/places";
import { findCategory } from "@/lib/categories";
import type { SearchResponse } from "@/lib/types";

export async function POST(req: Request) {
  const { category = "", city = "" } = await req.json().catch(() => ({}));
  const cat = findCategory(category);
  if (!cat) return NextResponse.json({ error: "Izaberi delatnost sa liste." }, { status: 400 });
  if (!String(city).trim()) return NextResponse.json({ error: "Upiši grad ili kraj." }, { status: 400 });

  if (!hasKey()) {
    const results = demoResults(cat, String(city));
    const body: SearchResponse = { mode: "demo", scanned: results.length ? 12 : 0, results };
    return NextResponse.json(body);
  }

  try {
    const { scanned, results } = await searchWithoutWebsite(cat, String(city).trim());
    const body: SearchResponse = { mode: "live", scanned, results };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
