import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';
import type { LiveBubbleEntry, LiveMarketCandle, LiveMarketCoin } from './liveHoloScreenPainter';

export interface TradingWorld3DRig {
  group: THREE.Group;
  candlesGroup: THREE.Group;
  bubblesGroup: THREE.Group;
  emaFastLine: THREE.Line;
  emaSlowLine: THREE.Line;
  tickerMesh: THREE.Mesh;
  brandCrestGroup: THREE.Group;
  updateMarketData: (candles: LiveMarketCandle[], bubbles: LiveBubbleEntry[], coins: LiveMarketCoin[], appTitle: string) => void;
  disposeDynamic: () => void;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

function calcEma(vals: number[], period: number): number[] {
  if (vals.length === 0) return [];
  const k = 2 / (period + 1);
  const out = [vals[0]];
  for (let i = 1; i < vals.length; i++) out.push(vals[i] * k + out[i - 1] * (1 - k));
  return out;
}

function makeBubbleLabelTexture(symbol: string, change24h: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(symbol.slice(0, 6), 128, 58);
  ctx.fillStyle = change24h >= 0 ? '#a7f3d0' : '#fecdd3';
  ctx.font = '700 28px ui-monospace, monospace';
  const sign = change24h > 0 ? '+' : '';
  ctx.fillText(`${sign}${change24h.toFixed(1)}%`, 128, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTickerRibbonTexture(coins: LiveMarketCoin[], statusText: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(4, 14, 11, 0.88)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(0, 0, c.width, 3);
  ctx.fillRect(0, c.height - 3, c.width, 3);

  ctx.font = '700 32px ui-monospace, monospace';
  let x = 36;
  if (coins.length > 0) {
    coins.slice(0, 7).forEach((coin) => {
      const up = coin.change24h >= 0;
      const priceStr =
        coin.price >= 1000
          ? `$${coin.price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
          : coin.price >= 1
            ? `$${coin.price.toFixed(2)}`
            : `$${coin.price.toFixed(4)}`;
      const pctStr = `${up ? '+' : ''}${coin.change24h.toFixed(2)}%`;

      ctx.fillStyle = '#f5d77f';
      ctx.fillText(coin.symbol, x, 68);
      x += ctx.measureText(coin.symbol).width + 14;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(priceStr, x, 68);
      x += ctx.measureText(priceStr).width + 12;
      ctx.fillStyle = up ? '#34d399' : '#fb7185';
      ctx.fillText(pctStr, x, 68);
      x += ctx.measureText(pctStr).width + 44;
    });
  } else {
    ctx.fillStyle = '#34d399';
    ctx.fillText(statusText, 48, 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBrandCrestTexture(appTitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 220;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Elegant luxury metallic plaque background
  const g = ctx.createLinearGradient(0, 0, 1024, 220);
  g.addColorStop(0, 'rgba(4, 10, 8, 0.0)');
  g.addColorStop(0.18, 'rgba(6, 16, 12, 0.84)');
  g.addColorStop(0.82, 'rgba(6, 16, 12, 0.84)');
  g.addColorStop(1, 'rgba(4, 10, 8, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 14, c.width, 192);

  // Fine gold hairline borders
  const lg = ctx.createLinearGradient(80, 0, 944, 0);
  lg.addColorStop(0, 'rgba(212,175,55,0)');
  lg.addColorStop(0.5, 'rgba(245,215,127,0.92)');
  lg.addColorStop(1, 'rgba(212,175,55,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(80, 26, 864, 2);
  ctx.fillRect(80, 192, 864, 2);

  ctx.textAlign = 'center';
  const titleGrad = ctx.createLinearGradient(220, 48, 804, 132);
  titleGrad.addColorStop(0, '#fff7de');
  titleGrad.addColorStop(0.45, '#f5d77f');
  titleGrad.addColorStop(1, '#34d399');
  ctx.fillStyle = titleGrad;
  ctx.font = '800 66px Georgia, "Times New Roman", serif';
  ctx.fillText(appTitle.toUpperCase().slice(0, 22), 512, 114);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('ROSE AI SIGNALS  ·  LIVE MARKET INTELLIGENCE', 512, 162);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3D Live Financial Trading World & Brand Climax Sculpture:
 * - True 3D extruded candlestick forest generated solely from live `/api/market/klines`
 * - Smooth 3D EMA 9 (emerald) & EMA 21 (gold) trajectory lines weaving through space
 * - Translucent glass Crypto Bubble spheres sized/colored by live `/api/market/futures/bubbles`
 * - Curved real-data Crypto Ticker ribbon & luxury Rose AI architectural climax crest
 */
export function buildTradingWorld3D(mats: LuxuryMaterialPack, initialTitle: string): TradingWorld3DRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const bullMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.72,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const bearMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0x9f1239,
    emissiveIntensity: 0.65,
    metalness: 0.25,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const wickBullMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
  const wickBearMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });
  const bubbleBullMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x064e3b,
    emissiveIntensity: 0.45,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const bubbleBearMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0x4c0519,
    emissiveIntensity: 0.45,
    metalness: 0.15,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  materials.push(bullMat, bearMat, wickBullMat, wickBearMat, bubbleBullMat, bubbleBearMat);

  // 1. 3D Candlestick Chart Sculpture Field (24 live candle pillars + wicks)
  const candlesGroup = new THREE.Group();
  candlesGroup.position.set(0, 1.35, -3.1);
  group.add(candlesGroup);

  const MAX_CANDLES = 24;
  const bodyGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
  const wickGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8);
  geometries.push(bodyGeo, wickGeo);

  const candleBodies: THREE.Mesh[] = [];
  const candleWicks: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_CANDLES; i++) {
    const x = (i - (MAX_CANDLES - 1) * 0.5) * 0.38;
    const z = Math.sin((i / MAX_CANDLES) * Math.PI) * -0.9; // gentle amphitheater curve
    const body = new THREE.Mesh(bodyGeo, bullMat);
    body.position.set(x, 0.8, z);
    body.scale.set(1, 0.25, 1);
    body.castShadow = true;
    const wick = new THREE.Mesh(wickGeo, wickBullMat);
    wick.position.set(x, 0.8, z);
    wick.scale.set(1, 0.5, 1);
    candlesGroup.add(body, wick);
    candleBodies.push(body);
    candleWicks.push(wick);
  }

  // 2. Smooth 3D EMA 9 & EMA 21 ribbons sweeping through candles
  const emaFastGeo = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: MAX_CANDLES }, (_, i) => new THREE.Vector3((i - 11.5) * 0.38, 1.0, -0.5)),
  );
  const emaSlowGeo = emaFastGeo.clone();
  geometries.push(emaFastGeo, emaSlowGeo);
  const emaFastMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
  const emaSlowMat = new THREE.LineBasicMaterial({ color: 0xf5d77f });
  materials.push(emaFastMat, emaSlowMat);
  const emaFastLine = new THREE.Line(emaFastGeo, emaFastMat);
  const emaSlowLine = new THREE.Line(emaSlowGeo, emaSlowMat);
  candlesGroup.add(emaFastLine, emaSlowLine);

  // Elegant brushed-gold architectural floor guide rail beneath candlesticks
  const railGeo = new THREE.BoxGeometry(9.6, 0.04, 0.14);
  geometries.push(railGeo);
  const rail = new THREE.Mesh(railGeo, mats.brushedGold);
  rail.position.set(0, -0.05, -0.4);
  candlesGroup.add(rail);

  // 3. Floating 3D Glass Crypto Bubbles Ring
  const bubblesGroup = new THREE.Group();
  bubblesGroup.position.set(0, 2.75, -0.6);
  group.add(bubblesGroup);

  const BUBBLE_SLOTS: Array<[number, number, number]> = [
    [-4.6, 0.85, -1.6],
    [4.6, 0.95, -1.4],
    [-3.7, 1.65, -2.8],
    [3.8, 1.72, -2.6],
    [-5.1, -0.15, -0.2],
    [5.0, -0.1, 0.1],
    [-2.5, 2.0, -3.5],
    [2.6, 1.95, -3.4],
  ];
  const orbGeo = new THREE.SphereGeometry(0.42, 24, 18);
  const labelGeo = new THREE.PlaneGeometry(0.92, 0.46);
  geometries.push(orbGeo, labelGeo);

  const bubbleOrbs: THREE.Mesh[] = [];
  const bubbleLabels: THREE.Mesh[] = [];
  const bubbleLabelMats: THREE.MeshBasicMaterial[] = [];

  BUBBLE_SLOTS.forEach(([bx, by, bz]) => {
    const holder = new THREE.Group();
    holder.position.set(bx, by, bz);

    const orb = new THREE.Mesh(orbGeo, bubbleBullMat);
    holder.add(orb);

    const lTex = makeBubbleLabelTexture('—', 0);
    textures.push(lTex);
    const lMat = new THREE.MeshBasicMaterial({ map: lTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    materials.push(lMat);
    bubbleLabelMats.push(lMat);

    const lbl = new THREE.Mesh(labelGeo, lMat);
    lbl.position.z = 0.44;
    holder.add(lbl);

    bubblesGroup.add(holder);
    bubbleOrbs.push(orb);
    bubbleLabels.push(lbl);
  });

  // 4. Curved Floating Live Ticker Ribbon Arc high in the arena
  const tickerGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.42, 48, 1, true, Math.PI * 0.65, Math.PI * 0.70);
  const tUv = tickerGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < tUv.count; i++) tUv.setX(i, 1 - tUv.getX(i));
  geometries.push(tickerGeo);

  let tickerTex = makeTickerRibbonTexture([], 'SYNCING LIVE EXCHANGE FEED · TRADE WITH ROSE');
  textures.push(tickerTex);
  const tickerMat = new THREE.MeshBasicMaterial({
    map: tickerTex,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  materials.push(tickerMat);
  const tickerMesh = new THREE.Mesh(tickerGeo, tickerMat);
  tickerMesh.position.set(0, 4.42, -0.4);
  group.add(tickerMesh);

  // 5. Climax Architectural Illuminated Brand Crest Plaque ("TRADE WITH ROSE")
  const brandCrestGroup = new THREE.Group();
  brandCrestGroup.position.set(0, 4.55, -1.6);
  const crestGeo = new THREE.PlaneGeometry(5.6, 1.2);
  geometries.push(crestGeo);
  let crestTex = makeBrandCrestTexture(initialTitle);
  textures.push(crestTex);
  const crestMat = new THREE.MeshBasicMaterial({
    map: crestTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  materials.push(crestMat);
  const crestPlane = new THREE.Mesh(crestGeo, crestMat);
  brandCrestGroup.add(crestPlane);
  group.add(brandCrestGroup);

  let lastDataKey = '';

  const updateMarketData = (
    candles: LiveMarketCandle[],
    bubbles: LiveBubbleEntry[],
    coins: LiveMarketCoin[],
    appTitle: string,
  ) => {
    const key = `${candles.length}:${candles[candles.length - 1]?.close ?? 0}:${bubbles[0]?.lastPrice ?? 0}:${coins[0]?.price ?? 0}:${appTitle}`;
    if (key === lastDataKey) return;
    lastDataKey = key;

    // Update 3D Candlestick pillars & EMA curves strictly from live Binance candles
    const cs = candles.slice(-MAX_CANDLES);
    if (cs.length >= 4) {
      const minL = Math.min(...cs.map((c) => c.low));
      const maxH = Math.max(...cs.map((c) => c.high));
      const span = Math.max(1e-6, maxH - minL);
      const scaleH = 2.6;
      const toY = (p: number) => ((p - minL) / span) * scaleH;

      const closes = cs.map((c) => c.close);
      const ema9 = calcEma(closes, 9);
      const ema21 = calcEma(closes, 21);

      const fastPos = emaFastGeo.attributes.position as THREE.BufferAttribute;
      const slowPos = emaSlowGeo.attributes.position as THREE.BufferAttribute;

      for (let i = 0; i < MAX_CANDLES; i++) {
        const c = cs[Math.min(cs.length - 1, i)];
        const up = c.close >= c.open;
        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yTop = toY(Math.max(c.open, c.close));
        const yBot = toY(Math.min(c.open, c.close));
        const bodyH = Math.max(0.08, yTop - yBot);
        const wickH = Math.max(0.14, yHigh - yLow);

        const body = candleBodies[i];
        const wick = candleWicks[i];
        body.visible = i < cs.length;
        wick.visible = i < cs.length;

        body.material = up ? bullMat : bearMat;
        wick.material = up ? wickBullMat : wickBearMat;
        body.scale.set(1, bodyH, 1);
        body.position.y = yBot + bodyH * 0.5;
        wick.scale.set(1, wickH, 1);
        wick.position.y = yLow + wickH * 0.5;

        const x = body.position.x;
        const z = body.position.z + 0.16;
        const e9 = ema9[Math.min(ema9.length - 1, i)] ?? c.close;
        const e21 = ema21[Math.min(ema21.length - 1, i)] ?? c.close;
        fastPos.setXYZ(i, x, toY(e9), z);
        slowPos.setXYZ(i, x, toY(e21), z);
      }
      fastPos.needsUpdate = true;
      slowPos.needsUpdate = true;
      emaFastLine.visible = true;
      emaSlowLine.visible = true;
    } else {
      candleBodies.forEach((b) => {
        b.visible = false;
      });
      candleWicks.forEach((w) => {
        w.visible = false;
      });
      emaFastLine.visible = false;
      emaSlowLine.visible = false;
    }

    // Update 3D Glass Crypto Bubbles strictly from live futures bubbles endpoint
    BUBBLE_SLOTS.forEach((_, i) => {
      const b = bubbles[i];
      const orb = bubbleOrbs[i];
      const lbl = bubbleLabels[i];
      if (!b) {
        orb.visible = false;
        lbl.visible = false;
        return;
      }
      orb.visible = true;
      lbl.visible = true;
      const pos = b.change24h >= 0;
      orb.material = pos ? bubbleBullMat : bubbleBearMat;
      const mag = Math.min(1.42, 0.78 + Math.abs(b.change24h) / 26);
      orb.parent?.scale.setScalar(mag);

      const oldTex = bubbleLabelMats[i].map;
      const newTex = makeBubbleLabelTexture(b.symbol, b.change24h);
      bubbleLabelMats[i].map = newTex;
      bubbleLabelMats[i].needsUpdate = true;
      if (oldTex) oldTex.dispose();
    });

    // Refresh Ticker Ribbon CanvasTexture
    const newTicker = makeTickerRibbonTexture(coins, 'LIVE EXCHANGE FEED · TRADE WITH ROSE');
    tickerMat.map = newTicker;
    tickerMat.needsUpdate = true;
    tickerTex.dispose();
    tickerTex = newTicker;

    // Refresh Brand Crest Title if changed
    const newCrest = makeBrandCrestTexture(appTitle);
    crestMat.map = newCrest;
    crestMat.needsUpdate = true;
    crestTex.dispose();
    crestTex = newCrest;
  };

  const disposeDynamic = () => {
    bubbleLabelMats.forEach((m) => {
      if (m.map) {
        m.map.dispose();
        m.map = null;
      }
    });
    tickerTex.dispose();
    crestTex.dispose();
  };

  return {
    group,
    candlesGroup,
    bubblesGroup,
    emaFastLine,
    emaSlowLine,
    tickerMesh,
    brandCrestGroup,
    updateMarketData,
    disposeDynamic,
    geometries,
    materials,
    textures,
  };
}
