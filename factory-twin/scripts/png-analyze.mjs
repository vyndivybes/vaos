// Pure-Node PNG analyzer: reject blank / overexposed / underexposed / incorrectly framed images.
// Parses PNG chunks, inflates IDAT (zlib), un-filters scanlines, measures pixel stats. No external deps. No visual inspection claim.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function parsePng(buf) {
  const sig = buf.subarray(0, 8);
  if (!sig.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('not a PNG');
  let off = 8, width = 0, height = 0, bitDepth = 0, colorType = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off); const type = buf.toString('ascii', off + 4, off + 8); const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  return { width, height, bitDepth, colorType, raw: inflateSync(Buffer.concat(idat)) };
}

function channelsOf(colorType) { return { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType] ?? 0; }

function unfilter(png) {
  const { width, height, raw } = png; const ch = channelsOf(png.colorType); const bpp = ch; const stride = width * ch;
  const out = Buffer.alloc(height * stride); let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++]; const src = raw.subarray(pos, pos + stride); pos += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride); const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0; const b = prev[x]; const c = x >= bpp ? prev[x - bpp] : 0; const r = src[x];
      let v;
      switch (filter) {
        case 0: v = r; break; case 1: v = r + a; break; case 2: v = r + b; break; case 3: v = r + ((a + b) >> 1); break;
        case 4: { const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break; }
        default: throw new Error('bad filter ' + filter);
      }
      cur[x] = v & 255;
    }
  }
  return { pixels: out, ch, stride, width, height };
}

export function analyzePng(path) {
  const buf = readFileSync(path); const png = parsePng(buf); const { pixels, ch, width, height } = unfilter(png);
  let sum = 0, sumSq = 0, min = 255, max = 0, white = 0, black = 0, n = 0; const lums = [];
  for (let i = 0; i < pixels.length; i += ch) {
    const r = pixels[i], g = pixels[i + (ch > 1 ? 1 : 0)], b = pixels[i + (ch > 2 ? 2 : 0)];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b; sum += lum; sumSq += lum * lum; min = Math.min(min, lum); max = Math.max(max, lum); n++;
    if (r >= 254 && g >= 254 && b >= 254) white++; if (r <= 1 && g <= 1 && b <= 1) black++; if (n % 97 === 0) lums.push(lum);
  }
  const mean = sum / n; const variance = sumSq / n - mean * mean; const std = Math.sqrt(Math.max(0, variance));
  lums.sort((a, b) => a - b); const p5 = lums[Math.floor(0.05 * (lums.length - 1))]; const p95 = lums[Math.floor(0.95 * (lums.length - 1))];
  const whiteFrac = white / n; const blackFrac = black / n;
  // rejection rules (programmatic; NOT visual qualification; necessary-not-sufficient)
  const blank = std < 2.0;                                  // ~uniform image
  const overexposed = whiteFrac > 0.92 || (mean > 245 && std < 12); // mostly white
  const underexposed = blackFrac > 0.92 || (mean < 10 && std < 12); // mostly black
  const lowContrast = (max - min) < 24;
  const rejected = blank || overexposed || underexposed || lowContrast;
  return { path, width, height, bitDepth: png.bitDepth, colorType: png.colorType, pixels: n, meanLuma: +mean.toFixed(2), stdLuma: +std.toFixed(2), minLuma: +min.toFixed(2), maxLuma: +max.toFixed(2), p5Luma: +(+p5 || 0).toFixed(2), p95Luma: +(+p95 || 0).toFixed(2), whiteFrac: +whiteFrac.toFixed(4), blackFrac: +blackFrac.toFixed(4), blank, overexposed, underexposed, lowContrast, rejected, note: 'programmatic rejection of blank/overexposed/underexposed/low-contrast; NOT visual qualification; necessary-not-sufficient' };
}

const args = process.argv.slice(2);
if (args.length) { for (const p of args) { try { console.log(JSON.stringify(analyzePng(p))); } catch (e) { console.log(JSON.stringify({ path: p, error: String(e.message), rejected: true })); } } }
