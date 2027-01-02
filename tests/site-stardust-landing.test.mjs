import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ejs from 'ejs';
import matter from 'gray-matter';
import { SHIP_STYLES } from '../projects/Space-Shooter/systems/shipLivery.js';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const landing = read('content/stardust/racer.md');
const launch = read('content/stardust/index.md');
const launchLayout = read('src/layouts/stardust-launch.ejs');
const home = read('content/index.md');

test('Stardust landing keeps the launch route and all garage family names', () => {
  assert.match(landing, /href="games\/stardust\/" data-sd-play>Play now/);
  for (const { name } of SHIP_STYLES) assert.ok(landing.includes(name), name);
  assert.match(landing, /own stats and hitbox/);
  assert.match(landing, /ranked weekly attempts/);
  assert.doesNotMatch(landing, /on the (live )?leaderboard|weekly leaderboard/);
  assert.doesNotMatch(landing, /ranked runs stay.*standard|builds are for practice/i);
});

test('landing separates network challenges, weekly ghosts and casual Dogfight', () => {
  assert.match(landing, /full network, send a challenge link/);
  assert.match(landing, /weekly track, race ghosts/);
  assert.match(landing, /Three-player matches are casual, with no saved rankings or match history/);
  assert.match(landing, /Tilt needs motion support and permission/);
  assert.match(landing, /sync status tells you when they're saved/);
});

test('landing preserves the leaderboard insertion point and labels older screenshots', () => {
  assert.equal(landing.split('<!-- sd-leaderboard -->').length, 2);
  assert.match(landing, /Earlier build screenshots/);
  assert.match(landing, /id="how-it-plays"/);
  assert.match(landing, /id="garage"/);
  assert.match(landing, /id="race-friends"/);
});

test('the home page leads with the new game and does not promote the browser racer', () => {
  assert.match(home, /free account to download it/);
  assert.doesNotMatch(home, /racer|games\/stardust|stardust\/weekly/);
  assert.doesNotMatch(home, />Next<|Friend challenges: find/);
});

test('the launch page carries the facts a player needs before downloading', () => {
  assert.match(launch, /64-bit Linux/);
  assert.match(launch, /Play-Friday\.tar\.gz/);
  assert.match(launch, /\.\/play-friday --written/);
  assert.match(launch, /9 GB/);
  assert.doesNotMatch(launch, /StardustEthereum\.exe|Windows protected|Windows, 64-bit|optional, Windows/);
  assert.match(launch, /MiniMax-Music3/);
  assert.match(launch, /ElevenLabs/);
  assert.match(launch, /maya1/);
  assert.match(launch, /free account<\/a> on this site/);
  assert.match(launch, /three ads, all for .*the bowl in the Church of Tim/);
  assert.doesNotMatch(launch, /racer\/|games\/stardust/);
  assert.doesNotMatch(launch, /<mark|Private draft|no ads/i);
});

test('old racer links on /stardust/ are forwarded for every section the racer page has', () => {
  const forwarded = launchLayout.match(/\^#\(([^)]+)\)/)[1].split('|');
  const racer = landing + read('src/layouts/stardust.ejs');
  for (const id of forwarded) assert.ok(racer.includes(`id="${id}"`), id);
});

const render = (settings = {}) => ejs.render(launchLayout, {
  frontmatter: settings, content: matter(launch).content,
  components: { head: '', nav: '', footer: '' }, siteRoot: '/'
});

test('preview has no download links until a Linux release is configured', () => {
  const actual = render(matter(launch).data);
  assert.match(actual, /Public downloads are not open yet/);
  assert.doesNotMatch(actual, /data-download-name|api\/stardust\/downloads|<!-- (on|off|when|unless)/);
  assert.match(actual, /three ads, all for/);
  const off = render();
  assert.doesNotMatch(off, /Tailscale|Church of Tim|stardust\/ai/);
  assert.match(off, /two ads, both for/);
  const on = render({ download_linux: 'https://example.com/linux', ai_page: true, friend_play: true });
  assert.match(on, /href="https:\/\/example\.com\/linux"/);
  assert.match(on, /href="stardust\/ai\/#sa-voices"/);
  assert.match(on, /Tailscale/);
  assert.doesNotMatch(on, /Public downloads are not open yet/);
  assert.throws(() => render({ download_linux: 'javascript:alert(1)' }), /https address/);
});

test('Friday includes local voice input, written replies and read-aloud', () => {
  for (const page of [launch, read('content/stardust/ai.md')]) {
    for (const word of ['LFM3', 'Kokoro', 'TinyASR', 'Whisper', '--written']) assert.ok(page.includes(word), word);
    assert.match(page, /microphone starts off/i);
    assert.doesNotMatch(page, /None of this is in|optional, Windows|voice pack/i);
  }
  for (const page of [launch, home, read('content/stardust/racer.md'), read('content/support.md'), read('scripts/stardust-downloads.js')]) {
    assert.doesNotMatch(page, /January 1, 2027|5 PM Pacific/i);
  }
});

test('the three stadium fights have recorded matches and posters', () => {
  const bouts = [...launch.matchAll(/href="(assets\/video\/friday\/[^"]+)" data-fight="([^"]+)".*?<img src="([^"]+)"/g)];
  assert.deepEqual(bouts.map(row => row[2]), ['Compass Plaza', 'Broken Transept', 'Casting Floor']);
  for (const row of bouts) {
    for (const path of [row[1], row[3]]) assert.ok(fs.statSync(new URL('../' + path, import.meta.url)).size > 0);
  }
  assert.doesNotMatch(launch, /stardust-ethereum\/(fight|arena)\.webp/);
});

test('the game can read its version file, and its Update button has somewhere to land', () => {
  assert.deepEqual(JSON.parse(read('assets/stardust/version.json')), { build: 1, name: 'Alpha 1', news: [] });
  assert.match(launch, /<section[^>]* id="get"/);
  const draw = (update_check) => ejs.render(launchLayout, { frontmatter: { update_check }, content: launch.slice(launch.indexOf('---', 4) + 3), components: { head: '', nav: '', footer: '' }, siteRoot: '/' });
  assert.match(draw(true), /looks at one small file on this site/);
  assert.doesNotMatch(draw(true), /sends nothing by itself|Nothing leaves your PC/);
  assert.match(draw(false), /does not check for updates at startup/);
  assert.match(render(matter(launch).data), /does not check for updates at startup/);
  assert.doesNotMatch(draw(false), /looks at one small file/);
});

test('gameplay clips: each one is there in two sizes, small enough, and never loaded by the page itself', async () => {
    const { readFileSync, statSync } = await import('node:fs');
    const page = readFileSync(new URL('../content/stardust/index.md', import.meta.url), 'utf8');
    const clips = [...page.matchAll(/data-clip="\/(assets\/video\/stardust-ethereum\/[\w-]+\.mp4)" data-clip-label="[^"]+"/g)].map((m) => m[1]);
    assert.equal(clips.length, 6);
    for (const clip of clips) {
        for (const file of [clip, clip.replace('.mp4', '-small.mp4')]) {
            assert.ok(statSync(new URL(`../${file}`, import.meta.url)).size < 3_000_000, file);
        }
    }
    assert.doesNotMatch(page, /<video/);
});

test('the standalone Summit time trial uses the site Hub and keeps its own leaderboard', () => {
  assert.match(launch, /id="summit-24"/);
  assert.match(launch, /Practice Summit 24\.sh/);
  assert.match(launch, /300 km\/h/);
  assert.match(launch, /3\.2 seconds within 15 m/);
  assert.match(launch, /self-reported/);
  assert.match(launchLayout, /data-summit-hub=/);
  const js = read('scripts/stardust-launch.js');
  assert.match(js, /\/api\/stardust\/summit24/);
  assert.match(js, /solo-300-v1/);
  assert.match(js, /credentials: 'omit'/);
  assert.match(read('content/privacy.md'), /Summit 24 practice/);
});
