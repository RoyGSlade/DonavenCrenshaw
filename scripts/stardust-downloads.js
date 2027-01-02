// The download buttons on the Stardust launch page. The hub decides who gets a file
// (GET /api/stardust/downloads); this script only says what is still needed and points
// the buttons at the right place. Without it the buttons still work: the hub itself
// sends people without an account to the sign-up page.
import { createHub } from './social.js';

const MESSAGES = {
    account: 'Make a free account or sign in, and you’ll come straight back here for the download.',
    age: 'One question before the download: when were you born?',
    young: 'Sorry, you can’t download this one yet.',
    soon: 'Public downloads are not open yet.',
    limit: 'That’s a lot of downloads for one hour. Try again a little later.',
    unavailable: 'Your account is fine, but the files can’t be reached right now. Try again in a few minutes.',
    offline: 'The sign-in server isn’t answering, so the download has to wait. It runs on a small machine at home. Try again in a few minutes.',
    preview: 'Only you can see this: the files are still marked as a pre-release.',
};
export const idOf = (name) => (/voice/.test(name) ? 'voice' : /linux/.test(name) ? 'linux' : 'windows');
export const signUpPath = (base = '/') => `${base}account/?next=${encodeURIComponent('/stardust/#get')}#create`;

// What the page shows for the hub's answer: a message key, whether to offer "Try again",
// and where each button goes (null is off). `count` marks real downloads for the counter.
export function plan(res, names, { hubOrigin, base = '/', reason = '' } = {}) {
    const all = (href) => Object.fromEntries(names.map((name) => [name, href]));
    if (!res?.ok || !res.data) return { message: 'offline', retry: true, links: all(null), count: false };
    const { state, needs, files = [], preview } = res.data;
    if (state === 'soon') return { message: 'soon', retry: false, links: all(null), count: false, ...(needs === 'account' && { signUp: signUpPath(base) }) };
    if (needs === 'account') return { message: 'account', retry: false, links: all(signUpPath(base)), count: false };
    if (needs === 'age' || needs === 'young') return { message: needs, retry: false, links: all(null), count: false };
    if (state !== 'open') return { message: 'unavailable', retry: true, links: all(null), count: false };
    const sizes = Object.fromEntries(files.map((file) => [file.id, file.bytes]));
    const links = Object.fromEntries(names.map((name) => [name, idOf(name) in sizes ? `${hubOrigin}/api/stardust/downloads/${idOf(name)}` : null]));
    return { message: preview ? 'preview' : ['limit', 'unavailable'].includes(reason) ? reason : '', retry: false, links, sizes, count: true };
}

export function sizeText(bytes) {
    if (!(bytes > 0)) return '';
    return bytes >= 995e6 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function start() {
    const box = document.querySelector('[data-download-status]');
    const buttons = [...document.querySelectorAll('a[data-download-name]')].map((link) => ({ link, name: link.dataset.downloadName }));
    // No address on the buttons means the downloads aren't announced yet; the page says so itself.
    if (!box || !buttons.some(({ link }) => link.hasAttribute('href'))) return;
    const hubOrigin = (document.querySelector('script[data-hub]')?.dataset.hub || 'https://api.donavencrenshaw.com').replace(/\/+$/, '');
    const hub = createHub(hubOrigin);
    const params = new URLSearchParams(location.search);
    let reason = params.get('download') || '';
    if (reason) {
        params.delete('download');
        history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`);
    }
    const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };

    // Until the answer is in, a click may still land on the sign-up page, so it isn't counted.
    for (const { link } of buttons) delete link.dataset.downloadName;

    function ageForm() {
        const month = make('select', { required: true }, make('option', { value: '', textContent: 'Month' }), ...MONTHS.map((name, i) => make('option', { value: String(i + 1), textContent: name })));
        const year = make('input', { type: 'text', inputMode: 'numeric', maxLength: 4, size: 5, placeholder: 'Year', required: true });
        month.setAttribute('aria-label', 'Month you were born');
        year.setAttribute('aria-label', 'Year you were born');
        const note = make('small');
        note.setAttribute('role', 'alert');
        const form = make('form', { className: 'sl-age', noValidate: true }, month, year, make('button', { type: 'submit', textContent: 'Continue' }), note);
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            form.lastElementChild.previousElementSibling.disabled = true;
            const res = await hub('/users/age', { method: 'POST', body: { birthMonth: Number(month.value), birthYear: Number(year.value) } });
            form.lastElementChild.previousElementSibling.disabled = false;
            if (res.ok || res.status === 401) { refresh(); return; }
            if (res.status === 403) { show({ message: 'young', retry: false, links: {}, count: false }); return; }
            note.textContent = res.offline ? 'The server isn’t answering. Try again in a minute.' : res.data?.error || 'That didn’t work. Try again.';
        });
        return form;
    }

    function show(next) {
        for (const { link, name } of buttons) {
            const href = next.links[name] || null;
            if (href) {
                link.href = href;
                link.removeAttribute('aria-disabled');
                link.removeAttribute('role');
            } else {
                link.removeAttribute('href');
                link.setAttribute('aria-disabled', 'true');
                link.setAttribute('role', 'link');
            }
            if (href && next.count) link.dataset.downloadName = name; else delete link.dataset.downloadName;
            const size = sizeText(next.sizes?.[idOf(name)]);
            const label = link.querySelector('span');
            if (size && label) label.textContent = idOf(name) === 'voice' ? `optional, ${size}` : size;
        }
        box.replaceChildren(MESSAGES[next.message] || '');
        if (next.signUp) box.append(' ', make('a', { href: next.signUp, textContent: 'Make your free account now' }), ' and you’ll be ready.');
        if (next.message === 'age') box.append(ageForm());
        if (next.retry) {
            const again = make('button', { type: 'button', className: 'sl-again', textContent: 'Try again' });
            again.addEventListener('click', () => { again.disabled = true; refresh(); });
            box.append(' ', again);
        }
        box.hidden = !next.message;
    }

    async function refresh() {
        show(plan(await hub('/stardust/downloads'), buttons.map((b) => b.name), { hubOrigin, base: window.SITE_BASE || '/', reason }));
        reason = '';
    }
    // Coming back with the Back button can restore a page from before signing in.
    window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
    refresh();
}
if (typeof document !== 'undefined') start();
