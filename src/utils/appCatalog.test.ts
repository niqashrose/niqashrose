import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAppShareUrl,
  extractAppSlugFromPath,
  getAllCatalogApps,
  normalizeAppImageUrl,
  resolveAppFromConfig,
  sanitizeAppSlug,
} from './appCatalog.ts';

test('extractAppSlugFromPath handles /app/:slug, /apps/:slug, and /academy', () => {
  assert.equal(extractAppSlugFromPath('/app/signals'), 'signals');
  assert.equal(extractAppSlugFromPath('/app/rose-ai-studio/'), 'rose-ai-studio');
  assert.equal(extractAppSlugFromPath('/apps/trading-bot?ref=wa'), 'trading-bot');
  assert.equal(extractAppSlugFromPath('/academy'), 'academy');
  assert.equal(extractAppSlugFromPath('/market'), null);
});

test('resolveAppFromConfig resolves all built-in apps and aliases', () => {
  const sampleConfig = { brandName: 'Trade With Rose' };
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/signals')?.id, 'signals');
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/rose-signals')?.id, 'signals');
  assert.equal(resolveAppFromConfig(sampleConfig, '/apps/bot')?.id, 'trading-bot');
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/academy')?.id, 'academy');
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/studio')?.id, 'rose-ai-studio');
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/business-manager')?.id, 'rose-ai-business');
  assert.equal(resolveAppFromConfig(sampleConfig, '/app/nonexistent-app'), null);
});

test('normalizeAppImageUrl replaces missing legacy studio/business paths with valid generated covers', () => {
  assert.equal(
    normalizeAppImageUrl('/assets/images/rose_ai_studio_robot_1797608974044.jpg', '/fallback.jpg'),
    '/assets/images/rose_ai_studio_cover_1798043761404.jpg',
  );
  assert.equal(
    normalizeAppImageUrl('/assets/images/rose_ai_business_robot_1797608976576.jpg', '/fallback.jpg'),
    '/assets/images/rose_ai_business_cover_1798043764873.jpg',
  );
});

test('getAllCatalogApps automatically exposes dynamically added customApps', () => {
  const cfg = {
    brandName: 'Trade With Rose',
    customApps: [
      {
        id: 'rose-scanner',
        slug: 'rose-scanner',
        title: 'Rose AI Scanner',
        subtitle: 'Instant Volatility Alerts',
        description: 'Scan major crypto pairs with customizable liquidity triggers.',
        category: 'Market Scanners',
        androidApkUrl: 'https://github.com/niqashrose/example/releases/download/v1.0.0/scanner.apk',
        version: '2.1.0',
        apkFileSize: '24 MB',
        features: ['Real-time alerts', 'Custom filters'],
        rating: 4.8,
        isPublished: true,
      },
    ],
  };

  const all = getAllCatalogApps(cfg);
  assert.equal(all.length, 6);
  const resolved = resolveAppFromConfig(cfg, '/app/rose-scanner');
  assert.ok(resolved);
  assert.equal(resolved.sharePath, '/app/rose-scanner');
  assert.equal(resolved.title, 'Rose AI Scanner');
  assert.equal(resolved.rating, 4.8);
  assert.equal(resolved.apkFileSize, '24 MB');
  assert.equal(resolved.isBuiltin, false);
});

test('buildAppShareUrl and sanitizeAppSlug produce clean canonical share URLs', () => {
  assert.equal(sanitizeAppSlug(' Rose AI Studio!! '), 'rose-ai-studio');
  assert.equal(
    buildAppShareUrl('https://tradewithrose.ai.studio/', '/app/signals'),
    'https://tradewithrose.ai.studio/app/signals',
  );
});
