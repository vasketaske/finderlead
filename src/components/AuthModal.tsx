"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { Logo, LogoMark } from "./Logo";
import { useAuth, type FieldError } from "@/lib/client";
import { t } from "@/lib/i18n";

declare global { interface Window { __GF_DEMO__?: boolean } }

// Split-layout auth modal (pattern from 21st.dev "Auth Modal" / "Login Form Card").
export function AuthModal() {
  const { authOpen, closeAuth, login, register, switchAuthMode } = useAuth();
  const [mode, setMode] = useState(authOpen ?? "register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<FieldError | null>(null);
  const first = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => { if (authOpen) { setMode(authOpen); setErr(null); setTimeout(() => first.current?.focus(), 60); } }, [authOpen]);
  useEffect(() => {
    if (!authOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAuth();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authOpen, closeAuth]);

  if (!authOpen) return null;
  const isReg = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const res = isReg ? await register(name, email, password) : await login(email, password);
    setBusy(false);
    if (res) setErr(res);
  }

  const fieldErr = (f: string) => (err?.field === f ? t(err.error) : null);
  const generalErr = err && !["name", "email", "password"].includes(err.field ?? "") ? t(err.error) : null;

  return createPortal(
    <div className="fade fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm" onClick={closeAuth} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
      <div className="pop grid w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-float md:grid-cols-[1fr_1.1fr]" onClick={(e) => e.stopPropagation()}>
        {/* Brand side */}
        <div className="relative hidden overflow-hidden border-r border-border bg-[#0B0B0C] p-9 text-white md:flex md:flex-col">
          <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.06)]" />
          <LogoMark size={300} className="pointer-events-none absolute -right-16 -bottom-20 text-white/[.05]" />
          <div aria-hidden className="absolute -top-24 -left-24 size-80 rounded-full bg-[#2B8FE0]/30 blur-3xl" />
          <div className="relative text-white"><Logo height={30} /></div>
          <div className="relative mt-auto">
            <p className="font-display text-3xl font-extrabold leading-tight">{t("Google Maps pretvoren u listu budućih klijenata.")}</p>
            <ul className="mt-6 space-y-3 text-[15px] text-white/85">
              {[t("Sačuvaj lidove i prati status do potpisanog ugovora"), t("Sajt ili AI prompt za svaki biznis, jednim klikom"), t("Beleške i istorija za svaki kontakt")].map((t) => (
                <li key={t} className="flex gap-3"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#2B8FE0]"><Check className="size-3.5" aria-hidden /></span>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Form side */}
        <div className="relative p-6 sm:p-9">
          <button onClick={closeAuth} className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-xl text-muted-fg hover:bg-muted hover:text-fg" aria-label={t("Zatvori")}><X className="size-5" /></button>
          <h2 id={`${id}-t`} className="text-3xl font-extrabold">{isReg ? t("Napravi nalog") : t("Dobrodošao nazad")}</h2>
          <p className="mt-1 text-muted-fg">{isReg ? "Besplatno. Traje 20 sekundi." : t("Prijavi se da nastaviš gde si stao.")}</p>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold" role="tablist">
            {(["register", "login"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(null); switchAuthMode(m); }}
                className={`h-10 cursor-pointer rounded-lg transition ${mode === m ? "bg-card text-fg shadow-soft" : "text-muted-fg hover:text-fg"}`}>
                {m === "register" ? t("Registracija") : t("Prijava")}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {isReg && (
              <Field id={`${id}-name`} label="Ime i prezime" error={fieldErr("name")}>
                <input ref={first} id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Marko Marković" className={inputCls(!!fieldErr("name"))} />
              </Field>
            )}
            <Field id={`${id}-email`} label="Email" error={fieldErr("email")}>
              <input ref={isReg ? undefined : first} id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="ti@primer.rs" className={inputCls(!!fieldErr("email"))} />
            </Field>
            <Field id={`${id}-pw`} label="Lozinka" error={fieldErr("password")} hint={isReg ? "Najmanje 8 znakova." : undefined}>
              <div className="relative">
                <input id={`${id}-pw`} type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isReg ? "new-password" : "current-password"} className={`${inputCls(!!fieldErr("password"))} pr-12`} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-fg hover:text-fg" aria-label={show ? t("Sakrij lozinku") : t("Prikaži lozinku")}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            {generalErr && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{generalErr}</p>}
            <button type="submit" disabled={busy} className="btn-primary inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl font-display font-bold disabled:cursor-wait disabled:opacity-80">
              {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {isReg ? t("Napravi nalog") : t("Prijavi se")}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-fg">
            {isReg ? t("Već imaš nalog? ") : t("Nemaš nalog? ")}
            <button onClick={() => { const m = isReg ? "login" : "register"; setMode(m); setErr(null); switchAuthMode(m); }} className="cursor-pointer font-semibold text-primary hover:underline">
              {isReg ? t("Prijavi se") : t("Registruj se")}
            </button>
          </p>
          {typeof window !== "undefined" && window.__GF_DEMO__ && (
            <p className="mt-4 rounded-xl bg-muted px-3 py-2 text-center text-xs text-muted-fg">{t("Demo verzija: nalog i lidovi se čuvaju samo u ovom browseru.")}</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

const inputCls = (bad: boolean) =>
  `h-12 w-full rounded-xl border bg-card px-4 text-[15px] outline-none transition placeholder:text-muted-fg/70 focus:ring-4 ${bad ? "border-danger focus:ring-danger/15" : "border-border focus:border-primary focus:ring-[var(--ring)]"}`;

function Field({ id, label, error, hint, children }: { id: string; label: string; error: string | null; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{t(label)}</label>
      {children}
      {error ? <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p> : hint ? <p className="mt-1.5 text-xs text-muted-fg">{hint}</p> : null}
    </div>
  );
}
