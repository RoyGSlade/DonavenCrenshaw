// The browser racer's page, /stardust/racer/: the sign-in prompt before Play, and
// the custom track's countdown. The leaderboard left this site; it comes back
// inside Stardust: Ethereum. The hub still keeps every pilot's times.

const tag = document.querySelector('script[data-hub]');
const HUB = (tag?.dataset.hub || 'https://api.donavencrenshaw.com').replace(/\/+$/, '');

async function getJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(url, { credentials: 'include', cache: 'no-store', signal: controller.signal });
        return res.ok ? await res.json() : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

// Who is signed in. null means the hub didn't answer, which is different from
// a guest ({ user: null }).
const sessionPromise = getJson(`${HUB}/api/users/session`);

// Guests who press Play are told their times won't be saved and offered sign-in
// first. Signed-in pilots, and everyone while the hub is asleep, go straight in.
const gate = document.querySelector('[data-sd-gate]');
if (gate && typeof gate.showModal === 'function') {
    for (const link of document.querySelectorAll('a[href$="/games/stardust/"]:not([data-sd-guest])')) {
        link.addEventListener('click', async (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const session = await sessionPromise;
            if (!session || session.user) {
                location.assign(link.href);
                return;
            }
            gate.showModal();
        });
    }
    gate.addEventListener('click', (event) => {
        if (event.target === gate) gate.close();
    });
}

// The custom track section: a live countdown until releaseAt, then Play.
// The page is built with the release date written out, so it still reads right
// with JavaScript off. data-ready="false" (the placeholder, or a track that
// fails its checks) never opens.
async function initCustomTrack() {
    const section = document.querySelector('[data-sd-custom]');
    if (!section) return;
    let releaseCountdown;
    try {
        ({ releaseCountdown } = await import('../games/stardust/systems/customTrack.js'));
    } catch {
        return;
    }
    const status = section.querySelector('[data-sd-custom-status]');
    const play = section.querySelector('[data-sd-custom-play]');
    const when = status.querySelector('time')?.cloneNode(true) || null;
    const ready = section.dataset.ready === 'true';
    let timer = 0;
    const paint = () => {
        const countdown = releaseCountdown(section.dataset.releaseAt, Date.now());
        if (countdown.valid && !countdown.released) {
            const count = document.createElement('strong');
            count.textContent = `New track in ${countdown.label}`;
            status.replaceChildren(count);
            if (when) status.append(' · opens ', when, '.');
            return;
        }
        clearInterval(timer);
        timer = 0;
        if (countdown.released && ready) {
            status.textContent = 'Open now.';
            play.hidden = false;
        } else {
            status.textContent = 'Coming soon: the track is still being built.';
        }
    };
    paint();
    const counting = releaseCountdown(section.dataset.releaseAt, Date.now());
    if (counting.valid && !counting.released) timer = setInterval(paint, 1000);
}
initCustomTrack();
