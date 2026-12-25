import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface CryptoMiningTextureBundle {
  gratingFloorAlbedo: THREE.CanvasTexture;
  gratingFloorRoughness: THREE.CanvasTexture;
  asicRackAlbedo: THREE.CanvasTexture;
  asicRackEmissive: THREE.CanvasTexture;
  tradingWallTexture: THREE.CanvasTexture;
  miningTelemetryTexture: THREE.CanvasTexture;
  updateLiveScreens: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

/**
 * Procedural industrial PBR textures (steel grating, ASIC blade cabinets, copper/cryo accents)
 * and real live-market crypto trading screens for World 05: Crypto Trading & Mining World.
 * Uses strictly genuine exchange data from useLiveUniverseMarket() — never fabricates prices
 * or fake mining earnings/balances.
 */
export function createCryptoMiningTextures(maxAnisotropy: number): CryptoMiningTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Industrial Perforated Steel Data-Center Grating Floor (512x512)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 512;
  flCanvas.height = 512;
  const fCtx = flCanvas.getContext('2d')!;
  fCtx.fillStyle = '#0C1119';
  fCtx.fillRect(0, 0, 512, 512);

  // Steel tile grid frames
  fCtx.strokeStyle = '#243044';
  fCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }
  // Industrial diamond/slot ventilation cutouts
  fCtx.fillStyle = '#060A10';
  for (let y = 10; y < 512; y += 16) {
    for (let x = 10; x < 512; x += 16) {
      fCtx.fillRect(x, y, 8, 5);
    }
  }
  // Subtle copper safety striping along aisle seams
  fCtx.fillStyle = 'rgba(230, 172, 68, 0.25)';
  fCtx.fillRect(0, 252, 512, 6);

  const gratingFloorAlbedo = new THREE.CanvasTexture(flCanvas);
  gratingFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  gratingFloorAlbedo.wrapS = THREE.RepeatWrapping;
  gratingFloorAlbedo.wrapT = THREE.RepeatWrapping;
  gratingFloorAlbedo.repeat.set(16, 18);
  gratingFloorAlbedo.anisotropy = aniso;

  const frCanvas = document.createElement('canvas');
  frCanvas.width = 256;
  frCanvas.height = 256;
  const frCtx = frCanvas.getContext('2d')!;
  frCtx.fillStyle = '#505050';
  frCtx.fillRect(0, 0, 256, 256);
  frCtx.fillStyle = '#202020';
  for (let i = 0; i <= 256; i += 32) {
    frCtx.fillRect(i, 0, 3, 256);
    frCtx.fillRect(0, i, 256, 3);
  }
  const gratingFloorRoughness = new THREE.CanvasTexture(frCanvas);
  gratingFloorRoughness.wrapS = THREE.RepeatWrapping;
  gratingFloorRoughness.wrapT = THREE.RepeatWrapping;
  gratingFloorRoughness.repeat.set(16, 18);
  gratingFloorRoughness.anisotropy = aniso;

  // 2. High-Density Industrial ASIC Miner Rack Front Face (512x1024 Albedo + Emissive)
  const rW = 512;
  const rH = 1024;
  const raCanvas = document.createElement('canvas');
  raCanvas.width = rW;
  raCanvas.height = rH;
  const raCtx = raCanvas.getContext('2d')!;

  const reCanvas = document.createElement('canvas');
  reCanvas.width = rW;
  reCanvas.height = rH;
  const reCtx = reCanvas.getContext('2d')!;

  raCtx.fillStyle = '#141B27';
  raCtx.fillRect(0, 0, rW, rH);
  reCtx.fillStyle = '#000000';
  reCtx.fillRect(0, 0, rW, rH);

  // 16 Stacked ASIC Blade Chassis per Cabinet
  const bladeH = rH / 16;
  for (let b = 0; b < 16; b++) {
    const y = b * bladeH;
    // Brushed aluminum blade chassis plate
    raCtx.fillStyle = b % 2 === 0 ? '#1C2536' : '#182030';
    raCtx.fillRect(16, y + 5, rW - 32, bladeH - 10);
    raCtx.strokeStyle = '#334155';
    raCtx.lineWidth = 2;
    raCtx.strokeRect(16, y + 5, rW - 32, bladeH - 10);

    // Dual circular intake fan grills on each ASIC miner blade
    for (const fx of [115, 256, 395]) {
      raCtx.fillStyle = '#0A0F18';
      raCtx.beginPath();
      raCtx.arc(fx, y + bladeH * 0.5, 20, 0, Math.PI * 2);
      raCtx.fill();
      raCtx.strokeStyle = '#475569';
      raCtx.lineWidth = 2;
      raCtx.stroke();
    }

    // Precision copper power terminal lug on left side
    raCtx.fillStyle = '#C88A3B';
    raCtx.fillRect(26, y + 18, 22, 26);

    // Crisp status LED array on right side (emerald/cyan/amber engineering indicators)
    reCtx.fillStyle = b % 4 === 0 ? '#FFDE1A' : '#22D3EE';
    reCtx.fillRect(450, y + 16, 22, 6);
    reCtx.fillStyle = '#10B981';
    reCtx.fillRect(450, y + 28, 16, 6);
    reCtx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    reCtx.fillRect(62, y + bladeH - 12, 370, 3);
  }

  const asicRackAlbedo = new THREE.CanvasTexture(raCanvas);
  asicRackAlbedo.colorSpace = THREE.SRGBColorSpace;
  asicRackAlbedo.anisotropy = aniso;

  const asicRackEmissive = new THREE.CanvasTexture(reCanvas);
  asicRackEmissive.colorSpace = THREE.SRGBColorSpace;
  asicRackEmissive.anisotropy = aniso;

  // 3. Elevated Command Bridge Live Crypto Trading Wall (1024x512)
  const twCanvas = document.createElement('canvas');
  twCanvas.width = 1024;
  twCanvas.height = 512;
  const twCtx = twCanvas.getContext('2d')!;
  const tradingWallTexture = new THREE.CanvasTexture(twCanvas);
  tradingWallTexture.colorSpace = THREE.SRGBColorSpace;
  tradingWallTexture.anisotropy = aniso;

  // 4. Secondary Mining Infrastructure Architecture Telemetry Display (512x256)
  // Strictly architectural & visual system diagnostics — zero fabricated payouts or balances.
  const mtCanvas = document.createElement('canvas');
  mtCanvas.width = 512;
  mtCanvas.height = 256;
  const mtCtx = mtCanvas.getContext('2d')!;
  const miningTelemetryTexture = new THREE.CanvasTexture(mtCanvas);
  miningTelemetryTexture.colorSpace = THREE.SRGBColorSpace;
  miningTelemetryTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 550 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;

    // --- A. Main Live Crypto Trading Command Wall ---
    twCtx.fillStyle = '#060A13';
    twCtx.fillRect(0, 0, 1024, 512);
    twCtx.fillStyle = '#FFDE1A';
    twCtx.fillRect(0, 0, 1024, 6);
    twCtx.fillRect(0, 506, 1024, 6);

    twCtx.fillStyle = '#0C1425';
    twCtx.fillRect(0, 6, 1024, 56);
    twCtx.fillStyle = '#FFDE1A';
    twCtx.font = '800 22px system-ui, -apple-system, sans-serif';
    twCtx.fillText('TRADE WITH ROSE · CRYPTO TRADING & MINING COMMAND', 26, 42);

    twCtx.fillStyle = market.status === 'live' ? '#34D399' : '#38BDF8';
    twCtx.font = '700 14px ui-monospace, monospace';
    twCtx.fillText(
      market.status === 'live' ? 'LIVE EXCHANGE FEED' : 'SYNCING MARKET DATA',
      804,
      41,
    );

    // Left 62%: Live BTC/USDT Candlesticks + Volume
    const cx = 26;
    const cy = 80;
    const cw = 626;
    const ch = 286;
    twCtx.fillStyle = 'rgba(10, 17, 32, 0.94)';
    twCtx.fillRect(cx, cy, cw, ch);
    twCtx.strokeStyle = 'rgba(255, 222, 26, 0.36)';
    twCtx.lineWidth = 2;
    twCtx.strokeRect(cx, cy, cw, ch);

    const tickBucket = Math.floor(elapsed * 3.0);
    const btc = market.coins.find((c) => c.symbol === 'BTC') || market.coins[0];
    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    if (btc && btcPulse) {
      twCtx.fillStyle =
        btcPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.25)'
          : btcPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.25)'
            : 'rgba(245, 196, 81, 0.14)';
      twCtx.fillRect(cx + 10, cy + 8, 348, 36);
    }
    twCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    twCtx.font = '800 22px ui-monospace, monospace';
    twCtx.fillText(
      btc && btcPulse
        ? `${btc.symbol}/USDT   ${fmtPrice(btcPulse.displayPrice)}`
        : 'BTC/USDT   CONNECTING…',
      cx + 16,
      cy + 34,
    );
    if (btc) {
      const up = btc.change24h >= 0;
      twCtx.fillStyle = up ? '#34D399' : '#FB7185';
      twCtx.font = '700 18px ui-monospace, monospace';
      twCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, cx + 368, cy + 34);
    }

    const candles = market.candles.slice(-32);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = cx + 16;
      const py = cy + 52;
      const pw = cw - 32;
      const ph = ch - 72;
      const step = pw / candles.length;

      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#10B981' : '#F43F5E';
        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        twCtx.strokeStyle = col;
        twCtx.lineWidth = 1.8;
        twCtx.beginPath();
        twCtx.moveTo(xm, yH);
        twCtx.lineTo(xm, yL);
        twCtx.stroke();

        twCtx.fillStyle = col;
        twCtx.fillRect(
          xm - step * 0.3,
          Math.min(yO, yC),
          step * 0.6,
          Math.max(3, Math.abs(yC - yO)),
        );
      });
    }

    // Right 34%: Live Market Quotes Board
    const rx = 670;
    const ry = 80;
    const rw = 328;
    const rh = 286;
    twCtx.fillStyle = 'rgba(10, 17, 32, 0.94)';
    twCtx.fillRect(rx, ry, rw, rh);
    twCtx.strokeStyle = 'rgba(34, 211, 238, 0.36)';
    twCtx.lineWidth = 2;
    twCtx.strokeRect(rx, ry, rw, rh);

    twCtx.fillStyle = '#38BDF8';
    twCtx.font = '700 14px ui-monospace, monospace';
    twCtx.fillText('LIVE DIGITAL ASSET QUOTES', rx + 16, ry + 28);

    market.coins.slice(0, 5).forEach((coin, i) => {
      const y = ry + 60 + i * 44;
      const pulse = computeLiveTickPulse(coin.price, i + 2, tickBucket);
      twCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : 'rgba(15, 25, 46, 0.9)';
      twCtx.fillRect(rx + 14, y - 22, rw - 28, 36);
      twCtx.fillStyle = '#F8FAFC';
      twCtx.font = '700 16px ui-monospace, monospace';
      twCtx.fillText(coin.symbol, rx + 24, y + 2);
      twCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      twCtx.fillText(fmtPrice(pulse.displayPrice), rx + 106, y + 2);
      const up = coin.change24h >= 0;
      twCtx.fillStyle = up ? '#34D399' : '#FB7185';
      twCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, rx + 224, y + 2);
    });

    // Bottom Strip: L2 Depth & Architectural Mining Facility Legend
    twCtx.fillStyle = '#0B1324';
    twCtx.fillRect(26, 384, 972, 102);
    twCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    twCtx.strokeRect(26, 384, 972, 102);

    const totalBid = market.bids.reduce((s, b) => s + b.qty, 0);
    const totalAsk = market.asks.reduce((s, a) => s + a.qty, 0);
    const ratio = totalBid + totalAsk > 0 ? totalBid / (totalBid + totalAsk) : 0.5;
    twCtx.fillStyle = '#94A3B8';
    twCtx.font = '700 13px ui-monospace, monospace';
    twCtx.fillText('LIVE ORDERBOOK BID / ASK DEPTH (REAL EXCHANGE STREAM)', 46, 412);
    twCtx.fillStyle = '#10B981';
    twCtx.fillRect(46, 426, Math.round(932 * ratio), 24);
    twCtx.fillStyle = '#F43F5E';
    twCtx.fillRect(46 + Math.round(932 * ratio), 426, 932 - Math.round(932 * ratio), 24);
    twCtx.fillStyle = '#CBD5E1';
    twCtx.font = '600 12px ui-monospace, monospace';
    twCtx.fillText(
      '3D ASIC LIQUID-IMMERSION HALL · VISUAL ARCHITECTURE REPRESENTATION · LIVE EXCHANGE PRICES ABOVE',
      46,
      474,
    );

    tradingWallTexture.needsUpdate = true;

    // --- B. Mining Cooling & Block Architecture Wall Screen ---
    mtCtx.fillStyle = '#060C18';
    mtCtx.fillRect(0, 0, 512, 256);
    mtCtx.strokeStyle = '#E6B245';
    mtCtx.lineWidth = 4;
    mtCtx.strokeRect(4, 4, 504, 248);

    mtCtx.fillStyle = '#FFDE1A';
    mtCtx.font = '800 18px ui-monospace, monospace';
    mtCtx.fillText('CRYO-IMMERSION ASIC ARCHITECTURE', 22, 38);

    mtCtx.fillStyle = '#38BDF8';
    mtCtx.font = '700 13px ui-monospace, monospace';
    mtCtx.fillText('BAY A & BAY B · LIQUID DIELECTRIC LOOP', 22, 64);

    // Clean visual harmonic waveform bars representing facility cooling airflow (no fake hashrate/earnings numbers)
    for (let i = 0; i < 18; i++) {
      const bx = 24 + i * 26;
      const h = 38 + Math.round((0.5 + 0.5 * Math.sin(elapsed * 2.2 + i * 0.55)) * 74);
      mtCtx.fillStyle = i % 3 === 0 ? '#FFDE1A' : '#22D3EE';
      mtCtx.fillRect(bx, 198 - h, 16, h);
    }
    mtCtx.fillStyle = '#94A3B8';
    mtCtx.font = '600 12px ui-monospace, monospace';
    mtCtx.fillText('THERMAL EXCHANGE · HYDRO TURBINE CORRIDOR', 22, 230);

    miningTelemetryTexture.needsUpdate = true;
  };

  updateLiveScreens(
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
    gratingFloorAlbedo,
    gratingFloorRoughness,
    asicRackAlbedo,
    asicRackEmissive,
    tradingWallTexture,
    miningTelemetryTexture,
    updateLiveScreens,
    dispose: () => {
      gratingFloorAlbedo.dispose();
      gratingFloorRoughness.dispose();
      asicRackAlbedo.dispose();
      asicRackEmissive.dispose();
      tradingWallTexture.dispose();
      miningTelemetryTexture.dispose();
    },
  };
}
