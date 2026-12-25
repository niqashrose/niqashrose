import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface CryptoAiRobotTextureBundle {
  citadelFloorAlbedo: THREE.CanvasTexture;
  citadelFloorRoughness: THREE.CanvasTexture;
  miningRackAlbedo: THREE.CanvasTexture;
  miningRackEmissive: THREE.CanvasTexture;
  dataVaultAlbedo: THREE.CanvasTexture;
  dataVaultEmissive: THREE.CanvasTexture;
  liveExchangeWallTexture: THREE.CanvasTexture;
  robotPodScreenTexture: THREE.CanvasTexture;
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
 * Unified procedural PBR surfaces & genuine live-exchange screens for
 * World 07: Crypto Trading, Mining, Data & AI Robot World.
 * Strictly binds live crypto prices & candlesticks to useLiveUniverseMarket() —
 * never fabricates trades, balances, or mining earnings.
 */
export function createCryptoAiRobotTextures(maxAnisotropy: number): CryptoAiRobotTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Sovereign Dark Obsidian Architectural Floor with Gold/Cyan/Violet Zone Conduits (1024x1024)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 1024;
  flCanvas.height = 1024;
  const fCtx = flCanvas.getContext('2d')!;

  fCtx.fillStyle = '#070A13';
  fCtx.fillRect(0, 0, 1024, 1024);

  // Precision beveled architectural slab grid
  fCtx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  fCtx.lineWidth = 2;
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

  // Central octagonal AI nexus inlay rings
  fCtx.strokeStyle = 'rgba(232, 184, 91, 0.36)';
  fCtx.lineWidth = 5;
  fCtx.beginPath();
  fCtx.arc(512, 512, 148, 0, Math.PI * 2);
  fCtx.stroke();

  fCtx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  fCtx.lineWidth = 3;
  fCtx.beginPath();
  fCtx.arc(512, 512, 236, 0, Math.PI * 2);
  fCtx.stroke();

  // West (Mining Gold) -> Center -> East (Data Cyan) main power & optical bus axis
  const westGrad = fCtx.createLinearGradient(0, 512, 512, 512);
  westGrad.addColorStop(0, 'rgba(232, 184, 91, 0.42)');
  westGrad.addColorStop(1, 'rgba(139, 92, 246, 0.35)');
  fCtx.fillStyle = westGrad;
  fCtx.fillRect(36, 504, 476, 16);

  const eastGrad = fCtx.createLinearGradient(512, 512, 1024, 512);
  eastGrad.addColorStop(0, 'rgba(139, 92, 246, 0.35)');
  eastGrad.addColorStop(1, 'rgba(56, 189, 248, 0.44)');
  fCtx.fillStyle = eastGrad;
  fCtx.fillRect(512, 504, 476, 16);

  // Center -> North Trading Wall emerald-violet neural highway
  const northGrad = fCtx.createLinearGradient(512, 512, 512, 32);
  northGrad.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
  northGrad.addColorStop(1, 'rgba(16, 185, 129, 0.45)');
  fCtx.fillStyle = northGrad;
  fCtx.fillRect(504, 32, 16, 480);

  const citadelFloorAlbedo = new THREE.CanvasTexture(flCanvas);
  citadelFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  citadelFloorAlbedo.anisotropy = aniso;

  const frCanvas = document.createElement('canvas');
  frCanvas.width = 256;
  frCanvas.height = 256;
  const frCtx = frCanvas.getContext('2d')!;
  frCtx.fillStyle = '#4A4A4A';
  frCtx.fillRect(0, 0, 256, 256);
  frCtx.strokeStyle = '#1B1B1B';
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
  const citadelFloorRoughness = new THREE.CanvasTexture(frCanvas);
  citadelFloorRoughness.anisotropy = aniso;

  // 2. West Zone: Industrial Copper & Gunmetal ASIC Mining Rack Front (512x1024)
  const maCanvas = document.createElement('canvas');
  maCanvas.width = 512;
  maCanvas.height = 1024;
  const maCtx = maCanvas.getContext('2d')!;
  const meCanvas = document.createElement('canvas');
  meCanvas.width = 512;
  meCanvas.height = 1024;
  const meCtx = meCanvas.getContext('2d')!;

  maCtx.fillStyle = '#121822';
  maCtx.fillRect(0, 0, 512, 1024);
  meCtx.fillStyle = '#000000';
  meCtx.fillRect(0, 0, 512, 1024);

  const bladeH = 1024 / 16;
  for (let b = 0; b < 16; b++) {
    const y = b * bladeH;
    maCtx.fillStyle = b % 2 === 0 ? '#1C2434' : '#161E2C';
    maCtx.fillRect(14, y + 4, 484, bladeH - 8);
    maCtx.strokeStyle = '#334155';
    maCtx.lineWidth = 2;
    maCtx.strokeRect(14, y + 4, 484, bladeH - 8);

    // Copper heavy-current bus lug
    maCtx.fillStyle = '#D4943A';
    maCtx.fillRect(24, y + 16, 24, 30);

    // Triple circular intake fan shrouds
    for (const fx of [118, 256, 392]) {
      maCtx.fillStyle = '#090D16';
      maCtx.beginPath();
      maCtx.arc(fx, y + bladeH * 0.5, 20, 0, Math.PI * 2);
      maCtx.fill();
      maCtx.strokeStyle = '#64748B';
      maCtx.lineWidth = 2;
      maCtx.stroke();
    }

    // Crisp gold & emerald ASIC thermal/hash indicators
    meCtx.fillStyle = b % 3 === 0 ? '#F5C451' : '#10B981';
    meCtx.fillRect(450, y + 16, 24, 7);
    meCtx.fillStyle = 'rgba(245, 196, 81, 0.48)';
    meCtx.fillRect(62, y + bladeH - 11, 370, 3);
  }

  const miningRackAlbedo = new THREE.CanvasTexture(maCanvas);
  miningRackAlbedo.colorSpace = THREE.SRGBColorSpace;
  miningRackAlbedo.anisotropy = aniso;

  const miningRackEmissive = new THREE.CanvasTexture(meCanvas);
  miningRackEmissive.colorSpace = THREE.SRGBColorSpace;
  miningRackEmissive.anisotropy = aniso;

  // 3. East Zone: Enterprise Optical Crypto Data Vault Blade Face (512x1024)
  const daCanvas = document.createElement('canvas');
  daCanvas.width = 512;
  daCanvas.height = 1024;
  const daCtx = daCanvas.getContext('2d')!;
  const deCanvas = document.createElement('canvas');
  deCanvas.width = 512;
  deCanvas.height = 1024;
  const deCtx = deCanvas.getContext('2d')!;

  daCtx.fillStyle = '#0D1524';
  daCtx.fillRect(0, 0, 512, 1024);
  deCtx.fillStyle = '#000000';
  deCtx.fillRect(0, 0, 512, 1024);

  daCtx.strokeStyle = '#6B85A6';
  daCtx.lineWidth = 8;
  daCtx.strokeRect(8, 8, 496, 1008);

  const vRows = 20;
  const vRowH = 988 / vRows;
  for (let i = 0; i < vRows; i++) {
    const y = 18 + i * vRowH;
    daCtx.fillStyle = i % 2 === 0 ? '#162338' : '#111C2F';
    daCtx.fillRect(24, y + 3, 464, vRowH - 6);
    daCtx.strokeStyle = '#334B6B';
    daCtx.lineWidth = 1.5;
    daCtx.strokeRect(24, y + 3, 464, vRowH - 6);

    daCtx.fillStyle = '#080E1A';
    for (let lx = 84; lx < 386; lx += 12) {
      daCtx.fillRect(lx, y + 9, 6, vRowH - 18);
    }
    daCtx.fillStyle = '#94AECB';
    daCtx.fillRect(36, y + 9, 24, vRowH - 18);

    // Arctic cyan & violet AI-data sync LEDs
    deCtx.fillStyle = i % 4 === 0 ? '#A78BFA' : '#38BDF8';
    deCtx.fillRect(408, y + 11, 44, 6);
    deCtx.fillStyle = '#34D399';
    deCtx.fillRect(460, y + 11, 14, 6);
    deCtx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    deCtx.fillRect(84, y + vRowH - 8, 300, 2);
  }

  const dataVaultAlbedo = new THREE.CanvasTexture(daCanvas);
  dataVaultAlbedo.colorSpace = THREE.SRGBColorSpace;
  dataVaultAlbedo.anisotropy = aniso;

  const dataVaultEmissive = new THREE.CanvasTexture(deCanvas);
  dataVaultEmissive.colorSpace = THREE.SRGBColorSpace;
  dataVaultEmissive.anisotropy = aniso;

  // 4. North Zone: Monumental Live Crypto Exchange Wall (1024x512)
  const lwCanvas = document.createElement('canvas');
  lwCanvas.width = 1024;
  lwCanvas.height = 512;
  const lwCtx = lwCanvas.getContext('2d')!;
  const liveExchangeWallTexture = new THREE.CanvasTexture(lwCanvas);
  liveExchangeWallTexture.colorSpace = THREE.SRGBColorSpace;
  liveExchangeWallTexture.anisotropy = aniso;

  // 5. AI Robot Trading Pod Console Monitor (512x256)
  const rpCanvas = document.createElement('canvas');
  rpCanvas.width = 512;
  rpCanvas.height = 256;
  const rpCtx = rpCanvas.getContext('2d')!;
  const robotPodScreenTexture = new THREE.CanvasTexture(rpCanvas);
  robotPodScreenTexture.colorSpace = THREE.SRGBColorSpace;
  robotPodScreenTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    const coins = market.coins.slice(0, 6);
    const btc = coins.find((c) => c.symbol === 'BTC') || coins[0];

    // --- A. Monumental North Live Crypto Trading Wall ---
    lwCtx.fillStyle = '#050812';
    lwCtx.fillRect(0, 0, 1024, 512);

    // Top & bottom metallic gradient trim lines
    const topBar = lwCtx.createLinearGradient(0, 0, 1024, 0);
    topBar.addColorStop(0, '#F5C451');
    topBar.addColorStop(0.5, '#A78BFA');
    topBar.addColorStop(1, '#38BDF8');
    lwCtx.fillStyle = topBar;
    lwCtx.fillRect(0, 0, 1024, 6);
    lwCtx.fillRect(0, 506, 1024, 6);

    lwCtx.fillStyle = '#0A1122';
    lwCtx.fillRect(0, 6, 1024, 54);
    lwCtx.fillStyle = '#F8FAFC';
    lwCtx.font = '800 20px system-ui, -apple-system, sans-serif';
    lwCtx.fillText('TRADE WITH ROSE · CRYPTO TRADING · MINING · DATA · AI ROBOT NEXUS', 22, 40);

    lwCtx.fillStyle = market.status === 'live' ? '#34D399' : '#38BDF8';
    lwCtx.font = '700 14px ui-monospace, monospace';
    lwCtx.fillText(
      market.status === 'live' ? 'LIVE EXCHANGE FEED' : 'SYNCING EXCHANGE',
      826,
      39,
    );

    // Left Chart Panel: Live BTC/USDT Candlesticks
    const cx = 22;
    const cy = 76;
    const cw = 610;
    const ch = 314;
    lwCtx.fillStyle = 'rgba(9, 15, 29, 0.96)';
    lwCtx.fillRect(cx, cy, cw, ch);
    lwCtx.strokeStyle = 'rgba(167, 139, 250, 0.42)';
    lwCtx.lineWidth = 2;
    lwCtx.strokeRect(cx, cy, cw, ch);

    lwCtx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    lwCtx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = cy + 52 + ((ch - 70) * g) / 5;
      lwCtx.beginPath();
      lwCtx.moveTo(cx + 12, gy);
      lwCtx.lineTo(cx + cw - 12, gy);
      lwCtx.stroke();
    }

    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    if (btc && btcPulse) {
      lwCtx.fillStyle =
        btcPulse.dir === 1
          ? 'rgba(16, 185, 129, 0.25)'
          : btcPulse.dir === -1
            ? 'rgba(244, 63, 94, 0.25)'
            : 'rgba(245, 196, 81, 0.14)';
      lwCtx.fillRect(cx + 10, cy + 8, 344, 36);
    }
    lwCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#FFFFFF';
    lwCtx.font = '800 22px ui-monospace, monospace';
    lwCtx.fillText(
      btc && btcPulse
        ? `${btc.symbol}/USDT   ${fmtPrice(btcPulse.displayPrice)}`
        : 'BTC/USDT   CONNECTING…',
      cx + 16,
      cy + 34,
    );
    if (btc) {
      const up = btc.change24h >= 0;
      lwCtx.fillStyle = up ? '#34D399' : '#FB7185';
      lwCtx.font = '700 18px ui-monospace, monospace';
      lwCtx.fillText(`${up ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%`, cx + 364, cy + 34);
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
      const ph = ch - 74;
      const step = pw / candles.length;

      // Smooth neural trend spline
      lwCtx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
      lwCtx.lineWidth = 2.2;
      lwCtx.beginPath();
      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const ym = py + ph * (1 - ((c.open + c.close) * 0.5 - minP) / span);
        if (idx === 0) lwCtx.moveTo(xm, ym);
        else lwCtx.lineTo(xm, ym);
      });
      lwCtx.stroke();

      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#10B981' : '#F43F5E';
        const yH = py + ph * (1 - (c.high - minP) / span);
        const yL = py + ph * (1 - (c.low - minP) / span);
        const yO = py + ph * (1 - (c.open - minP) / span);
        const yC = py + ph * (1 - (c.close - minP) / span);

        lwCtx.strokeStyle = col;
        lwCtx.lineWidth = 1.7;
        lwCtx.beginPath();
        lwCtx.moveTo(xm, yH);
        lwCtx.lineTo(xm, yL);
        lwCtx.stroke();

        lwCtx.fillStyle = col;
        lwCtx.fillRect(
          xm - step * 0.3,
          Math.min(yO, yC),
          step * 0.6,
          Math.max(3, Math.abs(yC - yO)),
        );
      });
    }

    // Right Panel: Multi-Asset Live Crypto Feed
    const rx = 648;
    const ry = 76;
    const rw = 354;
    const rh = 314;
    lwCtx.fillStyle = 'rgba(9, 15, 29, 0.96)';
    lwCtx.fillRect(rx, ry, rw, rh);
    lwCtx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    lwCtx.lineWidth = 2;
    lwCtx.strokeRect(rx, ry, rw, rh);

    lwCtx.fillStyle = '#38BDF8';
    lwCtx.font = '800 14px ui-monospace, monospace';
    lwCtx.fillText('LIVE MULTI-PAIR EXCHANGE STREAM', rx + 16, ry + 28);

    coins.forEach((coin, i) => {
      const y = ry + 62 + i * 42;
      const pulse = computeLiveTickPulse(coin.price, i + 2, tickBucket);
      lwCtx.fillStyle =
        pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.24)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.24)'
            : i % 2 === 0
              ? 'rgba(56, 189, 248, 0.08)'
              : 'rgba(15, 23, 42, 0.45)';
      lwCtx.fillRect(rx + 12, y - 20, rw - 24, 32);

      lwCtx.fillStyle = '#F8FAFC';
      lwCtx.font = '800 16px ui-monospace, monospace';
      lwCtx.fillText(`${coin.symbol}/USDT`, rx + 20, y + 2);

      lwCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      lwCtx.font = '800 15px ui-monospace, monospace';
      lwCtx.fillText(fmtPrice(pulse.displayPrice), rx + 148, y + 2);

      const up = coin.change24h >= 0;
      lwCtx.fillStyle = up ? '#34D399' : '#FB7185';
      lwCtx.font = '700 15px ui-monospace, monospace';
      lwCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, rx + 260, y + 2);
    });

    // Bottom 4-Pillar Unified Architecture Ribbon (visual domain architecture — zero fabricated stats)
    const pillars: Array<{ label: string; color: string }> = [
      { label: 'WEST · LIQUID ASIC MINING', color: '#F5C451' },
      { label: 'CENTER · AI ROBOT CORE', color: '#A78BFA' },
      { label: 'NORTH · LIVE CRYPTO EXCHANGE', color: '#34D399' },
      { label: 'EAST · CRYPTO DATA VAULTS', color: '#38BDF8' },
    ];
    pillars.forEach((p, idx) => {
      const bx = 22 + idx * 248;
      lwCtx.fillStyle = '#0B1325';
      lwCtx.fillRect(bx, 408, 236, 82);
      lwCtx.fillStyle = p.color;
      lwCtx.fillRect(bx, 408, 236, 4);
      lwCtx.font = '800 13px ui-monospace, monospace';
      lwCtx.fillText(p.label, bx + 12, 444);

      const wave = 0.45 + 0.45 * Math.sin(elapsed * 1.3 + idx * 1.4);
      lwCtx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      lwCtx.fillRect(bx + 12, 462, 212, 12);
      lwCtx.fillStyle = p.color;
      lwCtx.fillRect(bx + 12, 462, Math.max(24, 212 * wave), 12);
    });

    liveExchangeWallTexture.needsUpdate = true;

    // --- B. AI Robot Operator Console Screen ---
    rpCtx.fillStyle = '#060A16';
    rpCtx.fillRect(0, 0, 512, 256);
    rpCtx.fillStyle = '#A78BFA';
    rpCtx.fillRect(0, 0, 512, 4);

    rpCtx.fillStyle = '#EDE9FE';
    rpCtx.font = '800 14px ui-monospace, monospace';
    rpCtx.fillText('AI ROBOT TRADER · LIVE MARKET SYNC', 14, 28);

    coins.slice(0, 5).forEach((coin, i) => {
      const y = 62 + i * 36;
      const up = coin.change24h >= 0;
      const pulse = computeLiveTickPulse(coin.price, i + 5, tickBucket);
      rpCtx.fillStyle = '#F8FAFC';
      rpCtx.font = '700 14px ui-monospace, monospace';
      rpCtx.fillText(coin.symbol, 14, y);
      rpCtx.fillStyle = pulse.dir === 1 ? '#4ADE80' : pulse.dir === -1 ? '#FB7185' : '#FFDE45';
      rpCtx.fillText(fmtPrice(pulse.displayPrice), 72, y);
      rpCtx.fillStyle = up ? '#34D399' : '#FB7185';
      rpCtx.fillText(`${up ? '▲ +' : '▼ '}${coin.change24h.toFixed(2)}%`, 182, y);
    });

    // Right side neural signal spectrum bars
    rpCtx.strokeStyle = 'rgba(167, 139, 250, 0.4)';
    rpCtx.strokeRect(274, 44, 224, 194);
    rpCtx.fillStyle = '#C4B5FD';
    rpCtx.font = '700 11px ui-monospace, monospace';
    rpCtx.fillText('NEURAL SIGNAL SPECTRUM', 288, 64);

    for (let b = 0; b < 14; b++) {
      const h = 16 + (0.3 + 0.6 * Math.abs(Math.sin(elapsed * 1.4 + b * 0.6))) * 130;
      rpCtx.fillStyle = b % 3 === 0 ? '#F5C451' : b % 2 === 0 ? '#38BDF8' : '#A78BFA';
      rpCtx.fillRect(288 + b * 14, 226 - h, 9, h);
    }

    robotPodScreenTexture.needsUpdate = true;
  };

  return {
    citadelFloorAlbedo,
    citadelFloorRoughness,
    miningRackAlbedo,
    miningRackEmissive,
    dataVaultAlbedo,
    dataVaultEmissive,
    liveExchangeWallTexture,
    robotPodScreenTexture,
    updateLiveScreens,
    dispose: () => {
      citadelFloorAlbedo.dispose();
      citadelFloorRoughness.dispose();
      miningRackAlbedo.dispose();
      miningRackEmissive.dispose();
      dataVaultAlbedo.dispose();
      dataVaultEmissive.dispose();
      liveExchangeWallTexture.dispose();
      robotPodScreenTexture.dispose();
    },
  };
}
