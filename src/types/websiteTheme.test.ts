import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGE_WEBSITE_THEME_IDS,
  applyWebsiteThemeAction,
  createDefaultWebsiteThemeState,
  sanitizeWebsiteThemeState,
} from './websiteTheme.ts';

test('default gallery keeps live Animated Pro View active and all new 3D homepage & page designs Pending Approval', () => {
  const state = createDefaultWebsiteThemeState();
  assert.equal(state.activeThemeId, 'animated-pro-view');
  assert.deepEqual(state.activePageThemes, {
    services: null,
    web3: null,
    intelligence: null,
  });
  assert.equal(state.themes['original-view'].approvalStatus, 'approved');
  assert.equal(state.themes['animated-pro-view'].approvalStatus, 'approved');

  const pendingIds = [
    'intelligence-universe',
    'robotics-empire',
    'autonomous-trading-universe',
    'future-tech-metropolis',
    'services-universe',
    'web3-dimension',
    'ai-intelligence-lab',
    'world-03-robotic-trading-floor',
    'world-04-future-trading-city',
    'world-05-crypto-trading-mining',
    'world-06-crypto-data-trading',
    'world-07-crypto-ai-robot-nexus',
    'world-08-btc-eth-forex-trading',
    'world-09-all-crypto-tokens-trading',
    'world-10-btc-crypto-ai-robot-trading',
    'world-11-live-btc-robot-exchange',
  ] as const;

  for (const id of pendingIds) {
    assert.equal(state.themes[id].approvalStatus, 'pending_approval', `${id} must start pending`);
  }
});

test('cannot activate any unapproved homepage or dedicated page design before owner approval', () => {
  const initial = createDefaultWebsiteThemeState();
  for (const id of [
    'intelligence-universe',
    'robotics-empire',
    'services-universe',
    'web3-dimension',
    'ai-intelligence-lab',
    'world-03-robotic-trading-floor',
    'world-04-future-trading-city',
    'world-05-crypto-trading-mining',
    'world-06-crypto-data-trading',
    'world-07-crypto-ai-robot-nexus',
    'world-08-btc-eth-forex-trading',
    'world-09-all-crypto-tokens-trading',
    'world-10-btc-crypto-ai-robot-trading',
    'world-11-live-btc-robot-exchange',
  ] as const) {
    const res = applyWebsiteThemeAction(initial, 'activate', id, 'niqashrose12@gmail.com');
    assert.equal(res.ok, false, `${id} should not activate unapproved`);
  }
});

test('sanitizer blocks unapproved page-level overrides and keeps live site untouched', () => {
  const sanitized = sanitizeWebsiteThemeState({
    activeThemeId: 'robotics-empire',
    activePageThemes: {
      services: 'services-universe',
      web3: 'web3-dimension',
      intelligence: 'ai-intelligence-lab',
    },
    themes: {
      'animated-pro-view': { approvalStatus: 'approved' },
      'robotics-empire': { approvalStatus: 'pending_approval' },
      'services-universe': { approvalStatus: 'pending_approval' },
      'web3-dimension': { approvalStatus: 'pending_approval' },
      'ai-intelligence-lab': { approvalStatus: 'pending_approval' },
    },
  });
  assert.equal(sanitized.activeThemeId, 'animated-pro-view');
  assert.deepEqual(sanitized.activePageThemes, {
    services: null,
    web3: null,
    intelligence: null,
  });
});

test('dedicated page designs approve, activate independently per page, and roll back cleanly without disturbing live homepage', () => {
  let state = createDefaultWebsiteThemeState();

  for (const id of PAGE_WEBSITE_THEME_IDS) {
    const page = state.themes[id].targetPage as 'services' | 'web3' | 'intelligence';
    const approved = applyWebsiteThemeAction(state, 'approve', id, 'niqashrose12@gmail.com');
    assert.equal(approved.ok, true);
    if (!approved.ok) return;
    assert.equal(approved.state.activeThemeId, 'animated-pro-view');
    assert.equal(approved.state.activePageThemes[page], null);

    const activated = applyWebsiteThemeAction(approved.state, 'activate', id, 'niqashrose12@gmail.com');
    assert.equal(activated.ok, true);
    if (!activated.ok) return;
    assert.equal(activated.state.activeThemeId, 'animated-pro-view');
    assert.equal(activated.state.activePageThemes[page], id);

    const rolledBack = applyWebsiteThemeAction(activated.state, 'rollback', id, 'niqashrose12@gmail.com');
    assert.equal(rolledBack.ok, true);
    if (!rolledBack.ok) return;
    assert.equal(rolledBack.state.activePageThemes[page], null);
    assert.equal(rolledBack.state.themes[id].approvalStatus, 'approved');
    state = rolledBack.state;
  }
});

test('cannot revoke Original View baseline theme', () => {
  const initial = createDefaultWebsiteThemeState();
  const res = applyWebsiteThemeAction(initial, 'revoke_approval', 'original-view', 'niqashrose12@gmail.com');
  assert.equal(res.ok, false);
});
