"use client";
// Loads Paddle.js once and opens the overlay checkout. Fires "finderlead:paid" when a payment completes.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type PaddleCheckout = { token: string; sandbox: boolean; priceId: string; email: string; userId: string };

let ready: Promise<any> | null = null;
function load(cfg: PaddleCheckout): Promise<any> {
  if (ready) return ready;
  ready = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.async = true;
    s.onload = () => {
      const P = (window as any).Paddle;
      if (!P) return reject(new Error("Paddle.js"));
      if (cfg.sandbox) P.Environment.set("sandbox");
      P.Initialize({
        token: cfg.token,
        eventCallback: (ev: any) => { if (ev?.name === "checkout.completed") window.dispatchEvent(new Event("finderlead:paid")); },
      });
      resolve(P);
    };
    s.onerror = () => { ready = null; reject(new Error("Paddle.js")); };
    document.head.appendChild(s);
  });
  return ready;
}

export async function openPaddleCheckout(cfg: PaddleCheckout, opts: { lang: "sr" | "en"; dark: boolean }) {
  const P = await load(cfg);
  P.Checkout.open({
    items: [{ priceId: cfg.priceId, quantity: 1 }],
    customer: { email: cfg.email },
    customData: { user_id: cfg.userId },
    settings: { displayMode: "overlay", theme: opts.dark ? "dark" : "light", ...(opts.lang === "en" ? { locale: "en" } : {}), allowLogout: false },
  });
}
