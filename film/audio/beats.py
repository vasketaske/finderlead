"""Measure a track before timing anything to it.

python3 film/audio/beats.py film/audio/music.wav [--expect-bpm 120]

Writes <wav>.beats.json with: measured BPM, beat phase (first beat time), the beat grid,
onset times, and how far each strong onset sits from the nearest grid beat.
Only numpy + the standard library.
"""
import json, sys, wave
import numpy as np


def load(path):
    with wave.open(path, "rb") as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    return sr, x.reshape(-1, ch).mean(axis=1)


def onset_envelope(x, sr, hop=512, win=2048):
    frames = 1 + (len(x) - win) // hop
    idx = np.arange(win)[None, :] + hop * np.arange(frames)[:, None]
    spec = np.abs(np.fft.rfft(x[idx] * np.hanning(win), axis=1))
    spec = np.log1p(100 * spec)
    flux = np.maximum(0, np.diff(spec, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    flux -= np.convolve(flux, np.ones(16) / 16, mode="same")  # remove slow trend
    flux = np.maximum(flux, 0)
    return flux / (flux.max() + 1e-9), sr / hop


def tempo(env, fps, lo=70, hi=180):
    env = env - env.mean()
    ac = np.correlate(env, env, mode="full")[len(env) - 1:]
    lags = np.arange(len(ac))
    bpm = 60 * fps / np.maximum(lags, 1)
    ok = (bpm >= lo) & (bpm <= hi)
    lag = lags[ok][np.argmax(ac[ok])]
    # parabolic refinement of the peak
    a, b, c = ac[lag - 1], ac[lag], ac[lag + 1]
    lag_f = lag + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)
    return 60 * fps / lag_f


def phase(env, fps, bpm):
    period = 60 / bpm * fps
    best, best_s = 0, -1
    for off in np.linspace(0, period, 200, endpoint=False):
        pos = np.arange(off, len(env) - 1, period).astype(int)
        s = env[pos].sum()
        if s > best_s:
            best, best_s = off, s
    return best / fps


def peaks(env, fps, thresh=0.15):
    p = np.where((env[1:-1] > env[:-2]) & (env[1:-1] >= env[2:]) & (env[1:-1] > thresh))[0] + 1
    return p / fps


def hits(x, sr, win=0.05, jump_db=12):
    """Big hits (drops, impacts): 50 ms RMS that jumps at least `jump_db` over the previous 150 ms."""
    hop = int(sr * 0.01)
    rms = np.array([np.sqrt(np.mean(x[i:i + int(sr * win)] ** 2) + 1e-12) for i in range(0, len(x) - int(sr * win), hop)])
    out, last = [], -1
    for i in range(15, len(rms)):
        prev = rms[i - 15:i].mean()
        if 20 * np.log10(rms[i] / prev) > jump_db and i * 0.01 - last > 0.5:
            out.append(round(i * 0.01, 3)); last = i * 0.01
    return out


def main():
    path = sys.argv[1]
    expect = float(sys.argv[sys.argv.index("--expect-bpm") + 1]) if "--expect-bpm" in sys.argv else None
    sr, x = load(path)
    env, fps = onset_envelope(x, sr)
    bpm = tempo(env, fps)
    if expect and abs(bpm * 2 - expect) < abs(bpm - expect):
        bpm *= 2  # octave error
    if expect and abs(bpm / 2 - expect) < abs(bpm - expect):
        bpm /= 2
    t0 = phase(env, fps, bpm)
    dur = len(x) / sr
    grid = np.arange(t0, dur, 60 / bpm)
    on = peaks(env, fps)
    dev = np.array([min(abs(o - grid)) for o in on]) if len(on) else np.array([0])
    out = {
        "file": path, "duration": round(dur, 3), "bpm": round(float(bpm), 3), "first_beat": round(float(t0), 4),
        "beat_seconds": round(60 / float(bpm), 5), "beats": [round(float(b), 4) for b in grid],
        "onsets": [round(float(o), 4) for o in on],
        "hits": hits(x, sr),
        "onset_to_grid_ms": {"median": round(float(np.median(dev)) * 1000, 1), "p90": round(float(np.percentile(dev, 90)) * 1000, 1)},
    }
    with open(path + ".beats.json", "w") as f:
        json.dump(out, f, indent=1)
    print(f"hits (drops/impacts): {out['hits']}")
    print(f"{path}: {out['bpm']} BPM, first beat {out['first_beat']} s, {len(grid)} beats, "
          f"{len(on)} onsets, onset→grid median {out['onset_to_grid_ms']['median']} ms (p90 {out['onset_to_grid_ms']['p90']} ms)")
    if expect:
        drift = abs(out["bpm"] - expect) / expect * dur
        print(f"expected {expect} BPM → drift over the film ≈ {drift * 1000:.0f} ms")


if __name__ == "__main__":
    main()
