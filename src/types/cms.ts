export type VideoCategory =
  | 'Trading Analysis'
  | 'Cryptocurrency Education'
  | 'AI Technology'
  | 'Trading Bot Demonstrations'
  | 'Market Psychology'
  | 'Advanced Trading Concepts';

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'Trading Analysis',
  'Cryptocurrency Education',
  'AI Technology',
  'Trading Bot Demonstrations',
  'Market Psychology',
  'Advanced Trading Concepts',
];

export type AnimationIntensity = 'subtle' | 'balanced' | 'cinematic';
export type AnimationSpeed = 'slow' | 'normal' | 'dynamic';
export type WebsiteBackgroundMode = 'original' | 'real' | 'dark' | 'multicolor' | 'video';

export interface SectionVisualTheme {
  backgroundColor: string;
  gradientTo: string;
  accentColor: string;
}

export interface SocialDisplayConfig {
  animateIcons: boolean;
  animateNames: boolean;
  showLabels: boolean;
  cardStyle: 'multicolor-glow' | 'glass-minimal' | 'bordered-tile';
}

export interface DesignThemeConfig {
  backgroundMode?: WebsiteBackgroundMode;
  primaryColor: string;
  accentColor: string;
  skyBlueColor: string;
  secondaryGlowColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  displayFont: 'Outfit' | 'Plus Jakarta Sans' | 'Manrope' | 'Urbanist' | 'Bricolage Grotesque';
  bodyFont: 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope' | 'Public Sans';
  fontSizeScale: 'compact' | 'standard' | 'large';
  buttonStyle: 'solid' | 'gradient' | 'outline';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  sectionSpacing: 'compact' | 'standard' | 'airy';
  animations: {
    enabled: boolean;
    hero3d: boolean;
    floatingCoins: boolean;
    candlestickWaves: boolean;
    scrollReveals: boolean;
    hoverLift: boolean;
    sectionBackdrops: boolean;
    socialFloat: boolean;
    intensity: AnimationIntensity;
    speed: AnimationSpeed;
  };
  sectionThemes: {
    hero: SectionVisualTheme;
    ecosystem: SectionVisualTheme;
    'live-market': SectionVisualTheme;
    intelligence: SectionVisualTheme;
    videos: SectionVisualTheme;
    social: SectionVisualTheme;
    footer: SectionVisualTheme;
  };
  socialConfig: SocialDisplayConfig;
}

export type HomepageSectionId =
  | 'hero'
  | 'announcements'
  | 'ecosystem'
  | 'live-market'
  | 'intelligence'
  | 'videos'
  | 'social';

export interface HomepageSectionConfig {
  id: HomepageSectionId;
  label: string;
  visible: boolean;
}

export interface HomepageLayoutConfig {
  sections: HomepageSectionConfig[];
}

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  visible: boolean;
}

export interface NavigationConfig {
  items: NavItemConfig[];
  primaryActionLabel: string;
  primaryActionPath: string;
}

export interface FooterConfig {
  tagline: string;
  copyrightText: string;
  showReducedMotionToggle: boolean;
}

export interface SignalsAppConfig {
  title: string;
  subtitle: string;
  description: string;
  androidApkUrl: string;
  iosAppUrl: string;
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  screenshots: string[];
  comingSoon: boolean;
  apkEnabled: boolean;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  apkFilename: string;
  apkFileSize: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  canonicalSlug: string;
  features: string[];
  installSteps: string[];
}

export interface TradingBotConfig {
  title: string;
  subtitle: string;
  description: string;
  riskNotice: string;
  androidUrl: string;
  iosUrl: string;
  webAppUrl: string;
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  screenshots: string[];
  comingSoon: boolean;
  apkEnabled: boolean;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  apkFilename: string;
  apkFileSize: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  canonicalSlug: string;
  capabilities: string[];
  installSteps: string[];
}

export interface AcademyCourse {
  id: string;
  title: string;
  level: string;
  duration: string;
  summary: string;
  topics: string[];
}

export interface AcademyConfig {
  title: string;
  subtitle: string;
  description: string;
  platformUrl: string;
  appUrl: string;
  androidApkUrl: string;
  iosAppUrl: string;
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  screenshots: string[];
  comingSoon: boolean;
  apkEnabled: boolean;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  apkFilename: string;
  apkFileSize: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  canonicalSlug: string;
  features: string[];
  installSteps: string[];
  courses: AcademyCourse[];
}

export interface RoseAiStudioAppConfig {
  title: string;
  subtitle: string;
  description: string;
  androidApkUrl: string;
  iosAppUrl: string;
  webAppUrl: string;
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  screenshots: string[];
  comingSoon: boolean;
  apkEnabled: boolean;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  apkFilename: string;
  apkFileSize: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  canonicalSlug: string;
  features: string[];
  installSteps: string[];
}

export interface RoseAiBusinessAppConfig {
  title: string;
  subtitle: string;
  description: string;
  androidApkUrl: string;
  iosAppUrl: string;
  webAppUrl: string;
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  screenshots: string[];
  comingSoon: boolean;
  apkEnabled: boolean;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  apkFilename: string;
  apkFileSize: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  canonicalSlug: string;
  features: string[];
  installSteps: string[];
}

export interface LiveMarketConfig {
  enabled: boolean;
  heading: string;
  subheading: string;
  defaultTradingViewSymbol: string;
  featuredCoins: string[];
  defaultExchange?: 'binance' | 'bybit' | 'okx' | 'mexc';
  defaultInterval?: '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '12h' | '1d' | '1w' | '1M' | '1Y';
  defaultChartEngine?: 'pro' | 'tradingview';
  defaultIndicators?: Array<'fvg' | 'normalFvg' | 'liquidity' | 'volume' | 'vsa' | 'priceAction'>;
  enableOrderBookLiquidity?: boolean;
  staleWarningSeconds?: number;
  chartHeightPx?: number;
  enableChartFullscreen?: boolean;
  cryptoBubblesEnabled?: boolean;
  cryptoBubblesVisible?: boolean;
  cryptoBubblesCount?: number;
  cryptoBubblesSizeBy?: 'volume' | 'marketCap';
  rsiHeatmapEnabled?: boolean;
  rsiHeatmapVisible?: boolean;
  rsiPeriod?: number;
  rsiOverbought?: number;
  rsiOversold?: number;
  rsiDefaultTimeframe?: '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '12h' | '1d' | '1w' | '1M' | '1Y';
  rsiAvailableTimeframes?: Array<'1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '12h' | '1d' | '1w' | '1M' | '1Y'>;
  rsiCoinCount?: number;
  panelsLayout?: 'side-by-side' | 'swapped-side-by-side' | 'stacked';
  panelsRefreshSeconds?: number;
}

export interface AiTechConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  description: string;
  backgroundVideoUrl: string;
  showcaseImageUrl: string;
  aiAssistantEnabled: boolean;
}

export interface AboutConfig {
  headline: string;
  mission: string;
  vision: string;
  philosophy: string;
  technologySummary: string;
  communitySummary: string;
}

export interface SocialLinksConfig {
  telegram: string;
  discord: string;
  youtube: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  twitter: string;
  whatsapp: string;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  keywords: string;
  ogImageUrl: string;
  googleAnalyticsId: string;
}

export interface ContactConfig {
  supportEmail: string;
  businessEmail: string;
  regionLabel: string;
  responseTime: string;
}

export interface LegalConfig {
  privacyPolicy: string;
  termsAndConditions: string;
  riskDisclaimer: string;
}

export interface PublishSettingsConfig {
  sitePublished: boolean;
  showSignalsApp: boolean;
  showTradingBot: boolean;
  showAcademy: boolean;
  showRoseAiStudio: boolean;
  showRoseAiBusiness: boolean;
  showLiveMarket: boolean;
  showIntelligence: boolean;
  showVideos: boolean;
  showAnnouncements: boolean;
}

export type HeroVideoSourceType = 'webgl-scene' | 'video';

export interface HeroVideoItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  sourceType: HeroVideoSourceType;
  videoUrl: string;
  posterUrl: string;
  enabled: boolean;
  order: number;
}

export interface HeroVideoSettings {
  randomizeOnVisit: boolean;
  avoidImmediateRepeat: boolean;
  selectedVideoId: string;
  packVersion?: number;
}

export interface RoseAiFaqItem {
  question: string;
  answer: string;
}

export interface RoseAiConfig {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
  systemInstructions: string;
  knowledgeSummary: string;
  faqs: RoseAiFaqItem[];
}

export interface BackgroundMusicConfig {
  enabled: boolean;
  audioUrl: string;
  trackTitle: string;
  defaultVolume: number;
  defaultEnabled: boolean;
  fadeInMs: number;
  fadeOutMs: number;
}

export interface WhatsAppSupportConfig {
  enabled: boolean;
  countryCode: string;
  phoneNumber: string;
  welcomeMessage: string;
}

export interface DataViewModulesConfig {
  candlestickChart: boolean;
  orderFlow: boolean;
  liquidityHeatmap: boolean;
  whaleOrders: boolean;
  footprintChart: boolean;
  cvdPanel: boolean;
  marketActivity: boolean;
}

export interface DataViewConfig {
  enabled: boolean;
  accessMode: 'public' | 'members' | 'admin-only';
  allowedEmails: string[];
  modules: DataViewModulesConfig;
  defaultSymbol: string;
  defaultExchange: 'combined' | 'binance' | 'bybit' | 'okx' | 'mexc' | 'bitget';
  defaultTimeframe: '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';
  whaleThresholdUsd: number;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  heroSubtitle: string;
  heroVideoUrl: string;
  heroBannerUrl: string;
  heroVideos: HeroVideoItem[];
  heroVideoSettings: HeroVideoSettings;
  logoUrl: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  designTheme: DesignThemeConfig;
  homepageLayout: HomepageLayoutConfig;
  navigation: NavigationConfig;
  footer: FooterConfig;
  signalsApp: SignalsAppConfig;
  tradingBot: TradingBotConfig;
  academy: AcademyConfig;
  roseAiStudio: RoseAiStudioAppConfig;
  roseAiBusiness: RoseAiBusinessAppConfig;
  liveMarket: LiveMarketConfig;
  aiTech: AiTechConfig;
  about: AboutConfig;
  socialLinks: SocialLinksConfig;
  seo: SeoConfig;
  contact: ContactConfig;
  legal: LegalConfig;
  publishSettings: PublishSettingsConfig;
  roseAi?: RoseAiConfig;
  backgroundMusic?: BackgroundMusicConfig;
  whatsappSupport?: WhatsAppSupportConfig;
  dataView?: DataViewConfig;
  customApps?: import('../utils/appCatalog').DynamicCustomApp[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export type PageSectionType = 'hero' | 'content' | 'media' | 'features' | 'video' | 'cta';

export interface CustomPageSection {
  id: string;
  type: PageSectionType;
  heading: string;
  subheading: string;
  body: string;
  mediaUrl: string;
  buttonLabel: string;
  buttonUrl: string;
  backgroundColor: string;
}

export interface CustomPageItem {
  id: string;
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  backgroundColor: string;
  sections: CustomPageSection[];
  isPublished: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RevisionItem {
  id: string;
  label: string;
  snapshot: SiteConfig;
  createdBy: string;
  createdByEmail: string;
  createdAt?: unknown;
}

export interface AuditLogItem {
  id: string;
  action: string;
  target: string;
  details: string;
  actorUid: string;
  actorEmail: string;
  createdAt?: unknown;
}

export interface AppDownloadStat {
  appId: 'signals' | 'trading-bot' | 'academy' | 'rose-ai-studio' | 'rose-ai-business';
  clicks: number;
  updatedAt?: unknown;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  category: VideoCategory;
  thumbnailUrl: string;
  videoUrl: string;
  youtubeId: string;
  duration: string;
  isPublished: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: string;
  isPublished: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt?: unknown;
}

export interface MediaAssetItem {
  id: string;
  name: string;
  url: string;
  filename: string;
  mediaType: 'image' | 'video' | 'apk' | 'audio';
  folder: string;
  size: number;
  uploadedBy: string;
  createdAt?: unknown;
}

export interface AnalyticsDay {
  dateKey: string;
  totalViews: number;
  routes: Record<string, number>;
  updatedAt?: unknown;
}

export const GENERATED_ASSETS = {
  heroVault: '/assets/images/hero_crypto_vault_1794703794245.jpg',
  animatedProOg: '/assets/images/animated_pro_og_preview.jpg',
  signalsShowcase: '/assets/images/signals_app_showcase_1794703795157.jpg',
  tradingBotCore: '/assets/images/trading_bot_core_1794703796115.jpg',
  academyHub: '/assets/images/academy_mastery_hub_1794703796094.jpg',
  aiNeuralMatrix: '/assets/images/ai_neural_matrix_1794703795909.jpg',
  roseAiStudioRobot: '/assets/images/rose_ai_studio_cover_1798043761404.jpg',
  roseAiBusinessRobot: '/assets/images/rose_ai_business_cover_1798043764873.jpg',
};

export const DEFAULT_HERO_VIDEOS: HeroVideoItem[] = [
  {
    id: 'hero-bot-gold-hologram',
    title: 'Golden Studio AI Trading Bot & Floating Hologram Chart',
    subtitle: 'Autonomous AI agent analyzing live BTC/USDT candlesticks, volume profile, and FVG liquidity on a curved golden hologram wall.',
    category: 'Trading Bot Demonstrations',
    sourceType: 'video',
    videoUrl: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    posterUrl: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    enabled: true,
    order: 0,
  },
  {
    id: 'hero-bot-cyan-terminal',
    title: 'Crypto Trading Bot — Live Candlesticks & Order Flow Desk',
    subtitle: 'High-contrast cyan & warm amber studio bot executing live BTC/USDT perpetual & spot order flow telemetry.',
    category: 'Trading Bot Demonstrations',
    sourceType: 'video',
    videoUrl: '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4',
    posterUrl: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
    enabled: true,
    order: 1,
  },
  {
    id: 'hero-bot-cobalt-wall',
    title: 'AI Trading Bot Touch HUD — Neural Signal & Sentiment Wall',
    subtitle: 'Cobalt-blue holographic command wall displaying live candlesticks, Buy recommendation, Market Sentiment, and touch wave ripple.',
    category: 'AI & Futuristic Technology',
    sourceType: 'video',
    videoUrl: '/videos/hero/03-ai-bot-cobalt-neural-wall.mp4',
    posterUrl: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    enabled: true,
    order: 2,
  },
  {
    id: 'hero-bot-amber-night',
    title: 'Amber-Eye Neural Execution Bot — Multi-Asset Feed',
    subtitle: 'Cyber night desk bot tracking 14 live crypto pairs alongside active green/crimson candlestick momentum.',
    category: 'Cryptocurrency Trading',
    sourceType: 'video',
    videoUrl: '/videos/hero/04-ai-bot-amber-eyes-night-desk.mp4',
    posterUrl: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    enabled: true,
    order: 3,
  },
  {
    id: 'hero-bot-quantum-emerald',
    title: 'Rose Quantum Bot — FVG Auto-Execution & 3D Bitcoin Core',
    subtitle: 'Emerald-violet futuristic trading bridge with live FVG detection, multi-exchange rates, and orbital 3D Bitcoin emblem.',
    category: 'Advanced Trading Systems',
    sourceType: 'video',
    videoUrl: '/videos/hero/05-ai-bot-quantum-emerald-command.mp4',
    posterUrl: '/videos/hero/posters/05-ai-bot-quantum-emerald-command.jpg',
    enabled: true,
    order: 4,
  },
  {
    id: 'hero-cyberpunk-bitcoin-vault',
    title: 'Cyberpunk Bitcoin Vault — Trade With Rose Gold Edition',
    subtitle: 'Immersive 3D cyberpunk vault door opening with glowing Bitcoin symbol, golden animated Trade With Rose insignia, and floating AI neural intelligence.',
    category: 'Trading Bot Demonstrations',
    sourceType: 'video',
    videoUrl: '/videos/hero/06-cyberpunk-bitcoin-vault.mp4',
    posterUrl: '/videos/hero/posters/06-cyberpunk-bitcoin-vault.jpg',
    enabled: true,
    order: 5,
  },
];

export const DEFAULT_HERO_VIDEO_SETTINGS: HeroVideoSettings = {
  randomizeOnVisit: true,
  avoidImmediateRepeat: true,
  selectedVideoId: 'hero-bot-gold-hologram',
  packVersion: 5,
};

export const DEFAULT_BACKGROUND_MUSIC: BackgroundMusicConfig = {
  enabled: true,
  audioUrl: '/audio/futuristic-ambient.mp3',
  trackTitle: 'Quantum Horizon (Ambient)',
  defaultVolume: 0.22,
  defaultEnabled: true,
  fadeInMs: 1400,
  fadeOutMs: 800,
};

export const DEFAULT_WHATSAPP_SUPPORT: WhatsAppSupportConfig = {
  enabled: true,
  countryCode: '+92',
  phoneNumber: '',
  welcomeMessage: 'Hello! Welcome to Trade with Rose. I need assistance. Can you help me?',
};

export const DEFAULT_DATA_VIEW_CONFIG: DataViewConfig = {
  enabled: true,
  accessMode: 'public',
  allowedEmails: [],
  modules: {
    candlestickChart: true,
    orderFlow: true,
    liquidityHeatmap: true,
    whaleOrders: true,
    footprintChart: true,
    cvdPanel: true,
    marketActivity: true,
  },
  defaultSymbol: 'BTCUSDT',
  defaultExchange: 'combined',
  defaultTimeframe: '1m',
  whaleThresholdUsd: 100000,
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'TRADE WITH ROSE',
  tagline: 'THE FUTURE OF INTELLIGENT CRYPTO TRADING',
  heroSubtitle:
    'An international cryptocurrency technology ecosystem uniting institutional-grade signals, disciplined automation, structured market education, and live market intelligence.',
  heroVideoUrl: '',
  heroBannerUrl: GENERATED_ASSETS.heroVault,
  heroVideos: DEFAULT_HERO_VIDEOS,
  heroVideoSettings: DEFAULT_HERO_VIDEO_SETTINGS,
  logoUrl: '',
  primaryCtaLabel: 'Explore Our Ecosystem',
  secondaryCtaLabel: 'Explore Live Market',
  designTheme: {
    backgroundMode: 'real',
    primaryColor: '#2563EB',
    accentColor: '#06B6D4',
    skyBlueColor: '#38BDF8',
    secondaryGlowColor: '#7C3AED',
    backgroundColor: '#030712',
    surfaceColor: '#0A1328',
    textColor: '#F1F5F9',
    displayFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    fontSizeScale: 'standard',
    buttonStyle: 'gradient',
    borderRadius: 'rounded',
    sectionSpacing: 'standard',
    animations: {
      enabled: true,
      hero3d: true,
      floatingCoins: true,
      candlestickWaves: true,
      scrollReveals: true,
      hoverLift: true,
      sectionBackdrops: true,
      socialFloat: true,
      intensity: 'balanced',
      speed: 'normal',
    },
    sectionThemes: {
      hero: { backgroundColor: '#02040A', gradientTo: '#08142E', accentColor: '#38BDF8' },
      ecosystem: { backgroundColor: '#040B1D', gradientTo: '#0A1A3F', accentColor: '#2563EB' },
      'live-market': { backgroundColor: '#020612', gradientTo: '#081833', accentColor: '#06B6D4' },
      intelligence: { backgroundColor: '#030510', gradientTo: '#140F2E', accentColor: '#7C3AED' },
      videos: { backgroundColor: '#050D22', gradientTo: '#091A3B', accentColor: '#38BDF8' },
      social: { backgroundColor: '#02050F', gradientTo: '#0B1633', accentColor: '#06B6D4' },
      footer: { backgroundColor: '#010309', gradientTo: '#061129', accentColor: '#38BDF8' },
    },
    socialConfig: {
      animateIcons: true,
      animateNames: true,
      showLabels: true,
      cardStyle: 'multicolor-glow',
    },
  },
  homepageLayout: {
    sections: [
      { id: 'hero', label: 'Cinematic 3D Hero', visible: true },
      { id: 'announcements', label: 'Announcements Ticker', visible: true },
      { id: 'ecosystem', label: 'Three Integrated Pillars', visible: true },
      { id: 'live-market', label: 'Live Market Snapshot', visible: true },
      { id: 'intelligence', label: 'Trading Intelligence & AI Studio', visible: true },
      { id: 'videos', label: 'Cinematic Video Gallery', visible: true },
      { id: 'social', label: 'Global Community Hub', visible: true },
    ],
  },
  navigation: {
    items: [
      { id: 'home', label: 'Home', path: '/', visible: true },
      { id: 'deepmap', label: 'DeepMap', path: '/deepmap', visible: true },
      { id: 'data-view', label: 'DATA VIEW', path: '/data-view', visible: true },
      { id: 'market', label: 'Live Market', path: '/market', visible: true },
      { id: 'intelligence', label: 'Intelligence', path: '/intelligence', visible: true },
      { id: 'videos', label: 'Videos', path: '/videos', visible: true },
      { id: 'about', label: 'About', path: '/about', visible: true },
    ],
    primaryActionLabel: 'Community',
    primaryActionPath: '/community',
  },
  footer: {
    tagline:
      'Understand the market. Embrace the future. An international cryptocurrency technology and education ecosystem.',
    copyrightText: 'TRADE WITH ROSE',
    showReducedMotionToggle: true,
  },
  signalsApp: {
    title: 'Trade With Rose Signals App',
    subtitle: 'Structured Market Setups Delivered in Real Time',
    description:
      'Receive clearly framed cryptocurrency trade setups with entry zones, invalidation stop-loss levels, multi-target take-profit zones, and market structure rationale directly on your mobile device.',
    androidApkUrl: 'https://github.com/niqashrose/rose-ai-signal/releases/download/v1.0.0/app-release.apk',
    iosAppUrl: '',
    demoVideoUrl: '',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.signalsShowcase,
    screenshots: [GENERATED_ASSETS.signalsShowcase, GENERATED_ASSETS.heroVault],
    comingSoon: false,
    apkEnabled: true,
    version: '1.0.0',
    releaseDate: '2026-11-14',
    releaseNotes: 'Initial mobile signal delivery architecture with multi-timeframe setups and invalidation alerts.',
    minAndroidVersion: 'Android 9.0 (API 28)+',
    apkFilename: 'app-release.apk',
    apkFileSize: '',
    socialTitle: 'Trade With Rose Signals App — Official Mobile Download',
    socialDescription:
      'Structured cryptocurrency trade setups with entry zones, invalidation stop-loss levels, and take-profit targets on Android & iOS.',
    socialImageUrl: GENERATED_ASSETS.signalsShowcase,
    canonicalSlug: '/apps/signals',
    features: [
      'Multi-timeframe market structure & liquidity sweep alerts',
      'Defined entry zones, stop-loss invalidation, and staged take-profit targets',
      'Spot and perpetual futures coverage across major liquid pairs',
      'Risk-to-reward ratio breakdown and invalidation commentary on every setup',
      'Instant push notifications with zero chart clutter on mobile',
    ],
    installSteps: [
      'Download the official Trade With Rose Signals APK exclusively from this verified page.',
      'When prompted on Android, permit installation from your browser or file manager in device security settings.',
      'Verify the publisher signature, open the app, and configure your preferred trading pairs and alert risk tiers.',
    ],
  },
  tradingBot: {
    title: 'Trade With Rose Trading Bot',
    subtitle: 'Rule-Based Execution Architecture with Strict Risk Controls',
    description:
      'Designed to remove emotional hesitation through transparent, user-configured execution rules, exchange API key scoping without withdrawal rights, and automated position-sizing guardrails.',
    riskNotice:
      'Cryptocurrency markets involve substantial volatility and risk of capital loss. Automated trading tools execute predefined user parameters and never guarantee profits or eliminate drawdown.',
    androidUrl: '',
    iosUrl: '',
    webAppUrl: '',
    demoVideoUrl: '',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.tradingBotCore,
    screenshots: [GENERATED_ASSETS.tradingBotCore, GENERATED_ASSETS.aiNeuralMatrix],
    comingSoon: true,
    apkEnabled: true,
    version: '1.0.0',
    releaseDate: '2026-11-14',
    releaseNotes: 'Non-custodial API execution engine with configurable daily drawdown circuit breaker.',
    minAndroidVersion: 'Android 10.0 (API 29)+',
    apkFilename: 'trade-with-rose-bot.apk',
    apkFileSize: '',
    socialTitle: 'Trade With Rose Trading Bot — Algorithmic Crypto Automation',
    socialDescription:
      'Rule-based cryptocurrency trading automation with non-custodial exchange API keys and automated drawdown guardrails.',
    socialImageUrl: GENERATED_ASSETS.tradingBotCore,
    canonicalSlug: '/apps/trading-bot',
    capabilities: [
      'User-defined stop-loss, trailing protection, and maximum daily drawdown limits',
      'Non-custodial API architecture — funds remain in your own exchange account',
      'Configurable volatility filters and liquidity-aware order placement',
      'Full execution telemetry and pause/kill-switch control from mobile or desktop',
    ],
    installSteps: [
      'Download the official Trade With Rose Trading Bot companion app or launch the verified web console.',
      'Create a read-and-trade-only exchange API key with withdrawal permissions disabled.',
      'Configure your maximum daily drawdown circuit breaker and position-sizing limits before enabling execution.',
    ],
  },
  academy: {
    title: 'Trade With Rose Academy',
    subtitle: 'Understand the Market Before You Risk Capital',
    description:
      'A structured curriculum built for aspiring and intermediate cryptocurrency traders seeking clarity on price delivery, institutional liquidity, order flow concepts, and disciplined risk management.',
    platformUrl: '',
    appUrl: '',
    androidApkUrl: 'https://github.com/niqashrose/rose-ai-signal/releases/download/v1.0.0/app-release.apk',
    iosAppUrl: '',
    demoVideoUrl: '',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.academyHub,
    screenshots: [GENERATED_ASSETS.academyHub, GENERATED_ASSETS.signalsShowcase],
    comingSoon: false,
    apkEnabled: true,
    version: '1.0.0',
    releaseDate: '2026-11-14',
    releaseNotes: 'Structured video modules covering Market Structure, Liquidity Sweeps, FVG, Order Blocks, and Risk Math.',
    minAndroidVersion: 'Android 9.0 (API 28)+',
    apkFilename: 'app-release.apk',
    apkFileSize: '',
    socialTitle: 'Trade With Rose Academy — Institutional Crypto Education App',
    socialDescription:
      'Learn crypto market structure, liquidity analysis, Fair Value Gaps, Order Blocks, and disciplined risk management.',
    socialImageUrl: GENERATED_ASSETS.academyHub,
    canonicalSlug: '/apps/academy',
    features: [
      'Beginner-to-advanced curriculum covering price delivery and liquidity pools',
      'High-definition video lectures with real chart case studies',
      'Fair Value Gap (FVG) & Order Block mitigation playbooks',
      'Interactive risk-to-reward and position sizing frameworks',
    ],
    installSteps: [
      'Download the official Trade With Rose Academy mobile APK or access the web curriculum portal.',
      'Sign in to sync your module progress across smartphone and desktop.',
      'Start with Module 01: Beginner Crypto Foundations before advancing to Liquidity & FVG tracks.',
    ],
    courses: [
      {
        id: 'beginner-foundations',
        title: '01. Beginner Crypto Foundations',
        level: 'Foundations',
        duration: '6 Modules',
        summary: 'Blockchain mechanics, spot vs derivatives, exchange order types, custody hygiene, and reading candlestick charts.',
        topics: ['Spot & Perpetual Mechanics', 'Order Book Basics', 'Exchange Security', 'Candlestick Anatomy'],
      },
      {
        id: 'market-structure',
        title: '02. Market Structure & Trend Delivery',
        level: 'Core Technical',
        duration: '8 Modules',
        summary: 'Identifying swing highs/lows, Break of Structure (BOS), Change of Character (CHoCH), and multi-timeframe alignment.',
        topics: ['HTF Bias Mapping', 'BOS & CHoCH', 'Internal vs External Range', 'Trend Continuation'],
      },
      {
        id: 'liquidity-fvg-ob',
        title: '03. Liquidity, Fair Value Gaps & Order Blocks',
        level: 'Advanced',
        duration: '10 Modules',
        summary: 'Understanding buy-side and sell-side liquidity pools, stop runs, FVG imbalances, and institutional order block mitigation.',
        topics: ['Liquidity Pools & Sweeps', 'Fair Value Gaps (FVG)', 'Bullish & Bearish Order Blocks', 'Mitigation Logic'],
      },
      {
        id: 'risk-psychology',
        title: '04. Risk Management & Trading Psychology',
        level: 'Essential Mastery',
        duration: '7 Modules',
        summary: 'Fixed fractional sizing, R-multiple expectancy, drawdown recovery math, journaling, and emotional discipline.',
        topics: ['Position Sizing Math', 'Drawdown Control', 'Expectancy & Win-Rate', 'Execution Journaling'],
      },
    ],
  },
  roseAiStudio: {
    title: 'Rose AI Studio',
    subtitle: 'Your All-in-One AI Creation & Model Studio',
    description:
      'Generate cinema-grade AI videos, photorealistic visuals, custom voice and music tracks, and animated digital characters inside a unified studio workspace where you train, save, and reuse your own AI models.',
    androidApkUrl: '',
    iosAppUrl: '',
    webAppUrl: '',
    demoVideoUrl: '',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.roseAiStudioRobot,
    screenshots: [GENERATED_ASSETS.roseAiStudioRobot, GENERATED_ASSETS.aiNeuralMatrix],
    comingSoon: true,
    apkEnabled: true,
    version: '1.0.0',
    releaseDate: '2026-12-18',
    releaseNotes:
      'Unified multimodal studio featuring AI video, image, voice, music synthesis, custom character animation, and reusable saved model pipelines.',
    minAndroidVersion: 'Android 10.0 (API 29)+',
    apkFilename: 'rose-ai-studio.apk',
    apkFileSize: '',
    socialTitle: 'Rose AI Studio — Your All-in-One AI Creation & Model Studio',
    socialDescription:
      'Create AI video, images, voice and music, train character & animation models, and save reusable AI models with Rose AI Studio.',
    socialImageUrl: GENERATED_ASSETS.roseAiStudioRobot,
    canonicalSlug: '/apps/rose-ai-studio',
    features: [
      'AI Video Generation',
      'AI Image Generation',
      'AI Voice and Music Studio',
      'AI Voice Models',
      'Character and Animation Models',
      'AI Model Training and Management',
      'Save and Reuse AI Models',
    ],
    installSteps: [
      'Download the verified Rose AI Studio APK package directly from this official page once published.',
      'Enable installation from trusted device sources when prompted on Android.',
      'Sign in to access your saved voice, character, and visual models across studio sessions.',
    ],
  },
  roseAiBusiness: {
    title: 'Rose AI Business Manager',
    subtitle: 'Your Intelligent AI Business Assistant',
    description:
      'Unify Facebook, Instagram, WhatsApp Business, TikTok, and Discord inside a single AI operations command center with intelligent customer support, automated post creation, live analytics, and owner approval controls.',
    androidApkUrl: '',
    iosAppUrl: '',
    webAppUrl: '',
    demoVideoUrl: '',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.roseAiBusinessRobot,
    screenshots: [GENERATED_ASSETS.roseAiBusinessRobot, GENERATED_ASSETS.heroVault],
    comingSoon: true,
    apkEnabled: true,
    version: '1.0.0',
    releaseDate: '2026-12-18',
    releaseNotes:
      'Omnichannel social inbox with AI customer replies, multi-platform content scheduling, business analytics, and strict owner approval gates.',
    minAndroidVersion: 'Android 10.0 (API 29)+',
    apkFilename: 'rose-ai-business-manager.apk',
    apkFileSize: '',
    socialTitle: 'Rose AI Business Manager — Your Intelligent AI Business Assistant',
    socialDescription:
      'Manage Facebook, Instagram, WhatsApp Business, TikTok & Discord with AI customer replies, unified inbox, analytics, and owner approval workflows.',
    socialImageUrl: GENERATED_ASSETS.roseAiBusinessRobot,
    canonicalSlug: '/apps/rose-ai-business',
    features: [
      'Facebook and Instagram Management',
      'WhatsApp Business',
      'TikTok and Discord Integration',
      'Unified Inbox',
      'AI Customer Support and Replies',
      'Comments and Message Management',
      'AI Content and Post Creation',
      'Business Analytics',
      'Owner Approval and Automation Controls',
    ],
    installSteps: [
      'Download the official Rose AI Business Manager APK from this verified page once released.',
      'Authorize your social and messaging channels securely via official platform tokens.',
      'Configure owner approval thresholds before activating automated customer replies and publishing.',
    ],
  },
  liveMarket: {
    enabled: true,
    heading: 'Live Cryptocurrency Market',
    subheading:
      'True millisecond exchange WebSocket trade streams, Spot & USDT Perpetual separation, and custom institutional chart indicators.',
    defaultTradingViewSymbol: 'BINANCE:BTCUSDT',
    featuredCoins: ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'AVAX', 'LINK'],
    defaultExchange: 'binance',
    defaultInterval: '15m',
    defaultChartEngine: 'pro',
    defaultIndicators: ['fvg'],
    enableOrderBookLiquidity: false,
    staleWarningSeconds: 18,
    chartHeightPx: 1560,
    enableChartFullscreen: true,
    cryptoBubblesEnabled: true,
    cryptoBubblesVisible: true,
    cryptoBubblesCount: 220,
    cryptoBubblesSizeBy: 'volume',
    rsiHeatmapEnabled: true,
    rsiHeatmapVisible: true,
    rsiPeriod: 14,
    rsiOverbought: 70,
    rsiOversold: 30,
    rsiDefaultTimeframe: '1h',
    rsiAvailableTimeframes: ['5m', '15m', '1h', '4h', '1d'],
    rsiCoinCount: 28,
    panelsLayout: 'side-by-side',
    panelsRefreshSeconds: 20,
  },
  aiTech: {
    enabled: true,
    title: 'AI & Future Trading Intelligence',
    subtitle: 'Deep Reasoning Meets Quantitative Market Structure',
    description:
      'Explore how multi-step reasoning models, neural pattern telemetry, and automated liquidity mapping help traders study market regimes objectively without hype or guesswork.',
    backgroundVideoUrl: '',
    showcaseImageUrl: GENERATED_ASSETS.aiNeuralMatrix,
    aiAssistantEnabled: true,
  },
  about: {
    headline: 'Built for Clarity in Volatile Digital Markets',
    mission:
      'To replace noise, emotional guesswork, and unverified hype with disciplined education, transparent market tools, and intelligent technology.',
    vision:
      'An international cryptocurrency ecosystem where traders worldwide understand market liquidity, manage risk rigorously, and embrace next-generation financial software.',
    philosophy:
      'Markets move from liquidity to liquidity. Consistency comes not from predicting every candle, but from strict invalidation, asymmetric risk-to-reward, and patient execution.',
    technologySummary:
      'From low-latency signal delivery and non-custodial bot guardrails to interactive market-structure visualizations and AI-assisted study tools, every Trade With Rose product prioritizes transparency.',
    communitySummary:
      'Connect with disciplined traders across regions through our verified Telegram, Discord, YouTube, and social channels.',
  },
  socialLinks: {
    telegram: '',
    discord: '',
    youtube: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    twitter: '',
    whatsapp: '',
  },
  seo: {
    siteTitle: 'Trade With Rose — The Future of Intelligent Crypto Trading',
    metaDescription:
      'Explore Trade With Rose: cryptocurrency trading signals, automation technology, educational academy, live market charts, and AI-powered market structure intelligence.',
    keywords: 'crypto trading, bitcoin signals, ethereum analysis, trading academy, trading bot, market structure, FVG, liquidity',
    ogImageUrl: GENERATED_ASSETS.animatedProOg,
    googleAnalyticsId: '',
  },
  contact: {
    supportEmail: 'support@tradewithrose.com',
    businessEmail: 'partnerships@tradewithrose.com',
    regionLabel: 'International Digital Operations',
    responseTime: 'Typically within 24 business hours',
  },
  legal: {
    privacyPolicy:
      'Trade With Rose collects only the information you voluntarily submit via contact inquiries or administrator authentication. Public market pages operate without selling personal visitor data. Google Analytics or aggregate route counters may be used strictly to understand website traffic and improve platform reliability.',
    termsAndConditions:
      'All tools, educational modules, market visualizations, and AI concept analyses provided by Trade With Rose are strictly for informational and educational purposes. By accessing this platform, you agree that you are solely responsible for your own trading decisions, exchange API permissions, and compliance with local regulations.',
    riskDisclaimer:
      'Trading cryptocurrencies, spot assets, and leveraged derivatives carries a high level of risk and may not be suitable for all investors. Past performance, educational simulations, and technical setups are not indicative of future results. Never trade with capital you cannot afford to lose.',
  },
  publishSettings: {
    sitePublished: true,
    showSignalsApp: true,
    showTradingBot: true,
    showAcademy: true,
    showRoseAiStudio: true,
    showRoseAiBusiness: true,
    showLiveMarket: true,
    showIntelligence: true,
    showVideos: true,
    showAnnouncements: true,
  },
  roseAi: {
    enabled: true,
    assistantName: 'ROSE AI ASSISTANT',
    welcomeMessage:
      "Hello! Welcome to our website. I'm Rose AI, your personal assistant. How can I help you today?",
    systemInstructions:
      'Be warm, clear, concise, and helpful. Automatically match the visitor language (English or Urdu). Only share verified Trade With Rose website information and never invent prices, guarantees, or unverified features.',
    knowledgeSummary:
      'Trade With Rose unites the Signals App, non-custodial Trading Bot, Structured Academy, Live Multi-Exchange Market Terminal, Trading Intelligence & AI Studio, and Educational Video Library.',
    faqs: [
      {
        question: 'What does Trade With Rose offer?',
        answer:
          'Trade With Rose provides three core pillars—Signals App, Trading Bot, and Academy—alongside a real-time Live Market Terminal, Trading Intelligence Studio, Video Library, and Community Hub.',
      },
      {
        question: 'Does the Trading Bot hold my funds?',
        answer:
          'No. The Trade With Rose Trading Bot uses non-custodial exchange API keys with withdrawal permissions disabled, so your funds stay in your own exchange account.',
      },
      {
        question: 'Which exchanges are supported on the Live Market page?',
        answer:
          'The Live Market terminal tracks separated Spot and USDT Perpetual Futures markets across Binance, Bybit, OKX, and MEXC, including an ALL mode that auto-selects the originating exchange.',
      },
      {
        question: 'How can I contact support or partnerships?',
        answer:
          'You can submit an inquiry directly on the Contact page (/contact) or email support@tradewithrose.com (partnerships: partnerships@tradewithrose.com). Typical response time is within 24 business hours.',
      },
    ],
  },
  backgroundMusic: DEFAULT_BACKGROUND_MUSIC,
  whatsappSupport: DEFAULT_WHATSAPP_SUPPORT,
  dataView: DEFAULT_DATA_VIEW_CONFIG,
};

export const DEFAULT_VIDEOS: Omit<VideoItem, 'id'>[] = [
  {
    title: 'Mastering Liquidity Sweeps & Institutional Stop Hunts',
    description:
      'A visual breakdown of how equal highs and equal lows attract resting liquidity before directional market expansion.',
    category: 'Advanced Trading Concepts',
    thumbnailUrl: GENERATED_ASSETS.academyHub,
    videoUrl: '',
    youtubeId: '',
    duration: '14:20',
    isPublished: true,
    authorUid: 'system',
  },
  {
    title: 'Bitcoin & Ethereum Multi-Timeframe Structure Framework',
    description:
      'How to align weekly, daily, and 4-hour market structure to avoid counter-trend traps during high volatility.',
    category: 'Trading Analysis',
    thumbnailUrl: GENERATED_ASSETS.heroVault,
    videoUrl: '',
    youtubeId: '',
    duration: '11:45',
    isPublished: true,
    authorUid: 'system',
  },
  {
    title: 'Inside Deep-Thinking AI Market Structure Analysis',
    description:
      'Exploring how modern reasoning models evaluate order-flow narratives, macro catalysts, and invalidation scenarios.',
    category: 'AI Technology',
    thumbnailUrl: GENERATED_ASSETS.aiNeuralMatrix,
    videoUrl: '',
    youtubeId: '',
    duration: '09:30',
    isPublished: true,
    authorUid: 'system',
  },
  {
    title: 'Fair Value Gaps & Order Block Mitigation Explained',
    description:
      'Step-by-step guide to spotting institutional displacement imbalances and high-probability reaction zones.',
    category: 'Cryptocurrency Education',
    thumbnailUrl: GENERATED_ASSETS.signalsShowcase,
    videoUrl: '',
    youtubeId: '',
    duration: '16:10',
    isPublished: true,
    authorUid: 'system',
  },
  {
    title: 'Algorithmic Risk Guardrails & Position Sizing Architecture',
    description:
      'How the Trade With Rose Bot enforces maximum daily drawdown limits and non-custodial API boundaries.',
    category: 'Trading Bot Demonstrations',
    thumbnailUrl: GENERATED_ASSETS.tradingBotCore,
    videoUrl: '',
    youtubeId: '',
    duration: '08:50',
    isPublished: true,
    authorUid: 'system',
  },
  {
    title: 'Overcoming FOMO & Revenge Trading Under Volatility',
    description:
      'Practical psychological routines and rule-based checklists to protect capital during rapid market swings.',
    category: 'Market Psychology',
    thumbnailUrl: GENERATED_ASSETS.academyHub,
    videoUrl: '',
    youtubeId: '',
    duration: '12:15',
    isPublished: true,
    authorUid: 'system',
  },
];
