/* Shared templates. The build script (build/build.js) uses them to write the HTML pages, and the
   browser uses the same ones to refresh a list when the content was changed in the admin page. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Render = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const safe = u => { u = String(u || '').trim(); return /^(https?:)?\/\//i.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : ''; };
    const url = (base, u) => { u = safe(u); return esc(/^(https?:)?\/\//i.test(u) || u[0] === '/' ? u : base + u); };
    const F = n => 'assets/img/frames/' + n + '.webp';

    // Extra facts about the systems that the admin page does not store: case study page and real screens.
    const SYSTEMS = {
        'trabahofinder': {
            title: 'TrabahoFinder', page: 'work/trabahofinder.html', date: 'November 2026',
            frames: [['tf-1', 'Landing page'], ['tf-3', 'Job search with live filters'], ['tf-4', 'Job seeker dashboard'], ['tf-5', 'Employer dashboard'], ['tf-7', 'Applications list'], ['tf-6', 'Admin approvals']]
        },
        'learnpath': {
            title: 'LearnPath', page: 'work/learnpath.html', date: 'November 2026',
            frames: [['lp-1', 'Student home'], ['lp-2', 'Lesson page'], ['lp-3', 'Class leaderboard'], ['lp-4', 'Progress and certificate'], ['lp-5', 'Teacher dashboard'], ['lp-6', 'Gradebook']]
        },
        'client inquiry tracker': {
            title: 'Client Inquiry Tracker', page: 'work/inquiry-tracker.html', date: 'December 2026',
            frames: [['it-1', 'Inbox overview'], ['it-3', 'Inquiry marked as replied'], ['it-2', 'Overdue follow-up'], ['it-4', 'Follow-up list']]
        }
    };
    // Not in the database, so it is always added after the systems that are.
    const TRACKER = {
        kind: 'system', name: 'Client Inquiry Tracker', niche: 'Follow-up tool',
        blurb: 'Tracks an inquiry from new to replied to closed, with due dates and a history, so no client message is forgotten.',
        chips: ['Status steps', 'Due dates', 'Notes and history'], stack: 'React · TypeScript', live_url: 'systems/client-inquiry-tracker/', featured: true, untracked: true
    };
    const extra = p => SYSTEMS[String(p.name || '').trim().toLowerCase()] || {};
    const title = p => extra(p).title || p.name;
    const systems = web => {
        const s = web.filter(p => p.kind === 'system');
        return s.some(p => String(p.name).toLowerCase() === 'client inquiry tracker') ? s : s.concat(TRACKER);
    };
    const sites = web => web.filter(p => p.kind !== 'system');

    // Names for pictures that still have a numbered placeholder title in the admin page.
    const NAMES = {
        'portrait1': 'Vector portrait, blue hood', 'portrait2': 'Vector portrait, red hair', 'portrait3': 'Vector portrait, dark dress', 'portrait4': 'Vector portrait, smile',
        '1': 'AscendyX post: Scaling your business smarter', '2': 'AscendyX post: Growth made simple', '3': 'AscendyX post: Ascend with us',
        '7': 'AscendyX services flyer', '8': 'AscendyX join us post', '9': 'AscendyX why choose us post',
        '4': 'Airbnb logo concept, letter and pin', '5': 'Airbnb logo concept, house', '6': 'Airbnb logo concept, split bar',
        'certificate-design-draft-edit': 'Certificate of appreciation', 'certificate-design-draft-edit-2': 'Certificate of participation',
        'character1': 'IT Adventure character, arms crossed', 'character2': 'IT Adventure character, waving', 'character3': 'IT Adventure character, student', 'character4': 'IT Adventure character, peace sign',
        'digitalart-macaraegianjayp': 'Digital art collage', 'eat-o-clock-banner': 'Eat O’Clock banner', 'eat-o-clock-brochure-front': 'Eat O’Clock brochure, outside', 'eat-o-clock-brochure-back': 'Eat O’Clock brochure, menu side',
        'group4-mt101-bsit2-1': 'BSIT department seal', 'logo': 'Eat O’Clock logo', 'logo-title': 'IT Adventure logo', 'landscape-poster-centered-revised-2': 'IT Adventure poster', 'loading-screen': 'IT Adventure loading screen',
        'lightroom-edit-1': 'Church at dusk, photo edit', 'lightroom-edit-2': 'Sunset tree, photo edit', 'macaraeg-ian-jay-p-bsit-1-1': 'Environment awareness poster',
        'tarpaulin-design-draft-edit': 'Event tarpaulin', 'vexel-art-pc': 'Vexel art, desktop computer'
    };
    const pictureName = g => {
        if (!/^(graphic|certificate|character|logo|photo|art)\s*\d+$/i.test(String(g.title || '').trim())) return g.title;
        const key = String(g.image_url || '').split('/').pop().replace(/(-lg)?\.\w+$/, '');
        return NAMES[key] || g.title;
    };

    function scrub(frames, base, o) {
        o = o || {};
        const f0 = frames[0], sizes = esc(o.sizes || '(max-width: 760px) 94vw, 720px');
        const src = f => url(base, F(f[0])), sm = f => url(base, F(f[0] + '-sm'));
        return '<div class="scrub" data-scrub="' + esc(JSON.stringify(frames.map(f => [base + F(f[0]), base + F(f[0] + '-sm'), f[1]]))) + '">' +
            '<a class="scrub-view" href="' + url(base, o.href) + '"><img src="' + sm(f0) + '" srcset="' + sm(f0) + ' 640w, ' + src(f0) + ' 1280w" sizes="' + sizes + '" width="1280" height="800" alt="' + esc(o.name + ': ' + f0[1]) + '"' + (o.eager ? '' : ' loading="lazy"') + ' decoding="async"></a>' +
            '<div class="scrub-bar"><div class="scrub-ticks" role="group" aria-label="Screens of ' + esc(o.name) + '">' + frames.map((f, i) => '<button type="button" aria-label="' + esc(f[1]) + '" aria-pressed="' + (i === 0) + '"></button>').join('') + '</div><p class="scrub-cap">' + esc(f0[1]) + '</p></div></div>';
    }
    function still(p, base, sizes) {
        const s = p.image_sm_url, l = p.image_url || s;
        if (!l) return '';
        return '<img src="' + url(base, s || l) + '"' + (s ? ' srcset="' + url(base, s) + ' 640w, ' + url(base, l) + ' 960w" sizes="' + sizes + '"' : '') + ' width="960" height="540" alt="" loading="lazy" decoding="async">';
    }
    const list = a => (Array.isArray(a) ? a : []).filter(Boolean);
    const stack = p => String(p.stack || '').split('·').map(s => s.trim()).filter(Boolean).join(', ');

    function systemItem(p, base, o) {
        o = o || {};
        const x = extra(p), name = title(p), href = x.page || p.live_url;
        const H = o.h || 'h3';
        return '<article class="system"' + (o.id ? ' id="' + esc(name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-case-study"' : '') + '>' +
            (x.frames ? scrub(x.frames, base, { href: href, name: name, sizes: o.sizes }) : '<a class="still" href="' + url(base, href) + '">' + still(p, base, '(max-width: 760px) 94vw, 720px') + '</a>') +
            '<div class="system-text"><' + H + '><a href="' + url(base, href) + '">' + esc(name) + '</a></' + H + '>' +
            '<p class="kind">' + esc(p.niche) + '</p><p>' + esc(p.blurb) + '</p>' +
            (o.full && list(p.chips).length ? '<ul class="ticks">' + list(p.chips).map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') +
            (o.full && stack(p) ? '<p class="small">Built with ' + esc(stack(p)) + (x.date ? ', ' + esc(x.date) : '') + '</p>' : '') +
            '<p class="links">' + (x.page ? '<a class="btn" href="' + url(base, x.page) + '">Read the case study</a>' : '') +
            '<a class="link" href="' + url(base, p.live_url) + '" data-open="' + esc(p.untracked ? '' : p.name) + '">Try the demo</a>' +
            (o.full && p.source_url ? '<a class="link" href="' + url(base, p.source_url) + '" rel="noopener">Source code</a>' : '') + '</p></div></article>';
    }
    function siteItem(p, base) {
        return '<article class="site"><a class="still" href="' + url(base, p.live_url) + '" data-open="' + esc(p.name) + '" tabindex="-1" aria-hidden="true">' + still(p, base, '(max-width: 640px) 94vw, 420px') + '</a>' +
            '<h3><a href="' + url(base, p.live_url) + '" data-open="' + esc(p.name) + '">' + esc(p.name) + '</a></h3><p class="kind">' + esc(p.niche) + '</p><p>' + esc(p.blurb) + '</p>' +
            '<p class="links"><button type="button" class="link" data-preview="' + url(base, p.live_url) + '" data-name="' + esc(p.name) + '">Check on phone and tablet</button>' +
            (p.source_url ? '<a class="link" href="' + url(base, p.source_url) + '" rel="noopener">Source code</a>' : '') + '</p></article>';
    }
    function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|watch\?v=))([\w-]+)/); return m ? m[1] : ''; }
    function videoItem(v, base) {
        const land = v.orient === 'landscape', id = ytId(v.youtube_url);
        const thumb = v.thumb_url ? url(base, v.thumb_url) : (id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '');
        return '<a class="video ' + (land ? 'is-wide' : 'is-tall') + '" href="' + url(base, v.youtube_url) + '" data-video="' + esc(id) + '" data-title="' + esc(v.title) + '" rel="noopener">' +
            '<span class="video-frame"><img src="' + thumb + '" width="' + (land ? 640 : 360) + '" height="' + (land ? 360 : 640) + '" alt="" loading="lazy" decoding="async"></span><span class="video-title">' + esc(v.title) + '</span></a>';
    }
    function pictureItem(g, base) {
        const w = Number(g.width) || 4, h = Number(g.height) || 3, r = Math.max(0.5, Math.min(2.4, w / h)).toFixed(3), name = pictureName(g);
        const s = g.image_sm_url || g.image_md_url || g.image_url, m = g.image_md_url || g.image_url;
        return '<a class="picture" style="--r:' + r + '" href="' + url(base, g.image_url) + '" data-light="' + esc(name) + '"><img src="' + url(base, s) + '" srcset="' + url(base, s) + ' 480w, ' + url(base, m) + ' 900w" sizes="(max-width: 640px) 60vw, 360px" width="' + w + '" height="' + h + '" alt="' + esc(name) + '" loading="lazy" decoding="async"></a>';
    }
    const GROUPS = [['graphic', 'Graphics and posters'], ['logo', 'Logos'], ['cert', 'Certificates'], ['art', 'Game characters'], ['photo', 'Photo edits']];
    function design(gal, base) {
        return GROUPS.map(([k, label]) => {
            const items = gal.filter(g => g.category === k);
            return items.length ? '<h3 class="group" id="' + ({ photo: 'photography', logo: 'logo' }[k] || 'design-' + k) + '">' + label + '</h3><div class="pictures">' + items.map(g => pictureItem(g, base)).join('') + '</div>' : '';
        }).join('') + (function () {
            const rest = gal.filter(g => !GROUPS.some(x => x[0] === g.category));
            return rest.length ? '<h3 class="group">More</h3><div class="pictures">' + rest.map(g => pictureItem(g, base)).join('') + '</div>' : '';
        })();
    }
    function quote(t) {
        return '<figure class="quote"><blockquote>' + esc(t.quote || t.message || t.body) + '</blockquote><figcaption>' + esc(t.name) + (t.role ? ', ' + esc(t.role) : '') + '</figcaption></figure>';
    }

    // Every list on the site that follows the database. Each returns the inner HTML of its container.
    const LISTS = {
        'home-systems': (d, b) => systems(d.web).filter(p => p.featured).slice(0, 3).map((p, i) => systemItem(p, b, { sizes: i ? '(max-width: 760px) 94vw, 620px' : '(max-width: 760px) 94vw, 860px' })).join(''),
        'home-sites': (d, b) => sites(d.web).slice().sort((x, y) => !!y.featured - !!x.featured).slice(0, 3).map(p => siteItem(p, b)).join(''),
        'home-videos': (d, b) => {
            const f = d.videos.filter(v => v.featured), tall = f.filter(v => v.orient !== 'landscape'), wide = f.filter(v => v.orient === 'landscape'), out = [];
            while (tall.length || wide.length) { out.push(...tall.splice(0, 2)); if (wide.length) out.push(wide.shift()); }
            return out.map(v => videoItem(v, b)).join('');
        },
        'systems': (d, b) => systems(d.web).map(p => systemItem(p, b, { full: true, id: true })).join(''),
        'sites': (d, b) => sites(d.web).map(p => siteItem(p, b)).join(''),
        'reels': (d, b) => d.videos.filter(v => v.orient !== 'landscape').map(v => videoItem(v, b)).join(''),
        'films': (d, b) => d.videos.filter(v => v.orient === 'landscape').map(v => videoItem(v, b)).join(''),
        'design': (d, b) => design(d.gallery, b),
        'quotes': (d) => d.quotes.map(quote).join('')
    };
    const counts = d => ({ systems: systems(d.web).length, sites: sites(d.web).length, videos: d.videos.length, design: d.gallery.length });
    const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
    return { esc, url, scrub, LISTS, SYSTEMS, counts, hash, ytId };
});
