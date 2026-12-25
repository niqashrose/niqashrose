import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface LiveCanvasHandle {
  texture: THREE.CanvasTexture;
  update: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function formatPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '--';
  if (price >= 1000) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (price >= 1) return `$${price.toFixed(3)}`;
  return `$${price.toFixed(5)}`;
}

function formatCompact(value?: number): string {
  if (!value || !Number.isFinite(value) || value <= 0) return '--';
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function createCanvasTexture(
  width: number,
  height: number,
  maxAnisotropy: number,
  wrap = false,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (wrap) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return { canvas, ctx, texture };
}

/**
 * Procedural Dark Basalt & Inlaid Brushed-Brass Architectural Trading Floor Texture.
 */
export function createSanctumFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { ctx, texture } = createCanvasTexture(1024, 1024, maxAnisotropy, true);
  texture.repeat.set(6, 6);

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural stone slabs
  const tile = 128;
  for (let y = 0; y < 1024; y += tile) {
    for (let x = 0; x < 1024; x += tile) {
      const shade = ((x / tile + y / tile) % 2 === 0) ? '#0b101b' : '#080c15';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);

      // Fine brushed stone grain
      ctx.strokeStyle = 'rgba(148, 178, 224, 0.035)';
      ctx.lineWidth = 1;
      for (let g = 14; g < tile; g += 22) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + g);
        ctx.lineTo(x + tile - 4, y + g);
        ctx.stroke();
      }
    }
  }

  // Grout seams
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 1024; p += tile) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  // Inlaid brushed-gold power/data conduits on major grid lines
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.24)';
  ctx.lineWidth = 3;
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

  // Fine cyan optical micro-nodes at intersections
  for (let y = 0; y <= 1024; y += 256) {
    for (let x = 0; x <= 1024; x += 256) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural Minted 24K Gold Bitcoin Bullion Face Texture (paired with 3D extruded ₿ relief).
 */
export function createBitcoinCoinFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { ctx, texture } = createCanvasTexture(1024, 1024, maxAnisotropy, false);
  const cx = 512;
  const cy = 512;

  // Radial brushed-gold metallic base
  const grad = ctx.createRadialGradient(cx - 80, cy - 80, 40, cx, cy, 512);
  grad.addColorStop(0, '#fff2b2');
  grad.addColorStop(0.28, '#f7c948');
  grad.addColorStop(0.68, '#d4951a');
  grad.addColorStop(1, '#7c510a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Micro-lathe radial brushing lines
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,250,210,0.09)' : 'rgba(92,55,4,0.11)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    ctx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    ctx.stroke();
  }

  // Outer milled coin rings
  [478, 456, 412, 392].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#fff3c4' : '#6e4505';
    ctx.lineWidth = idx === 0 ? 10 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Circuit-trace engraved ring pattern
  ctx.strokeStyle = 'rgba(255, 241, 184, 0.45)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r0 = 335;
    const r1 = 385;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rim engraving typography
  ctx.save();
  ctx.fillStyle = '#5c3804';
  ctx.font = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const legend = '• BITCOIN • DECENTRALIZED • PEER TO PEER • DIGITAL GOLD • 21M HARD CAP ';
  for (let i = 0; i < legend.length; i++) {
    const angle = (i / legend.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * 432, cy + Math.sin(angle) * 432);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(legend[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Inner embossed gold ₿ shadow plate
  ctx.save();
  ctx.fillStyle = '#5a3603';
  ctx.font = '900 410px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₿', cx + 8, cy + 16);
  ctx.fillStyle = '#fff6cf';
  ctx.fillText('₿', cx, cy + 8);
  ctx.restore();

  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural AI Compute Server Rack Facade Texture (obsidian rack blades + subtle amber/cyan telemetry).
 */
export function createAiServerRackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { ctx, texture } = createCanvasTexture(512, 1024, maxAnisotropy, false);

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 512, 1024);

  // Outer rack frame
  ctx.strokeStyle = '#24324c';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 1000);

  // 22 high-density GPU/ASIC blade trays
  for (let row = 0; row < 22; row++) {
    const y = 32 + row * 44;
    ctx.fillStyle = row % 2 === 0 ? '#0d1424' : '#10182b';
    ctx.fillRect(28, y, 456, 36);

    // Ventilation mesh slots
    ctx.fillStyle = '#050810';
    for (let x = 42; x < 340; x += 14) {
      ctx.fillRect(x, y + 8, 8, 20);
    }

    // Precision LED indicators (gold & cyan)
    const accent = row % 3 === 0 ? '#f5c451' : '#38bdf8';
    ctx.fillStyle = accent;
    ctx.fillRect(358, y + 12, 16, 10);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(382, y + 14, 10, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(402, y + 12, 68, 10);
  }

  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft radial contact shadow decal so robots, consoles, and central vault sit grounded.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Center Panoramic Live Bitcoin (BTC/USDT) Institutional Candlestick Command Wall.
 * Bound strictly to genuine live candles & spot quotes from useLiveUniverseMarket().
 */
export function createLiveBtcCommandWallTexture(maxAnisotropy: number): LiveCanvasHandle {
  const { canvas, ctx, texture } = createCanvasTexture(1280, 720, maxAnisotropy, false);
  let lastDrawKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const btc = market.coins.find((c) => c.symbol === 'BTC') || market.coins[0];
    const pulseBucket = Math.floor(elapsed * 3.0);
    const key = `${market.status}|${market.updatedAt || ''}|${btc?.price || 0}|${market.candles.length}|${pulseBucket}`;
    if (key === lastDrawKey) return;
    lastDrawKey = key;

    // Deep obsidian command display backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#070c18');
    bg.addColorStop(1, '#04070f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle institutional grid
    ctx.strokeStyle = 'rgba(148, 184, 232, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 80; x < 1180; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 140; y <= 580; y += 72) {
      ctx.beginPath();
      ctx.moveTo(56, y);
      ctx.lineTo(1224, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = 'rgba(245, 196, 81, 0.09)';
    ctx.fillRect(0, 0, canvas.width, 96);
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, 94, canvas.width, 3);

    // Title & Live BTC Quote
    ctx.fillStyle = '#f5c451';
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.fillText('₿  BTC / USDT  •  AUTONOMOUS AI BITCOIN COMMAND', 42, 46);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
    const feedStatus =
      market.status === 'live'
        ? `LIVE EXCHANGE FEED • ${market.source}`
        : market.status === 'cached'
          ? `CACHED SNAPSHOT • ${market.source}`
          : 'CONNECTING TO AUTHORIZED EXCHANGE FEED...';
    ctx.fillText(feedStatus.toUpperCase(), 42, 78);

    if (btc) {
      const up = btc.change24h >= 0;
      const pulse = computeLiveTickPulse(btc.price, 1, pulseBucket);
      ctx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.25)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.25)'
            : 'rgba(245, 196, 81, 0.14)';
      ctx.fillRect(942, 8, 304, 48);
      ctx.textAlign = 'right';
      ctx.fillStyle = pulse.dir === 1 ? '#4ade80' : pulse.dir === -1 ? '#fb7185' : '#ffde45';
      ctx.font = '900 42px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(formatPrice(pulse.displayPrice), 1236, 48);

      ctx.fillStyle = up ? '#22c55e' : '#f43f5e';
      ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(
        `24H ${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%   VOL ${formatCompact(btc.volume24h)}`,
        1236,
        80,
      );
      ctx.textAlign = 'left';
    }

    // Real Candlesticks from market.candles
    const candles = market.candles;
    const chartLeft = 64;
    const chartRight = 1130;
    const chartTop = 140;
    const chartBottom = 515;
    const volTop = 532;
    const volBottom = 626;

    if (candles.length > 0) {
      let minP = Infinity;
      let maxP = -Infinity;
      let maxV = 0;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
        if (c.volume > maxV) maxV = c.volume;
      }
      const pad = Math.max((maxP - minP) * 0.1, 1);
      minP -= pad;
      maxP += pad;
      const range = Math.max(0.0001, maxP - minP);

      const priceToY = (p: number) => chartBottom - ((p - minP) / range) * (chartBottom - chartTop);

      // Right price axis labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 17px ui-monospace, SFMono-Regular, monospace';
      for (let i = 0; i <= 5; i++) {
        const p = minP + (range * i) / 5;
        const y = priceToY(p);
        ctx.fillText(formatPrice(p), chartRight + 14, y + 6);
      }

      // Draw moving average guide computed strictly from genuine candle closes
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const stepX = (chartRight - chartLeft) / Math.max(1, candles.length);
      for (let i = 0; i < candles.length; i++) {
        const start = Math.max(0, i - 4);
        let sum = 0;
        for (let j = start; j <= i; j++) sum += candles[j].close;
        const ma = sum / (i - start + 1);
        const x = chartLeft + (i + 0.5) * stepX;
        const y = priceToY(ma);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Candles & real volume histogram
      const bodyW = Math.max(8, Math.min(26, stepX * 0.62));
      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const x = chartLeft + (i + 0.5) * stepX;
        const bullish = c.close >= c.open;
        const color = bullish ? '#10b981' : '#f43f5e';
        const hiY = priceToY(c.high);
        const loY = priceToY(c.low);
        const openY = priceToY(c.open);
        const closeY = priceToY(c.close);

        // Wick
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, hiY);
        ctx.lineTo(x, loY);
        ctx.stroke();

        // Body
        ctx.fillStyle = color;
        const topY = Math.min(openY, closeY);
        const h = Math.max(3, Math.abs(closeY - openY));
        ctx.fillRect(x - bodyW / 2, topY, bodyW, h);

        // Volume bar
        const vH = maxV > 0 ? (c.volume / maxV) * (volBottom - volTop) : 0;
        ctx.fillStyle = bullish ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)';
        ctx.fillRect(x - bodyW / 2, volBottom - vH, bodyW, vH);
      }

      // Live last-close horizontal laser reference
      const lastClose = candles[candles.length - 1].close;
      const lastY = priceToY(lastClose);
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(chartLeft, lastY);
      ctx.lineTo(chartRight, lastY);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AWAITING LIVE BTC/USDT CANDLESTICK STREAM...', canvas.width / 2, 360);
      ctx.textAlign = 'left';
    }

    // Bottom architectural telemetry bar (honest system metadata only)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(0, 648, canvas.width, 72);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 648, canvas.width, 2);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('AI ROBOT FLEET: 6 ACTIVE UNITS  •  INTERVAL: 15M SPOT  •  ROSE INTELLIGENCE ENGINE', 42, 691);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f5c451';
    ctx.fillText(
      market.updatedAt ? `SYNCED ${new Date(market.updatedAt).toLocaleTimeString()}` : 'LIVE SYNC',
      1236,
      691,
    );
    ctx.textAlign = 'left';

    texture.needsUpdate = true;
  };

  draw(
    { status: 'loading', source: 'Connecting', updatedAt: null, coins: [], candles: [], bids: [], asks: [] },
    0,
  );

  return {
    texture,
    update: draw,
    dispose: () => texture.dispose(),
  };
}

/**
 * Left Wing Wall: Live Multi-Crypto Asset Board bound strictly to market.coins.
 */
export function createLiveMultiCryptoBoardTexture(maxAnisotropy: number): LiveCanvasHandle {
  const { canvas, ctx, texture } = createCanvasTexture(768, 680, maxAnisotropy, false);
  let lastKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed = 0) => {
    const tickBucket = Math.floor(elapsed * 3.0);
    const key = `${market.status}|${tickBucket}|${market.coins.map((c) => `${c.symbol}:${c.price}`).join(',')}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fillRect(0, 0, canvas.width, 84);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 82, canvas.width, 3);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText('CRYPTO MARKET MATRIX', 32, 44);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('LIVE SPOT PRICES • REAL-TIME COLOR TICKS', 32, 70);

    const rows = market.coins.slice(0, 8);
    if (rows.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.fillText('Connecting to live crypto market feed...', 32, 160);
    } else {
      rows.forEach((coin, idx) => {
        const y = 104 + idx * 70;
        const up = coin.change24h >= 0;
        const pulse = computeLiveTickPulse(coin.price, idx + 2, tickBucket);

        ctx.fillStyle =
          pulse.dir === 1
            ? 'rgba(16, 185, 129, 0.22)'
            : pulse.dir === -1
              ? 'rgba(244, 63, 94, 0.22)'
              : idx % 2 === 0
                ? 'rgba(15, 23, 42, 0.78)'
                : 'rgba(10, 16, 30, 0.78)';
        ctx.fillRect(24, y, canvas.width - 48, 58);

        // Accent bar
        ctx.fillStyle =
          pulse.dir === 1
            ? '#10b981'
            : pulse.dir === -1
              ? '#f43f5e'
              : coin.symbol === 'BTC'
                ? '#f5c451'
                : '#38bdf8';
        ctx.fillRect(24, y, 6, 58);

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 24px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(coin.symbol, 48, y + 36);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 17px Inter, system-ui, sans-serif';
        ctx.fillText(coin.name.slice(0, 14), 146, y + 35);

        ctx.textAlign = 'right';
        ctx.fillStyle = pulse.dir === 1 ? '#4ade80' : pulse.dir === -1 ? '#fb7185' : '#ffde45';
        ctx.font = '800 23px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(formatPrice(pulse.displayPrice), 560, y + 36);

        ctx.fillStyle = up ? '#22c55e' : '#f43f5e';
        ctx.font = '700 21px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 726, y + 36);
        ctx.textAlign = 'left';
      });
    }

    texture.needsUpdate = true;
  };

  draw({ status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] }, 0);

  return {
    texture,
    update: (m, elapsed) => draw(m, elapsed),
    dispose: () => texture.dispose(),
  };
}

/**
 * Right Wing Wall: Live BTC/USDT Order-Book Depth Ladder bound strictly to market.bids & market.asks.
 */
export function createLiveOrderBookWallTexture(maxAnisotropy: number): LiveCanvasHandle {
  const { canvas, ctx, texture } = createCanvasTexture(768, 680, maxAnisotropy, false);
  let lastKey = '';

  const draw = (market: LiveUniverseMarketSnapshot) => {
    const topBid = market.bids[0]?.price || 0;
    const topAsk = market.asks[0]?.price || 0;
    const key = `${market.status}|${topBid}|${topAsk}|${market.bids.length}|${market.asks.length}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header
    ctx.fillStyle = 'rgba(245, 196, 81, 0.12)';
    ctx.fillRect(0, 0, canvas.width, 84);
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, 82, canvas.width, 3);

    ctx.fillStyle = '#f5c451';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText('BTC/USDT ORDER-BOOK DEPTH', 32, 44);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('AI ROBOT LIQUIDITY TELEMETRY • REAL EXCHANGE BOOK', 32, 70);

    const asks = market.asks.slice(0, 7).reverse();
    const bids = market.bids.slice(0, 7);
    const maxQty = Math.max(
      0.001,
      ...asks.map((r) => r.qty),
      ...bids.map((r) => r.qty),
    );

    if (asks.length === 0 && bids.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.fillText('Awaiting live BTC/USDT order book...', 32, 160);
    } else {
      // Asks (sell liquidity)
      asks.forEach((row, idx) => {
        const y = 104 + idx * 36;
        const barW = Math.min(680, (row.qty / maxQty) * 660);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
        ctx.fillRect(canvas.width - 36 - barW, y, barW, 30);

        ctx.fillStyle = '#fb7185';
        ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(formatPrice(row.price), 42, y + 22);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`${row.qty.toFixed(4)} BTC`, canvas.width - 42, y + 22);
        ctx.textAlign = 'left';
      });

      // Spread banner
      const spreadY = 364;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(28, spreadY, canvas.width - 56, 44);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
      const spread = topAsk > 0 && topBid > 0 ? Math.max(0, topAsk - topBid) : 0;
      ctx.fillText(
        spread > 0 ? `LIVE SPREAD: $${spread.toFixed(2)}` : 'LIVE EXCHANGE SPREAD',
        46,
        spreadY + 29,
      );

      // Bids (buy liquidity)
      bids.forEach((row, idx) => {
        const y = 418 + idx * 36;
        const barW = Math.min(680, (row.qty / maxQty) * 660);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
        ctx.fillRect(canvas.width - 36 - barW, y, barW, 30);

        ctx.fillStyle = '#34d399';
        ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(formatPrice(row.price), 42, y + 22);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`${row.qty.toFixed(4)} BTC`, canvas.width - 42, y + 22);
        ctx.textAlign = 'left';
      });
    }

    texture.needsUpdate = true;
  };

  draw({ status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] });

  return {
    texture,
    update: (m) => draw(m),
    dispose: () => texture.dispose(),
  };
}

/**
 * 360° Overhead Circular Ticker Ribbon streaming genuine live crypto prices.
 */
export function createCircularCryptoTickerTexture(maxAnisotropy: number): LiveCanvasHandle {
  const { canvas, ctx, texture } = createCanvasTexture(2048, 128, maxAnisotropy, true);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  let lastKey = '';

  const draw = (market: LiveUniverseMarketSnapshot, elapsed = 0) => {
    const tickBucket = Math.floor(elapsed * 2.5);
    const key = `${market.status}|${tickBucket}|${market.coins.map((c) => `${c.symbol}:${c.price.toFixed(2)}`).join('|')}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Gold top & bottom hairline rails
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, 0, canvas.width, 6);
    ctx.fillRect(0, canvas.height - 6, canvas.width, 6);

    const coins = market.coins.length > 0 ? market.coins.slice(0, 8) : [];
    ctx.font = '800 34px ui-monospace, SFMono-Regular, monospace';
    ctx.textBaseline = 'middle';

    if (coins.length === 0) {
      ctx.fillStyle = '#f5c451';
      ctx.fillText(
        '₿  ROSE BITCOIN & CRYPTO AI ROBOT SANCTUM   •   CONNECTING TO LIVE EXCHANGE FEEDS   •   ',
        32,
        66,
      );
    } else {
      let x = 28;
      for (let pass = 0; pass < 2 && x < canvas.width - 40; pass++) {
        coins.forEach((coin, idx) => {
          if (x > canvas.width - 40) return;
          const up = coin.change24h >= 0;
          const pulse = computeLiveTickPulse(coin.price, idx + 4, tickBucket);
          ctx.fillStyle = coin.symbol === 'BTC' ? '#f5c451' : '#38bdf8';
          const sym = `${coin.symbol} `;
          ctx.fillText(sym, x, 66);
          x += ctx.measureText(sym).width;

          ctx.fillStyle = pulse.dir === 1 ? '#4ade80' : pulse.dir === -1 ? '#fb7185' : '#ffde45';
          const pr = `${formatPrice(pulse.displayPrice)} `;
          ctx.fillText(pr, x, 66);
          x += ctx.measureText(pr).width;

          ctx.fillStyle = up ? '#22c55e' : '#f43f5e';
          const chg = `${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%   •   `;
          ctx.fillText(chg, x, 66);
          x += ctx.measureText(chg).width;
        });
      }
    }

    texture.needsUpdate = true;
  };

  draw({ status: 'loading', source: '', updatedAt: null, coins: [], candles: [], bids: [], asks: [] }, 0);

  return {
    texture,
    update: (m, elapsed) => draw(m, elapsed),
    dispose: () => texture.dispose(),
  };
}
