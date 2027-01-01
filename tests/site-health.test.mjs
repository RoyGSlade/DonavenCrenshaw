import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES_IPS, certProblem, dnsProblem } from '../scripts/checkSiteHealth.mjs';

const now = Date.parse('2026-12-31T00:00:00Z');

test('direct GitHub Pages DNS passes in any order', () => {
  assert.equal(dnsProblem([...PAGES_IPS].reverse()), null);
});

test('proxied, partial and empty DNS are reported', () => {
  assert.match(dnsProblem(['104.21.1.1', '172.67.1.1']), /DNS only/);
  assert.match(dnsProblem(PAGES_IPS.slice(1)), /DNS only/);
  assert.match(dnsProblem([]), /found nothing/);
});

test('certificates are flagged before they expire, and when unreadable', () => {
  assert.equal(certProblem('h', 'Mar 31 00:00:00 2027 GMT', now), null);
  assert.match(certProblem('h', 'Jan 10 00:00:00 2027 GMT', now), /10 days left/);
  assert.match(certProblem('h', 'Dec 27 00:00:00 2026 GMT', now), /-4 days left/);
  assert.match(certProblem('h', undefined, now), /Renewal is stuck/);
});
