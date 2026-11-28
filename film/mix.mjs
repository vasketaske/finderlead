// Mixes the music with the SFX cues of a render and muxes them onto the video.
// node film/mix.mjs film/out/hook.mp4 --from 0 --to 6
import fs from "fs"; import { execFileSync } from "child_process";
import { readWav, writeWav } from "./audio/wav.mjs"; import { render } from "./audio/sfx.mjs";
const video = process.argv[2], arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? +process.argv[i + 1] : d; };
const FROM = arg("from", 0), TO = arg("to", 45);
const mi = process.argv.indexOf("--music"); const MUSIC = mi > -1 ? process.argv[mi + 1] : "film/audio/music.wav";
const { sr, channels: [mL, mR] } = readWav(MUSIC);
const cues = JSON.parse(fs.readFileSync(video.replace(/\.\w+$/, ".cues.json"), "utf8")).map((c) => ({ ...c, t: c.t - FROM }));
const [sL, sR] = render(cues, TO - FROM);
const n = sL.length, s0 = Math.round(FROM * sr), L = new Float32Array(n), R = new Float32Array(n);
for (let i = 0; i < n; i++) { L[i] = Math.tanh((mL[s0 + i] ?? 0) * 0.8 + sL[i] * 0.9); R[i] = Math.tanh((mR[s0 + i] ?? 0) * 0.8 + sR[i] * 0.9); }
const wav = video.replace(/\.\w+$/, ".mix.wav"); writeWav(wav, [L, R], sr);
const out = video.replace(/\.mp4$/, ".sound.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", out]);
console.log("→", out);
