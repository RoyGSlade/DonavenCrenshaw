// The Stardust story cards on the account page (scripts/account-story.js): the game's save summary, read as the hub
// returns it from the voyage slot, becomes the Story rows, the Achievements grid and the empty states.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
    readSummary, achievementTiles, achievementCount, storyRows, earnedDate, glyphFor, GLYPHS,
    STORY_EMPTY, EVENTS_EMPTY, SUMMARY_VERSION
} from '../scripts/account-story.js';

const A = (id, name, line, at = null, secret = false) => ({ id, name, line, secret, at });
// Shaped like the game's voyage/accountCard.js output (version 1), as the hub answers GET /games/stardust/saves/voyage.
const body = (summary) => ({ slot: 'voyage', version: 4, updatedAt: '2026-12-09T20:00:00Z', data: { money: 320, summary } });
const SUMMARY = {
    v: 1,
    chapter: { n: 4, of: 6, title: 'The Eighth Gunner', finished: false },
    crew: { staying: 3, of: 3, names: ['Nessa', 'Pip', 'Reck'], lost: 0, decided: true },
    credits: 3420,
    ship: { state: 'running', words: 'Running, 3,500 cr owed' },
    achievements: [
        A('third-shift', 'Third Shift', 'Finish the mop job.', Date.UTC(2026, 11, 9, 18)),
        A('forklift-certified', 'Forklift Certified', 'Stow the whole hold.'),
        A('ghost-in-the-vents', 'Ghost in the Vents', 'Clear the raid without being seen.'),
        A('not-with-a-mop', 'Not With a Mop', 'Win the raid fight.', Date.UTC(2026, 11, 9, 19)),
        A('seal-breaker', null, null, null, true)
    ]
};

test('readSummary: version 1 only, cleaned; no summary, a wrong version or junk reads as nothing to show', () => {
    const s = readSummary(body(SUMMARY));
    assert.equal(s.credits, 3420);
    assert.deepEqual(s.chapter, { n: 4, of: 6, title: 'The Eighth Gunner', finished: false, shipLost: false });
    assert.equal(s.achievements.length, 5);
    assert.equal(readSummary(body({ ...SUMMARY, v: 2 })), null);
    assert.equal(readSummary({ data: { money: 5 } }), null, 'an older save with no summary');
    assert.equal(readSummary(null), null);
    assert.equal(readSummary({ data: { summary: 'x' } }), null);
    const junk = readSummary(body({ v: 1, credits: -5, achievements: [{ id: 'BAD ID' }, { id: 'ok', name: 'x'.repeat(200) }, 7], crew: { names: [1, 'Pip'] } }));
    assert.equal(junk.credits, 0);
    assert.deepEqual(junk.achievements.map((a) => a.id), ['ok']);
    assert.equal(junk.achievements[0].name.length, 40);
    assert.deepEqual(junk.crew.names, ['Pip']);
    assert.equal(SUMMARY_VERSION, 1);
});

test('the grid: earned in colour with a date, locked as silhouettes with their names, secrets as ???; earned first', () => {
    const tiles = achievementTiles(readSummary(body(SUMMARY)));
    assert.deepEqual(tiles.map((t) => [t.id, t.state]), [
        ['third-shift', 'earned'], ['not-with-a-mop', 'earned'],
        ['forklift-certified', 'locked'], ['ghost-in-the-vents', 'locked'],
        ['seal-breaker', 'secret']
    ]);
    assert.equal(tiles[0].date, 'Dec 9, 2026');
    assert.equal(tiles[2].name, 'Forklift Certified'); assert.equal(tiles[2].date, '');
    assert.equal(tiles[4].name, '???'); assert.equal(tiles[4].glyph, null, 'a secret gives nothing away');
    assert.match(tiles[4].line, /secret/i);
    assert.deepEqual(achievementCount(readSummary(body(SUMMARY))), { earned: 2, total: 5 });
    // An earned secret shows in full.
    const opened = achievementTiles(readSummary(body({ ...SUMMARY, achievements: [A('seal-breaker', 'Seal Breaker', 'Open the Genesis book.', 5, true)] })));
    assert.deepEqual([opened[0].state, opened[0].name], ['earned', 'Seal Breaker']);
});

test('the Story card: chapter, crew kept, credits and ship in plain words', () => {
    assert.deepEqual(storyRows(readSummary(body(SUMMARY))), [
        ['Chapter', 'Chapter 4 of 6', 'The Eighth Gunner'],
        ['Crew kept', '3 of 3', 'Nessa, Pip, Reck stayed'],
        ['Credits', '3,420 cr', 'In your Voyage wallet'],
        ['Ship', 'Running, 3,500 cr owed', 'The Tin Duchess']
    ]);
    const early = storyRows(readSummary(body({ ...SUMMARY, chapter: { n: 1, of: 6, title: 'Third Shift' }, crew: { staying: 1, of: 3, names: ['Reck'], decided: false } })));
    assert.deepEqual(early[1], ['Crew kept', 'All aboard', 'The raid decides who stays'], 'before the raid nobody has chosen');
    const done = storyRows(readSummary(body({ ...SUMMARY, chapter: { n: 6, of: 6, title: 'Day Five', finished: true } })));
    assert.equal(done[0][1], 'Opening complete');
    const lost = storyRows(readSummary(body({ ...SUMMARY, chapter: { n: 3, of: 6, title: 'The Raid', finished: true, shipLost: true }, crew: { staying: 0, of: 3, names: [], decided: true } })));
    assert.deepEqual(lost[0], ['Chapter', 'Chapter 3 of 6', 'The Raid: the ship was lost']);
    assert.equal(lost[1][2], 'Nobody stayed');
});

test('words and glyphs: plain empty states, a date only for a real time, a glyph for every story achievement', () => {
    assert.match(STORY_EMPTY, /^No story yet\./);
    assert.match(EVENTS_EMPTY, /Tournaments aren’t running yet/);
    assert.equal(earnedDate(null), ''); assert.equal(earnedDate(0), '');
    for (const id of ['third-shift', 'forklift-certified', 'ghost-in-the-vents', 'not-with-a-mop', 'nobody-left-behind', 'full-crew', 'she-runs', 'debt-free', 'bot-brawler', 'seal-breaker']) assert.ok(GLYPHS[id], id);
    assert.equal(glyphFor('unknown'), GLYPHS['not-with-a-mop']);
});

test('the page has the three cards with their empty states, and the script wires the voyage slot', () => {
    const ejs = fs.readFileSync(new URL('../src/layouts/account.ejs', import.meta.url), 'utf8');
    for (const id of ['id="story"', 'id="achievements"', 'id="events"', 'data-acct-story-empty', 'data-acct-ach-grid', 'data-acct-events-empty']) assert.ok(ejs.includes(id), id);
    assert.ok(ejs.includes(STORY_EMPTY), 'the page and the script start with the same empty words');
    assert.ok(ejs.includes(EVENTS_EMPTY));
    const js = fs.readFileSync(new URL('../scripts/account.js', import.meta.url), 'utf8');
    assert.match(js, /loadStory\(\)/);
    assert.match(fs.readFileSync(new URL('../scripts/social.js', import.meta.url), 'utf8'), /voyageSave: \(\) => hub\('\/games\/stardust\/saves\/voyage'\)/);
    // The build copies scripts by name: a module account.js imports but the build skips leaves the page stuck on "Checking your session".
    const build = fs.readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
    for (const [, name] of js.matchAll(/from '\.\/([a-z0-9-]+\.js)'/g)) assert.ok(build.includes(`'${name}'`), `build.mjs copies ${name}`);
});
