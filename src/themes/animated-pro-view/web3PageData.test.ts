import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEB3_CORE_SERVICES,
  WEB3_COUNTERS,
  WEB3_EXTENDED_OFFERINGS,
  WEB3_FAQS,
  WEB3_FIRM_HIGHLIGHTS,
  WEB3_HERO,
  WEB3_PILLARS,
  WEB3_WORK_ITEMS,
  validateWeb3BriefForm,
} from './web3PageData';

test('Web 3.0 page data contains every requested section with complete items', () => {
  assert.equal(WEB3_HERO.headline, 'Bring The Change');
  assert.equal(WEB3_EXTENDED_OFFERINGS.length, 6);
  assert.equal(WEB3_PILLARS.length, 4);
  assert.equal(WEB3_CORE_SERVICES.length, 5);
  assert.equal(WEB3_COUNTERS.length, 4);
  assert.equal(WEB3_FIRM_HIGHLIGHTS.length, 4);
  assert.equal(WEB3_FAQS.length, 4);
  assert.equal(WEB3_WORK_ITEMS.length, 3);
});

test('Web 3.0 copy consistently uses Trade With Rose branding', () => {
  const serialized = JSON.stringify({
    WEB3_HERO,
    WEB3_CORE_SERVICES,
    WEB3_FAQS,
  });
  assert.equal(/digitalroar/i.test(serialized), false);
  assert.equal(serialized.includes('Trade With Rose'), true);
});

test('validateWeb3BriefForm enforces required inputs accurately', () => {
  assert.ok(
    validateWeb3BriefForm({
      name: 'A',
      email: 'bad',
      phone: '123',
      messenger: '',
      idea: '',
      budget: 'Undecided',
      referral: 'Google',
    }),
  );

  assert.equal(
    validateWeb3BriefForm({
      name: 'Niqash Rose',
      email: 'niqashrose12@gmail.com',
      phone: '+971 55 168 2166',
      messenger: '@tradewithrose',
      idea: 'Build a custom Web 3.0 multi-chain trading dashboard and NFT launchpad.',
      budget: '$20,000 - $50,000',
      referral: 'Google',
    }),
    null,
  );
});
