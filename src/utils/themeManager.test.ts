import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_THEME_IDS,
  STUDIO_FONT_FAMILIES,
  THEME_DEFINITIONS,
  computeThemeCssVariables,
  createDefaultOwnerThemeCatalog,
  createDefaultUserThemePreferences,
  enableAllThemesInCatalog,
  getAvailableThemeDefinitions,
  getUserThemeStorageKey,
  isSafeMediaUrl,
  resolveEffectiveThemePreferences,
  restoreOriginalUserTheme,
  sanitizeOwnerThemeCatalog,
  sanitizeUserThemePreferences,
  switchSingleThemePreserveUserIdentity,
} from './themeManager.ts';

describe('Dynamic Theme Engine — ThemeManager', () => {
  it('defines all five complete themes with distinct visual identities', () => {
    assert.deepEqual(ALL_THEME_IDS, ['original', 'video', 'animated', 'glass', 'royal-gold']);
    const primaryColors = new Set(ALL_THEME_IDS.map((id) => THEME_DEFINITIONS[id].tokens.primary));
    const backgrounds = new Set(ALL_THEME_IDS.map((id) => THEME_DEFINITIONS[id].tokens.background));
    assert.equal(primaryColors.size, 5, 'Each theme should have a distinct primary identity color');
    assert.equal(backgrounds.size, 5, 'Each theme should have a distinct background surface');
    assert.equal(THEME_DEFINITIONS['royal-gold'].defaultHeadingFont, 'Playfair Display');
    assert.equal(THEME_DEFINITIONS.video.defaultBackgroundMode, 'video');
    assert.equal(THEME_DEFINITIONS.animated.defaultBackgroundMode, 'animated');
  });

  it('supports all seven required Font Studio families', () => {
    assert.deepEqual(STUDIO_FONT_FAMILIES, [
      'Inter',
      'Poppins',
      'Roboto',
      'Montserrat',
      'Outfit',
      'Open Sans',
      'Playfair Display',
    ]);
  });

  it('isolates per-user theme storage keys and preferences cleanly', () => {
    const ownerKey = getUserThemeStorageKey('uid_owner_001');
    const userAKey = getUserThemeStorageKey('uid_user_A');
    const userBKey = getUserThemeStorageKey('uid_user_B');
    const guestKey = getUserThemeStorageKey(null);

    assert.notEqual(ownerKey, userAKey);
    assert.notEqual(userAKey, userBKey);
    assert.notEqual(userAKey, guestKey);

    const userAPrefs = switchSingleThemePreserveUserIdentity(
      createDefaultUserThemePreferences('uid_user_A'),
      'royal-gold',
    );
    const userBPrefs = switchSingleThemePreserveUserIdentity(
      createDefaultUserThemePreferences('uid_user_B'),
      'animated',
    );
    const ownerPrefs = createDefaultUserThemePreferences('uid_owner_001');

    assert.equal(userAPrefs.userId, 'uid_user_A');
    assert.equal(userAPrefs.activeThemeId, 'royal-gold');
    assert.equal(userBPrefs.userId, 'uid_user_B');
    assert.equal(userBPrefs.activeThemeId, 'animated');
    assert.equal(ownerPrefs.activeThemeId, 'original');
  });

  it('enables all 5 themes via Apply All Themes while keeping strictly one active theme per user', () => {
    const catalog = createDefaultOwnerThemeCatalog();
    catalog.enabledThemes.glass = false;
    catalog.enabledThemes['royal-gold'] = false;

    const allEnabled = enableAllThemesInCatalog(catalog);
    const available = getAvailableThemeDefinitions(allEnabled, false);
    assert.equal(available.length, 5);

    const userPrefs = switchSingleThemePreserveUserIdentity(
      createDefaultUserThemePreferences('uid_user_C', allEnabled),
      'glass',
    );
    assert.equal(userPrefs.activeThemeId, 'glass');
    assert.equal(typeof userPrefs.activeThemeId, 'string');
  });

  it('restores Original Theme cleanly without losing userId', () => {
    const restored = restoreOriginalUserTheme('uid_user_D');
    assert.equal(restored.userId, 'uid_user_D');
    assert.equal(restored.activeThemeId, 'original');
    assert.equal(restored.colors.useCustomColors, false);
    assert.equal(restored.colors.primary, '#2563EB');
    assert.equal(restored.background.mode, 'theme-default');
  });

  it('sanitizes malicious URLs, out-of-range numbers, and unknown fonts', () => {
    assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
    assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeMediaUrl('//evil.com/x.jpg'), false);
    assert.equal(isSafeMediaUrl('/uploads/bg-1.mp4'), true);
    assert.equal(isSafeMediaUrl('https://cdn.example.com/bg.webp'), true);

    const sanitized = sanitizeUserThemePreferences(
      {
        userId: 'spoofed_other_uid',
        activeThemeId: 'not-a-theme' as never,
        font: {
          mainFont: 'Comic Sans' as never,
          headingFont: 'Playfair Display',
          bodyFont: 'Poppins',
          fontSizeScale: 999,
          fontWeight: 950,
          letterSpacing: 5,
          lineHeight: 0.2,
        },
        background: {
          mode: 'image',
          imageUrl: 'javascript:alert(1)',
          videoUrl: 'data:text/html,boom',
          fallbackImageUrl: '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg',
          animatedPreset: 'gold-stardust',
          brightness: 500,
          blur: -10,
          overlayOpacity: 200,
          position: 'center',
          size: 'cover',
        },
        colors: {
          useCustomColors: true,
          primary: 'not-a-hex',
          secondary: '#abc',
          accent: '#00ffaa',
          background: '#050505',
          cardBackground: '#101010',
          text: '#ffffff',
          heading: '#fde68a',
          button: '#d4af37',
          border: '#b8912e',
          hover: '#fde047',
          gradientFrom: '#f59e0b',
          gradientTo: '#fde68a',
        },
      },
      'real_uid_123',
    );

    assert.equal(sanitized.userId, 'real_uid_123');
    assert.equal(sanitized.activeThemeId, 'original');
    assert.equal(sanitized.font.mainFont, 'Inter');
    assert.equal(sanitized.font.headingFont, 'Playfair Display');
    assert.equal(sanitized.font.fontSizeScale, 120);
    assert.equal(sanitized.font.fontWeight, 700);
    assert.equal(sanitized.font.letterSpacing, 0.12);
    assert.equal(sanitized.font.lineHeight, 1.25);
    assert.equal(sanitized.background.imageUrl, THEME_DEFINITIONS.original.defaultFallbackImageUrl);
    assert.equal(sanitized.background.brightness, 140);
    assert.equal(sanitized.background.blur, 0);
    assert.equal(sanitized.background.overlayOpacity, 90);
    assert.equal(sanitized.colors.primary, '#2563EB');
    assert.equal(sanitized.colors.secondary, '#AABBCC');
    assert.equal(sanitized.colors.accent, '#00FFAA');
  });

  it('computes complete CSS variables and respects Owner disabled themes & reduced motion', () => {
    const catalog = sanitizeOwnerThemeCatalog({
      enabledThemes: {
        original: true,
        video: false,
        animated: true,
        glass: true,
        'royal-gold': true,
      },
      defaultThemeId: 'royal-gold',
    });

    const userWithDisabled = switchSingleThemePreserveUserIdentity(
      createDefaultUserThemePreferences('uid_u1', catalog),
      'video',
    );
    const resolvedForUser = resolveEffectiveThemePreferences(userWithDisabled, catalog, false);
    assert.equal(resolvedForUser.activeThemeId, 'royal-gold');

    const vars = computeThemeCssVariables(resolvedForUser, catalog, true);
    assert.equal(vars['--twr-primary'], '#D4AF37');
    assert.equal(vars['--twr-anim-duration'], '0s');
    assert.ok(vars['--font-display'].includes('Playfair Display'));

    // Even if a normal member supplies a valid enabled theme like 'animated', non-Owners stay strictly locked to Owner defaultThemeId
    const attemptedMemberOverride = switchSingleThemePreserveUserIdentity(
      createDefaultUserThemePreferences('uid_member_override', catalog),
      'animated',
    );
    const enforcedForMember = resolveEffectiveThemePreferences(
      attemptedMemberOverride,
      catalog,
      false,
    );
    assert.equal(enforcedForMember.activeThemeId, 'royal-gold');
    assert.equal(enforcedForMember.colors.useCustomColors, false);

    // Authorized Owners retain their own preview/editor theme selection
    const ownerSelection = resolveEffectiveThemePreferences(attemptedMemberOverride, catalog, true);
    assert.equal(ownerSelection.activeThemeId, 'animated');
  });
});
