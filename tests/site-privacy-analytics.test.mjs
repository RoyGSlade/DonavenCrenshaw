import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const privacy = read('content/privacy.md');
const section = (id, next) => privacy.slice(privacy.indexOf(`<h2 id="${id}">`), privacy.indexOf(next));

// The apex is DNS only (DOMAIN_SETUP.md), so Cloudflare no longer adds its script to
// the pages. Turning its proxy or a manual beacon back on means disclosing it here.
test('the page does not claim a Cloudflare script that is no longer there', () => {
  assert.doesNotMatch(privacy, /cloudflareinsights|Cloudflare Web Analytics/);
  assert.match(read('DOMAIN_SETUP.md'), /DNS only/);
  assert.doesNotMatch(read('src/components/head.ejs'), /cloudflareinsights/);
});

test('everything scripts/visits.js sends is disclosed', () => {
  const visits = section('visit-counts', '<h2 id="donations">');
  for (const phrase of ['page views', 'visitors for each day', 'seconds a page was on screen', 'download links', 'clicks to other sites', 'by country', 'random key', 'Do Not Track', 'no cookies']) {
    assert.ok(visits.includes(phrase), phrase);
  }
  assert.doesNotMatch(privacy, /cannot tell one visitor from another/);
});

test('the donations section says what is kept and when a name is shown', () => {
  const donations = section('donations', '## underplain products');
  for (const phrase of ['does not keep your name, email or message', 'your username is not kept', 'only if you made your support public', 'never shows the amount']) assert.ok(donations.includes(phrase), phrase);
});
