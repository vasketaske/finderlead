import type { AnchorHTMLAttributes } from "react";
export default function Link({ href, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href === "/" ? "#" : href} {...p} />;
}
