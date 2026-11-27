import { NextResponse } from "next/server";

// Optional: if ANTHROPIC_API_KEY is set, Claude writes a fully custom website from the prompt.
export async function GET() {
  return NextResponse.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "ANTHROPIC_API_KEY nije podešen." }, { status: 400 });
  const { prompt } = await req.json();

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
      max_tokens: 16000,
      system: "Ti si vrhunski web dizajner i frontend developer. Vraćaš ISKLJUČIVO kompletan HTML dokument (od <!doctype html> do </html>), bez objašnjenja i bez markdown ograda.",
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "Greška AI servisa." }, { status: 502 });
  let html: string = (data.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  html = html.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
  return NextResponse.json({ html });
}
