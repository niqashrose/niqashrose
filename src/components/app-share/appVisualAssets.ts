import signalsRadarImg from '../../assets/images/app_signals_radar_1798142656844.jpg';
import botCoreImg from '../../assets/images/app_bot_core_1798142657523.jpg';
import academySanctuaryImg from '../../assets/images/app_academy_sanctuary_1798142657755.jpg';
import studioAtelierImg from '../../assets/images/app_studio_atelier_1798142658795.jpg';
import businessCommandImg from '../../assets/images/app_business_command_1798142659227.jpg';
import { resolveAppThemePreset, type AppThemeVariant } from './appThemeLogic';
import type { AppCatalogEntry } from '../../utils/appCatalog';

const BESPOKE_APP_STUDIO_IMAGES: Record<AppThemeVariant, string> = {
  'signals-radar': signalsRadarImg,
  'bot-engine': botCoreImg,
  'academy-atelier': academySanctuaryImg,
  'studio-prism': studioAtelierImg,
  'business-command': businessCommandImg,
  'custom-showcase': botCoreImg,
};

export function resolveBespokeAppStudioImage(app: Pick<AppCatalogEntry, 'id' | 'slug' | 'coverImage'>): string {
  const preset = resolveAppThemePreset(app.id || app.slug);
  return BESPOKE_APP_STUDIO_IMAGES[preset.variant] || app.coverImage;
}

/**
 * Combines our newly generated app-specific flagship visual with the app's configured
 * screenshots/cover so every gallery showcases distinct, clean photography with zero duplicates.
 */
export function resolveRichAppGallery(app: AppCatalogEntry): string[] {
  const bespoke = resolveBespokeAppStudioImage(app);
  const seen = new Set<string>();
  const out: string[] = [];

  const push = (src: string | undefined) => {
    const clean = String(src || '').trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };

  push(bespoke);
  for (const shot of app.screenshots) {
    push(shot);
  }
  push(app.coverImage);

  return out;
}
