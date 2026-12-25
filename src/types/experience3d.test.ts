import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTATION_INTERVAL_SEC,
  EXPERIENCE_3D_DESIGN_IDS,
  TRADING_BOT_3D_DESIGN_IDS,
  createCombinedHomepagePreviewAssignment,
  createDefaultExperience3DConfig,
  normalizeExperience3DRoute,
  reorderDesignIds,
  sanitizeExperience3DConfig,
} from './experience3d.ts';

test('default 3D Experience Manager enables Homepage (all 16 worlds) and Trading Bot app page (Rose AI Bot Bitcoin & Robots worlds)', () => {
  const cfg = createDefaultExperience3DConfig();
  assert.equal(cfg.defaultRotationIntervalSec, 40);
  assert.equal(cfg.pages['/'].enabled, true);
  assert.equal(cfg.pages['/'].desktopOnly, true);
  assert.equal(cfg.pages['/'].designIds.length, EXPERIENCE_3D_DESIGN_IDS.length);
  assert.equal(cfg.pages['/'].designIds[0], 'world-11-live-btc-robot-exchange');
  assert.equal(cfg.pages['/'].rotationIntervalSec, DEFAULT_ROTATION_INTERVAL_SEC);

  const botPage = cfg.pages['/app/trading-bot'];
  assert.ok(botPage, 'Trading Bot app page must have a default 3D assignment');
  assert.equal(botPage.enabled, true);
  assert.equal(botPage.desktopOnly, false);
  assert.deepEqual(botPage.designIds, [...TRADING_BOT_3D_DESIGN_IDS]);
  assert.equal(botPage.designIds[0], 'rose-bot-vault-3d');

  for (const [route, assignment] of Object.entries(cfg.pages)) {
    if (route === '/' || route === '/app/trading-bot') continue;
    assert.equal(assignment.enabled, false, `Inner route ${route} must start disabled`);
    assert.deepEqual(assignment.designIds, []);
    assert.equal(assignment.rotationIntervalSec, DEFAULT_ROTATION_INTERVAL_SEC);
  }
});

test('combined homepage preview assigns all created 3D designs together with 40-second rotation', () => {
  const combined = createCombinedHomepagePreviewAssignment();
  assert.equal(combined.enabled, true);
  assert.equal(combined.rotationIntervalSec, 40);
  assert.equal(combined.designIds.length, EXPERIENCE_3D_DESIGN_IDS.length);
  assert.ok(combined.designIds.length >= 16);
  assert.equal(combined.designIds[0], 'world-11-live-btc-robot-exchange');
});

test('sanitizer allows assigning many 3D designs to one page and reusing the same design across multiple pages', () => {
  const sanitized = sanitizeExperience3DConfig({
    defaultRotationIntervalSec: 40,
    pages: {
      '/': {
        enabled: true,
        designIds: [...EXPERIENCE_3D_DESIGN_IDS],
        rotationIntervalSec: 40,
      },
      '/about': {
        enabled: true,
        designIds: ['world-10-btc-crypto-ai-robot-trading', 'world-08-btc-eth-forex-trading'],
        rotationIntervalSec: 40,
      },
      '/contact': {
        enabled: true,
        designIds: ['world-10-btc-crypto-ai-robot-trading'],
        rotationIntervalSec: 40,
      },
      '/owner-admin': {
        enabled: true,
        designIds: ['world-10-btc-crypto-ai-robot-trading'],
      },
      '/../etc/passwd': {
        enabled: true,
        designIds: ['world-10-btc-crypto-ai-robot-trading'],
      },
    },
  });

  assert.equal(sanitized.pages['/'].enabled, true);
  assert.equal(sanitized.pages['/'].designIds.length, EXPERIENCE_3D_DESIGN_IDS.length);
  assert.deepEqual(sanitized.pages['/about'].designIds, [
    'world-10-btc-crypto-ai-robot-trading',
    'world-08-btc-eth-forex-trading',
  ]);
  assert.deepEqual(sanitized.pages['/contact'].designIds, [
    'world-10-btc-crypto-ai-robot-trading',
  ]);
  // Security checks: admin & traversal routes rejected
  assert.equal(sanitized.pages['/owner-admin'], undefined);
  assert.equal(sanitized.pages['/../etc/passwd'], undefined);
  assert.equal(normalizeExperience3DRoute('/p/custom-landing/'), '/p/custom-landing');
  assert.equal(normalizeExperience3DRoute('/api/secret'), null);
});

test('reorderDesignIds reorders assigned worlds cleanly without mutating original array', () => {
  const original = [
    'world-10-btc-crypto-ai-robot-trading',
    'world-09-all-crypto-tokens-trading',
    'world-08-btc-eth-forex-trading',
  ] as const;
  const moved = reorderDesignIds(original, 2, 0);
  assert.deepEqual(moved, [
    'world-08-btc-eth-forex-trading',
    'world-10-btc-crypto-ai-robot-trading',
    'world-09-all-crypto-tokens-trading',
  ]);
  assert.equal(original[0], 'world-10-btc-crypto-ai-robot-trading');
});
