import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAppThemePreset } from './appThemeLogic.ts';

test('each of the 5 official apps resolves to a distinct visual variant, layout, and animated CTA', () => {
  const ids = [
    'signals',
    'trading-bot',
    'academy',
    'rose-ai-studio',
    'rose-ai-business',
  ];

  const presets = ids.map((id) => resolveAppThemePreset(id));
  const variants = new Set(presets.map((p) => p.variant));
  const layouts = new Set(presets.map((p) => p.layoutMode));
  const ctaAnimations = new Set(presets.map((p) => p.ctaAnimation));
  const primaryAccents = new Set(presets.map((p) => p.accentPrimary));

  assert.equal(variants.size, 5, 'Every app must have a distinct theme variant');
  assert.equal(layouts.size, 5, 'Every app must have a distinct hero layout mode');
  assert.equal(ctaAnimations.size, 5, 'Every app must have a distinct animated download button style');
  assert.equal(primaryAccents.size, 5, 'Every app must have a distinct signature accent color');

  for (const preset of presets) {
    assert.ok(preset.modules.length >= 3, `${preset.variant} should include 3 interactive modules`);
    assert.ok(preset.proofMetrics.length >= 3, `${preset.variant} should include 3 proof metrics`);
  }
});

test('aliases and custom apps resolve deterministically with safe fallback', () => {
  assert.equal(resolveAppThemePreset('studio').variant, 'studio-prism');
  assert.equal(resolveAppThemePreset('business-manager').variant, 'business-command');
  assert.equal(resolveAppThemePreset('custom-future-app').variant, 'custom-showcase');
});
