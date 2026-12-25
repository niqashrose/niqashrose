export type WebsiteThemeId =
  | 'original-view'
  | 'animated-pro-view'
  | 'intelligence-universe'
  | 'robotics-empire'
  | 'autonomous-trading-universe'
  | 'future-tech-metropolis'
  | 'services-universe'
  | 'web3-dimension'
  | 'ai-intelligence-lab'
  | 'world-03-robotic-trading-floor'
  | 'world-04-future-trading-city'
  | 'world-05-crypto-trading-mining'
  | 'world-06-crypto-data-trading'
  | 'world-07-crypto-ai-robot-nexus'
  | 'world-08-btc-eth-forex-trading'
  | 'world-09-all-crypto-tokens-trading'
  | 'world-10-btc-crypto-ai-robot-trading'
  | 'world-11-live-btc-robot-exchange';

export type WebsiteThemeTargetPage = 'site' | 'services' | 'web3' | 'intelligence';

export type WebsiteThemeApprovalStatus = 'approved' | 'pending_approval';

export type WebsiteThemeAdminAction =
  | 'approve'
  | 'activate'
  | 'approve_and_activate'
  | 'rollback'
  | 'revoke_approval';

export interface WebsiteThemeRecord {
  id: WebsiteThemeId;
  name: string;
  tagline: string;
  description: string;
  targetPage: WebsiteThemeTargetPage;
  previewRoute: '/' | '/services' | '/web3' | '/intelligence';
  approvalStatus: WebsiteThemeApprovalStatus;
  approvedAt: string | null;
  approvedBy: string | null;
  isBaseline: boolean;
}

export interface ActivePageThemesState {
  services: WebsiteThemeId | null;
  web3: WebsiteThemeId | null;
  intelligence: WebsiteThemeId | null;
}

export interface WebsiteThemeRegistryState {
  activeThemeId: WebsiteThemeId;
  activePageThemes: ActivePageThemesState;
  themes: Record<WebsiteThemeId, WebsiteThemeRecord>;
  updatedAt: string;
  updatedBy: string;
}

export const SITE_WEBSITE_THEME_IDS: readonly WebsiteThemeId[] = [
  'original-view',
  'animated-pro-view',
  'world-11-live-btc-robot-exchange',
  'intelligence-universe',
  'robotics-empire',
  'autonomous-trading-universe',
  'future-tech-metropolis',
  'world-03-robotic-trading-floor',
  'world-04-future-trading-city',
  'world-05-crypto-trading-mining',
  'world-06-crypto-data-trading',
  'world-07-crypto-ai-robot-nexus',
  'world-08-btc-eth-forex-trading',
  'world-09-all-crypto-tokens-trading',
  'world-10-btc-crypto-ai-robot-trading',
] as const;

export const PAGE_WEBSITE_THEME_IDS: readonly WebsiteThemeId[] = [
  'services-universe',
  'web3-dimension',
  'ai-intelligence-lab',
] as const;

export const WEBSITE_THEME_IDS: readonly WebsiteThemeId[] = [
  ...SITE_WEBSITE_THEME_IDS,
  ...PAGE_WEBSITE_THEME_IDS,
] as const;

export function isValidWebsiteThemeId(value: unknown): value is WebsiteThemeId {
  return typeof value === 'string' && (WEBSITE_THEME_IDS as readonly string[]).includes(value);
}

export function isPageScopedThemeId(value: WebsiteThemeId): boolean {
  return (PAGE_WEBSITE_THEME_IDS as readonly string[]).includes(value);
}

export function getThemeTargetPage(themeId: WebsiteThemeId): WebsiteThemeTargetPage {
  switch (themeId) {
    case 'services-universe':
      return 'services';
    case 'web3-dimension':
      return 'web3';
    case 'ai-intelligence-lab':
      return 'intelligence';
    default:
      return 'site';
  }
}

export function getThemePreviewRoute(
  themeId: WebsiteThemeId,
): '/' | '/services' | '/web3' | '/intelligence' {
  switch (themeId) {
    case 'services-universe':
      return '/services';
    case 'web3-dimension':
      return '/web3';
    case 'ai-intelligence-lab':
      return '/intelligence';
    default:
      return '/';
  }
}

export function isValidWebsiteThemeAction(value: unknown): value is WebsiteThemeAdminAction {
  return (
    value === 'approve' ||
    value === 'activate' ||
    value === 'approve_and_activate' ||
    value === 'rollback' ||
    value === 'revoke_approval'
  );
}

export function createDefaultWebsiteThemeState(): WebsiteThemeRegistryState {
  return {
    activeThemeId: 'animated-pro-view',
    activePageThemes: {
      services: null,
      web3: null,
      intelligence: null,
    },
    themes: {
      'original-view': {
        id: 'original-view',
        name: 'Original View',
        tagline: 'Preserved Trade With Rose Production Design',
        description:
          'Your original Trade With Rose public layout, navigation, sections, and theme engine controls — always protected for instant rollback.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'approved',
        approvedAt: null,
        approvedBy: 'system',
        isBaseline: true,
      },
      'animated-pro-view': {
        id: 'animated-pro-view',
        name: 'Animated Pro View',
        tagline: 'Interactive Dark Rainbow Smoke · Gold & Obsidian Full-Site Architecture',
        description:
          'Unified full-site theme featuring pure-black background with hover/touch-triggered dark multi-color rainbow smoke fluid glow, obsidian glassmorphism, animated counters, expandable service showcases, FAQ accordion, and live enquiry drawer.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'approved',
        approvedAt: '2026-12-23T14:56:14.000Z',
        approvedBy: 'niqashrose12@gmail.com',
        isBaseline: false,
      },
      'intelligence-universe': {
        id: 'intelligence-universe',
        name: 'Rose Intelligence Universe',
        tagline: 'Scroll-Driven 3D Ecosystem · AI, Live Trading, Robotics & Autonomous Agents',
        description:
          'Completely independent 3D homepage journey through five interconnected chambers — AI Neural Core, Live Trading Telemetry bound to authorized feeds, Robotics Engineering Bay, Autonomous Agent Matrix, and Unified Universe Panorama — preserving every existing section, video, link, and form.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'robotics-empire': {
        id: 'robotics-empire',
        name: 'Rose Robotics Empire',
        tagline: 'Heavy Engineering Foundry · Humanoid Lab · Autonomous Production',
        description:
          'A monumental aerospace robotics empire with an animated overhead traveling gantry crane, synchronized 5-DOF welding robotic arms on a moving assembly line, a glass humanoid calibration lab, and interlocking gear & hydraulic piston forge.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'autonomous-trading-universe': {
        id: 'autonomous-trading-universe',
        name: 'Rose Autonomous Trading Universe',
        tagline: 'Multi-Agent Operations Deck · Robot Stations · Strategy Consensus',
        description:
          'A sleek mission-control trading amphitheater where six articulated humanoid robot operators work at curved triple-screen pods, exchange glowing inter-agent signal arcs, and monitor an 18m panoramic live market wall.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'future-tech-metropolis': {
        id: 'future-tech-metropolis',
        name: 'Rose Future Technology Metropolis',
        tagline: 'Connected 4-District Metropolis · Orbital Ring · Unified Ecosystem',
        description:
          'A vast interconnected futuristic city uniting a central golden orbital Nexus Spire with East Financial Exchange Quarter, West Mega-Robotics Foundry Quarter, North AI Supercomputer Citadel, and aerial autonomous shuttles.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'services-universe': {
        id: 'services-universe',
        name: 'Rose Services Universe',
        tagline: 'Dedicated Services Page 3D Hub · 5 Animated Service Stations',
        description:
          'Completely separate 3D world for the Services page featuring five dedicated architectural stations — Blockchain Consensus Helix, Mobile Testing Gimbal, Web Viewport Vault, Kinetic Design Atelier, and Global Marketing Broadcast Spire — preserving every service detail and enquiry flow.',
        targetPage: 'services',
        previewRoute: '/services',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'web3-dimension': {
        id: 'web3-dimension',
        name: 'Rose Web3 Dimension',
        tagline: 'Dedicated Web3 Page 3D World · Validator Globe & Smart-Contract Vault',
        description:
          'Immersive 3D Web3 architecture journey spanning a Decentralized Genesis Validator Globe, Immutable Cryptographic Blockchain Spine, Smart Contract Execution Chamber, and Digital Asset Citadel — preserving all existing Web3 content, FAQs, and project brief form.',
        targetPage: 'web3',
        previewRoute: '/web3',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'ai-intelligence-lab': {
        id: 'ai-intelligence-lab',
        name: 'Rose AI Intelligence Lab',
        tagline: 'Dedicated AI Intelligence Page · Agent Bays, Neural Spire & Supercomputer',
        description:
          'Dedicated 3D AI Research & Command Facility uniting five animated humanoid AI agent bays, a multi-layer 3D deep neural network spire, liquid-cooled supercomputer racks, and robotics testing around the real Market Mechanics & Deep-Reasoning AI Studios.',
        targetPage: 'intelligence',
        previewRoute: '/intelligence',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-03-robotic-trading-floor': {
        id: 'world-03-robotic-trading-floor',
        name: 'World 03: Robotic Trading Floor',
        tagline: 'Rose 10 Living 3D Worlds · Institutional Exchange Pit & Humanoid Robot Traders',
        description:
          'World 03 of the Rose 10 Living 3D Worlds homepage concept: monumental circular institutional exchange amphitheater with six articulated humanoid robot traders operating curved triple-screen consoles, two patrolling floor-supervisor robots, a central real-time 3D candlestick & orderbook dais, and a towering curved panoramic live-market Jumbotron streaming genuine exchange feeds — preserving every existing homepage button, section, card, and link.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-04-future-trading-city': {
        id: 'world-04-future-trading-city',
        name: 'World 04: Future Trading City',
        tagline: 'Rose 10 Living 3D Worlds · Rain-Slick Financial Exchange Canyon & Giant Live Billboards',
        description:
          'World 04 of the Rose 10 Living 3D Worlds homepage concept: rain-slick nocturnal financial megacity centered on the Grand Exchange Flagship Tower with three towering real-time live-market billboards, a 360-degree Ticker Rotunda & kinetic momentum spire, double-deck ticker skybridges, intersecting boulevard traffic, and executive aerial sky-shuttles — preserving every existing homepage button, section, card, and link.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-05-crypto-trading-mining': {
        id: 'world-05-crypto-trading-mining',
        name: 'World 05: Crypto Trading & Mining World',
        tagline: 'Rose 10 Living 3D Worlds · Liquid-Immersion ASIC Mining Citadel & Live Crypto Command Bridge',
        description:
          'World 05 of the Rose 10 Living 3D Worlds homepage concept: industrial hydro-cooled ASIC mining citadel with 16 liquid-immersion miner super-racks, spinning cryo-exhaust turbines, a rotating Gold Cryptographic Block Forge, copper power conduits, and a cantilevered Glass Crypto Trading Command Bridge displaying genuine live exchange feeds — keeping every existing homepage button, section, card, and link untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-06-crypto-data-trading': {
        id: 'world-06-crypto-data-trading',
        name: 'World 06: Crypto Data & Trading World',
        tagline: 'Rose 10 Living 3D Worlds · Institutional Crypto Data Observatory & 360° Exchange Nexus',
        description:
          'World 06 of the Rose 10 Living 3D Worlds homepage concept: cathedral-scale Swiss-inspired Crypto Data Observatory featuring a 22m Hexagonal Brushed-Titanium Data Monolith with 6 live-exchange candlestick screens, counter-rotating platinum telemetry rings, a 360-degree glass mezzanine with scrolling real-time exchange ticker ribbon, 12 radial Enterprise Data Vault Bays, 8 Quantitative Trading Consoles, and overhead gliding data-inspection shuttles — keeping every existing homepage button, section, card, and link completely untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-07-crypto-ai-robot-nexus': {
        id: 'world-07-crypto-ai-robot-nexus',
        name: 'World 07: Crypto, Mining, Data & AI Robot World',
        tagline: 'Rose 10 Living 3D Worlds · Unified 4-Domain Crypto Trading, ASIC Mining, Data Vaults & AI Robot Citadel',
        description:
          'World 07 of the Rose 10 Living 3D Worlds homepage concept: sovereign unified citadel combining a North 3-wing live crypto exchange amphitheater operated by 4 articulated humanoid AI robot traders, a West liquid-immersion ASIC mining foundry with spinning cryo turbines, an East optical crypto data vault gallery, a Central AI-Crypto Core with real-time 3D live candlesticks, and cross-domain gold/cyan/violet optical packet highways — keeping every existing homepage button, section, card, and link completely untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-08-btc-eth-forex-trading': {
        id: 'world-08-btc-eth-forex-trading',
        name: 'World 08: Bitcoin, ETH & Forex Trading World',
        tagline: 'Rose 10 Living 3D Worlds · 24K Bitcoin Monolith, Ethereum Crystal Spire & Global Forex Exchange',
        description:
          'World 08 of the Rose 10 Living 3D Worlds homepage concept: sovereign bullion, crypto & multi-session Forex exchange pavilion featuring a rotating 24K brushed-gold Bitcoin Vault Medallion, a sculpted split-octahedron Ethereum Sapphire-Diamond Crystal Spire, a Central Global Forex Meridian Globe with live UTC London/New York/Tokyo session rings, a 3-panel panoramic BTC/Forex/ETH live exchange wall, 6 executive trading desks, and a 360-degree overhead ticker halo — keeping every existing homepage button, section, card, and link untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-09-all-crypto-tokens-trading': {
        id: 'world-09-all-crypto-tokens-trading',
        name: 'World 09: All Crypto Trading & Token World',
        tagline: 'Rose 10 Living 3D Worlds · 8 Sculpted Crypto Token Vaults, 3D Order-Book Spire & All-Market Wall',
        description:
          'World 09 of the Rose 10 Living 3D Worlds homepage concept: monumental multi-token crypto pantheon featuring 8 sculpted minted coin monuments (BTC, ETH, SOL, BNB, XRP, AVAX, ADA, DOGE) rotating inside machined platinum gimbals around a central 3D Bid/Ask Order-Book Liquidity Spire, a 3-wing panoramic All-Crypto Exchange Wall streaming genuine live market feeds, and dual counter-scrolling 360-degree ticker ribbons — keeping every existing homepage button, section, card, and link completely untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-10-btc-crypto-ai-robot-trading': {
        id: 'world-10-btc-crypto-ai-robot-trading',
        name: 'World 10: Bitcoin & Crypto AI Robot World',
        tagline: 'Rose 10 Living 3D Worlds · 24K Bitcoin Reactor, 6 Humanoid AI Robot Traders & Live Exchange Wall',
        description:
          'World 10 of the Rose 10 Living 3D Worlds homepage concept: sovereign obsidian-and-gold Bitcoin & Crypto AI Robot Trading Sanctum centered on a sculpted 24K gold Bitcoin Bullion Reactor surrounded by 28 real-time 3D live candlesticks, 4 articulated humanoid AI specialist robots operating curved dual-screen crypto consoles, 2 tall gold-armored Commander AI orchestrator robots, a monumental 3-wing panoramic live BTC chart, multi-crypto matrix & order-book wall, a 360-degree overhead live ticker halo, and streaming optical data arches — keeping every existing homepage button, section, card, and link completely untouched.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
      'world-11-live-btc-robot-exchange': {
        id: 'world-11-live-btc-robot-exchange',
        name: 'World 01: RoseAI Live Bitcoin & Robot Exchange',
        tagline: 'Enlarged 24K BTC Water Fountain Monument · Rotating ROSEAI TRADING WORLD Ring, Black & White Robots & Live Color-Changing Prices',
        description:
          'Flagship #1 institutional Bitcoin & Crypto Robot Trading Exchange hall featuring an enlarged sculpted 24K Bitcoin monument hovering above a multi-tiered illuminated water fountain, a revolving 3D ROSEAI TRADING WORLD marquee ring, wall-to-wall live TradingView BTC/USDT charts and spot/orderbook displays with dynamic real-time color-changing prices, 28 physical 3D candlesticks, 6 multi-monitor trading desks, and 18 obsidian-black & white articulated bipedal robots walking, running, and trading across the floor.',
        targetPage: 'site',
        previewRoute: '/',
        approvalStatus: 'pending_approval',
        approvedAt: null,
        approvedBy: null,
        isBaseline: false,
      },
    },
    updatedAt: '2026-12-23T14:56:14.000Z',
    updatedBy: 'niqashrose12@gmail.com',
  };
}

function sanitizeOptionalTheme(
  rawThemes: Record<string, unknown>,
  themeId: Exclude<WebsiteThemeId, 'original-view'>,
  fallback: WebsiteThemeRecord,
): WebsiteThemeRecord {
  const rawRec =
    rawThemes[themeId] && typeof rawThemes[themeId] === 'object'
      ? (rawThemes[themeId] as Record<string, unknown>)
      : null;

  if (!rawRec) {
    return { ...fallback };
  }

  const approved = rawRec.approvalStatus === 'approved';
  const status: WebsiteThemeApprovalStatus = approved ? 'approved' : 'pending_approval';

  return {
    ...fallback,
    approvalStatus: status,
    approvedAt:
      status === 'approved' && typeof rawRec.approvedAt === 'string'
        ? rawRec.approvedAt
        : null,
    approvedBy:
      status === 'approved' && typeof rawRec.approvedBy === 'string'
        ? rawRec.approvedBy
        : null,
  };
}

export function sanitizeWebsiteThemeState(
  raw: unknown,
): WebsiteThemeRegistryState {
  const defaults = createDefaultWebsiteThemeState();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const rawThemes =
    obj.themes && typeof obj.themes === 'object'
      ? (obj.themes as Record<string, unknown>)
      : {};

  const themes = {} as Record<WebsiteThemeId, WebsiteThemeRecord>;
  for (const id of WEBSITE_THEME_IDS) {
    if (id === 'original-view') {
      themes[id] = { ...defaults.themes[id] };
    } else {
      themes[id] = sanitizeOptionalTheme(rawThemes, id, defaults.themes[id]);
    }
  }

  // Hard invariant 1: activeThemeId must be a 'site'-scoped approved theme
  const requestedActive =
    isValidWebsiteThemeId(obj.activeThemeId) && themes[obj.activeThemeId].targetPage === 'site'
      ? obj.activeThemeId
      : 'animated-pro-view';

  let safeActiveThemeId: WebsiteThemeId = requestedActive;
  if (themes[requestedActive].approvalStatus !== 'approved') {
    safeActiveThemeId =
      themes['animated-pro-view'].approvalStatus === 'approved'
        ? 'animated-pro-view'
        : 'original-view';
  }

  // Hard invariant 2: each page override must match its targetPage AND be explicitly approved
  const rawPages =
    obj.activePageThemes && typeof obj.activePageThemes === 'object'
      ? (obj.activePageThemes as Record<string, unknown>)
      : {};

  const sanitizePageSlot = (page: 'services' | 'web3' | 'intelligence'): WebsiteThemeId | null => {
    const candidate = rawPages[page];
    if (!isValidWebsiteThemeId(candidate)) return null;
    const rec = themes[candidate];
    if (rec.targetPage !== page || rec.approvalStatus !== 'approved') return null;
    return candidate;
  };

  return {
    activeThemeId: safeActiveThemeId,
    activePageThemes: {
      services: sanitizePageSlot('services'),
      web3: sanitizePageSlot('web3'),
      intelligence: sanitizePageSlot('intelligence'),
    },
    themes,
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
        ? obj.updatedAt
        : defaults.updatedAt,
    updatedBy:
      typeof obj.updatedBy === 'string' && obj.updatedBy.trim()
        ? obj.updatedBy
        : defaults.updatedBy,
  };
}

export function applyWebsiteThemeAction(
  current: WebsiteThemeRegistryState,
  action: WebsiteThemeAdminAction,
  themeId: WebsiteThemeId,
  actor: string,
): { ok: true; state: WebsiteThemeRegistryState } | { ok: false; error: string } {
  const now = new Date().toISOString();
  const base = sanitizeWebsiteThemeState(current);
  const cleanActor = (actor || 'owner').slice(0, 120);
  const targetPage = base.themes[themeId].targetPage;

  if (action === 'rollback') {
    if (targetPage !== 'site') {
      return {
        ok: true,
        state: {
          ...base,
          activePageThemes: {
            ...base.activePageThemes,
            [targetPage]: null,
          },
          updatedAt: now,
          updatedBy: cleanActor,
        },
      };
    }

    const rollbackTarget: WebsiteThemeId =
      themeId === 'animated-pro-view' &&
      base.themes['animated-pro-view'].approvalStatus === 'approved'
        ? 'animated-pro-view'
        : 'original-view';
    return {
      ok: true,
      state: {
        ...base,
        activeThemeId: rollbackTarget,
        updatedAt: now,
        updatedBy: cleanActor,
      },
    };
  }

  if (action === 'approve') {
    if (themeId === 'original-view') {
      return { ok: true, state: { ...base, updatedAt: now, updatedBy: cleanActor } };
    }
    return {
      ok: true,
      state: {
        ...base,
        themes: {
          ...base.themes,
          [themeId]: {
            ...base.themes[themeId],
            approvalStatus: 'approved',
            approvedAt: now,
            approvedBy: cleanActor,
          },
        },
        updatedAt: now,
        updatedBy: cleanActor,
      },
    };
  }

  if (action === 'revoke_approval') {
    if (themeId === 'original-view') {
      return {
        ok: false,
        error: 'Original View is the protected baseline theme and cannot be revoked.',
      };
    }
    const nextActive: WebsiteThemeId =
      base.activeThemeId === themeId ? 'original-view' : base.activeThemeId;
    const nextPages: ActivePageThemesState = {
      services: base.activePageThemes.services === themeId ? null : base.activePageThemes.services,
      web3: base.activePageThemes.web3 === themeId ? null : base.activePageThemes.web3,
      intelligence:
        base.activePageThemes.intelligence === themeId ? null : base.activePageThemes.intelligence,
    };
    return {
      ok: true,
      state: {
        ...base,
        activeThemeId: nextActive,
        activePageThemes: nextPages,
        themes: {
          ...base.themes,
          [themeId]: {
            ...base.themes[themeId],
            approvalStatus: 'pending_approval',
            approvedAt: null,
            approvedBy: null,
          },
        },
        updatedAt: now,
        updatedBy: cleanActor,
      },
    };
  }

  if (action === 'activate') {
    if (base.themes[themeId].approvalStatus !== 'approved') {
      return {
        ok: false,
        error: `${base.themes[themeId].name} is Pending Approval. Approve it explicitly before activating.`,
      };
    }
    if (targetPage !== 'site') {
      return {
        ok: true,
        state: {
          ...base,
          activePageThemes: {
            ...base.activePageThemes,
            [targetPage]: themeId,
          },
          updatedAt: now,
          updatedBy: cleanActor,
        },
      };
    }
    return {
      ok: true,
      state: {
        ...base,
        activeThemeId: themeId,
        updatedAt: now,
        updatedBy: cleanActor,
      },
    };
  }

  if (action === 'approve_and_activate') {
    if (themeId === 'original-view') {
      return {
        ok: true,
        state: {
          ...base,
          activeThemeId: 'original-view',
          updatedAt: now,
          updatedBy: cleanActor,
        },
      };
    }
    const approvedRec: WebsiteThemeRecord = {
      ...base.themes[themeId],
      approvalStatus: 'approved',
      approvedAt: base.themes[themeId].approvedAt || now,
      approvedBy: base.themes[themeId].approvedBy || cleanActor,
    };
    if (targetPage !== 'site') {
      return {
        ok: true,
        state: {
          ...base,
          activePageThemes: {
            ...base.activePageThemes,
            [targetPage]: themeId,
          },
          themes: {
            ...base.themes,
            [themeId]: approvedRec,
          },
          updatedAt: now,
          updatedBy: cleanActor,
        },
      };
    }
    return {
      ok: true,
      state: {
        ...base,
        activeThemeId: themeId,
        themes: {
          ...base.themes,
          [themeId]: approvedRec,
        },
        updatedAt: now,
        updatedBy: cleanActor,
      },
    };
  }

  return { ok: false, error: 'Unsupported website theme action.' };
}
