import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIGITAL_FINE_TUNED_HEADER,
  FINE_TUNED_LETS_TALK,
  FINE_TUNED_SERVICES,
} from './servicesShowcaseData.ts';

test('FINE_TUNED_SERVICES includes all 5 requested services in alternating order', () => {
  assert.equal(FINE_TUNED_SERVICES.length, 5);
  assert.deepEqual(
    FINE_TUNED_SERVICES.map((s) => s.title),
    ['Blockchain', 'Mobile App Development', 'Web Development', 'Design', 'Marketing'],
  );
  assert.deepEqual(
    FINE_TUNED_SERVICES.map((s) => s.artworkSide),
    ['left', 'right', 'left', 'right', 'left'],
  );
});

test('Blockchain section uses Trade With Rose branding instead of DRS', () => {
  const blockchain = FINE_TUNED_SERVICES[0];
  const joined = blockchain.paragraphs.join(' ');
  assert.match(joined, /Trade With Rose/);
  assert.doesNotMatch(joined, /\bDRS\b/);
});

test('Header and Let\'s Talk CTA metadata match required copy', () => {
  assert.equal(DIGITAL_FINE_TUNED_HEADER.titleWords.join(' '), 'Digital Fine Tuned.');
  assert.match(DIGITAL_FINE_TUNED_HEADER.subtitle, /unique goals and desired outcomes/);
  assert.equal(FINE_TUNED_LETS_TALK.heading, "Let's Talk");
  assert.match(FINE_TUNED_LETS_TALK.subtitle, /Unleash your digital potential/);
});
