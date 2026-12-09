import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const privacy = fs.readFileSync(new URL('../content/privacy.md', import.meta.url), 'utf8');

test('the privacy page names Cloudflare Web Analytics as the outside company counting visits', () => {
  const start = privacy.indexOf('<h2 id="cloudflare-web-analytics">');
  const next = privacy.indexOf('## underplain products');
  assert.ok(start > 0 && next > start, 'Cloudflare section sits before underplain products');
  const section = privacy.slice(start, next);
  for (const phrase of ['outside company', 'static.cloudflareinsights.com', 'not in this site\'s source code', 'Who sees it:', 'own privacy policy']) {
    assert.ok(section.includes(phrase), phrase);
  }
  // Cloudflare's docs do not say the beacon honours DNT or GPC, so the page must not promise it.
  assert.match(section, /makes no promise that Cloudflare's script respects Do Not Track or Global Privacy Control/);
});

test('the privacy page no longer says the site has no third-party analytics', () => {
  assert.doesNotMatch(privacy, /no third-party analytics/i);
  assert.doesNotMatch(privacy, /no outside company is involved\./);
  assert.match(privacy, /\(see \[Cloudflare Web Analytics\]\(#cloudflare-web-analytics\)\)/);
});
