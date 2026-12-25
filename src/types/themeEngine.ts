export type ThemeId = 'original' | 'video' | 'animated' | 'glass' | 'royal-gold';

export type FontFamilyName =
  | 'Inter'
  | 'Poppins'
  | 'Roboto'
  | 'Montserrat'
  | 'Outfit'
  | 'Open Sans'
  | 'Playfair Display'
  | 'Plus Jakarta Sans';

export type BackgroundMode = 'theme-default' | 'image' | 'video' | 'animated';

export type AnimatedBackgroundPreset =
  | 'aurora-cyber'
  | 'particle-nebula'
  | 'gold-stardust'
  | 'prism-wave';

export type BackgroundPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type BackgroundSizeMode = 'cover' | 'contain';
export type AnimationIntensity = 'subtle' | 'balanced' | 'cinematic';
export type ButtonStyleMode = 'theme-default' | 'glow' | 'glass' | 'solid' | 'luxury';
export type CardStyleMode = 'theme-default' | 'frosted' | 'elevated' | 'bordered' | 'luxury';

export interface FontPreferences {
  mainFont: FontFamilyName;
  headingFont: FontFamilyName;
  bodyFont: FontFamilyName;
  /** Base root font size percentage: 85 to 120 (100 = default) */
  fontSizeScale: number;
  /** Default body font weight: 400 | 500 | 600 | 700 */
  fontWeight: number;
  /** Letter spacing in em: -0.04 to 0.12 */
  letterSpacing: number;
  /** Body line height: 1.25 to 2.1 */
  lineHeight: number;
}

export interface BackgroundPreferences {
  mode: BackgroundMode;
  imageUrl: string;
  videoUrl: string;
  fallbackImageUrl: string;
  animatedPreset: AnimatedBackgroundPreset;
  /** Brightness percentage: 35 to 140 */
  brightness: number;
  /** Backdrop blur in px: 0 to 24 */
  blur: number;
  /** Dark readability overlay opacity percentage: 10 to 90 */
  overlayOpacity: number;
  position: BackgroundPosition;
  size: BackgroundSizeMode;
}

export interface ColorPreferences {
  useCustomColors: boolean;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  cardBackground: string;
  text: string;
  heading: string;
  button: string;
  border: string;
  hover: string;
  gradientFrom: string;
  gradientTo: string;
}

export interface AnimationPreferences {
  enabled: boolean;
  intensity: AnimationIntensity;
  floatingParticles: boolean;
  glowBorders: boolean;
  smoothTransitions: boolean;
}

export interface UserThemePreferences {
  userId: string;
  activeThemeId: ThemeId;
  activeThemeIds?: ThemeId[];
  font: FontPreferences;
  background: BackgroundPreferences;
  colors: ColorPreferences;
  animations: AnimationPreferences;
  activeFx?: string[];
  buttonStyle: ButtonStyleMode;
  cardStyle: CardStyleMode;
  updatedAt: string;
}

export interface ThemePaletteTokens {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  cardBackground: string;
  surfaceElevated: string;
  text: string;
  textMuted: string;
  heading: string;
  button: string;
  buttonText: string;
  border: string;
  hover: string;
  gradientFrom: string;
  gradientTo: string;
  navBackground: string;
  footerBackground: string;
  glowColor: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  badge: string;
  previewImage: string;
  previewVideo?: string;
  defaultHeadingFont: FontFamilyName;
  defaultBodyFont: FontFamilyName;
  defaultMainFont: FontFamilyName;
  defaultBackgroundMode: BackgroundMode;
  defaultAnimatedPreset: AnimatedBackgroundPreset;
  defaultVideoUrl: string;
  defaultFallbackImageUrl: string;
  defaultOverlayOpacity: number;
  tokens: ThemePaletteTokens;
  highlights: string[];
}

export interface CustomThemePreset {
  id: string;
  name: string;
  description: string;
  baseThemeId: ThemeId;
  colors: ColorPreferences;
  font: FontPreferences;
  background: BackgroundPreferences;
  animations: AnimationPreferences;
  buttonStyle: ButtonStyleMode;
  cardStyle: CardStyleMode;
  createdAt: string;
}

export interface ThemeOverrideConfig {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  cardBackground?: string;
  headingFont?: FontFamilyName;
  bodyFont?: FontFamilyName;
  previewImage?: string;
  videoUrl?: string;
  animationIntensity?: AnimationIntensity;
  buttonStyle?: ButtonStyleMode;
  cardStyle?: CardStyleMode;
}

export interface OwnerThemeCatalog {
  enabledThemes: Record<ThemeId, boolean>;
  defaultThemeId: ThemeId;
  allowUserBackgroundUploads: boolean;
  globalAnimationIntensity: AnimationIntensity;
  themeOverrides: Partial<Record<ThemeId, ThemeOverrideConfig>>;
  customPresets: CustomThemePreset[];
  updatedAt: string;
  updatedBy: string;
}

export interface PredefinedBackgroundOption {
  id: string;
  label: string;
  category: 'video' | 'image' | 'animated';
  url: string;
  fallbackImageUrl: string;
  animatedPreset?: AnimatedBackgroundPreset;
  description: string;
}

export interface PredefinedColorCombo {
  id: string;
  name: string;
  description: string;
  colors: Omit<ColorPreferences, 'useCustomColors'>;
}
