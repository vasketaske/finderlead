import fs from "fs";

/** Writes 16-bit PCM WAV from channel arrays of floats in [-1, 1]. */
export function writeWav(path, channels, sr = 44100) {
  const n = channels[0].length, ch = channels.length, bytes = n * ch * 2;
  const buf = Buffer.alloc(44 + bytes);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + bytes, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * ch * 2, 28); buf.writeUInt16LE(ch * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(bytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(channels[c][i] * 32767))), o); o += 2; }
  fs.writeFileSync(path, buf);
}

/** Reads a 16-bit PCM WAV into float channel arrays. */
export function readWav(path) {
  const b = fs.readFileSync(path);
  const ch = b.readUInt16LE(22), sr = b.readUInt32LE(24);
  let off = 12; while (b.toString("ascii", off, off + 4) !== "data") off += 8 + b.readUInt32LE(off + 4);
  const len = b.readUInt32LE(off + 4) / 2 / ch, data = off + 8;
  const out = Array.from({ length: ch }, () => new Float32Array(len));
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) out[c][i] = b.readInt16LE(data + (i * ch + c) * 2) / 32768;
  return { sr, channels: out };
}
