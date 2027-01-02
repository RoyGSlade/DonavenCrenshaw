import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { plan, sizeText, signUpPath } from '../scripts/stardust-downloads.js';
import { safeReturnPath } from '../scripts/social.js';

const names = ['stardust-alpha-windows', 'stardust-alpha-linux', 'stardust-voice-pack-windows'];
const opts = { hubOrigin: 'https://hub.test' };
const answer = (data) => ({ ok: true, data: { state: 'open', needs: null, files: [{ id: 'windows', bytes: 994e6 }, { id: 'voice', bytes: 1.33e9 }], ...data } });

test('only a signed-in visitor gets download links, and only those are counted', () => {
    const open = plan(answer(), names, opts);
    assert.deepEqual(open.links, { 'stardust-alpha-windows': 'https://hub.test/api/stardust/downloads/windows', 'stardust-alpha-linux': null, 'stardust-voice-pack-windows': 'https://hub.test/api/stardust/downloads/voice' });
    assert.equal(open.count, true);
    const guest = plan(answer({ needs: 'account' }), names, opts);
    assert.ok(Object.values(guest.links).every((href) => href === signUpPath('/')));
    assert.equal(guest.count, false);
});

test('every other answer switches the buttons off and says why', () => {
    for (const [res, message, retry] of [
        [{ ok: false, offline: true, data: null }, 'offline', true],
        [answer({ state: 'soon', needs: 'account' }), 'soon', false],
        [answer({ needs: 'age' }), 'age', false],
        [answer({ needs: 'young' }), 'young', false],
        [answer({ state: 'unavailable', files: [] }), 'unavailable', true],
    ]) {
        const next = plan(res, names, opts);
        assert.deepEqual([next.message, next.retry, next.count], [message, retry, false]);
        assert.ok(Object.values(next.links).every((href) => href === null), message);
    }
});

test('sizes read naturally', () => {
    assert.equal(sizeText(994e6), '994 MB');
    assert.equal(sizeText(1.33e9), '1.3 GB');
    assert.equal(sizeText(0), '');
});

test('the sign-up form asks for updates separately and never ticks the box', async () => {
    const form = (await readFile(new URL('../src/layouts/account.ejs', import.meta.url), 'utf8')).split('id="acct-signup"')[1].split('</form>')[0];
    assert.match(form, /name="updatesEmail" type="checkbox"/);
    assert.doesNotMatch(form, /\bchecked\b/);
});

test('no page points at a file directly', async () => {
    const page = await readFile(new URL('../content/stardust/index.md', import.meta.url), 'utf8');
    for (const [, url] of page.matchAll(/^download_\w+: "(.+)"$/gm)) assert.match(url, /^https:\/\/api\.donavencrenshaw\.com\/api\/stardust\/downloads\/(windows|linux|voice)$/);
});

test('signing in only ever returns to a page on this site', () => {
    const origin = 'https://donavencrenshaw.com';
    assert.equal(safeReturnPath('/stardust/?a=1#get', origin), '/stardust/?a=1#get');
    for (const bad of [null, '', 'https://other.example/', '//other.example', '/.//other.example', '/%2e//other.example',
        '/a/..//other.example', '/\t/other.example', '/\n/other.example', '/\\other.example', 'javascript:alert(1)']) {
        assert.equal(safeReturnPath(bad, origin), null, JSON.stringify(bad));
    }
});

test('before the opening, only somebody without an account is offered sign-up', () => {
    assert.equal(plan(answer({ state: 'soon', needs: 'account' }), names, opts).signUp, signUpPath('/'));
    assert.equal(plan(answer({ state: 'soon' }), names, opts).signUp, undefined);
});
