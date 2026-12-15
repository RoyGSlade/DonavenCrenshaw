import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ejs from 'ejs';
import { cleanKofiGoal } from '../scripts/kofiGoal.mjs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const support = { channels: [{ id: 'ko-fi', url: 'https://ko-fi.com/donavencrenshaw' }] };
const render = (kofiGoal) => ejs.render(read('src/components/kofi-goal.ejs'), { data: { kofiGoal, support } });

test('a good snapshot becomes a bar with money text and a capped percent', () => {
    assert.deepEqual(cleanKofiGoal({ month: '2026-12', goalUSD: 45, raisedUSD: 15.5, payments: 3, name: 'Secret' }), {
        month: '2026-12', monthLabel: 'December 2026', goalUSD: 45, raisedUSD: 15.5, goalText: '$45', raisedText: '$15.50', percent: 34, payments: 3,
    });
    assert.equal(cleanKofiGoal({ month: '2026-12', goalUSD: 45, raisedUSD: 90 }).percent, 100);
});

test('missing or odd data means no bar, never a made-up number', () => {
    for (const bad of [null, undefined, 'x', {}, { month: '2026-13', goalUSD: 45, raisedUSD: 1 }, { month: '2026-12', goalUSD: 0, raisedUSD: 1 },
        { month: '2026-12', goalUSD: 45, raisedUSD: -1 }, { month: 'Dec', goalUSD: 45, raisedUSD: 1 }]) {
        assert.equal(cleanKofiGoal(bad), null, JSON.stringify(bad));
    }
});

test('the component prints the totals and the Ko-fi link, and nothing without data', () => {
    const html = render(cleanKofiGoal({ month: '2026-12', goalUSD: 45, raisedUSD: 20, payments: 2 }));
    assert.match(html, /\$20 of \$45 on Ko-fi/);
    assert.match(html, /December 2026/);
    assert.match(html, /role="progressbar"[^>]*aria-valuenow="20"/);
    assert.match(html, /href="https:\/\/ko-fi\.com\/donavencrenshaw"/);
    assert.equal(render(null).trim(), '');
});

test('the Support page and the home page both include the bar', () => {
    assert.match(read('content/support.md'), /^kofi_goal: true$/m);
    assert.match(read('src/layouts/default.ejs'), /frontmatter\.kofi_goal[\s\S]*include\('kofi-goal'\)/);
    assert.match(read('src/layouts/home.ejs'), /include\('kofi-goal'\)/);
});
