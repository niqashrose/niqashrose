export const ANIMATED_PRO_COLORS = {
  obsidian: '#050508',
  charcoal: '#111116',
  surfaceDark: '#16161D',
  gold: '#FFDE1A',
  goldDeep: '#F5C518',
  white: '#FFFFFF',
  lightCanvas: '#F6F6F9',
  inkDark: '#0B0B10',
  inkMutedLight: '#4B4F5C',
  inkMutedDark: '#B8BDCB',
  fluidBlue: '#2563EB',
  fluidPurple: '#8B5CF6',
  fluidPink: '#EC4899',
  fluidCyan: '#06B6D4',
} as const;

export interface ProFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const ANIMATED_PRO_FAQS: ProFaqItem[] = [
  {
    id: 'official-apps',
    question: 'How do I download the verified Trade With Rose Android applications?',
    answer:
      'Every official Android package is distributed directly through our permanent Trade With Rose app landing pages and verified HTTPS release channel. Simply tap Download Now on the Signals App or Academy App page to start the direct APK download immediately.',
  },
  {
    id: 'non-custodial',
    question: 'Does the Trading Bot ever hold or withdraw my exchange funds?',
    answer:
      'No. Trade With Rose automation connects strictly through non-custodial exchange API permissions configured without withdrawal rights. Your funds remain inside your own exchange account with configurable drawdown guardrails.',
  },
  {
    id: 'live-market',
    question: 'Where does the Live Market Terminal & DeepMap data come from?',
    answer:
      'Our Live Market Terminal, Data Intelligence platform, and DeepMap liquidity engine stream live exchange WebSocket feeds, real futures liquidations, funding rates, open interest, and multi-exchange L2 orderbook snapshots.',
  },
  {
    id: 'account-security',
    question: 'How does member authentication and single-session protection work?',
    answer:
      'Member workspaces use verified Gmail sign-in backed by server-enforced session tokens and single-device session verification, protecting your charts, intelligence tools, and subscription access.',
  },
  {
    id: 'academy-access',
    question: 'Who is the Trade With Rose Crypto Academy built for?',
    answer:
      'The Academy curriculum guides traders step by step from spot and derivatives foundations to multi-timeframe market structure, liquidity engineering, fair value gaps, and disciplined risk management.',
  },
  {
    id: 'support',
    question: 'How can I reach the Trade With Rose team for onboarding or partnerships?',
    answer:
      'You can submit an inquiry directly through the consultation form on this page, visit the Contact page, or open our official WhatsApp support widget for rapid assistance.',
  },
];

export interface ProWhyItem {
  number: string;
  title: string;
  description: string;
}

export const ANIMATED_PRO_WHY_ITEMS: ProWhyItem[] = [
  {
    number: '01',
    title: 'Institutional Market Architecture',
    description:
      'Multi-exchange live streams, order-flow analytics, and structured setups engineered for clarity under volatility.',
  },
  {
    number: '02',
    title: '24/7 Real-Time Engine',
    description:
      'Continuous futures & spot tracking, automated liquidation feeds, and instant mobile signal delivery around the clock.',
  },
  {
    number: '03',
    title: 'Non-Custodial & Verified',
    description:
      'Official HTTPS app releases, Gmail-verified sessions, and zero withdrawal permissions on exchange automation.',
  },
  {
    number: '04',
    title: 'Unified Trading Ecosystem',
    description:
      'Signals App, Trading Bot, Academy, DeepMap Liquidity, Data View, and AI Studios unified under one brand.',
  },
];
