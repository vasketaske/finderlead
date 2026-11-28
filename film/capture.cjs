// Captures real FinderLead UI states for the film (light theme, English, demo data). Run against `npm start` on :3135.
const { chromium } = require("playwright");
const fs = require("fs");
const B = "https://finderlead.vercel.app"; // shown in the UI; every request is answered by the local server below
const LOCAL = process.env.FILM_LOCAL || "http://localhost:80";
const OUT = process.env.FILM_OUT || "film/assets";
const THEME = process.env.FILM_THEME || "light";
const manifest = { boxes: {} };
// remembers where a control sits inside a captured crop (CSS px), so the film's cursor hits the real button
const rel = async (loc, parent, name) => {
  const a = await loc.boundingBox(), b = await parent.boundingBox();
  manifest.boxes[name] = { x: Math.round(a.x - b.x), y: Math.round(a.y - b.y), w: Math.round(a.width), h: Math.round(a.height) };
};
const shot = async (loc, name, opts = {}) => {
  await loc.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  const box = await loc.boundingBox();
  manifest[name] = { w: Math.round(box.width), h: Math.round(box.height) };
  console.log("✓", name, manifest[name]);
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
    const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "en-US", colorScheme: THEME, reducedMotion: "reduce" });
  // Every request is served by the local build; anything else is blocked, so the real site is never touched.
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") return route.continue(); // public web fonts used by generated sites
    if (u.hostname !== "finderlead.vercel.app") return route.abort();
    const resp = await route.fetch({ url: LOCAL + u.pathname + u.search });
    await route.fulfill({ response: resp });
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(B, { waitUntil: "networkidle" });
  await p.evaluate(async () => { await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Ana Marković", email: "film@finderlead.dev", password: "filmfilm123" }) }); });
  await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  // hide the WebGL background so crops are clean UI
  await p.addStyleTag({ content: "canvas.fixed{display:none!important} .marquee-wrap{visibility:hidden}" });

  // 0. hero map with the scanning lens (landing page)
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500);
  { // the lens has labels that stick out of its box: capture with a margin
    const bb = await p.locator("xpath=//div[contains(@class,'max-w-[560px]')]").first().boundingBox();
    const clip = { x: bb.x - 48, y: bb.y - 40, width: bb.width + 96, height: bb.height + 80 };
    await p.screenshot({ path: `${OUT}/hero-lens.png`, clip }); manifest["hero-lens"] = { w: Math.round(clip.width), h: Math.round(clip.height) };
  }

  // 1. search container: empty, then the prompt typed letter by letter
  const form = p.locator("form[role=search] > div").first();
  const city = p.locator("form[role=search] input").first();
  await city.fill(""); await p.mouse.move(5, 5); await p.waitForTimeout(200);
  await shot(form, "search-empty");
  await rel(city, form, "bar.location"); await rel(p.locator("form[role=search] button[type=submit]"), form, "bar.scan");
  const prompt = "Belgrade";
  for (let i = 1; i <= prompt.length; i++) { await city.fill(prompt.slice(0, i)); await p.waitForTimeout(60); await shot(form, `search-type-${String(i).padStart(2, "0")}`); }
  await p.locator("body").click({ position: { x: 5, y: 600 } });

  // 2. category dropdown open
  await p.getByRole("combobox", { name: "Category" }).click(); await p.waitForTimeout(250);
  await shot(p.locator(".select-pop"), "category-menu");
  await p.keyboard.press("Escape");

  // 3. scanning state (hold the response so the loader can be captured)
  // fallback() hands the held request to the local-server handler, never the network
  let release; const hold = new Promise((r) => (release = r));
  await p.route("**/api/search", async (route) => { await hold; await route.fallback().catch(() => {}); });
  await p.locator("form[role=search] button[type=submit]").click();
  await p.waitForTimeout(700);
  await shot(p.locator("[aria-busy=true]").first(), "scanning");
  release(); await p.waitForTimeout(2500); await p.unroute("**/api/search");

  // 4. results: header, sort control, five cards
  const results = p.locator("section[aria-label]").filter({ has: p.locator("h2") }).first();
  await shot(p.locator("h2:has-text('without a website')").locator("xpath=../.."), "results-head");
  const cards = p.locator(".spot");
  const n = await cards.count();
  for (let i = 0; i < Math.min(n, 5); i++) await shot(cards.nth(i), `card-${i}`);
  manifest.cardGap = await cards.evaluateAll((els) => els[1].getBoundingClientRect().top - els[0].getBoundingClientRect().bottom);
  manifest.cardNames = await cards.evaluateAll((els) => els.slice(0, 5).map((e) => e.querySelector("p,h3")?.textContent?.trim()));
  const sort = p.getByRole("combobox", { name: "Sort" });
  await shot(sort.locator("xpath=.."), "sort");
  await sort.click(); await p.waitForTimeout(250);
  await shot(p.locator(".select-pop"), "sort-menu");
  await p.keyboard.press("Escape");

  // 5. lead detail (first card is selected on desktop)
  const detail = p.locator("article, aside").filter({ has: p.getByRole("tab") }).first();
  await p.getByText("Why this is a good lead").first().waitFor({ timeout: 15000 }); await p.waitForTimeout(400);
  await shot(detail, "detail", { clip: undefined });
  await rel(p.getByText("Why this is a good lead").first().locator("xpath=.."), detail, "detail.why");
  await p.getByRole("tab", { name: /Website/ }).click(); await p.waitForTimeout(500);
  await shot(detail, "detail-website");
  await rel(p.getByRole("button", { name: "Open editor" }), detail, "detail.openEditor");
  await p.getByText("Prompt for an AI agent").first().waitFor({ timeout: 15000 });
  await rel(p.getByText("Prompt for an AI agent").first().locator("xpath=../../.."), detail, "detail.prompt");

  // 6. editor: default, recoloured, new font; full-height site preview for each
  await p.getByRole("button", { name: "Open editor" }).click(); await p.waitForTimeout(2500);
  const dialog = p.locator("[role=dialog]").last();
  await shot(dialog, "editor");
  await rel(dialog.locator("button[aria-label='Color #2563EB']"), dialog, "editor.blue");
  await rel(dialog.getByRole("combobox", { name: "Heading font" }), dialog, "editor.font");
  await rel(dialog.getByRole("button", { name: /Publish website/ }), dialog, "editor.publish");
  await rel(dialog.locator("iframe"), dialog, "editor.preview");
  const frame = async (name) => {
    const fr = await (await dialog.locator("iframe").elementHandle()).contentFrame();
    await fr.evaluate(() => { document.querySelectorAll(".reveal").forEach((e) => e.classList.add("on")); window.scrollTo(0, 0); });
    await fr.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
    const html = await fr.content(); fs.writeFileSync(`${OUT}/${name}.html`, html);
  };
  await frame("site-default");
  const swatches = dialog.locator("button[aria-label^='Color']");
  manifest.swatches = await swatches.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  await swatches.filter({ hasNot: p.locator("x") }).and(dialog.locator("button[aria-label='Color #2563EB']")).click(); await p.waitForTimeout(900);
  await shot(dialog, "editor-recolor"); await frame("site-recolor");
  await dialog.getByRole("combobox", { name: "Heading font" }).click(); await p.waitForTimeout(250);
  await shot(p.locator(".select-pop"), "font-menu");
  await rel(p.locator(".select-pop [role=option]").filter({ hasText: "Space Grotesk" }), p.locator(".select-pop"), "fontmenu.spaceGrotesk");
  await rel(p.locator(".select-pop"), dialog, "editor.fontMenu");
  await p.locator(".select-pop [role=option]").filter({ hasText: "Space Grotesk" }).click(); await p.waitForTimeout(2500);
  await shot(dialog, "editor-font"); await frame("site-font");

  // 7. publish
  await dialog.getByRole("button", { name: /Publish website/ }).click(); await p.waitForTimeout(2500);
  await shot(dialog, "editor-published");
  const onlineBar = dialog.locator("div").filter({ hasText: /^Website is online/ }).last();
  await rel(onlineBar, dialog, "published.bar");
  await rel(dialog.getByRole("button", { name: "Copy link" }), dialog, "published.copy");
  manifest.publishedUrl = await dialog.locator("a[href*='/s/']").first().getAttribute("href");

  // 8. My leads: save the lead, open Dashboard from the profile menu, step the status to "Client"
  await dialog.getByRole("button", { name: "Close" }).first().click().catch(() => p.keyboard.press("Escape"));
  await p.waitForTimeout(600);
  await p.getByRole("button", { name: "Save lead" }).first().click(); await p.waitForTimeout(800);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.locator("header [aria-haspopup=menu]").click(); await p.waitForTimeout(300);
  await p.getByRole("menuitem", { name: /Dashboard/ }).click().catch(async () => { await p.getByText("Dashboard", { exact: false }).first().click(); });
  await p.waitForTimeout(2000);
  const row = p.locator("li").filter({ has: p.getByRole("combobox", { name: "Status" }) }).filter({ hasText: "Kafana Stari Hrast" }).first();
  const pipe = p.locator("[role=tablist]").first().locator("xpath=..");
  for (const [id, label] of [["new", "New"], ["contacted", "Contacted"], ["offer", "Offer sent"], ["won", "Client"]]) {
    if (id !== "new") { await row.getByRole("combobox", { name: "Status" }).click(); await p.waitForTimeout(200); await p.locator(".select-pop [role=option]").filter({ hasText: new RegExp("^" + label) }).first().click(); await p.waitForTimeout(700); }
    await shot(row, `lead-${id}`); await shot(pipe, `pipeline-${id}`);
    if (id === "new") {
      await rel(row.getByRole("combobox", { name: "Status" }), row, "lead.status");
      await row.getByRole("combobox", { name: "Status" }).click(); await p.waitForTimeout(250);
      const menu = p.locator(".select-pop"); await shot(menu, "status-menu");
      await rel(menu, row, "lead.menu");
      for (const [k, l] of [["contacted", "Contacted"], ["offer", "Offer sent"], ["won", "Client"]]) await rel(menu.locator("[role=option]").filter({ hasText: new RegExp("^" + l) }).first(), menu, `statusmenu.${k}`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    }
  }
  fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
  await b.close();
})();
