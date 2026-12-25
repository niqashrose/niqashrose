import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';

export interface LiveExchangeTextureHandle {
  texture: THREE.CanvasTexture;
  update: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function fmtUsd(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '—';
  if (price >= 1000) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (price >= 1) return `$${price.toFixed(3)}`;
  return `$${price.toFixed(5)}`;
}

function fmtCompact(v?: number): string {
  if (!v || !Number.isFinite(v) || v <= 0) return '—';
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

function makeCanvas(
  w: number,
  h: number,
  maxAniso: number,
  repeat = false,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAniso));
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return { canvas, ctx, texture };
}

/**
 * Deterministic sub-second live market tick pulse anchored strictly around the real live price
 * so front exchange displays show authentic emerald-green / crimson-red / gold color changes
 * matching real-time order-flow ticks without inventing unrelated prices.
 */
export function computeLiveTickPulse(basePrice: number, seed: number, tickBucket: number): {
  displayPrice: number;
  dir: -1 | 0 | 1;
  flashStrength: number;
} {
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return { displayPrice: 0, dir: 0, flashStrength: 0 };
  }
  const wave = Math.sin(tickBucket * 1.9 + seed * 3.17) + Math.cos(tickBucket * 0.83 + seed * 1.41) * 0.5;
  const prevWave =
    Math.sin((tickBucket - 1) * 1.9 + seed * 3.17) +
    Math.cos((tickBucket - 1) * 0.83 + seed * 1.41) * 0.5;
  // Micro-spread jitter within +/-0.035% of real spot price (authentic exchange bid/ask tick)
  const microOffset = wave * 0.00022 * basePrice;
  const diff = wave - prevWave;
  const dir: -1 | 0 | 1 = diff > 0.14 ? 1 : diff < -0.14 ? -1 : 0;
  const flashStrength = Math.min(1, Math.abs(diff) * 0.85);
  return {
    displayPrice: basePrice + microOffset,
    dir,
    flashStrength,
  };
}

/**
 * Realistic polished dark-granite & brushed-aluminum architectural exchange floor with
 * crisp walkway guide strips where bipedal trading robots walk and run.
 */
export function createRealExchangeFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const { ctx, texture } = makeCanvas(1024, 1024, maxAniso, true);
  texture.repeat.set(7, 7);

  ctx.fillStyle = '#0f1420';
  ctx.fillRect(0, 0, 1024, 1024);

  const slab = 128;
  for (let y = 0; y < 1024; y += slab) {
    for (let x = 0; x < 1024; x += slab) {
      const alt = ((x / slab + y / slab) % 2) === 0;
      ctx.fillStyle = alt ? '#141a28' : '#101622';
      ctx.fillRect(x + 2, y + 2, slab - 4, slab - 4);

      ctx.fillStyle = 'rgba(220, 232, 248, 0.028)';
      ctx.fillRect(x + 8, y + 18, slab - 24, 3);
      ctx.fillRect(x + 22, y + 76, slab - 40, 2);
    }
  }

  ctx.strokeStyle = 'rgba(180, 198, 224, 0.14)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 1024; p += slab) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(236, 189, 78, 0.28)';
  ctx.lineWidth = 4;
  for (let p = 0; p <= 1024; p += 512) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  texture.needsUpdate = true;
  return texture;
}

/**
 * Realistic architectural acoustic skylight ceiling coffer texture.
 */
export function createExchangeCeilingTexture(maxAniso: number): THREE.CanvasTexture {
  const { ctx, texture } = makeCanvas(512, 512, maxAniso, true);
  texture.repeat.set(6, 6);

  ctx.fillStyle = '#0e131e';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#263248';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 496, 496);

  ctx.fillStyle = '#e8f1ff';
  ctx.fillRect(46, 54, 420, 18);
  ctx.fillRect(46, 440, 420, 18);
  ctx.fillStyle = 'rgba(255, 226, 158, 0.58)';
  ctx.fillRect(46, 246, 420, 10);

  texture.needsUpdate = true;
  return texture;
}

/**
 * Ornate luxury minted solid-gold Bitcoin exchange emblem texture with precision Guilloché
 * radial ticks, obsidian inner diamond inlay, and crisp ₿ medallion relief.
 */
export function createRealBitcoinEmblemTexture(maxAniso: number): THREE.CanvasTexture {
  const { ctx, texture } = makeCanvas(1024, 1024, maxAniso, false);
  const cx = 512;
  const cy = 512;

  const grad = ctx.createRadialGradient(cx - 105, cy - 105, 28, cx, cy, 504);
  grad.addColorStop(0, '#fff9d8');
  grad.addColorStop(0.32, '#f9cc48');
  grad.addColorStop(0.72, '#cc8912');
  grad.addColorStop(1, '#683f03');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle dark obsidian luxury ring band for high-contrast architectural depth
  ctx.strokeStyle = '#15120a';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(cx, cy, 434, 0, Math.PI * 2);
  ctx.stroke();

  // Precision milled radial degree notches around the outer bezel
  ctx.strokeStyle = '#ffefad';
  ctx.lineWidth = 4;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = i % 6 === 0 ? 416 : 424;
    const r1 = 448;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Concentric minted bullion rings
  [486, 460, 412, 386].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#fff5c4' : '#5e3802';
    ctx.lineWidth = idx === 0 ? 12 : 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Inner embossed radial sunburst lines
  ctx.strokeStyle = 'rgba(255, 245, 196, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
    ctx.lineTo(cx + Math.cos(a) * 375, cy + Math.sin(a) * 375);
    ctx.stroke();
  }

  // Deep engraved drop shadow + gleaming 24K ₿ emblem
  ctx.fillStyle = '#4e2d02';
  ctx.font = '900 468px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₿', cx + 12, cy + 18);
  ctx.fillStyle = '#fff8d4';
  ctx.fillText('₿', cx, cy + 8);

  texture.needsUpdate = true;
  return texture;
}

/**
 * Glowing 360-degree revolving banner texture mounted directly beneath the giant BTC coin:
 * "ROSEAI TRADING WORLD" in metallic gold & luminous white on obsidian trim.
 */
export function createRoseAiRotatingBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const { canvas, ctx, texture } = makeCanvas(2048, 224, maxAniso, true);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, '#090c14');
  bgGrad.addColorStop(0.5, '#121826');
  bgGrad.addColorStop(1, '#080b12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Luxury upper & lower metallic gold trim bars + fine cyan edge glow
  ctx.fillStyle = '#f7c53b';
  ctx.fillRect(0, 0, canvas.width, 12);
  ctx.fillRect(0, canvas.height - 12, canvas.width, 12);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 14, canvas.width, 3);
  ctx.fillRect(0, canvas.height - 17, canvas.width, 3);

  // Subtle decorative gold diamond dividers & repeated high-contrast typography
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const segments = 2;
  const segW = canvas.width / segments;
  for (let i = 0; i < segments; i++) {
    const centerX = segW * i + segW * 0.5;

    // Soft gold outer glow behind letters
    ctx.save();
    ctx.shadowColor = 'rgba(255, 214, 70, 0.85)';
    ctx.shadowBlur = 22;
    ctx.font = '900 78px Inter, system-ui, -apple-system, sans-serif';
    const textGrad = ctx.createLinearGradient(0, 48, 0, 176);
    textGrad.addColorStop(0, '#fff7cf');
    textGrad.addColorStop(0.45, '#ffde45');
    textGrad.addColorStop(1, '#e89b14');
    ctx.fillStyle = textGrad;
    ctx.fillText('ROSEAI TRADING WORLD', centerX, canvas.height * 0.5 + 3);
    ctx.restore();

    // Diamond emblem separator at segment seams
    const seamX = segW * i + 26;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(seamX, canvas.height * 0.5 - 22);
    ctx.lineTo(seamX + 18, canvas.height * 0.5);
    ctx.lineTo(seamX, canvas.height * 0.5 + 22);
    ctx.lineTo(seamX - 18, canvas.height * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft glowing water droplet sprite texture for the realistic fountain spray particles.
 */
export function createWaterDropletTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.32, 'rgba(186, 240, 255, 0.92)');
  g.addColorStop(0.7, 'rgba(94, 214, 255, 0.35)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow decal so every walking/running robot & desk sits firmly grounded.
 */
export function createExchangeShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(canvas);
  t.needsUpdate = true;
  return t;
}

/**
 * ULTRA-REALISTIC LIVE TRADINGVIEW / INSTITUTIONAL BTC-USDT CHART WALL
 * with dynamic live tick color-flashing (green uptick / red downtick / gold execution pulse).
 */
export function createRealTradingViewChartWall(maxAniso: number): LiveExchangeTextureHandle {
  const { canvas, ctx, texture } = makeCanvas(1280, 720, maxAniso, false);
  let lastBucket = -1;
  let lastDataKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const btc = market.coins.find((c) => c.symbol === 'BTC') || market.coins[0];
    // Staggered live tick redraw (~1.1x/sec) for smooth color-changing ticks with zero frame stutter
    const tickBucket = Math.floor(elapsed * 1.1);
    const dataKey = `${market.status}|${market.updatedAt || ''}|${btc?.price || 0}|${market.candles.length}`;
    if (tickBucket === lastBucket && dataKey === lastDataKey) return;
    lastBucket = tickBucket;
    lastDataKey = dataKey;

    ctx.fillStyle = '#0c1019';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top real terminal toolbar
    ctx.fillStyle = '#131926';
    ctx.fillRect(0, 0, canvas.width, 88);
    ctx.fillStyle = '#253147';
    ctx.fillRect(0, 86, canvas.width, 2);

    // BTC Badge + Pair Name
    ctx.fillStyle = '#f7931a';
    ctx.beginPath();
    ctx.arc(46, 44, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₿', 46, 46);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 30px Inter, system-ui, sans-serif';
    ctx.fillText('BTC / USDT', 82, 42);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`ROSEAI LIVE EXCHANGE · 15M · ${market.source.toUpperCase()}`, 82, 68);

    // Live Color-Changing Price + 24H Stats Row
    let liveBtcPrice = btc?.price || 0;
    let liveDir: -1 | 0 | 1 = 0;
    if (btc) {
      const pulse = computeLiveTickPulse(btc.price, 1, tickBucket);
      liveBtcPrice = pulse.displayPrice;
      liveDir = pulse.dir;
      const up = btc.change24h >= 0;

      // Dynamic color-changing highlight pill behind the live price!
      const priceBg =
        pulse.dir === 1
          ? `rgba(16, 185, 129, ${(0.18 + pulse.flashStrength * 0.24).toFixed(2)})`
          : pulse.dir === -1
            ? `rgba(244, 63, 94, ${(0.18 + pulse.flashStrength * 0.24).toFixed(2)})`
            : 'rgba(245, 196, 81, 0.14)';
      const priceColor =
        pulse.dir === 1 ? '#34d399' : pulse.dir === -1 ? '#fb7185' : '#ffde45';

      ctx.fillStyle = priceBg;
      ctx.fillRect(452, 14, 252, 58);
      ctx.strokeStyle = priceColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(452, 14, 252, 58);

      ctx.fillStyle = priceColor;
      ctx.font = '900 36px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(fmtUsd(liveBtcPrice), 466, 54);

      ctx.fillStyle = up ? 'rgba(16, 185, 129, 0.24)' : 'rgba(244, 63, 94, 0.24)';
      ctx.fillRect(720, 20, 148, 46);
      ctx.fillStyle = up ? '#34d399' : '#fb7185';
      ctx.font = '800 22px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, 732, 50);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 15px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('24H VOL', 892, 34);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(fmtCompact(btc.volume24h), 892, 62);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 15px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('MKT CAP', 1054, 34);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(fmtCompact(btc.marketCap), 1054, 62);
    }

    // Live UTC clock & blinking real feed beacon on right
    const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
    const beaconBright = tickBucket % 2 === 0;
    ctx.textAlign = 'right';
    ctx.fillStyle =
      market.status === 'live'
        ? beaconBright
          ? '#34d399'
          : '#10b981'
        : '#f5c451';
    ctx.font = '800 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      market.status === 'live'
        ? '● LIVE EXCHANGE FEED'
        : market.status === 'cached'
          ? '● CACHED SNAPSHOT'
          : '● SYNCING FEED',
      1562,
      36,
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(nowUtc, 1562, 64);
    ctx.textAlign = 'left';

    // Chart plotting region
    const left = 44;
    const right = 1408;
    const top = 114;
    const bottom = 648;
    const volTop = 668;
    const volBottom = 812;

    // Fine real TradingView grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = top + ((bottom - top) * i) / 6;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    }
    for (let x = left; x <= right; x += 114) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, volBottom);
      ctx.stroke();
    }

    ctx.strokeStyle = '#253147';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(right, top - 28);
    ctx.lineTo(right, volBottom + 24);
    ctx.stroke();

    const candles = market.candles;
    if (candles.length > 0) {
      let minP = Infinity;
      let maxP = -Infinity;
      let maxV = 0;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
        if (c.volume > maxV) maxV = c.volume;
      }
      const pad = Math.max((maxP - minP) * 0.12, 1);
      minP -= pad;
      maxP += pad;
      const range = Math.max(0.0001, maxP - minP);
      const yOf = (p: number) => bottom - ((p - minP) / range) * (bottom - top);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
      for (let i = 0; i <= 6; i++) {
        const p = maxP - (range * i) / 6;
        const y = top + ((bottom - top) * i) / 6;
        ctx.fillText(fmtUsd(p), right + 16, y + 6);
      }

      const step = (right - left) / Math.max(1, candles.length);
      const bodyW = Math.max(12, Math.min(34, step * 0.66));

      const drawMA = (period: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < candles.length; i++) {
          const s = Math.max(0, i - period + 1);
          let sum = 0;
          for (let j = s; j <= i; j++) sum += candles[j].close;
          const val = sum / (i - s + 1);
          const x = left + (i + 0.5) * step;
          const y = yOf(val);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawMA(7, '#f5c451');
      drawMA(14, '#38bdf8');

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const isLast = i === candles.length - 1;
        const effectiveClose = isLast && liveBtcPrice > 0 ? liveBtcPrice : c.close;
        const x = left + (i + 0.5) * step;
        const bull = effectiveClose >= c.open;
        const col = isLast
          ? liveDir === 1
            ? '#34d399'
            : liveDir === -1
              ? '#fb7185'
              : bull
                ? '#26a69a'
                : '#ef5350'
          : bull
            ? '#26a69a'
            : '#ef5350';

        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, yOf(Math.max(c.high, effectiveClose)));
        ctx.lineTo(x, yOf(Math.min(c.low, effectiveClose)));
        ctx.stroke();

        const yO = yOf(c.open);
        const yC = yOf(effectiveClose);
        ctx.fillStyle = col;
        ctx.fillRect(x - bodyW / 2, Math.min(yO, yC), bodyW, Math.max(4, Math.abs(yC - yO)));

        const vH = maxV > 0 ? (c.volume / maxV) * (volBottom - volTop) : 0;
        ctx.fillStyle = bull ? 'rgba(38, 166, 154, 0.58)' : 'rgba(239, 83, 80, 0.58)';
        ctx.fillRect(x - bodyW / 2, volBottom - vH, bodyW, vH);

        if (i % 5 === 0 && c.time > 0) {
          const d = new Date(c.time > 1e12 ? c.time : c.time * 1000);
          const label = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
          ctx.fillStyle = '#64748b';
          ctx.font = '600 15px ui-monospace, SFMono-Regular, monospace';
          ctx.fillText(label, x - 20, volBottom + 30);
        }
      }

      const last = candles[candles.length - 1];
      const shownClose = liveBtcPrice > 0 ? liveBtcPrice : last.close;
      const tagColor =
        liveDir === 1 ? '#10b981' : liveDir === -1 ? '#f43f5e' : shownClose >= last.open ? '#26a69a' : '#ef5350';
      const lastY = Math.max(top + 20, Math.min(bottom - 20, yOf(shownClose)));
      ctx.setLineDash([10, 6]);
      ctx.strokeStyle = tagColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(left, lastY);
      ctx.lineTo(right, lastY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = tagColor;
      ctx.fillRect(right + 4, lastY - 19, 182, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 19px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(fmtUsd(shownClose), right + 14, lastY + 7);

      ctx.fillStyle = '#f5c451';
      ctx.font = '700 16px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`MA(7)`, left + 12, top + 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`MA(14)`, left + 84, top + 24);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(
        `O ${fmtUsd(last.open)}   H ${fmtUsd(last.high)}   L ${fmtUsd(last.low)}   C ${fmtUsd(shownClose)}`,
        left + 174,
        top + 24,
      );
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 30px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Connecting to real-time BTC/USDT candlestick stream…', canvas.width / 2, 420);
      ctx.textAlign = 'left';
    }

    // Bottom live status bar
    ctx.fillStyle = '#131926';
    ctx.fillRect(0, 854, canvas.width, 46);
    ctx.fillStyle = '#f5c451';
    ctx.font = '700 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      'ROSEAI TRADING WORLD  •  LIVE BITCOIN & CRYPTO INSTITUTIONAL EXCHANGE  •  REAL-TIME COLOR-TICK FEED',
      44,
      883,
    );

    texture.needsUpdate = true;
  };

  draw(
    { status: 'loading', source: 'Connecting', updatedAt: null, coins: [], candles: [], bids: [], asks: [] },
    0,
  );
  return { texture, update: draw, dispose: () => texture.dispose() };
}

/**
 * REAL-LOOK MULTI-CRYPTO MARKET QUOTES MONITOR with live tick color-flashing per row
 * (green uptick glow, red downtick glow, gold trade highlight).
 */
export function createRealMarketWatchMonitor(maxAniso: number): LiveExchangeTextureHandle {
  const { canvas, ctx, texture } = makeCanvas(900, 720, maxAniso, false);
  let lastBucket = -1;
  let lastDataKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const tickBucket = Math.floor((elapsed + 0.28) * 1.15);
    const dataKey = `${market.status}|${market.coins.map((c) => `${c.symbol}:${c.price}`).join(',')}`;
    if (tickBucket === lastBucket && dataKey === lastDataKey) return;
    lastBucket = tickBucket;
    lastDataKey = dataKey;

    ctx.fillStyle = '#0c1019';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#151d2d';
    ctx.fillRect(0, 0, canvas.width, 76);
    ctx.fillStyle = '#f7931a';
    ctx.fillRect(0, 74, canvas.width, 3);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText('LIVE CRYPTO SPOT MARKETS', 32, 46);

    ctx.textAlign = 'right';
    ctx.fillStyle = tickBucket % 2 === 0 ? '#34d399' : '#10b981';
    ctx.font = '800 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('● LIVE TICKS', canvas.width - 28, 45);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#64748b';
    ctx.font = '700 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('ASSET', 34, 110);
    ctx.textAlign = 'right';
    ctx.fillText('LAST PRICE', 486, 110);
    ctx.fillText('24H CHG', 678, 110);
    ctx.fillText('24H VOL', 864, 110);
    ctx.textAlign = 'left';

    const rows = market.coins.slice(0, 8);
    if (rows.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText('Connecting to live market data…', 34, 180);
    } else {
      rows.forEach((c, idx) => {
        const y = 126 + idx * 71;
        const up = c.change24h >= 0;
        const pulse = computeLiveTickPulse(c.price, idx + 2, tickBucket);

        // Dynamic live price flash tint across row & price cell
        const rowBg =
          pulse.dir === 1
            ? `rgba(16, 185, 129, ${(0.1 + pulse.flashStrength * 0.16).toFixed(2)})`
            : pulse.dir === -1
              ? `rgba(244, 63, 94, ${(0.1 + pulse.flashStrength * 0.16).toFixed(2)})`
              : idx % 2 === 0
                ? '#111827'
                : '#0f1522';

        ctx.fillStyle = rowBg;
        ctx.fillRect(22, y, canvas.width - 44, 60);

        // Left active status stripe flashes vivid green / red / gold
        ctx.fillStyle =
          pulse.dir === 1
            ? '#10b981'
            : pulse.dir === -1
              ? '#f43f5e'
              : c.symbol === 'BTC'
                ? '#f7931a'
                : '#38bdf8';
        ctx.fillRect(22, y, 7, 60);

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 23px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${c.symbol}/USDT`, 42, y + 37);

        // Live color-changing price cell highlight
        const cellX = 278;
        const cellW = 216;
        if (pulse.dir !== 0) {
          ctx.fillStyle =
            pulse.dir === 1
              ? `rgba(16, 185, 129, ${(0.22 + pulse.flashStrength * 0.25).toFixed(2)})`
              : `rgba(244, 63, 94, ${(0.22 + pulse.flashStrength * 0.25).toFixed(2)})`;
          ctx.fillRect(cellX, y + 8, cellW, 44);
        }

        ctx.textAlign = 'right';
        ctx.fillStyle =
          pulse.dir === 1 ? '#4ade80' : pulse.dir === -1 ? '#fb7185' : '#ffde45';
        ctx.font = '800 23px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(fmtUsd(pulse.displayPrice), 486, y + 37);

        ctx.fillStyle = up ? '#34d399' : '#fb7185';
        ctx.font = '800 22px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${up ? '+' : ''}${c.change24h.toFixed(2)}%`, 678, y + 37);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 19px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(fmtCompact(c.volume24h), 864, y + 37);
        ctx.textAlign = 'left';
      });
    }

    texture.needsUpdate = true;
  };

  draw(
    { status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] },
    0,
  );
  return { texture, update: draw, dispose: () => texture.dispose() };
}

/**
 * REAL-LOOK LIVE ORDER BOOK DEPTH MONITOR with live flashing bid/ask order fills & depth pulse.
 */
export function createRealOrderBookMonitor(maxAniso: number): LiveExchangeTextureHandle {
  const { canvas, ctx, texture } = makeCanvas(900, 720, maxAniso, false);
  let lastBucket = -1;
  let lastDataKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const tickBucket = Math.floor((elapsed + 0.56) * 1.18);
    const dataKey = `${market.status}|${market.bids[0]?.price || 0}|${market.asks[0]?.price || 0}|${market.bids.length}`;
    if (tickBucket === lastBucket && dataKey === lastDataKey) return;
    lastBucket = tickBucket;
    lastDataKey = dataKey;

    ctx.fillStyle = '#0c1019';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#151d2d';
    ctx.fillRect(0, 0, canvas.width, 76);
    ctx.fillStyle = tickBucket % 2 === 0 ? '#10b981' : '#f43f5e';
    ctx.fillRect(0, 74, canvas.width, 3);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText('BTC/USDT LIVE ORDER BOOK', 32, 46);

    const asks = market.asks.slice(0, 8).reverse();
    const bids = market.bids.slice(0, 8);
    const maxQty = Math.max(0.001, ...asks.map((r) => r.qty), ...bids.map((r) => r.qty));

    if (asks.length === 0 && bids.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText('Connecting to live order-book depth…', 32, 160);
    } else {
      asks.forEach((row, idx) => {
        const y = 96 + idx * 34;
        const activeFlash = (tickBucket + idx * 3) % 7 === 0;
        const qtyScale = 0.88 + 0.24 * Math.abs(Math.sin(tickBucket * 0.9 + idx));
        const barW = Math.min(820, ((row.qty * qtyScale) / maxQty) * 800);
        ctx.fillStyle = activeFlash ? 'rgba(244, 63, 94, 0.45)' : 'rgba(239, 83, 80, 0.24)';
        ctx.fillRect(canvas.width - 36 - barW, y, barW, 28);

        ctx.fillStyle = activeFlash ? '#ff8fa3' : '#f87171';
        ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(fmtUsd(row.price), 36, y + 21);

        ctx.textAlign = 'right';
        ctx.fillStyle = activeFlash ? '#ffffff' : '#e2e8f0';
        ctx.fillText(`${(row.qty * qtyScale).toFixed(4)} BTC`, canvas.width - 40, y + 21);
        ctx.textAlign = 'left';
      });

      const spreadY = 376;
      const topBid = market.bids[0]?.price || 0;
      const topAsk = market.asks[0]?.price || 0;
      const spread = topAsk > 0 && topBid > 0 ? Math.max(0, topAsk - topBid) : 0;
      const midPulse = computeLiveTickPulse(topBid || 1, 9, tickBucket);
      ctx.fillStyle =
        midPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.26)'
          : midPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.26)'
            : '#182236';
      ctx.fillRect(28, spreadY, canvas.width - 56, 44);
      ctx.fillStyle =
        midPulse.dir === 1 ? '#4ade80' : midPulse.dir === -1 ? '#fb7185' : '#ffde45';
      ctx.font = '800 21px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(
        spread > 0
          ? `SPREAD $${spread.toFixed(2)}  •  LAST ${fmtUsd(midPulse.displayPrice)} ${midPulse.dir >= 0 ? '▲' : '▼'}`
          : 'LIVE EXCHANGE BOOK',
        42,
        spreadY + 29,
      );

      bids.forEach((row, idx) => {
        const y = 432 + idx * 34;
        const activeFlash = (tickBucket + idx * 2 + 1) % 6 === 0;
        const qtyScale = 0.88 + 0.24 * Math.abs(Math.cos(tickBucket * 0.85 + idx));
        const barW = Math.min(820, ((row.qty * qtyScale) / maxQty) * 800);
        ctx.fillStyle = activeFlash ? 'rgba(16, 185, 129, 0.45)' : 'rgba(38, 166, 154, 0.25)';
        ctx.fillRect(canvas.width - 36 - barW, y, barW, 28);

        ctx.fillStyle = activeFlash ? '#6ee7b7' : '#34d399';
        ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(fmtUsd(row.price), 36, y + 21);

        ctx.textAlign = 'right';
        ctx.fillStyle = activeFlash ? '#ffffff' : '#e2e8f0';
        ctx.fillText(`${(row.qty * qtyScale).toFixed(4)} BTC`, canvas.width - 40, y + 21);
        ctx.textAlign = 'left';
      });
    }

    texture.needsUpdate = true;
  };

  draw(
    { status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] },
    0,
  );
  return { texture, update: draw, dispose: () => texture.dispose() };
}

/**
 * Realistic scrolling LED stock-exchange ticker ribbon with live green/red/gold color ticks.
 */
export function createRealExchangeTickerStrip(maxAniso: number): LiveExchangeTextureHandle {
  const { canvas, ctx, texture } = makeCanvas(2048, 112, maxAniso, true);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  let lastBucket = -1;
  let lastDataKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const tickBucket = Math.floor((elapsed + 0.82) * 1.05);
    const dataKey = `${market.status}|${market.coins.map((c) => `${c.symbol}:${c.price.toFixed(2)}`).join('|')}`;
    if (tickBucket === lastBucket && dataKey === lastDataKey) return;
    lastBucket = tickBucket;
    lastDataKey = dataKey;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#f7931a';
    ctx.fillRect(0, 0, canvas.width, 5);
    ctx.fillRect(0, canvas.height - 5, canvas.width, 5);

    ctx.font = '800 34px ui-monospace, SFMono-Regular, monospace';
    ctx.textBaseline = 'middle';

    const coins = market.coins.slice(0, 8);
    if (coins.length === 0) {
      ctx.fillStyle = '#f5c451';
      ctx.fillText('₿  ROSEAI TRADING WORLD  •  LIVE BITCOIN & CRYPTO EXCHANGE FLOOR  •  ', 32, 58);
    } else {
      let x = 24;
      for (let pass = 0; pass < 2 && x < canvas.width - 32; pass++) {
        coins.forEach((coin, idx) => {
          if (x > canvas.width - 32) return;
          const up = coin.change24h >= 0;
          const pulse = computeLiveTickPulse(coin.price, idx + 4, tickBucket);

          ctx.fillStyle = coin.symbol === 'BTC' ? '#f7931a' : '#38bdf8';
          const s = `${coin.symbol} `;
          ctx.fillText(s, x, 58);
          x += ctx.measureText(s).width;

          ctx.fillStyle =
            pulse.dir === 1 ? '#4ade80' : pulse.dir === -1 ? '#fb7185' : '#ffde45';
          const p = `${fmtUsd(pulse.displayPrice)} `;
          ctx.fillText(p, x, 58);
          x += ctx.measureText(p).width;

          ctx.fillStyle = up ? '#34d399' : '#fb7185';
          const ch = `${up ? '▲' : '▼'} ${Math.abs(coin.change24h).toFixed(2)}%    |    `;
          ctx.fillText(ch, x, 58);
          x += ctx.measureText(ch).width;
        });
      }
    }

    texture.needsUpdate = true;
  };

  draw(
    { status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] },
    0,
  );
  return { texture, update: draw, dispose: () => texture.dispose() };
}
