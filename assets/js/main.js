/* =========================================================
   Ian Jay Macaraeg — Portfolio · motion + interaction engine
   GSAP + ScrollTrigger + SplitText + Flip + Lenis
   ========================================================= */
(() => {
    'use strict';

    /* ---------- helpers ---------- */
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
    const html = document.documentElement;
    const reduced = html.classList.contains('reduced');
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const page = document.body.dataset.page || 'home';
    const EMAIL = 'macaraegianjay2003@gmail.com';
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
    if (!hasGSAP) html.classList.add('no-gsap');

    let lenis = null;
    const state = { scrollY: 0, velocity: 0, dir: 1 };

    const ICON = {
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
    };

    /* =========================================================
       Toast
       ========================================================= */
    let toastWrap;
    function toast(msg) {
        if (!toastWrap) {
            toastWrap = document.createElement('div');
            toastWrap.className = 'toast-wrap';
            toastWrap.setAttribute('role', 'status');
            toastWrap.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastWrap);
        }
        const el = document.createElement('div');
        el.className = 'toast';
        el.innerHTML = ICON.check + '<span></span>';
        el.lastChild.textContent = msg;
        toastWrap.appendChild(el);
        if (hasGSAP && !reduced) {
            gsap.fromTo(el, { y: 30, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' });
            gsap.to(el, { y: 20, opacity: 0, duration: 0.4, delay: 2.4, onComplete: () => el.remove() });
        } else {
            setTimeout(() => el.remove(), 2800);
        }
    }

    async function copyEmail() {
        try { await navigator.clipboard.writeText(EMAIL); toast('Email copied to clipboard'); }
        catch (e) { window.location.href = 'mailto:' + EMAIL; }
    }

    /* =========================================================
       Theme
       ========================================================= */
    function setupTheme() {
        const btn = $('.theme-toggle');
        if (!btn) return;
        btn.addEventListener('click', toggleTheme);
    }
    function toggleTheme() {
        const next = html.dataset.theme === 'light' ? 'dark' : 'light';
        const apply = () => {
            html.dataset.theme = next;
            try { localStorage.setItem('theme', next); } catch (e) {}
        };
        if (document.startViewTransition && !reduced) document.startViewTransition(apply);
        else apply();
    }

    /* =========================================================
       Smooth scroll (Lenis) + progress bar
       ========================================================= */
    function setupScroll() {
        if (!hasGSAP) return;
        gsap.registerPlugin(ScrollTrigger, ...(typeof SplitText !== 'undefined' ? [SplitText] : []), ...(typeof Flip !== 'undefined' ? [Flip] : []));
        const bar = $('.scroll-progress');
        if (!reduced && typeof Lenis !== 'undefined') {
            lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 3), smoothWheel: true });
            lenis.on('scroll', e => {
                ScrollTrigger.update();
                state.velocity = e.velocity; state.dir = e.direction || state.dir; state.scrollY = e.scroll;
                onScrollUI();
            });
            gsap.ticker.add(time => lenis.raf(time * 1000));
            gsap.ticker.lagSmoothing(0);
            html.classList.add('lenis');
        } else {
            window.addEventListener('scroll', () => { state.scrollY = window.scrollY; onScrollUI(); }, { passive: true });
        }
        /* the browser stretches the bar by itself where it can: setting its scale from here made it work out the layers of the whole page again on every frame */
        const auto = bar && typeof ScrollTimeline !== 'undefined';
        if (auto) bar.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { timeline: new ScrollTimeline({ source: html, axis: 'block' }), fill: 'both' });
        function onScrollUI() {
            if (bar && !auto) {
                const max = html.scrollHeight - innerHeight;
                bar.style.transform = 'scaleX(' + (max > 0 ? clamp(state.scrollY / max, 0, 1) : 0) + ')';
            }
            updateNavVisibility();
        }
        onScrollUI();
        const refresh = () => ScrollTrigger.refresh();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
        window.addEventListener('load', () => { refresh(); setTimeout(refresh, 600); });

        // in-page anchors
        document.addEventListener('click', e => {
            const a = e.target.closest('a[href^="#"]');
            if (!a || a.getAttribute('href') === '#') return;
            const target = $(a.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            if (a.classList.contains("skip-link")) {
                target.focus({ preventScroll: true });
                if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
                else target.scrollIntoView({ block: "start", behavior: "instant" });
                return;
            }
            scrollToEl(target);
        });
    }
    function scrollToEl(target, offset = -20) {
        if (lenis) lenis.scrollTo(target, { offset, duration: 1.4 });
        else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
    function lockScroll(lock) {
        if (lenis) lock ? lenis.stop() : lenis.start();
        document.body.style.overflow = lock ? 'hidden' : '';
    }

    /* =========================================================
       Navigation
       ========================================================= */
    let navEl, lastY = 0;
    function updateNavVisibility() {
        if (!navEl) return;
        const y = state.scrollY;
        const hide = y > 220 && y > lastY + 4 && !menuOpen;
        const show = y < lastY - 4 || y < 120;
        if ((hide || show) && navEl.classList.contains('is-hidden') !== hide) navEl.classList.toggle('is-hidden', hide);
        lastY = y;
    }
    let menuOpen = false;
    function showNav() {
        if (!navEl) return;
        if (!hasGSAP || reduced) { navEl.classList.add('is-ready'); return; }
        gsap.to(navEl, { yPercent: 0, duration: 1, ease: 'power4.out', clearProps: 'transform', onComplete: () => navEl.classList.add('is-ready') });
    }
    function setupNav() {
        navEl = $('.nav');
        if (!navEl) return;
        const links = $$('.nav-links a');
        const ind = $('.nav-indicator');
        const wrap = $('.nav-links');
        const active = links.find(a => a.classList.contains('active'));
        const moveTo = (a, instant) => {
            if (!ind || !a) { if (ind) ind.style.opacity = 0; return; }
            const x = a.offsetLeft, w = a.offsetWidth;
            if (hasGSAP && !reduced && !instant) gsap.to(ind, { x, width: w, opacity: 1, duration: 0.5, ease: 'power3.out' });
            else { ind.style.transform = 'translateX(' + x + 'px)'; ind.style.width = w + 'px'; ind.style.opacity = 1; }
        };
        if (active) setTimeout(() => moveTo(active, true), 60);
        links.forEach(a => a.addEventListener('mouseenter', () => moveTo(a)));
        if (wrap) wrap.addEventListener('mouseleave', () => moveTo(active));
        window.addEventListener('resize', () => moveTo(active, true));
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveTo(active, true));

        // scramble hover
        links.forEach(a => {
            const orig = a.textContent;
            a.addEventListener('mouseenter', () => scramble(a, orig));
        });

        // mobile menu
        const btn = $('.menu-btn');
        const overlay = $('.mobile-menu');
        if (btn && overlay) {
            const menu = document.createElement('dialog');
            menu.className = overlay.className;
            menu.id = 'mobile-navigation';
            menu.setAttribute('aria-label', 'Mobile navigation');
            const closeButton = document.createElement('button');
            closeButton.type = 'button';
            closeButton.className = 'btn btn--sm mobile-menu-close';
            closeButton.textContent = 'Close menu';
            menu.append(closeButton, ...overlay.childNodes);
            overlay.replaceWith(menu);
            btn.setAttribute('aria-controls', menu.id);
            const mobile = window.matchMedia('(max-width: 860px)');
            const menuLinks = [...menu.querySelectorAll('a[href]')];
            const focus = (target) => target?.focus({ preventScroll: true });
            const restore = () => focus(mobile.matches ? btn : (active || links[0] || navEl.querySelector('.nav-logo')));
            const closeMenu = () => {
                if (!menuOpen) return;
                menuOpen = false;
                btn.setAttribute('aria-expanded', 'false');
                if (menu.open) menu.close();
                lockScroll(false);
                restore();
            };
            btn.addEventListener('click', () => {
                if (menuOpen) { closeMenu(); return; }
                if (!mobile.matches) return;
                menu.showModal();
                menuOpen = true;
                btn.setAttribute('aria-expanded', 'true');
                lockScroll(true);
                focus(menuLinks[0] || closeButton);
            });
            closeButton.addEventListener('click', closeMenu);
            menu.addEventListener('cancel', (event) => { event.preventDefault(); closeMenu(); });
            menu.addEventListener('close', () => { if (!menu.open) closeMenu(); });
            mobile.addEventListener('change', () => { if (!mobile.matches) closeMenu(); });
            document.addEventListener('keydown', (event) => {
                if (!menuOpen) return;
                if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    if (event.key === 'Escape') closeMenu();
                    return;
                }
                if (event.key !== 'Tab') return;
                const first = closeButton;
                const last = menuLinks[menuLinks.length - 1] || first;
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); focus(last); }
                if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); focus(first); }
            }, true);
            menuLinks.forEach((link) => link.addEventListener('click', closeMenu));
        }
    }

    const SCRAMBLE = 'abcdefghijklmnopqrstuvwxyz#%&*+=';
    function scramble(el, text) {
        if (reduced || el._scr) return;
        el._scr = true;
        let f = 0;
        const total = 14;
        const id = setInterval(() => {
            f++;
            el.textContent = text.split('').map((c, i) => (i < (f / total) * text.length || c === ' ') ? c : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0]).join('');
            if (f >= total) { clearInterval(id); el.textContent = text; el._scr = false; }
        }, 28);
    }

    /* =========================================================
       Custom cursor
       ========================================================= */
    function setupCursor() {
        if (!fine || reduced || !hasGSAP) return;
        const ring = document.createElement('div'); ring.className = 'cursor';
        const label = document.createElement('span'); label.className = 'cursor-label'; ring.appendChild(label);
        const dot = document.createElement('div'); dot.className = 'cursor-dot';
        document.body.append(ring, dot);
        html.classList.add('has-cursor');
        const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
        const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
        const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
        const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
        let shown = false;
        window.addEventListener('pointermove', e => {
            if (!shown) { shown = true; gsap.to([ring, dot], { opacity: 1, duration: 0.3 }); gsap.set([ring, dot], { x: e.clientX, y: e.clientY }); }
            rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
        }, { passive: true });
        document.addEventListener('pointerleave', () => gsap.to([ring, dot], { opacity: 0, duration: 0.2 }));
        document.addEventListener('pointerenter', () => shown && gsap.to([ring, dot], { opacity: 1, duration: 0.2 }));
        document.addEventListener('pointerdown', () => ring.classList.add('is-down'));
        document.addEventListener('pointerup', () => ring.classList.remove('is-down'));
        document.addEventListener('pointerover', e => {
            const lab = e.target.closest('[data-cursor]');
            if (lab) { label.textContent = lab.dataset.cursor; ring.classList.add('has-label'); ring.classList.remove('is-link'); return; }
            ring.classList.remove('has-label');
            ring.classList.toggle('is-link', !!e.target.closest('a, button, input, textarea'));
        });
    }

    /* =========================================================
       Magnetic + tilt + spotlight
       ========================================================= */
    function setupMagnetic() {
        if (!fine || reduced || !hasGSAP) return;
        $$('[data-magnetic]').forEach(el => {
            const strength = parseFloat(el.dataset.magnetic) || 0.35;
            const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
            const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                xTo((e.clientX - (r.left + r.width / 2)) * strength);
                yTo((e.clientY - (r.top + r.height / 2)) * strength);
            });
            el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
        });
    }
    function setupTilt(root = document) {
        if (!fine || reduced || !hasGSAP) {
            return;
        }
        $$('[data-tilt]', root).forEach(el => {
            if (el._tilt) return; el._tilt = true;
            const max = parseFloat(el.dataset.tilt) || 6;
            const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' });
            const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' });
            gsap.set(el, { transformPerspective: 900 });
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
                ry((px - 0.5) * max * 2); rx(-(py - 0.5) * max * 2);
                el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
            });
            el.addEventListener('pointerleave', () => { rx(0); ry(0); });
        });
    }

    /* =========================================================
       Modals: video, lightbox, pdf
       ========================================================= */
    function youtubeInfo(src) {
        const m = typeof src === 'string' && src.match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|watch\?v=))([\w-]+)/);
        return m ? { id: m[1], short: src.indexOf('/shorts/') !== -1 } : null;
    }
    function ytThumb(id, q = 'maxresdefault') { return 'https://i.ytimg.com/vi/' + id + '/' + q + '.jpg'; }

    let videoModal, pdfModal, lightbox, previewModal, lastFocus;
    function buildModals() {
        videoModal = document.createElement('div');
        videoModal.className = 'modal'; videoModal.setAttribute('role', 'dialog'); videoModal.setAttribute('aria-modal', 'true'); videoModal.setAttribute('aria-label', 'Video player');
        videoModal.innerHTML = '<div class="modal-backdrop"></div><div class="modal-box"><button class="modal-close" aria-label="Close video">' + ICON.close + '</button><div class="modal-player"></div><div class="modal-info"><h4></h4><p></p></div></div>';
        pdfModal = document.createElement('div');
        pdfModal.className = 'modal'; pdfModal.setAttribute('role', 'dialog'); pdfModal.setAttribute('aria-modal', 'true'); pdfModal.setAttribute('aria-label', 'Document preview');
        pdfModal.innerHTML = '<div class="modal-backdrop"></div><div class="modal-box modal-box--pdf"><button class="modal-close" aria-label="Close preview">' + ICON.close + '</button><iframe title="Document preview"></iframe></div>';
        lightbox = document.createElement('div');
        lightbox.className = 'lightbox'; lightbox.setAttribute('role', 'dialog'); lightbox.setAttribute('aria-modal', 'true'); lightbox.setAttribute('aria-label', 'Image viewer');
        lightbox.innerHTML = '<div class="lb-top"><span class="lb-count"></span><button class="modal-close lb-close" aria-label="Close viewer">' + ICON.close + '</button></div><button class="lb-nav lb-prev" aria-label="Previous image">' + ICON.prev + '</button><div class="lb-stage"><img alt=""></div><button class="lb-nav lb-next" aria-label="Next image">' + ICON.next + '</button><div class="lb-bottom"><h4></h4><p></p></div>';
        previewModal = document.createElement('dialog'); previewModal.style.cssText = 'margin:0;width:100%;height:100%;max-width:none;max-height:none;border:0;background:transparent;box-sizing:border-box;color:inherit'; previewModal.addEventListener('cancel', e => { e.preventDefault(); closePreview(); });
        previewModal.className = 'modal'; previewModal.setAttribute('role', 'dialog'); previewModal.setAttribute('aria-modal', 'true'); previewModal.setAttribute('aria-label', 'Website preview');
        previewModal.innerHTML = '<div class="modal-backdrop"></div><div class="preview-box"><div class="pv-bar"><span class="pv-title"></span><div class="pv-devices" role="group" aria-label="Preview size"><button class="active" data-device="desktop">Desktop</button><button data-device="tablet">Tablet</button><button data-device="mobile">Mobile</button></div><div class="pv-actions"><a class="btn btn--sm pv-open" target="_blank" rel="noopener">Open in new tab</a><button class="modal-close" aria-label="Close preview">' + ICON.close + '</button></div></div><div class="pv-stage" data-device="desktop"><div class="pv-frame"></div></div></div>';
        document.body.append(videoModal, pdfModal, lightbox, previewModal);
        $('.modal-backdrop', previewModal).addEventListener('click', closePreview);
        $('.modal-close', previewModal).addEventListener('click', closePreview);
        $$('.pv-devices button', previewModal).forEach(b => b.addEventListener('click', () => {
            $$('.pv-devices button', previewModal).forEach(x => x.classList.toggle('active', x === b));
            $('.pv-stage', previewModal).dataset.device = b.dataset.device;
        }));

        $('.modal-backdrop', videoModal).addEventListener('click', closeVideo);
        $('.modal-close', videoModal).addEventListener('click', closeVideo);
        $('.modal-backdrop', pdfModal).addEventListener('click', closePdf);
        $('.modal-close', pdfModal).addEventListener('click', closePdf);
        $('.lb-close', lightbox).addEventListener('click', closeLightbox);
        $('.lb-prev', lightbox).addEventListener('click', () => stepLightbox(-1));
        $('.lb-next', lightbox).addEventListener('click', () => stepLightbox(1));
        lightbox.addEventListener('click', e => { if (e.target.classList.contains('lb-stage') || e.target === lightbox) closeLightbox(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') { closeVideo(); closePdf(); closeLightbox(); closePreview(); }
            if (lightbox.classList.contains('open')) {
                if (e.key === 'ArrowLeft') stepLightbox(-1);
                if (e.key === 'ArrowRight') stepLightbox(1);
            }
        });
        // swipe
        let sx = null;
        const stage = $('.lb-stage', lightbox);
        stage.addEventListener('pointerdown', e => { sx = e.clientX; });
        stage.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50) stepLightbox(d < 0 ? 1 : -1); });
    }
    function openModal(m) {
        lastFocus = document.activeElement; m.classList.add('open'); lockScroll(true);
        if (hasGSAP && !reduced) gsap.fromTo($('.modal-box', m) || $('.lb-stage', m), { y: 40, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' });
        const c = $('.modal-close', m); if (c) c.focus({ preventScroll: true });
    }
    function closeModal(m) {
        if (!m.classList.contains('open')) return false;
        m.classList.remove('open'); lockScroll(false);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        return true;
    }
    function openVideo(url, title, desc) {
        track('video', title);
        const info = youtubeInfo(url);
        if (!info) { window.open(url, '_blank', 'noopener'); return; }
        const player = $('.modal-player', videoModal);
        player.classList.toggle('is-short', info.short);
        player.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + info.id + '?autoplay=1&rel=0&playsinline=1" title="' + (title || 'Video').replace(/"/g, '&quot;') + '" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture"></iframe>';
        $('h4', videoModal).textContent = title || '';
        $('.modal-info p', videoModal).textContent = desc || '';
        openModal(videoModal);
    }
    function closeVideo() { if (closeModal(videoModal)) $('.modal-player', videoModal).innerHTML = ''; }
    function openPreview(url, title) {
        track('preview', title);
        const frame = $('.pv-frame', previewModal);
        frame.innerHTML = '';
        const ifr = document.createElement('iframe');
        ifr.title = (title || 'Website') + ' preview';
        // hide the demo "back to portfolio" chip inside the embedded copy
        ifr.addEventListener('load', () => {
            try {
                const d = ifr.contentDocument; const st = d.createElement('style');
                st.textContent = '.demo-chip{display:none!important}'; d.head.appendChild(st); d.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); closePreview(); } });
            } catch (e) {}
        });
        ifr.src = url;
        frame.appendChild(ifr);
        $('.pv-title', previewModal).textContent = title || '';
        $('.pv-open', previewModal).href = url;
        $$('.pv-devices button', previewModal).forEach(x => x.classList.toggle('active', x.dataset.device === 'desktop'));
        $('.pv-stage', previewModal).dataset.device = 'desktop';
        openModal(previewModal); previewModal.showModal();
        $('.modal-close', previewModal).focus({ preventScroll: true });
    }
    function closePreview() { if (previewModal?.open) previewModal.close(); if (previewModal && closeModal(previewModal)) $('.pv-frame', previewModal).innerHTML = ''; }
    function openPdf(src) { $('iframe', pdfModal).src = src; openModal(pdfModal); }
    function closePdf() { if (closeModal(pdfModal)) $('iframe', pdfModal).removeAttribute('src'); }

    let lbItems = [], lbIndex = 0;
    function openLightbox(items, index) { lbItems = items; lbIndex = index; showLightbox(true); openModalLB(); }
    function openModalLB() { lastFocus = document.activeElement; lightbox.classList.add('open'); lockScroll(true); $('.lb-close', lightbox).focus({ preventScroll: true }); }
    function closeLightbox() { if (!lightbox.classList.contains('open')) return; lightbox.classList.remove('open'); lockScroll(false); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
    function showLightbox(first) {
        const it = lbItems[lbIndex]; if (!it) return;
        const img = $('.lb-stage img', lightbox);
        const set = () => { img.src = it.src; img.alt = it.alt || it.title; };
        if (hasGSAP && !reduced && !first) {
            gsap.to(img, { opacity: 0, x: -20, duration: 0.18, onComplete: () => { set(); gsap.fromTo(img, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out' }); } });
        } else { set(); if (hasGSAP && !reduced) gsap.fromTo(img, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' }); }
        $('.lb-count', lightbox).textContent = String(lbIndex + 1).padStart(2, '0') + ' / ' + String(lbItems.length).padStart(2, '0');
        $('.lb-bottom h4', lightbox).textContent = it.title || '';
        $('.lb-bottom p', lightbox).textContent = it.cat || '';
        [lbIndex + 1, lbIndex - 1].forEach(i => { const n = lbItems[(i + lbItems.length) % lbItems.length]; if (n) { const p = new Image(); p.src = n.src; } });
    }
    function stepLightbox(d) { if (!lbItems.length) return; lbIndex = (lbIndex + d + lbItems.length) % lbItems.length; showLightbox(false); }

    /* =========================================================
       Command palette
       ========================================================= */
    function go(href) {
        const a = document.createElement('a');
        a.href = href; a.style.display = 'none';
        document.body.appendChild(a); a.click(); a.remove();
    }
    function setupPalette() {
        const root = document.createElement('div');
        root.className = 'palette'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Command palette');
        root.innerHTML = '<div class="palette-backdrop"></div><div class="palette-box"><div class="palette-input">' + ICON.search + '<input type="text" placeholder="Type a command or search…" aria-label="Search commands" autocomplete="off" spellcheck="false"></div><div class="palette-list" role="listbox"></div><div class="palette-foot"><span><span class="kbd">↑↓</span> navigate</span><span><span class="kbd">↵</span> select</span><span><span class="kbd">esc</span> close</span></div></div>';
        document.body.appendChild(root);
        const input = $('input', root), list = $('.palette-list', root);
        const nav = href => () => go(href);
        const cmds = [
            { g: 'Pages', t: 'Home', k: 'Go to', run: nav('index.html') },
            { g: 'Pages', t: 'Projects', k: 'Go to', run: nav('projects.html') },
            { g: 'Pages', t: 'About', k: 'Go to', run: nav('about.html') },
            { g: 'Pages', t: 'My full stack', k: 'Tools', run: nav('stack.html') },
            { g: 'Pages', t: 'Contact', k: 'Go to', run: nav('contact.html') },
            { g: 'Work', t: 'Watch videos', k: 'Projects', run: nav('projects.html#videos') },
            { g: 'Work', t: 'Photography', k: 'Projects', run: nav('projects.html#photography') },
            { g: 'Work', t: 'Logo design', k: 'Projects', run: nav('projects.html#logos') },
            { g: 'Work', t: 'Web & systems projects', k: 'Projects', run: nav('projects.html#web') },
            { g: 'Work', t: 'Slides & documents', k: 'Projects', run: nav('projects.html#documents') },
            { g: 'Actions', t: 'Toggle light / dark theme', k: 'Theme', run: toggleTheme },
            { g: 'Actions', t: 'Copy email address', k: 'Copy', run: copyEmail },
            { g: 'Actions', t: 'Send me a message', k: 'Contact', run: nav('contact.html') },
            { g: 'Social', t: 'LinkedIn', k: 'Open', run: () => window.open('https://www.linkedin.com/in/ian-jay-macaraeg-761606292/', '_blank', 'noopener') },
            { g: 'Social', t: 'Facebook', k: 'Open', run: () => window.open('https://www.facebook.com/jayiannnn', '_blank', 'noopener') },
            { g: 'Social', t: 'Instagram', k: 'Open', run: () => window.open('https://www.instagram.com/_yanjeiii/', '_blank', 'noopener') },
            { g: 'Social', t: 'Threads', k: 'Open', run: () => window.open('https://www.threads.com/@_yanjeiii', '_blank', 'noopener') },
            { g: 'Social', t: 'X (Twitter)', k: 'Open', run: () => window.open('https://x.com/yanjeiiii', '_blank', 'noopener') }
        ];
        let shown = [], sel = 0;
        function render() {
            const q = input.value.trim().toLowerCase();
            shown = cmds.filter(c => !q || (c.t + ' ' + c.g + ' ' + c.k).toLowerCase().includes(q));
            sel = 0; list.innerHTML = '';
            if (!shown.length) { list.innerHTML = '<div class="palette-empty">No results for “' + q.replace(/[<>&]/g, '') + '”</div>'; return; }
            let g = '';
            shown.forEach((c, i) => {
                if (c.g !== g) { g = c.g; const h = document.createElement('div'); h.className = 'palette-group'; h.textContent = g; list.appendChild(h); }
                const b = document.createElement('button');
                b.className = 'palette-item' + (i === 0 ? ' is-active' : ''); b.setAttribute('role', 'option');
                b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = c.t; b.lastChild.textContent = c.k;
                b.addEventListener('click', () => run(i));
                b.addEventListener('mousemove', () => setSel(i));
                list.appendChild(b);
            });
        }
        function setSel(i) { sel = i; $$('.palette-item', list).forEach((b, n) => b.classList.toggle('is-active', n === i)); const a = $('.palette-item.is-active', list); if (a) a.scrollIntoView({ block: 'nearest' }); }
        function run(i) { const c = shown[i]; if (!c) return; close(); setTimeout(c.run, 120); }
        function open() { root.classList.add('open'); lockScroll(true); input.value = ''; render(); input.focus(); if (hasGSAP && !reduced) gsap.fromTo($('.palette-box', root), { y: -20, scale: 0.97, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' }); }
        function close() { if (!root.classList.contains('open')) return; root.classList.remove('open'); lockScroll(false); }
        input.addEventListener('input', render);
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((sel + 1) % shown.length); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((sel - 1 + shown.length) % shown.length); }
            if (e.key === 'Enter') { e.preventDefault(); run(sel); }
        });
        $('.palette-backdrop', root).addEventListener('click', close);
        document.addEventListener('keydown', e => {
            const typing = /input|textarea/i.test((document.activeElement || {}).tagName || '');
            if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); root.classList.contains('open') ? close() : open(); }
            else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
            else if (e.key === 'Escape') close();
        });
        $$('[data-palette]').forEach(b => b.addEventListener('click', open));
    }

    /* =========================================================
       Page transitions
       ========================================================= */
    function setupTransitions() {
        const curtain = $('.curtain'), word = $('.curtain-word');
        if (!curtain) return;
        const labels = { 'index.html': 'Home', '': 'Home', 'projects.html': 'Projects', 'about.html': 'About', 'stack.html': 'My stack', 'contact.html': 'Contact' };
        if (html.classList.contains('pt-in') && hasGSAP && !reduced) {
            try { word.textContent = sessionStorage.getItem('ptLabel') || ''; } catch (e) {}
            gsap.set(curtain, { yPercent: 0 });
            html.classList.remove('pt-in');
            gsap.set(word, { opacity: 1 });
            curtain._intro = gsap.timeline({ delay: 0.05 })
                .to(word, { yPercent: -40, opacity: 0, duration: 0.3, ease: 'power3.in' })
                .to(curtain, { yPercent: -101, borderRadius: '0 0 50% 50% / 0 0 14% 14%', duration: 0.65, ease: 'power4.inOut' }, '-=0.1')
                .set(curtain, { yPercent: 101, borderRadius: '50% 50% 0 0 / 14% 14% 0 0' });
        } else html.classList.remove('pt-in');
        try { sessionStorage.removeItem('pt'); } catch (e) {}

        document.addEventListener('click', e => {
            if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest('a[href]');
            if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
            const url = new URL(a.href, location.href);
            if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
            if (url.pathname === location.pathname) return;       // same page (hash handled elsewhere)
            e.preventDefault();
            if (!hasGSAP || reduced) { location.href = a.href; return; }
            const file = url.pathname.split('/').pop();
            word.textContent = labels[file] || '';
            try { sessionStorage.setItem('pt', '1'); sessionStorage.setItem('ptLabel', labels[file] || ''); } catch (er) {}
            if (menuOpen) lockScroll(false);
            gsap.set(curtain, { yPercent: 101, borderRadius: '50% 50% 0 0 / 14% 14%' });
            gsap.timeline({ onComplete: () => { location.href = a.href; } })
                .to(curtain, { yPercent: 0, borderRadius: '0', duration: 0.55, ease: 'power4.inOut' })
                .fromTo(word, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }, '-=0.25');
        });
        window.addEventListener('pageshow', e => { if (e.persisted && hasGSAP) { gsap.set(curtain, { yPercent: 101 }); gsap.set(word, { opacity: 0 }); lockScroll(false); } });
    }

    /* =========================================================
       Preloader (first visit per session)
       ========================================================= */
    function runPreloader() {
        return new Promise(resolve => {
            const pre = $('.preloader');
            if (!pre || !html.classList.contains('pre') || !hasGSAP || reduced) {
                if (pre) pre.remove(); html.classList.remove('pre');
                const lifting = $('.curtain') && $('.curtain')._intro;
                return lifting ? setTimeout(resolve, 650) : resolve();
            }
            const nameEl = $('.pre-name', pre);
            const text = nameEl.dataset.text || nameEl.textContent;
            nameEl.innerHTML = text.split('').map(c => c === ' ' ? '<span class="ch">&nbsp;</span>' : '<span class="ch">' + c + '</span>').join('');
            const count = $('.pre-count', pre), bar = $('.pre-bar', pre);
            const obj = { v: 0 };
            lockScroll(true);
            const tl = gsap.timeline({ onComplete: () => { pre.remove(); html.classList.remove('pre'); lockScroll(false); resolve(); } });
            tl.to($$('.ch', nameEl), { y: 0, duration: 0.7, ease: 'power4.out', stagger: 0.025 }, 0)
              .to(obj, { v: 100, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(obj.v)).padStart(3, '0'); } }, 0)
              .to(bar, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 0)
              .to($$('.ch', nameEl), { y: '-105%', duration: 0.45, ease: 'power3.in', stagger: 0.015 }, 1.0)
              .to([count, $('.pre-top', pre), $('.pre-bottom', pre)], { opacity: 0, duration: 0.3 }, 1.0)
              .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'power4.inOut' }, 1.3);
            gsap.set(pre, { clipPath: 'inset(0 0 0% 0)' });
        });
    }

    /* =========================================================
       Marquee with scroll-velocity boost
       ========================================================= */
    function setupMarquees() {
        if (!hasGSAP || reduced) return;
        $$('.marquee').forEach(m => {
            const track = $('.marquee-track', m);
            const first = track.firstElementChild;
            if (!first) return;
            const base = parseFloat(m.dataset.speed) || 1;
            const dirBase = m.dataset.dir === 'right' ? 1 : -1;
            const fill = () => {
                $$('[data-clone]', track).forEach(n => n.remove());
                const need = Math.ceil((window.innerWidth * 2) / Math.max(first.offsetWidth, 1));
                for (let i = 0; i < need; i++) { const c = first.cloneNode(true); c.setAttribute('data-clone', ''); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); }
            };
            fill();
            let x = 0, boost = 0;
            window.addEventListener('resize', fill);
            let on = true;
            if ('IntersectionObserver' in window) new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(m);
            gsap.ticker.add((t, dt) => {
                if (!on) return;
                const w = first.offsetWidth; if (!w) return;
                boost = lerp(boost, Math.min(Math.abs(state.velocity) * 0.9, 14), 0.08);
                const flip = (m.dataset.follow !== undefined) ? (state.dir >= 0 ? 1 : -1) : 1;
                x += dirBase * flip * (base * 0.5 + boost) * (dt / 16.67);
                if (x <= -w) x += w; if (x > 0) x -= w;
                track.style.transform = 'translate3d(' + x + 'px,0,0)';
            });
        });
    }

    /* =========================================================
       Generic scroll animations
       ========================================================= */
    function setupReveals(root = document) {
        if (!hasGSAP || reduced) return;
        // fade-up
        const els = $$('[data-reveal]', root).filter(e => !e._rv);
        els.forEach(e => e._rv = true);
        if (els.length) {
            gsap.set(els, { y: 40 });
            ScrollTrigger.batch(els, {
                start: 'top 90%', once: true,
                onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, overwrite: true })
            });
        }
        // clip image wipe
        $$('[data-clip]', root).forEach(e => {
            if (e._rv) return; e._rv = true;
            ScrollTrigger.create({ trigger: e, start: 'top 88%', once: true, onEnter: () => gsap.to(e, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'power4.inOut', onComplete: () => { e.style.clipPath = 'none'; } }) });
        });
        // split text (lines, masked)
        if (typeof SplitText !== 'undefined') {
            $$('[data-split]', root).forEach(e => {
                if (e._sp) return; e._sp = true;
                const mode = e.dataset.split || 'lines';
                if (e.closest('.hero')) return;                 // hero handled in intro
                SplitText.create(e, {
                    type: mode === 'words' ? 'words,lines' : 'lines', mask: 'lines', autoSplit: true,
                    onSplit: self => gsap.from(mode === 'words' ? self.words : self.lines, {
                        yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: mode === 'words' ? 0.03 : 0.12,
                        scrollTrigger: { trigger: e, start: 'top 88%', once: true }
                    })
                });
            });
        }
        // parallax images inside frames
        $$('[data-parallax-img]', root).forEach(f => {
            if (f._px) return; f._px = true;
            const img = $('img', f); if (!img) return;
            const amt = parseFloat(f.dataset.parallaxImg) || 8;
            gsap.fromTo(img, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
        // generic parallax (speed in percent of own height)
        $$('[data-parallax]', root).forEach(e => {
            if (e._px) return; e._px = true;
            const s = parseFloat(e.dataset.parallax) || 10;
            gsap.fromTo(e, { yPercent: s }, { yPercent: -s, ease: 'none', scrollTrigger: { trigger: e.parentElement || e, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
        // counters
        $$('[data-count]', root).forEach(e => {
            if (e._ct) return; e._ct = true;
            const end = parseFloat(e.dataset.count), o = { v: 0 }, suffix = e.dataset.suffix || '';
            const set = () => { e.firstChild.textContent = Math.round(o.v); };
            e.textContent = '0'; if (suffix) { const s = document.createElement('sup'); s.textContent = suffix; e.appendChild(s); }
            ScrollTrigger.create({ trigger: e, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: set }) });
        });
    }

    /* =========================================================
       Footer: clock, year
       ========================================================= */
    /* small endless animations stop while they are off screen: each one costs a style pass on every frame */
    function setupResting() {
        if (!('IntersectionObserver' in window)) return;
        const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('rest', !e.isIntersecting)), { rootMargin: '60px' });
        $$('.pulse-dot, .toolset .nm, .pup, .bay, .vshelf').forEach(e => io.observe(e));
    }
    function setupFooter() {
        const y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
        const clocks = $$('[data-clock]');
        if (clocks.length) {
            const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
            const tick = () => { const t = fmt.format(new Date()); clocks.forEach(c => { c.textContent = t; }); };
            tick(); setInterval(tick, 1000);
        }
        $$('[data-copy-email]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); copyEmail(); }));
        $$('[data-top]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }));
    }

    /* =========================================================
       Confetti (contact success + easter egg)
       ========================================================= */
    function confetti(x, y, count = 120) {
        if (reduced) return;
        const cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9950';
        cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
        const ctx = cv.getContext('2d');
        const colors = ['#ee6f5a', '#f2b66a', '#ece9d6', '#ffffff', '#c4503d'];
        const ps = Array.from({ length: count }, () => ({ x, y, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[(Math.random() * colors.length) | 0] }));
        let f = 0;
        (function frame() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            ps.forEach(p => { p.vy += 0.38; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
            if (++f < 190) requestAnimationFrame(frame); else cv.remove();
        })();
    }
    function setupEasterEgg() {
        const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
        let i = 0;
        document.addEventListener('keydown', e => {
            i = (e.key === seq[i] || e.key.toLowerCase() === seq[i]) ? i + 1 : (e.key === seq[0] ? 1 : 0);
            if (i === seq.length) { i = 0; confetti(innerWidth / 2, innerHeight / 2, 220); toast('You found the secret — thanks for exploring!'); }
        });
    }

    /* =========================================================
       Shared hero intro for inner pages
       ========================================================= */
    function innerHeroIntro() {
        const hero = $('.page-hero');
        if (!hero || !hasGSAP || reduced) return;
        const h1 = $('h1', hero);
        if (h1) gsap.set(h1, { visibility: 'visible' });
        const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
        if (typeof SplitText !== 'undefined' && h1) {
            const sp = SplitText.create(h1, { type: 'chars,lines', mask: 'lines' });
            tl.from(sp.chars, { yPercent: 120, rotate: 6, duration: 1.1, stagger: 0.025 }, 0);
        } else if (h1) tl.from(h1, { y: 60, opacity: 0, duration: 1 }, 0);
        tl.fromTo($$('[data-hero]', hero), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1 }, 0.35);
        gsap.to($$('.blob', hero), { y: 80, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }

    /* the work travels through the arches without stopping, and the highlight runs along the sentence with it */
    function setupArcade(hero) {
        const row = $('.arcade', hero), marks = $$('.hl-word', hero), hold = $('.hold', hero);
        const bays = marks.map(m => $('.bay a[href="' + m.getAttribute('href') + '"]', hero).parentElement); // in sentence order, wherever each arch stands
        const SPEED = 26, STAY = 1.7; let cur = -1, next = null, paused = false, seen = true, held = false, ready = false;
        /* two identical halves: moving by exactly one half loops without a seam; neighbours travel in opposite directions */
        const runs = bays.map((b, i) => {
            const s = $('.strip', b);
            [...s.children].forEach(m => s.appendChild(m.cloneNode()));
            const up = [{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }];
            const a = s.animate(i % 2 ? up.reverse() : up, { duration: 60000, iterations: Infinity });
            const pace = () => { if (s.offsetHeight) a.effect.updateTiming({ duration: s.offsetHeight / 2 / SPEED * 1000 }); };
            const imgs = [...s.children]; let left = imgs.length; pace();
            imgs.forEach(m => m.complete ? left-- : ['load', 'error'].forEach(e => m.addEventListener(e, () => { if (!--left) pace(); }, { once: true })));
            if (!left) pace();
            return a;
        });
        const light = i => {
            if (i === cur) return;
            const inks = marks.map(m => $('.ink', m));
            if (cur >= 0) gsap.to(inks[cur], { clipPath: 'inset(0% 0% 0% 100%)', onComplete() { gsap.set(this.targets(), { visibility: 'hidden' }); }, duration: .6, ease: 'power3.inOut', overwrite: true });
            gsap.fromTo(inks[i], { clipPath: 'inset(0% 100% 0% 0%)', visibility: 'visible' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .6, ease: 'power3.inOut', overwrite: true });
            bays.forEach((b, n) => b.classList.toggle('on', n === i)); row.classList.add('lit'); cur = i;
        };
        const step = () => { light((cur + 1) % marks.length); queue(); };
        const queue = () => { if (next) next.kill(); next = ready && !paused && seen && !held ? gsap.delayedCall(STAY + .6, step) : null; };
        const sync = () => { runs.forEach(a => paused || !seen ? a.pause() : a.play()); queue(); };
        /* pointing at a word or an arch keeps the light there, and slows that arch so the work can be seen */
        [marks, bays.map(b => b.firstElementChild)].forEach(set => set.forEach((el, i) => {
            const on = () => { if (!ready) return; held = true; light(i); runs[i].updatePlaybackRate(.35); queue(); };
            const off = () => { held = false; runs[i].updatePlaybackRate(1); queue(); };
            el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); el.addEventListener('pointerleave', off);
            el.addEventListener('focus', () => { if (el.matches(':focus-visible')) on(); }); el.addEventListener('blur', off);
        }));
        hold.addEventListener('click', () => { paused = !paused; hold.setAttribute('aria-pressed', paused); hold.setAttribute('aria-label', paused ? 'Play the moving work' : 'Pause the moving work'); sync(); });
        new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(hero);
        return { start() { ready = true; step(); } };
    }

    /* =========================================================
       Page: HOME
       ========================================================= */
    /* ---------- the guide: his own drawing cut into parts and posed every frame ---------- */
    function setupPuppet(el) {
        const body = $$('.pt-body', el), shadow = $('.pup-sh', el), P = {};
        ['arm', 'wave', 'swingl', 'swingr', 'legl', 'legr', 'head', 'open'].forEach(n => { P[n] = $('.pt-' + n, el).style; });
        const st = { walk: 0, want: 0, ph: 0, to: 0, talk: 0, until: 0, wave: 0 }, sin = Math.sin;
        let on = false, u = 1, beat = 0, shape = 0, off;
        const cls = (n, v) => el.classList.toggle(n, v);
        const size = () => { u = el.offsetHeight / 928; };
        size(); window.addEventListener('resize', size);
        new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; size(); }).observe(el);
        gsap.ticker.add((t, dt) => {
            if (!on) return;
            const e = Math.min(1, dt / 110), talking = t < st.until;
            st.walk += (st.want - st.walk) * e;
            st.talk += ((talking ? 1 : 0) - st.talk) * e;
            st.ph += clamp(st.to - st.ph, -0.34, 0.34);
            const w = st.walk, k = st.talk, a = st.ph, wv = st.wave;
            const up = -(Math.abs(sin(a)) * 7 * w + (1 + sin(t * 2.1)) * 1.6 + Math.abs(sin(t * 7)) * 1.6 * k);
            if (w > 0.22) cls('walks', true); else if (w < 0.1) cls('walks', false);
            cls('waves', wv > 0.04);
            cls('looks', t < st.until + 0.5 && t % 2.1 > 0.13);            // eyes open while he talks, with a blink
            body.forEach(b => { b.style.transform = `translateY(${up * u}px)`; });
            P.head.transform = `translateY(${sin(t * 2.1 - 0.7) * 0.9 * u}px) rotate(${sin(a) * 2.4 * w + sin(t * 1.05) * 1.3 + sin(t * 5.3) * 1.5 * k - wv * 2}deg)`;
            P.arm.transform = `rotate(${sin(t * 1.7) * 1.5 + (sin(t * 4.4) * 5 + 4) * k}deg)`;
            P.wave.transform = `rotate(${-26 * (1 - wv) + sin(t * 11) * 13 * wv}deg)`;
            P.swingl.transform = `rotate(${3 + sin(a) * 17 * w}deg)`;
            P.swingr.transform = `rotate(${-3 + sin(a) * 17 * w}deg)`;
            P.legl.transform = `translateY(${-Math.max(0, Math.cos(a)) * 21 * w * u}px) rotate(${sin(a) * 11 * w}deg)`;
            P.legr.transform = `translateY(${-Math.max(0, -Math.cos(a)) * 21 * w * u}px) rotate(${sin(a) * 11 * w}deg)`;
            shadow.style.transform = `scale(${1 - Math.abs(sin(a)) * 0.06 * w})`;
            /* the mouth steps between shapes like drawn frames, never the same one twice in a row */
            if (!talking) shape = 0;
            else if (t > beat) { beat = t + 0.085 + Math.random() * 0.05; shape = (shape + 1 + Math.floor(Math.random() * 3)) % 4; }
            cls('says', shape > 0);
            const m = [1, 0.5, 0.78, 1.08][shape];
            P.open.transform = `scale(${0.72 + m * 0.28}, ${m})`;
        });
        return {
            talk: sec => { st.until = gsap.ticker.time + sec; },
            wave: () => { gsap.killTweensOf(st, 'wave'); gsap.timeline().to(st, { wave: 1, duration: 0.25 }).to(st, { wave: 0, duration: 0.4 }, 1.35); },
            step: ph => {
                const d = ph - st.to; if (Math.abs(d) < 0.01) return;
                if (Math.abs(d) > 7) st.ph = ph - Math.sign(d) * 6;        // after a long jump he only takes the last steps
                st.to = ph; st.want = 1; clearTimeout(off); off = setTimeout(() => { st.want = 0; }, 150);
            }
        };
    }
    function setupGuide() {
        const sec = $('.guide'); if (!sec) return;
        const still = reduced || !hasGSAP;
        setupAsk(sec, still); setupWalk(sec, still);
    }
    function setupAsk(sec, still) {
        const asks = $$('.ask', sec), ans = $$('.ans', sec), me = $('.me', sec), bubble = $('.bubble', sec), doll = still ? null : setupPuppet(me);
        let typed = null, hop = null;
        const say = (i, first) => {
            asks.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
            ans.forEach((a, n) => { a.hidden = n !== i; });
            if (still) return;
            if (typed) typed.revert();
            const p = $('p', ans[i]), act = $('.act', ans[i]), time = p.textContent.length * 0.014;
            typed = gsap.context(() => {
                if (typeof SplitText !== 'undefined') gsap.from(SplitText.create(p, { type: 'words,chars', aria: 'none' }).chars, { opacity: 0, duration: 0.01, stagger: { amount: time } });
                gsap.from(act, { opacity: 0, y: 10, duration: 0.5, delay: time });
            });
            doll.talk(time + 0.25);
            if (first || i > 2) doll.wave();
            if (hop) hop.kill();
            hop = gsap.timeline().set(me, { y: 0, scaleX: 1, scaleY: 1 })
                .to(me, { scaleY: 0.93, scaleX: 1.05, duration: 0.1 })
                .to(me, { y: -34, scaleY: 1.03, scaleX: 0.98, duration: 0.24, ease: 'power2.out' })
                .to(me, { y: 0, duration: 0.22, ease: 'power2.in' })
                .to(me, { scaleY: 0.95, scaleX: 1.04, duration: 0.08 })
                .to(me, { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'elastic.out(1,.5)' });
        };
        let asked = false;
        asks.forEach((b, i) => b.addEventListener('click', () => { asked = true; say(i); }));
        if (still) return;
        gsap.from($('.booth .arch', sec), { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: sec, start: 'top 60%', once: true } });
        gsap.from(asks, { y: 20, opacity: 0, stagger: 0.07, duration: 0.6, clearProps: 'opacity,transform', scrollTrigger: { trigger: sec, start: 'top 45%', once: true } });
        gsap.set(me, { autoAlpha: 0 }); gsap.set(bubble, { opacity: 0, scale: 0.9, transformOrigin: '0% 85%' });
        ScrollTrigger.create({ trigger: sec, start: 'top 45%', once: true, onEnter: () => {
            if (!sec.classList.contains('is-away')) gsap.set(me, { autoAlpha: 1 });
            gsap.to(bubble, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' });
            if (!asked) say(0, true);
        } });
    }
    /* he leaves his arch and walks the line; each stop speaks when he gets there */
    function setupWalk(sec, still) {
        const trail = $('.trail', sec), svg = $('.way', trail), ink = $('.ink2', svg), arch = $('.booth .arch', sec), me = $('.me', sec), man = $('.walker', trail), stops = $$('.stop', trail);
        const H = 1000, told = new Set();
        let y0 = 0, len = 1, gap = 0, box, ys = [];
        const build = () => {
            const t = trail.getBoundingClientRect(), a = arch.getBoundingClientRect(), s = svg.getBoundingClientRect();
            const phone = innerWidth <= 600, narrow = innerWidth <= 860;
            box = { left: s.left - t.left, w: s.width, h: t.height };
            /* on wide screens the line starts at the foot of the arch, otherwise below the questions */
            gap = narrow ? 0 : t.top - a.bottom; y0 = -gap / t.height * H;
            ys = stops.map(el => { const r = el.getBoundingClientRect(); return (r.top - t.top + r.height / 2) / t.height * H; });
            let x = phone ? 50 : (a.left + a.width / 2 - s.left) / s.width * 100, y = y0, d = `M${x} ${y}`;
            const to = (nx, ny) => { const m = (ny - y) / 2; d += `C${x} ${y + m} ${nx} ${ny - m} ${nx} ${ny}`; x = nx; y = ny; };
            ys.forEach((v, i) => to(phone ? (i % 2 ? 92 : 8) : (i % 2 ? 77 : 23), v)); to(50, H);
            $$('path', svg).forEach(p => p.setAttribute('d', d));
            len = ink.getTotalLength();
        };
        build();
        if (still) { window.addEventListener('resize', build); window.addEventListener('load', build); return; }

        const doll = setupPuppet($('.pup', man)), NS = 'http://www.w3.org/2000/svg';
        const cp = document.createElementNS(NS, 'clipPath'), clip = document.createElementNS(NS, 'rect');
        cp.id = 'walked'; clip.setAttribute('x', -400); clip.setAttribute('width', 900); cp.append(clip); svg.prepend(cp); ink.setAttribute('clip-path', 'url(#walked)');
        const at = y => { let a = 0, b = len, p; for (let i = 0; i < 18; i++) { const q = (a + b) / 2; p = ink.getPointAtLength(q); if (p.y < y) a = q; else b = q; } return p; };
        let away = false, lastX = null, side = 1, rest;
        const leave = v => {
            if (v === away) return; away = v; sec.classList.toggle('is-away', v);
            gsap.to(me, { autoAlpha: v ? 0 : 1, duration: 0.2 }); gsap.to(man, { opacity: v ? 1 : 0, duration: 0.2 });
            if (v) gsap.fromTo($('.pup', man), { scale: 1.5 }, { scale: 1, duration: 0.5, ease: 'back.out(1.6)' });
        };
        const speak = i => {
            if (told.has(i)) return; told.add(i); doll.wave(); doll.talk(1.6);
            const b = $('.txt', stops[i]);
            gsap.timeline().to(b, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.7)' }).fromTo(b.children, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.07 }, 0.12);
        };
        gsap.set(man, { opacity: 0 });
        const lean = gsap.quickTo(man, 'rotation', { duration: 0.3 });
        stops.forEach((s, i) => {
            gsap.set($('.txt', s), { opacity: 0, scale: 0.82, transformOrigin: innerWidth > 600 && i % 2 ? '100% 50%' : '0% 50%' });
            gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 82%', once: true } })
                .from($('.pic', s), { clipPath: 'inset(100% 0 0 0)', duration: 1.1, ease: 'power4.inOut' })
                .from($('.pic img', s), { scale: 1.35, duration: 1.4, ease: 'power4.out' }, 0.1);
        });
        const draw = k => {
            const y = y0 + (H - y0) * k, p = at(y), x = box.left + p.x / 100 * box.w, py = p.y / H * box.h, dx = lastX === null ? 0 : x - lastX;
            clip.setAttribute('y', y0); clip.setAttribute('height', Math.max(0, p.y - y0 + 0.5));
            if (Math.abs(dx) > 0.6) side = Math.sign(dx);
            lastX = x;
            gsap.set(man, { x, y: py });
            lean(Math.abs(dx) > 0.6 ? side * 3 : 0);       // leans into the turn
            clearTimeout(rest); rest = setTimeout(() => lean(0), 150);
            doll.step(py / 30); leave(k > 0.004);
            ys.forEach((v, i) => { if (y > v - 26) speak(i); });
        };
        const redraw = self => draw(self.progress);
        ScrollTrigger.addEventListener('refreshInit', build);
        ScrollTrigger.create({ trigger: trail, start: () => `top-=${gap} 60%`, end: 'bottom 60%', invalidateOnRefresh: true, onUpdate: redraw, onRefresh: redraw });
    }

    /* buttons that show one group of tools; run gets the group, or an empty string for all of them */
    function groupButtons(box, run) {
        const all = $$('button', box);
        all.forEach(b => b.addEventListener('click', () => {
            const none = b.getAttribute('aria-pressed') === 'true' && !all.some(x => !x.dataset.c);   // press again to clear, where there is no "All"
            all.forEach(x => x.setAttribute('aria-pressed', x === b && !none));
            run(none ? '' : b.dataset.c);
        }));
    }

    /* ---------- tools: a keyboard that types the name of the tool, also from the visitor's own keys ---------- */
    function setupKeyboard() {
        const sec = $('.toolset'); if (!sec) return;
        const board = $('.board', sec), keys = $$('button.key', sec), out = $('.out', sec), nm = $('.nm', sec), say = $('.say', sec);
        const by = {}; keys.forEach(b => { by[$('kbd', b).textContent] = b; });
        let typing, lift, last = 0, seen = false, turn = 0;
        const press = b => {
            clearInterval(typing); clearTimeout(lift);
            keys.forEach(x => x.classList.toggle('down', x === b));
            lift = setTimeout(() => b.classList.remove('down'), 900);
            const name = b.dataset.n; say.textContent = b.dataset.s;
            if (reduced) { nm.textContent = name; return; }
            let n = 1; nm.textContent = name[0];
            typing = setInterval(() => { nm.textContent = name.slice(0, ++n); if (n >= name.length) clearInterval(typing); }, 32);
        };
        const user = b => { last = Date.now(); press(b); };
        keys.forEach(b => b.addEventListener('click', () => user(b)));
        document.addEventListener('keydown', e => {
            if (!seen || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1) return;
            if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
            if ($('[aria-modal="true"].open')) return;
            const b = by[e.key.toUpperCase()]; if (b) user(b);
        });
        groupButtons($('.cats', sec), c => {
            last = Date.now();
            keys.forEach(b => { b.classList.toggle('lit', !!c && b.dataset.c === c); b.classList.toggle('dim', !!c && b.dataset.c !== c); });
        });
        if (!('IntersectionObserver' in window)) return;
        if (!reduced) board.classList.add('wait');
        new IntersectionObserver(es => { if (es[es.length - 1].isIntersecting) board.classList.remove('wait'); }, { threshold: 0.12 }).observe($('.desk', sec));
        new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }, { threshold: 0.3 }).observe($('.desk', sec));
        /* plays by itself until the visitor takes over, and again when they stop */
        if (!reduced) setInterval(() => { if (seen && !document.hidden && Date.now() - last > 9000 && !board.matches(':hover, :focus-within')) press(by['PSHAWVJYFEUGC'[turn++ % 13]]); }, 2200);
    }

    /* ---------- web & systems: a ringed flip card, and the site it names comes apart with the scroll ---------- */
    // folder of the site: word on the card, card colour, text colour, then where the menu, words, buttons and picture sit (left top width height, in %)
    // the layers are assets/img/web/<folder>-0.webp (background) to -4.webp; a project that is not listed here shows its screenshot in one piece
    const FLIP = {
        'trabahofinder': ['job board', '#143c2d', '#f3efe2', ['0 0 100 9.25', '2.03 21.6 54.3 29.2', '2.03 51.55 54.3 10.94', '57.27 14.75 40.7 57.5']],
        'learnpath': ['school', '#2338a8', '#fff', ['0 0 20.63 100', '22.2 11.12 76.2 32', '22.2 43.76 76.2 19.44', '22.2 64 50.45 36']],
        'construction': ['building company', '#141413', '#ffb400', ['0 0 100 10.26', '2.03 14.62 49.83 48.64', '2.03 64.75 49.83 9.5', '52.67 14.14 45.3 60.59']],
        'clinic': ['clinic', '#e9f8f4', '#14524e', ['0 0 100 10.75', '2.03 17.55 47.19 52.7', '2.03 71.76 47.19 9.5', '52.01 16.26 45.94 77.49']],
        'restaurant': ['restaurant', '#260d0a', '#e2b877', ['0 0 100 10.26', '3.28 12.75 52.5 73.38', '3.28 88.13 52.5 8.5', '60.16 17.44 36.56 74.5']],
        'salon-spa': ['salon', '#f5e6dd', '#40312a', ['0 0 100 11.74', '2.66 17.84 51.06 63.82', '2.66 83.17 51.06 8.5', '56.03 15.65 41.31 84.35']],
        'real-estate': ['real estate agency', '#0e1f31', '#f0bf5e', ['0 0 100 10.26', '2.03 14.14 46.4 71.2', '2.03 87.84 95.94 12.16', '49.36 18.78 48.61 61.92']],
        'gym': ['gym', '#f2f1ec', '#111', ['0 0 100 9.74', '2.66 15.25 44.68 70.16', '2.66 86.4 39.58 9.5', '55.78 23.76 41.56 70']],
        'law-accounting': ['law firm', '#efe8d8', '#0f3329', ['0 0 100 7.89', '14.17 13.6 38.46 67.66', '14.17 82.42 38.46 6.32', '55.25 25.55 30.58 55.3']],
        'auto-repair': ['repair shop', '#c30f12', '#fff', ['0 0 100 9.74', '1.72 15.25 49.63 70.8', '1.72 87.04 36.65 8.51', '53.17 35.07 45.11 47.66']],
        'tutoring': ['tutoring center', '#fff8e3', '#1d3fa8', ['0 0 100 10.26', '2.03 15.52 49.11 45.62', '2.03 62.14 49.11 9.5', '53.33 12.54 44.64 73.73']],
        'home-cleaning': ['cleaning service', '#1556d6', '#fff', ['0 0 100 10.53', '1.97 15.09 50.51 68.75', '2.03 84.83 50.45 9.74', '54.67 34.78 43.3 63.9']]
    };
    const FLIP_LABELS = ['A look of its own', 'A menu people can follow', 'Words that sell', 'One clear next step', 'Pictures that fit'];
    const FLIP_LABELS_LEARN = ['A look of its own', 'A menu that stays put', 'A warm welcome', 'Progress at a glance', 'Lessons that unlock'];

    function setupWebFlip() {
        const sec = $('.webflip'); if (!sec) return;
        const items = $$('.wf-item', sec), N = items.length; if (!N) return;
        const run = $('.wf-run', sec), view = $('.wf-view', sec), btn = $('.wf-cards', sec), cur = $('.wf-cur', btn), nxt = $('.wf-next', btn), say = $('.wf-say', sec), an = $('.wf-an', sec);
        const cards = items.map(li => {
            const key = li.dataset.url.replace(/(index\.html)?[?#].*$/, '').replace(/\/+$/, '').split('/').pop(), known = /^(\.?\/)?(templates|systems)\//.test(li.dataset.url) && FLIP[key];
            const word = known ? known[0] : (li.dataset.niche.split(/[,&]/)[0].trim().toLowerCase() || 'business');
            const cut = word.length > 11 ? word.lastIndexOf(' ') : -1, lines = cut > 0 ? [word.slice(0, cut), word.slice(cut + 1)] : [word];
            const scene = document.createElement('div'); scene.className = 'wf-scene';
            const site = document.createElement('div'); site.className = 'wf-site'; scene.appendChild(site);
            const layer = (cls, src, label, box) => {
                const d = document.createElement('div'), im = document.createElement('img'); d.className = cls; im.alt = ''; im.dataset.src = src; d.appendChild(im);
                if (label) { const b = document.createElement('b'); b.textContent = label; d.appendChild(b); }
                if (box) box.split(' ').forEach((v, i) => { d.style[['left', 'top', 'width', 'height'][i]] = v + '%'; });
                site.appendChild(d); return im;
            };
            const shot = $('img', li), alt = shot ? shot.alt : '';
            if (known) {
                const learn = key === 'learnpath', lab = learn ? FLIP_LABELS_LEARN : FLIP_LABELS;
                if (learn) site.classList.add('learn'); // a dashboard: its parts sit in rows, so they lift in another order
                layer('wf-base', 'assets/img/web/' + key + '-0.webp', lab[0]).alt = alt;
                (learn ? [4, 3, 2, 1] : [3, 4, 2, 1]).forEach(n => layer('wf-part wf-p' + n, 'assets/img/web/' + key + '-' + n + '.webp', lab[n], known[3][n - 1]));
            } else if (shot) { site.classList.add('whole'); layer('wf-base', shot.getAttribute('src'), '').alt = alt; }
            view.appendChild(scene);
            return { word, lines, bg: known ? known[1] : '#f4f1e4', fg: known ? known[2] : '#b8402c', size: Math.min(176 / Math.max(...lines.map(l => l.length)), lines.length > 1 ? 19 : 30), scene, site, li };
        });
        const face = (el, c) => {
            const s = el.firstElementChild; s.textContent = c.lines[0];
            if (c.lines[1]) s.append(document.createElement('br'), c.lines[1]);
            el.style.setProperty('--bg', c.bg); el.style.setProperty('--fg', c.fg); el.style.setProperty('--fs', c.size.toFixed(1));
        };
        const name = c => { an.hidden = !/^[aeiou]/.test(c.word); btn.setAttribute('aria-label', 'Now showing: ' + c.word + '. Show the next business'); };
        const load = i => Promise.all($$('img[data-src]', cards[(i + N) % N].scene).map(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); return im.decode ? im.decode().catch(() => {}) : 0; }));
        let at = 0, k = 0, busy = false, then = null, seen = false, last = 0;
        const draw = () => cards[at].site.style.setProperty('--k', k.toFixed(4));
        const show = i => { const o = cards[at], c = cards[i]; o.scene.classList.remove('on'); o.li.classList.remove('on'); at = i; draw(); c.scene.classList.add('on'); c.li.classList.add('on'); name(c); };
        const go = i => {
            if (busy) { then = i; return; }
            if (i === at) return;
            busy = true;
            // a slow connection must not hold the card back for long
            Promise.race([load(i), new Promise(r => setTimeout(r, 1200))]).then(() => {
                const old = cards[at], c = cards[i];
                const done = () => { face(cur, c); cur.classList.remove('go'); btn.classList.remove('go'); busy = false; load(i + 1); if (then !== null) { const t = then; then = null; go(t); } };
                if (reduced) { show(i); done(); return; }
                face(nxt, c); cur.classList.add('go'); btn.classList.add('go');
                const turn = k < 0.02; // flat: the page turns over with the card. Already apart: it only fades
                setTimeout(() => {
                    show(i);
                    if (turn) { old.scene.classList.add('turn'); c.scene.classList.add('under'); setTimeout(() => { old.scene.classList.remove('turn'); c.scene.classList.remove('under'); }, 820); }
                }, 90);
                setTimeout(done, 960);
            });
        };
        const step = d => { const i = ((then !== null ? then : at) + d + N) % N; go(i); return i; };
        const user = d => { last = Date.now(); if (N < 2) return; const c = cards[step(d)]; say.textContent = c.word + ': ' + $('h3', c.li).textContent; };
        face(cur, cards[0]); face(nxt, cards[1 % N]); show(0);
        btn.addEventListener('click', () => user(1));
        btn.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); user(d); } });
        if (!('IntersectionObserver' in window)) { load(0); return; }
        const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); load(0); load(1); } }, { rootMargin: '2200px 0px' }); near.observe(sec);
        if (reduced) return;
        const cl = x => clamp(x, 0, 1), ease = x => x * x * (3 - 2 * x);
        const scrolled = () => {
            const r = run.getBoundingClientRect(), p = cl(-r.top / Math.max(1, r.height - innerHeight));
            const v = ease(cl((p - 0.04) / 0.4)) * (1 - ease(cl((p - 0.78) / 0.2)));
            if (v !== k) { k = v; draw(); }
        };
        addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', scrolled); scrolled();
        new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }, { rootMargin: '-45% 0px' }).observe(run);
        /* flips by itself until the visitor takes over, and again when they stop */
        setInterval(() => { if (N > 1 && seen && k < 0.02 && !busy && !document.hidden && Date.now() - last > 6000 && !$('.wf-tent:hover, .wf-list:hover, .wf-grid :focus-visible', sec) && !$('[aria-modal="true"].open')) step(1); }, 3400);
    }

    /* ---------- full stack page: one big key shows the tool being read ---------- */
    function setupStack() {
        const root = $('.stackp'); if (!root) return;
        const rows = $$('.row', root), cap = $('.cap', root), slot = $('.slot', root), letter = $('.capw kbd', root);
        let cur = null, lift, held = false, queued = false;
        const show = r => {
            if (!r || r === cur) return;
            if (cur) cur.classList.remove('on');
            cur = r; r.classList.add('on');
            cap.classList.add('hit'); clearTimeout(lift); lift = setTimeout(() => cap.classList.remove('hit'), 130);
            letter.textContent = r.dataset.k; slot.replaceChildren($('.ic', r).cloneNode(true));
        };
        const pick = () => {
            queued = false; if (held) return;
            const mid = innerHeight / 2; let best = null, d = Infinity;
            rows.forEach(r => { const b = r.getBoundingClientRect(), e = Math.abs(b.top + b.height / 2 - mid); if (b.height && e < d) { d = e; best = r; } });
            show(best);
        };
        const ask = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
        window.addEventListener('scroll', () => { held = false; ask(); }, { passive: true });
        window.addEventListener('resize', ask);
        rows.forEach(r => {
            r.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { held = true; show(r); } });
            r.addEventListener('focusin', () => { held = true; show(r); });
        });
        groupButtons($('.stack-hero .cats'), c => {
            $$('.grp', root).forEach(g => { g.hidden = !!c && g.dataset.g !== c; });
            held = false; if (hasGSAP) ScrollTrigger.refresh(); pick();
        });
        pick();
    }

    /* ---------- skills: a 3D laptop and phone that turn with the scroll and show each skill at work ---------- */
    function setupDevices() {
        const sec = $('.devices'); if (!sec) return;
        const names = $$('.skill', sec), laps = $$('.lap .scr', sec), phs = $$('.ph .scr', sec), N = names.length;
        const rig = $('.rig', sec), lap = $('.lap', sec), lid = $('.lid', sec), ph = $('.ph', sec), shade = $('.fp', sec);
        /* one pose per skill. scene: tilt, turn. laptop: x, z, turn. phone: x, y, z, turn */
        const wide = [
            [-13, -15, -5, -4, 11, 22, -1, 24, -2],
            [-9, 13, -5, -10, 6, 22, -1, 24, -18],
            [-14, 13, 7, -4, -10, -18, -1, 25, 2],
            [-9, -13, 6, -10, -6, -20, -1, 24, 18],
            [-12, -17, -5, -4, 10, 23, -1, 24, 2],
            [-16, 12, 7, -4, -9, -18, -1, 25, 3]];
        const tall = wide.map(p => { const q = p.slice(); q[1] *= 0.8; q[2] *= 0.5; q[5] *= 0.7; q[7] = 26; return q; });
        let top = 0, len = 1, u = 16, set = wide, cur = 0, live = false, now = null, mx = 0, my = 0, tx = 0, ty = 0;
        const smooth = t => t * t * (3 - 2 * t);
        const show = n => {
            cur = n;
            [names, laps, phs].forEach(l => l.forEach((e, i) => e.classList.toggle('on', i === n)));
            names.forEach((e, i) => $('button', e).setAttribute('aria-current', i === n));
        };
        /* each pose holds for a while, then turns into the next; the screens swap mid-turn */
        const target = () => {
            const y = window.scrollY - top, p = clamp(y / len, 0, 1) * N, i = Math.min(N - 1, Math.floor(p)), f = p - i, a = set[i];
            if (i !== cur) show(i);
            let pose = a;
            if (!reduced && f < 0.28 && i > 0) { const k = 0.5 + smooth(f / 0.28) * 0.5; pose = a.map((v, n) => lerp(set[i - 1][n], v, k)); }
            else if (!reduced && f > 0.72 && i < N - 1) { const k = smooth((f - 0.72) / 0.28) * 0.5; pose = a.map((v, n) => lerp(v, set[i + 1][n], k)); }
            return pose.concat(reduced ? 1 : smooth(clamp((y + innerHeight * 0.62) / (innerHeight * 0.72), 0, 1)));   // the lid opens on the way in
        };
        const draw = snap => {
            const t = target();
            let moved = !now || snap;
            if (moved) now = t;
            else {
                now = now.map((v, i) => { const d = t[i] - v; if (Math.abs(d) > 0.004) moved = true; return v + d * 0.13; });
                if (Math.abs(mx - tx) + Math.abs(my - ty) > 0.002) moved = true;
            }
            if (!moved) return;
            tx += (mx - tx) * 0.07; ty += (my - ty) * 0.07;
            const [tilt, turn, lx, lz, lr, px, py, pz, pr, o] = now, e = n => n * u + 'px';
            rig.style.transform = `rotateX(${tilt - ty * 4 - (1 - o) * 14}deg) rotateY(${turn + tx * 7 - (1 - o) * 35}deg) translateZ(${e(-20)})`;
            lap.style.transform = `translate3d(${e(lx)}, 0, ${e(lz)}) rotateY(${lr}deg)`;
            lid.style.transform = `rotateX(${lerp(-89, 14, o)}deg)`;
            ph.style.transform = `translate3d(${e(px)}, ${e(py + 1.6 + (1 - o) * 12)}, ${e(pz)}) rotateY(${pr + (1 - o) * 200}deg) rotateX(4deg)`;
            ph.style.opacity = Math.min(1, o * 2.5);
            shade.style.transform = `translate3d(${e(px)}, ${e(1.7)}, ${e(pz - 7)}) rotateX(90deg)`; shade.style.opacity = o * 0.8;
        };
        const size = () => {
            const r = sec.getBoundingClientRect(); top = r.top + window.scrollY; len = r.height - innerHeight;
            u = parseFloat(getComputedStyle(rig).fontSize); set = innerWidth <= 900 && innerHeight > innerWidth ? tall : wide; draw(true);
        };
        const go = i => { const y = top + len * (i + 0.5) / N; if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: reduced ? 'instant' : 'smooth' }); };
        names.forEach((n, i) => {
            $('button', n).addEventListener('click', () => go(i));
            n.addEventListener('focusin', e => { if (i !== cur && e.target.matches(':focus-visible')) go(i); });
        });
        size(); window.addEventListener('resize', size); window.addEventListener('load', size);
        if (hasGSAP) ScrollTrigger.addEventListener('refresh', size);
        if (reduced) { window.addEventListener('scroll', () => draw(true), { passive: true }); return; }
        if (fine) window.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
        const loop = () => { if (!live) return; draw(); requestAnimationFrame(loop); };
        new IntersectionObserver(es => {
            const v = es[es.length - 1].isIntersecting; sec.classList.toggle('live', v);
            if (v && !live) { live = true; now = null; loop(); }
            live = v;
        }).observe(sec);
    }

    function initHome(introDone) {
        const hero = $('.hero');
        if (!hero) return;
        if (!hasGSAP || reduced) return initHomeStatic();

        /* hero intro: the arches rise from the centre, Ian steps in, "Jay" is written by hand */
        const letters = $$('.split', hero).map(el => SplitText.create(el, { type: 'chars', mask: 'chars', aria: 'none' }).chars).flat();
        const pens = $$('.jay mask path', hero), jay = $('.jay g', hero), arch = $('.arch', hero), person = $('.person', hero);
        const sides = $$('.bay a', hero), labels = $$('.arch-label', hero), lines = $$('[data-hero]', hero);
        const arcade = setupArcade(hero);
        jay.setAttribute('mask', 'url(#pen)');
        pens.forEach(p => { const l = p.getTotalLength() + 1; gsap.set(p, { strokeDasharray: l + ' ' + (l + 40), strokeDashoffset: l }); });
        gsap.set(letters, { yPercent: 120 });
        gsap.set(lines, { opacity: 0, y: 24 });
        gsap.set([$('.hero-title', hero), $('.arcade', hero)], { visibility: 'visible' });
        gsap.set(arch, { clipPath: 'inset(100% 0 0 0)' });
        gsap.set(sides.map(a => a.parentElement), { clipPath: 'inset(-60px -80px 0px -80px)' });
        gsap.set(sides, { yPercent: 101 });
        gsap.set(labels, { scale: 0, opacity: 0 });
        gsap.set(person, { yPercent: 108, xPercent: -50, x: 0 });
        introDone.then(() => {
            showNav();
            const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
            tl.to(arch, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' }, 0)
              .to(letters, { yPercent: 0, duration: 1.1, stagger: 0.035 }, 0.25)
              .to(sides, { yPercent: 0, duration: 1.1, stagger: { each: 0.1, from: 'center' } }, 0.35)
              .to(person, { yPercent: 0, duration: 1.25 }, 0.6)
              .to(lines, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 1.2)
              .to(labels, { scale: 1, opacity: 1, duration: 0.8, ease: 'back.out(1.8)', stagger: { each: 0.09, from: 'center' } }, 1.35);
            /* the pen strokes, with a short lift between them */
            const time = [0.42, 0.5, 0.16, 0.42, 0.26, 0.26, 0.46]; let at = 1;
            pens.forEach((p, i) => { tl.to(p, { strokeDashoffset: 0, duration: time[i], ease: i === 2 ? 'power2.out' : 'sine.inOut' }, at); at += time[i] * 0.86; });
            tl.call(() => jay.removeAttribute('mask'), null, at + 0.3);
            tl.call(arcade.start, null, 2.3);
        });
        /* depth: Ian follows the pointer a little more than the arch behind him */
        if (fine) {
            const layers = [[arch, 0.004], [person, 0.012]].map(([el, k]) => ({ k, x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }) }));
            hero.addEventListener('pointermove', e => { const d = e.clientX - innerWidth / 2; layers.forEach(l => l.x(d * l.k)); });
        }
        /* hero scroll-out */
        $$('.bay', hero).forEach((b, i) => gsap.to(b, { y: [0, -20, -40, -20, 0][i], ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }));

        setupGuide();

        setupDevices();
        setupKeyboard();
        setupWebFlip();

        setupShelf();
        /* visual work images */
        setupGallery();
        setupSky();
    }
    function initHomeStatic() { setupGuide(); setupDevices(); setupKeyboard(); setupWebFlip(); setupShelf(); setupGallery(); setupSky(); }

    /* ---------- closing: Manila at whatever time it is there right now ---------- */
    // minute of the day, sky top, sky bottom, far buildings, near buildings, how dark it is (stars, lit windows)
    const SKY = [[0, '#0b1030', '#252a56', '#1c2147', '#10142f', 1], [270, '#141a40', '#4b3a63', '#2a2a52', '#151936', 1], [345, '#4b5a94', '#f2a06f', '#8d6480', '#3c3452', 0.35], [420, '#7fb9e0', '#fbdcae', '#a9b9c9', '#5b6f86', 0],
        [720, '#4aa5e0', '#c5e8f7', '#a5c9dc', '#557f98', 0], [990, '#5b9fd0', '#fbd9a0', '#c0b3ab', '#665f70', 0], [1070, '#6a4a86', '#ee6f5a', '#9a4f63', '#3c2745', 0.45], [1140, '#1d1c4a', '#6e3d63', '#392c57', '#1a1636', 1], [1440, '#0b1030', '#252a56', '#1c2147', '#10142f', 1]];
    function setupSky() {
        const sec = $('.msky'); if (!sec) return;
        const range = $('#ms-range', sec), back = $('.ms-now', sec), title = $('h2', sec), say = $('.ms-say', sec), street = $('.ms-street', sec), me = $('.ms-me', sec);
        const rgb = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), blend = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
        const lum = c => c.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
        const vars = (k, v) => sec.style.setProperty(k, v);
        let hand = false;
        const paint = m => {
            let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= m) i++;
            const a = SKY[i], b = SKY[i + 1], t = (m - a[0]) / (b[0] - a[0]), c = [1, 2, 3, 4].map(n => blend(rgb(a[n]), rgb(b[n]), t));
            // dark or light words, whichever reads better; around sunrise and sunset the sky itself deepens until they do
            const reads = (sky, light) => Math.min(...[0.12, 0.45, 0.75].map(q => lum(blend(sky[0], sky[1], q))).map(l => light ? (l + 0.05) / 0.059 : 0.99 / (l + 0.05)));
            const light = reads(c, true) > reads(c, false) * 1.35, toward = light ? [255, 255, 255] : [34, 16, 58], sky = [c[0], c[1]];
            for (let k = 0.04; k < 0.6 && reads(sky, light) < 5.3; k += 0.04) { sky[0] = blend(c[0], toward, k); sky[1] = blend(c[1], toward, k); }
            ['--top', '--low', '--far', '--near'].forEach((k, n) => vars(k, 'rgb(' + (sky[n] || c[n]) + ')'));
            vars('--dark', lerp(a[5], b[5], t).toFixed(3));
            sec.classList.toggle('is-light', light);
            const small = window.innerWidth < 860, day = (m - 330) / 760, night = ((m + 360) % 1440) / 720;
            // on wide screens they cross beside the words, on small ones above them
            const arc = q => small ? [-12 + q * 124 + '%', 104 - Math.sin(clamp(q, 0, 1) * Math.PI) * 52 + 'px'] : [60 + q * 32 + '%', 78 - Math.sin(clamp(q, -0.15, 1.15) * Math.PI) * 54 + '%'];
            [['--sx', arc(day)[0]], ['--sy', arc(day)[1]], ['--mx', arc(night)[0]], ['--my', arc(night)[1]]].forEach(v => vars(v[0], v[1]));
            sec.classList.toggle('no-sun', day < -0.12 || day > 1.12); sec.classList.toggle('no-moon', night < -0.12 || night > 1.12);
            const h = Math.floor(m / 60), clock = (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
            title.innerHTML = '<span>It\u2019s ' + clock + '</span> <span>in Manila</span>'; range.setAttribute('aria-valuetext', clock);
            const line = h < 6 ? 'I\u2019m probably asleep. Leave me a note and I\u2019ll read it when I wake up.' : h < 12 ? 'Good morning! I\u2019m probably at my desk. Tell me what you\u2019d like to make.' : h < 18 ? 'I\u2019m probably building something right now. It could be yours next.' : 'The city\u2019s winding down, but my inbox is open. What are we making?';
            if (say.textContent !== line) say.textContent = line;
        };
        const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        const live = () => { if (hand) return; const p = fmt.format(new Date()).split(':'), m = +p[0] * 60 + +p[1]; range.value = m; paint(m); };
        live(); setInterval(live, 10000);
        range.addEventListener('input', () => { hand = true; back.hidden = false; paint(+range.value); });
        back.addEventListener('click', () => { hand = false; back.hidden = true; live(); range.focus({ preventScroll: true }); });
        window.addEventListener('resize', () => paint(+range.value));
        // he walks along the street to wherever the visitor points, and waves when he gets there
        const wide = () => sec.clientWidth;
        let x = wide() * 0.3, to = wide() * 0.62, face = 1, ph = 0, moving = false, seen = false, idle = 0;
        const place = () => { me.style.transform = 'translate3d(' + (x - me.offsetWidth / 2).toFixed(1) + 'px,0,0)'; me.firstElementChild.style.scale = face + ' 1'; };
        if (reduced || !hasGSAP) { x = to; place(); window.addEventListener('resize', () => { x = wide() * 0.62; place(); }); return; }
        const doll = setupPuppet($('.pup', me)); place();
        new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; idle = 0; }).observe(street);
        const aim = e => { to = clamp(e.clientX - sec.getBoundingClientRect().left, 50, wide() - 50); idle = 0; };
        sec.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e); }); sec.addEventListener('click', aim);
        gsap.ticker.add((t, dt) => {
            if (!seen) return;
            to = Math.min(to, wide() - 50);
            const d = to - x;
            if (Math.abs(d) > (moving ? 4 : 30)) {
                const v = Math.sign(d) * Math.min(Math.abs(d) * 0.06 + 0.4, 3.4) * Math.min(dt, 50) / 16.7;
                x += v; face = d > 0 ? 1 : -1; ph += Math.abs(v) * 0.035; moving = true; doll.step(ph); place();
            } else if (moving) { moving = false; idle = 0; doll.wave(); }
            else if ((idle += dt) > 6500) { idle = 0; to = wide() * (0.15 + Math.random() * 0.7); } // left alone, he takes a stroll
        });
    }

    /* ---------- visual work: a hallway you walk by scrolling, with the pictures on both walls ----------
       Without scripts or with reduced motion the same pictures hang on one flat wall. */
    function setupGallery() {
        const sec = $('.gwalk'); if (!sec) return;
        const frames = $$('.gw-wall li', sec), pics = frames.map(li => $('.gw-pic', li)), N = frames.length; if (!N) return;
        const list = pics.map(a => ({ src: a.getAttribute('href'), title: a.dataset.title, cat: a.dataset.catLabel, alt: $('img', a).alt }));
        pics.forEach((a, i) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openLightbox(list, i); }));
        if (reduced) return;
        const cam = $('.gw-cam', sec), end = $('.gw-end', sec), nav = $('.gw-rooms', sec), shell = $$('.gw-shell > i', sec), stick = $('.gw-stick', sec);
        const touch = matchMedia('(hover: none)').matches; let small = false, wide = 0;
        if (touch) { const h = $('.gw-hint', sec); h.textContent = h.textContent.replace('Click', 'Tap'); }
        // pictures out of sight are not drawn at all, so phones do not run out of graphics memory. Tab brings them back for the keyboard
        window.addEventListener('keydown', e => { if (e.key === 'Tab') sec.classList.add('keys'); });
        const TILE = 480; // the walls, floor and ceiling repeat every 480px, so short pieces can loop for ever
        let gap, last, top = 0, len = 1, z = 0, goal = 0, raf = 0, room = -1;
        const depth = [], spotX = [];
        const hang = (i, by) => { const side = i % 2 ? 1 : -1; return 'translate(-50%,-50%) translate3d(' + (side * (spotX[i] + by)).toFixed(1) + 'px,-10px,' + depth[i] + 'px) rotateY(' + side * (small ? -38 : -58) + 'deg) scale(' + (small ? 0.8 : 0.625) + ')'; };
        sec.classList.add('walk');
        sec.style.setProperty('--walk', clamp(60 + N * 12, 170, 480) + 'svh');
        const rooms = [];
        list.forEach((it, i) => { if (!rooms.length || rooms[rooms.length - 1].name !== it.cat) rooms.push({ name: it.cat, at: i }); });
        const to = (y, now) => { if (lenis) lenis.scrollTo(y, now ? { immediate: true, force: true } : { duration: 1.6 }); else window.scrollTo({ top: y, behavior: now ? 'instant' : 'smooth' }); };
        const spot = (i, d) => top + len * clamp((d - depth[i]) / (last - 380), 0, 1); // where to stand so picture i is d away
        rooms.forEach(r => {
            const b = document.createElement('button'); b.type = 'button'; b.textContent = r.name;
            b.addEventListener('click', () => { measure(); to(spot(r.at, -260)); }); nav.appendChild(b); r.b = b;
        });
        $('.gw-skip', sec).addEventListener('click', () => { measure(); to(top + len + window.innerHeight); });
        const measure = () => { const r = sec.getBoundingClientRect(); top = r.top + window.scrollY; len = Math.max(1, r.height - stick.offsetHeight); };
        const draw = () => {
            cam.style.transform = 'translateZ(' + z.toFixed(1) + 'px)';
            const loop = 'translateZ(' + (z % TILE).toFixed(1) + 'px)';
            shell.forEach(p => { p.style.transform = p.dataset.at + loop; });
            for (let i = 0; i < N; i++) {
                const d = depth[i] + z, li = frames[i];
                // behind the visitor: unseen, but still there for the keyboard
                const o = small ? (d > 330 ? 0 : clamp((d + 1700) / 400, 0, 1)) : d > 560 ? 0 : clamp((d + 3300) / 600, 0, 1);
                // on phones a picture moves aside as you pass it, or it would fill the whole screen
                if (small) { const by = d > 330 ? 0 : Math.max(0, d + 90) * 0.62; if (li._by !== by) { li._by = by; li.style.transform = hang(i, by); } }
                if (li._o !== o) { li._o = o; li.style.opacity = o; li.classList.toggle('off', o < 0.3); li.classList.toggle('gone', !o); }
                if (d > -1300 && d < 560 && !li._hd) { li._hd = true; $('img', li).sizes = '900px'; } // sharper file as it comes close
            }
            sec.classList.toggle('going', z > 250);
            let n = 0; rooms.forEach((r, i) => { if (depth[r.at] + z > -300) n = i; });
            if (n !== room) {
                room = n; rooms.forEach((r, i) => { if (i === n) r.b.setAttribute('aria-current', 'true'); else r.b.removeAttribute('aria-current'); });
                const b = rooms[n].b; nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
            }
        };
        // Lenis already smooths the wheel; without it (touch) the camera eases by itself
        const tick = () => { raf = 0; z += (goal - z) * (lenis ? 0.5 : 0.28); if (Math.abs(goal - z) < 0.4) z = goal; draw(); if (z !== goal) raf = requestAnimationFrame(tick); };
        const move = () => {
            const y = window.scrollY; if (y < top - window.innerHeight * 1.2 && goal === 0 || y > top + len + window.innerHeight * 1.2 && goal === last - 380) return;
            goal = clamp((y - top) / len, 0, 1) * (last - 380); if (!raf) raf = requestAnimationFrame(tick);
        };
        const size = () => {
            wide = window.innerWidth; small = wide < 600; const W = Math.min(wide * 0.52, 620); gap = wide < 760 ? 330 : 400; last = Math.ceil(N / 2) * gap + 500;
            sec.style.setProperty('--W', W + 'px');
            frames.forEach((li, i) => {
                const left = i % 2 === 0, w = li.offsetWidth * (small ? 0.8 : 0.625);
                depth[i] = -Math.floor(i / 2) * gap - (left ? 0 : gap / 2) - 150;
                spotX[i] = small ? w * 0.4 + wide * 0.05 : W - w * 0.27; li._by = 0; li.style.transform = hang(i, 0);
            });
            end.style.transform = 'translateZ(' + -last + 'px)';
            [['translateX(-' + W + 'px)', ' rotateY(90deg)'], ['translateX(' + W + 'px)', ' rotateY(90deg)'], ['', ' rotateX(-90deg)'], ['', ' rotateX(-90deg)']].forEach((t, i) => { shell[i].dataset.at = t[0] + ' '; shell[i].firstChild.style.transform = 'translateZ(700px)' + t[1] + ' scale(' + (wide < 1100 ? 4 : 2) + ')'; });
            measure(); move(); draw();
        };
        size();
        window.addEventListener('scroll', () => { measure(); move(); }, { passive: true });
        // a phone's address bar sliding away is also a resize: only a new width needs a new hallway
        window.addEventListener('resize', () => { if (touch && window.innerWidth === wide) { measure(); move(); } else size(); });
        pics.forEach((a, i) => a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { measure(); to(spot(i, 50), true); } }));
        end.addEventListener('focus', () => { if (end.matches(':focus-visible')) { measure(); to(top + len, true); } });
    }

    /* ---------- videos: a rental shelf. Pull a case out to see its cover, press it again to watch ---------- */
    function setupShelf() {
        const unit = $('.vunit'); if (!unit) return;
        const now = $('.vnow'), wait = {};
        const tell = c => { $('h3', now).textContent = c.dataset.title; $('p', now).textContent = c.dataset.desc; };
        const shelves = $$('.vshelf', unit).map(shelf => {
            const cases = $$('.vcase', shelf); if (!cases.length) return null;
            let on = null;
            const pull = (c, quiet) => {
                if (c === on) return;
                const old = on; on = c;
                if (old) {
                    // the cover stays drawn while the case slides back
                    old.classList.remove('on'); old.classList.add('was'); clearTimeout(wait[old.href]); wait[old.href] = setTimeout(() => old.classList.remove('was'), 600);
                    old.setAttribute('aria-expanded', 'false'); old.setAttribute('aria-label', old.dataset.title);
                }
                c.classList.remove('was'); c.classList.add('on'); c.setAttribute('aria-expanded', 'true'); c.setAttribute('aria-label', 'Play video: ' + c.dataset.title);
                cases.forEach(x => { x.tabIndex = x === c ? 0 : -1; });
                if (!quiet) tell(c);
                const centre = behavior => {
                    if (shelf.scrollWidth <= shelf.clientWidth + 4) return;
                    const li = c.parentNode; // offsets ignore the slide-in, which would throw the middle off
                    shelf.scrollTo({ left: li.offsetLeft - cases[0].parentNode.offsetLeft - (shelf.clientWidth - li.offsetWidth) / 2, behavior });
                };
                if (quiet || reduced) setTimeout(() => { if (on === c) centre('instant'); }, quiet ? 700 : 0); else setTimeout(() => { if (on === c) centre('smooth'); }, 420);
            };
            cases.forEach((c, i) => {
                c.setAttribute('role', 'button'); c.setAttribute('aria-expanded', 'false'); c.setAttribute('aria-label', c.dataset.title);
                c.parentNode.style.setProperty('--i', i);
                c.addEventListener('click', e => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                    e.preventDefault();
                    if (c === on) { tell(c); openVideo(c.dataset.yt, c.dataset.title, c.dataset.desc); } else pull(c);
                });
                // fetch the cover as soon as someone reaches for the case
                const reach = () => { new Image().src = $('img', c).getAttribute('src'); if (c === on) tell(c); };
                c.addEventListener('pointerenter', reach); c.addEventListener('focus', reach);
                c.addEventListener('keydown', e => {
                    if (e.key === ' ') { e.preventDefault(); c.click(); return; }
                    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cases.length - 1 }[e.key];
                    if (to === undefined) return;
                    e.preventDefault();
                    const n = cases[clamp(to, 0, cases.length - 1)]; pull(n); n.focus({ preventScroll: true });
                });
            });
            const first = cases[Math.min(+shelf.dataset.open || 0, cases.length - 1)]; pull(first, true);
            return first;
        }).filter(Boolean);
        if (!shelves.length) return;
        tell(shelves[0]);
        if (reduced || !('IntersectionObserver' in window)) return;
        // the cases slide onto the shelf the first time it is seen
        unit.classList.add('wait');
        const io = new IntersectionObserver(es => {
            if (!es.some(e => e.isIntersecting)) return;
            io.disconnect(); unit.classList.add('fill'); unit.classList.remove('wait'); setTimeout(() => unit.classList.remove('fill'), 1700);
        }, { threshold: 0.15 });
        io.observe(unit);
    }

    /* =========================================================
       Page: PROJECTS
       ========================================================= */
    // hash used in links -> shelf (older links from other pages use several spellings)
    const SHELVES = [['web', 'Websites & systems', 'web'], ['video', 'Videos', 'videos'], ['graphic', 'Graphics', 'graphics'], ['logo', 'Logos', 'logos'], ['art', '2D art', '2d-art'], ['photo', 'Photos', 'photography'], ['cert', 'Certificates', 'certificates'], ['doc', 'Slides & documents', 'documents']];
    const SHELF_HASH = { video: 'video', cert: 'cert', logo: 'logo', graphic: 'graphic', art: 'art', photo: 'photo', systems: 'web', 'web-systems': 'web', docs: 'doc' };
    SHELVES.forEach(s => { SHELF_HASH[s[2]] = s[0]; });

    function readStock(list) {
        const stock = {}; SHELVES.forEach(s => { stock[s[0]] = []; });
        const small = im => im ? (im.getAttribute('srcset') || im.getAttribute('src') || '').trim().split(/\s+/)[0] : '';
        const base = u => (u || '').replace(/[#?].*$/, '').replace(/^\.\//, '').replace(/\/+$/, '');
        $$('.wcard:not(.wcard--cta)', list).forEach(c => {
            const im = $('img', c), pv = $('[data-preview]', c), a = $('.doc-actions a', c);
            stock.web.push({ title: $('h3', c).textContent, tag: ($('.tag', c) || {}).textContent, text: ($('.wbody p', c) || {}).textContent, chips: $$('.chips li', c).map(l => l.textContent), img: small(im), big: im && im.getAttribute('src'), url: base(pv ? pv.dataset.preview : a && a.getAttribute('href')), acts: $('.doc-actions', c) });
        });
        // case studies join their project; one without a project card becomes an item of its own
        let last = 0;
        $$('.trabaho-case', list).forEach(c => {
            const a = $('.case-demo a', c), url = base(a.getAttribute('href')), full = $('h3', c).textContent;
            let d = stock.web.find(x => x.url === url);
            if (!d) { d = { title: full.split(':')[0], img: c.dataset.shot + '-sm.webp', big: c.dataset.shot + '.webp', url: url, chips: [] }; stock.web.splice(last, 0, d); }
            last = stock.web.indexOf(d) + 1;
            Object.assign(d, { id: c.id, tag: $('.label', c).textContent, full: full, text: $('p', c).textContent, demo: $('.case-demo', c) });
        });
        $$('.pitem', list).forEach(p => {
            const im = $('img', p), s = p.dataset, arr = stock[s.cat] || (stock[s.cat] = []);
            arr.push(s.type === 'video' ? { title: s.title, yt: s.yt, desc: s.desc, img: im.getAttribute('src') } : { title: s.title, pic: s.lg, cat: s.catLabel, alt: im.alt, img: small(im) });
        });
        $$('.doc', list).forEach(c => { const im = $('img', c); stock.doc.push({ title: $('h3', c).textContent, tag: $('.tag', c).textContent, text: $('.doc-body p', c).textContent, chips: [], img: small(im), big: im && im.getAttribute('src'), ext: $('.tag', c).textContent, acts: $('.doc-actions', c) }); });
        return stock;
    }

    function initProjects() {
        const root = $('.vend'), list = $('.plist'); if (!root || !list) return;
        const stock = readStock(list), shelves = SHELVES.filter(s => stock[s[0]].length); if (!shelves.length) return;
        const glass = $('.v-glass', root), disp = $('.v-disp', root), pager = $('.v-page', root), keys = $('.v-keys', root), groups = $('.v-groups', root), tray = $('.v-tray', root), status = $('[role=status]', root);
        const small = window.matchMedia('(max-width: 760px)');
        let cols, rows, cur = shelves[0][0], at = 0, typed = '', busy = false, shown = [];
        const code = i => 'ABCDE'[Math.floor(i / cols)] + (i % cols + 1);
        const say = (a, b, aloud) => { disp.children[0].textContent = a; disp.children[1].textContent = b; if (aloud) status.textContent = b; };
        const idle = () => say('- -', 'Pick a code');

        // the detail card for websites, systems and documents
        const card = document.createElement('dialog');
        card.className = 'modal v-card';
        card.innerHTML = '<div class="modal-backdrop"></div><div class="modal-box" data-lenis-prevent><button class="modal-close" aria-label="Close">' + ICON.close + '</button><div class="v-in"></div></div>';
        document.body.append(card);
        const closeCard = () => { if (card.open) card.close(); closeModal(card); };
        card.addEventListener('cancel', e => { e.preventDefault(); closeCard(); });
        card.addEventListener('close', () => closeModal(card));
        card.addEventListener('click', e => {
            const pdf = e.target.closest('[data-pdf]');
            if (e.target.closest('.modal-backdrop, .modal-close, [data-preview], [data-pdf]')) closeCard();
            if (pdf) { e.preventDefault(); openPdf(pdf.dataset.pdf); }
        });
        function openCard(d) {
            const box = $('.v-in', card), acts = d.acts ? d.acts.cloneNode(true) : document.createElement('div');
            acts.className = 'doc-actions';
            box.innerHTML = (d.big ? '<img src="' + esc(d.big) + '" alt="" width="960" height="540">' : '') + '<div class="v-text"><span class="tag">' + esc(d.tag || '') + '</span><h2>' + esc(d.full || d.title) + '</h2><p>' + esc(d.text || '') + '</p>' +
                (d.chips.length ? '<ul class="chips">' + d.chips.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '<div class="v-demo"></div></div>';
            const demo = $('.v-demo', box);
            if (d.demo) {
                const go = $('a', d.demo).cloneNode(true), old = $('a.btn--solid', acts); if (old) old.remove();
                go.target = '_blank'; go.rel = 'noopener'; go.classList.add('btn--sm'); acts.prepend(go);
                if (!$('[data-preview]', acts)) go.insertAdjacentHTML('afterend', '<button type="button" class="btn btn--sm" data-preview="' + esc(d.url) + '/" data-title="' + esc(d.title) + '">Preview screen sizes</button>');
                [...d.demo.children].forEach(n => demo.append(n.tagName === 'A' ? acts : n.cloneNode(true)));
            } else demo.append(acts);
            card.setAttribute('aria-label', d.full || d.title);
            openModal(card); card.showModal(); $('.modal-box', card).scrollTop = 0;
            $('.modal-close', card).focus({ preventScroll: true });
        }
        function open(d) {
            if (d.yt) return openVideo(d.yt, d.title, d.desc);
            if (!d.pic) return openCard(d);
            const all = stock[cur];
            openLightbox(all.map(x => ({ src: x.pic, title: x.title, cat: x.cat, alt: x.alt })), all.indexOf(d));
        }

        function fill(animate) {
            const all = stock[cur], size = cols * rows, pages = Math.ceil(all.length / size);
            at = clamp(at, 0, pages - 1); shown = all.slice(at * size, at * size + size); typed = '';
            glass.innerHTML = shown.map((d, i) => '<button type="button" class="v-slot" data-i="' + i + '" data-cursor="' + (d.yt ? 'Play' : 'View') + '" aria-label="' + code(i) + ', ' + esc(d.title) + '"><span class="v-item">' +
                (d.img ? '<img src="' + esc(d.img) + '" alt="" decoding="async" draggable="false">' : '<i>' + esc(d.ext || '') + '</i>') + '</span><span class="v-coil"></span><span class="v-tag"><b>' + code(i) + '</b><span>' + esc(d.title) + '</span></span></button>').join('');
            pager.classList.toggle('is-off', pages < 2); $('span', pager).textContent = pages < 2 ? all.length + (all.length === 1 ? ' item' : ' items') + ' on this shelf' : 'Shelf ' + (at + 1) + ' of ' + pages;
            const [prev, next] = $$('button', pager); prev.disabled = !at; next.disabled = at >= pages - 1;
            $$('button', groups).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cur));
            idle();
            if (animate && !reduced) $$('.v-item', glass).forEach((e, i) => e.animate([{ transform: 'translateY(-18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: (i % cols) * 35 + Math.floor(i / cols) * 50, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }));
        }
        function pick(k, page, animate) { cur = k; at = page || 0; fill(animate); }
        function remember() { try { history.replaceState(null, '', '#' + SHELVES.find(s => s[0] === cur)[2]); } catch (e) {} }

        function vend(i) {
            const d = shown[i], slot = glass.children[i];
            if (busy) return;
            typed = '';
            if (!d) return say('?', 'That slot is empty', true);
            say(code(i), d.title, true);
            const item = slot && $('.v-item', slot).firstElementChild;
            if (reduced || !item || !item.animate) return open(d);
            busy = true;
            const a = item.getBoundingClientRect(), b = tray.getBoundingClientRect(), fall = item.cloneNode(true);
            fall.className = 'v-fall'; Object.assign(fall.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
            document.body.append(fall); slot.classList.add('is-out');
            // stop at the tray, or just below the screen when the tray is further down
            const dy = Math.min(b.top + b.height * 0.55, window.innerHeight + a.height) - a.top - a.height / 2;
            const done = () => { fall.remove(); slot.classList.remove('is-out'); busy = false; open(d); };
            const an = fall.animate([{ transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.1)', offset: 0.28, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'translateY(' + dy + 'px) rotate(12deg) scale(.8)', offset: 0.78, easing: 'ease-out' }, { transform: 'translateY(' + (dy - 14) + 'px) rotate(6deg) scale(.8)', offset: 0.88, easing: 'ease-in' }, { transform: 'translateY(' + dy + 'px) rotate(8deg) scale(.8)' }], { duration: 850, fill: 'forwards' });
            an.onfinish = done; an.oncancel = done;
            tray.animate([{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'none' }], { duration: 160, delay: 660 });
        }
        function press(c) {
            if (busy) return;
            if (c === 'back') { typed = ''; return idle(); }
            if (/[A-E]/.test(c)) { typed = c; return say(c + ' -', 'Now a number', true); }
            if (!typed) return say('- ' + c, 'Letter first, then the number', true);
            vend('ABCDE'.indexOf(typed) * cols + (+c - 1));
        }
        function build() {
            const keep = at * (cols * rows || 0);
            cols = small.matches ? 3 : 5; rows = small.matches ? 5 : 3; at = Math.floor(keep / (cols * rows));
            keys.innerHTML = [...'ABCDE'.slice(0, rows)].concat([...'12345'.slice(0, cols)]).map(c => '<button type="button" data-c="' + c + '">' + c + '</button>').join('') + '<button type="button" data-c="back" aria-label="Clear"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6l-6 6 6 6"/></svg></button>';
            fill();
        }

        groups.innerHTML = shelves.map(s => '<button type="button" data-k="' + s[0] + '">' + esc(s[1]) + '<span>' + stock[s[0]].length + '</span></button>').join('');
        groups.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || busy) return; pick(b.dataset.k, 0, true); status.textContent = b.firstChild.data + ', ' + stock[cur].length + ' items'; remember(); });
        pager.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || busy) return; pick(cur, at + +b.dataset.step, true); status.textContent = $('span', pager).textContent; if (b.disabled) $('button:not(:disabled)', pager).focus({ preventScroll: true }); });
        keys.addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.c); });
        glass.addEventListener('click', e => { const b = e.target.closest('.v-slot'); if (b) vend(+b.dataset.i); });
        const peek = e => { const b = e.target.closest('.v-slot'); if (b && !busy && !typed) say(code(+b.dataset.i), shown[+b.dataset.i].title); };
        glass.addEventListener('pointerover', peek); glass.addEventListener('focusin', peek);
        glass.addEventListener('pointerleave', () => { if (!busy && !typed) idle(); });
        // with the keyboard on the machine, a code can simply be typed
        $('.v-body', root).addEventListener('keydown', e => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const b = $$('button', keys).find(x => x.dataset.c === e.key.toUpperCase()) || (e.key === 'Backspace' && keys.lastElementChild);
            if (b) { e.preventDefault(); press(b.dataset.c); }
        });
        tray.addEventListener('click', () => {
            if (busy) return;
            const all = shelves.flatMap(s => stock[s[0]].map((d, i) => [s[0], i])), size = cols * rows, r = all[Math.floor(Math.random() * all.length)];
            pick(r[0], Math.floor(r[1] / size)); vend(r[1] % size);
        });

        function fromHash(first) {
            const h = (location.hash || '').slice(1).toLowerCase(), study = stock.web.find(d => d.id && d.id === h);
            if (study) {
                pick('web', Math.floor(stock.web.indexOf(study) / (cols * rows)));
                // on a first visit the opening animation finishes before the case study opens
                return Promise.resolve(first).then(() => { if (!card.open) openCard(study); });
            }
            const k = SHELF_HASH[h];
            if (k && stock[k].length) { pick(k, 0, !first); if (!first) scrollToEl(root, 0); }
        }
        build();
        small.addEventListener('change', build);
        fromHash(arguments[0] || Promise.resolve());
        window.addEventListener('hashchange', () => { closeCard(); fromHash(); });
    }

    /* =========================================================
       Page: ABOUT
       ========================================================= */
    function initAbout(intro) {
        const root = $('.comic'); if (!root) return;
        const [hi, why] = $$('.pup', root).map(p => reduced || !hasGSAP ? null : setupPuppet(p));
        // what drives my work: one answer at a time, he says each one
        const vals = $$('.p-why li', root), next = $('.p-why button', root); let at = 0;
        next.addEventListener('click', () => {
            vals[at].classList.remove('on'); at = (at + 1) % vals.length; vals[at].classList.add('on');
            if (why) { why.talk(1.3); vals[at].animate([{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,1.8,.5,1)' }); }
        });
        if (reduced || !hasGSAP) return;
        // each panel is drawn in the first time it is reached
        intro.then(() => {
            const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
                io.unobserve(e.target);
                setTimeout(() => {
                    e.target.classList.add('in');
                    if (hi && e.target.matches('.p-hi')) setTimeout(() => { hi.wave(); hi.talk(3); }, 500);
                    if (why && e.target.matches('.p-why')) setTimeout(() => why.talk(1.5), 500);
                }, i * 160);
            }), { threshold: 0.15 });
            $$('.pn', root).forEach(p => io.observe(p));
        });
    }

    /* =========================================================
       Page: CONTACT
       ========================================================= */
    function initContact(intro) {
        const form = $('#contactForm'); if (!form) return;
        if (typeof emailjs !== 'undefined') emailjs.init({ publicKey: 'GK8QR_6OKXOpZha_A' });
        const submitBtn = $('#submitBtn'), submitText = $('.submit-text', submitBtn);
        const okEl = $('#formSuccess'), errEl = $('#formError'), waitEl = $('#formWait'), earlyEl = $('#formEarly');
        // spam protection (honeypot, fill-time, cooldown, optional Turnstile)
        const TURNSTILE_SITE_KEY = '0x4AAAAAAFbJBI_gZfSlPYk9';
        const EMAILJS_SERVICE_ID = 'service_1d2bn0s';
        const EMAILJS_TEMPLATE_ID = 'template_freowjp';
        const MIN_FILL_MS = 3000, COOLDOWN_MS = 60 * 1000;
        const loadedAt = Date.now();
        let turnstileToken = '';
        if (TURNSTILE_SITE_KEY) {
            window.onTurnstileLoad = function () {
                turnstile.render('#turnstileBox', { sitekey: TURNSTILE_SITE_KEY, size: 'flexible', theme: 'light', callback: t => { turnstileToken = t; }, 'expired-callback': () => { turnstileToken = ''; } });
            };
            let tsLoaded = false;
            const loadTurnstile = () => {
                if (tsLoaded) return; tsLoaded = true;
                const ts = document.createElement('script');
                ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad'; ts.async = true; ts.defer = true;
                document.head.appendChild(ts);
            };
            form.addEventListener('focusin', loadTurnstile, { once: true });
            if ('IntersectionObserver' in window) {
                const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { loadTurnstile(); io.disconnect(); } }, { rootMargin: '400px' });
                io.observe(form);
            } else loadTurnstile();
        }
        const lastSentAt = () => { try { return Number(localStorage.getItem('contactLastSent')) || 0; } catch (e) { return 0; } };
        const markSent = () => { try { localStorage.setItem('contactLastSent', String(Date.now())); } catch (e) {} };
        const setLoading = on => { submitBtn.disabled = on; submitText.textContent = on ? 'Sending…' : (kind === 'testimonial' ? 'Send testimonial' : 'Send order'); };
        const showMsg = (el, ms = 6000) => { el.classList.add('show'); setTimeout(() => el.classList.remove('show'), ms); };

        // message / testimonial switch (a testimonial is sent as a message whose subject starts with "Testimonial", so it reaches the same protected inbox)
        let kind = 'message';
        const msgLabel = $('#messageLabel'), kindNote = $('#kindNote');
        const setKind = k => {
            kind = k;
            $$('.kind-btn', form).forEach(b => { const on = b.dataset.kind === k; b.setAttribute('aria-pressed', on); });
            $$('[data-for]', form).forEach(f => { f.hidden = f.dataset.for !== k; });
            if (msgLabel) msgLabel.textContent = k === 'testimonial' ? 'What was it like to work with me?' : 'Tell me about your project';
            if (kindNote) kindNote.hidden = k !== 'testimonial';
            submitText.textContent = k === 'testimonial' ? 'Send testimonial' : 'Send order';
            okEl.lastChild.textContent = k === 'testimonial' ? 'Thank you! I will read it and add it to the site.' : 'Order sent! I\u2019ll be in touch soon.';
        };
        $$('.kind-btn', form).forEach(b => b.addEventListener('click', () => { setKind(b.dataset.kind); print(); }));
        const fromHash = () => { if ((location.hash || '').toLowerCase() === '#testimonial') { setKind('testimonial'); print(); } };

        // the order slip prints what is being typed
        const slip = $('.slip'), rows = $('dl', slip), note = $('.slip-note', slip), total = $('.slip-total b:last-child', slip);
        const picked = () => $$('[data-serv]:checked', form).map(x => x.dataset.serv);
        let lines = '';
        function print() {
            const t = kind === 'testimonial', items = t ? ['Testimonial'] : picked(), v = n => form[n].value.trim();
            const list = [['For', v('name') || '...'], ['Reply to', v('email') || '...']];
            if (t && v('role')) list.push(['Role', v('role')]);
            (items.length ? items : ['...']).forEach(x => list.push(['1x ' + x, '']));
            rows.replaceChildren(...list.flatMap(r => r.map((x, i) => { const e = document.createElement(i ? 'dd' : 'dt'); e.textContent = x; return e; })));
            note.textContent = v('message') || 'Notes: ...'; total.textContent = t ? 'Thank you!' : 'Let\u2019s talk';
            const now = items.join();
            if (now !== lines && !reduced && slip.animate) slip.animate([{ transform: 'translateY(-26px)' }, { transform: 'none' }], { duration: 380, easing: 'steps(7)' });
            lines = now;
        }
        $('[data-day]', slip).textContent = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date());
        form.addEventListener('input', print);
        fromHash(); print(); window.addEventListener('hashchange', fromHash);
        const feed = delay => slip.animate([{ transform: 'translateY(-101%)' }, { transform: 'none' }], { duration: 1500, delay: delay, easing: 'steps(26)', fill: 'backwards' });
        // sent: the slip is torn off, then an empty one is printed
        const tear = () => {
            if (reduced || !slip.animate) return print();
            const a = slip.animate([{ transform: 'none' }, { transform: 'translateY(22px) rotate(2deg)', offset: 0.3 }, { transform: 'translate(60px, 110%) rotate(9deg)', opacity: 0 }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
            a.onfinish = () => { print(); a.cancel(); feed(0); };
        };

        // char counter
        const msg = $('#message'), cnt = $('.count', msg.parentElement);
        if (msg && cnt) { const u = () => { cnt.textContent = msg.value.length + ' / ' + msg.maxLength; }; msg.addEventListener('input', u); u(); }

        form.addEventListener('submit', e => {
            e.preventDefault();
            [okEl, errEl, waitEl, earlyEl].filter(Boolean).forEach(x => x.classList.remove('show'));
            const sparkle = () => { const r = submitBtn.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 140); };
            if (submitBtn.disabled) return;
            if (form.website.value) { showMsg(errEl); return; }
            if (!form.reportValidity()) return;
            if (Date.now() - loadedAt < MIN_FILL_MS) { showMsg(earlyEl || errEl); return; }
            if (Date.now() - lastSentAt() < COOLDOWN_MS) { showMsg(waitEl); return; }
            if (TURNSTILE_SITE_KEY && !turnstileToken) { showMsg(errEl, 6000); return; }
            form.subject.value = 'Order: ' + (picked().join(', ') || 'project inquiry');
            if (kind === 'testimonial') form.subject.value = 'Testimonial' + (form.role.value.trim() ? ' | ' + form.role.value.trim() : '');
            setLoading(true);
            const cfg = window.SITE_CONFIG || {};
            const resetCheck = () => { if (TURNSTILE_SITE_KEY && window.turnstile) { try { turnstile.reset(); } catch (e) {} turnstileToken = ''; } };
            const done = () => {
                markSent(); resetCheck();
                const thanks = kind; form.reset(); setKind(thanks); showMsg(okEl); if (cnt) cnt.textContent = '0 / ' + msg.maxLength;
                setLoading(false); tear(); sparkle(); toast('Message sent — talk soon!');
            };
            const failed = err => { console.error('Contact form error:', err); resetCheck(); setLoading(false); showMsg(errEl, 8000); };
            // e-mail alert through EmailJS (also the fallback if the inbox is unreachable)
            const emailAlert = () => (typeof emailjs !== 'undefined')
                ? emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form)
                : Promise.reject(new Error('emailjs not loaded'));
            // 1) save to the Supabase inbox (server checks the Turnstile token)
            const saveToInbox = () => {
                if (!cfg.supabaseUrl) return Promise.reject(Object.assign(new Error('inbox not configured'), { fallback: true }));
                const payload = {
                    name: form.name.value, email: form.email.value, subject: form.subject.value, message: form.message.value,
                    website: form.website.value, turnstileToken: turnstileToken
                };
                return fetch(cfg.supabaseUrl + '/functions/v1/submit-message', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey },
                    body: JSON.stringify(payload)
                }).then(r => r.json().catch(() => ({})).then(j => {
                    if (r.ok && j.ok) return;
                    const err = new Error(j.error || ('http_' + r.status));
                    err.code = j.error; err.status = r.status;
                    // definite refusals are shown to the visitor; outages fall back to e-mail only
                    err.fallback = r.status >= 500 || r.status === 404 || j.error === 'not_configured';
                    throw err;
                }), netErr => { netErr.fallback = true; throw netErr; });
            };
            saveToInbox().then(() => { emailAlert().catch(() => {}); done(); }).catch(err => {
                if (err.fallback) { emailAlert().then(done).catch(failed); return; }
                if (err.code === 'rate_limited') { resetCheck(); setLoading(false); showMsg(waitEl); return; }
                failed(err);
            });
        });
        if (!reduced && slip.animate) intro.then(() => feed(500));
    }

    /* =========================================================
       Content from the database (videos + web projects)
       The pages already contain the same content as plain HTML, so the site works
       even if the database is unreachable. When the database answers in time and
       something differs, the affected lists are re-built before the page animations start.
       ========================================================= */
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const safeUrl = u => { u = String(u || '').trim(); return (/^https?:\/\//i.test(u) || !/^[a-z][a-z0-9+.\-]*:/i.test(u)) && u ? u : '#'; };
    const isExternal = u => { try { return /^https?:\/\//i.test(u) && new URL(u).origin !== location.origin; } catch (e) { return false; } };
    const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|shorts\/|[?&]v=|embed\/)([\w-]{6,})/); return m ? m[1] : ''; };
    const thumbOf = v => v.thumb_url ? v.thumb_url : 'https://i.ytimg.com/vi/' + ytId(v.youtube_url) + '/hqdefault.jpg';
    const fp = (...a) => esc(a.join('|~|'));
    const fpVideo = v => fp(v.title, v.descr || '', v.youtube_url, v.orient, thumbOf(v));
    const fpWeb = p => fp(p.kind, p.name, p.niche || '', p.blurb || '', (p.chips || []).join(';;'), p.stack || '', p.live_url, p.source_url || '', p.image_url || '', p.image_sm_url || '');
    const fpGallery = g => fp(g.category, g.title, g.alt || '', g.image_url, g.image_md_url, g.image_sm_url, g.width, g.height, g.wide ? 1 : 0);
    const fpTesti = t => fp(t.name, t.role || '', t.quote);
    const GALLERY_LABEL = { art: '2D Art', photo: 'Photography', graphic: 'Graphics', logo: 'Logos', cert: 'Certificates' };
    const PLAY = '<span class="vplay"><i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg></i></span>';

    function wcardHTML(p) {
        const sys = p.kind === 'system', live = safeUrl(p.live_url), ext = isExternal(live), name = esc(p.name);
        const img = p.image_url ? safeUrl(p.image_url) : '', sm = p.image_sm_url ? safeUrl(p.image_sm_url) : '';
        const imgTag = img ? '<img src="' + esc(img) + '"' + (sm ? ' srcset="' + esc(sm) + ' 640w, ' + esc(img) + ' 960w" sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw"' : '') + ' alt="Screenshot of ' + name + '" width="960" height="540" loading="lazy" decoding="async">' : '';
        const badge = '<span class="wbadge">' + (sys ? 'System' : 'Template') + '</span>';
        const thumb = ext
            ? '<a class="wthumb" href="' + esc(live) + '" target="_blank" rel="noopener" aria-label="Open ' + name + '">' + imgTag + badge + '</a>'
            : '<button class="wthumb" data-preview="' + esc(live) + '" data-title="' + name + '" data-cursor="Preview" aria-label="Preview ' + name + ' on desktop, tablet and mobile">' + imgTag + badge + '</button>';
        const chips = (p.chips || []).map(c => '<li>' + esc(c) + '</li>').join('');
        const src = p.source_url ? safeUrl(p.source_url) : '';
        return '<article class="wcard' + (sys ? ' wcard--system' : '') + '" data-fp="' + fpWeb(p) + '" data-tilt="3" data-reveal>' + thumb +
            '<div class="wbody"><span class="tag">' + esc(p.niche) + '</span><h3>' + name + '</h3>' + (p.stack ? '<span class="stack">' + esc(p.stack) + '</span>' : '') +
            '<p>' + esc(p.blurb) + '</p><ul class="chips">' + chips + '</ul><div class="doc-actions">' +
            (/^(?:\.\/)?systems\/(?:trabahofinder|learnpath)\/?$/i.test(live) ? '<a class="btn btn--sm btn--solid" href="' + esc(live) + '" target="_blank" rel="noopener" aria-label="Try the demo: ' + name + '">Try the demo</a><button class="btn btn--sm" data-preview="' + esc(live) + '" data-title="' + name + '" aria-label="Preview ' + name + ' at different screen sizes">Preview screen sizes</button>' : (ext ? '' : '<button class="btn btn--sm" data-preview="' + esc(live) + '" data-title="' + name + '">Preview</button>') + '<a class="btn btn--sm" href="' + esc(live) + '" target="_blank" rel="noopener">Open live</a>') +
            (src ? '<a class="link-underline src" href="' + esc(src) + '" target="_blank" rel="noopener">Source</a>' : '') + '</div></div></article>';
    }
    /* one site for the flip card on the home page: the visitor reads the card, the rest is built in setupWebFlip */
    function flipItemHTML(p) {
        const live = safeUrl(p.live_url), name = esc(p.name === 'TRABAHOFINDER' ? 'TrabahoFinder' : p.name);
        const img = p.image_url ? safeUrl(p.image_url) : '', sm = p.image_sm_url ? safeUrl(p.image_sm_url) : '';
        return '<li class="wf-item" data-fp="' + fpWeb(p) + '" data-url="' + esc(live) + '" data-niche="' + esc(p.niche) + '">' +
            (img ? '<img src="' + esc(img) + '"' + (sm ? ' srcset="' + esc(sm) + ' 640w, ' + esc(img) + ' 960w" sizes="(max-width: 860px) 100vw, 60vw"' : '') + ' alt="Home page of ' + name + '" width="960" height="540" loading="lazy" decoding="async">' : '') +
            '<h3>' + name + '</h3><p>' + esc(p.blurb) + '</p><div class="acts"><a class="btn btn--solid" href="' + esc(live) + '" target="_blank" rel="noopener" aria-label="Open the site: ' + name + '">Open the site</a>' +
            (isExternal(live) ? '' : '<button type="button" class="btn" data-preview="' + esc(live) + '" data-title="' + name + '" aria-label="Preview ' + name + ' at different screen sizes">Preview screen sizes</button>') +
            (/trabahofinder\/?$/.test(live) ? '<a class="link-underline" href="projects.html#trabahofinder-case-study">Read the case study</a>' : '') + '</div></li>';
    }
    // the home page shows every visible project and video; the starred ones come first
    const starredFirst = list => list.filter(x => x.featured).concat(list.filter(x => !x.featured));

    // spine colours, taken from each video's own picture; a video that is not listed gets one from SPINES
    const SPINE = { 'iI2Cw093OE4': '#ae8553', '1Q_fj8CnpZw': '#ce8b4c', '8LI4XZ0AXtY': '#909a22', '_1fWlj9ZymU': '#005bf3', 'sTDp1-DF2nQ': '#8f7367', 'lhv-zWRpmmY': '#0d59b8', 'qCsE0OqDk0U': '#0b5384', 'XEVRh09wMpQ': '#d7515a', 'g9zzzXpjQX4': '#10d5e0', 'FU_GdECTLIU': '#a15b29', 'KmHN6Gqsgkw': '#c97a02', 'ZDreJcNNh48': '#9a6d51', '3rjeGPTErao': '#0b59bb', 'DgZCjjp_IBU': '#d48837', 'CjQAw2PhC3k': '#5ba3d7', 'toqr1jGCnqs': '#dfc530', 'Yr50gu3uHcs': '#9c0b21', 'xE4MkE71ZUw': '#f22d50', 'bCPhMop-6bA': '#080e13', 'm5452AWc6X8': '#68f077', 'KcfUndFRi3k': '#ae5124', 'TYHNMMP-cOY': '#95d273', 'YCj8XvM5XYo': '#849eb1', 'BPtYmHKKycM': '#000000', '52fpb0e0mWU': '#fafbf6', 'MfHUdA7rWKk': '#0533ae' };
    const SPINES = ['#b9462f', '#2f6f8f', '#c98a1b', '#4d7a43', '#7a4b8c', '#1f5b43', '#a83d5c', '#3b4ea3'];
    function caseHTML(v) {
        const land = v.orient === 'landscape', id = ytId(v.youtube_url), name = esc(v.title);
        const c = SPINE[id] || SPINES[[...(id || v.title)].reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 997, 7) % SPINES.length];
        const l = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255).map(x => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
        return '<li><a class="vcase" href="' + esc(safeUrl(v.youtube_url)) + '" target="_blank" rel="noopener" data-fp="' + fpVideo(v) + '" data-yt="' + esc(v.youtube_url) + '" data-title="' + name + '" data-desc="' + esc(v.descr) + '" style="--c:' + c + ';--t:' + (l > 0.18 ? '#14110f' : '#fff') + '">' +
            '<span class="vbox"><span class="vspine"><b>' + name + '</b></span><span class="vcover"><img src="' + esc(thumbOf(v)) + '" alt="" loading="lazy" decoding="async" width="' + (land ? 640 : 360) + '" height="' + (land ? 360 : 640) + '">' + PLAY + '</span></span></a></li>';
    }
    function pitemHTML(v) {
        const land = v.orient === 'landscape';
        return '<div class="pitem' + (land ? ' wide' : '') + '" data-fp="' + fpVideo(v) + '" data-type="video" data-cat="video" data-cat-label="Video" data-ratio="' + (land ? 0.5625 : 1.7778) + '" data-yt="' + esc(v.youtube_url) + '" data-title="' + esc(v.title) + '" data-desc="' + esc(v.descr) + '">' +
            '<button class="pcard" data-cursor="Play" aria-label="Play video: ' + esc(v.title) + '"><img src="' + esc(thumbOf(v)) + '" alt="Video thumbnail: ' + esc(v.title) + '" loading="lazy" decoding="async" width="' + (land ? 640 : 360) + '" height="' + (land ? 360 : 640) + '" draggable="false">' +
            '<span class="badge">' + (land ? 'Edit' : 'Reel') + '</span>' + PLAY + '<span class="cap"><span>' + esc(v.title) + '</span><small>' + esc(v.descr) + '</small></span></button></div>';
    }

    function gitemHTML(g) {
        const label = GALLERY_LABEL[g.category] || 'Gallery', wide = !!g.wide, title = esc(g.title);
        const lg = safeUrl(g.image_url), md = safeUrl(g.image_md_url), sm = safeUrl(g.image_sm_url);
        return '<div class="pitem' + (wide ? ' wide' : '') + '" data-fp="' + fpGallery(g) + '" data-type="image" data-cat="' + esc(g.category) + '" data-cat-label="' + label + '" data-ratio="' + (g.height / g.width).toFixed(4) + '" data-lg="' + esc(lg) + '" data-title="' + title + '">' +
            '<button class="pcard" data-cursor="View" aria-label="View image: ' + title + '"><img src="' + esc(md) + '" srcset="' + esc(sm) + ' 480w, ' + esc(md) + ' 900w" sizes="' + (wide ? '(max-width: 640px) 100vw, (max-width: 980px) 66vw, 50vw' : '(max-width: 640px) 50vw, (max-width: 980px) 33vw, 25vw') + '" alt="' + esc(g.alt || g.title) + '" loading="lazy" decoding="async" width="' + (g.width | 0) + '" height="' + (g.height | 0) + '">' +
            '<span class="badge">' + label + '</span><span class="cap"><span>' + title + '</span><small>' + label + '</small></span></button></div>';
    }
    // the home page gallery: one room per kind, in this order
    const GALLERY_ROOMS = ['photo', 'art', 'logo', 'graphic', 'cert'];
    function frameHTML(g) {
        const lg = safeUrl(g.image_url), md = safeUrl(g.image_md_url) || lg, sm = safeUrl(g.image_sm_url) || md, r = g.width && g.height ? clamp(g.width / g.height, 0.4, 2.4) : 1;
        return '<li style="--r:' + r.toFixed(4) + '"><a class="gw-pic" href="' + esc(lg) + '" data-cursor="View" data-fp="' + fpGallery(g) + '" data-title="' + esc(g.title) + '" data-cat-label="' + (GALLERY_LABEL[g.category] || 'Gallery') + '" aria-label="View ' + esc(g.title) + '">' +
            '<img src="' + esc(sm) + '" srcset="' + esc(sm) + ' 480w, ' + esc(md) + ' 900w" sizes="300px" alt="' + esc(g.alt || g.title) + '" loading="lazy" decoding="async" width="' + (g.width | 0) + '" height="' + (g.height | 0) + '"></a></li>';
    }
    function tcardHTML(t) {
        return '<figure class="tcard" data-fp="' + fpTesti(t) + '" data-reveal><blockquote>' + esc(t.quote) + '</blockquote><figcaption><b>' + esc(t.name) + '</b>' + (t.role ? '<span>' + esc(t.role) + '</span>' : '') + '</figcaption></figure>';
    }

    // data-fp values are stored HTML-escaped: compare their decoded text with the decoded fingerprints of the database rows
    const unesc = h => { const t = document.createElement('textarea'); t.innerHTML = h; return t.value; };
    const wantSig = (list, f) => list.map(x => unesc(f(x))).join('\n');
    const sig = (nodes) => nodes.map(n => n.dataset.fp || '').join('\n');
    const setN = (key, n) => $$('[data-n="' + key + '"]').forEach(e => { e.textContent = n; if (e.dataset.count !== undefined) e.dataset.count = n; });

    function applyContent(vids, web, gallery, testi) {
        // ----- testimonials (home page)
        const tgrid = $('[data-testimonials]');
        if (tgrid && testi) {
            if (sig($$('.tcard', tgrid)) !== wantSig(testi, fpTesti)) tgrid.innerHTML = testi.map(tcardHTML).join('');
            const sec = tgrid.closest('section'); if (sec) sec.hidden = !testi.length;
        }
        // ----- web projects
        const homeWeb = $('.wf-list');
        if (homeWeb) {
            const want = starredFirst(web);
            if (sig($$('.wf-item', homeWeb)) !== wantSig(want, fpWeb)) homeWeb.innerHTML = want.map(flipItemHTML).join('');
            homeWeb.closest('section').hidden = !want.length;
        }
        const sysGrid = $('.web-grid--systems'), tplGrid = $('.web-grid--templates');
        const systems = web.filter(p => p.kind === 'system'), templates = web.filter(p => p.kind !== 'system');
        if (sysGrid && sig($$('.wcard', sysGrid)) !== wantSig(systems, fpWeb)) sysGrid.innerHTML = systems.map(wcardHTML).join('');
        if (tplGrid) {
            const cta = $('.wcard--cta', tplGrid);
            if (sig($$('.wcard:not(.wcard--cta)', tplGrid)) !== wantSig(templates, fpWeb)) {
                tplGrid.innerHTML = templates.map(wcardHTML).join('');
                if (cta) tplGrid.appendChild(cta);
            }
        }
        setN('web', web.length); setN('systems', systems.length); setN('templates', templates.length);
        // ----- videos: the home page shelves
        $$('.vshelf').forEach(shelf => {
            const land = shelf.dataset.shelf === 'landscape';
            const want = starredFirst(vids.filter(v => (v.orient === 'landscape') === land));
            if (sig($$('.vcase', shelf)) !== wantSig(want, fpVideo)) shelf.innerHTML = want.map(caseHTML).join('');
            shelf.hidden = shelf.nextElementSibling.hidden = !want.length;
            shelf.closest('section').hidden = !vids.length;
        });
        // ----- pictures: the home page hallway
        const wall = $('.gw-wall');
        if (wall && gallery) {
            const want = GALLERY_ROOMS.flatMap(k => gallery.filter(g => g.category === k));
            if (sig($$('.gw-pic', wall)) !== wantSig(want, fpGallery)) wall.innerHTML = want.map(frameHTML).join('');
            wall.closest('section').hidden = !want.length;
        }
        // ----- videos: projects gallery (mixed with the pictures, round-robin like the built-in order)
        const grid = $('.pgrid');
        if (grid) {
            const cur = $$('.pitem[data-type="video"]', grid), curImg = $$('.pitem[data-type="image"]', grid);
            // the page interleaves the categories, so compare the pictures category by category
            const sameImages = !gallery || ['art', 'photo', 'graphic', 'logo', 'cert'].every(k =>
                curImg.filter(n => n.dataset.cat === k).map(n => n.dataset.fp || '').join('\n') === wantSig(gallery.filter(g => g.category === k), fpGallery));
            if (sig(cur) !== wantSig(vids, fpVideo) || !sameImages) {
                const lists = { video: vids.map(pitemHTML) };
                if (gallery) gallery.forEach(g => { (lists[g.category] = lists[g.category] || []).push(gitemHTML(g)); });
                else curImg.forEach(n => { (lists[n.dataset.cat] = lists[n.dataset.cat] || []).push(n.outerHTML); });
                const order = ['video', 'art', 'photo', 'graphic', 'logo', 'cert'], out = [];
                while (order.some(k => (lists[k] || []).length)) order.forEach(k => { if ((lists[k] || []).length) out.push(lists[k].shift()); });
                grid.innerHTML = out.join('\n');
            }
            setN('pieces', $$('.pitem', grid).length);
        }
        setN('videos', vids.length);
    }

    // anonymous counters (page views, video plays, previews): no cookies, no personal data
    function track(kind, label) {
        try {
            const c = window.SITE_CONFIG;
            if (!c || !c.supabaseUrl || !label || !window.fetch || navigator.doNotTrack === '1' || localStorage.getItem('notrack') === '1') return;
            if (/^(localhost|127\.|\[::1\])/.test(location.hostname) && localStorage.getItem('track-local') !== '1') return;
            fetch(c.supabaseUrl + '/rest/v1/rpc/track', { method: 'POST', keepalive: true, headers: { apikey: c.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_kind: kind, p_label: String(label).slice(0, 120) }) }).catch(() => {});
        } catch (e) {}
    }
    function trackPage() {
        try { const k = 'pv:' + page; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
        track('page', page);
    }

    function loadContent() {
        const cfg = window.SITE_CONFIG;
        if (!cfg || !cfg.supabaseUrl || (page !== 'home' && page !== 'projects') || !window.fetch) return Promise.resolve();
        const get = t => fetch(cfg.supabaseUrl + '/rest/v1/' + t + '?select=*&published=eq.true&order=sort.asc', { headers: { apikey: cfg.supabaseKey } })
            .then(r => { if (!r.ok) throw new Error(t); return r.json(); });
        let late = false;
        // gallery pictures and testimonials are optional: if their tables do not exist yet, the built-in pictures stay
        const opt = t => get(t).catch(() => null);
        const work = Promise.all([get('videos'), get('web_projects'), opt('gallery_items'), opt('testimonials')]).then(res => {
            // an empty answer for both lists is treated as "something is wrong": keep the built-in content
            if (late || (!res[0].length && !res[1].length)) return;
            applyContent(res[0], res[1], res[2], res[3]);
        }).catch(e => { console.warn('Portfolio content: using the built-in version', e); });
        return Promise.race([work, new Promise(r => setTimeout(() => { late = true; r(); }, 1500))]);
    }

    /* =========================================================
       Boot
       ========================================================= */
    function boot() {
        buildModals();
        document.addEventListener('click', e => {
            const b = e.target.closest('[data-preview]');
            if (!b) return;
            e.preventDefault();
            openPreview(b.dataset.preview, b.dataset.title);
        });
        setupTheme();
        setupNav();
        setupFooter();
        setupResting();
        setupPalette();
        setupEasterEgg();
        setupScroll();
        setupTransitions();
        setupCursor();
        setupMagnetic();
        trackPage();
        const contentReady = loadContent();
        contentReady.then(() => setupTilt());

        const intro = runPreloader();
        if (hasGSAP && !reduced && navEl) gsap.set(navEl, { yPercent: -110 });
        // text splitting needs the real fonts, so the animated parts wait for them (max 1.5s)
        const fontsReady = (!hasGSAP || reduced) ? Promise.resolve() : Promise.race([
            Promise.all(['700 1em "Bricolage Grotesque"', '400 1em "DM Sans"', '400 1em "DM Mono"', 'italic 700 1em "Playfair Display"'].map(f => document.fonts.load(f))).then(() => document.fonts.ready).catch(() => {}),
            new Promise(r => setTimeout(r, 1500))
        ]);
        if (!hasGSAP || reduced) {
            if (navEl) navEl.classList.add('is-ready');
        } else if (page !== 'home') {
            Promise.all([intro, fontsReady]).then(() => { showNav(); innerHeroIntro(); });
        }
        Promise.all([fontsReady, contentReady]).then(() => {
            /* set up from the top of the page: one-time triggers that fire while others
               are still being created can break ScrollTrigger (refresh or link mid-page) */
            const y = hasGSAP && page === 'home' ? window.scrollY : 0;
            const jump = to => { window.scrollTo({ top: to, behavior: 'instant' }); if (lenis) lenis.scrollTo(to, { immediate: true, force: true }); };
            if (y) jump(0);
            if (hasGSAP) { setupReveals(); setupMarquees(); }
            if (page === 'home') initHome(intro);
            if (page === 'about') initAbout(intro);
            if (page === 'stack') setupStack();
            if (hasGSAP) ScrollTrigger.refresh();
            if (y) {
                const nav = performance.getEntriesByType('navigation')[0], target = (!nav || nav.type === 'navigate') && document.getElementById(location.hash.slice(1));
                jump(target ? target.getBoundingClientRect().top + window.scrollY : y);
            }
        });
        if (page === 'projects') contentReady.then(() => initProjects(intro));
        if (page === 'contact') initContact(intro);
        if (hasGSAP) setTimeout(() => ScrollTrigger.refresh(), 300);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
