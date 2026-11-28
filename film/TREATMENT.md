# FinderLead — 45 s launch film

**Line:** one person types one prompt and FinderLead does the scouting, the building and the selling with them.
**Tagline:** Don't wait for clients. Scan for them. Build for them. Get paid.
**End card:** FinderLead wordmark · tagline · finderlead.vercel.app

## Rules
- 1920×1080, 30 fps, 45.0 s, music at 120 BPM (beat 0.5 s, bar 2 s). Every cut-free change lands on a beat.
- **One container** (a rounded white card on a warm neutral canvas) never cuts. It morphs size, radius and content from state to state.
- **A cursor drives every change.** Nothing changes unless the cursor clicked, typed or dragged.
- Real product UI only: Playwright captures of the running app (`film/assets`), cropped and moved. No redrawn UI.
- Palette: canvas `#F2EFE9` (warm neutral), ink `#0B0B0C`, one accent `#2B8FE0`. Fonts: Outfit (display), Inter (UI).
- Banned: centered text on a gradient, everything fading in, glows, particle bursts, bouncy easing, dead time.
  Motion uses critically damped / overdamped springs (no overshoot) and hard holds.
- A new visual payoff every 3–5 s (marked ★).
- The last frame is the first frame (empty search container) → seamless loop.

## Beat sheet

> Updated: final cut is 30 s (see scene.js `T`). Beats below are the original 45 s plan.

| Time | Bars | Section | Picture (cursor-driven) | ★ Payoff |
|---|---|---|---|---|
| 0.0–2.0 | 1 | Hook | Empty canvas, the search container sits small and empty. Cursor arrives, clicks the category field. | |
| 2.0–4.0 | 2 | Hook | Types the prompt `Restaurants · Belgrade` keystroke-on-8th-notes. | ★ 2.0 typing starts |
| 4.0–6.0 | 3 | Hook | Cursor clicks **Scan**. Container widens into the results view; five lead cards build at the same time, staggered on 16ths. | ★ 4.0 five cards at once |
| 6.0–10.0 | 4–5 | Act 1 · Scan | Cards settle; score rings count up; "No website" tags snap on. Left caption: **Scan for them.** | ★ 6.0 scores, ★ 9.0 caption |
| 10.0–14.0 | 6–7 | Act 1 · Scan | Cursor opens the sort dropdown (our custom select), picks "Best leads"; cards reorder in one move. Cursor clicks the top lead. | ★ 11.0 reorder |
| 14.0–18.0 | 8–9 | Act 2 · Build | Container morphs into the lead detail; cursor clicks "Make the site". The generated site lands inside the container section by section (hero, services, reviews). | ★ 14.5 site lands |
| 18.0–22.0 | 10–11 | Act 2 · Build | Container becomes the editor: site preview + controls. Caption: **Build for them.** | ★ 18.0 editor |
| 22.0–26.0 | 12–13 | Act 3 · Make it theirs | Cursor clicks one colour swatch → every button, heading accent and link on the site recolours in one move. | ★ 22.5 recolour |
| 26.0–30.0 | 14–15 | Act 3 | Cursor changes the heading font in the dropdown; headline re-sets. | ★ 26.5 font |
| 30.0–34.0 | 16–17 | Act 4 · Ship | Cursor clicks **Publish**. Container shrinks to the share link `finderlead.vercel.app/s/…`; cursor clicks Copy. | ★ 30.5 link |
| 34.0–38.0 | 18–19 | Act 4 · Get paid | Container morphs to My leads; cursor moves the lead status New → Contacted → Offer → **Won**; pipeline bar fills. Caption: **Get paid.** | ★ 34.5, ★ 36.5 Won |
| 38.0–43.0 | 20–22 | End | Container closes to the logo lockup: wordmark, tagline, finderlead.vercel.app. Hard hold on the downbeat. | ★ 38.0 lockup |
| 43.0–45.0 | 22.5 | Loop | Lockup folds back into the empty search container from 0.0. Last frame == first frame. | loop |

## Sound
- Music: original 120 BPM track synthesized in code (`film/audio/music.mjs`): kick on 1 and 3, closed hats on 8ths,
  plucked bass, two-chord pad; drops out for one beat before 4.0 and before 38.0. Measured with `beats.py` before any timing is locked.
- SFX (`film/audio/sfx.mjs`): soft key ticks, cursor clicks, a short "slot" for each card landing, a paper swipe for morphs,
  a single bell on **Won**. All synthesized; no samples.

## Production plan
1. **Session 1 (this one):** treatment, real UI captures, engine (`seek(t)`, springs), music v1 + beat measurement, SFX v1, style frames of the hook.
2. Session 2: full animatic (all beats, low-res), sound pass, timing review.
3. Session 3: polish, final 1080p render with mixed audio, loop check, export variants (16:9, 1:1, 9:16).

# Launch video (40 s)
launch.html, launch/scene.js, audio/launch.mjs. Edit points for the drops are read from audio/launch.wav.beats.json.
