import { leadScore, type Business } from "./types";
import { planOf } from "./plans";

/**
 * Applies the plan limit on the server: the best `leadsPerScan` leads are sent in full,
 * the rest only as a teaser (category + rating), so hidden data never reaches the browser.
 */
export function gateResults(results: Business[], planId: string) {
  const plan = planOf(planId);
  const sorted = [...results].sort((a, b) => leadScore(b) - leadScore(a));
  const open = sorted.slice(0, plan.leadsPerScan);
  const hidden = sorted.slice(plan.leadsPerScan).map((b, i): Business => ({
    id: `locked-${i}`, locked: true, name: "", address: "", category: b.category, rating: b.rating, reviewCount: b.reviewCount,
  }));
  return { results: [...open, ...hidden], lockedCount: hidden.length };
}
