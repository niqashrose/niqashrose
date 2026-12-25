import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSPARENT_INDEX,
  buildBannerPalette,
  encodeTransparentGif,
  lzwEncodeGif,
  quantizeRgbaToPalette,
} from './animatedBannerGifExporter';

describe('animatedBannerGifExporter (GIF89a transparent encoder)', () => {
  it('builds a valid 256-color RGB palette (768 bytes)', () => {
    const palette = buildBannerPalette();
    assert.equal(palette.length, 256 * 3);
  });

  it('quantizes transparent pixels to TRANSPARENT_INDEX and opaque red/white pixels to non-zero indices', () => {
    const palette = buildBannerPalette();
    // 3 pixels: transparent, glossy red, pure white
    const rgba = new Uint8ClampedArray([
      255, 255, 255, 0,
      240, 16, 30, 255,
      255, 255, 255, 255,
    ]);
    const indexed = quantizeRgbaToPalette(rgba, palette);
    assert.equal(indexed[0], TRANSPARENT_INDEX);
    assert.ok(indexed[1] > 0, 'opaque red should not map to transparent index');
    assert.ok(indexed[2] > 0, 'opaque white should not map to transparent index');
    assert.notEqual(indexed[1], indexed[2], 'red and white should quantize to distinct indices');
  });

  it('encodes LZW stream starting with minCodeSize=8 and ending with 0x00 terminator', () => {
    const indices = new Uint8Array(64).fill(5);
    const lzw = lzwEncodeGif(indices, 8);
    assert.equal(lzw[0], 8);
    assert.equal(lzw[lzw.length - 1], 0x00);
    assert.ok(lzw.length > 4);
  });

  it('encodes multi-frame transparent GIF89a with NETSCAPE2.0 loop, GCE transparency, and trailer', () => {
    const w = 16;
    const h = 8;
    const frame1 = new Uint8ClampedArray(w * h * 4);
    const frame2 = new Uint8ClampedArray(w * h * 4);

    // Draw red pixel in frame1 and white+mint pixel in frame2, rest transparent
    frame1[0] = 240;
    frame1[1] = 20;
    frame1[2] = 30;
    frame1[3] = 255;

    frame2[4] = 180;
    frame2[5] = 245;
    frame2[6] = 210;
    frame2[7] = 255;

    const gif = encodeTransparentGif(w, h, [frame1, frame2], 8);
    const ascii = Buffer.from(gif).toString('latin1');

    // Magic header
    assert.equal(ascii.slice(0, 6), 'GIF89a');
    // NETSCAPE2.0 infinite loop extension
    assert.ok(ascii.includes('NETSCAPE2.0'));
    // Trailer byte
    assert.equal(gif[gif.length - 1], 0x3b);

    // Count Graphic Control Extensions (0x21 0xF9 0x04 0x09) -> 2 frames with disposal=2 + transparency=1
    let gceCount = 0;
    for (let i = 0; i < gif.length - 4; i++) {
      if (gif[i] === 0x21 && gif[i + 1] === 0xf9 && gif[i + 2] === 0x04 && gif[i + 3] === 0x09) {
        gceCount++;
      }
    }
    assert.equal(gceCount, 2);
  });

  it('rejects empty frame arrays or invalid dimensions', () => {
    assert.throws(() => encodeTransparentGif(0, 10, [new Uint8ClampedArray(0)]));
    assert.throws(() => encodeTransparentGif(10, 10, []));
  });
});
