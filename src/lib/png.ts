/*
 * Minimal PNG reader and writer with no dependencies, for the Team Builder link preview
 * (functions/teambuilder-card). It reads the PokeAPI sprites (palette or RGB(A), 8 bits or
 * less, not interlaced) and writes an RGB image. Compression uses the browser/Workers
 * CompressionStream ("deflate" is the zlib format PNG needs).
 */

export interface Image {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel. */
  data: Uint8Array;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const body = new Response(new Uint8Array(bytes)).body!.pipeThrough(stream);
  return new Uint8Array(await new Response(body).arrayBuffer());
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export async function decodePng(bytes: Uint8Array): Promise<Image> {
  if (SIGNATURE.some((b, i) => bytes[i] !== b)) throw new Error('Not a PNG.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0,
    height = 0,
    depth = 8,
    type = 6;
  let palette: Uint8Array = new Uint8Array(0);
  let alpha: Uint8Array = new Uint8Array(0);
  const idat: Uint8Array[] = [];
  let at = 8;
  while (at < bytes.length) {
    const length = view.getUint32(at);
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const chunk = bytes.subarray(at + 8, at + 8 + length);
    if (name === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      depth = chunk[8];
      type = chunk[9];
      if (chunk[12] !== 0) throw new Error('Interlaced PNGs are not supported.');
    } else if (name === 'PLTE') palette = chunk;
    else if (name === 'tRNS') alpha = chunk;
    else if (name === 'IDAT') idat.push(chunk);
    else if (name === 'IEND') break;
    at += 12 + length;
  }
  const channels = CHANNELS[type];
  if (!channels || depth > 8) throw new Error(`Unsupported PNG (type ${type}, depth ${depth}).`);
  const joined = new Uint8Array(idat.reduce((n, c) => n + c.length, 0));
  idat.reduce((offset, c) => (joined.set(c, offset), offset + c.length), 0);
  const raw = await pipe(joined, new DecompressionStream('deflate'));

  const rowBytes = Math.ceil((width * channels * depth) / 8);
  const bpp = Math.max(1, (channels * depth) / 8);
  const rows = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (rowBytes + 1)];
    const line = raw.subarray(y * (rowBytes + 1) + 1, (y + 1) * (rowBytes + 1));
    const out = rows.subarray(y * rowBytes, (y + 1) * rowBytes);
    const prev = y ? rows.subarray((y - 1) * rowBytes, y * rowBytes) : new Uint8Array(rowBytes);
    for (let x = 0; x < rowBytes; x++) {
      const a = x >= bpp ? out[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a),
          pb = Math.abs(p - b),
          pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[x] = v & 255;
    }
  }

  const data = new Uint8Array(width * height * 4);
  const sample = (row: Uint8Array, index: number) => {
    if (depth === 8) return row[index];
    const bit = index * depth;
    return (row[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
  };
  const scale = depth < 8 && type !== 3 ? 255 / ((1 << depth) - 1) : 1;
  for (let y = 0; y < height; y++) {
    const row = rows.subarray(y * rowBytes, (y + 1) * rowBytes);
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      if (type === 3) {
        const i = sample(row, x);
        data[o] = palette[i * 3];
        data[o + 1] = palette[i * 3 + 1];
        data[o + 2] = palette[i * 3 + 2];
        data[o + 3] = i < alpha.length ? alpha[i] : 255;
      } else if (type === 0 || type === 4) {
        const g = sample(row, x * channels) * scale;
        data[o] = data[o + 1] = data[o + 2] = g;
        data[o + 3] = type === 4 ? row[x * 2 + 1] : 255;
      } else {
        data[o] = row[x * channels];
        data[o + 1] = row[x * channels + 1];
        data[o + 2] = row[x * channels + 2];
        data[o + 3] = type === 6 ? row[x * 4 + 3] : 255;
      }
    }
  }
  return { width, height, data };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(name: string, body: Uint8Array) {
  const out = new Uint8Array(12 + body.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  out.set(
    [...name].map((ch) => ch.charCodeAt(0)),
    4,
  );
  out.set(body, 8);
  view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
  return out;
}

/** Writes the image as an 8-bit RGB PNG (alpha is dropped). */
export async function encodePng({ width, height, data }: Image): Promise<Uint8Array> {
  const raw = new Uint8Array((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 3 + 1);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      raw.set([data[i], data[i + 1], data[i + 2]], row + 1 + x * 3);
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 2, 0, 0, 0], 8);
  const parts = [
    new Uint8Array(SIGNATURE),
    chunk('IHDR', header),
    chunk('IDAT', await pipe(raw, new CompressionStream('deflate'))),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((offset, p) => (out.set(p, offset), offset + p.length), 0);
  return out;
}

export function createImage(width: number, height: number, rgb: [number, number, number]): Image {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 255], i);
  return { width, height, data };
}

export function fillRect(
  image: Image,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rgb: [number, number, number],
) {
  for (let y = Math.max(0, y0); y < Math.min(image.height, y0 + h); y++)
    for (let x = Math.max(0, x0); x < Math.min(image.width, x0 + w); x++)
      image.data.set(rgb, (y * image.width + x) * 4);
}

/** Draws a sprite scaled by a whole number (pixel art stays sharp), blending its alpha. */
export function drawScaled(target: Image, sprite: Image, left: number, top: number, scale: number) {
  for (let sy = 0; sy < sprite.height; sy++)
    for (let sx = 0; sx < sprite.width; sx++) {
      const s = (sy * sprite.width + sx) * 4;
      const a = sprite.data[s + 3] / 255;
      if (!a) continue;
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const x = left + sx * scale + dx,
            y = top + sy * scale + dy;
          if (x < 0 || y < 0 || x >= target.width || y >= target.height) continue;
          const t = (y * target.width + x) * 4;
          for (let c = 0; c < 3; c++)
            target.data[t + c] = Math.round(sprite.data[s + c] * a + target.data[t + c] * (1 - a));
        }
    }
}

/** Box of the visible pixels, so sprites can be centered regardless of their padding. */
export function visibleBox(image: Image) {
  let minX = image.width,
    minY = image.height,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < image.height; y++)
    for (let x = 0; x < image.width; x++)
      if (image.data[(y * image.width + x) * 4 + 3]) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
  return maxX < 0
    ? { x: 0, y: 0, width: image.width, height: image.height }
    : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
