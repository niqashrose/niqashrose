export type AppThemeVariant =
  | 'signals-radar'
  | 'bot-engine'
  | 'academy-atelier'
  | 'studio-prism'
  | 'business-command'
  | 'custom-showcase';

export type AppHeroLayoutMode =
  | 'split-telemetry'
  | 'monumental-command'
  | 'editorial-broadsheet'
  | 'creative-atelier'
  | 'omnichannel-bento';

export type DownloadCtaAnimationStyle =
  | 'sonar-pulse'
  | 'metallic-sweep'
  | 'gold-foil-ribbon'
  | 'prismatic-aura'
  | 'dual-beam-flow';

export interface AppInteractiveModuleItem {
  id: string;
  code: string;
  tabLabel: string;
  headline: string;
  summary: string;
  highlights: string[];
  visualCaption: string;
}

export interface AppProofStat {
  label: string;
  value: string;
  detail: string;
}

export interface AppThemePreset {
  variant: AppThemeVariant;
  layoutMode: AppHeroLayoutMode;
  ctaAnimation: DownloadCtaAnimationStyle;
  pageBg: string;
  surfaceBg: string;
  surfaceAltBg: string;
  borderHex: string;
  accentPrimary: string;
  accentSecondary: string;
  accentTextOnFill: string;
  bodyTextClass: string;
  mutedTextClass: string;
  displayFontStyle: 'sans-display' | 'editorial-serif' | 'condensed-tech';
  spotlightGradient: string;
  ctaGradient: string;
  ctaGlow: string;
  sectionKicker: string;
  visualBadgeTitle: string;
  visualBadgeDetail: string;
  moduleSectionTitle: string;
  moduleSectionSubtitle: string;
  modules: AppInteractiveModuleItem[];
  proofMetrics: AppProofStat[];
}

const SIGNALS_PRESET: AppThemePreset = {
  variant: 'signals-radar',
  layoutMode: 'split-telemetry',
  ctaAnimation: 'sonar-pulse',
  pageBg: '#040806',
  surfaceBg: '#08110D',
  surfaceAltBg: '#060C09',
  borderHex: 'rgba(16, 185, 129, 0.24)',
  accentPrimary: '#10B981',
  accentSecondary: '#FFDE1A',
  accentTextOnFill: '#03120B',
  bodyTextClass: 'text-[#DFEDE6]',
  mutedTextClass: 'text-[#9BB8AA]',
  displayFontStyle: 'sans-display',
  spotlightGradient:
    'radial-gradient(ellipse at 72% 24%, rgba(16,185,129,0.22), rgba(255,222,26,0.09) 42%, transparent 72%)',
  ctaGradient: 'linear-gradient(110deg, #059669 0%, #34D399 42%, #FFDE1A 100%)',
  ctaGlow: '0 16px 42px -12px rgba(16, 185, 129, 0.62)',
  sectionKicker: 'Live Signal Architecture',
  visualBadgeTitle: 'Structured Trade Desk Feed',
  visualBadgeDetail: 'Entry zones, hard stop invalidation & tiered targets',
  moduleSectionTitle: '01. Inside Every Trade Setup',
  moduleSectionSubtitle:
    'Explore how each mobile setup notification frames risk, structure, and execution targets before you touch the order book.',
  modules: [
    {
      id: 'entry-frame',
      code: '01',
      tabLabel: 'Entry Framing',
      headline: 'Exact Liquidity Entry Zones',
      summary:
        'Each alert isolates high-probability order-block and Fair Value Gap zones on spot and futures pairs so entries happen at planned levels rather than emotional breakouts.',
      highlights: [
        'Primary & confirmation entry price bands',
        'Multi-timeframe market structure alignment note',
        'Clear invalidation boundary defined upfront',
      ],
      visualCaption: 'Precision candlestick & liquidity desk view',
    },
    {
      id: 'risk-guard',
      code: '02',
      tabLabel: 'Stop Invalidation',
      headline: 'Capital Protection First',
      summary:
        'Every trade card carries a hard invalidation stop-loss level and risk-to-reward ratio before execution so downside remains strictly bounded across volatile sessions.',
      highlights: [
        'Hard stop-loss coordinate printed on every setup',
        'Suggested position risk sizing guidance',
        'Automated volatility update alerts when structure shifts',
      ],
      visualCaption: 'Defined invalidation guardrails',
    },
    {
      id: 'multi-tp',
      code: '03',
      tabLabel: 'Multi-Target Exits',
      headline: 'Staged Take-Profit Scaling',
      summary:
        'Scale out smoothly across TP1, TP2, and runner targets with live status transitions pushed to Android, iOS, and desktop alerts without staring at charts all day.',
      highlights: [
        'Tiered TP1 / TP2 / TP3 profit milestones',
        'Break-even stop trail trigger reminders',
        'Real-time session recap notes after target completion',
      ],
      visualCaption: 'Tiered execution target ladder',
    },
  ],
  proofMetrics: [
    { label: 'Setup Anatomy', value: '3 Zones', detail: 'Entry, Stop-Loss & Multi-TP' },
    { label: 'Delivery Mode', value: 'Real-Time', detail: 'Direct Android APK push feed' },
    { label: 'Market Scope', value: 'Spot + Perps', detail: 'BTC, ETH & liquid alts' },
  ],
};

const TRADING_BOT_PRESET: AppThemePreset = {
  variant: 'bot-engine',
  layoutMode: 'monumental-command',
  ctaAnimation: 'metallic-sweep',
  pageBg: '#060504',
  surfaceBg: '#100D08',
  surfaceAltBg: '#0B0906',
  borderHex: 'rgba(255, 222, 26, 0.25)',
  accentPrimary: '#FFDE1A',
  accentSecondary: '#F59E0B',
  accentTextOnFill: '#090704',
  bodyTextClass: 'text-[#EFE8D5]',
  mutedTextClass: 'text-[#B5A98A]',
  displayFontStyle: 'condensed-tech',
  spotlightGradient:
    'radial-gradient(ellipse at 50% 18%, rgba(255,222,26,0.2), rgba(245,158,11,0.08) 46%, transparent 74%)',
  ctaGradient: 'linear-gradient(115deg, #B8860B 0%, #FFDE1A 50%, #D97706 100%)',
  ctaGlow: '0 18px 46px -12px rgba(255, 222, 26, 0.58)',
  sectionKicker: 'Algorithmic Execution Architecture',
  visualBadgeTitle: 'Non-Custodial Core Engine',
  visualBadgeDetail: 'Trade-only API execution & automated drawdown circuit breakers',
  moduleSectionTitle: '01. Execution & Safeguard Stack',
  moduleSectionSubtitle:
    'Inspect the rule-based modules governing order routing, non-custodial key isolation, and daily risk limits.',
  modules: [
    {
      id: 'rule-engine',
      code: '01',
      tabLabel: 'Rule Execution',
      headline: 'Deterministic Strategy Logic',
      summary:
        'Execute user-selected algorithmic rules continuously without emotional hesitation, enforcing limit/market sizing logic directly from your verified parameters.',
      highlights: [
        'Configurable take-profit & trailing rules',
        'Cooldown intervals between volatile candle closes',
        'Full execution audit log inside mobile & web views',
      ],
      visualCaption: 'Automated execution core hardware',
    },
    {
      id: 'api-custody',
      code: '02',
      tabLabel: 'API Security',
      headline: 'Zero-Withdrawal Key Scoping',
      summary:
        'Your funds remain inside your own exchange account at all times. Keys require trade-only permissions with withdrawal rights permanently disabled.',
      highlights: [
        'Read & Spot/Futures trade permissions only',
        'IP whitelist compatibility for exchange security',
        'Instant single-tap strategy pause switch',
      ],
      visualCaption: 'Isolated exchange key perimeter',
    },
    {
      id: 'drawdown-cap',
      code: '03',
      tabLabel: 'Risk Guardrails',
      headline: 'Automated Drawdown Circuit Breaker',
      summary:
        'Set hard daily loss caps, max concurrent exposure limits, and spread protection filters so the bot pauses immediately if abnormal liquidity hits.',
      highlights: [
        'Daily maximum drawdown auto-halt',
        'Position-size cap per trading pair',
        'Slippage & spread spike execution filter',
      ],
      visualCaption: 'Real-time risk telemetry barrier',
    },
  ],
  proofMetrics: [
    { label: 'Custody Model', value: '100% Yours', detail: 'Zero withdrawal API rights' },
    { label: 'Execution Cycle', value: '24 / 7', detail: 'Continuous rule monitoring' },
    { label: 'Safety Control', value: 'Auto-Halt', detail: 'Daily drawdown circuit breaker' },
  ],
};

const ACADEMY_PRESET: AppThemePreset = {
  variant: 'academy-atelier',
  layoutMode: 'editorial-broadsheet',
  ctaAnimation: 'gold-foil-ribbon',
  pageBg: '#090705',
  surfaceBg: '#14100B',
  surfaceAltBg: '#0E0B07',
  borderHex: 'rgba(212, 175, 55, 0.28)',
  accentPrimary: '#E5C158',
  accentSecondary: '#C89B2B',
  accentTextOnFill: '#0C0905',
  bodyTextClass: 'text-[#F2ECE0]',
  mutedTextClass: 'text-[#C2B69E]',
  displayFontStyle: 'editorial-serif',
  spotlightGradient:
    'radial-gradient(ellipse at 25% 22%, rgba(212,175,55,0.18), rgba(146,104,35,0.08) 46%, transparent 74%)',
  ctaGradient: 'linear-gradient(110deg, #9F761C 0%, #F3DA86 52%, #B8860B 100%)',
  ctaGlow: '0 16px 40px -12px rgba(212, 175, 55, 0.56)',
  sectionKicker: 'Structured Institutional Curriculum',
  visualBadgeTitle: 'Market Structure Library',
  visualBadgeDetail: 'Liquidity, Fair Value Gaps, Order Flow & Trading Psychology',
  moduleSectionTitle: '01. Core Learning Pillars',
  moduleSectionSubtitle:
    'Master price delivery mechanics from foundational liquidity sweeps to full execution journaling before committing real capital.',
  modules: [
    {
      id: 'liquidity-structure',
      code: '01',
      tabLabel: 'Market Structure',
      headline: 'Institutional Price Delivery',
      summary:
        'Decode clean higher-timeframe swing points, Break of Structure confirmations, and Inducement traps across Bitcoin and major crypto pairs.',
      highlights: [
        'Higher-timeframe bias mapping step-by-step',
        'Identifying real liquidity pools vs noise',
        'Annotated historical chart case breakdowns',
      ],
      visualCaption: 'Executive trading study sanctuary',
    },
    {
      id: 'order-flow',
      code: '02',
      tabLabel: 'Liquidity & FVG',
      headline: 'Order Blocks & Fair Value Gaps',
      summary:
        'Learn how institutional imbalance zones pull price back into optimal trade entry windows with tight structural invalidation.',
      highlights: [
        'High-probability Fair Value Gap grading checklist',
        'Discount vs premium equilibrium zones',
        'Session timing windows (London & NY overlap)',
      ],
      visualCaption: 'Order flow & imbalance framework',
    },
    {
      id: 'risk-mindset',
      code: '03',
      tabLabel: 'Risk & Psychology',
      headline: 'Compounding With Discipline',
      summary:
        'Build repeatable risk-per-trade arithmetic, journaling discipline, and drawdown recovery rules that separate professionals from gamblers.',
      highlights: [
        'Fixed-fractional position sizing formula',
        'Pre-trade validation scorecard',
        'Emotional tilt prevention protocols',
      ],
      visualCaption: 'Disciplined journal methodology',
    },
  ],
  proofMetrics: [
    { label: 'Curriculum Focus', value: 'End-to-End', detail: 'Beginner to Institutional' },
    { label: 'Study Format', value: 'Mobile + Web', detail: 'Structured tracks & notes' },
    { label: 'Core Priority', value: 'Risk First', detail: 'Capital preservation mastery' },
  ],
};

const STUDIO_PRESET: AppThemePreset = {
  variant: 'studio-prism',
  layoutMode: 'creative-atelier',
  ctaAnimation: 'prismatic-aura',
  pageBg: '#06040C',
  surfaceBg: '#100B1C',
  surfaceAltBg: '#0A0712',
  borderHex: 'rgba(168, 85, 247, 0.30)',
  accentPrimary: '#C084FC',
  accentSecondary: '#FFDE1A',
  accentTextOnFill: '#0B0614',
  bodyTextClass: 'text-[#ECE6F7]',
  mutedTextClass: 'text-[#B2A4CC]',
  displayFontStyle: 'sans-display',
  spotlightGradient:
    'radial-gradient(ellipse at 70% 25%, rgba(168,85,247,0.25), rgba(255,222,26,0.11) 44%, transparent 74%)',
  ctaGradient: 'linear-gradient(110deg, #7E22CE 0%, #C084FC 48%, #FFDE1A 100%)',
  ctaGlow: '0 16px 46px -12px rgba(168, 85, 247, 0.65)',
  sectionKicker: 'Generative AI Media Production',
  visualBadgeTitle: 'Unified Creation Atelier',
  visualBadgeDetail: 'Cinema AI Video, Character Rigs, Audio & Saved Custom Models',
  moduleSectionTitle: '01. Creative Production Pipeline',
  moduleSectionSubtitle:
    'Switch between AI video synthesis, character animation training, and custom audio inside one portable studio.',
  modules: [
    {
      id: 'ai-video',
      code: '01',
      tabLabel: 'AI Video',
      headline: 'Cinema-Grade Video Generation',
      summary:
        'Turn prompts, storyboards, and reference frames into fluid multi-shot AI videos with consistent lighting, camera motion, and aspect ratios.',
      highlights: [
        'Text-to-video & image-to-video director controls',
        'Consistent scene palette & lens styling presets',
        'Fast export profiles for Reels, Shorts & widescreen',
      ],
      visualCaption: 'Rose AI generative cinema atelier',
    },
    {
      id: 'character-rig',
      code: '02',
      tabLabel: 'Character Models',
      headline: 'Train & Reuse Digital Identities',
      summary:
        'Lock in a consistent brand mascot, presenter, or stylized character model once and render new scenes seamlessly on demand.',
      highlights: [
        'Custom style & face identity model library',
        'Pose-guided character expression & animation',
        'Zero-drift wardrobe and lighting continuity',
      ],
      visualCaption: 'Reusable AI model training suite',
    },
    {
      id: 'voice-music',
      code: '03',
      tabLabel: 'Voice & Sound',
      headline: 'Studio Voiceovers & Soundtracks',
      summary:
        'Synthesize expressive narration, multilingual voice dubbing, and atmospheric sound beds synced directly to your visual timeline.',
      highlights: [
        'Natural studio vocal timbre cloning & styles',
        'Background score stem synthesis',
        'Lip-sync ready narration export',
      ],
      visualCaption: 'Integrated audio & voice synthesis',
    },
  ],
  proofMetrics: [
    { label: 'Modalities', value: 'Video + Audio', detail: 'Frames, Voice, Music & 3D' },
    { label: 'Custom Memory', value: 'Saved Models', detail: 'Consistent brand characters' },
    { label: 'Workflow', value: 'All-in-One', detail: 'Mobile & studio workspace' },
  ],
};

const BUSINESS_PRESET: AppThemePreset = {
  variant: 'business-command',
  layoutMode: 'omnichannel-bento',
  ctaAnimation: 'dual-beam-flow',
  pageBg: '#030710',
  surfaceBg: '#091122',
  surfaceAltBg: '#060B17',
  borderHex: 'rgba(56, 189, 248, 0.26)',
  accentPrimary: '#38BDF8',
  accentSecondary: '#FFDE1A',
  accentTextOnFill: '#03101A',
  bodyTextClass: 'text-[#E3EEF8]',
  mutedTextClass: 'text-[#97B1CC]',
  displayFontStyle: 'sans-display',
  spotlightGradient:
    'radial-gradient(ellipse at 65% 20%, rgba(56,189,248,0.22), rgba(255,222,26,0.10) 45%, transparent 74%)',
  ctaGradient: 'linear-gradient(110deg, #0284C7 0%, #38BDF8 48%, #FFDE1A 100%)',
  ctaGlow: '0 16px 44px -12px rgba(56, 189, 248, 0.58)',
  sectionKicker: 'Omnichannel AI Operations Suite',
  visualBadgeTitle: 'Unified Executive Inbox',
  visualBadgeDetail: 'WhatsApp, Instagram, Facebook, TikTok & Discord in one console',
  moduleSectionTitle: '01. Connected Business Workflows',
  moduleSectionSubtitle:
    'See how Rose AI Business Manager handles customer inquiries, scheduled content, and owner approval gates across 5 platforms.',
  modules: [
    {
      id: 'omnichannel-inbox',
      code: '01',
      tabLabel: 'Unified Inbox',
      headline: 'Every Customer DM in One Stream',
      summary:
        'Connect WhatsApp Business, Instagram DMs, Facebook Messenger, TikTok comments, and Discord inquiries into one structured response queue.',
      highlights: [
        'Instant AI draft replies tuned to your business FAQ',
        'Priority lead tagging & response SLA tracking',
        'Seamless handoff from AI to human staff anytime',
      ],
      visualCaption: 'Executive multi-channel messaging center',
    },
    {
      id: 'owner-approval',
      code: '02',
      tabLabel: 'Owner Approvals',
      headline: 'Human-in-the-Loop Control',
      summary:
        'Never risk off-brand posts or sensitive refund promises. Configure auto-reply zones while keeping high-stakes replies and posts queued for one-tap approval.',
      highlights: [
        'One-tap mobile approve / edit / reject queue',
        'Sensitive keyword escalation alerts',
        'Tone-of-voice & pricing guardrails',
      ],
      visualCaption: 'Protected owner approval controls',
    },
    {
      id: 'live-analytics',
      code: '03',
      tabLabel: 'Channel Analytics',
      headline: 'Live Conversion & Engagement Pulse',
      summary:
        'Track response speed, top-converting social channels, and post engagement trends from a single executive scoreboard.',
      highlights: [
        'Channel-by-channel lead conversion breakdown',
        'Scheduled social post campaign planner',
        'Weekly executive digest alerts',
      ],
      visualCaption: 'Real-time multi-platform analytics',
    },
  ],
  proofMetrics: [
    { label: 'Channels Unified', value: '5 Platforms', detail: 'WA, IG, FB, TikTok, Discord' },
    { label: 'Safety Model', value: 'Owner Gate', detail: 'Approve sensitive actions' },
    { label: 'Automation', value: '24/7 AI', detail: 'Replies, posts & analytics' },
  ],
};

const CUSTOM_DEFAULT_PRESET: AppThemePreset = {
  ...TRADING_BOT_PRESET,
  variant: 'custom-showcase',
  layoutMode: 'split-telemetry',
  ctaAnimation: 'metallic-sweep',
  pageBg: '#050507',
  surfaceBg: '#0E0B07',
  surfaceAltBg: '#090806',
  sectionKicker: 'Official Trade With Rose Suite',
  visualBadgeTitle: 'Flagship Ecosystem Release',
  visualBadgeDetail: 'Cross-device performance & verified security standards',
  moduleSectionTitle: '01. Core Application Highlights',
  moduleSectionSubtitle:
    'Built inside the Trade With Rose digital suite with clean speed, cross-platform support, and verified release integrity.',
  modules: [
    {
      id: 'core-architecture',
      code: '01',
      tabLabel: 'Architecture',
      headline: 'Fast, Purpose-Built Experience',
      summary:
        'Engineered for responsive mobile and desktop workflows with verified distribution builds and streamlined setup.',
      highlights: [
        'Direct official package verification',
        'Cross-platform compatibility & release notes',
        'Seamless ecosystem share & install workflow',
      ],
      visualCaption: 'Flagship digital release preview',
    },
  ],
};

export const APP_THEME_PRESETS: Record<AppThemeVariant, AppThemePreset> = {
  'signals-radar': SIGNALS_PRESET,
  'bot-engine': TRADING_BOT_PRESET,
  'academy-atelier': ACADEMY_PRESET,
  'studio-prism': STUDIO_PRESET,
  'business-command': BUSINESS_PRESET,
  'custom-showcase': CUSTOM_DEFAULT_PRESET,
};

export function resolveAppThemePreset(appIdOrSlug: string): AppThemePreset {
  const key = String(appIdOrSlug || '').trim().toLowerCase();
  if (key === 'signals' || key === 'signals-app' || key === 'rose-signals') {
    return APP_THEME_PRESETS['signals-radar'];
  }
  if (key === 'trading-bot' || key === 'bot' || key === 'auto-bot') {
    return APP_THEME_PRESETS['bot-engine'];
  }
  if (key === 'academy' || key === 'academy-app' || key === 'rose-academy') {
    return APP_THEME_PRESETS['academy-atelier'];
  }
  if (key === 'rose-ai-studio' || key === 'ai-studio' || key === 'studio') {
    return APP_THEME_PRESETS['studio-prism'];
  }
  if (
    key === 'rose-ai-business' ||
    key === 'rose-ai-business-manager' ||
    key === 'business-manager' ||
    key === 'ai-business' ||
    key === 'business'
  ) {
    return APP_THEME_PRESETS['business-command'];
  }
  return APP_THEME_PRESETS['custom-showcase'];
}
