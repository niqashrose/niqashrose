export type Experience3DDesignId =
  | 'world-11-live-btc-robot-exchange'
  | 'world-10-btc-crypto-ai-robot-trading'
  | 'world-09-all-crypto-tokens-trading'
  | 'world-08-btc-eth-forex-trading'
  | 'world-07-crypto-ai-robot-nexus'
  | 'world-06-crypto-data-trading'
  | 'world-05-crypto-trading-mining'
  | 'world-04-future-trading-city'
  | 'world-03-robotic-trading-floor'
  | 'intelligence-universe'
  | 'robotics-empire'
  | 'autonomous-trading-universe'
  | 'future-tech-metropolis'
  | 'services-universe'
  | 'web3-dimension'
  | 'ai-intelligence-lab'
  | 'rose-bot-vault-3d';

export type Experience3DCategory = 'living-worlds' | 'flagship-universes' | 'dedicated-spaces';

export interface Experience3DDesignMeta {
  id: Experience3DDesignId;
  name: string;
  shortName: string;
  category: Experience3DCategory;
  categoryLabel: string;
  tagline: string;
  accentPrimary: string;
  accentSecondary: string;
}

export interface Experience3DPageMeta {
  route: string;
  label: string;
  description: string;
}

export interface Page3DAssignment {
  enabled: boolean;
  designIds: Experience3DDesignId[];
  rotationIntervalSec: number;
  desktopOnly?: boolean;
}

export interface Experience3DConfigState {
  defaultRotationIntervalSec: number;
  pages: Record<string, Page3DAssignment>;
  updatedAt: string;
  updatedBy: string;
}

export const DEFAULT_ROTATION_INTERVAL_SEC = 40;
export const MAX_ASSIGNMENTS_PER_PAGE = 100;

export const EXPERIENCE_3D_DESIGNS: readonly Experience3DDesignMeta[] = [
  {
    id: 'world-11-live-btc-robot-exchange',
    name: 'World 01: RoseAI Live Bitcoin & Robot Exchange',
    shortName: 'World 01: RoseAI Live BTC',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Enlarged 24K BTC Fountain Monument · Rotating ROSEAI TRADING WORLD Ring, Black & White Robots & Live Color-Changing Prices',
    accentPrimary: '#F7931A',
    accentSecondary: '#26A69A',
  },
  {
    id: 'world-10-btc-crypto-ai-robot-trading',
    name: 'World 10: Bitcoin & Crypto AI Robot World',
    shortName: 'World 10: BTC AI Robots',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: '24K Bitcoin Reactor, 6 Humanoid AI Robot Traders & Live Exchange Wall',
    accentPrimary: '#F7C948',
    accentSecondary: '#38BDF8',
  },
  {
    id: 'world-09-all-crypto-tokens-trading',
    name: 'World 09: All Crypto Trading & Token World',
    shortName: 'World 09: All Crypto Tokens',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: '8 Sculpted Crypto Token Vaults, 3D Order-Book Spire & All-Market Wall',
    accentPrimary: '#14F195',
    accentSecondary: '#F7931A',
  },
  {
    id: 'world-08-btc-eth-forex-trading',
    name: 'World 08: Bitcoin, ETH & Forex Trading World',
    shortName: 'World 08: BTC · ETH · Forex',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: '24K Bitcoin Monolith, Ethereum Crystal Spire & Global Forex Exchange',
    accentPrimary: '#F5C451',
    accentSecondary: '#818CF8',
  },
  {
    id: 'world-07-crypto-ai-robot-nexus',
    name: 'World 07: Crypto, Mining, Data & AI Robot World',
    shortName: 'World 07: Crypto + AI Mix',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Unified 4-Domain Crypto Trading, ASIC Mining, Data Vaults & AI Robot Citadel',
    accentPrimary: '#A78BFA',
    accentSecondary: '#F5C451',
  },
  {
    id: 'world-06-crypto-data-trading',
    name: 'World 06: Crypto Data & Trading World',
    shortName: 'World 06: Crypto Data',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Institutional Crypto Data Observatory & 360° Exchange Nexus',
    accentPrimary: '#38BDF8',
    accentSecondary: '#F4C95D',
  },
  {
    id: 'world-05-crypto-trading-mining',
    name: 'World 05: Crypto Trading & Mining World',
    shortName: 'World 05: Crypto Mining',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Liquid-Immersion ASIC Mining Citadel & Live Crypto Command Bridge',
    accentPrimary: '#E6B245',
    accentSecondary: '#22D3EE',
  },
  {
    id: 'world-04-future-trading-city',
    name: 'World 04: Future Trading City',
    shortName: 'World 04: Trading City',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Rain-Slick Financial Exchange Canyon & Giant Live Billboards',
    accentPrimary: '#10B981',
    accentSecondary: '#22D3EE',
  },
  {
    id: 'world-03-robotic-trading-floor',
    name: 'World 03: Robotic Trading Floor',
    shortName: 'World 03: Trading Floor',
    category: 'living-worlds',
    categoryLabel: 'Living 3D World',
    tagline: 'Institutional Exchange Pit & Humanoid Robot Traders',
    accentPrimary: '#22C55E',
    accentSecondary: '#FFDE1A',
  },
  {
    id: 'intelligence-universe',
    name: 'Rose Intelligence Universe',
    shortName: 'Intelligence Universe',
    category: 'flagship-universes',
    categoryLabel: 'Flagship 3D Universe',
    tagline: '5 Interconnected AI, Live Trading, Robotics & Autonomous Agent Chambers',
    accentPrimary: '#38BDF8',
    accentSecondary: '#FFDE1A',
  },
  {
    id: 'robotics-empire',
    name: 'Rose Robotics Empire',
    shortName: 'Robotics Empire',
    category: 'flagship-universes',
    categoryLabel: 'Flagship 3D Universe',
    tagline: 'Heavy Engineering Foundry, Humanoid Lab & Autonomous Assembly Line',
    accentPrimary: '#F59E0B',
    accentSecondary: '#38BDF8',
  },
  {
    id: 'autonomous-trading-universe',
    name: 'Rose Autonomous Trading Universe',
    shortName: 'Autonomous Ops',
    category: 'flagship-universes',
    categoryLabel: 'Flagship 3D Universe',
    tagline: 'Multi-Agent Operations Deck, Robot Stations & Strategy Consensus',
    accentPrimary: '#10B981',
    accentSecondary: '#FFDE1A',
  },
  {
    id: 'future-tech-metropolis',
    name: 'Rose Future Technology Metropolis',
    shortName: 'Future Metropolis',
    category: 'flagship-universes',
    categoryLabel: 'Flagship 3D Universe',
    tagline: 'Connected 4-District Metropolis, Orbital Nexus Spire & Sky Shuttles',
    accentPrimary: '#FFDE1A',
    accentSecondary: '#38BDF8',
  },
  {
    id: 'services-universe',
    name: 'Rose Services Universe',
    shortName: 'Services 3D Hub',
    category: 'dedicated-spaces',
    categoryLabel: 'Dedicated 3D Space',
    tagline: 'Futuristic Technology Service Hub with 5 Animated Service Stations',
    accentPrimary: '#FFDE1A',
    accentSecondary: '#22D3EE',
  },
  {
    id: 'web3-dimension',
    name: 'Rose Web3 Dimension',
    shortName: 'Web3 3D Dimension',
    category: 'dedicated-spaces',
    categoryLabel: 'Dedicated 3D Space',
    tagline: 'Validator Globe, Cryptographic Spine & Smart-Contract Vault',
    accentPrimary: '#22D3EE',
    accentSecondary: '#A855F7',
  },
  {
    id: 'ai-intelligence-lab',
    name: 'Rose AI Intelligence Lab',
    shortName: 'AI Intelligence Lab',
    category: 'dedicated-spaces',
    categoryLabel: 'Dedicated 3D Space',
    tagline: 'AI Agent Bays, Deep Neural Network Spire & Supercomputer Chambers',
    accentPrimary: '#A855F7',
    accentSecondary: '#38BDF8',
  },
  {
    id: 'rose-bot-vault-3d',
    name: 'Rose Bot Quantum Vault',
    shortName: 'Bot Quantum Vault',
    category: 'dedicated-spaces',
    categoryLabel: 'Dedicated 3D Space',
    tagline: 'Rose-Gold Bitcoin Execution Reactor, 4 Autonomous Guardian Bots & Live Liquidity Arc',
    accentPrimary: '#F5C451',
    accentSecondary: '#38BDF8',
  },
] as const;

export const EXPERIENCE_3D_DESIGN_IDS: readonly Experience3DDesignId[] = EXPERIENCE_3D_DESIGNS.map(
  (d) => d.id,
);

export const EXPERIENCE_3D_DESIGN_MAP: Record<Experience3DDesignId, Experience3DDesignMeta> =
  Object.fromEntries(EXPERIENCE_3D_DESIGNS.map((d) => [d.id, d])) as Record<
    Experience3DDesignId,
    Experience3DDesignMeta
  >;

export const BUILTIN_WEBSITE_PAGES: readonly Experience3DPageMeta[] = [
  { route: '/', label: 'Homepage', description: 'Main Trade With Rose landing experience' },
  { route: '/services', label: 'Services', description: 'Blockchain, Mobile, Web, Design & Marketing' },
  { route: '/web3', label: 'Web 3.0', description: 'Web 3.0 infrastructure & decentralized architecture' },
  { route: '/intelligence', label: 'AI Intelligence', description: 'Market Mechanics & Deep-Reasoning AI Studios' },
  { route: '/market', label: 'Live Market', description: 'Real-time multi-exchange crypto market terminal' },
  { route: '/videos', label: 'Videos', description: 'Official Rose video briefings & tutorials' },
  { route: '/academy', label: 'Academy', description: 'Trade With Rose Academy & courses' },
  { route: '/about', label: 'About', description: 'Company story, mission & leadership' },
  { route: '/community', label: 'Community', description: 'Official global social channels & updates' },
  { route: '/contact', label: 'Contact', description: 'Direct contact form & support channels' },
  { route: '/legal', label: 'Legal', description: 'Terms, privacy & risk disclosures' },
  { route: '/app/trading-bot', label: 'Trading Bot App', description: 'Trade With Rose Trading Bot app showcase & downloads' },
] as const;

export const TRADING_BOT_3D_DESIGN_IDS: readonly Experience3DDesignId[] = [
  'rose-bot-vault-3d',
] as const;

export function isValidExperience3DDesignId(value: unknown): value is Experience3DDesignId {
  return (
    typeof value === 'string' &&
    (EXPERIENCE_3D_DESIGN_IDS as readonly string[]).includes(value)
  );
}

/**
 * Normalizes and validates any website page route path (built-in pages or /p/:slug, /app/:slug).
 * Rejects traversal sequences, query/hash fragments, or unsafe characters.
 */
export function normalizeExperience3DRoute(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().split('?')[0].split('#')[0];
  if (trimmed === '' || trimmed === '/index.html' || trimmed === '/home') return '/';
  if (!trimmed.startsWith('/')) return null;
  const normalized = trimmed.length > 1 ? trimmed.replace(/\/+$/, '') : '/';
  if (normalized.length > 96) return null;
  if (normalized.includes('..') || !/^\/[a-zA-Z0-9/_-]*$/.test(normalized)) return null;
  if (normalized === '/owner-admin' || normalized === '/admin' || normalized.startsWith('/api')) {
    return null;
  }
  return normalized;
}

/**
 * Default website 3D Experience Manager configuration:
 * Homepage ('/') opens with World 01 (RoseAI Live Bitcoin & Robot Exchange) FIRST,
 * seamlessly rotating through all 16 created 3D worlds every 40 seconds for every visitor.
 * Inner pages stay disabled by default until the Owner assigns 3D worlds to them.
 */
export function createDefaultExperience3DConfig(): Experience3DConfigState {
  const pages: Record<string, Page3DAssignment> = {};
  for (const page of BUILTIN_WEBSITE_PAGES) {
    if (page.route === '/') {
      pages[page.route] = {
        enabled: true,
        designIds: [...EXPERIENCE_3D_DESIGN_IDS],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
        desktopOnly: true,
      };
    } else if (page.route === '/app/trading-bot') {
      pages[page.route] = {
        enabled: true,
        designIds: [...TRADING_BOT_3D_DESIGN_IDS],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
        desktopOnly: false,
      };
    } else {
      pages[page.route] = {
        enabled: false,
        designIds: [],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
        desktopOnly: false,
      };
    }
  }
  return {
    defaultRotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
    pages,
    updatedAt: '2026-12-25T09:22:00.000Z',
    updatedBy: 'system',
  };
}

/**
 * Private combined homepage preview assignment: ALL created & available 3D designs together,
 * rotating smoothly every 40 seconds without modifying or publishing the live homepage.
 */
export function createCombinedHomepagePreviewAssignment(): Page3DAssignment {
  return {
    enabled: true,
    designIds: [...EXPERIENCE_3D_DESIGN_IDS],
    rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
  };
}

export function sanitizePage3DAssignment(raw: unknown): Page3DAssignment {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawList = Array.isArray(obj.designIds) ? obj.designIds : [];
  const designIds: Experience3DDesignId[] = [];
  for (const item of rawList) {
    if (isValidExperience3DDesignId(item) && designIds.length < MAX_ASSIGNMENTS_PER_PAGE) {
      designIds.push(item);
    }
  }
  const rawInterval = Number(obj.rotationIntervalSec);
  const rotationIntervalSec =
    Number.isFinite(rawInterval) && rawInterval >= 10 && rawInterval <= 300
      ? Math.round(rawInterval)
      : DEFAULT_ROTATION_INTERVAL_SEC;

  return {
    enabled: Boolean(obj.enabled) && designIds.length > 0,
    designIds,
    rotationIntervalSec,
    desktopOnly: Boolean(obj.desktopOnly),
  };
}

export function sanitizeExperience3DConfig(raw: unknown): Experience3DConfigState {
  const defaults = createDefaultExperience3DConfig();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const rawDefaultSec = Number(obj.defaultRotationIntervalSec);
  const defaultRotationIntervalSec =
    Number.isFinite(rawDefaultSec) && rawDefaultSec >= 10 && rawDefaultSec <= 300
      ? Math.round(rawDefaultSec)
      : DEFAULT_ROTATION_INTERVAL_SEC;

  const pages: Record<string, Page3DAssignment> = { ...defaults.pages };
  if (obj.pages && typeof obj.pages === 'object') {
    const entries = Object.entries(obj.pages as Record<string, unknown>).slice(0, 60);
    for (const [rawRoute, rawAssignment] of entries) {
      const route = normalizeExperience3DRoute(rawRoute);
      if (!route) continue;
      pages[route] = sanitizePage3DAssignment(rawAssignment);
    }
  }

  return {
    defaultRotationIntervalSec,
    pages,
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
        ? obj.updatedAt.slice(0, 64)
        : defaults.updatedAt,
    updatedBy:
      typeof obj.updatedBy === 'string' && obj.updatedBy.trim()
        ? obj.updatedBy.slice(0, 120)
        : defaults.updatedBy,
  };
}

export function reorderDesignIds(
  list: readonly Experience3DDesignId[],
  fromIndex: number,
  toIndex: number,
): Experience3DDesignId[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
