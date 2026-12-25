import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface BtcEthForexTextureBundle {
  marbleFloorAlbedo: THREE.CanvasTexture;
  marbleFloorRoughness: THREE.CanvasTexture;
  btcCoinFaceTexture: THREE.CanvasTexture;
  btcWallTexture: THREE.CanvasTexture;
  ethWallTexture: THREE.CanvasTexture;
  forexCenterWallTexture: THREE.CanvasTexture;
  deskScreenTexture: THREE.CanvasTexture;
  tickerHaloTexture: THREE.CanvasTexture;
  updateLiveScreens: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

interface FxSessionStatus {
  city: string;
  pairs: string;
  open: boolean;
  utcRange: string;
}

/**
 * Genuine real-time UTC global Forex market session status derived purely from Date().
 * Never invents fake FX exchange quotes.
 */
function getRealForexSessions(): FxSessionStatus[] {
  const now = new Date();
  const h = now.getUTCHours();
  const day = now.getUTCDay(); // 0=Sun, 6=Sat
  const isWeekend = day === 6 || (day === 0 && h < 22) || (day === 5 && h >= 22);
  return [
    { city: 'SYDNEY', pairs: 'AUD/USD · NZD/USD', open: !isWeekend && (h >= 22 || h < 7), utcRange: '22:00–07:00 UTC' },
    { city: 'TOKYO', pairs: 'USD/JPY · EUR/JPY', open: !isWeekend && h >= 0 && h < 9, utcRange: '00:00–09:00 UTC' },
    { city: 'LONDON', pairs: 'EUR/USD · GBP/USD', open: !isWeekend && h >= 8 && h < 17, utcRange: '08:00–17:00 UTC' },
    { city: 'NEW YORK', pairs: 'USD/CAD · XAU/USD', open: !isWeekend && h >= 13 && h < 22, utcRange: '13:00–22:00 UTC' },
  ];
}

/**
 * Procedural luxury bronze-marble PBR textures, embossed 24K Bitcoin medallion face,
 * and genuine live BTC / ETH / Global Forex session exchange walls for
 * World 08: Bitcoin, ETH & Forex Trading World.
 */
export function createBtcEthForexTextures(maxAnisotropy: number): BtcEthForexTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Dark Sovereign Obsidian-Bronze Marble Floor with Compass Meridian Inlays (1024x1024)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 1024;
  flCanvas.height = 1024;
  const fCtx = flCanvas.getContext('2d')!;

  const bg = fCtx.createRadialGradient(512, 512, 30, 512, 512, 520);
  bg.addColorStop(0, '#13111C');
  bg.addColorStop(0.55, '#0B0A12');
  bg.addColorStop(1, '#06060B');
  fCtx.fillStyle = bg;
  fCtx.fillRect(0, 0, 1024, 1024);

  // Architectural marble veining & brass floor grid
  fCtx.strokeStyle = 'rgba(218, 174, 86, 0.14)';
  fCtx.lineWidth = 1.6;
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

  // Concentric Gold & Sapphire Meridian Inlay Rings
  [124, 224, 342, 456].forEach((r, idx) => {
    fCtx.strokeStyle = idx % 2 === 0 ? 'rgba(245, 196, 81, 0.36)' : 'rgba(129, 140, 248, 0.28)';
    fCtx.lineWidth = idx === 0 || idx === 2 ? 4 : 2;
    fCtx.beginPath();
    fCtx.arc(512, 512, r, 0, Math.PI * 2);
    fCtx.stroke();
  });

  // Radial meridian spokes
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    fCtx.strokeStyle = i % 2 === 0 ? 'rgba(245, 196, 81, 0.22)' : 'rgba(148, 163, 184, 0.12)';
    fCtx.lineWidth = i % 4 === 0 ? 3 : 1.2;
    fCtx.beginPath();
    fCtx.moveTo(512 + Math.cos(a) * 124, 512 + Math.sin(a) * 124);
    fCtx.lineTo(512 + Math.cos(a) * 456, 512 + Math.sin(a) * 456);
    fCtx.stroke();
  }

  const marbleFloorAlbedo = new THREE.CanvasTexture(flCanvas);
  marbleFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  marbleFloorAlbedo.anisotropy = aniso;

  const frCanvas = document.createElement('canvas');
  frCanvas.width = 256;
  frCanvas.height = 256;
  const frCtx = frCanvas.getContext('2d')!;
  frCtx.fillStyle = '#383838';
  frCtx.fillRect(0, 0, 256, 256);
  frCtx.strokeStyle = '#141414';
  frCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    frCtx.beginPath();
    frCtx.moveTo(i, 0);
    frCtx.lineTo(i, 256);
    frCtx.stroke();
    frCtx.beginPath();
    frCtx.moveTo(0, i);
    frCtx.lineTo(256, i);
    frCtx.stroke();
  }
  const marbleFloorRoughness = new THREE.CanvasTexture(frCanvas);
  marbleFloorRoughness.anisotropy = aniso;

  // 2. Milled 24K Brushed-Gold Bitcoin Medallion Face Texture (512x512)
  const bcCanvas = document.createElement('canvas');
  bcCanvas.width = 512;
  bcCanvas.height = 512;
  const bCtx = bcCanvas.getContext('2d')!;

  const goldGrad = bCtx.createRadialGradient(256, 256, 20, 256, 256, 256);
  goldGrad.addColorStop(0, '#FCE08B');
  goldGrad.addColorStop(0.55, '#E5A93B');
  goldGrad.addColorStop(0.86, '#B87A1E');
  goldGrad.addColorStop(1, '#7A4F0F');
  bCtx.fillStyle = goldGrad;
  bCtx.fillRect(0, 0, 512, 512);

  // Concentric milled coin security rings & radial ticks
  bCtx.strokeStyle = '#FFF3C4';
  bCtx.lineWidth = 8;
  bCtx.beginPath();
  bCtx.arc(256, 256, 232, 0, Math.PI * 2);
  bCtx.stroke();

  bCtx.strokeStyle = '#7A4E0D';
  bCtx.lineWidth = 4;
  bCtx.beginPath();
  bCtx.arc(256, 256, 204, 0, Math.PI * 2);
  bCtx.stroke();

  for (let t = 0; t < 48; t++) {
    const a = (t / 48) * Math.PI * 2;
    bCtx.strokeStyle = t % 2 === 0 ? 'rgba(255, 245, 204, 0.7)' : 'rgba(110, 68, 10, 0.55)';
    bCtx.lineWidth = 3;
    bCtx.beginPath();
    bCtx.moveTo(256 + Math.cos(a) * 208, 256 + Math.sin(a) * 208);
    bCtx.lineTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
    bCtx.stroke();
  }

  // Bold embossed Bitcoin ₿ emblem
  bCtx.save();
  bCtx.translate(256, 256);
  bCtx.rotate(0.18);
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillStyle = '#5E3A08';
  bCtx.font = '900 264px system-ui, -apple-system, sans-serif';
  bCtx.fillText('₿', 6, 14);
  bCtx.fillStyle = '#FFF6D1';
  bCtx.fillText('₿', 0, 8);
  bCtx.restore();

  const btcCoinFaceTexture = new THREE.CanvasTexture(bcCanvas);
  btcCoinFaceTexture.colorSpace = THREE.SRGBColorSpace;
  btcCoinFaceTexture.anisotropy = aniso;

  // 3. Left Wing: BITCOIN Live Exchange Screen (768x512)
  const btcCanvas = document.createElement('canvas');
  btcCanvas.width = 768;
  btcCanvas.height = 512;
  const btcCtx = btcCanvas.getContext('2d')!;
  const btcWallTexture = new THREE.CanvasTexture(btcCanvas);
  btcWallTexture.colorSpace = THREE.SRGBColorSpace;
  btcWallTexture.anisotropy = aniso;

  // 4. Right Wing: ETHEREUM Live Exchange Screen (768x512)
  const ethCanvas = document.createElement('canvas');
  ethCanvas.width = 768;
  ethCanvas.height = 512;
  const ethCtx = ethCanvas.getContext('2d')!;
  const ethWallTexture = new THREE.CanvasTexture(ethCanvas);
  ethWallTexture.colorSpace = THREE.SRGBColorSpace;
  ethWallTexture.anisotropy = aniso;

  // 5. Center Grand Wall: GLOBAL FOREX & MULTI-CRYPTO SESSION MATRIX (1024x512)
  const fxCanvas = document.createElement('canvas');
  fxCanvas.width = 1024;
  fxCanvas.height = 512;
  const fxCtx = fxCanvas.getContext('2d')!;
  const forexCenterWallTexture = new THREE.CanvasTexture(fxCanvas);
  forexCenterWallTexture.colorSpace = THREE.SRGBColorSpace;
  forexCenterWallTexture.anisotropy = aniso;

  // 6. Executive Trading Desk Monitor (512x256)
  const dkCanvas = document.createElement('canvas');
  dkCanvas.width = 512;
  dkCanvas.height = 256;
  const dkCtx = dkCanvas.getContext('2d')!;
  const deskScreenTexture = new THREE.CanvasTexture(dkCanvas);
  deskScreenTexture.colorSpace = THREE.SRGBColorSpace;
  deskScreenTexture.anisotropy = aniso;

  // 7. 360° Overhead Crypto & Forex Ticker Halo (1024x128)
  const tkCanvas = document.createElement('canvas');
  tkCanvas.width = 1024;
  tkCanvas.height = 128;
  const tkCtx = tkCanvas.getContext('2d')!;
  const tickerHaloTexture = new THREE.CanvasTexture(tkCanvas);
  tickerHaloTexture.colorSpace = THREE.SRGBColorSpace;
  tickerHaloTexture.wrapS = THREE.RepeatWrapping;
  tickerHaloTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerHaloTexture.repeat.set(3, 1);
  tickerHaloTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    tickerHaloTexture.offset.x = (elapsed * 0.04) % 1;

    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    const coins = market.coins.slice(0, 6);
    const btc = coins.find((c) => c.symbol === 'BTC') || coins[0];
    const eth = coins.find((c) => c.symbol === 'ETH') || coins[1];
    const sessions = getRealForexSessions();

    // --- A. Left Wing: BITCOIN (BTC/USDT) Live Candlestick & Spot Feed ---
    btcCtx.fillStyle = '#09080F';
    btcCtx.fillRect(0, 0, 768, 512);
    btcCtx.fillStyle = '#F5B041';
    btcCtx.fillRect(0, 0, 768, 6);
    btcCtx.fillRect(0, 506, 768, 6);

    btcCtx.fillStyle = '#15121E';
    btcCtx.fillRect(0, 6, 768, 66);
    btcCtx.fillStyle = '#F5C451';
    btcCtx.font = '900 28px system-ui, -apple-system, sans-serif';
    btcCtx.fillText('₿  BITCOIN · BTC/USDT', 24, 48);

    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    btcCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    btcCtx.font = '800 26px ui-monospace, monospace';
    btcCtx.fillText(btc && btcPulse ? fmtPrice(btcPulse.displayPrice) : 'SYNCING…', 432, 48);
    if (btc) {
      const up = btc.change24h >= 0;
      btcCtx.fillStyle = up ? '#34D399' : '#FB7185';
      btcCtx.font = '800 20px ui-monospace, monospace';
      btcCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, 624, 47);
    }

    // Real BTC candlestick chart
    btcCtx.fillStyle = 'rgba(13, 12, 22, 0.96)';
    btcCtx.fillRect(22, 88, 724, 336);
    btcCtx.strokeStyle = 'rgba(245, 196, 81, 0.42)';
    btcCtx.lineWidth = 2;
    btcCtx.strokeRect(22, 88, 724, 336);

    const candles = market.candles.slice(-34);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = 38;
      const py = 108;
      const pw = 692;
      const ph = 296;
      const step = pw / candles.length;

      btcCtx.strokeStyle = 'rgba(245, 196, 81, 0.52)';
      btcCtx.lineWidth = 2.2;
      btcCtx.beginPath();
      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const ym = py + ph * (1 - ((c.open + c.close) * 0.5 - minP) / span);
        if (idx === 0) btcCtx.moveTo(xm, ym);
        else btcCtx.lineTo(xm, ym);
      });
      btcCtx.stroke();

      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#10B981' : '#F43F5E';
        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        btcCtx.strokeStyle = col;
        btcCtx.lineWidth = 1.8;
        btcCtx.beginPath();
        btcCtx.moveTo(xm, yH);
        btcCtx.lineTo(xm, yL);
        btcCtx.stroke();
        btcCtx.fillStyle = col;
        btcCtx.fillRect(xm - step * 0.3, Math.min(yO, yC), step * 0.6, Math.max(3, Math.abs(yC - yO)));
      });
    }

    btcCtx.fillStyle = '#F5C451';
    btcCtx.font = '700 15px ui-monospace, monospace';
    btcCtx.fillText(
      market.status === 'live' ? 'LIVE SPOT EXCHANGE TELEMETRY · BITCOIN MONOLITH' : 'CONNECTING TO LIVE FEED…',
      24,
      468,
    );
    btcWallTexture.needsUpdate = true;

    // --- B. Right Wing: ETHEREUM (ETH/USDT & ETH/BTC) Live Exchange Screen ---
    ethCtx.fillStyle = '#070916';
    ethCtx.fillRect(0, 0, 768, 512);
    ethCtx.fillStyle = '#818CF8';
    ethCtx.fillRect(0, 0, 768, 6);
    ethCtx.fillStyle = '#38BDF8';
    ethCtx.fillRect(0, 506, 768, 6);

    ethCtx.fillStyle = '#11162D';
    ethCtx.fillRect(0, 6, 768, 66);
    ethCtx.fillStyle = '#A5B4FC';
    ethCtx.font = '900 28px system-ui, -apple-system, sans-serif';
    ethCtx.fillText('◆  ETHEREUM · ETH/USDT', 24, 48);

    const ethPulse = eth ? computeLiveTickPulse(eth.price, 2, tickBucket) : null;
    ethCtx.fillStyle = ethPulse
      ? ethPulse.dir === 1
        ? '#4ADE80'
        : ethPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    ethCtx.font = '800 26px ui-monospace, monospace';
    ethCtx.fillText(eth && ethPulse ? fmtPrice(ethPulse.displayPrice) : 'SYNCING…', 446, 48);
    if (eth) {
      const up = eth.change24h >= 0;
      ethCtx.fillStyle = up ? '#34D399' : '#FB7185';
      ethCtx.font = '800 20px ui-monospace, monospace';
      ethCtx.fillText(`${up ? '▲ +' : '▼ '}${eth.change24h.toFixed(2)}%`, 626, 47);
    }

    // Derived genuine ETH/BTC ratio & Live Altcoin Matrix
    ethCtx.fillStyle = 'rgba(11, 16, 36, 0.96)';
    ethCtx.fillRect(22, 88, 724, 114);
    ethCtx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ethCtx.lineWidth = 2;
    ethCtx.strokeRect(22, 88, 724, 114);

    const ethBtcRatio =
      btc && eth && btc.price > 0 && eth.price > 0 ? (eth.price / btc.price).toFixed(5) : '—';
    ethCtx.fillStyle = '#93C5FD';
    ethCtx.font = '700 16px ui-monospace, monospace';
    ethCtx.fillText('LIVE ETH / BTC CROSS-ASSET RATIO', 42, 126);
    ethCtx.fillStyle = '#FFFFFF';
    ethCtx.font = '900 34px ui-monospace, monospace';
    ethCtx.fillText(`${ethBtcRatio} BTC`, 42, 174);

    // Live Crypto Multi-Pair Board inside Ethereum Wing
    ethCtx.fillStyle = 'rgba(11, 16, 36, 0.96)';
    ethCtx.fillRect(22, 220, 724, 212);
    ethCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ethCtx.strokeRect(22, 220, 724, 212);

    coins.slice(0, 4).forEach((coin, i) => {
      const y = 266 + i * 44;
      const pulse = computeLiveTickPulse(coin.price, i + 3, tickBucket);
      ethCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.22)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.22)'
            : i % 2 === 0
              ? 'rgba(129, 140, 248, 0.1)'
              : 'rgba(15, 23, 42, 0.45)';
      ethCtx.fillRect(36, y - 24, 696, 36);
      ethCtx.fillStyle = '#F8FAFC';
      ethCtx.font = '800 18px ui-monospace, monospace';
      ethCtx.fillText(`${coin.symbol}/USDT`, 52, y + 2);
      ethCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      ethCtx.fillText(fmtPrice(pulse.displayPrice), 286, y + 2);
      const up = coin.change24h >= 0;
      ethCtx.fillStyle = up ? '#34D399' : '#FB7185';
      ethCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 554, y + 2);
    });

    ethCtx.fillStyle = '#A5B4FC';
    ethCtx.font = '700 15px ui-monospace, monospace';
    ethCtx.fillText('SMART CONTRACT & DIGITAL ASSET LIQUIDITY · ETHEREUM SPIRE', 24, 472);
    ethWallTexture.needsUpdate = true;

    // --- C. Center Grand Wall: GLOBAL FOREX SESSIONS & CRYPTO EXCHANGE MATRIX ---
    fxCtx.fillStyle = '#070811';
    fxCtx.fillRect(0, 0, 1024, 512);
    const fxBar = fxCtx.createLinearGradient(0, 0, 1024, 0);
    fxBar.addColorStop(0, '#F5C451');
    fxBar.addColorStop(0.5, '#34D399');
    fxBar.addColorStop(1, '#818CF8');
    fxCtx.fillStyle = fxBar;
    fxCtx.fillRect(0, 0, 1024, 6);
    fxCtx.fillRect(0, 506, 1024, 6);

    fxCtx.fillStyle = '#101222';
    fxCtx.fillRect(0, 6, 1024, 58);
    fxCtx.fillStyle = '#F8FAFC';
    fxCtx.font = '800 22px system-ui, -apple-system, sans-serif';
    fxCtx.fillText('TRADE WITH ROSE · GLOBAL FOREX, BITCOIN & ETHEREUM EXCHANGE', 24, 43);

    const utcStr = new Date().toISOString().slice(11, 19) + ' UTC';
    fxCtx.fillStyle = '#F5C451';
    fxCtx.font = '800 16px ui-monospace, monospace';
    fxCtx.fillText(utcStr, 882, 42);

    // Top Half: 4 Live UTC Global Forex Session Cards (Sydney, Tokyo, London, New York)
    sessions.forEach((s, idx) => {
      const sx = 24 + idx * 248;
      const sy = 84;
      fxCtx.fillStyle = '#0E1222';
      fxCtx.fillRect(sx, sy, 232, 168);
      fxCtx.strokeStyle = s.open ? 'rgba(52, 211, 153, 0.7)' : 'rgba(148, 163, 184, 0.25)';
      fxCtx.lineWidth = 2;
      fxCtx.strokeRect(sx, sy, 232, 168);

      fxCtx.fillStyle = '#FFFFFF';
      fxCtx.font = '900 20px system-ui, sans-serif';
      fxCtx.fillText(s.city, sx + 16, sy + 36);

      fxCtx.fillStyle = s.open ? '#10B981' : '#64748B';
      fxCtx.fillRect(sx + 16, sy + 52, 92, 24);
      fxCtx.fillStyle = '#05070E';
      fxCtx.font = '800 12px ui-monospace, monospace';
      fxCtx.fillText(s.open ? 'SESSION OPEN' : 'CLOSED', sx + 22, sy + 68);

      fxCtx.fillStyle = '#F5C451';
      fxCtx.font = '700 14px ui-monospace, monospace';
      fxCtx.fillText(s.pairs, sx + 16, sy + 114);

      fxCtx.fillStyle = '#94A3B8';
      fxCtx.font = '600 12px ui-monospace, monospace';
      fxCtx.fillText(s.utcRange, sx + 16, sy + 144);
    });

    // Bottom Half: Live 24/7 Crypto Exchange Spot Strip (Genuine Real-Time Market Quotes)
    fxCtx.fillStyle = '#0B1020';
    fxCtx.fillRect(24, 274, 976, 206);
    fxCtx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
    fxCtx.strokeRect(24, 274, 976, 206);

    fxCtx.fillStyle = '#F5C451';
    fxCtx.font = '800 15px ui-monospace, monospace';
    fxCtx.fillText('24/7 CRYPTOCURRENCY SPOT LIQUIDITY · BITCOIN, ETHEREUM & MAJORS', 42, 306);

    coins.slice(0, 6).forEach((coin, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = 42 + col * 316;
      const by = 326 + row * 70;
      const pulse = computeLiveTickPulse(coin.price, idx + 4, tickBucket);
      fxCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.22)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.22)'
            : 'rgba(18, 25, 46, 0.92)';
      fxCtx.fillRect(bx, by, 300, 56);
      fxCtx.fillStyle =
        pulse.dir === 1
          ? '#10B981'
          : pulse.dir === -1
            ? '#F43F5E'
            : coin.symbol === 'BTC'
              ? '#F5C451'
              : coin.symbol === 'ETH'
                ? '#A5B4FC'
                : '#38BDF8';
      fxCtx.fillRect(bx, by, 5, 56);

      fxCtx.fillStyle = '#FFFFFF';
      fxCtx.font = '800 17px ui-monospace, monospace';
      fxCtx.fillText(`${coin.symbol}/USDT`, bx + 16, by + 24);
      fxCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      fxCtx.font = '800 15px ui-monospace, monospace';
      fxCtx.fillText(fmtPrice(pulse.displayPrice), bx + 16, by + 46);

      const up = coin.change24h >= 0;
      fxCtx.fillStyle = up ? '#34D399' : '#FB7185';
      fxCtx.font = '800 16px ui-monospace, monospace';
      fxCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, bx + 188, by + 36);
    });

    forexCenterWallTexture.needsUpdate = true;

    // --- D. Executive Desk Screen ---
    dkCtx.fillStyle = '#080912';
    dkCtx.fillRect(0, 0, 512, 256);
    dkCtx.fillStyle = '#F5C451';
    dkCtx.fillRect(0, 0, 512, 4);
    dkCtx.fillStyle = '#F8FAFC';
    dkCtx.font = '800 14px ui-monospace, monospace';
    dkCtx.fillText('ROSE CRYPTO & FOREX DESK', 16, 28);
    coins.slice(0, 5).forEach((coin, i) => {
      const y = 64 + i * 36;
      const up = coin.change24h >= 0;
      const pulse = computeLiveTickPulse(coin.price, i + 6, tickBucket);
      dkCtx.fillStyle = coin.symbol === 'BTC' ? '#F5C451' : coin.symbol === 'ETH' ? '#A5B4FC' : '#E2E8F0';
      dkCtx.font = '800 15px ui-monospace, monospace';
      dkCtx.fillText(coin.symbol, 16, y);
      dkCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      dkCtx.fillText(fmtPrice(pulse.displayPrice), 82, y);
      dkCtx.fillStyle = up ? '#34D399' : '#FB7185';
      dkCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 200, y);
    });

    dkCtx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
    dkCtx.strokeRect(298, 44, 198, 192);
    dkCtx.fillStyle = '#F5C451';
    dkCtx.font = '700 11px ui-monospace, monospace';
    dkCtx.fillText('FX SESSIONS (UTC)', 312, 66);
    sessions.forEach((s, i) => {
      const sy = 98 + i * 34;
      dkCtx.fillStyle = '#E2E8F0';
      dkCtx.font = '700 13px ui-monospace, monospace';
      dkCtx.fillText(s.city, 312, sy);
      dkCtx.fillStyle = s.open ? '#34D399' : '#64748B';
      dkCtx.fillText(s.open ? 'OPEN' : 'CLOSED', 418, sy);
    });
    deskScreenTexture.needsUpdate = true;

    // --- E. 360° Overhead Crypto & Forex Ticker Halo ---
    tkCtx.fillStyle = '#090913';
    tkCtx.fillRect(0, 0, 1024, 128);
    tkCtx.fillStyle = '#F5C451';
    tkCtx.fillRect(0, 0, 1024, 6);
    tkCtx.fillStyle = '#818CF8';
    tkCtx.fillRect(0, 122, 1024, 6);

    const haloPairs = coins.slice(0, 4);
    if (haloPairs.length > 0) {
      let x = 22;
      haloPairs.forEach((coin, idx) => {
        const up = coin.change24h >= 0;
        const pulse = computeLiveTickPulse(coin.price, idx + 8, tickBucket);
        tkCtx.fillStyle = coin.symbol === 'BTC' ? '#F5C451' : coin.symbol === 'ETH' ? '#A5B4FC' : '#38BDF8';
        tkCtx.font = '900 28px ui-monospace, monospace';
        tkCtx.fillText(coin.symbol, x, 75);
        tkCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
        tkCtx.font = '800 24px ui-monospace, monospace';
        tkCtx.fillText(fmtPrice(pulse.displayPrice), x + 76, 75);
        tkCtx.fillStyle = up ? '#34D399' : '#FB7185';
        tkCtx.font = '700 20px ui-monospace, monospace';
        tkCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(1)}%`, x + 174, 74);
        x += 252;
      });
    } else {
      tkCtx.fillStyle = '#F5C451';
      tkCtx.font = '800 26px ui-monospace, monospace';
      tkCtx.fillText('BITCOIN  ·  ETHEREUM  ·  GLOBAL FOREX SESSIONS  ·  TRADE WITH ROSE', 36, 75);
    }
    tickerHaloTexture.needsUpdate = true;
  };

  return {
    marbleFloorAlbedo,
    marbleFloorRoughness,
    btcCoinFaceTexture,
    btcWallTexture,
    ethWallTexture,
    forexCenterWallTexture,
    deskScreenTexture,
    tickerHaloTexture,
    updateLiveScreens,
    dispose: () => {
      marbleFloorAlbedo.dispose();
      marbleFloorRoughness.dispose();
      btcCoinFaceTexture.dispose();
      btcWallTexture.dispose();
      ethWallTexture.dispose();
      forexCenterWallTexture.dispose();
      deskScreenTexture.dispose();
      tickerHaloTexture.dispose();
    },
  };
}
