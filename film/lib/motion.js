// Motion helpers for the seek(t) engine. Everything is a pure function of time: no state, no CSS transitions,
// so any frame can be rendered in any order. No overshoot anywhere (the brief bans bouncy easing).

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4;
export const beat = (n) => n * BEAT; // seconds at beat n (0-based)

/**
 * Critically damped spring response from 0 → 1, `t` seconds after the move starts.
 * `w` is the natural frequency (rad/s); bigger = snappier. ζ = 1 → fastest approach with no overshoot.
 */
export function spring(t, w = 18) {
  if (t <= 0) return 0;
  return clamp(1 - (1 + w * t) * Math.exp(-w * t));
}

/** Overdamped spring (ζ > 1): slower, heavier settle, still no overshoot. Good for big container morphs. */
export function heavy(t, w = 14, zeta = 1.25) {
  if (t <= 0) return 0;
  const s = Math.sqrt(zeta * zeta - 1), r1 = -w * (zeta - s), r2 = -w * (zeta + s);
  return clamp(1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1));
}

/** Progress of a move that starts at t0: spring by default. */
export const move = (t, t0, w = 18) => spring(t - t0, w);

/** Linear 0..1 over [t0, t0 + d]. */
export const ramp = (t, t0, d) => clamp((t - t0) / d);

/** Ease in-out (cubic) for camera-like drifts; symmetric, no overshoot. */
export const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

/**
 * Piecewise track: keys = [[t, value], ...]; between keys, a spring from the previous value to the next.
 * Values can be numbers or arrays of numbers (interpolated element-wise).
 */
export function track(t, keys, w = 18) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [ti, vi] = keys[i];
    if (t < ti) break;
    const k = spring(t - ti, w);
    v = Array.isArray(vi) ? vi.map((x, j) => lerp(v[j], x, k)) : lerp(v, vi, k);
  }
  return v;
}

/** Step function: the value of the last key whose time has passed (hard cuts inside UI, e.g. typed text). */
export function step(t, keys) {
  let v = keys[0][1];
  for (const [ti, vi] of keys) if (t >= ti) v = vi;
  return v;
}

/** Cursor path: [[t, x, y, click?], ...]. Moves on springs between waypoints; returns {x, y, down}. */
export function cursor(t, pts, w = 14) {
  let x = pts[0][1], y = pts[0][2], down = false;
  for (let i = 1; i < pts.length; i++) {
    const [ti, xi, yi, click] = pts[i];
    if (t < ti) break;
    const k = spring(t - ti, w);
    x = lerp(x, xi, k); y = lerp(y, yi, k);
    if (click) down = t - (ti + click) >= 0 && t - (ti + click) < 0.09;
  }
  return { x, y, down };
}
