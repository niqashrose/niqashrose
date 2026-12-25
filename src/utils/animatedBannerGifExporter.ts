/**
 * Pure TypeScript GIF89a Animated Transparent GIF Encoder & Canvas Banner Exporter.
 * Zero external dependencies — supports full looping (NETSCAPE2.0) and per-frame
 * alpha transparency (GCE disposal=2, transparent index=0).
 */

export const TRANSPARENT_INDEX = 0;

/**
 * Builds a 256-entry RGB palette (768 bytes) tailored for glossy red, white,
 * mint-green shine, dark 3D shadow, and general anti-aliased edges.
 * Entry 0 is reserved as the transparent color key.
 */
export function buildBannerPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  let idx = 1; // index 0 = transparent

  const push = (r: number, g: number, b: number) => {
    if (idx >= 256) return;
    palette[idx * 3] = Math.max(0, Math.min(255, Math.round(r)));
    palette[idx * 3 + 1] = Math.max(0, Math.min(255, Math.round(g)));
    palette[idx * 3 + 2] = Math.max(0, Math.min(255, Math.round(b)));
    idx++;
  };

  // 1. Grayscale & pure white/black ramp (36 entries)
  for (let i = 0; i < 36; i++) {
    const v = Math.round((i / 35) * 255);
    push(v, v, v);
  }

  // 2. Deep crimson -> bright red -> glossy pink/white highlights (48 entries)
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    push(60 + t * 195, t * 35, t * 42);
  }
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    push(255, 36 + t * 214, 44 + t * 206);
  }

  // 3. Mint-green & emerald white shine ramp (32 entries)
  for (let i = 0; i < 32; i++) {
    const t = i / 31;
    push(95 + t * 155, 195 + t * 60, 145 + t * 105);
  }

  // 4. Red-to-mint transition & dark burgundy shadow accents (14 entries)
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    push(24 + t * 180, 12 + t * 90, 18 + t * 75);
  }

  // 5. Uniform 5x5x5 RGB cube (125 entries) for remaining slots -> total 1 + 36 + 48 + 32 + 14 + 125 = 256
  for (let r = 0; r < 5; r++) {
    for (let g = 0; g < 5; g++) {
      for (let b = 0; b < 5; b++) {
        push((r * 255) / 4, (g * 255) / 4, (b * 255) / 4);
      }
    }
  }

  return palette;
}

/**
 * Quantizes an RGBA pixel buffer into palette indices using Euclidean RGB distance.
 * Pixels with alpha < alphaThreshold map to TRANSPARENT_INDEX (0).
 */
export function quantizeRgbaToPalette(
  rgba: Uint8ClampedArray | Uint8Array,
  palette: Uint8Array,
  alphaThreshold = 96,
): Uint8Array {
  const pixelCount = Math.floor(rgba.length / 4);
  const indexed = new Uint8Array(pixelCount);

  for (let p = 0; p < pixelCount; p++) {
    const off = p * 4;
    const a = rgba[off + 3];
    if (a < alphaThreshold) {
      indexed[p] = TRANSPARENT_INDEX;
      continue;
    }

    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];

    let bestIdx = 1;
    let bestDist = Infinity;

    for (let c = 1; c < 256; c++) {
      const dr = r - palette[c * 3];
      const dg = g - palette[c * 3 + 1];
      const db = b - palette[c * 3 + 2];
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = c;
        if (dist === 0) break;
      }
    }

    indexed[p] = bestIdx;
  }

  return indexed;
}

/**
 * Encodes an indexed pixel array into GIF89a LZW sub-blocks (minCodeSize = 8).
 */
export function lzwEncodeGif(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize; // 256
  const eoiCode = clearCode + 1; // 257
  const maxTableSize = 4096;

  const outBytes: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emitCode = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      outBytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<number, number>();

  emitCode(clearCode, codeSize);

  if (indices.length > 0) {
    let prefix = indices[0];

    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      const found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
      } else {
        emitCode(prefix, codeSize);

        if (nextCode < maxTableSize) {
          dict.set(key, nextCode);
          nextCode++;
          if (nextCode > 1 << codeSize && codeSize < 12) {
            codeSize++;
          }
        } else {
          emitCode(clearCode, codeSize);
          dict = new Map<number, number>();
          codeSize = minCodeSize + 1;
          nextCode = eoiCode + 1;
        }

        prefix = k;
      }
    }

    emitCode(prefix, codeSize);
  }

  emitCode(eoiCode, codeSize);
  if (bitCount > 0) {
    outBytes.push(bitBuffer & 0xff);
  }

  // Wrap in GIF LZW sub-blocks (max 255 bytes each) + block terminator 0x00
  const blocks: number[] = [minCodeSize];
  let offset = 0;
  while (offset < outBytes.length) {
    const chunkLen = Math.min(255, outBytes.length - offset);
    blocks.push(chunkLen);
    for (let i = 0; i < chunkLen; i++) {
      blocks.push(outBytes[offset + i]);
    }
    offset += chunkLen;
  }
  blocks.push(0x00);

  return new Uint8Array(blocks);
}

/**
 * Encodes multiple RGBA frames into a valid looping transparent GIF89a Uint8Array.
 *
 * @param width Frame width in pixels
 * @param height Frame height in pixels
 * @param frames Array of RGBA Uint8ClampedArray/Uint8Array buffers (width * height * 4 each)
 * @param delayCs Frame delay in centiseconds (e.g. 8 = 80ms = 12.5fps)
 */
export function encodeTransparentGif(
  width: number,
  height: number,
  frames: ReadonlyArray<Uint8ClampedArray | Uint8Array>,
  delayCs = 8,
): Uint8Array {
  if (width <= 0 || height <= 0) {
    throw new Error('GIF dimensions must be positive integers');
  }
  if (frames.length === 0) {
    throw new Error('At least one frame is required to encode a GIF');
  }

  const palette = buildBannerPalette();
  const chunks: Uint8Array[] = [];

  // 1. GIF89a Header (6 bytes)
  chunks.push(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]));

  // 2. Logical Screen Descriptor (7 bytes)
  // Packed field: Global Color Table Flag=1, Color Res=7, Sort=0, GCT Size=7 (256 colors) -> 0xF7
  chunks.push(
    new Uint8Array([
      width & 0xff,
      (width >> 8) & 0xff,
      height & 0xff,
      (height >> 8) & 0xff,
      0xf7,
      TRANSPARENT_INDEX,
      0x00,
    ]),
  );

  // 3. Global Color Table (256 * 3 = 768 bytes)
  chunks.push(palette);

  // 4. NETSCAPE2.0 Infinite Loop Application Extension (19 bytes)
  chunks.push(
    new Uint8Array([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, // "NETSCAPE2.0"
      0x03, 0x01, 0x00, 0x00, 0x00, // Loop count = 0 (infinite)
    ]),
  );

  const clampedDelay = Math.max(2, Math.min(65535, Math.round(delayCs)));

  // 5. Encode each frame with Graphic Control Extension (transparent + disposal=2)
  for (const rgba of frames) {
    const expectedLen = width * height * 4;
    if (rgba.length !== expectedLen) {
      throw new Error(`Frame RGBA length mismatch: expected ${expectedLen}, got ${rgba.length}`);
    }

    // Graphic Control Extension (8 bytes)
    // Packed field: disposal=2 (010 << 2 = 0x08) | transparent flag (0x01) = 0x09
    chunks.push(
      new Uint8Array([
        0x21,
        0xf9,
        0x04,
        0x09,
        clampedDelay & 0xff,
        (clampedDelay >> 8) & 0xff,
        TRANSPARENT_INDEX,
        0x00,
      ]),
    );

    // Image Descriptor (10 bytes)
    chunks.push(
      new Uint8Array([
        0x2c,
        0x00, 0x00, // left
        0x00, 0x00, // top
        width & 0xff,
        (width >> 8) & 0xff,
        height & 0xff,
        (height >> 8) & 0xff,
        0x00, // no local color table, non-interlaced
      ]),
    );

    const indexed = quantizeRgbaToPalette(rgba, palette);
    const lzwData = lzwEncodeGif(indexed, 8);
    chunks.push(lzwData);
  }

  // 6. GIF Trailer (1 byte)
  chunks.push(new Uint8Array([0x3b]));

  // Merge all chunks into one contiguous Uint8Array
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const result = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    result.set(c, pos);
    pos += c.length;
  }

  return result;
}

import {
  WAVE_BANNER_LOGICAL_HEIGHT,
  computeWaveBannerLogicalWidth,
  draw3DWaveBannerFrame,
} from './waveBannerRenderer';

/**
 * Browser-side renderer: draws looping transparent 3D rolling-wave frames onto an
 * offscreen canvas and encodes them into a transparent GIF Blob.
 */
export async function exportGothicBannerToTransparentGif(options: {
  text: string;
  width?: number;
  height?: number;
  frameCount?: number;
  delayCs?: number;
}): Promise<Blob> {
  const text = options.text || 'Download Android APK';
  const width = options.width ?? computeWaveBannerLogicalWidth(text);
  const height = options.height ?? WAVE_BANNER_LOGICAL_HEIGHT;
  const frameCount = options.frameCount ?? 22;
  const delayCs = options.delayCs ?? 8;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback font if font API fails
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const frames: Uint8ClampedArray[] = [];

  for (let f = 0; f < frameCount; f++) {
    const progress = f / frameCount;
    draw3DWaveBannerFrame(ctx, text, width, height, progress);
    const imgData = ctx.getImageData(0, 0, width, height);
    frames.push(new Uint8ClampedArray(imgData.data));
  }

  const gifBytes = encodeTransparentGif(width, height, frames, delayCs);
  const arrayBuf = gifBytes.buffer.slice(
    gifBytes.byteOffset,
    gifBytes.byteOffset + gifBytes.byteLength,
  ) as ArrayBuffer;
  return new Blob([arrayBuf], { type: 'image/gif' });
}

export function triggerGifDownload(blob: Blob, filename = 'download-android-apk-animated.gif') {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
