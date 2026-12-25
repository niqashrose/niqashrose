import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface TradingFloorTextureBundle {
  floorAlbedo: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  wallPanelAlbedo: THREE.CanvasTexture;
  jumbotronTexture: THREE.CanvasTexture;
  tickerRibbonTexture: THREE.CanvasTexture;
  sideMonitorTexture: THREE.CanvasTexture;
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
 * High-resolution procedural PBR textures and real-time exchange screens for
 * World 03: Robotic Trading Floor. Strictly displays genuine live data from
 * useLiveUniverseMarket() — never fabricates prices or fake trades.
 */
export function createTradingFloorTextures(maxAnisotropy: number): TradingFloorTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Dark Polished Architectural Terrazzo / Brushed-Slate Floor (512x512)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#0D121C';
  fCtx.fillRect(0, 0, 512, 512);
  // Subtle geometric stone tile seams
  fCtx.strokeStyle = 'rgba(255, 222, 26, 0.08)';
  fCtx.lineWidth = 2;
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
  // Micro mineral grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const v = 18 + (i % 20);
    fCtx.fillStyle = `rgba(${v}, ${v + 8}, ${v + 18}, 0.32)`;
    fCtx.fillRect(x, y, 2, 2);
  }
  const floorAlbedo = new THREE.CanvasTexture(floorCanvas);
  floorAlbedo.colorSpace = THREE.SRGBColorSpace;
  floorAlbedo.wrapS = THREE.RepeatWrapping;
  floorAlbedo.wrapT = THREE.RepeatWrapping;
  floorAlbedo.repeat.set(14, 14);
  floorAlbedo.anisotropy = aniso;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, 256, 256);
  rCtx.strokeStyle = '#909090';
  rCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i, 256);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, i);
    rCtx.lineTo(256, i);
    rCtx.stroke();
  }
  const floorRoughness = new THREE.CanvasTexture(roughCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(14, 14);
  floorRoughness.anisotropy = aniso;

  // 2. Architectural Acoustic Titanium & Server Bay Wall Panel (512x512)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 512;
  wallCanvas.height = 512;
  const wCtx = wallCanvas.getContext('2d')!;
  wCtx.fillStyle = '#121826';
  wCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 24) {
    wCtx.fillStyle = y % 48 === 0 ? '#182134' : '#0E1420';
    wCtx.fillRect(0, y, 512, 20);
    // Subtle institutional server blade telemetry bars
    if (y % 48 === 0) {
      for (let x = 22; x < 490; x += 44) {
        wCtx.fillStyle = (x + y) % 88 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 222, 26, 0.25)';
        wCtx.fillRect(x, y + 8, 18, 3);
      }
    }
  }
  const wallPanelAlbedo = new THREE.CanvasTexture(wallCanvas);
  wallPanelAlbedo.colorSpace = THREE.SRGBColorSpace;
  wallPanelAlbedo.wrapS = THREE.RepeatWrapping;
  wallPanelAlbedo.wrapT = THREE.RepeatWrapping;
  wallPanelAlbedo.repeat.set(8, 2);
  wallPanelAlbedo.anisotropy = aniso;

  // 3. Main Curved Panoramic Exchange Jumbotron (1024x512)
  const jumboCanvas = document.createElement('canvas');
  jumboCanvas.width = 1024;
  jumboCanvas.height = 512;
  const jCtx = jumboCanvas.getContext('2d')!;
  const jumbotronTexture = new THREE.CanvasTexture(jumboCanvas);
  jumbotronTexture.colorSpace = THREE.SRGBColorSpace;
  jumbotronTexture.anisotropy = aniso;

  // 4. 360° Suspended Live Ticker Ribbon (1024x96)
  const ribbonCanvas = document.createElement('canvas');
  ribbonCanvas.width = 1024;
  ribbonCanvas.height = 96;
  const tCtx = ribbonCanvas.getContext('2d')!;
  const tickerRibbonTexture = new THREE.CanvasTexture(ribbonCanvas);
  tickerRibbonTexture.colorSpace = THREE.SRGBColorSpace;
  tickerRibbonTexture.wrapS = THREE.RepeatWrapping;
  tickerRibbonTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerRibbonTexture.anisotropy = aniso;

  // 5. Robot Desk Side Terminal Monitor (512x256)
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 512;
  sideCanvas.height = 256;
  const sCtx = sideCanvas.getContext('2d')!;
  const sideMonitorTexture = new THREE.CanvasTexture(sideCanvas);
  sideMonitorTexture.colorSpace = THREE.SRGBColorSpace;
  sideMonitorTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    // --- A. Main Jumbotron ---
    jCtx.fillStyle = '#060A14';
    jCtx.fillRect(0, 0, 1024, 512);

    // Subtle institutional chart grid
    jCtx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    jCtx.lineWidth = 1;
    for (let x = 24; x < 1000; x += 64) {
      jCtx.beginPath();
      jCtx.moveTo(x, 56);
      jCtx.lineTo(x, 488);
      jCtx.stroke();
    }
    for (let y = 64; y < 488; y += 52) {
      jCtx.beginPath();
      jCtx.moveTo(24, y);
      jCtx.lineTo(1000, y);
      jCtx.stroke();
    }

    // Header bar
    jCtx.fillStyle = '#0B1325';
    jCtx.fillRect(0, 0, 1024, 54);
    jCtx.fillStyle = '#FFDE1A';
    jCtx.fillRect(0, 0, 1024, 4);
    jCtx.fillRect(0, 52, 1024, 2);

    jCtx.fillStyle = '#FFDE1A';
    jCtx.font = '800 22px system-ui, -apple-system, sans-serif';
    jCtx.fillText('TRADE WITH ROSE · EXCHANGE FLOOR TERMINAL', 24, 35);

    const statusText =
      market.status === 'live'
        ? 'LIVE MULTI-EXCHANGE FEED'
        : market.status === 'cached'
          ? 'SNAPSHOT TELEMETRY'
          : 'CONNECTING TO FEED';
    jCtx.fillStyle = market.status === 'live' ? '#34D399' : '#38BDF8';
    jCtx.font = '700 14px ui-monospace, monospace';
    jCtx.fillText(statusText, 765, 34);

    // Left 62% panel: Real BTC/USDT Candlesticks + Moving Average + Volume
    const chartX = 24;
    const chartY = 72;
    const chartW = 620;
    const chartH = 290;
    jCtx.fillStyle = 'rgba(10, 16, 30, 0.9)';
    jCtx.fillRect(chartX, chartY, chartW, chartH);
    jCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    jCtx.lineWidth = 1.5;
    jCtx.strokeRect(chartX, chartY, chartW, chartH);

    const btc = market.coins.find((c) => c.symbol === 'BTC') || market.coins[0];
    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    if (btc && btcPulse) {
      jCtx.fillStyle =
        btcPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : btcPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : 'rgba(245, 196, 81, 0.14)';
      jCtx.fillRect(chartX + 10, chartY + 6, 300, 30);
    }
    jCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#F8FAFC';
    jCtx.font = '800 18px ui-monospace, monospace';
    jCtx.fillText(
      btc && btcPulse
        ? `${btc.symbol}/USDT   ${fmtPrice(btcPulse.displayPrice)}`
        : 'BTC/USDT   SYNCING…',
      chartX + 16,
      chartY + 28,
    );
    if (btc) {
      const up = btc.change24h >= 0;
      jCtx.fillStyle = up ? '#34D399' : '#FB7185';
      jCtx.font = '700 16px ui-monospace, monospace';
      jCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}% (24H)`, chartX + 320, chartY + 28);
    }

    const candles = market.candles.slice(-34);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      let maxVol = 0.0001;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
        if (c.volume > maxVol) maxVol = c.volume;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = chartX + 16;
      const py = chartY + 46;
      const pw = chartW - 88;
      const ph = chartH - 72;
      const step = pw / candles.length;

      // Price scale ticks on right edge
      jCtx.fillStyle = '#94A3B8';
      jCtx.font = '600 11px ui-monospace, monospace';
      for (let g = 0; g <= 3; g++) {
        const val = maxP - (span * g) / 3;
        const gy = py + (ph * g) / 3;
        jCtx.fillText(fmtPrice(val), px + pw + 8, gy + 4);
      }

      // Draw volume bars & candlesticks
      jCtx.beginPath();
      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#22C55E' : '#F43F5E';

        // Volume histogram at bottom
        const vh = (c.volume / maxVol) * 34;
        jCtx.fillStyle = bull ? 'rgba(34, 197, 94, 0.25)' : 'rgba(244, 63, 94, 0.25)';
        jCtx.fillRect(xm - step * 0.3, py + ph - vh, step * 0.6, vh);

        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        jCtx.strokeStyle = col;
        jCtx.lineWidth = 1.6;
        jCtx.beginPath();
        jCtx.moveTo(xm, yH);
        jCtx.lineTo(xm, yL);
        jCtx.stroke();

        jCtx.fillStyle = col;
        jCtx.fillRect(xm - step * 0.3, Math.min(yO, yC), step * 0.6, Math.max(2.5, Math.abs(yC - yO)));
      });

      // Golden EMA ribbon overlay calculated from real closes
      jCtx.strokeStyle = '#FFDE1A';
      jCtx.lineWidth = 2.2;
      jCtx.beginPath();
      let ema = candles[0].close;
      const k = 2 / 7;
      candles.forEach((c, idx) => {
        ema = c.close * k + ema * (1 - k);
        const xm = px + idx * step + step * 0.5;
        const ye = py + ph * (1 - (ema - minP) / span);
        if (idx === 0) jCtx.moveTo(xm, ye);
        else jCtx.lineTo(xm, ye);
      });
      jCtx.stroke();
    } else {
      jCtx.fillStyle = '#94A3B8';
      jCtx.font = '600 16px ui-monospace, monospace';
      jCtx.fillText('Awaiting live exchange candlesticks…', chartX + 20, chartY + 150);
    }

    // Right 34% panel: Real Live Orderbook Depth (Bids vs Asks)
    const obX = 662;
    const obY = 72;
    const obW = 338;
    const obH = 290;
    jCtx.fillStyle = 'rgba(10, 16, 30, 0.9)';
    jCtx.fillRect(obX, obY, obW, obH);
    jCtx.strokeStyle = 'rgba(255, 222, 26, 0.32)';
    jCtx.lineWidth = 1.5;
    jCtx.strokeRect(obX, obY, obW, obH);

    jCtx.fillStyle = '#FFDE1A';
    jCtx.font = '700 14px ui-monospace, monospace';
    jCtx.fillText('L2 ORDERBOOK LIQUIDITY DEPTH', obX + 14, obY + 26);

    const asks = market.asks.slice(0, 6).reverse();
    const bids = market.bids.slice(0, 6);
    const maxQty = Math.max(
      0.0001,
      ...asks.map((a) => a.qty),
      ...bids.map((b) => b.qty),
    );

    asks.forEach((a, idx) => {
      const ry = obY + 42 + idx * 18;
      const barW = Math.min(obW - 28, (a.qty / maxQty) * (obW - 28));
      jCtx.fillStyle = 'rgba(244, 63, 94, 0.28)';
      jCtx.fillRect(obX + obW - 14 - barW, ry, barW, 14);
      jCtx.fillStyle = '#FDA4AF';
      jCtx.font = '600 12px ui-monospace, monospace';
      jCtx.fillText(fmtPrice(a.price), obX + 16, ry + 11);
      jCtx.fillStyle = '#E2E8F0';
      jCtx.fillText(a.qty.toFixed(3), obX + obW - 76, ry + 11);
    });

    jCtx.fillStyle = 'rgba(255, 222, 26, 0.25)';
    jCtx.fillRect(obX + 14, obY + 154, obW - 28, 2);

    bids.forEach((b, idx) => {
      const ry = obY + 164 + idx * 18;
      const barW = Math.min(obW - 28, (b.qty / maxQty) * (obW - 28));
      jCtx.fillStyle = 'rgba(34, 197, 94, 0.28)';
      jCtx.fillRect(obX + obW - 14 - barW, ry, barW, 14);
      jCtx.fillStyle = '#6EE7B7';
      jCtx.font = '600 12px ui-monospace, monospace';
      jCtx.fillText(fmtPrice(b.price), obX + 16, ry + 11);
      jCtx.fillStyle = '#E2E8F0';
      jCtx.fillText(b.qty.toFixed(3), obX + obW - 76, ry + 11);
    });

    // Bottom Strip: 6 Live Market Quotes
    const stripY = 380;
    const stripCoins = market.coins.slice(0, 6);
    const tileW = 158;
    stripCoins.forEach((coin, i) => {
      const tx = 24 + i * (tileW + 6);
      const pulse = computeLiveTickPulse(coin.price, i + 2, tickBucket);
      jCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.2)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.2)'
            : 'rgba(13, 21, 38, 0.94)';
      jCtx.fillRect(tx, stripY, tileW, 108);
      jCtx.strokeStyle =
        pulse.dir === 1
          ? '#34D399'
          : pulse.dir === -1
            ? '#FB7185'
            : 'rgba(255, 255, 255, 0.16)';
      jCtx.lineWidth = 1.5;
      jCtx.strokeRect(tx, stripY, tileW, 108);

      jCtx.fillStyle = '#CBD5E1';
      jCtx.font = '700 14px ui-monospace, monospace';
      jCtx.fillText(`${coin.symbol}/USDT`, tx + 12, stripY + 28);

      jCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      jCtx.font = '800 20px ui-monospace, monospace';
      jCtx.fillText(fmtPrice(pulse.displayPrice), tx + 12, stripY + 62);

      const up = coin.change24h >= 0;
      jCtx.fillStyle = up ? '#34D399' : '#FB7185';
      jCtx.font = '700 14px ui-monospace, monospace';
      jCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, tx + 12, stripY + 90);
    });

    jumbotronTexture.needsUpdate = true;

    // --- B. Suspended 360° Live Ticker Ribbon ---
    tCtx.fillStyle = '#070C17';
    tCtx.fillRect(0, 0, 1024, 96);
    tCtx.fillStyle = '#FFDE1A';
    tCtx.fillRect(0, 0, 1024, 4);
    tCtx.fillRect(0, 92, 1024, 4);

    let cursorX = 24;
    const tickerCoins = market.coins.length > 0 ? market.coins.slice(0, 6) : [];
    if (tickerCoins.length > 0) {
      tickerCoins.forEach((coin, idx) => {
        if (cursorX > 980) return;
        const up = coin.change24h >= 0;
        const pulse = computeLiveTickPulse(coin.price, idx + 4, tickBucket);
        tCtx.fillStyle = '#FFDE1A';
        tCtx.font = '800 24px ui-monospace, monospace';
        const symStr = `${coin.symbol}`;
        tCtx.fillText(symStr, cursorX, 58);
        cursorX += tCtx.measureText(symStr).width + 12;

        tCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
        tCtx.font = '800 22px ui-monospace, monospace';
        const prStr = fmtPrice(pulse.displayPrice);
        tCtx.fillText(prStr, cursorX, 58);
        cursorX += tCtx.measureText(prStr).width + 10;

        tCtx.fillStyle = up ? '#34D399' : '#FB7185';
        tCtx.font = '700 18px ui-monospace, monospace';
        const chStr = `${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%   |   `;
        tCtx.fillText(chStr, cursorX, 58);
        cursorX += tCtx.measureText(chStr).width;
      });
    } else {
      tCtx.fillStyle = '#FFDE1A';
      tCtx.font = '700 22px ui-monospace, monospace';
      tCtx.fillText('TRADE WITH ROSE · SYNCHRONIZING REAL-TIME MULTI-EXCHANGE FEEDS · NON-CUSTODIAL ENGINE', 24, 58);
    }
    tickerRibbonTexture.needsUpdate = true;

    // --- C. Robot Desk Side Terminal Monitor ---
    sCtx.fillStyle = '#060C18';
    sCtx.fillRect(0, 0, 512, 256);
    sCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    sCtx.lineWidth = 3;
    sCtx.strokeRect(4, 4, 504, 248);

    sCtx.fillStyle = '#38BDF8';
    sCtx.font = '700 14px ui-monospace, monospace';
    sCtx.fillText('ROBOTIC DESK · LIVE COLOR-TICK FEED', 18, 30);

    const deskCoins = market.coins.slice(0, 4);
    deskCoins.forEach((c, idx) => {
      const y = 62 + idx * 44;
      const pulse = computeLiveTickPulse(c.price, idx + 7, tickBucket);
      sCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.22)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.22)'
            : 'rgba(15, 25, 46, 0.9)';
      sCtx.fillRect(18, y - 22, 476, 36);
      sCtx.fillStyle = '#F8FAFC';
      sCtx.font = '700 17px ui-monospace, monospace';
      sCtx.fillText(`${c.symbol}/USDT`, 30, y + 2);
      sCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      sCtx.fillText(fmtPrice(pulse.displayPrice), 210, y + 2);
      const up = c.change24h >= 0;
      sCtx.fillStyle = up ? '#34D399' : '#FB7185';
      sCtx.fillText(`${up ? '▲ +' : '▼ '}${c.change24h.toFixed(2)}%`, 388, y + 2);
    });
    sideMonitorTexture.needsUpdate = true;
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
    floorAlbedo,
    floorRoughness,
    wallPanelAlbedo,
    jumbotronTexture,
    tickerRibbonTexture,
    sideMonitorTexture,
    updateLiveScreens,
    dispose: () => {
      floorAlbedo.dispose();
      floorRoughness.dispose();
      wallPanelAlbedo.dispose();
      jumbotronTexture.dispose();
      tickerRibbonTexture.dispose();
      sideMonitorTexture.dispose();
    },
  };
}
