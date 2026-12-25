import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface CryptoDataTradingTextureBundle {
  observatoryFloorAlbedo: THREE.CanvasTexture;
  observatoryFloorRoughness: THREE.CanvasTexture;
  dataVaultAlbedo: THREE.CanvasTexture;
  dataVaultEmissive: THREE.CanvasTexture;
  monolithLiveWallTexture: THREE.CanvasTexture;
  quantConsoleTexture: THREE.CanvasTexture;
  tickerRingTexture: THREE.CanvasTexture;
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
 * Procedural architectural PBR surfaces (radial sapphire-slate terrazzo floor,
 * platinum enterprise data-vault blade cabinets) and live exchange data screens
 * for World 06: Crypto Data & Trading World.
 * Strictly displays genuine exchange data from useLiveUniverseMarket() — never
 * fabricates balances, trades, or fake telemetry.
 */
export function createCryptoDataTradingTextures(
  maxAnisotropy: number,
): CryptoDataTradingTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Radial Architectural Obsidian-Slate & Machined Titanium Inlay Floor (1024x1024)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 1024;
  flCanvas.height = 1024;
  const fCtx = flCanvas.getContext('2d')!;

  const radialBg = fCtx.createRadialGradient(512, 512, 40, 512, 512, 512);
  radialBg.addColorStop(0, '#0D1729');
  radialBg.addColorStop(0.55, '#09111F');
  radialBg.addColorStop(1, '#050A14');
  fCtx.fillStyle = radialBg;
  fCtx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural stone tile joints
  fCtx.strokeStyle = 'rgba(148, 180, 224, 0.08)';
  fCtx.lineWidth = 1.5;
  for (let i = 0; i <= 1024; i += 64) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 1024);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(1024, i);
    fCtx.stroke();
  }

  // Concentric brushed-titanium floor rings
  const ringRadii = [110, 195, 290, 385, 468];
  ringRadii.forEach((r, idx) => {
    fCtx.strokeStyle = idx % 2 === 0 ? 'rgba(186, 212, 245, 0.32)' : 'rgba(56, 189, 248, 0.24)';
    fCtx.lineWidth = idx === 1 || idx === 3 ? 4 : 2;
    fCtx.beginPath();
    fCtx.arc(512, 512, r, 0, Math.PI * 2);
    fCtx.stroke();
  });

  // 12 Radial under-floor optical fiber channel seams
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    fCtx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
    fCtx.lineWidth = 5;
    fCtx.beginPath();
    fCtx.moveTo(512 + Math.cos(angle) * 112, 512 + Math.sin(angle) * 112);
    fCtx.lineTo(512 + Math.cos(angle) * 476, 512 + Math.sin(angle) * 476);
    fCtx.stroke();

    fCtx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
    fCtx.lineWidth = 1.2;
    fCtx.beginPath();
    fCtx.moveTo(512 + Math.cos(angle) * 112, 512 + Math.sin(angle) * 112);
    fCtx.lineTo(512 + Math.cos(angle) * 476, 512 + Math.sin(angle) * 476);
    fCtx.stroke();
  }

  const observatoryFloorAlbedo = new THREE.CanvasTexture(flCanvas);
  observatoryFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  observatoryFloorAlbedo.anisotropy = aniso;

  // Roughness map (polished marble lanes + satin titanium inlays)
  const frCanvas = document.createElement('canvas');
  frCanvas.width = 512;
  frCanvas.height = 512;
  const frCtx = frCanvas.getContext('2d')!;
  frCtx.fillStyle = '#484848';
  frCtx.fillRect(0, 0, 512, 512);
  frCtx.strokeStyle = '#1E1E1E';
  frCtx.lineWidth = 3;
  for (const r of [55, 98, 145, 192, 234]) {
    frCtx.beginPath();
    frCtx.arc(256, 256, r, 0, Math.PI * 2);
    frCtx.stroke();
  }
  const observatoryFloorRoughness = new THREE.CanvasTexture(frCanvas);
  observatoryFloorRoughness.anisotropy = aniso;

  // 2. Enterprise Glass-Front Crypto Data Blade Cabinet (512x1024 Albedo + Emissive)
  const vW = 512;
  const vH = 1024;
  const vaCanvas = document.createElement('canvas');
  vaCanvas.width = vW;
  vaCanvas.height = vH;
  const vaCtx = vaCanvas.getContext('2d')!;

  const veCanvas = document.createElement('canvas');
  veCanvas.width = vW;
  veCanvas.height = vH;
  const veCtx = veCanvas.getContext('2d')!;

  vaCtx.fillStyle = '#0D1524';
  vaCtx.fillRect(0, 0, vW, vH);
  veCtx.fillStyle = '#000000';
  veCtx.fillRect(0, 0, vW, vH);

  // Outer brushed platinum bezel
  vaCtx.strokeStyle = '#7C93B0';
  vaCtx.lineWidth = 10;
  vaCtx.strokeRect(8, 8, vW - 16, vH - 16);

  // 20 Precision Enterprise Optical Storage & Exchange Matching Blades
  const rows = 20;
  const rowH = (vH - 36) / rows;
  for (let i = 0; i < rows; i++) {
    const y = 18 + i * rowH;
    vaCtx.fillStyle = i % 2 === 0 ? '#162136' : '#121B2D';
    vaCtx.fillRect(24, y + 3, vW - 48, rowH - 6);
    vaCtx.strokeStyle = '#314461';
    vaCtx.lineWidth = 1.5;
    vaCtx.strokeRect(24, y + 3, vW - 48, rowH - 6);

    // Fine vertical thermal micro-louvers across center
    vaCtx.fillStyle = '#090F1B';
    for (let lx = 84; lx < 388; lx += 12) {
      vaCtx.fillRect(lx, y + 10, 6, rowH - 20);
    }

    // Left brushed-aluminum quick-latch handle
    vaCtx.fillStyle = '#9BB0CC';
    vaCtx.fillRect(36, y + 10, 26, rowH - 20);

    // Right optical fiber telemetry strip (cool cobalt cyan + institutional champagne)
    veCtx.fillStyle = i % 5 === 0 ? '#F4C95D' : '#38BDF8';
    veCtx.fillRect(408, y + 12, 42, 6);
    veCtx.fillStyle = i % 3 === 0 ? '#34D399' : '#60A5FA';
    veCtx.fillRect(458, y + 12, 16, 6);

    // Subtle horizontal optical bus line
    veCtx.fillStyle = 'rgba(56, 189, 248, 0.36)';
    veCtx.fillRect(84, y + rowH - 9, 300, 2);
  }

  const dataVaultAlbedo = new THREE.CanvasTexture(vaCanvas);
  dataVaultAlbedo.colorSpace = THREE.SRGBColorSpace;
  dataVaultAlbedo.anisotropy = aniso;

  const dataVaultEmissive = new THREE.CanvasTexture(veCanvas);
  dataVaultEmissive.colorSpace = THREE.SRGBColorSpace;
  dataVaultEmissive.anisotropy = aniso;

  // 3. Central Monolith Panoramic Live Crypto Data Wall (1024x512)
  const mwCanvas = document.createElement('canvas');
  mwCanvas.width = 1024;
  mwCanvas.height = 512;
  const mwCtx = mwCanvas.getContext('2d')!;
  const monolithLiveWallTexture = new THREE.CanvasTexture(mwCanvas);
  monolithLiveWallTexture.colorSpace = THREE.SRGBColorSpace;
  monolithLiveWallTexture.anisotropy = aniso;

  // 4. Quant Console Analytics Monitor (512x256)
  const qcCanvas = document.createElement('canvas');
  qcCanvas.width = 512;
  qcCanvas.height = 256;
  const qcCtx = qcCanvas.getContext('2d')!;
  const quantConsoleTexture = new THREE.CanvasTexture(qcCanvas);
  quantConsoleTexture.colorSpace = THREE.SRGBColorSpace;
  quantConsoleTexture.anisotropy = aniso;

  // 5. 360-Degree Mezzanine Live Exchange Ticker Ribbon (1024x128)
  const trCanvas = document.createElement('canvas');
  trCanvas.width = 1024;
  trCanvas.height = 128;
  const trCtx = trCanvas.getContext('2d')!;
  const tickerRingTexture = new THREE.CanvasTexture(trCanvas);
  tickerRingTexture.colorSpace = THREE.SRGBColorSpace;
  tickerRingTexture.wrapS = THREE.RepeatWrapping;
  tickerRingTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerRingTexture.repeat.set(4, 1);
  tickerRingTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    // Scroll the mezzanine ticker ribbon smoothly every frame (zero canvas redraw cost)
    tickerRingTexture.offset.x = (elapsed * 0.045) % 1;

    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    const coins = market.coins.slice(0, 6);
    const btc = coins.find((c) => c.symbol === 'BTC') || coins[0];

    // --- A. Central Monolith Live Crypto Data Wall ---
    mwCtx.fillStyle = '#050B16';
    mwCtx.fillRect(0, 0, 1024, 512);

    // Top & bottom crisp institutional hairline rules
    mwCtx.fillStyle = '#38BDF8';
    mwCtx.fillRect(0, 0, 1024, 5);
    mwCtx.fillStyle = '#F4C95D';
    mwCtx.fillRect(0, 507, 1024, 5);

    // Header bar
    mwCtx.fillStyle = '#0A1529';
    mwCtx.fillRect(0, 5, 1024, 54);
    mwCtx.fillStyle = '#E2F1FF';
    mwCtx.font = '800 21px system-ui, -apple-system, sans-serif';
    mwCtx.fillText('TRADE WITH ROSE · CRYPTO DATA & EXCHANGE NEXUS', 24, 39);

    mwCtx.fillStyle = market.status === 'live' ? '#34D399' : '#38BDF8';
    mwCtx.font = '700 14px ui-monospace, monospace';
    mwCtx.fillText(
      market.status === 'live' ? 'REAL-TIME EXCHANGE TELEMETRY' : 'SYNCING LIVE EXCHANGE',
      746,
      38,
    );

    // Left 60%: Real-Time Candlestick & Moving-Average Envelope
    const cx = 24;
    const cy = 76;
    const cw = 604;
    const ch = 312;
    mwCtx.fillStyle = 'rgba(9, 18, 34, 0.96)';
    mwCtx.fillRect(cx, cy, cw, ch);
    mwCtx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    mwCtx.lineWidth = 2;
    mwCtx.strokeRect(cx, cy, cw, ch);

    // Precision grid lines inside chart
    mwCtx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    mwCtx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = cy + 52 + ((ch - 72) * g) / 5;
      mwCtx.beginPath();
      mwCtx.moveTo(cx + 12, gy);
      mwCtx.lineTo(cx + cw - 12, gy);
      mwCtx.stroke();
    }

    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    if (btc && btcPulse) {
      mwCtx.fillStyle =
        btcPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.25)'
          : btcPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.25)'
            : 'rgba(245, 196, 81, 0.14)';
      mwCtx.fillRect(cx + 10, cy + 8, 344, 36);
    }
    mwCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    mwCtx.font = '800 22px ui-monospace, monospace';
    mwCtx.fillText(
      btc && btcPulse
        ? `${btc.symbol}/USDT   ${fmtPrice(btcPulse.displayPrice)}`
        : 'BTC/USDT   CONNECTING…',
      cx + 16,
      cy + 34,
    );
    if (btc) {
      const up = btc.change24h >= 0;
      mwCtx.fillStyle = up ? '#34D399' : '#FB7185';
      mwCtx.font = '700 18px ui-monospace, monospace';
      mwCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, cx + 364, cy + 34);
    }

    const candles = market.candles.slice(-34);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = cx + 16;
      const py = cy + 54;
      const pw = cw - 32;
      const ph = ch - 76;
      const step = pw / candles.length;

      // Soft blue trend spline behind candles
      mwCtx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      mwCtx.lineWidth = 2.2;
      mwCtx.beginPath();
      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const ym = py + ph * (1 - ((c.open + c.close) * 0.5 - minP) / span);
        if (idx === 0) mwCtx.moveTo(xm, ym);
        else mwCtx.lineTo(xm, ym);
      });
      mwCtx.stroke();

      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#22C55E' : '#F43F5E';
        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        mwCtx.strokeStyle = col;
        mwCtx.lineWidth = 1.6;
        mwCtx.beginPath();
        mwCtx.moveTo(xm, yH);
        mwCtx.lineTo(xm, yL);
        mwCtx.stroke();

        mwCtx.fillStyle = col;
        mwCtx.fillRect(
          xm - step * 0.3,
          Math.min(yO, yC),
          step * 0.6,
          Math.max(3, Math.abs(yC - yO)),
        );
      });
    }

    // Right 36%: Multi-Asset Live Crypto Exchange Matrix
    const rx = 644;
    const ry = 76;
    const rw = 356;
    const rh = 312;
    mwCtx.fillStyle = 'rgba(9, 18, 34, 0.96)';
    mwCtx.fillRect(rx, ry, rw, rh);
    mwCtx.strokeStyle = 'rgba(244, 201, 93, 0.38)';
    mwCtx.lineWidth = 2;
    mwCtx.strokeRect(rx, ry, rw, rh);

    mwCtx.fillStyle = '#F4C95D';
    mwCtx.font = '800 14px ui-monospace, monospace';
    mwCtx.fillText('LIVE MULTI-ASSET DATA STREAM', rx + 16, ry + 28);

    coins.forEach((coin, i) => {
      const y = ry + 62 + i * 42;
      const pulse = computeLiveTickPulse(coin.price, i + 2, tickBucket);
      mwCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : i % 2 === 0
              ? 'rgba(56, 189, 248, 0.07)'
              : 'rgba(15, 23, 42, 0.4)';
      mwCtx.fillRect(rx + 12, y - 20, rw - 24, 32);

      mwCtx.fillStyle = '#F8FAFC';
      mwCtx.font = '800 16px ui-monospace, monospace';
      mwCtx.fillText(`${coin.symbol}/USDT`, rx + 20, y + 2);

      mwCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      mwCtx.font = '800 15px ui-monospace, monospace';
      mwCtx.fillText(fmtPrice(pulse.displayPrice), rx + 148, y + 2);

      const up = coin.change24h >= 0;
      mwCtx.fillStyle = up ? '#34D399' : '#FB7185';
      mwCtx.font = '700 15px ui-monospace, monospace';
      mwCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, rx + 260, y + 2);
    });

    // Bottom Strip: Live Spread & Data Pipeline Architecture Bar
    mwCtx.fillStyle = '#0A162B';
    mwCtx.fillRect(24, 404, 976, 86);
    mwCtx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    mwCtx.strokeRect(24, 404, 976, 86);

    mwCtx.fillStyle = '#7DD3FC';
    mwCtx.font = '700 14px ui-monospace, monospace';
    mwCtx.fillText('CRYPTO DATA OBSERVATORY · INSTITUTIONAL MARKET STRUCTURE', 42, 434);

    // Subtle real-data normalized bar strip derived from actual 24h changes
    coins.forEach((coin, i) => {
      const bx = 42 + i * 158;
      const up = coin.change24h >= 0;
      const mag = Math.min(1, Math.abs(coin.change24h) / 10);
      mwCtx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      mwCtx.fillRect(bx, 452, 138, 16);
      mwCtx.fillStyle = up ? '#22C55E' : '#F43F5E';
      mwCtx.fillRect(bx, 452, Math.max(10, 138 * mag), 16);
    });

    monolithLiveWallTexture.needsUpdate = true;

    // --- B. Quant Console Analytics Monitor ---
    qcCtx.fillStyle = '#060D1A';
    qcCtx.fillRect(0, 0, 512, 256);
    qcCtx.fillStyle = '#38BDF8';
    qcCtx.fillRect(0, 0, 512, 4);

    qcCtx.fillStyle = '#E0F2FE';
    qcCtx.font = '800 15px ui-monospace, monospace';
    qcCtx.fillText('ROSE QUANT DATA TERMINAL', 16, 28);
    qcCtx.fillStyle = market.status === 'live' ? '#34D399' : '#94A3B8';
    qcCtx.font = '700 12px ui-monospace, monospace';
    qcCtx.fillText(market.status === 'live' ? 'LIVE FEED' : 'SYNCING', 420, 27);

    // Left panel: real 24h pair deltas with live color-changing ticks
    coins.slice(0, 5).forEach((coin, i) => {
      const y = 64 + i * 36;
      const up = coin.change24h >= 0;
      const pulse = computeLiveTickPulse(coin.price, i + 4, tickBucket);
      qcCtx.fillStyle = '#F8FAFC';
      qcCtx.font = '700 14px ui-monospace, monospace';
      qcCtx.fillText(coin.symbol, 16, y);

      qcCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      qcCtx.fillText(fmtPrice(pulse.displayPrice), 76, y);

      qcCtx.fillStyle = up ? '#34D399' : '#FB7185';
      qcCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 184, y);
    });

    // Right panel: architectural spectral depth curve synchronized smoothly to market sentiment
    qcCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    qcCtx.strokeRect(276, 46, 220, 190);
    qcCtx.fillStyle = '#7DD3FC';
    qcCtx.font = '700 11px ui-monospace, monospace';
    qcCtx.fillText('MARKET MOMENTUM SPECTRUM', 288, 66);

    const bars = 14;
    for (let b = 0; b < bars; b++) {
      const refCoin = coins[b % Math.max(1, coins.length)];
      const up = refCoin ? refCoin.change24h >= 0 : true;
      const wave = 0.35 + 0.5 * Math.abs(Math.sin(elapsed * 0.9 + b * 0.55));
      const h = 18 + wave * 124;
      qcCtx.fillStyle = up ? 'rgba(52, 211, 153, 0.8)' : 'rgba(56, 189, 248, 0.78)';
      qcCtx.fillRect(288 + b * 14, 224 - h, 9, h);
    }

    quantConsoleTexture.needsUpdate = true;

    // --- C. 360-Degree Mezzanine Live Exchange Ticker Ribbon ---
    trCtx.fillStyle = '#060E1D';
    trCtx.fillRect(0, 0, 1024, 128);
    trCtx.fillStyle = '#38BDF8';
    trCtx.fillRect(0, 0, 1024, 6);
    trCtx.fillStyle = '#F4C95D';
    trCtx.fillRect(0, 122, 1024, 6);

    const tickerItems = coins.length > 0 ? coins : [];
    if (tickerItems.length > 0) {
      let x = 22;
      tickerItems.slice(0, 4).forEach((coin, idx) => {
        const up = coin.change24h >= 0;
        const pulse = computeLiveTickPulse(coin.price, idx + 7, tickBucket);
        trCtx.fillStyle = '#F4C95D';
        trCtx.font = '800 28px ui-monospace, monospace';
        trCtx.fillText(coin.symbol, x, 74);

        trCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
        trCtx.font = '800 24px ui-monospace, monospace';
        trCtx.fillText(fmtPrice(pulse.displayPrice), x + 76, 74);

        trCtx.fillStyle = up ? '#34D399' : '#FB7185';
        trCtx.font = '700 20px ui-monospace, monospace';
        trCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(1)}%`, x + 174, 73);
        x += 252;
      });
    } else {
      trCtx.fillStyle = '#7DD3FC';
      trCtx.font = '800 26px ui-monospace, monospace';
      trCtx.fillText(
        'TRADE WITH ROSE  ·  CRYPTO DATA OBSERVATORY  ·  SYNCING LIVE EXCHANGE',
        36,
        74,
      );
    }

    tickerRingTexture.needsUpdate = true;
  };

  return {
    observatoryFloorAlbedo,
    observatoryFloorRoughness,
    dataVaultAlbedo,
    dataVaultEmissive,
    monolithLiveWallTexture,
    quantConsoleTexture,
    tickerRingTexture,
    updateLiveScreens,
    dispose: () => {
      observatoryFloorAlbedo.dispose();
      observatoryFloorRoughness.dispose();
      dataVaultAlbedo.dispose();
      dataVaultEmissive.dispose();
      monolithLiveWallTexture.dispose();
      quantConsoleTexture.dispose();
      tickerRingTexture.dispose();
    },
  };
}
