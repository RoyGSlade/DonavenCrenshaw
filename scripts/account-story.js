// The Stardust story on the account page: the Story card, the Achievements grid and the Events card.
//
// The game keeps a small summary of its Voyage save in the save itself (save.summary, version 1: the game's
// voyage/accountCard.js), and the save rides to the hub's `voyage` slot. This file reads that slot's answer and
// turns it into what the cards show. Nothing here knows the game's rules; it only draws what the summary says.
// Everything is written with textContent by the caller, never as HTML.

export const SUMMARY_VERSION = 1;

// One glyph per achievement for its badge (24 x 24, stroke only). An unknown id gets the star.
const STAR = 'M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9L9.6 8z';
export const GLYPHS = {
    'third-shift': 'M14 3l-6 12M6 15h6l-1 6H7zM3 21h14',
    'forklift-certified': 'M4 18V8h6l3 5v5M4 13h9M15 6v12h6M17 10h4M7 21a1.5 1.5 0 1 0 0-.1M13 21a1.5 1.5 0 1 0 0-.1',
    'ghost-in-the-vents': 'M5 21V11a7 7 0 0 1 14 0v10l-2.5-2-2.3 2-2.2-2-2.3 2-2.2-2zM9.5 11h.1M14.5 11h.1',
    'not-with-a-mop': STAR,
    'nobody-left-behind': 'M7 12h4l2-3 3 6 2-3h3M3 12h2',
    'full-crew': 'M8 11a3 3 0 1 0 0-.1M16 11a3 3 0 1 0 0-.1M12 8a3 3 0 1 0 0-.1M3 21c0-3 2.5-5 5-5M21 21c0-3-2.5-5-5-5M7 21c0-3 2-5.5 5-5.5s5 2.5 5 5.5',
    'she-runs': 'M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-5 .5 2 1.5 3 3 3-1-3 0-5 0-8z',
    'debt-free': 'M12 3v18M16 7.5C15 6 13.7 5.5 12 5.5c-2.2 0-4 1.2-4 3s1.8 2.6 4 3.2 4 1.4 4 3.3-1.8 3-4 3c-1.8 0-3.2-.6-4.2-2',
    'bot-brawler': 'M6 9h12v9H6zM12 9V5M10 5h4M9.5 13h.1M14.5 13h.1M3 13h3M18 13h3M9 18v3M15 18v3',
    'seal-breaker': 'M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v14'
};
export const glyphFor = (id) => GLYPHS[id] || STAR;

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const text = (v, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const whole = (v, lo = 0, hi = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.trunc(v))) : null);

/** The hub's GET /games/stardust/saves/voyage answer -> a clean summary, or null when there is none to show. */
export function readSummary(body) {
    const s = body?.data?.summary;
    if (!isObject(s) || s.v !== SUMMARY_VERSION) return null;
    const chapter = isObject(s.chapter) ? s.chapter : {};
    const crew = isObject(s.crew) ? s.crew : {};
    const ship = isObject(s.ship) ? s.ship : {};
    const list = Array.isArray(s.achievements) ? s.achievements : [];
    return {
        chapter: { n: whole(chapter.n, 1, 99) ?? 1, of: whole(chapter.of, 1, 99) ?? 6, title: text(chapter.title), finished: Boolean(chapter.finished), shipLost: Boolean(chapter.shipLost) },
        crew: { staying: whole(crew.staying, 0, 9) ?? 0, of: whole(crew.of, 1, 9) ?? 3, names: (Array.isArray(crew.names) ? crew.names : []).map((n) => text(n, 24)).filter(Boolean).slice(0, 9), decided: Boolean(crew.decided) },
        credits: whole(s.credits) ?? 0,
        ship: { state: text(ship.state, 16) || 'intact', words: text(ship.words) || '' },
        achievements: list.filter((a) => isObject(a) && typeof a.id === 'string' && /^[a-z0-9-]{1,48}$/.test(a.id)).slice(0, 40).map((a) => ({
            id: a.id, name: text(a.name, 40), line: text(a.line, 120), secret: Boolean(a.secret), at: whole(a.at, 1)
        }))
    };
}

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
/** "Dec 9, 2026", or '' for no date. */
export const earnedDate = (ms) => (Number.isFinite(ms) && ms > 0 ? DATE.format(new Date(ms)) : '');

/**
 * The grid: one tile per achievement, earned first.
 *   state 'earned'  name, line, date
 *   state 'locked'  name and line, drawn as a silhouette
 *   state 'secret'  '???' and a hint that it is secret
 */
export function achievementTiles(summary) {
    const tiles = (summary?.achievements || []).map((a) => {
        if (a.at) return { id: a.id, state: 'earned', name: a.name || 'Achievement', line: a.line || '', date: earnedDate(a.at), glyph: glyphFor(a.id) };
        if (a.secret || !a.name) return { id: a.id, state: 'secret', name: '???', line: 'A secret. Keep exploring.', date: '', glyph: null };
        return { id: a.id, state: 'locked', name: a.name, line: a.line || '', date: '', glyph: glyphFor(a.id) };
    });
    const rank = { earned: 0, locked: 1, secret: 2 };
    return tiles.map((t, i) => [t, i]).sort((a, b) => rank[a[0].state] - rank[b[0].state] || a[1] - b[1]).map(([t]) => t);
}

/** "3 of 10" for the grid's heading. */
export function achievementCount(summary) {
    const list = summary?.achievements || [];
    return { earned: list.filter((a) => a.at).length, total: list.length };
}

const credits = (n) => `${n.toLocaleString('en-US')} cr`;

/** The Story card's four rows: [label, value, sub]. */
export function storyRows(summary) {
    const { chapter, crew, ship } = summary;
    const chapterValue = chapter.finished && !chapter.shipLost ? 'Opening complete' : `Chapter ${chapter.n} of ${chapter.of}`;
    const chapterSub = chapter.shipLost ? `${chapter.title || 'The opening'}: the ship was lost` : (chapter.title || '');
    const crewValue = crew.decided ? `${crew.staying} of ${crew.of}` : 'All aboard';
    const crewSub = crew.decided ? (crew.names.length ? `${crew.names.join(', ')} stayed` : 'Nobody stayed') : 'The raid decides who stays';
    return [
        ['Chapter', chapterValue, chapterSub],
        ['Crew kept', crewValue, crewSub],
        ['Credits', credits(summary.credits), 'In your Voyage wallet'],
        ['Ship', ship.words || 'The Tin Duchess', 'The Tin Duchess']
    ];
}

// The account page's empty states, in one place so the tests and the page say the same thing.
export const STORY_EMPTY = 'No story yet. Play Stardust signed in and your chapter, crew and ship show here.';
export const STORY_OFFLINE = 'Couldn’t reach your story right now. It’s safe in your save; try again later.';
export const EVENTS_EMPTY = 'Tournaments aren’t running yet. When the first one opens, your placings show here.';
