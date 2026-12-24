(function () {
    'use strict';
    const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
    const root = document.documentElement, page = document.body.dataset.page, base = document.body.dataset.base || '';
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cfg = window.SITE_CONFIG || {};
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    /* ---------- theme ---------- */
    const themeBtn = $('.theme');
    function paintTheme() { const dark = root.dataset.theme === 'dark'; if (themeBtn) themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
    if (themeBtn) themeBtn.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
        paintTheme();
    });
    paintTheme();

    /* ---------- visit counter (a number per day, nothing about the visitor) ---------- */
    function track(kind, label) {
        try {
            const local = /^(localhost|127\.|\[::1\])/.test(location.host) && !localStorage.getItem('track-local');
            if (!cfg.supabaseUrl || !label || local || navigator.doNotTrack === '1' || localStorage.getItem('notrack')) return;
            fetch(cfg.supabaseUrl + '/rest/v1/rpc/track', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey }, body: JSON.stringify({ p_kind: kind, p_label: label }) }).catch(() => {});
        } catch (e) {}
    }
    if (page) {
        let seen = false;
        try { seen = sessionStorage.getItem('v:' + page); sessionStorage.setItem('v:' + page, '1'); } catch (e) {}
        if (!seen) track('page', page);
    }

    /* ---------- career timeline ---------- */
    function setupSuite() {
        const suite = $('[data-suite]'); if (!suite) return;
        const strip = $('.tl-scroll', suite), inner = $('.tl-inner', suite), now = $('.tl-date', suite);
        const mon = $('.monitor', suite), screen = $('.monitor-screen', mon), cap = $('.monitor-cap', mon);
        const months = Number(inner.dataset.months), y0 = 2024, m0 = 11; // the ruler starts in December 2024
        const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const pick = s => innerWidth > 700 || s.includes('/videos/') ? s : s.replace(/(-md)?\.webp$/, '-sm.webp'); // phones get the small pictures
        const clips = $$('.clip', inner).map((el, i) => { const d = JSON.parse(el.dataset.clip); d.el = el; d.i = i; if (d.frames) d.frames = d.frames.map(f => [].concat(f).map(pick)); return d; });
        const order = clips.slice().sort((a, b) => a.s - b.s || a.i - b.i);
        let unit = 0, active = null, pinned = null, shown = '', raf = 0, sweeping = 0;
        const measure = () => { unit = (strip.scrollWidth - strip.clientWidth) / months; };
        const at = () => strip.scrollLeft / unit;
        const cache = new Map();
        const load = src => { if (!cache.has(src)) { const im = new Image(); im.src = src; cache.set(src, im); } return cache.get(src); };

        function draw(c, t) {
            const n = c.frames ? c.frames.length : 0;
            const f = n ? clamp(Math.floor((t - c.s) / c.l * n), 0, n - 1) : 0, key = c.i + ':' + f;
            if (key === shown) return;
            shown = key;
            if (n) {
                const set = [].concat(c.frames[f]);
                let imgs = $$('img', screen);
                if (imgs.length !== set.length || screen.dataset.kind !== 'img') { screen.innerHTML = set.map(() => '<img alt="" decoding="async">').join(''); imgs = $$('img', screen); }
                screen.dataset.kind = 'img'; screen.dataset.n = set.length;
                set.forEach((s, i) => { imgs[i].removeAttribute('srcset'); imgs[i].removeAttribute('sizes'); imgs[i].src = base + s; imgs[i].alt = i ? '' : c.title; });
            } else {
                screen.dataset.kind = c.open ? 'open' : 'text';
                screen.innerHTML = '<p></p>'; $('p', screen).textContent = c.text;
            }
            if (active === c) return;
            active = c;
            clips.forEach(x => { x.el.classList.toggle('is-on', x === c); x.el.setAttribute('aria-pressed', x === c); });
            mon.style.setProperty('--c', 'var(--' + c.track + ')');
            $('h2', cap).textContent = c.title; $('.monitor-role', cap).textContent = c.role; $('.monitor-when', cap).textContent = c.when;
            const a = $('a', cap); a.hidden = !c.href; if (c.href) { a.href = base + c.href; a.textContent = c.link; }
        }
        function update() {
            raf = 0; if (!unit) return;
            const t = clamp(at(), 0, months), d = Math.floor(t), y = y0 + Math.floor((m0 + d) / 12), m = (m0 + d) % 12;
            now.textContent = NAMES[m] + ' ' + y;
            const under = clips.filter(c => t >= c.s && t < c.s + c.l);
            if (pinned && !under.includes(pinned)) pinned = null;
            let c = pinned;
            if (!c) c = (under.length ? under : clips).slice().sort((a, b) => under.length ? a.l - b.l || a.rank - b.rank : Math.abs(t - a.s - a.l / 2) - Math.abs(t - b.s - b.l / 2))[0];
            draw(c, t);
        }
        const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
        const stop = () => { cancelAnimationFrame(sweeping); sweeping = 0; strip.classList.remove('is-moving'); };
        // Moves the strip so that time t is under the playhead.
        function goTo(t, ms, done) {
            stop();
            const from = strip.scrollLeft, to = clamp(t, 0, months) * unit;
            if (calm || !ms) { strip.scrollLeft = to; update(); if (done) done(); return; }
            strip.classList.add('is-moving');
            const t0 = performance.now();
            (function step(n) {
                const p = clamp((n - t0) / ms, 0, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                strip.scrollLeft = from + (to - from) * e;
                if (p < 1) sweeping = requestAnimationFrame(step); else { stop(); if (done) done(); }
            })(t0);
        }
        const focusClip = c => { pinned = null; const t = c.s + .04; goTo(t, 260, () => { pinned = c; update(); }); };
        strip.addEventListener('scroll', queue, { passive: true });
        ['wheel', 'touchstart', 'keydown'].forEach(e => strip.addEventListener(e, stop, { passive: true }));

        // Mouse: drag the strip, or click a point on the ruler. Touch uses normal scrolling.
        let drag = null, moved = false;
        strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; stop(); moved = false; drag = { x: e.clientX, l: strip.scrollLeft }; });
        addEventListener('pointermove', e => {
            if (!drag) return;
            if (Math.abs(e.clientX - drag.x) > 4) { moved = true; strip.classList.add('is-dragging'); }
            if (moved) { strip.scrollLeft = drag.l - (e.clientX - drag.x); }
        });
        addEventListener('pointerup', () => { drag = null; strip.classList.remove('is-dragging'); });
        inner.addEventListener('click', e => {
            if (moved) { moved = false; e.preventDefault(); return; }
            const el = e.target.closest('.clip');
            if (el) focusClip(clips.find(c => c.el === el));
            else { const r = strip.getBoundingClientRect(); pinned = null; goTo(at() + (e.clientX - r.left - r.width / 2) / unit, 260); }
        });
        const step = d => { const i = order.indexOf(active); focusClip(order[clamp(i + d, 0, order.length - 1)]); };
        $('[data-step="-1"]', suite).addEventListener('click', () => step(-1));
        $('[data-step="1"]', suite).addEventListener('click', () => step(1));
        let keep = null;
        addEventListener('resize', () => { if (keep === null) keep = at(); clearTimeout(setupSuite.t); setupSuite.t = setTimeout(() => { measure(); strip.scrollLeft = keep * unit; keep = null; }, 120); });

        measure();
        const home = clips.find(c => c.home) || clips[0], target = home.s + .04; // rest at the start of a clip, like jumping to a cut
        let played = calm; try { played = played || sessionStorage.getItem('swept'); sessionStorage.setItem('swept', '1'); } catch (e) {}
        const preload = () => Promise.all(clips.flatMap(c => (c.frames || []).flat()).map(s => load(base + s).decode().catch(() => {})));
        shown = home.i + ':0'; active = home; // the page already shows this frame
        if (played) { goTo(target, 0); pinned = home; shown = ''; update(); setTimeout(preload, 1500); return; }
        // Opening move, once per visit: run through the two years and stop at the latest system.
        strip.scrollLeft = target * unit; pinned = home; update();
        const slow = navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''));
        const wait = new Promise(r => setTimeout(() => r('late'), 1600));
        let touched = false; ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => { touched = true; }, { once: true, passive: true }));
        if (slow) return;
        Promise.race([preload().then(() => 'ok'), wait]).then(r => {
            if (r !== 'ok' || touched || document.hidden || scrollY > 200) return;
            pinned = null; strip.scrollLeft = 3 * unit; update();
            goTo(target, 1900, () => { pinned = home; update(); });
        });
    }

    /* ---------- move across a screenshot to see the other screens ---------- */
    function setupScrubs(scope) {
        $$('[data-scrub]', scope).forEach(el => {
            const frames = JSON.parse(el.dataset.scrub), img = $('img', el), ticks = $$('.scrub-ticks button', el), cap = $('.scrub-cap', el), view = $('.scrub-view', el);
            const name = img.alt.split(':')[0];
            let cur = 0, ready = false;
            const big = () => view.clientWidth * (devicePixelRatio || 1) > 700;
            const warm = () => { if (ready) return; ready = true; frames.forEach(f => { new Image().src = big() ? f[0] : f[1]; }); };
            const show = i => {
                if (i === cur) return; cur = i;
                img.removeAttribute('srcset'); img.src = big() ? frames[i][0] : frames[i][1]; img.alt = name + ': ' + frames[i][2];
                cap.textContent = frames[i][2]; ticks.forEach((t, n) => t.setAttribute('aria-pressed', n === i));
            };
            el.addEventListener('pointerenter', warm); el.addEventListener('focusin', warm);
            view.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = view.getBoundingClientRect(); show(clamp(Math.floor((e.clientX - r.left) / r.width * frames.length), 0, frames.length - 1)); });
            ticks.forEach((t, i) => t.addEventListener('click', () => { warm(); show(i); }));
            // Touch: swipe sideways, one screen for each part of the width.
            let sx = null, s0 = 0, swiped = false;
            view.addEventListener('touchstart', e => { warm(); sx = e.touches[0].clientX; s0 = cur; swiped = false; }, { passive: true });
            view.addEventListener('touchmove', e => { const d = sx - e.touches[0].clientX; if (Math.abs(d) > 12) { swiped = true; show(clamp(s0 + Math.round(d / (view.clientWidth / 5)), 0, frames.length - 1)); } }, { passive: true });
            view.addEventListener('click', e => { if (swiped) { e.preventDefault(); swiped = false; } });
        });
    }

    /* ---------- viewer: videos, pictures, documents, site previews ---------- */
    let viewer, lights = [], light = 0;
    function getViewer() {
        if (viewer) return viewer;
        viewer = document.createElement('dialog'); viewer.className = 'viewer';
        viewer.innerHTML = '<div class="viewer-bar"><p class="viewer-title"></p><div class="viewer-tools"></div><button type="button" class="btn viewer-close">Close</button></div><div class="viewer-stage"></div>';
        document.body.append(viewer);
        $('.viewer-close', viewer).addEventListener('click', () => viewer.close());
        viewer.addEventListener('click', e => { if (e.target.classList.contains('viewer-stage')) viewer.close(); });
        viewer.addEventListener('close', () => { $('.viewer-stage', viewer).innerHTML = ''; root.classList.remove('locked'); });
        viewer.addEventListener('keydown', e => { if (viewer.dataset.kind === 'light' && /^Arrow(Left|Right)$/.test(e.key)) stepLight(e.key === 'ArrowLeft' ? -1 : 1); });
        let sx = null; const st = $('.viewer-stage', viewer);
        st.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        st.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (viewer.dataset.kind === 'light' && Math.abs(d) > 50) stepLight(d < 0 ? 1 : -1); });
        return viewer;
    }
    function open(kind, title, tools) {
        const v = getViewer(); v.dataset.kind = kind; v.setAttribute('aria-label', title);
        $('.viewer-title', v).textContent = title; $('.viewer-tools', v).innerHTML = tools || ''; $('.viewer-stage', v).innerHTML = '';
        if (!v.open) { v.showModal(); root.classList.add('locked'); }
        return $('.viewer-stage', v);
    }
    const frame = (src, title) => { const f = document.createElement('iframe'); f.src = src; f.title = title; return f; };
    function showLight() {
        const a = lights[light], st = open('light', a.dataset.light, '<button type="button" class="btn" data-l="-1">Previous</button><button type="button" class="btn" data-l="1">Next</button>');
        const im = new Image(); im.src = a.href; im.alt = a.dataset.light; st.append(im);
        $$('[data-l]', viewer).forEach(b => b.addEventListener('click', () => stepLight(Number(b.dataset.l))));
    }
    function stepLight(d) { light = (light + d + lights.length) % lights.length; showLight(); }
    document.addEventListener('click', e => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
        const a = e.target.closest('[data-video],[data-light],[data-pdf],[data-preview],[data-open],[data-copy]'); if (!a) return;
        const d = a.dataset;
        if (d.open !== undefined) { track('preview', d.open); return; }
        if (d.copy) {
            const say = t => { const o = a.textContent; a.textContent = t; setTimeout(() => { a.textContent = o; }, 1800); };
            navigator.clipboard ? navigator.clipboard.writeText(d.copy).then(() => say('Copied'), () => say(d.copy)) : say(d.copy); return;
        }
        if (d.video) {
            e.preventDefault(); track('video', d.title);
            const f = frame('https://www.youtube-nocookie.com/embed/' + d.video + '?autoplay=1&rel=0&playsinline=1', d.title);
            f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.className = a.classList.contains('is-wide') ? 'wide' : 'tall';
            open('video', d.title).append(f);
        } else if (d.light) { e.preventDefault(); lights = $$('[data-light]').filter(x => x.offsetParent); light = Math.max(0, lights.indexOf(a)); showLight(); }
        else if (d.pdf) { e.preventDefault(); open('pdf', d.pdf).append(frame(a.href, d.pdf)); }
        else if (d.preview) {
            track('preview', d.name);
            const st = open('site', d.name, ['Phone', 'Tablet', 'Desktop'].map((n, i) => '<button type="button" class="btn" aria-pressed="' + (i === 0) + '" data-w="' + [390, 820, 1280][i] + '">' + n + '</button>').join(''));
            const f = frame(d.preview, d.name); st.append(f);
            f.addEventListener('load', () => { try { const s = f.contentDocument.createElement('style'); s.textContent = '.demo-chip{display:none!important}'; f.contentDocument.head.append(s); } catch (x) {} });
            const size = w => { // draw the page at its real width, then shrink it to fit
                const k = Math.min(1, st.clientWidth / w); f.style.width = w + 'px'; f.style.height = st.clientHeight / k + 'px'; f.style.transform = 'scale(' + k + ')'; f.style.marginRight = w * (k - 1) + 'px';
            };
            size(390);
            $$('[data-w]', viewer).forEach(b => b.addEventListener('click', () => { $$('[data-w]', viewer).forEach(x => x.setAttribute('aria-pressed', x === b)); size(Number(b.dataset.w)); }));
        }
    });

    /* ---------- film strip buttons ---------- */
    $$('[data-strip]').forEach(b => b.addEventListener('click', () => { const s = document.getElementById(b.getAttribute('aria-controls')); s.scrollBy({ left: Number(b.dataset.strip) * s.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' }); }));

    /* ---------- work page filter ---------- */
    function setupFilter() {
        const btns = $$('[data-filter]'); if (!btns.length) return;
        const secs = $$('[data-section]');
        const alias = { web: 'websites', videos: 'video', photography: 'design', logo: 'design', documents: 'design', systems: 'systems', websites: 'websites', video: 'video', design: 'design' };
        const set = (f, push) => {
            btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === f));
            secs.forEach(s => { s.hidden = f !== 'all' && s.dataset.section !== f; });
            if (push) history.replaceState(null, '', f === 'all' ? location.pathname : '#' + f);
        };
        btns.forEach(b => b.addEventListener('click', () => { set(b.dataset.filter, true); }));
        const fromHash = () => { const h = location.hash.slice(1).toLowerCase(), f = alias[h]; if (f) { set(f); if (h === 'photography' || h === 'logo' || h === 'documents') { const t = document.getElementById(h); if (t) t.scrollIntoView(); } } else set('all'); };
        fromHash(); addEventListener('hashchange', fromHash);
    }

    /* ---------- content changed in the admin page ---------- */
    function refresh() {
        const lists = $$('[data-list]'); if (!lists.length || !cfg.supabaseUrl || !window.Render) return;
        const get = t => fetch(cfg.supabaseUrl + '/rest/v1/' + t + '?select=*&published=eq.true&order=sort.asc', { headers: { apikey: cfg.supabaseKey } }).then(r => { if (!r.ok) throw new Error(t); return r.json(); });
        const opt = t => get(t).catch(() => null);
        Promise.all([get('videos'), get('web_projects'), opt('gallery_items'), opt('testimonials')]).then(([videos, web, gallery, quotes]) => {
            if (!videos.length && !web.length) return; // something is wrong: keep the built-in content
            const d = { videos, web, gallery: gallery || [], quotes: quotes || [] };
            lists.forEach(el => {
                const k = el.dataset.list;
                if ((k === 'design' && !gallery) || (k === 'quotes' && !quotes)) return;
                const html = Render.LISTS[k](d, base), h = Render.hash(html);
                if (h !== el.dataset.hash) { el.innerHTML = html; el.dataset.hash = h; setupScrubs(el); }
                const wrap = el.closest('[data-hide-empty]'); if (wrap) wrap.hidden = !html;
            });
            const c = Render.counts(d); $$('[data-count]').forEach(n => { if (c[n.dataset.count] !== undefined) n.textContent = c[n.dataset.count]; });
        }).catch(e => console.warn('Using the built-in content', e));
    }

    /* ---------- contact form ---------- */
    function setupForm() {
        const form = $('#contactForm'); if (!form) return;
        const SITEKEY = '0x4AAAAAAFbJBI_gZfSlPYk9', SERVICE = 'service_1d2bn0s', TEMPLATE = 'template_freowjp', started = Date.now(), COOLDOWN = 60000;
        if (window.emailjs) emailjs.init({ publicKey: 'GK8QR_6OKXOpZha_A' });
        const btn = $('#submitBtn'), status = $('#formStatus'), msg = form.message, count = $('.count', form);
        let kind = 'message', token = '';
        const say = (t, bad) => { status.textContent = t; status.classList.toggle('is-bad', !!bad); };
        window.onTurnstileLoad = () => turnstile.render('#turnstileBox', {
            sitekey: SITEKEY, size: 'flexible', theme: root.dataset.theme === 'dark' ? 'dark' : 'light',
            callback: t => { token = t; }, 'expired-callback': () => { token = ''; }, 'error-callback': () => { say('The spam check could not load. You can email me instead.', true); return true; }
        });
        let asked = false;
        const loadCheck = () => { if (asked) return; asked = true; const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad'; s.async = true; document.head.append(s); };
        form.addEventListener('focusin', loadCheck, { once: true }); setTimeout(loadCheck, 2500);

        const setKind = k => {
            kind = k;
            $$('input[name=kind]', form).forEach(r => { r.checked = r.value === k; });
            $$('[data-for]', form).forEach(f => { f.hidden = f.dataset.for !== k; });
            $('#messageLabel').textContent = k === 'testimonial' ? 'Your testimonial' : 'Message';
            btn.textContent = k === 'testimonial' ? 'Send testimonial' : 'Send message';
        };
        $$('input[name=kind]', form).forEach(r => r.addEventListener('change', () => setKind(r.value)));
        setKind(location.hash.toLowerCase() === '#testimonial' ? 'testimonial' : 'message');
        const tally = () => { count.textContent = msg.value.length > 2500 ? 3000 - msg.value.length + ' characters left' : ''; };
        msg.addEventListener('input', tally);

        const rules = {
            name: v => v.trim() ? '' : 'Enter your name.',
            email: v => !v.trim() ? 'Enter your email so I can reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Check the email address. It should look like name@example.com.',
            message: v => v.trim() ? '' : 'Write a message first.'
        };
        const check = n => {
            const f = form.elements[n], e = document.getElementById(n + 'Error'), t = rules[n](f.value);
            e.textContent = t; f.setAttribute('aria-invalid', !!t); return !t;
        };
        Object.keys(rules).forEach(n => { form.elements[n].addEventListener('blur', () => { if (form.elements[n].value) check(n); }); form.elements[n].addEventListener('input', () => { if (form.elements[n].getAttribute('aria-invalid') === 'true') check(n); }); });

        form.addEventListener('submit', e => {
            e.preventDefault(); if (btn.disabled) return;
            const bad = Object.keys(rules).filter(n => !check(n));
            if (bad.length) { say(''); form.elements[bad[0]].focus(); return; }
            let last = 0; try { last = Number(localStorage.getItem('contactLastSent')) || 0; } catch (x) {}
            if (form.website.value) return say('Your message was not sent. Email me directly instead.', true);
            if (Date.now() - started < 3000) return say('Not sent yet. Wait a moment, then send again.', true);
            if (Date.now() - last < COOLDOWN) return say('You just sent a message. Wait a minute before sending another.', true);
            if (!token) { loadCheck(); return say('Finish the spam check above the button, then send again.', true); }
            if (kind === 'testimonial') form.subject.value = 'Testimonial' + (form.role.value.trim() ? ' | ' + form.role.value.trim() : '');
            btn.disabled = true; say('Sending…');
            const reset = () => { token = ''; btn.disabled = false; try { turnstile.reset(); } catch (x) {} };
            const done = () => {
                try { localStorage.setItem('contactLastSent', String(Date.now())); } catch (x) {}
                const t = kind === 'testimonial'; reset(); form.reset(); setKind(t ? 'testimonial' : 'message'); tally();
                say(t ? 'Testimonial sent. I’ll read it, then add it to the site.' : 'Message sent. I’ll reply by email.');
            };
            const failed = x => { console.error('Contact form', x); reset(); say('Your message was not sent. Try again, or email macaraegianjay2003@gmail.com.', true); };
            const alertMail = () => window.emailjs ? emailjs.sendForm(SERVICE, TEMPLATE, form) : Promise.reject(new Error('emailjs not loaded'));
            const body = { name: form.elements.name.value, email: form.email.value, subject: form.subject.value, message: msg.value, website: form.website.value, turnstileToken: token };
            fetch(cfg.supabaseUrl + '/functions/v1/submit-message', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey }, body: JSON.stringify(body) })
                .then(r => r.json().catch(() => ({})).then(j => { if (r.ok && j.ok) return; throw Object.assign(new Error(j.error || 'http_' + r.status), { code: j.error, fallback: r.status >= 500 || r.status === 404 || j.error === 'not_configured' }); }), x => { x.fallback = true; throw x; })
                .then(() => { alertMail().catch(() => {}); done(); })
                .catch(x => {
                    if (x.fallback) alertMail().then(done).catch(failed); // inbox unreachable: email only
                    else if (x.code === 'rate_limited') { reset(); say('Too many messages in a short time. Try again in a few minutes.', true); }
                    else failed(x);
                });
        });
    }

    setupSuite(); setupScrubs(document); setupFilter(); setupForm();
    refresh();
})();
