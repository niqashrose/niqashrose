import * as THREE from 'three';

export interface LiveMarketCoin {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
}

export interface LiveMarketCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LiveBubbleEntry {
  symbol: string;
  lastPrice: number;
  change24h: number;
}

export interface LiveFvgEntry {
  displayPair: string;
  direction: 'bullish' | 'bearish';
  gapBottom: number;
  gapTop: number;
  gapPct: number;
}

export interface RealMarketState {
  status: 'loading' | 'live' | 'unavailable';
  coins: LiveMarketCoin[];
  candles: LiveMarketCandle[];
  bubbles: LiveBubbleEntry[];
  signals: LiveFvgEntry[];
}

function fmtPrice(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '—';
  if (val >= 1000) return `$${val.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 5 })}`;
}

function fmtPct(val: number): string {
  return `${val > 0 ? '+' : ''}${val.toFixed(2)}%`;
}

function calcEma(vals: number[], period: number): number[] {
  if (vals.length === 0) return [];
  const k = 2 / (period + 1);
  const out = [vals[0]];
  for (let i = 1; i < vals.length; i++) out.push(vals[i] * k + out[i - 1] * (1 - k));
  return out;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export interface LiveScreenCanvasSet {
  phoneCanvas: HTMLCanvasElement;
  phoneCtx: CanvasRenderingContext2D;
  phoneTex: THREE.CanvasTexture;
  centerHoloTex: THREE.CanvasTexture;
  centerHoloCtx: CanvasRenderingContext2D;
  leftHoloTex: THREE.CanvasTexture;
  leftHoloCtx: CanvasRenderingContext2D;
  rightHoloTex: THREE.CanvasTexture;
  rightHoloCtx: CanvasRenderingContext2D;
  dispose: () => void;
}

export function createLiveScreenCanvasSet(maxAniso: number): LiveScreenCanvasSet {
  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso);
    tex.needsUpdate = true;
    return { c, ctx, tex };
  };

  const phone = mk(512, 1060);
  const center = mk(768, 420);
  const left = mk(560, 400);
  const right = mk(560, 400);

  return {
    phoneCanvas: phone.c,
    phoneCtx: phone.ctx,
    phoneTex: phone.tex,
    centerHoloTex: center.tex,
    centerHoloCtx: center.ctx,
    leftHoloTex: left.tex,
    leftHoloCtx: left.ctx,
    rightHoloTex: right.tex,
    rightHoloCtx: right.ctx,
    dispose: () => {
      phone.tex.dispose();
      center.tex.dispose();
      left.tex.dispose();
      right.tex.dispose();
    },
  };
}

/** Paints the live HD Trade With Rose app screen onto the physical 3D iPhone display. */
export function paintPhoneScreen(
  set: LiveScreenCanvasSet,
  state: RealMarketState,
  elapsed: number,
  appTitle: string,
) {
  const ctx = set.phoneCtx;
  const W = 512;
  const H = 1060;

  ctx.fillStyle = '#050a08';
  ctx.fillRect(0, 0, W, H);

  // Subtle emerald-top atmosphere inside OLED display
  const topG = ctx.createLinearGradient(0, 0, 0, 320);
  topG.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  topG.addColorStop(1, 'rgba(5, 10, 8, 0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, 320);

  // iOS Status Bar + Dynamic Island
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('9:41', 38, 44);
  roundRectPath(ctx, 188, 18, 136, 36, 18);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Battery icon
  ctx.strokeStyle = '#ffffff';
  roundRectPath(ctx, 434, 27, 36, 18, 4);
  ctx.stroke();
  ctx.fillStyle = '#34d399';
  ctx.fillRect(438, 31, 24, 10);

  // Screen cycling across all 6 authentic Trade With Rose screens:
  // 0=Home/Profile, 1=Markets, 2=Chart+EMA, 3=Bubbles, 4=Signals FVG, 5=Strategies/Academy/Messenger
  const slide = Math.floor(elapsed / 2.2) % 6;

  // Brand header
  ctx.fillStyle = '#0a1410';
  roundRectPath(ctx, 26, 78, W - 52, 84, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f5d77f';
  roundRectPath(ctx, 44, 96, 48, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#050a08';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText('R', 58, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(appTitle.slice(0, 24), 108, 117);
  ctx.fillStyle = '#34d399';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(state.status === 'live' ? 'LIVE EXCHANGE FEED' : 'SYNCING MARKET FEED…', 108, 143);

  // Screen title strip
  const titles = [
    'Home & Profile',
    'Crypto & Forex Markets',
    'BTC/USDT · 15m Chart',
    'Crypto Bubbles · 24H',
    'Rose AI Signals (1H FVG)',
    'Strategies · Academy · Hub',
  ];
  ctx.fillStyle = '#f5d77f';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(titles[slide], 30, 210);

  // Content panel
  if (slide === 0) {
    // Home & Profile overview with real live BTC quote anchor
    ctx.fillStyle = '#07120e';
    roundRectPath(ctx, 26, 232, W - 52, 220, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('ROSE AI SIGNALS COMMAND', 48, 274);
    const btc = state.coins.find((c) => c.symbol === 'BTC') || state.coins[0];
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px ui-monospace, monospace';
    ctx.fillText(btc ? fmtPrice(btc.price) : 'Syncing…', 48, 336);
    if (btc) {
      ctx.fillStyle = btc.change24h >= 0 ? '#34d399' : '#fda4af';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText(`BTC/USDT  ${fmtPct(btc.change24h)}`, 48, 382);
    }
    ctx.fillStyle = '#f5d77f';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('Verified Binance Live Market Data', 48, 424);

    // Quick module tiles matching real app architecture
    const tiles = [
      ['Live Markets', 'Crypto & Forex'],
      ['Charts + EMA', '15m Candlesticks'],
      ['Crypto Bubbles', '24H Futures Movers'],
      ['AI Signals', 'Confirmed 1H FVG'],
    ];
    tiles.forEach(([t, sub], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 26 + col * 238;
      const ty = 480 + row * 165;
      ctx.fillStyle = '#09130f';
      roundRectPath(ctx, tx, ty, 222, 144, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f5d77f';
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText(t, tx + 22, ty + 62);
      ctx.fillStyle = '#9bb8aa';
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(sub, tx + 22, ty + 96);
    });
  } else if (slide === 1) {
    state.coins.slice(0, 5).forEach((c, i) => {
      const y = 236 + i * 98;
      const pos = c.change24h >= 0;
      ctx.fillStyle = '#09130f';
      roundRectPath(ctx, 26, y, W - 52, 84, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(`${c.symbol}/USDT`, 48, y + 36);
      ctx.fillStyle = '#8aa297';
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(c.name, 48, y + 62);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText(fmtPrice(c.price), W - 46, y + 36);
      ctx.fillStyle = pos ? '#34d399' : '#fb7185';
      ctx.font = '600 17px ui-monospace, monospace';
      ctx.fillText(fmtPct(c.change24h), W - 46, y + 62);
      ctx.textAlign = 'left';
    });

    // Honest Forex Watch row (never fabricates FX rates)
    ctx.fillStyle = '#120e07';
    roundRectPath(ctx, 26, 736, W - 52, 92, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.38)';
    ctx.stroke();
    ctx.fillStyle = '#f5d77f';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('FOREX & GOLD WATCH', 48, 774);
    ctx.fillStyle = '#bfb59d';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText('EUR/USD · GBP/USD · XAU/USD — live app feed', 48, 804);
  } else if (slide === 2) {
    ctx.fillStyle = '#07110e';
    roundRectPath(ctx, 26, 232, W - 52, 430, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cs = state.candles.slice(-22);
    if (cs.length >= 4) {
      const minL = Math.min(...cs.map((c) => c.low));
      const maxH = Math.max(...cs.map((c) => c.high));
      const span = Math.max(1e-6, maxH - minL);
      const maxVol = Math.max(1e-6, ...cs.map((c) => c.volume));
      const closes = cs.map((c) => c.close);
      const ema9 = calcEma(closes, 9);
      const ema21 = calcEma(closes, 21);

      const gx = 48;
      const gy = 278;
      const gw = W - 96;
      const gh = 260;
      const step = gw / cs.length;
      const toY = (p: number) => gy + ((maxH - p) / span) * gh;

      // Grid lines
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 3; i++) {
        const y = gy + (gh / 3) * i;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + gw, y);
        ctx.stroke();
      }

      // Candlesticks + volume bars
      cs.forEach((c, i) => {
        const cx = gx + i * step + step * 0.5;
        const up = c.close >= c.open;
        const col = up ? '#10b981' : '#f43f5e';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, toY(c.high));
        ctx.lineTo(cx, toY(c.low));
        ctx.stroke();

        const yt = toY(Math.max(c.open, c.close));
        const yb = toY(Math.min(c.open, c.close));
        ctx.fillStyle = col;
        ctx.fillRect(cx - step * 0.28, yt, step * 0.56, Math.max(4, yb - yt));

        const vh = Math.max(4, (c.volume / maxVol) * 62);
        ctx.fillStyle = up ? 'rgba(16,185,129,0.42)' : 'rgba(244,63,94,0.42)';
        ctx.fillRect(cx - step * 0.28, 636 - vh, step * 0.56, vh);
      });

      // EMA lines
      const drawLine = (arr: number[], color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        arr.forEach((v, i) => {
          const cx = gx + i * step + step * 0.5;
          if (i === 0) ctx.moveTo(cx, toY(v));
          else ctx.lineTo(cx, toY(v));
        });
        ctx.stroke();
      };
      drawLine(ema21, '#f5d77f');
      drawLine(ema9, '#34d399');

      const last = cs[cs.length - 1];
      ctx.fillStyle = '#34d399';
      ctx.font = '800 32px ui-monospace, monospace';
      ctx.fillText(fmtPrice(last.close), 48, 266);

      ctx.fillStyle = '#f5d77f';
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText('— EMA 9    — EMA 21    ·    Volume', 48, 712);
    } else {
      ctx.fillStyle = '#8aa89a';
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText(
        state.status === 'loading' ? 'Loading live Binance candles…' : 'Live chart feed unavailable',
        76,
        445,
      );
    }
  } else if (slide === 3) {
    ctx.fillStyle = '#060d0b';
    roundRectPath(ctx, 26, 236, W - 52, 590, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52,211,153,0.22)';
    ctx.stroke();

    const coords = [
      [256, 460, 74],
      [142, 345, 56],
      [374, 340, 54],
      [135, 595, 54],
      [375, 590, 56],
      [256, 680, 46],
      [256, 305, 44],
      [100, 470, 40],
      [414, 465, 40],
    ];
    state.bubbles.slice(0, coords.length).forEach((b, i) => {
      const [bx, by, r] = coords[i];
      const ox = bx + Math.sin(elapsed * 1.4 + i) * 7;
      const oy = by + Math.cos(elapsed * 1.2 + i * 1.3) * 8;
      const pos = b.change24h >= 0;
      const bg = ctx.createRadialGradient(ox - r * 0.3, oy - r * 0.3, 4, ox, oy, r);
      if (pos) {
        bg.addColorStop(0, 'rgba(52,211,153,0.7)');
        bg.addColorStop(1, 'rgba(6,78,59,0.92)');
      } else {
        bg.addColorStop(0, 'rgba(251,113,133,0.68)');
        bg.addColorStop(1, 'rgba(136,19,55,0.92)');
      }
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pos ? '#34d399' : '#fb7185';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(14, Math.round(r * 0.28))}px system-ui, sans-serif`;
      ctx.fillText(b.symbol.slice(0, 5), ox, oy - 2);
      ctx.font = `600 ${Math.max(12, Math.round(r * 0.22))}px ui-monospace, monospace`;
      ctx.fillText(fmtPct(b.change24h), ox, oy + r * 0.28);
      ctx.textAlign = 'left';
    });
  } else if (slide === 4) {
    const sigs = state.signals.slice(0, 5);
    if (sigs.length > 0) {
      sigs.forEach((sig, i) => {
        const y = 236 + i * 116;
        const buy = sig.direction === 'bullish';
        ctx.fillStyle = '#09130f';
        roundRectPath(ctx, 26, y, W - 52, 98, 20);
        ctx.fill();
        ctx.strokeStyle = buy ? 'rgba(52,211,153,0.45)' : 'rgba(251,113,133,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 23px system-ui, sans-serif';
        ctx.fillText(sig.displayPair, 46, y + 38);

        ctx.fillStyle = buy ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.22)';
        roundRectPath(ctx, W - 186, y + 16, 138, 36, 10);
        ctx.fill();
        ctx.fillStyle = buy ? '#34d399' : '#fda4af';
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.fillText(buy ? 'BUY FVG' : 'SELL FVG', W - 158, y + 40);

        ctx.fillStyle = '#9bb5a9';
        ctx.font = '500 17px ui-monospace, monospace';
        ctx.fillText(`Zone ${fmtPrice(sig.gapBottom)} - ${fmtPrice(sig.gapTop)}`, 46, y + 74);
        ctx.fillStyle = '#f5d77f';
        ctx.fillText(`${sig.gapPct.toFixed(2)}%`, W - 110, y + 74);
      });
    } else {
      ctx.fillStyle = '#09130f';
      roundRectPath(ctx, 26, 236, W - 52, 260, 22);
      ctx.fill();
      ctx.fillStyle = '#9bb5a9';
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText('Scanning confirmed 1H FVG setups…', 66, 370);
    }
  } else {
    // Strategies, Academy & Messenger Hub
    const cards = [
      ['Confirmed FVG Scanner', 'Closed-candle institutional imbalances'],
      ['Market Structure Rules', 'Multi-timeframe liquidity discipline'],
      ['Trading Academy', 'Structured learning modules & risk guides'],
      ['Trade With Rose Messenger', 'Private community updates & discussions'],
    ];
    cards.forEach(([title, desc], i) => {
      const y = 240 + i * 136;
      ctx.fillStyle = i >= 2 ? '#0e130c' : '#09130f';
      roundRectPath(ctx, 26, y, W - 52, 114, 20);
      ctx.fill();
      ctx.strokeStyle = i >= 2 ? 'rgba(212,175,55,0.4)' : 'rgba(52,211,153,0.32)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = i >= 2 ? '#f5d77f' : '#34d399';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(title, 48, y + 46);
      ctx.fillStyle = '#b1c7bc';
      ctx.font = '500 17px system-ui, sans-serif';
      ctx.fillText(desc, 48, y + 82);
    });
  }

  // Strategies / Academy / Messenger strip near bottom
  ctx.fillStyle = '#0c120e';
  roundRectPath(ctx, 26, 858, W - 52, 86, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,0.3)';
  ctx.stroke();
  ctx.fillStyle = '#f5d77f';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('STRATEGIES · ACADEMY · MESSENGER', 48, 894);
  ctx.fillStyle = '#a4bdb1';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Forex Watch · Confirmed FVG · Risk Discipline', 48, 924);

  // Bottom app nav bar (6 real modules)
  const nav = ['Home', 'Mkt', 'Chart', 'Bubbl', 'Sig', 'Hub'];
  ctx.fillStyle = '#07100c';
  roundRectPath(ctx, 26, 964, W - 52, 64, 24);
  ctx.fill();
  nav.forEach((lbl, i) => {
    const active = slide === i;
    const nx = 42 + i * 74;
    ctx.fillStyle = active ? '#34d399' : '#768f84';
    ctx.font = active ? '700 16px system-ui, sans-serif' : '600 15px system-ui, sans-serif';
    ctx.fillText(lbl, nx, 1002);
  });

  // Home indicator bar
  roundRectPath(ctx, 178, 1042, 156, 7, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();

  set.phoneTex.needsUpdate = true;
}

/** Paints the 3 curved optical-glass holographic monitors inside the Command Rotunda. */
export function paintHoloPanels(set: LiveScreenCanvasSet, state: RealMarketState, elapsed: number) {
  // CENTER MONITOR: Live BTC/USDT Candlesticks + EMA + Order Flow framing
  {
    const ctx = set.centerHoloCtx;
    const W = 768;
    const H = 420;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(5, 18, 14, 0.72)';
    roundRectPath(ctx, 8, 8, W - 16, H - 16, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText('ROSE AI COMMAND · BTC/USDT 15M', 32, 52);

    const cs = state.candles.slice(-26);
    if (cs.length >= 4) {
      const minL = Math.min(...cs.map((c) => c.low));
      const maxH = Math.max(...cs.map((c) => c.high));
      const span = Math.max(1e-6, maxH - minL);
      const closes = cs.map((c) => c.close);
      const ema9 = calcEma(closes, 9);
      const ema21 = calcEma(closes, 21);

      const gx = 36;
      const gy = 86;
      const gw = W - 72;
      const gh = 264;
      const step = gw / cs.length;
      const toY = (p: number) => gy + ((maxH - p) / span) * gh;

      // Grid
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = gy + (gh / 4) * i;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + gw, y);
        ctx.stroke();
      }

      cs.forEach((c, i) => {
        const cx = gx + i * step + step * 0.5;
        const up = c.close >= c.open;
        const col = up ? '#34d399' : '#fb7185';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, toY(c.high));
        ctx.lineTo(cx, toY(c.low));
        ctx.stroke();
        const yt = toY(Math.max(c.open, c.close));
        const yb = toY(Math.min(c.open, c.close));
        ctx.fillStyle = col;
        ctx.fillRect(cx - step * 0.3, yt, step * 0.6, Math.max(3, yb - yt));
      });

      const strokeEma = (arr: number[], color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        arr.forEach((v, i) => {
          const cx = gx + i * step + step * 0.5;
          if (i === 0) ctx.moveTo(cx, toY(v));
          else ctx.lineTo(cx, toY(v));
        });
        ctx.stroke();
      };
      strokeEma(ema21, '#f5d77f');
      strokeEma(ema9, '#34d399');

      ctx.fillStyle = '#f5d77f';
      ctx.font = '800 32px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(fmtPrice(cs[cs.length - 1].close), W - 36, 54);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(200, 235, 220, 0.7)';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText('Connecting live exchange feed…', 36, 220);
    }

    // Subtle holographic scanline sweep
    const sy = 16 + ((elapsed * 68) % (H - 40));
    const sg = ctx.createLinearGradient(0, sy - 16, 0, sy + 16);
    sg.addColorStop(0, 'rgba(52,211,153,0)');
    sg.addColorStop(0.5, 'rgba(52,211,153,0.16)');
    sg.addColorStop(1, 'rgba(52,211,153,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(10, sy - 16, W - 20, 32);

    set.centerHoloTex.needsUpdate = true;
  }

  // LEFT MONITOR: Confirmed FVG Buy/Sell Signals
  {
    const ctx = set.leftHoloCtx;
    const W = 560;
    const H = 400;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(5, 18, 14, 0.70)';
    roundRectPath(ctx, 8, 8, W - 16, H - 16, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 215, 127, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f5d77f';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText('CONFIRMED 1H FVG SETUPS', 30, 50);

    const rows = state.signals.slice(0, 4);
    if (rows.length > 0) {
      rows.forEach((sig, i) => {
        const y = 78 + i * 74;
        const buy = sig.direction === 'bullish';
        ctx.fillStyle = 'rgba(8, 28, 22, 0.85)';
        roundRectPath(ctx, 26, y, W - 52, 62, 14);
        ctx.fill();
        ctx.fillStyle = buy ? '#34d399' : '#fb7185';
        ctx.fillRect(26, y + 10, 5, 42);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 21px system-ui, sans-serif';
        ctx.fillText(sig.displayPair, 46, y + 32);
        ctx.fillStyle = '#9ec0b2';
        ctx.font = '500 16px ui-monospace, monospace';
        ctx.fillText(`${fmtPrice(sig.gapBottom)}–${fmtPrice(sig.gapTop)}`, 46, y + 53);

        ctx.textAlign = 'right';
        ctx.fillStyle = buy ? '#34d399' : '#fda4af';
        ctx.font = '700 19px ui-monospace, monospace';
        ctx.fillText(`${buy ? 'BUY' : 'SELL'} · ${sig.gapPct.toFixed(2)}%`, W - 40, y + 38);
        ctx.textAlign = 'left';
      });
    } else {
      ctx.fillStyle = '#a0c0b2';
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText('Scanning Binance Futures…', 30, 200);
    }

    set.leftHoloTex.needsUpdate = true;
  }

  // RIGHT MONITOR: Live Crypto Bubbles & Market Movers
  {
    const ctx = set.rightHoloCtx;
    const W = 560;
    const H = 400;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(5, 18, 14, 0.70)';
    roundRectPath(ctx, 8, 8, W - 16, H - 16, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText('LIVE FUTURES BUBBLES · 24H', 30, 50);

    const spots = [
      [270, 215, 62],
      [135, 155, 46],
      [425, 160, 48],
      [135, 295, 44],
      [420, 295, 44],
      [270, 326, 36],
    ];
    state.bubbles.slice(0, spots.length).forEach((b, i) => {
      const [bx, by, r] = spots[i];
      const ox = bx + Math.sin(elapsed * 1.3 + i) * 6;
      const oy = by + Math.cos(elapsed * 1.1 + i) * 5;
      const pos = b.change24h >= 0;
      const g = ctx.createRadialGradient(ox - r * 0.25, oy - r * 0.25, 3, ox, oy, r);
      g.addColorStop(0, pos ? 'rgba(52,211,153,0.72)' : 'rgba(251,113,133,0.7)');
      g.addColorStop(1, pos ? 'rgba(6,78,59,0.88)' : 'rgba(136,19,55,0.88)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pos ? '#34d399' : '#fb7185';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(13, Math.round(r * 0.3))}px system-ui, sans-serif`;
      ctx.fillText(b.symbol.slice(0, 5), ox, oy - 2);
      ctx.font = `600 ${Math.max(11, Math.round(r * 0.23))}px ui-monospace, monospace`;
      ctx.fillText(fmtPct(b.change24h), ox, oy + r * 0.28);
      ctx.textAlign = 'left';
    });

    set.rightHoloTex.needsUpdate = true;
  }
}
