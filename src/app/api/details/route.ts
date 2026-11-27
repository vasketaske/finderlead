import { NextResponse } from "next/server";
import { DEMO, inCity } from "@/lib/demo-data";
import { getDetails, hasKey } from "@/lib/places";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Nedostaje id." }, { status: 400 });

  if (id.startsWith("demo-") || !hasKey()) {
    const b = DEMO.find((d) => d.id === id);
    const city = new URL(req.url).searchParams.get("city");
    return b ? NextResponse.json(city ? inCity(b, city) : b) : NextResponse.json({ error: "Nije pronađeno." }, { status: 404 });
  }
  try {
    return NextResponse.json(await getDetails(id));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
