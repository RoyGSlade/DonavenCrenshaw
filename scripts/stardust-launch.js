// The Stardust launch page: the picture strip's arrows, and short gameplay clips.
(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const strip = document.getElementById('strip');
    if (strip) {
        const go = (direction) => strip.scrollBy({ left: direction * strip.firstElementChild.offsetWidth, behavior: calm.matches ? 'auto' : 'smooth' });
        document.getElementById('prev').addEventListener('click', () => go(-1));
        document.getElementById('next').addEventListener('click', () => go(1));
        strip.addEventListener('keydown', (event) => {
            const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            go(direction);
        });
    }

    // <img data-clip="/assets/video/….mp4"> stays a still until it comes near the
    // screen. Then a silent film fades in over it, plays only while it is in view,
    // and can be paused. Nothing plays by itself for people who ask for less motion
    // or less data: they get the still and a Play button.
    const thrifty = Boolean(navigator.connection?.saveData);
    const small = matchMedia('(max-width: 800px)');
    document.querySelectorAll('.sl-page img[data-clip]').forEach((image) => {
        const frame = document.createElement('div');
        const button = document.createElement('button');
        let video = null;
        let visible = false;
        let wanted = !calm.matches && !thrifty;
        frame.className = 'sl-clip';
        button.type = 'button';
        image.replaceWith(frame);
        frame.append(image, button);

        const label = () => {
            const playing = Boolean(video) && !video.paused;
            button.textContent = playing ? '❚❚ Pause' : '▶ Play';
            button.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'}. ${image.dataset.clipLabel}`);
        };
        const load = () => {
            if (video) return;
            video = document.createElement('video');
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.preload = 'auto';
            video.setAttribute('aria-label', image.dataset.clipLabel);
            video.addEventListener('playing', () => { frame.classList.add('sl-on'); label(); });
            video.addEventListener('pause', label);
            // A film that can't load leaves the still as it was, without a dead button.
            video.addEventListener('error', () => { frame.classList.remove('sl-on'); button.hidden = true; });
            const clip = image.dataset.clip.replace(/^\//, '');
            const file = small.matches ? clip.replace(/\.mp4$/, '-small.mp4') : clip;
            video.src = (window.SITE_ROOT || '/') + file;
            image.after(video);
        };
        const update = () => {
            if (wanted && visible) { load(); video.play().catch(label); }
            else video?.pause();
        };
        button.addEventListener('click', () => {
            wanted = !video || video.paused;
            visible = true;
            update();
        });
        calm.addEventListener('change', () => { if (calm.matches) { wanted = false; update(); } });
        label();

        if (!('IntersectionObserver' in window)) return;
        new IntersectionObserver((entries, observer) => {
            if (!entries.at(-1).isIntersecting) return;
            if (wanted) load();
            observer.disconnect();
        }, { rootMargin: '300px 0px' }).observe(frame);
        new IntersectionObserver((entries) => {
            visible = entries.at(-1).isIntersecting;
            update();
        }, { threshold: 0.35 }).observe(frame);
    });
})();

// Full fights have sound. Load only the bout the viewer opens. Without dialog
// support, each poster still links straight to the recording.
(() => {
    if (!window.HTMLDialogElement?.prototype.showModal) return;
    const links = document.querySelectorAll('.sl-page a[data-fight]');
    if (!links.length) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'sl-player';
    dialog.setAttribute('aria-labelledby', 'sl-now-playing');
    dialog.innerHTML = '<div><strong id="sl-now-playing"></strong><button type="button" autofocus>Close</button></div><video controls playsinline preload="none"></video>';
    document.querySelector('.sl-page').append(dialog);
    const player = dialog.querySelector('video');
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        player.pause();
        player.removeAttribute('src');
        player.load();
    });
    for (const link of links) {
        link.setAttribute('aria-haspopup', 'dialog');
        link.addEventListener('click', (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            dialog.querySelector('strong').textContent = link.dataset.fight;
            player.setAttribute('aria-label', link.getAttribute('aria-label'));
            player.poster = link.querySelector('img').src;
            player.src = link.href;
            dialog.showModal();
            player.play().catch(() => {}); // Leave the native controls available.
        });
    }
})();

// The desktop trial has its own rules and never enters the browser race rankings.
(() => {
    const button = document.getElementById('summit-load');
    if (!button) return;
    const hub = document.currentScript?.dataset.summitHub;
    const status = document.getElementById('summit-status');
    const table = document.getElementById('summit-rows');
    if (!hub) {
        button.hidden = true;
        status.textContent = 'Offline preview. Shared laps appear here when the Summit 24 board is connected.';
        return;
    }
    const lapTime = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
        + '.' + String(ms % 1000).padStart(3, '0');
    const load = async () => {
        if (button.disabled) return;
        button.disabled = true;
        status.textContent = 'Loading lap times…';
        try {
            const response = await fetch(new URL('/api/stardust/summit24', hub), {
                credentials: 'omit', signal: AbortSignal.timeout(6500)
            });
            if (!response.ok) throw new Error('Unavailable');
            const data = await response.json();
            if (data.rules !== 'solo-300-v1' || !Array.isArray(data.rows)) throw new Error('Unknown season');
            const rows = document.createDocumentFragment();
            for (const lap of data.rows.slice(0, 10)) {
                if (!Number.isInteger(lap.timeMs) || !/^Pilot-[A-F0-9]{8}$/.test(lap.pilot)) continue;
                const tr = document.createElement('tr');
                for (const value of [lap.rank, lap.pilot, lapTime(lap.timeMs), lap.controls + ' / ' + lap.camera]) {
                    const td = document.createElement('td');
                    td.textContent = value;
                    tr.append(td);
                }
                rows.append(tr);
            }
            table.tBodies[0].replaceChildren(rows);
            table.hidden = !table.tBodies[0].rows.length;
            status.textContent = table.hidden ? 'No clean laps shared yet.' : 'Top 10  ·  One best lap per pilot';
            button.textContent = 'Refresh';
        } catch {
            status.textContent = table.hidden ? 'Community times are unavailable. You can still practice offline.' : 'Couldn’t refresh. Showing the last results.';
            button.textContent = 'Try again';
        } finally {
            button.disabled = false;
        }
    };
    button.addEventListener('click', load);
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                load();
            }
        });
        observer.observe(button);
    }
})();
