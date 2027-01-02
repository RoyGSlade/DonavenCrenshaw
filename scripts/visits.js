// Visit counter for donavencrenshaw.com. Loaded as a module on every page.
//
// Sends one small beacon per page view to the hub (POST /api/metrics/view),
// which adds it to a daily count per page and source. The beacon carries the
// page path (no query or hash) and where the visit came from: a ?via= tag the
// owner put on a link, else the referring site's hostname, else "direct".
// No cookie is set or sent, nothing is stored in the browser, and nothing ties
// the view to an account or a device. A browser that sends Global Privacy
// Control or Do Not Track is not counted at all. See content/privacy.md.
//
// It also reports (POST /api/metrics/event) how many seconds the page was in
// view, clicks on download links (the file name) and clicks to other sites
// (the host name only). A link can name its download with data-download-name.

const VIA = /^[a-z0-9-]{1,32}$/;
const DOWNLOAD_FILE = /\.(?:zip|exe|msi|dmg|apk|appimage|deb|rpm|gz|xz|7z|x86_64)$/i;
const HOST = /^[a-z0-9][a-z0-9.-]{0,63}$/;

// Global Privacy Control and Do Not Track both switch the counter off.
export function optedOut(nav) {
    if (!nav) return false;
    return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || nav.doNotTrack === 'yes';
}

const bareHost = (host) => String(host || '').toLowerCase().replace(/^www\./, '');

// The ?via= tag when it is a short lowercase tag, else the referring hostname
// when it is another site, else "internal" (a click from another page here) or
// "direct". Only the hostname of a referrer is ever kept.
export function sourceOf({ search = '', referrer = '', host = '' } = {}) {
    let via = '';
    try { via = (new URLSearchParams(search).get('via') || '').trim().toLowerCase(); } catch { /* no query */ }
    if (VIA.test(via)) return via;
    if (!referrer) return 'direct';
    let from = '';
    try { from = bareHost(new URL(referrer).hostname); } catch { return 'direct'; }
    if (!from) return 'direct';
    if (from === bareHost(host)) return 'internal';
    return HOST.test(from) ? from : 'other';
}

// The beacon body: { p: path, s: source, v: 1 } (v tells the hub this page's privacy text covers visitor counts). The path never includes the query or hash.
export function viewBody({ pathname = '/', search = '', referrer = '', host = '' } = {}) {
    return JSON.stringify({ p: String(pathname || '/').split(/[?#]/, 1)[0] || '/', s: sourceOf({ search, referrer, host }), v: 1 });
}

// A simple CORS request (text/plain, no cookies), so the browser sends no preflight.
export function sendView(url, body, { fetchImpl = globalThis.fetch, nav = globalThis.navigator } = {}) {
    try {
        if (typeof fetchImpl === 'function') {
            fetchImpl(url, {
                method: 'POST', body, mode: 'cors', credentials: 'omit', keepalive: true,
                headers: { 'Content-Type': 'text/plain;charset=UTF-8' }
            }).catch(() => {});
            return true;
        }
        if (nav && typeof nav.sendBeacon === 'function') return nav.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
    } catch { /* counting must never break a page */ }
    return false;
}

// A download's file name, another site's host name, or null for a link inside the site.
export function clickBody({ href = '', download = null, name = '', host = '' } = {}) {
    let url;
    try { url = new URL(href, `https://${host || 'localhost'}/`); } catch { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;
    const file = url.pathname.split('/').pop() || '';
    if (name || download !== null || DOWNLOAD_FILE.test(file)) {
        let label = name || download || file;
        try { label = decodeURIComponent(label); } catch { /* keep it as written */ }
        return JSON.stringify({ k: 'download', l: label.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 80) || 'other' });
    }
    const to = bareHost(url.hostname);
    return to && to !== bareHost(host) ? JSON.stringify({ k: 'click', l: to }) : null;
}

// Adds up the seconds a page is visible. flush() returns the body to send, or null.
export function pageTimer({ pathname = '/', visible = true, now = () => performance.now() } = {}) {
    let since = visible ? now() : null;
    let ms = 0;
    let first = true;
    return {
        show() { if (since === null) since = now(); },
        flush() {
            if (since !== null) { ms += now() - since; since = null; }
            const seconds = Math.round(ms / 1000);
            if (seconds < 1) return null;
            ms = 0;
            const body = JSON.stringify({ k: 'time', p: pathname, n: seconds, ...(first ? { f: 1 } : {}) });
            first = false;
            return body;
        }
    };
}

// Counts this page view unless the visitor opted out or no hub is configured.
export function trackView({ hub, nav, location, referrer, send = sendView }) {
    const origin = String(hub || '').trim().replace(/\/+$/, '');
    if (!origin || optedOut(nav)) return false;
    const body = viewBody({ pathname: location.pathname, search: location.search, referrer, host: location.hostname });
    return send(`${origin}/api/metrics/view`, body) !== false;
}

if (typeof document !== 'undefined') {
    const tag = document.querySelector('script[data-visits-hub]');
    const count = () => trackView({ hub: tag?.dataset.visitsHub, nav: navigator, location, referrer: document.referrer });
    // A page the browser prerendered is counted when the visitor opens it.
    if (document.prerendering) document.addEventListener('prerenderingchange', count, { once: true });
    else count();

    const hub = String(tag?.dataset.visitsHub || '').trim().replace(/\/+$/, '');
    if (hub && !optedOut(navigator)) {
        const report = (body) => { if (body) sendView(`${hub}/api/metrics/event`, body); };
        const timer = pageTimer({ pathname: location.pathname, visible: document.visibilityState === 'visible' });
        document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? timer.show() : report(timer.flush())));
        addEventListener('pagehide', () => report(timer.flush()));
        addEventListener('pageshow', () => timer.show());
        const clicked = (event) => {
            if (event.type === 'auxclick' && event.button !== 1) return; // middle click opens a link; right click does not
            const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
            if (link) report(clickBody({ href: link.href, download: link.getAttribute('download'), name: link.dataset.downloadName, host: location.hostname }));
        };
        document.addEventListener('click', clicked, { capture: true });
        document.addEventListener('auxclick', clicked, { capture: true });
    }
}
