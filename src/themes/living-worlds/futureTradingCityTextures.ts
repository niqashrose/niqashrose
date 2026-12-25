import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface FutureTradingCityTextureBundle {
  skyDomeMap: THREE.CanvasTexture;
  facadeAlbedo: THREE.CanvasTexture;
  facadeEmissive: THREE.CanvasTexture;
  facadeRoughness: THREE.CanvasTexture;
  wetRoadAlbedo: THREE.CanvasTexture;
  wetRoadRoughness: THREE.CanvasTexture;
  mainBillboardTexture: THREE.CanvasTexture;
  verticalScreenTexture: THREE.CanvasTexture;
  tickerRibbonTexture: THREE.CanvasTexture;
  updateLiveBillboards: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

/**
 * High-resolution procedural PBR textures and genuine live-market city billboards for
 * World 04: Future Trading City (rain-slick nocturnal financial megacity).
 * Never fabricates prices or fake market trades.
 */
export function createFutureTradingCityTextures(
  maxAnisotropy: number,
): FutureTradingCityTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Deep Nocturnal Storm-Indigo Metropolis Sky Dome (1024x512)
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const sCtx = skyCanvas.getContext('2d')!;
  const skyGrad = sCtx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0.0, '#02040A');
  skyGrad.addColorStop(0.32, '#050B18');
  skyGrad.addColorStop(0.58, '#0B172B');
  skyGrad.addColorStop(0.76, '#132844');
  skyGrad.addColorStop(0.86, '#1B3A4E');
  skyGrad.addColorStop(0.94, '#0C1826');
  skyGrad.addColorStop(1.0, '#04070F');
  sCtx.fillStyle = skyGrad;
  sCtx.fillRect(0, 0, 1024, 512);

  // Subtle city ambient light dome glow on horizon
  const glow1 = sCtx.createRadialGradient(540, 415, 20, 540, 415, 340);
  glow1.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
  glow1.addColorStop(0.45, 'rgba(16, 185, 129, 0.10)');
  glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = glow1;
  sCtx.fillRect(0, 0, 1024, 512);

  const glow2 = sCtx.createRadialGradient(260, 420, 15, 260, 420, 260);
  glow2.addColorStop(0, 'rgba(255, 214, 102, 0.22)');
  glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = glow2;
  sCtx.fillRect(0, 0, 1024, 512);

  // Dramatic high-altitude dark cloud layers catching urban skylight
  const randSky = seeded(7741);
  for (let i = 0; i < 48; i++) {
    const cx = randSky() * 1024;
    const cy = 175 + randSky() * 195;
    const rx = 65 + randSky() * 165;
    const ry = 8 + randSky() * 20;
    const g = sCtx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, 'rgba(110, 175, 225, 0.075)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.save();
    sCtx.translate(cx, cy);
    sCtx.scale(1, ry / rx);
    sCtx.beginPath();
    sCtx.arc(0, 0, rx, 0, Math.PI * 2);
    sCtx.fillStyle = g;
    sCtx.fill();
    sCtx.restore();
  }

  const skyDomeMap = new THREE.CanvasTexture(skyCanvas);
  skyDomeMap.colorSpace = THREE.SRGBColorSpace;
  skyDomeMap.needsUpdate = true;

  // 2. High-Density Financial Skyscraper Curtain Wall (cool steel + active night trading floors)
  const fw = 512;
  const fh = 1024;
  const faCanvas = document.createElement('canvas');
  faCanvas.width = fw;
  faCanvas.height = fh;
  const faCtx = faCanvas.getContext('2d')!;

  const feCanvas = document.createElement('canvas');
  feCanvas.width = fw;
  feCanvas.height = fh;
  const feCtx = feCanvas.getContext('2d')!;

  const frCanvas = document.createElement('canvas');
  frCanvas.width = fw;
  frCanvas.height = fh;
  const frCtx = frCanvas.getContext('2d')!;

  faCtx.fillStyle = '#0F1624';
  faCtx.fillRect(0, 0, fw, fh);
  feCtx.fillStyle = '#000000';
  feCtx.fillRect(0, 0, fw, fh);
  frCtx.fillStyle = '#AEAEAE';
  frCtx.fillRect(0, 0, fw, fh);

  const randW = seeded(9182);
  const cols = 14;
  const rows = 38;
  const cw = fw / cols;
  const ch = fh / rows;

  for (let r = 0; r < rows; r++) {
    const isTradingDeckFloor = r % 9 === 3;
    const isMech = r % 13 === 0;
    const floorBusy = randW();
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * ch;
      if (isMech) {
        faCtx.fillStyle = '#0B101A';
        faCtx.fillRect(x + 1, y + 2, cw - 2, ch - 4);
        continue;
      }

      const gBase = 16 + Math.floor(randW() * 16);
      faCtx.fillStyle = `rgb(${gBase}, ${gBase + 14}, ${gBase + 32})`;
      faCtx.fillRect(x + 2, y + 3, cw - 4, ch - 6);
      frCtx.fillStyle = '#181818';
      frCtx.fillRect(x + 2, y + 3, cw - 4, ch - 6);

      const litProb = isTradingDeckFloor ? 0.85 : floorBusy > 0.45 ? 0.52 : 0.14;
      if (randW() < litProb) {
        const roll = randW();
        let col: string;
        if (isTradingDeckFloor) {
          col = roll > 0.35 ? 'rgb(210, 240, 255)' : 'rgb(255, 224, 130)';
        } else if (roll < 0.45) {
          col = 'rgb(245, 212, 154)';
        } else if (roll < 0.82) {
          col = 'rgb(164, 214, 248)';
        } else {
          col = 'rgb(110, 231, 183)';
        }
        const wg = feCtx.createLinearGradient(0, y + 3, 0, y + ch - 3);
        wg.addColorStop(0, col);
        wg.addColorStop(0.6, col);
        wg.addColorStop(1, 'rgba(8, 12, 22, 0.35)');
        feCtx.fillStyle = wg;
        feCtx.fillRect(x + 3, y + 4, cw - 6, ch - 8);
      }
    }
    faCtx.fillStyle = '#202C40';
    faCtx.fillRect(0, r * ch, fw, 2.5);
  }

  const facadeAlbedo = new THREE.CanvasTexture(faCanvas);
  facadeAlbedo.colorSpace = THREE.SRGBColorSpace;
  facadeAlbedo.wrapS = THREE.RepeatWrapping;
  facadeAlbedo.wrapT = THREE.RepeatWrapping;
  facadeAlbedo.anisotropy = aniso;

  const facadeEmissive = new THREE.CanvasTexture(feCanvas);
  facadeEmissive.colorSpace = THREE.SRGBColorSpace;
  facadeEmissive.wrapS = THREE.RepeatWrapping;
  facadeEmissive.wrapT = THREE.RepeatWrapping;
  facadeEmissive.anisotropy = aniso;

  const facadeRoughness = new THREE.CanvasTexture(frCanvas);
  facadeRoughness.wrapS = THREE.RepeatWrapping;
  facadeRoughness.wrapT = THREE.RepeatWrapping;
  facadeRoughness.anisotropy = aniso;

  // 3. Rain-Slick Obsidian Financial Avenue Asphalt (512x512)
  const rdCanvas = document.createElement('canvas');
  rdCanvas.width = 512;
  rdCanvas.height = 512;
  const rCtx = rdCanvas.getContext('2d')!;
  rCtx.fillStyle = '#0B0F17';
  rCtx.fillRect(0, 0, 512, 512);

  const randR = seeded(6022);
  for (let i = 0; i < 3500; i++) {
    const px = randR() * 512;
    const py = randR() * 512;
    const v = 10 + Math.floor(randR() * 14);
    rCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
    rCtx.fillRect(px, py, 2, 2);
  }
  // Double amber financial center line + crisp white lane dashes
  rCtx.fillStyle = 'rgba(255, 222, 26, 0.45)';
  rCtx.fillRect(250, 0, 4, 512);
  rCtx.fillRect(258, 0, 4, 512);
  rCtx.fillStyle = 'rgba(220, 238, 255, 0.32)';
  rCtx.fillRect(26, 0, 5, 512);
  rCtx.fillRect(481, 0, 5, 512);
  for (let y = 14; y < 512; y += 64) {
    rCtx.fillRect(138, y, 4, 28);
    rCtx.fillRect(370, y, 4, 28);
  }

  const rrCanvas = document.createElement('canvas');
  rrCanvas.width = 512;
  rrCanvas.height = 512;
  const rrCtx = rrCanvas.getContext('2d')!;
  rrCtx.fillStyle = '#363636'; // Rain-damp sleek baseline
  rrCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 55; i++) {
    const px = randR() * 512;
    const py = randR() * 512;
    const rad = 22 + randR() * 75;
    const g = rrCtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, 'rgba(12, 12, 12, 0.85)'); // Mirror wet puddle patches
    g.addColorStop(1, 'rgba(54, 54, 54, 0)');
    rrCtx.fillStyle = g;
    rrCtx.beginPath();
    rrCtx.arc(px, py, rad, 0, Math.PI * 2);
    rrCtx.fill();
  }

  const wetRoadAlbedo = new THREE.CanvasTexture(rdCanvas);
  wetRoadAlbedo.colorSpace = THREE.SRGBColorSpace;
  wetRoadAlbedo.wrapS = THREE.RepeatWrapping;
  wetRoadAlbedo.wrapT = THREE.RepeatWrapping;
  wetRoadAlbedo.anisotropy = aniso;

  const wetRoadRoughness = new THREE.CanvasTexture(rrCanvas);
  wetRoadRoughness.wrapS = THREE.RepeatWrapping;
  wetRoadRoughness.wrapT = THREE.RepeatWrapping;
  wetRoadRoughness.anisotropy = aniso;

  // 4. Giant Corner Financial Exchange Billboard (1024x512)
  const bbCanvas = document.createElement('canvas');
  bbCanvas.width = 1024;
  bbCanvas.height = 512;
  const bCtx = bbCanvas.getContext('2d')!;
  const mainBillboardTexture = new THREE.CanvasTexture(bbCanvas);
  mainBillboardTexture.colorSpace = THREE.SRGBColorSpace;
  mainBillboardTexture.anisotropy = aniso;

  // 5. Tall Vertical Tower Live-Market Pillar Screen (512x1024)
  const vCanvas = document.createElement('canvas');
  vCanvas.width = 512;
  vCanvas.height = 1024;
  const vCtx = vCanvas.getContext('2d')!;
  const verticalScreenTexture = new THREE.CanvasTexture(vCanvas);
  verticalScreenTexture.colorSpace = THREE.SRGBColorSpace;
  verticalScreenTexture.anisotropy = aniso;

  // 6. Skybridge & Rotunda Scrolling Live Ticker Ribbon (1024x96)
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 1024;
  tCanvas.height = 96;
  const tCtx = tCanvas.getContext('2d')!;
  const tickerRibbonTexture = new THREE.CanvasTexture(tCanvas);
  tickerRibbonTexture.colorSpace = THREE.SRGBColorSpace;
  tickerRibbonTexture.wrapS = THREE.RepeatWrapping;
  tickerRibbonTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerRibbonTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveBillboards = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    // --- A. Main Flagship Exchange Billboard ---
    bCtx.fillStyle = '#050A14';
    bCtx.fillRect(0, 0, 1024, 512);
    bCtx.fillStyle = '#FFDE1A';
    bCtx.fillRect(0, 0, 1024, 6);
    bCtx.fillRect(0, 506, 1024, 6);

    bCtx.fillStyle = '#0B1426';
    bCtx.fillRect(0, 6, 1024, 58);
    bCtx.fillStyle = '#FFDE1A';
    bCtx.font = '800 24px system-ui, -apple-system, sans-serif';
    bCtx.fillText('TRADE WITH ROSE · GLOBAL TRADING EXCHANGE PLAZA', 28, 43);

    bCtx.fillStyle = market.status === 'live' ? '#34D399' : '#38BDF8';
    bCtx.font = '700 15px ui-monospace, monospace';
    bCtx.fillText(
      market.status === 'live' ? 'REAL-TIME MARKET STREAM' : 'EXCHANGE TELEMETRY',
      772,
      42,
    );

    // Live Candlesticks Panel
    const cx = 28;
    const cy = 84;
    const cwPlot = 640;
    const chPlot = 286;
    bCtx.fillStyle = 'rgba(8, 16, 30, 0.94)';
    bCtx.fillRect(cx, cy, cwPlot, chPlot);
    bCtx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(cx, cy, cwPlot, chPlot);

    const btc = market.coins.find((c) => c.symbol === 'BTC') || market.coins[0];
    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    if (btc && btcPulse) {
      bCtx.fillStyle =
        btcPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.25)'
          : btcPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.25)'
            : 'rgba(245, 196, 81, 0.14)';
      bCtx.fillRect(cx + 12, cy + 8, 336, 36);
    }
    bCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    bCtx.font = '800 22px ui-monospace, monospace';
    bCtx.fillText(
      btc && btcPulse
        ? `${btc.symbol}/USDT  ${fmtPrice(btcPulse.displayPrice)}`
        : 'BTC/USDT  CONNECTING…',
      cx + 18,
      cy + 34,
    );
    if (btc) {
      const up = btc.change24h >= 0;
      bCtx.fillStyle = up ? '#34D399' : '#FB7185';
      bCtx.font = '700 18px ui-monospace, monospace';
      bCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, cx + 360, cy + 34);
    }

    const candles = market.candles.slice(-30);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = cx + 18;
      const py = cy + 52;
      const pw = cwPlot - 36;
      const ph = chPlot - 72;
      const step = pw / candles.length;

      candles.forEach((c, i) => {
        const xm = px + i * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#10B981' : '#F43F5E';
        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        bCtx.strokeStyle = col;
        bCtx.lineWidth = 2;
        bCtx.beginPath();
        bCtx.moveTo(xm, yH);
        bCtx.lineTo(xm, yL);
        bCtx.stroke();

        bCtx.fillStyle = col;
        bCtx.fillRect(xm - step * 0.3, Math.min(yO, yC), step * 0.6, Math.max(3, Math.abs(yC - yO)));
      });
    }

    // Right Column: Live Market Movers Board
    const mx = 688;
    const my = 84;
    const mw = 308;
    const mh = 286;
    bCtx.fillStyle = 'rgba(8, 16, 30, 0.94)';
    bCtx.fillRect(mx, my, mw, mh);
    bCtx.strokeStyle = 'rgba(255, 222, 26, 0.35)';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(mx, my, mw, mh);

    bCtx.fillStyle = '#FFDE1A';
    bCtx.font = '700 15px ui-monospace, monospace';
    bCtx.fillText('LIVE EXCHANGE TICKERS', mx + 16, my + 30);

    market.coins.slice(0, 5).forEach((coin, idx) => {
      const ry = my + 62 + idx * 44;
      const pulse = computeLiveTickPulse(coin.price, idx + 2, tickBucket);
      bCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : 'rgba(15, 26, 48, 0.85)';
      bCtx.fillRect(mx + 14, ry - 22, mw - 28, 36);
      bCtx.fillStyle = '#F8FAFC';
      bCtx.font = '700 16px ui-monospace, monospace';
      bCtx.fillText(coin.symbol, mx + 24, ry + 2);
      bCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      bCtx.fillText(fmtPrice(pulse.displayPrice), mx + 104, ry + 2);
      const up = coin.change24h >= 0;
      bCtx.fillStyle = up ? '#34D399' : '#FB7185';
      bCtx.fillText(`${up ? '+' : ''}${coin.change24h.toFixed(2)}%`, mx + 220, ry + 2);
    });

    // Bottom Orderbook Liquidity Summary Bar
    bCtx.fillStyle = '#0B1528';
    bCtx.fillRect(28, 388, 968, 98);
    bCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    bCtx.strokeRect(28, 388, 968, 98);
    const totalBid = market.bids.reduce((acc, b) => acc + b.qty, 0);
    const totalAsk = market.asks.reduce((acc, a) => acc + a.qty, 0);
    const bidRatio = totalBid + totalAsk > 0 ? totalBid / (totalBid + totalAsk) : 0.5;
    bCtx.fillStyle = '#94A3B8';
    bCtx.font = '700 14px ui-monospace, monospace';
    bCtx.fillText('ORDERBOOK LIQUIDITY BALANCE (LIVE L2)', 48, 418);
    bCtx.fillStyle = '#10B981';
    bCtx.fillRect(48, 434, Math.round(928 * bidRatio), 26);
    bCtx.fillStyle = '#F43F5E';
    bCtx.fillRect(48 + Math.round(928 * bidRatio), 434, 928 - Math.round(928 * bidRatio), 26);
    bCtx.fillStyle = '#04120B';
    bCtx.font = '800 14px ui-monospace, monospace';
    bCtx.fillText(`BIDS ${(bidRatio * 100).toFixed(1)}%`, 60, 452);
    bCtx.fillStyle = '#FFFFFF';
    bCtx.fillText(`ASKS ${((1 - bidRatio) * 100).toFixed(1)}%`, 868, 452);

    mainBillboardTexture.needsUpdate = true;

    // --- B. Tall Vertical Skyscraper Market Pillar Screen ---
    vCtx.fillStyle = '#060B17';
    vCtx.fillRect(0, 0, 512, 1024);
    vCtx.strokeStyle = '#FFDE1A';
    vCtx.lineWidth = 6;
    vCtx.strokeRect(3, 3, 506, 1018);

    vCtx.fillStyle = '#FFDE1A';
    vCtx.font = '800 32px system-ui, -apple-system, sans-serif';
    vCtx.fillText('ROSE EXCHANGE', 36, 72);
    vCtx.fillStyle = '#38BDF8';
    vCtx.font = '700 18px ui-monospace, monospace';
    vCtx.fillText('LIVE MARKET MATRIX', 36, 106);

    const vCoins = market.coins.slice(0, 8);
    vCoins.forEach((coin, idx) => {
      const y = 148 + idx * 104;
      const pulse = computeLiveTickPulse(coin.price, idx + 5, tickBucket);
      vCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : 'rgba(13, 24, 44, 0.92)';
      vCtx.fillRect(28, y, 456, 86);
      vCtx.strokeStyle =
        pulse.dir === 1
          ? '#34D399'
          : pulse.dir === -1
            ? '#FB7185'
            : coin.change24h >= 0
              ? 'rgba(16, 185, 129, 0.45)'
              : 'rgba(244, 63, 94, 0.45)';
      vCtx.lineWidth = 2;
      vCtx.strokeRect(28, y, 456, 86);

      vCtx.fillStyle = '#E2E8F0';
      vCtx.font = '800 26px ui-monospace, monospace';
      vCtx.fillText(`${coin.symbol}/USDT`, 48, y + 38);

      vCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      vCtx.font = '800 28px ui-monospace, monospace';
      vCtx.fillText(fmtPrice(pulse.displayPrice), 48, y + 72);

      const up = coin.change24h >= 0;
      vCtx.fillStyle = up ? '#34D399' : '#FB7185';
      vCtx.font = '800 24px ui-monospace, monospace';
      vCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 335, y + 54);
    });
    verticalScreenTexture.needsUpdate = true;

    // --- C. Skybridge & Rotunda Live Ticker Ribbon ---
    tCtx.fillStyle = '#060B16';
    tCtx.fillRect(0, 0, 1024, 96);
    tCtx.fillStyle = '#10B981';
    tCtx.fillRect(0, 0, 1024, 4);
    tCtx.fillStyle = '#FFDE1A';
    tCtx.fillRect(0, 92, 1024, 4);

    let tx = 20;
    const tCoins = market.coins.slice(0, 6);
    if (tCoins.length > 0) {
      tCoins.forEach((coin, idx) => {
        if (tx > 980) return;
        const up = coin.change24h >= 0;
        const pulse = computeLiveTickPulse(coin.price, idx + 8, tickBucket);
        tCtx.fillStyle = '#FFDE1A';
        tCtx.font = '800 24px ui-monospace, monospace';
        tCtx.fillText(coin.symbol, tx, 58);
        tx += tCtx.measureText(coin.symbol).width + 10;

        tCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
        tCtx.font = '800 22px ui-monospace, monospace';
        const pStr = fmtPrice(pulse.displayPrice);
        tCtx.fillText(pStr, tx, 58);
        tx += tCtx.measureText(pStr).width + 8;

        tCtx.fillStyle = up ? '#34D399' : '#FB7185';
        tCtx.font = '700 18px ui-monospace, monospace';
        const cStr = `${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%   •   `;
        tCtx.fillText(cStr, tx, 58);
        tx += tCtx.measureText(cStr).width;
      });
    } else {
      tCtx.fillStyle = '#38BDF8';
      tCtx.font = '700 22px ui-monospace, monospace';
      tCtx.fillText('TRADE WITH ROSE · FUTURE TRADING CITY · REAL-TIME EXCHANGE NETWORK', 24, 58);
    }
    tickerRibbonTexture.needsUpdate = true;
  };

  updateLiveBillboards(
    {
      status: 'loading',
      source: 'Connecting',
      updatedAt: null,
      coins: [],
      candles: [],
      bids: [],
      asks: [],
    },
    0,
  );

  return {
    skyDomeMap,
    facadeAlbedo,
    facadeEmissive,
    facadeRoughness,
    wetRoadAlbedo,
    wetRoadRoughness,
    mainBillboardTexture,
    verticalScreenTexture,
    tickerRibbonTexture,
    updateLiveBillboards,
    dispose: () => {
      skyDomeMap.dispose();
      facadeAlbedo.dispose();
      facadeEmissive.dispose();
      facadeRoughness.dispose();
      wetRoadAlbedo.dispose();
      wetRoadRoughness.dispose();
      mainBillboardTexture.dispose();
      verticalScreenTexture.dispose();
      tickerRibbonTexture.dispose();
    },
  };
}
