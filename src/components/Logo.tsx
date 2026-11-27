import { MARK_PATH, MARK_VIEWBOX, WORDMARK_GLINT, WORDMARK_INK, WORDMARK_VIEWBOX } from "./brand-paths";

/** FinderLead wordmark. Letters follow `currentColor` (black on light, white on dark); the lens glint stays blue. */
export function Logo({ height = 28, className = "", fluid = false }: { height?: number; className?: string; fluid?: boolean }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} style={fluid ? { width: "100%", height: "auto" } : { height, width: "auto" }} className={className} role="img" aria-label="FinderLead">
      <path d={WORDMARK_INK} fill="currentColor" fillRule="evenodd" />
      <path d={WORDMARK_GLINT} fill="#2B8FE0" className="glint" />
    </svg>
  );
}

/** The masked "F" — used as favicon and compact mark. */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} style={{ height: size, width: "auto" }} className={className} aria-hidden>
      <path d={MARK_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
