import type {
  AnimatedBackgroundPreset,
  AnimationIntensity,
  AnimationPreferences,
  BackgroundMode,
  BackgroundPosition,
  BackgroundPreferences,
  BackgroundSizeMode,
  ButtonStyleMode,
  CardStyleMode,
  ColorPreferences,
  CustomThemePreset,
  FontFamilyName,
  FontPreferences,
  OwnerThemeCatalog,
  PredefinedBackgroundOption,
  PredefinedColorCombo,
  ThemeDefinition,
  ThemeId,
  ThemeOverrideConfig,
  UserThemePreferences,
} from '../types/themeEngine';

export const ALL_THEME_IDS: readonly ThemeId[] = [
  'original',
  'video',
  'animated',
  'glass',
  'royal-gold',
] as const;

export const STUDIO_FONT_FAMILIES: readonly FontFamilyName[] = [
  'Inter',
  'Poppins',
  'Roboto',
  'Montserrat',
  'Outfit',
  'Open Sans',
  'Playfair Display',
] as const;

export const ALL_ALLOWED_FONTS: readonly FontFamilyName[] = [
  ...STUDIO_FONT_FAMILIES,
  'Plus Jakarta Sans',
] as const;

export const FONT_METADATA: Record<
  FontFamilyName,
  { label: string; category: 'Sans-Serif' | 'Geometric' | 'Editorial Serif'; sample: string }
> = {
  Inter: {
    label: 'Inter',
    category: 'Sans-Serif',
    sample: 'Precision institutional trading typography',
  },
  Poppins: {
    label: 'Poppins',
    category: 'Geometric',
    sample: 'Modern geometric clarity for digital platforms',
  },
  Roboto: {
    label: 'Roboto',
    category: 'Sans-Serif',
    sample: 'Clean technical readability across all screens',
  },
  Montserrat: {
    label: 'Montserrat',
    category: 'Geometric',
    sample: 'Bold futuristic headline presence',
  },
  Outfit: {
    label: 'Outfit',
    category: 'Geometric',
    sample: 'Sharp contemporary fintech display rhythm',
  },
  'Open Sans': {
    label: 'Open Sans',
    category: 'Sans-Serif',
    sample: 'Balanced, effortless long-form legibility',
  },
  'Playfair Display': {
    label: 'Playfair Display',
    category: 'Editorial Serif',
    sample: 'Refined royal luxury editorial elegance',
  },
  'Plus Jakarta Sans': {
    label: 'Plus Jakarta Sans',
    category: 'Geometric',
    sample: 'Original Trade With Rose signature display',
  },
};

export const THEME_DEFINITIONS: Record<ThemeId, ThemeDefinition> = {
  original: {
    id: 'original',
    name: 'Original Theme',
    shortName: 'Original',
    tagline: 'Signature Futuristic Blue & Cyan',
    description:
      'Preserves the iconic TRADE WITH ROSE dark technology universe with electric blue energy, glowing cyan accents, and deep obsidian surfaces.',
    badge: 'Default',
    previewImage: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    defaultMainFont: 'Inter',
    defaultHeadingFont: 'Plus Jakarta Sans',
    defaultBodyFont: 'Inter',
    defaultBackgroundMode: 'theme-default',
    defaultAnimatedPreset: 'aurora-cyber',
    defaultVideoUrl: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    defaultFallbackImageUrl: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    defaultOverlayOpacity: 48,
    tokens: {
      primary: '#2563EB',
      secondary: '#7C3AED',
      accent: '#06B6D4',
      background: '#030712',
      cardBackground: '#0A1328',
      surfaceElevated: '#0E1A36',
      text: '#F1F5F9',
      textMuted: '#94A3B8',
      heading: '#FFFFFF',
      button: '#2563EB',
      buttonText: '#FFFFFF',
      border: '#1E3A5F',
      hover: '#38BDF8',
      gradientFrom: '#2563EB',
      gradientTo: '#06B6D4',
      navBackground: 'rgba(7, 15, 36, 0.92)',
      footerBackground: '#010309',
      glowColor: 'rgba(6, 182, 212, 0.45)',
    },
    highlights: [
      'Signature Trade With Rose blue & cyan identity',
      'High-contrast dark tech trading surfaces',
      'Balanced glow accents & crisp charts',
    ],
  },
  video: {
    id: 'video',
    name: 'Video Theme',
    shortName: 'Cinematic Video',
    tagline: 'Full-Screen 3D Crypto Cinema',
    description:
      'Immerses the entire website in Full HD 3D futuristic cryptocurrency and AI trading bot video backdrops with automatic poster fallback and dark readability veils.',
    badge: 'Full HD 3D',
    previewImage: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    previewVideo: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    defaultMainFont: 'Outfit',
    defaultHeadingFont: 'Outfit',
    defaultBodyFont: 'Inter',
    defaultBackgroundMode: 'video',
    defaultAnimatedPreset: 'aurora-cyber',
    defaultVideoUrl: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    defaultFallbackImageUrl: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    defaultOverlayOpacity: 56,
    tokens: {
      primary: '#0EA5E9',
      secondary: '#6366F1',
      accent: '#22D3EE',
      background: '#02050D',
      cardBackground: '#071226',
      surfaceElevated: '#0B1A36',
      text: '#F8FAFC',
      textMuted: '#CBD5E1',
      heading: '#FFFFFF',
      button: '#0284C7',
      buttonText: '#FFFFFF',
      border: '#22D3EE',
      hover: '#67E8F9',
      gradientFrom: '#0EA5E9',
      gradientTo: '#6366F1',
      navBackground: 'rgba(3, 8, 22, 0.82)',
      footerBackground: 'rgba(2, 6, 16, 0.88)',
      glowColor: 'rgba(34, 211, 238, 0.5)',
    },
    highlights: [
      'Full-screen looping 3D AI trading cinema',
      'Automatic HD fallback poster & mobile optimization',
      'Readable translucent dark HUD cards',
    ],
  },
  animated: {
    id: 'animated',
    name: 'Animated Theme',
    shortName: 'Animated',
    tagline: 'Living Gradients, Particles & Energy',
    description:
      'Transforms the interface with living aurora gradients, interactive floating particles, moving light sweeps, and animated glowing borders built for smooth performance.',
    badge: 'Interactive FX',
    previewImage: '/videos/hero/posters/05-ai-bot-quantum-emerald-command.jpg',
    defaultMainFont: 'Montserrat',
    defaultHeadingFont: 'Montserrat',
    defaultBodyFont: 'Inter',
    defaultBackgroundMode: 'animated',
    defaultAnimatedPreset: 'particle-nebula',
    defaultVideoUrl: '/videos/hero/05-ai-bot-quantum-emerald-command.mp4',
    defaultFallbackImageUrl: '/videos/hero/posters/05-ai-bot-quantum-emerald-command.jpg',
    defaultOverlayOpacity: 36,
    tokens: {
      primary: '#8B5CF6',
      secondary: '#EC4899',
      accent: '#06B6D4',
      background: '#050414',
      cardBackground: '#0F0A26',
      surfaceElevated: '#171038',
      text: '#F5F3FF',
      textMuted: '#C4B5FD',
      heading: '#FFFFFF',
      button: '#7C3AED',
      buttonText: '#FFFFFF',
      border: '#8B5CF6',
      hover: '#22D3EE',
      gradientFrom: '#7C3AED',
      gradientTo: '#06B6D4',
      navBackground: 'rgba(9, 6, 28, 0.86)',
      footerBackground: '#060414',
      glowColor: 'rgba(139, 92, 246, 0.55)',
    },
    highlights: [
      'Interactive floating particle field & nebula mesh',
      'Moving light waves & animated glowing card borders',
      'Respects reduced-motion accessibility settings',
    ],
  },
  glass: {
    id: 'glass',
    name: 'Glass Theme',
    shortName: 'Glassmorphism',
    tagline: 'Frosted Crystal & Luminous Depth',
    description:
      'Delivers an ultra-modern glassmorphism workstation with translucent frosted cards, crisp backdrop blur, luminous hairline borders, and soft multi-layered elevation.',
    badge: 'Frosted UI',
    previewImage: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
    defaultMainFont: 'Poppins',
    defaultHeadingFont: 'Outfit',
    defaultBodyFont: 'Poppins',
    defaultBackgroundMode: 'theme-default',
    defaultAnimatedPreset: 'prism-wave',
    defaultVideoUrl: '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4',
    defaultFallbackImageUrl: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
    defaultOverlayOpacity: 34,
    tokens: {
      primary: '#38BDF8',
      secondary: '#818CF8',
      accent: '#5EEAD4',
      background: '#061124',
      cardBackground: '#0F2140',
      surfaceElevated: '#162C52',
      text: '#F0F9FF',
      textMuted: '#BAE6FD',
      heading: '#FFFFFF',
      button: '#0EA5E9',
      buttonText: '#031224',
      border: '#7DD3FC',
      hover: '#5EEAD4',
      gradientFrom: '#38BDF8',
      gradientTo: '#818CF8',
      navBackground: 'rgba(12, 27, 54, 0.62)',
      footerBackground: 'rgba(6, 17, 36, 0.78)',
      glowColor: 'rgba(125, 211, 252, 0.42)',
    },
    highlights: [
      'Deep frosted glass cards with real backdrop blur',
      'Luminous specular hairline edges & soft shadows',
      'Refined Outfit & Poppins modern typography',
    ],
  },
  'royal-gold': {
    id: 'royal-gold',
    name: 'Royal Gold Theme',
    shortName: 'Royal Gold',
    tagline: 'Obsidian Black & 24K Sovereign Gold',
    description:
      'Crafts a sovereign private-wealth luxury interface with velvet obsidian surfaces, brushed gold gradients, glowing golden actions, and editorial serif prestige.',
    badge: 'Luxury VIP',
    previewImage: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    defaultMainFont: 'Outfit',
    defaultHeadingFont: 'Playfair Display',
    defaultBodyFont: 'Inter',
    defaultBackgroundMode: 'theme-default',
    defaultAnimatedPreset: 'gold-stardust',
    defaultVideoUrl: '/videos/hero/04-ai-bot-amber-eyes-night-desk.mp4',
    defaultFallbackImageUrl: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    defaultOverlayOpacity: 44,
    tokens: {
      primary: '#D4AF37',
      secondary: '#EAB308',
      accent: '#FDE047',
      background: '#060503',
      cardBackground: '#120F0A',
      surfaceElevated: '#1D170D',
      text: '#FEF3C7',
      textMuted: '#E2D39E',
      heading: '#FDE68A',
      button: '#D4AF37',
      buttonText: '#080603',
      border: '#C29B38',
      hover: '#FEF08A',
      gradientFrom: '#F59E0B',
      gradientTo: '#FDE68A',
      navBackground: 'rgba(10, 8, 4, 0.95)',
      footerBackground: '#040302',
      glowColor: 'rgba(212, 175, 55, 0.58)',
    },
    highlights: [
      'Velvet obsidian black & brushed 24K gold gradients',
      'Playfair Display luxury headings & golden glowing CTAs',
      'VIP institutional trading room aesthetic',
    ],
  },
};

export const PREDEFINED_BACKGROUNDS: readonly PredefinedBackgroundOption[] = [
  {
    id: 'vid-gold-desk',
    label: '3D AI Bot — Gold Hologram Desk',
    category: 'video',
    url: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    fallbackImageUrl: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    description: 'Full HD 3D AI trading bot monitoring gold holographic market candles.',
  },
  {
    id: 'vid-cyan-terminal',
    label: '3D AI Bot — Cyan Amber Terminal',
    category: 'video',
    url: '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4',
    fallbackImageUrl: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
    description: 'High-contrast cyber analytics terminal with neon cyan & amber depth.',
  },
  {
    id: 'vid-cobalt-wall',
    label: '3D AI Bot — Cobalt Neural Wall',
    category: 'video',
    url: '/videos/hero/03-ai-bot-cobalt-neural-wall.mp4',
    fallbackImageUrl: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    description: 'Deep cobalt institutional command wall with flowing neural light.',
  },
  {
    id: 'vid-amber-night',
    label: '3D AI Bot — Sovereign Night Desk',
    category: 'video',
    url: '/videos/hero/04-ai-bot-amber-eyes-night-desk.mp4',
    fallbackImageUrl: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    description: 'Dark luxury night trading studio with warm amber-gold luminescence.',
  },
  {
    id: 'vid-quantum-emerald',
    label: '3D AI Bot — Quantum Emerald Core',
    category: 'video',
    url: '/videos/hero/05-ai-bot-quantum-emerald-command.mp4',
    fallbackImageUrl: '/videos/hero/posters/05-ai-bot-quantum-emerald-command.jpg',
    description: 'Quantum emerald & cyan futuristic algorithmic command center.',
  },
  {
    id: 'img-gold-poster',
    label: 'Hologram Command Still (HD)',
    category: 'image',
    url: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    fallbackImageUrl: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
    description: 'Crisp Full HD still artwork — zero video bandwidth.',
  },
  {
    id: 'img-cobalt-poster',
    label: 'Cobalt Neural Matrix Still (HD)',
    category: 'image',
    url: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    fallbackImageUrl: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    description: 'Deep futuristic blue matrix backdrop with ultra-fast loading.',
  },
  {
    id: 'img-night-poster',
    label: 'Royal Obsidian Night Still (HD)',
    category: 'image',
    url: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    fallbackImageUrl: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    description: 'Warm amber & black backdrop ideal for Royal Gold styling.',
  },
  {
    id: 'anim-aurora-cyber',
    label: 'Cyber Aurora Flow',
    category: 'animated',
    url: '',
    fallbackImageUrl: '/videos/hero/posters/03-ai-bot-cobalt-neural-wall.jpg',
    animatedPreset: 'aurora-cyber',
    description: 'Flowing electric blue & cyan volumetric light ribbons.',
  },
  {
    id: 'anim-particle-nebula',
    label: 'Quantum Particle Nebula',
    category: 'animated',
    url: '',
    fallbackImageUrl: '/videos/hero/posters/05-ai-bot-quantum-emerald-command.jpg',
    animatedPreset: 'particle-nebula',
    description: 'Interactive floating constellations with neon violet-cyan depth.',
  },
  {
    id: 'anim-gold-stardust',
    label: 'Royal Gold Stardust',
    category: 'animated',
    url: '',
    fallbackImageUrl: '/videos/hero/posters/04-ai-bot-amber-eyes-night-desk.jpg',
    animatedPreset: 'gold-stardust',
    description: 'Drifting 24K gold shimmer over velvet obsidian black.',
  },
  {
    id: 'anim-prism-wave',
    label: 'Crystal Prism Waves',
    category: 'animated',
    url: '',
    fallbackImageUrl: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
    animatedPreset: 'prism-wave',
    description: 'Soft translucent crystal waves crafted for Glass Theme.',
  },
];

export const PREDEFINED_COLOR_COMBOS: readonly PredefinedColorCombo[] = [
  {
    id: 'rose-cyan',
    name: 'Trade With Rose Cyan',
    description: 'Signature electric blue & glowing cyan',
    colors: {
      primary: '#2563EB',
      secondary: '#7C3AED',
      accent: '#06B6D4',
      background: '#030712',
      cardBackground: '#0A1328',
      text: '#F1F5F9',
      heading: '#FFFFFF',
      button: '#2563EB',
      border: '#1E3A5F',
      hover: '#38BDF8',
      gradientFrom: '#2563EB',
      gradientTo: '#06B6D4',
    },
  },
  {
    id: 'sovereign-gold',
    name: 'Sovereign 24K Gold',
    description: 'Velvet obsidian with metallic gold highlights',
    colors: {
      primary: '#D4AF37',
      secondary: '#B45309',
      accent: '#FACC15',
      background: '#070604',
      cardBackground: '#130F09',
      text: '#FAF5E8',
      heading: '#FDE68A',
      button: '#D4AF37',
      border: '#B8912E',
      hover: '#FDE047',
      gradientFrom: '#D97706',
      gradientTo: '#FDE68A',
    },
  },
  {
    id: 'emerald-quant',
    name: 'Emerald Quant Desk',
    description: 'Institutional dark pine with luminous mint',
    colors: {
      primary: '#10B981',
      secondary: '#0EA5E9',
      accent: '#34D399',
      background: '#030D0A',
      cardBackground: '#081B16',
      text: '#ECFDF5',
      heading: '#FFFFFF',
      button: '#059669',
      border: '#0F5132',
      hover: '#6EE7B7',
      gradientFrom: '#10B981',
      gradientTo: '#06B6D4',
    },
  },
  {
    id: 'nebula-amethyst',
    name: 'Nebula Amethyst',
    description: 'Deep ultraviolet with magenta & cyan sparks',
    colors: {
      primary: '#8B5CF6',
      secondary: '#EC4899',
      accent: '#22D3EE',
      background: '#070516',
      cardBackground: '#120C2B',
      text: '#F5F3FF',
      heading: '#FFFFFF',
      button: '#7C3AED',
      border: '#4C1D95',
      hover: '#F472B6',
      gradientFrom: '#7C3AED',
      gradientTo: '#EC4899',
    },
  },
  {
    id: 'crimson-obsidian',
    name: 'Crimson Apex',
    description: 'Carbon black with ruby-rose precision accents',
    colors: {
      primary: '#E11D48',
      secondary: '#F97316',
      accent: '#FB7185',
      background: '#0B0407',
      cardBackground: '#190A10',
      text: '#FFF1F2',
      heading: '#FFFFFF',
      button: '#E11D48',
      border: '#881337',
      hover: '#FDA4AF',
      gradientFrom: '#E11D48',
      gradientTo: '#F97316',
    },
  },
  {
    id: 'arctic-frost',
    name: 'Arctic Crystal Glass',
    description: 'Cool midnight sapphire with ice-teal glow',
    colors: {
      primary: '#38BDF8',
      secondary: '#818CF8',
      accent: '#5EEAD4',
      background: '#051022',
      cardBackground: '#0E203D',
      text: '#F0F9FF',
      heading: '#FFFFFF',
      button: '#0284C7',
      border: '#38BDF8',
      hover: '#99F6E4',
      gradientFrom: '#38BDF8',
      gradientTo: '#5EEAD4',
    },
  },
];

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (ALL_THEME_IDS as readonly string[]).includes(value);
}

export function isValidFontFamily(value: unknown): value is FontFamilyName {
  return typeof value === 'string' && (ALL_ALLOWED_FONTS as readonly string[]).includes(value);
}

export function isSafeMediaUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  if (trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function clampNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function createDefaultOwnerThemeCatalog(): OwnerThemeCatalog {
  return {
    enabledThemes: {
      original: true,
      video: true,
      animated: true,
      glass: true,
      'royal-gold': true,
    },
    defaultThemeId: 'original',
    allowUserBackgroundUploads: true,
    globalAnimationIntensity: 'balanced',
    themeOverrides: {},
    customPresets: [],
    updatedAt: new Date(0).toISOString(),
    updatedBy: 'system',
  };
}

export function buildThemeDefaultsForId(themeId: ThemeId): Omit<UserThemePreferences, 'userId' | 'updatedAt'> {
  const def = THEME_DEFINITIONS[themeId] || THEME_DEFINITIONS.original;
  return {
    activeThemeId: def.id,
    font: {
      mainFont: def.defaultMainFont,
      headingFont: def.defaultHeadingFont,
      bodyFont: def.defaultBodyFont,
      fontSizeScale: 100,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.65,
    },
    background: {
      mode: def.defaultBackgroundMode,
      imageUrl: def.defaultFallbackImageUrl,
      videoUrl: def.defaultVideoUrl,
      fallbackImageUrl: def.defaultFallbackImageUrl,
      animatedPreset: def.defaultAnimatedPreset,
      brightness: 100,
      blur: def.id === 'glass' ? 6 : 0,
      overlayOpacity: def.defaultOverlayOpacity,
      position: 'center',
      size: 'cover',
    },
    colors: {
      useCustomColors: false,
      primary: def.tokens.primary,
      secondary: def.tokens.secondary,
      accent: def.tokens.accent,
      background: def.tokens.background,
      cardBackground: def.tokens.cardBackground,
      text: def.tokens.text,
      heading: def.tokens.heading,
      button: def.tokens.button,
      border: def.tokens.border,
      hover: def.tokens.hover,
      gradientFrom: def.tokens.gradientFrom,
      gradientTo: def.tokens.gradientTo,
    },
    animations: {
      enabled: true,
      intensity: def.id === 'animated' ? 'cinematic' : 'balanced',
      floatingParticles: def.id === 'animated' || def.id === 'royal-gold',
      glowBorders: def.id === 'animated' || def.id === 'glass' || def.id === 'royal-gold',
      smoothTransitions: true,
    },
    buttonStyle:
      def.id === 'royal-gold'
        ? 'luxury'
        : def.id === 'glass'
          ? 'glass'
          : def.id === 'animated'
            ? 'glow'
            : 'theme-default',
    cardStyle:
      def.id === 'royal-gold'
        ? 'luxury'
        : def.id === 'glass'
          ? 'frosted'
          : 'theme-default',
  };
}

export function createDefaultUserThemePreferences(
  userId: string,
  catalog?: OwnerThemeCatalog | null,
): UserThemePreferences {
  const defaultId: ThemeId =
    catalog && isValidThemeId(catalog.defaultThemeId) && catalog.enabledThemes[catalog.defaultThemeId] !== false
      ? catalog.defaultThemeId
      : 'original';
  const base = buildThemeDefaultsForId(defaultId);
  return {
    userId: userId || 'guest',
    ...base,
    animations: {
      ...base.animations,
      intensity: catalog?.globalAnimationIntensity || base.animations.intensity,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeFontPreferences(
  raw: Partial<FontPreferences> | undefined,
  fallback: FontPreferences,
): FontPreferences {
  if (!raw || typeof raw !== 'object') return fallback;
  const weightRaw = clampNumber(raw.fontWeight, fallback.fontWeight, 300, 800);
  const roundedWeight = Math.round(weightRaw / 100) * 100;
  return {
    mainFont: isValidFontFamily(raw.mainFont) ? raw.mainFont : fallback.mainFont,
    headingFont: isValidFontFamily(raw.headingFont) ? raw.headingFont : fallback.headingFont,
    bodyFont: isValidFontFamily(raw.bodyFont) ? raw.bodyFont : fallback.bodyFont,
    fontSizeScale: Math.round(clampNumber(raw.fontSizeScale, fallback.fontSizeScale, 85, 120)),
    fontWeight: Math.min(700, Math.max(400, roundedWeight)),
    letterSpacing: Number(clampNumber(raw.letterSpacing, fallback.letterSpacing, -0.04, 0.12).toFixed(3)),
    lineHeight: Number(clampNumber(raw.lineHeight, fallback.lineHeight, 1.25, 2.1).toFixed(2)),
  };
}

const VALID_BG_MODES: readonly BackgroundMode[] = ['theme-default', 'image', 'video', 'animated'];
const VALID_ANIM_PRESETS: readonly AnimatedBackgroundPreset[] = [
  'aurora-cyber',
  'particle-nebula',
  'gold-stardust',
  'prism-wave',
];
const VALID_BG_POSITIONS: readonly BackgroundPosition[] = ['center', 'top', 'bottom', 'left', 'right'];
const VALID_BG_SIZES: readonly BackgroundSizeMode[] = ['cover', 'contain'];
const VALID_INTENSITIES: readonly AnimationIntensity[] = ['subtle', 'balanced', 'cinematic'];
const VALID_BUTTON_STYLES: readonly ButtonStyleMode[] = ['theme-default', 'glow', 'glass', 'solid', 'luxury'];
const VALID_CARD_STYLES: readonly CardStyleMode[] = ['theme-default', 'frosted', 'elevated', 'bordered', 'luxury'];

export function sanitizeBackgroundPreferences(
  raw: Partial<BackgroundPreferences> | undefined,
  fallback: BackgroundPreferences,
): BackgroundPreferences {
  if (!raw || typeof raw !== 'object') return fallback;
  const mode =
    typeof raw.mode === 'string' && VALID_BG_MODES.includes(raw.mode as BackgroundMode)
      ? (raw.mode as BackgroundMode)
      : fallback.mode;
  const animatedPreset =
    typeof raw.animatedPreset === 'string' &&
    VALID_ANIM_PRESETS.includes(raw.animatedPreset as AnimatedBackgroundPreset)
      ? (raw.animatedPreset as AnimatedBackgroundPreset)
      : fallback.animatedPreset;
  const position =
    typeof raw.position === 'string' && VALID_BG_POSITIONS.includes(raw.position as BackgroundPosition)
      ? (raw.position as BackgroundPosition)
      : fallback.position;
  const size =
    typeof raw.size === 'string' && VALID_BG_SIZES.includes(raw.size as BackgroundSizeMode)
      ? (raw.size as BackgroundSizeMode)
      : fallback.size;

  return {
    mode,
    imageUrl: isSafeMediaUrl(raw.imageUrl) ? String(raw.imageUrl || '').trim() : fallback.imageUrl,
    videoUrl: isSafeMediaUrl(raw.videoUrl) ? String(raw.videoUrl || '').trim() : fallback.videoUrl,
    fallbackImageUrl: isSafeMediaUrl(raw.fallbackImageUrl)
      ? String(raw.fallbackImageUrl || '').trim() || fallback.fallbackImageUrl
      : fallback.fallbackImageUrl,
    animatedPreset,
    brightness: Math.round(clampNumber(raw.brightness, fallback.brightness, 35, 140)),
    blur: Math.round(clampNumber(raw.blur, fallback.blur, 0, 24)),
    overlayOpacity: Math.round(clampNumber(raw.overlayOpacity, fallback.overlayOpacity, 10, 90)),
    position,
    size,
  };
}

export function sanitizeColorPreferences(
  raw: Partial<ColorPreferences> | undefined,
  fallback: ColorPreferences,
): ColorPreferences {
  if (!raw || typeof raw !== 'object') return fallback;
  return {
    useCustomColors: Boolean(raw.useCustomColors),
    primary: sanitizeHexColor(raw.primary, fallback.primary),
    secondary: sanitizeHexColor(raw.secondary, fallback.secondary),
    accent: sanitizeHexColor(raw.accent, fallback.accent),
    background: sanitizeHexColor(raw.background, fallback.background),
    cardBackground: sanitizeHexColor(raw.cardBackground, fallback.cardBackground),
    text: sanitizeHexColor(raw.text, fallback.text),
    heading: sanitizeHexColor(raw.heading, fallback.heading),
    button: sanitizeHexColor(raw.button, fallback.button),
    border: sanitizeHexColor(raw.border, fallback.border),
    hover: sanitizeHexColor(raw.hover, fallback.hover),
    gradientFrom: sanitizeHexColor(raw.gradientFrom, fallback.gradientFrom),
    gradientTo: sanitizeHexColor(raw.gradientTo, fallback.gradientTo),
  };
}

export function sanitizeAnimationPreferences(
  raw: Partial<AnimationPreferences> | undefined,
  fallback: AnimationPreferences,
): AnimationPreferences {
  if (!raw || typeof raw !== 'object') return fallback;
  const intensity =
    typeof raw.intensity === 'string' && VALID_INTENSITIES.includes(raw.intensity as AnimationIntensity)
      ? (raw.intensity as AnimationIntensity)
      : fallback.intensity;
  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : fallback.enabled,
    intensity,
    floatingParticles:
      raw.floatingParticles !== undefined ? Boolean(raw.floatingParticles) : fallback.floatingParticles,
    glowBorders: raw.glowBorders !== undefined ? Boolean(raw.glowBorders) : fallback.glowBorders,
    smoothTransitions:
      raw.smoothTransitions !== undefined ? Boolean(raw.smoothTransitions) : fallback.smoothTransitions,
  };
}

export function sanitizeUserThemePreferences(
  raw: Partial<UserThemePreferences> | null | undefined,
  ownerUserId: string,
  catalog?: OwnerThemeCatalog | null,
): UserThemePreferences {
  const safeUid = (ownerUserId || 'guest').trim().slice(0, 128) || 'guest';
  if (!raw || typeof raw !== 'object') {
    return createDefaultUserThemePreferences(safeUid, catalog);
  }
  const activeThemeId: ThemeId = isValidThemeId(raw.activeThemeId) ? raw.activeThemeId : 'original';
  const themeDefaults = buildThemeDefaultsForId(activeThemeId);

  const buttonStyle =
    typeof raw.buttonStyle === 'string' && VALID_BUTTON_STYLES.includes(raw.buttonStyle as ButtonStyleMode)
      ? (raw.buttonStyle as ButtonStyleMode)
      : themeDefaults.buttonStyle;
  const cardStyle =
    typeof raw.cardStyle === 'string' && VALID_CARD_STYLES.includes(raw.cardStyle as CardStyleMode)
      ? (raw.cardStyle as CardStyleMode)
      : themeDefaults.cardStyle;

  return {
    userId: safeUid,
    activeThemeId,
    font: sanitizeFontPreferences(raw.font, themeDefaults.font),
    background: sanitizeBackgroundPreferences(raw.background, themeDefaults.background),
    colors: sanitizeColorPreferences(raw.colors, themeDefaults.colors),
    animations: sanitizeAnimationPreferences(raw.animations, themeDefaults.animations),
    buttonStyle,
    cardStyle,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0
        ? raw.updatedAt.slice(0, 64)
        : new Date().toISOString(),
  };
}

export function sanitizeOwnerThemeCatalog(
  raw: Partial<OwnerThemeCatalog> | null | undefined,
): OwnerThemeCatalog {
  const defaults = createDefaultOwnerThemeCatalog();
  if (!raw || typeof raw !== 'object') return defaults;

  const enabledThemes: Record<ThemeId, boolean> = {
    original: true, // Original theme always remains available as safe restore target
    video: raw.enabledThemes?.video !== false,
    animated: raw.enabledThemes?.animated !== false,
    glass: raw.enabledThemes?.glass !== false,
    'royal-gold': raw.enabledThemes?.['royal-gold'] !== false,
  };

  const defaultThemeId: ThemeId =
    isValidThemeId(raw.defaultThemeId) && enabledThemes[raw.defaultThemeId]
      ? raw.defaultThemeId
      : 'original';

  const globalAnimationIntensity: AnimationIntensity =
    typeof raw.globalAnimationIntensity === 'string' &&
    VALID_INTENSITIES.includes(raw.globalAnimationIntensity as AnimationIntensity)
      ? (raw.globalAnimationIntensity as AnimationIntensity)
      : defaults.globalAnimationIntensity;

  const themeOverrides: Partial<Record<ThemeId, ThemeOverrideConfig>> = {};
  if (raw.themeOverrides && typeof raw.themeOverrides === 'object') {
    for (const id of ALL_THEME_IDS) {
      const ov = raw.themeOverrides[id];
      if (!ov || typeof ov !== 'object') continue;
      const def = THEME_DEFINITIONS[id];
      const cleanOv: ThemeOverrideConfig = {};
      if (ov.primary) cleanOv.primary = sanitizeHexColor(ov.primary, def.tokens.primary);
      if (ov.secondary) cleanOv.secondary = sanitizeHexColor(ov.secondary, def.tokens.secondary);
      if (ov.accent) cleanOv.accent = sanitizeHexColor(ov.accent, def.tokens.accent);
      if (ov.background) cleanOv.background = sanitizeHexColor(ov.background, def.tokens.background);
      if (ov.cardBackground) {
        cleanOv.cardBackground = sanitizeHexColor(ov.cardBackground, def.tokens.cardBackground);
      }
      if (isValidFontFamily(ov.headingFont)) cleanOv.headingFont = ov.headingFont;
      if (isValidFontFamily(ov.bodyFont)) cleanOv.bodyFont = ov.bodyFont;
      if (isSafeMediaUrl(ov.previewImage) && ov.previewImage) {
        cleanOv.previewImage = ov.previewImage.trim();
      }
      if (isSafeMediaUrl(ov.videoUrl) && ov.videoUrl) {
        cleanOv.videoUrl = ov.videoUrl.trim();
      }
      if (ov.animationIntensity && VALID_INTENSITIES.includes(ov.animationIntensity)) {
        cleanOv.animationIntensity = ov.animationIntensity;
      }
      if (ov.buttonStyle && VALID_BUTTON_STYLES.includes(ov.buttonStyle)) {
        cleanOv.buttonStyle = ov.buttonStyle;
      }
      if (ov.cardStyle && VALID_CARD_STYLES.includes(ov.cardStyle)) {
        cleanOv.cardStyle = ov.cardStyle;
      }
      if (Object.keys(cleanOv).length > 0) {
        themeOverrides[id] = cleanOv;
      }
    }
  }

  const customPresets: CustomThemePreset[] = Array.isArray(raw.customPresets)
    ? raw.customPresets
        .slice(0, 12)
        .filter((p): p is CustomThemePreset => Boolean(p && typeof p === 'object' && typeof p.name === 'string'))
        .map((p, idx) => {
          const baseThemeId: ThemeId = isValidThemeId(p.baseThemeId) ? p.baseThemeId : 'original';
          const baseDefaults = buildThemeDefaultsForId(baseThemeId);
          return {
            id:
              typeof p.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(p.id)
                ? p.id
                : `preset_${idx + 1}`,
            name: String(p.name).trim().slice(0, 60) || `Preset ${idx + 1}`,
            description: String(p.description || '').trim().slice(0, 180),
            baseThemeId,
            colors: sanitizeColorPreferences(p.colors, baseDefaults.colors),
            font: sanitizeFontPreferences(p.font, baseDefaults.font),
            background: sanitizeBackgroundPreferences(p.background, baseDefaults.background),
            animations: sanitizeAnimationPreferences(p.animations, baseDefaults.animations),
            buttonStyle:
              typeof p.buttonStyle === 'string' && VALID_BUTTON_STYLES.includes(p.buttonStyle as ButtonStyleMode)
                ? (p.buttonStyle as ButtonStyleMode)
                : baseDefaults.buttonStyle,
            cardStyle:
              typeof p.cardStyle === 'string' && VALID_CARD_STYLES.includes(p.cardStyle as CardStyleMode)
                ? (p.cardStyle as CardStyleMode)
                : baseDefaults.cardStyle,
            createdAt:
              typeof p.createdAt === 'string' && p.createdAt.trim()
                ? p.createdAt.slice(0, 64)
                : new Date().toISOString(),
          };
        })
    : [];

  return {
    enabledThemes,
    defaultThemeId,
    allowUserBackgroundUploads: raw.allowUserBackgroundUploads !== false,
    globalAnimationIntensity,
    themeOverrides,
    customPresets,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
        ? raw.updatedAt.slice(0, 64)
        : new Date().toISOString(),
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy.slice(0, 128) : 'admin',
  };
}

/**
 * Enables all 5 themes in the Theme Studio library simultaneously while
 * strictly preserving a single active theme per user (never mixes themes).
 */
export function enableAllThemesInCatalog(catalog: OwnerThemeCatalog): OwnerThemeCatalog {
  return {
    ...catalog,
    enabledThemes: {
      original: true,
      video: true,
      animated: true,
      glass: true,
      'royal-gold': true,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function getAvailableThemeDefinitions(
  catalog: OwnerThemeCatalog,
  isAdmin: boolean,
): ThemeDefinition[] {
  return ALL_THEME_IDS.filter((id) => isAdmin || catalog.enabledThemes[id] !== false).map((id) => {
    const base = THEME_DEFINITIONS[id];
    const override = catalog.themeOverrides[id];
    if (!override) return base;
    return {
      ...base,
      previewImage: override.previewImage || base.previewImage,
      defaultVideoUrl: override.videoUrl || base.defaultVideoUrl,
      defaultHeadingFont: override.headingFont || base.defaultHeadingFont,
      defaultBodyFont: override.bodyFont || base.defaultBodyFont,
      tokens: {
        ...base.tokens,
        primary: override.primary || base.tokens.primary,
        secondary: override.secondary || base.tokens.secondary,
        accent: override.accent || base.tokens.accent,
        background: override.background || base.tokens.background,
        cardBackground: override.cardBackground || base.tokens.cardBackground,
      },
    };
  });
}

export function buildGlobalPublishedThemePreferences(
  catalog: OwnerThemeCatalog,
  userId = 'guest',
): UserThemePreferences {
  const fallbackId: ThemeId =
    isValidThemeId(catalog.defaultThemeId) && catalog.enabledThemes[catalog.defaultThemeId] !== false
      ? catalog.defaultThemeId
      : 'original';
  const fallbackDefaults = buildThemeDefaultsForId(fallbackId);
  const override = catalog.themeOverrides[fallbackId];

  return {
    userId: userId || 'guest',
    activeThemeId: fallbackId,
    font: {
      ...fallbackDefaults.font,
      headingFont: override?.headingFont || fallbackDefaults.font.headingFont,
      bodyFont: override?.bodyFont || fallbackDefaults.font.bodyFont,
    },
    background: {
      ...fallbackDefaults.background,
      previewImage: undefined,
      imageUrl: override?.previewImage || fallbackDefaults.background.imageUrl,
      fallbackImageUrl: override?.previewImage || fallbackDefaults.background.fallbackImageUrl,
      videoUrl: override?.videoUrl || fallbackDefaults.background.videoUrl,
    } as BackgroundPreferences,
    colors: {
      ...fallbackDefaults.colors,
      useCustomColors: false,
      primary: override?.primary || fallbackDefaults.colors.primary,
      secondary: override?.secondary || fallbackDefaults.colors.secondary,
      accent: override?.accent || fallbackDefaults.colors.accent,
      background: override?.background || fallbackDefaults.colors.background,
      cardBackground: override?.cardBackground || fallbackDefaults.colors.cardBackground,
    },
    animations: {
      ...fallbackDefaults.animations,
      intensity:
        override?.animationIntensity ||
        catalog.globalAnimationIntensity ||
        fallbackDefaults.animations.intensity,
    },
    buttonStyle: override?.buttonStyle || fallbackDefaults.buttonStyle,
    cardStyle: override?.cardStyle || fallbackDefaults.cardStyle,
    updatedAt: catalog.updatedAt || new Date().toISOString(),
  };
}

export function resolveEffectiveThemePreferences(
  prefs: UserThemePreferences,
  catalog: OwnerThemeCatalog,
  isAdmin = false,
): UserThemePreferences {
  // Normal members and guests are strictly locked to the Owner's published global theme catalog default
  if (!isAdmin) {
    return buildGlobalPublishedThemePreferences(catalog, prefs.userId);
  }
  return prefs;
}

function buildFontStack(font: FontFamilyName): string {
  if (font === 'Playfair Display') {
    return '"Playfair Display", Georgia, "Times New Roman", serif';
  }
  return `"${font}", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
}

export function computeThemeCssVariables(
  prefs: UserThemePreferences,
  catalog: OwnerThemeCatalog,
  prefersReducedMotion = false,
): Record<string, string> {
  const effective = resolveEffectiveThemePreferences(prefs, catalog, true);
  const def = THEME_DEFINITIONS[effective.activeThemeId] || THEME_DEFINITIONS.original;
  const ov = catalog.themeOverrides[effective.activeThemeId];

  const useCustom = effective.colors.useCustomColors;
  const primary = useCustom ? effective.colors.primary : ov?.primary || def.tokens.primary;
  const secondary = useCustom ? effective.colors.secondary : ov?.secondary || def.tokens.secondary;
  const accent = useCustom ? effective.colors.accent : ov?.accent || def.tokens.accent;
  const background = useCustom ? effective.colors.background : ov?.background || def.tokens.background;
  const cardBackground = useCustom
    ? effective.colors.cardBackground
    : ov?.cardBackground || def.tokens.cardBackground;
  const text = useCustom ? effective.colors.text : def.tokens.text;
  const heading = useCustom ? effective.colors.heading : def.tokens.heading;
  const button = useCustom ? effective.colors.button : def.tokens.button;
  const border = useCustom ? effective.colors.border : def.tokens.border;
  const hover = useCustom ? effective.colors.hover : def.tokens.hover;
  const gradientFrom = useCustom ? effective.colors.gradientFrom : def.tokens.gradientFrom;
  const gradientTo = useCustom ? effective.colors.gradientTo : def.tokens.gradientTo;

  const animEnabled = effective.animations.enabled && !prefersReducedMotion;
  const intensity = effective.animations.intensity || catalog.globalAnimationIntensity || 'balanced';
  const animDuration =
    !animEnabled ? '0s' : intensity === 'cinematic' ? '6s' : intensity === 'subtle' ? '16s' : '10s';

  const basePx = Number(((16.5 * effective.font.fontSizeScale) / 100).toFixed(2));

  return {
    '--twr-primary': primary,
    '--twr-secondary': secondary,
    '--twr-accent': accent,
    '--twr-sky': hover,
    '--twr-purple': secondary,
    '--twr-bg': background,
    '--twr-surface': cardBackground,
    '--twr-surface-elevated': def.tokens.surfaceElevated,
    '--twr-text': text,
    '--twr-text-muted': def.tokens.textMuted,
    '--twr-heading': heading,
    '--twr-btn-bg': button,
    '--twr-btn-text': def.tokens.buttonText,
    '--twr-border': border,
    '--twr-hover': hover,
    '--twr-grad-from': gradientFrom,
    '--twr-grad-to': gradientTo,
    '--twr-nav-bg': def.tokens.navBackground,
    '--twr-footer-bg': def.tokens.footerBackground,
    '--twr-glow': def.tokens.glowColor,
    '--font-display': buildFontStack(effective.font.headingFont),
    '--font-sans': buildFontStack(effective.font.bodyFont),
    '--twr-font-main': buildFontStack(effective.font.mainFont),
    '--twr-font-heading': buildFontStack(effective.font.headingFont),
    '--twr-font-body': buildFontStack(effective.font.bodyFont),
    '--twr-font-base-px': `${basePx}px`,
    '--twr-font-weight': String(effective.font.fontWeight),
    '--twr-letter-spacing': `${effective.font.letterSpacing}em`,
    '--twr-line-height': String(effective.font.lineHeight),
    '--twr-anim-duration': animDuration,
    '--twr-bg-brightness': `${effective.background.brightness}%`,
    '--twr-bg-blur': `${effective.background.blur}px`,
    '--twr-bg-overlay': String(Number((effective.background.overlayOpacity / 100).toFixed(2))),
  };
}

/**
 * Generates strictly isolated localStorage keys per authenticated user ID
 * (and a separate guest key) so User A, User B, Guest, and Owner never overwrite each other.
 */
export function getUserThemeStorageKey(userId: string | null | undefined): string {
  const clean = typeof userId === 'string' ? userId.trim().replace(/[^a-zA-Z0-9_-]/g, '') : '';
  if (!clean || clean === 'guest') {
    return 'twr_theme_prefs_guest_v1';
  }
  return `twr_theme_prefs_uid_${clean}_v1`;
}

export const OWNER_CATALOG_CACHE_KEY = 'twr_theme_owner_catalog_v1';
export const ACTIVE_SESSION_SNAPSHOT_KEY = 'twr_theme_active_snapshot_v1';

export function switchSingleThemePreserveUserIdentity(
  current: UserThemePreferences,
  nextThemeId: ThemeId,
): UserThemePreferences {
  const nextDefaults = buildThemeDefaultsForId(nextThemeId);
  return {
    ...nextDefaults,
    userId: current.userId,
    updatedAt: new Date().toISOString(),
  };
}

export function restoreOriginalUserTheme(userId: string): UserThemePreferences {
  const originalDefaults = buildThemeDefaultsForId('original');
  return {
    ...originalDefaults,
    userId: userId || 'guest',
    updatedAt: new Date().toISOString(),
  };
}

export function applyCustomPresetToUser(
  userId: string,
  preset: CustomThemePreset,
): UserThemePreferences {
  return {
    userId: userId || 'guest',
    activeThemeId: preset.baseThemeId,
    font: { ...preset.font },
    background: { ...preset.background },
    colors: { ...preset.colors },
    animations: { ...preset.animations },
    buttonStyle: preset.buttonStyle,
    cardStyle: preset.cardStyle,
    updatedAt: new Date().toISOString(),
  };
}
