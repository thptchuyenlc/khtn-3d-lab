import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUILD_DIR = path.resolve(__dirname, '..', 'build');
fs.mkdirSync(BUILD_DIR, { recursive: true });

// Standard IEEE 802.3 CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function blend(dst, r, g, b, a) {
  const sa = clamp01(a);
  if (sa <= 0) return;
  const inv = 1 - sa;
  dst[0] = dst[0] * inv + r * sa;
  dst[1] = dst[1] * inv + g * sa;
  dst[2] = dst[2] * inv + b * sa;
  dst[3] = sa + dst[3] * inv;
}

/** Evaluates KhoaHoc3D THCS glowing 3D atom emblem at normalized coords u,v in [-1, 1]. */
function sampleIcon(u, v) {
  const col = [0, 0, 0, 0];

  // 1. Rounded square dark-navy laboratory tile SDF
  const half = 0.88;
  const rad = 0.24;
  const qx = Math.abs(u) - (half - rad);
  const qy = Math.abs(v) - (half - rad);
  const sdfTile = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  const tileMask = 1 - smoothstep(-0.015, 0.015, sdfTile);
  if (tileMask <= 0) return col;

  // Deep slate-blue radial + vertical gradient
  const distCenter = Math.hypot(u, v);
  const radial = 1 - clamp01(distCenter * 0.9);
  const bgR = 11 + (28 - 11) * radial + (v < 0 ? 8 * (-v) : 0);
  const bgG = 19 + (45 - 19) * radial + (v < 0 ? 12 * (-v) : 0);
  const bgB = 38 + (74 - 38) * radial + (v < 0 ? 22 * (-v) : 0);
  blend(col, bgR, bgG, bgB, tileMask);

  // Subtle teal inner rim highlight
  const rim = (1 - smoothstep(0.0, 0.032, Math.abs(sdfTile + 0.02))) * tileMask;
  blend(col, 56, 189, 248, rim * 0.35);

  // Soft center ambient cyan glow
  const glow = Math.exp(-distCenter * distCenter * 4.5) * tileMask;
  blend(col, 14, 165, 233, glow * 0.28);

  // 2. Three 3D tilted elliptical electron orbits (0 deg, 60 deg, 120 deg)
  const rx = 0.64;
  const ry = 0.245;
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  const orbitColors = [
    [56, 189, 248],  // sky-400 (Physics)
    [52, 211, 153],  // emerald-400 (Biology)
    [129, 140, 248]  // indigo-400 (Chemistry)
  ];

  for (let i = 0; i < 3; i++) {
    const ca = Math.cos(angles[i]);
    const sa = Math.sin(angles[i]);
    const x = u * ca - v * sa;
    const y = u * sa + v * ca;

    // Approximate Euclidean distance to ellipse (x/rx)^2 + (y/ry)^2 = 1
    const nx = x / rx;
    const ny = y / ry;
    const f = Math.hypot(nx, ny);
    const grad = Math.hypot(nx / rx, ny / ry) || 1;
    const d = Math.abs(f - 1) / grad;

    const stroke = (1 - smoothstep(0.022, 0.044, d)) * tileMask;
    const halo = Math.exp(-d * d * 280) * 0.38 * tileMask;
    const [cr, cg, cb] = orbitColors[i];
    blend(col, cr, cg, cb, halo);
    blend(col, Math.min(255, cr + 35), Math.min(255, cg + 35), Math.min(255, cb + 25), stroke * 0.95);
  }

  // 3. Three orbiting electron beads
  const electrons = [
    { angle: 0, t: 0.45, color: [125, 211, 252] },
    { angle: Math.PI / 3, t: 2.35, color: [110, 231, 183] },
    { angle: (2 * Math.PI) / 3, t: 4.55, color: [199, 210, 254] }
  ];
  for (const e of electrons) {
    const lx = Math.cos(e.t) * rx;
    const ly = Math.sin(e.t) * ry;
    const ca = Math.cos(-e.angle);
    const sa = Math.sin(-e.angle);
    const ex = lx * ca - ly * sa;
    const ey = lx * sa + ly * ca;
    const de = Math.hypot(u - ex, v - ey);
    const eGlow = Math.exp(-de * de * 80) * 0.6 * tileMask;
    const eCore = (1 - smoothstep(0.055, 0.082, de)) * tileMask;
    blend(col, e.color[0], e.color[1], e.color[2], eGlow);
    blend(col, 240, 249, 255, eCore);
  }

  // 4. Luminous 3D nucleus sphere at center
  const dn = Math.hypot(u, v);
  const nGlow = Math.exp(-dn * dn * 18) * 0.65 * tileMask;
  const nBody = (1 - smoothstep(0.145, 0.175, dn)) * tileMask;
  blend(col, 56, 189, 248, nGlow);
  if (nBody > 0) {
    const spec = Math.exp(-(Math.hypot(u + 0.045, v + 0.05) ** 2) * 120);
    const nr = Math.min(255, 37 + 190 * spec);
    const ng = Math.min(255, 195 + 60 * spec);
    const nb = Math.min(255, 250 + 5 * spec);
    blend(col, nr, ng, nb, nBody);
  }

  return col;
}

function renderRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  // 2x2 supersampling for silky anti-aliased edges
  const offsets = [
    [-0.25, -0.25],
    [0.25, -0.25],
    [-0.25, 0.25],
    [0.25, 0.25]
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const [ox, oy] of offsets) {
        const u = ((x + 0.5 + ox) / size) * 2 - 1;
        const v = ((y + 0.5 + oy) / size) * 2 - 1;
        const s = sampleIcon(u, v);
        r += s[0] * s[3];
        g += s[1] * s[3];
        b += s[2] * s[3];
        a += s[3];
      }
      a /= 4;
      const idx = (y * size + x) * 4;
      if (a > 0.001) {
        buf[idx] = Math.round(Math.min(255, r / (4 * a)));
        buf[idx + 1] = Math.round(Math.min(255, g / (4 * a)));
        buf[idx + 2] = Math.round(Math.min(255, b / (4 * a)));
        buf[idx + 3] = Math.round(Math.min(255, a * 255));
      }
    }
  }
  return buf;
}

/** Packs multiple PNG buffers into a valid Windows .ICO file. */
function buildIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  let offset = header.length;
  for (let i = 0; i < count; i++) {
    const { size, png } = entries[i];
    const base = 6 + i * 16;
    header[base] = size >= 256 ? 0 : size;
    header[base + 1] = size >= 256 ? 0 : size;
    header[base + 2] = 0;
    header[base + 3] = 0;
    header.writeUInt16LE(1, base + 4);  // color planes
    header.writeUInt16LE(32, base + 6); // bits per pixel
    header.writeUInt32LE(png.length, base + 8);
    header.writeUInt32LE(offset, base + 12);
    offset += png.length;
  }

  return Buffer.concat([header, ...entries.map((e) => e.png)]);
}

const png512 = encodePng(512, 512, renderRgba(512));
const png256 = encodePng(256, 256, renderRgba(256));
const png64 = encodePng(64, 64, renderRgba(64));
const png48 = encodePng(48, 48, renderRgba(48));
const png32 = encodePng(32, 32, renderRgba(32));
const png16 = encodePng(16, 16, renderRgba(16));

fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), png512);
fs.writeFileSync(path.join(BUILD_DIR, 'tray.png'), png64);
fs.writeFileSync(
  path.join(BUILD_DIR, 'icon.ico'),
  buildIco([
    { size: 256, png: png256 },
    { size: 64, png: png64 },
    { size: 48, png: png48 },
    { size: 32, png: png32 },
    { size: 16, png: png16 }
  ])
);

console.log('Generated build/icon.png (512x512), build/tray.png (64x64), and build/icon.ico (multi-res).');
