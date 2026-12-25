import * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import { computeLiveTickPulse } from './liveBtcRobotExchangeTextures';

export interface CryptoTokenVisualSpec {
  symbol: string;
  name: string;
  glyph: string;
  primaryHex: string;
  secondaryHex: string;
  darkHex: string;
  accentNum: number;
}

export const ALL_CRYPTO_TOKEN_SPECS: readonly CryptoTokenVisualSpec[] = [
  { symbol: 'BTC', name: 'BITCOIN', glyph: '₿', primaryHex: '#F7931A', secondaryHex: '#FFE08A', darkHex: '#5C3405', accentNum: 0xf7931a },
  { symbol: 'ETH', name: 'ETHEREUM', glyph: 'Ξ', primaryHex: '#627EEA', secondaryHex: '#C7D2FE', darkHex: '#1E295E', accentNum: 0x818cf8 },
  { symbol: 'SOL', name: 'SOLANA', glyph: '◎', primaryHex: '#14F195', secondaryHex: '#9945FF', darkHex: '#0B3D2E', accentNum: 0x14f195 },
  { symbol: 'BNB', name: 'BNB', glyph: '◆', primaryHex: '#F3BA2F', secondaryHex: '#FFF0A6', darkHex: '#5A4007', accentNum: 0xf3ba2f },
  { symbol: 'XRP', name: 'XRP', glyph: '✕', primaryHex: '#38BDF8', secondaryHex: '#E0F2FE', darkHex: '#0C324B', accentNum: 0x38bdf8 },
  { symbol: 'AVAX', name: 'AVALANCHE', glyph: '▲', primaryHex: '#E84142', secondaryHex: '#FECACA', darkHex: '#541214', accentNum: 0xe84142 },
  { symbol: 'ADA', name: 'CARDANO', glyph: '✦', primaryHex: '#3B82F6', secondaryHex: '#BFDBFE', darkHex: '#132A5C', accentNum: 0x3b82f6 },
  { symbol: 'DOGE', name: 'DOGECOIN', glyph: 'Ð', primaryHex: '#D4B248', secondaryHex: '#FEF08A', darkHex: '#4E3E0F', accentNum: 0xd4b248 },
] as const;

export interface AllCryptoTokensTextureBundle {
  pantheonFloorAlbedo: THREE.CanvasTexture;
  pantheonFloorRoughness: THREE.CanvasTexture;
  tokenCoinTextures: THREE.CanvasTexture[];
  allMarketWallTexture: THREE.CanvasTexture;
  tickerUpperTexture: THREE.CanvasTexture;
  tickerLowerTexture: THREE.CanvasTexture;
  updateLiveScreens: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

function createMintedTokenCoinTexture(
  spec: CryptoTokenVisualSpec,
  aniso: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, spec.secondaryHex);
  g.addColorStop(0.55, spec.primaryHex);
  g.addColorStop(0.88, spec.darkHex);
  g.addColorStop(1, '#090D16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric milled coin security borders
  ctx.strokeStyle = spec.secondaryHex;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = spec.darkHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 202, 0, Math.PI * 2);
  ctx.stroke();

  // Milled radial coinage ticks
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 208, 256 + Math.sin(a) * 208);
    ctx.lineTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
    ctx.stroke();
  }

  // Crisp embossed glyph + token symbol
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = spec.darkHex;
  ctx.font = '900 208px system-ui, -apple-system, sans-serif';
  ctx.fillText(spec.glyph, 261, 224);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(spec.glyph, 256, 218);

  ctx.fillStyle = spec.darkHex;
  ctx.font = '900 44px ui-monospace, monospace';
  ctx.fillText(spec.symbol, 258, 358);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(spec.symbol, 256, 355);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

/**
 * Procedural minted 3D crypto token medallions, emerald-obsidian pantheon floor,
 * and genuine all-crypto live exchange walls for World 09: All Crypto Trading & Token World.
 * Strictly binds prices and candles to useLiveUniverseMarket() — never invents fake quotes.
 */
export function createAllCryptoTokensTextures(
  maxAnisotropy: number,
): AllCryptoTokensTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Emerald-Obsidian Pantheon Floor with Concentric Liquidity Conduits (1024x1024)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 1024;
  flCanvas.height = 1024;
  const fCtx = flCanvas.getContext('2d')!;

  const rBg = fCtx.createRadialGradient(512, 512, 24, 512, 512, 512);
  rBg.addColorStop(0, '#0B1A20');
  rBg.addColorStop(0.5, '#071018');
  rBg.addColorStop(1, '#040810');
  fCtx.fillStyle = rBg;
  fCtx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural tile seams
  fCtx.strokeStyle = 'rgba(52, 211, 153, 0.09)';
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

  // Concentric Emerald & Platinum Rings
  [118, 228, 344, 462].forEach((r, idx) => {
    fCtx.strokeStyle = idx % 2 === 0 ? 'rgba(16, 185, 129, 0.34)' : 'rgba(148, 197, 255, 0.24)';
    fCtx.lineWidth = idx === 1 || idx === 2 ? 4 : 2;
    fCtx.beginPath();
    fCtx.arc(512, 512, r, 0, Math.PI * 2);
    fCtx.stroke();
  });

  // 8 Radial Token Conduit Spokes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    fCtx.strokeStyle = 'rgba(20, 241, 149, 0.24)';
    fCtx.lineWidth = 4;
    fCtx.beginPath();
    fCtx.moveTo(512 + Math.cos(a) * 118, 512 + Math.sin(a) * 118);
    fCtx.lineTo(512 + Math.cos(a) * 462, 512 + Math.sin(a) * 462);
    fCtx.stroke();
  }

  const pantheonFloorAlbedo = new THREE.CanvasTexture(flCanvas);
  pantheonFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  pantheonFloorAlbedo.anisotropy = aniso;

  const frCanvas = document.createElement('canvas');
  frCanvas.width = 256;
  frCanvas.height = 256;
  const frCtx = frCanvas.getContext('2d')!;
  frCtx.fillStyle = '#3A3A3A';
  frCtx.fillRect(0, 0, 256, 256);
  frCtx.strokeStyle = '#181818';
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
  const pantheonFloorRoughness = new THREE.CanvasTexture(frCanvas);
  pantheonFloorRoughness.anisotropy = aniso;

  // 2. 8 Distinct Minted Crypto Token Coin Medallion Textures
  const tokenCoinTextures = ALL_CRYPTO_TOKEN_SPECS.map((spec) =>
    createMintedTokenCoinTexture(spec, aniso),
  );

  // 3. North Monumental All-Crypto Market Matrix Wall (1024x512)
  const mwCanvas = document.createElement('canvas');
  mwCanvas.width = 1024;
  mwCanvas.height = 512;
  const mwCtx = mwCanvas.getContext('2d')!;
  const allMarketWallTexture = new THREE.CanvasTexture(mwCanvas);
  allMarketWallTexture.colorSpace = THREE.SRGBColorSpace;
  allMarketWallTexture.anisotropy = aniso;

  // 4. Dual Counter-Scrolling 360° Multi-Token Ticker Ribbons (1024x128 each)
  const tuCanvas = document.createElement('canvas');
  tuCanvas.width = 1024;
  tuCanvas.height = 128;
  const tuCtx = tuCanvas.getContext('2d')!;
  const tickerUpperTexture = new THREE.CanvasTexture(tuCanvas);
  tickerUpperTexture.colorSpace = THREE.SRGBColorSpace;
  tickerUpperTexture.wrapS = THREE.RepeatWrapping;
  tickerUpperTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerUpperTexture.repeat.set(3, 1);
  tickerUpperTexture.anisotropy = aniso;

  const tlCanvas = document.createElement('canvas');
  tlCanvas.width = 1024;
  tlCanvas.height = 128;
  const tlCtx = tlCanvas.getContext('2d')!;
  const tickerLowerTexture = new THREE.CanvasTexture(tlCanvas);
  tickerLowerTexture.colorSpace = THREE.SRGBColorSpace;
  tickerLowerTexture.wrapS = THREE.RepeatWrapping;
  tickerLowerTexture.wrapT = THREE.ClampToEdgeWrapping;
  tickerLowerTexture.repeat.set(3, 1);
  tickerLowerTexture.anisotropy = aniso;

  let lastDrawMs = -1000;

  const updateLiveScreens = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    tickerUpperTexture.offset.x = (elapsed * 0.042) % 1;
    tickerLowerTexture.offset.x = 1 - ((elapsed * 0.036) % 1);

    const nowMs = elapsed * 1000;
    if (nowMs - lastDrawMs < 320 && lastDrawMs > 0) return;
    lastDrawMs = nowMs;
    const tickBucket = Math.floor(elapsed * 3.0);

    const coins = market.coins;
    const coinMap = new Map(coins.map((c) => [c.symbol.toUpperCase(), c]));
    const btc = coinMap.get('BTC') || coins[0];

    // --- A. North Monumental All-Crypto Market Matrix Wall ---
    mwCtx.fillStyle = '#050A12';
    mwCtx.fillRect(0, 0, 1024, 512);

    const gradBar = mwCtx.createLinearGradient(0, 0, 1024, 0);
    gradBar.addColorStop(0, '#F7931A');
    gradBar.addColorStop(0.35, '#14F195');
    gradBar.addColorStop(0.7, '#38BDF8');
    gradBar.addColorStop(1, '#818CF8');
    mwCtx.fillStyle = gradBar;
    mwCtx.fillRect(0, 0, 1024, 6);
    mwCtx.fillRect(0, 506, 1024, 6);

    mwCtx.fillStyle = '#0A1422';
    mwCtx.fillRect(0, 6, 1024, 56);
    mwCtx.fillStyle = '#F8FAFC';
    mwCtx.font = '900 22px system-ui, -apple-system, sans-serif';
    mwCtx.fillText('TRADE WITH ROSE · ALL CRYPTO TRADING & TOKEN UNIVERSE', 24, 42);

    const advancing = coins.filter((c) => c.change24h >= 0).length;
    mwCtx.fillStyle = market.status === 'live' ? '#14F195' : '#38BDF8';
    mwCtx.font = '800 14px ui-monospace, monospace';
    mwCtx.fillText(
      market.status === 'live'
        ? `LIVE MULTI-TOKEN FEED · ${advancing}/${coins.length} ADVANCING`
        : 'SYNCING LIVE TOKEN FEEDS',
      690,
      41,
    );

    // Top-Left: Live All-Token 8-Card Exchange Grid (4x2)
    ALL_CRYPTO_TOKEN_SPECS.forEach((spec, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const bx = 24 + col * 246;
      const by = 78 + row * 102;
      const live = coinMap.get(spec.symbol);
      const pulse = live ? computeLiveTickPulse(live.price, idx + 2, tickBucket) : null;

      mwCtx.fillStyle = pulse
        ? pulse.dir === 1
          ? 'rgba(16, 185, 129, 0.22)'
          : pulse.dir === -1
            ? 'rgba(244, 63, 94, 0.22)'
            : '#0B1525'
        : '#0B1525';
      mwCtx.fillRect(bx, by, 232, 88);
      mwCtx.fillStyle = pulse
        ? pulse.dir === 1
          ? '#10B981'
          : pulse.dir === -1
            ? '#F43F5E'
            : spec.primaryHex
        : spec.primaryHex;
      mwCtx.fillRect(bx, by, 6, 88);
      mwCtx.strokeStyle = pulse
        ? pulse.dir === 1
          ? '#34D399'
          : pulse.dir === -1
            ? '#FB7185'
            : 'rgba(148, 163, 184, 0.24)'
        : 'rgba(148, 163, 184, 0.2)';
      mwCtx.lineWidth = 1.5;
      mwCtx.strokeRect(bx, by, 232, 88);

      mwCtx.fillStyle = spec.secondaryHex;
      mwCtx.font = '900 18px ui-monospace, monospace';
      mwCtx.fillText(`${spec.glyph} ${spec.symbol}`, bx + 16, by + 30);

      mwCtx.fillStyle = '#94A3B8';
      mwCtx.font = '700 11px ui-monospace, monospace';
      mwCtx.fillText(spec.name, bx + 124, by + 29);

      mwCtx.fillStyle = pulse
        ? pulse.dir === 1
          ? '#4ADE80'
          : pulse.dir === -1
            ? '#FB7185'
            : '#FFDE45'
        : '#FFFFFF';
      mwCtx.font = '800 19px ui-monospace, monospace';
      mwCtx.fillText(live && pulse ? fmtPrice(pulse.displayPrice) : 'LIVE FEED', bx + 16, by + 66);

      if (live) {
        const up = live.change24h >= 0;
        mwCtx.fillStyle = up ? '#34D399' : '#FB7185';
        mwCtx.font = '800 15px ui-monospace, monospace';
        mwCtx.fillText(`${up ? '▲ +' : '▼ '}${live.change24h.toFixed(2)}%`, bx + 142, by + 65);
      }
    });

    // Bottom Strip: Live BTC/USDT Real-Time Candlestick Chart + Market Momentum
    const cx = 24;
    const cy = 290;
    const cw = 976;
    const ch = 198;
    mwCtx.fillStyle = 'rgba(8, 16, 28, 0.96)';
    mwCtx.fillRect(cx, cy, cw, ch);
    mwCtx.strokeStyle = 'rgba(20, 241, 149, 0.36)';
    mwCtx.lineWidth = 2;
    mwCtx.strokeRect(cx, cy, cw, ch);

    const btcPulse = btc ? computeLiveTickPulse(btc.price, 1, tickBucket) : null;
    mwCtx.fillStyle = btcPulse
      ? btcPulse.dir === 1
        ? '#4ADE80'
        : btcPulse.dir === -1
          ? '#FB7185'
          : '#FFDE45'
      : '#E2F1FF';
    mwCtx.font = '800 16px ui-monospace, monospace';
    mwCtx.fillText(
      btc && btcPulse
        ? `MARKET BENCHMARK · ${btc.symbol}/USDT  ${fmtPrice(btcPulse.displayPrice)}  (${btc.change24h >= 0 ? '▲ +' : '▼ '}${btc.change24h.toFixed(2)}%)`
        : 'MARKET BENCHMARK · SYNCING LIVE CANDLESTICKS…',
      cx + 16,
      cy + 28,
    );

    const candles = market.candles.slice(-46);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      const px = cx + 16;
      const py = cy + 44;
      const pw = cw - 32;
      const ph = ch - 58;
      const step = pw / candles.length;

      candles.forEach((c, idx) => {
        const xm = px + idx * step + step * 0.5;
        const bull = c.close >= c.open;
        const col = bull ? '#14F195' : '#F43F5E';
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
          xm - step * 0.32,
          Math.min(yO, yC),
          step * 0.64,
          Math.max(3, Math.abs(yC - yO)),
        );
      });
    }
    allMarketWallTexture.needsUpdate = true;

    // --- B. Upper & Lower 360° Counter-Scrolling Multi-Token Ticker Ribbons ---
    const drawTicker = (
      ctx: CanvasRenderingContext2D,
      tex: THREE.CanvasTexture,
      subset: readonly CryptoTokenVisualSpec[],
      accentHex: string,
    ) => {
      ctx.fillStyle = '#060E18';
      ctx.fillRect(0, 0, 1024, 128);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 1024, 6);
      ctx.fillRect(0, 122, 1024, 6);

      let x = 22;
      subset.forEach((spec, sIdx) => {
        const live = coinMap.get(spec.symbol);
        const pulse = live ? computeLiveTickPulse(live.price, sIdx + 6, tickBucket) : null;
        ctx.fillStyle = spec.secondaryHex;
        ctx.font = '900 28px ui-monospace, monospace';
        ctx.fillText(`${spec.glyph}${spec.symbol}`, x, 75);

        ctx.fillStyle = pulse
          ? pulse.dir === 1
            ? '#4ADE80'
            : pulse.dir === -1
              ? '#FB7185'
              : '#FFDE45'
          : '#FFFFFF';
        ctx.font = '800 22px ui-monospace, monospace';
        ctx.fillText(live && pulse ? fmtPrice(pulse.displayPrice) : 'LIVE', x + 98, 75);

        if (live) {
          const up = live.change24h >= 0;
          ctx.fillStyle = up ? '#14F195' : '#FB7185';
          ctx.font = '700 18px ui-monospace, monospace';
          ctx.fillText(`${up ? '▲ +' : '▼ '}${live.change24h.toFixed(1)}%`, x + 186, 74);
        }
        x += 254;
      });
      tex.needsUpdate = true;
    };

    drawTicker(tuCtx, tickerUpperTexture, ALL_CRYPTO_TOKEN_SPECS.slice(0, 4), '#14F195');
    drawTicker(tlCtx, tickerLowerTexture, ALL_CRYPTO_TOKEN_SPECS.slice(4, 8), '#38BDF8');
  };

  return {
    pantheonFloorAlbedo,
    pantheonFloorRoughness,
    tokenCoinTextures,
    allMarketWallTexture,
    tickerUpperTexture,
    tickerLowerTexture,
    updateLiveScreens,
    dispose: () => {
      pantheonFloorAlbedo.dispose();
      pantheonFloorRoughness.dispose();
      for (const t of tokenCoinTextures) t.dispose();
      allMarketWallTexture.dispose();
      tickerUpperTexture.dispose();
      tickerLowerTexture.dispose();
    },
  };
}
