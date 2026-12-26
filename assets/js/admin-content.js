/* Content managers: videos, web projects, gallery pictures and testimonials.
   Reads and writes the matching tables and uploads pictures to the public `portfolio` bucket.
   Row Level Security decides who may change anything: only accounts listed in the `admins` table. */
(function () {
    'use strict';
    var A = window.__adm; if (!A) return;
    var sb = A.sb, el = A.el, $ = A.$, $$ = A.$$, icon = A.icon, toast = A.toast;
    var BUCKET = 'portfolio';
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    /* ---------- helpers ---------- */
    function ytId(u) { var m = String(u || '').match(/(?:youtu\.be\/|shorts\/|[?&]v=|embed\/)([\w-]{6,})/); return m ? m[1] : ''; }
    function ytThumb(u) { var i = ytId(u); return i ? 'https://i.ytimg.com/vi/' + i + '/hqdefault.jpg' : ''; }
    function storedPath(url) { var m = String(url || '').match(/\/storage\/v1\/object\/public\/portfolio\/(.+)$/); return m ? decodeURIComponent(m[1]) : null; }
    function removeStored(urls) {
        var paths = urls.map(storedPath).filter(Boolean);
        if (paths.length) sb.storage.from(BUCKET).remove(paths).then(function () {}, function () {});
    }
    function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
    function kb(n) { return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
    function setupError(err) { return err && (err.code === '42P01' || err.code === 'PGRST205' || /does not exist|schema cache/i.test(err.message || '')); }

    function loadImage(file) {
        return new Promise(function (resolve, reject) {
            var url = URL.createObjectURL(file), img = new Image();
            img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('That file is not a picture the browser can read.')); };
            img.src = url;
        });
    }
    // scales a picture down (never up) so its longest side is `max`, as WebP (JPEG if the browser can't)
    function shrink(img, max) {
        var s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return new Promise(function (resolve) {
            function done(b) { if (b) { b.__w = c.width; b.__h = c.height; } resolve(b); }
            c.toBlob(function (b) { if (b && b.type === 'image/webp') done(b); else c.toBlob(done, 'image/jpeg', 0.85); }, 'image/webp', 0.82);
        });
    }
    function upload(folder, blob) {
        var ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
        var path = folder + '/' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)) + '.' + ext;
        return sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }).then(function (res) {
            if (res.error) throw new Error('Picture upload failed: ' + res.error.message);
            return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        });
    }
    function imageFiles(list) { return Array.prototype.slice.call(list || []).filter(function (f) { return /^image\/(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.type) || /\.(png|jpe?g|webp|jfif|avif|gif|bmp)$/i.test(f.name); }); }

    /* ---------- form widgets ---------- */
    function field(label, input, note) {
        var f = el('div', 'adm-field'); var l = el('label', '', label); f.appendChild(l); f.appendChild(input);
        if (input.id) l.htmlFor = input.id;
        if (note) f.appendChild(el('small', 'cx-note', note));
        return f;
    }
    function text(id, value, max, ph) { var i = el('input'); i.id = id; i.type = 'text'; i.value = value || ''; i.maxLength = max; if (ph) i.placeholder = ph; i.autocomplete = 'off'; return i; }
    function area(id, value, max, rows) { var t = el('textarea'); t.id = id; t.value = value || ''; t.maxLength = max; t.rows = rows || 3; return t; }
    function select(id, opts, value) { var s = el('select'); s.id = id; opts.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.appendChild(op); }); return s; }
    function check(id, label, on, note) {
        var w = el('label', 'adm-switchrow'); var t = el('span', 'txt'); t.appendChild(el('b', '', label)); if (note) t.appendChild(el('small', '', note));
        var c = el('input'); c.type = 'checkbox'; c.id = id; c.className = 'adm-switch'; c.checked = !!on; w.appendChild(t); w.appendChild(c); w.input = c; return w;
    }
    function counter(input, max) {
        var c = el('small', 'cx-count'); function u() { c.textContent = input.value.length + ' / ' + max; } input.addEventListener('input', u); u(); return c;
    }

    // picture chooser: click, drag a file onto it, or paste (Ctrl V) while the form is open
    function picker(o) {
        var st = { blobs: null, cleared: false, preview: null, fallback: o.fallback || '' };
        var wrap = el('div', 'adm-field'); wrap.appendChild(el('label', '', o.label));
        var zone = el('div', 'cx-drop' + (o.tall ? ' tall' : '')); zone.tabIndex = 0; zone.setAttribute('role', 'button'); zone.setAttribute('aria-label', 'Choose a picture: click, drop a file here, or paste');
        var img = el('img'); img.alt = ''; var hint = el('span', 'cx-drop-hint'); hint.appendChild(icon('upload')); var ht = el('span', '', ''); hint.appendChild(ht);
        zone.appendChild(img); zone.appendChild(hint);
        var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true; if (o.multiple) file.multiple = true;
        var info = el('small', 'cx-note'); var err = el('small', 'cx-note cx-err');
        var row = el('div', 'cx-picrow'); var browse = el('button', 'adm-pill', 'Choose a file'); browse.type = 'button';
        var clear = el('button', 'adm-pill', o.clearLabel || 'Remove picture'); clear.type = 'button';
        row.appendChild(browse); row.appendChild(clear);
        wrap.appendChild(zone); wrap.appendChild(row); wrap.appendChild(info); wrap.appendChild(err); wrap.appendChild(file);
        if (o.note) wrap.appendChild(el('small', 'cx-note', o.note));
        var current = (o.current || []).filter(Boolean)[0] || '';
        function show() {
            var src = st.preview || (st.cleared ? '' : current) || st.fallback;
            if (src) { img.src = src; img.style.display = ''; } else { img.removeAttribute('src'); img.style.display = 'none'; }
            ht.textContent = src ? 'Drop or paste a new picture to replace it' : (o.emptyText || 'Drop a picture here, click to choose, or paste with Ctrl V');
            zone.classList.toggle('has', !!src);
            clear.hidden = !(st.preview || (!st.cleared && current));
        }
        function setError(m) { err.textContent = m || ''; }
        function take(f) {
            if (!f) return;
            if (f.size > 25 * 1024 * 1024) { setError('That picture is too large (25 MB max).'); return; }
            setError(''); info.textContent = 'Preparing…';
            loadImage(f).then(function (im) { return Promise.all(o.sizes.map(function (m) { return shrink(im, m); })); }).then(function (bl) {
                st.blobs = bl; st.cleared = false; if (st.preview) URL.revokeObjectURL(st.preview); st.preview = URL.createObjectURL(bl[0]);
                info.textContent = 'Ready: ' + bl.map(function (b) { return kb(b.size); }).join(' + ') + ' after compression (' + (bl[0].type === 'image/webp' ? 'WebP' : 'JPEG') + ')';
                show(); if (o.onChange) o.onChange(st);
            }).catch(function (e) { info.textContent = ''; setError(e.message); });
        }
        zone.addEventListener('click', function () { file.click(); }); browse.addEventListener('click', function () { file.click(); });
        zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
        file.addEventListener('change', function () { take(file.files && file.files[0]); file.value = ''; });
        ['dragenter', 'dragover'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('over'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { zone.addEventListener(ev, function () { zone.classList.remove('over'); }); });
        zone.addEventListener('drop', function (e) { e.preventDefault(); take(imageFiles(e.dataTransfer && e.dataTransfer.files)[0]); });
        clear.addEventListener('click', function () { st.blobs = null; st.cleared = true; if (st.preview) { URL.revokeObjectURL(st.preview); st.preview = null; } info.textContent = ''; setError(''); show(); if (o.onChange) o.onChange(st); });
        show();
        return {
            node: wrap, state: st, take: take,
            dirty: function () { return !!st.blobs || st.cleared; },
            hasPicture: function () { return !!st.blobs || (!st.cleared && !!current); },
            setTall: function (t) { zone.classList.toggle('tall', !!t); },
            setFallback: function (u) { st.fallback = u || ''; show(); },
            dispose: function () { if (st.preview) URL.revokeObjectURL(st.preview); }
        };
    }

    /* ---------- the four kinds of content ---------- */
    var CAT_LABEL = { art: '2D Art', photo: 'Photography', graphic: 'Graphics', logo: 'Logos', cert: 'Certificates' };
    var CAT_ALT = { art: '2D character design art', photo: 'Photography and Lightroom edit', graphic: 'Graphic design', logo: 'Logo design', cert: 'Certificate design' };
    var CAT_TITLE = { art: 'Character', photo: 'Photo', graphic: 'Graphic', logo: 'Logo', cert: 'Certificate' };
    var CAT_WIDE = { art: false, photo: true, graphic: false, logo: false, cert: true };

    var TYPES = {
        videos: {
            id: 'videos', table: 'videos', title: 'Videos', noun: 'video', icon: 'video', order: 30, add: 'Add a video', page: 'projects.html#video', home: true,
            hint: 'YouTube videos shown on the Projects page. Videos marked with a star also appear in the home page reels.',
            name: function (r) { return r.title; },
            thumb: function (r) { return r.thumb_url || ytThumb(r.youtube_url); },
            meta: function (r) { return [r.orient === 'portrait' ? 'Portrait reel' : 'Landscape']; },
            searchText: function (r) { return r.title + ' ' + (r.descr || '') + ' ' + r.youtube_url; },
            images: function (r) { return [r.thumb_url]; },
            filters: [['all', 'All'], ['visible', 'Visible'], ['hidden', 'Hidden'], ['home', 'On home page'], ['portrait', 'Portrait'], ['landscape', 'Landscape']],
            match: function (r, f) { return f === 'portrait' ? r.orient === 'portrait' : f === 'landscape' ? r.orient === 'landscape' : true; },
            blank: { orient: 'portrait', featured: false, published: true }
        },
        projects: {
            id: 'projects', table: 'web_projects', title: 'Web projects', noun: 'project', icon: 'web', order: 40, add: 'Add a project', page: 'projects.html#web', home: true,
            hint: 'Websites and systems shown in Web & Systems. All visible projects are on the home page flip card; the ones with a star come first.', first: true,
            name: function (r) { return r.name; },
            thumb: function (r) { return r.image_sm_url || r.image_url || ''; },
            meta: function (r) { var m = [r.kind === 'system' ? 'Management system' : 'Website / template']; if (r.niche) m.push(r.niche); return m; },
            searchText: function (r) { return r.name + ' ' + (r.niche || '') + ' ' + (r.blurb || '') + ' ' + (r.chips || []).join(' ') + ' ' + r.live_url; },
            images: function (r) { return [r.image_url, r.image_sm_url]; },
            filters: [['all', 'All'], ['visible', 'Visible'], ['hidden', 'Hidden'], ['home', 'Starred'], ['system', 'Systems'], ['template', 'Templates'], ['nopic', 'No screenshot']],
            match: function (r, f) { return f === 'system' ? r.kind === 'system' : f === 'template' ? r.kind !== 'system' : f === 'nopic' ? !r.image_url : true; },
            blank: { kind: 'template', featured: false, published: true }
        },
        gallery: {
            id: 'gallery', table: 'gallery_items', title: 'Gallery', noun: 'picture', icon: 'image', order: 50, add: 'Add pictures', page: 'projects.html', fit: 'contain', scopeBy: 'category',
            hint: '2D art, photography, graphics, logos and certificates shown on the Projects page. You can add many pictures at once.',
            name: function (r) { return r.title; },
            thumb: function (r) { return r.image_sm_url || r.image_md_url || r.image_url; },
            meta: function (r) { var m = [CAT_LABEL[r.category] || r.category]; if (!r.alt) m.push('no description'); return m; },
            searchText: function (r) { return r.title + ' ' + (r.alt || '') + ' ' + (CAT_LABEL[r.category] || ''); },
            images: function (r) { return [r.image_url, r.image_md_url, r.image_sm_url]; },
            filters: [['all', 'All'], ['art', '2D Art'], ['photo', 'Photography'], ['graphic', 'Graphics'], ['logo', 'Logos'], ['cert', 'Certificates'], ['hidden', 'Hidden'], ['noalt', 'No description']],
            match: function (r, f) { return CAT_LABEL[f] ? r.category === f : f === 'noalt' ? !r.alt : true; },
            blank: { category: 'graphic', wide: false, published: true }
        },
        testimonials: {
            id: 'testimonials', table: 'testimonials', title: 'Testimonials', noun: 'testimonial', icon: 'quote', order: 60, add: 'Add a testimonial', page: 'index.html#kind-words', listOnly: true,
            hint: 'Kind words from clients and visitors, shown on the home page. Visitors can send one from the contact page; it arrives in your Inbox and only appears here after you add it.',
            name: function (r) { return r.name; },
            thumb: function () { return ''; },
            meta: function (r) { return r.role ? [r.role] : []; },
            quote: function (r) { return r.quote; },
            searchText: function (r) { return r.name + ' ' + (r.role || '') + ' ' + r.quote; },
            images: function () { return []; },
            filters: [['all', 'All'], ['visible', 'Visible'], ['hidden', 'Hidden']],
            match: function () { return true; },
            blank: { published: true }
        }
    };

    /* ---------- add / edit forms (one builder per kind) ---------- */
    var okUrl = function (u) { return /^https?:\/\/\S+$/i.test(u) || (!/^[a-z][a-z0-9+.\-]*:/i.test(u) && /^[\w\-./#?=&%~]+$/.test(u)); };

    var FORMS = {
        videos: function (r, editing) {
            var f = {}, nodes = [], touchedOrient = editing;
            f.url = text('f-url', r.youtube_url, 300, 'https://www.youtube.com/watch?v=…');
            nodes.push(field('YouTube link', f.url, 'Paste a link from YouTube (watch, youtu.be or Shorts links all work; unlisted videos work too). The title and shape are filled in for you.'));
            f.title = text('f-title', r.title, 120); nodes.push(field('Title', f.title));
            f.descr = area('f-descr', r.descr, 300, 2); var dw = field('Short description', f.descr, 'Shown under the title.'); dw.appendChild(counter(f.descr, 300)); nodes.push(dw);
            f.orient = select('f-orient', [['portrait', 'Portrait (reel / short)'], ['landscape', 'Landscape (normal video)']], r.orient); nodes.push(field('Shape', f.orient));
            var pic = picker({ label: 'Thumbnail (optional)', current: [r.thumb_url], sizes: [800], tall: r.orient === 'portrait', fallback: ytThumb(r.youtube_url), clearLabel: 'Use the YouTube thumbnail', emptyText: 'Using the YouTube thumbnail. Drop a picture to use your own.', note: 'PNG, JPG or WebP. It is resized and compressed for you.' });
            nodes.push(pic.node);
            f.orient.addEventListener('change', function () { touchedOrient = true; pic.setTall(f.orient.value === 'portrait'); });
            var lastFetched = '';
            function onUrl() {
                var u = f.url.value.trim(), id = ytId(u); pic.setFallback(ytThumb(u));
                if (!id) return;
                if (!touchedOrient) { f.orient.value = /\/shorts\//i.test(u) ? 'portrait' : 'landscape'; pic.setTall(f.orient.value === 'portrait'); }
                if (!f.title.value.trim() && lastFetched !== id && /^https:\/\//i.test(u)) {
                    lastFetched = id;
                    fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u)).then(function (x) { return x.ok ? x.json() : null; }).then(function (j) { if (j && j.title && !f.title.value.trim()) f.title.value = j.title.slice(0, 120); }).catch(function () {});
                }
            }
            f.url.addEventListener('change', onUrl); f.url.addEventListener('paste', function () { setTimeout(onUrl, 0); });
            f.featured = check('f-featured', 'Show on the home page', r.featured, 'Adds it to the home page reels.'); f.published = check('f-published', 'Visible on the site', r.published);
            nodes.push(f.featured, f.published);
            return {
                nodes: nodes, focus: f.url, pics: [{ p: pic, fields: ['thumb_url'], folder: 'videos', sizes: [800] }],
                read: function () {
                    var title = f.title.value.trim(), url = f.url.value.trim();
                    if (!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url) || !ytId(url)) return { problem: 'Please paste a valid YouTube link (starting with https://).' };
                    if (!title) return { problem: 'Please enter a title.' };
                    return { row: { title: title, descr: f.descr.value.trim(), youtube_url: url, orient: f.orient.value, featured: f.featured.input.checked, published: f.published.input.checked } };
                }
            };
        },
        projects: function (r) {
            var f = {}, nodes = [];
            f.name = text('f-name', r.name, 100); nodes.push(field('Name', f.name));
            f.kind = select('f-kind', [['template', 'Website / template'], ['system', 'Management system']], r.kind); nodes.push(field('Type', f.kind, 'Systems are listed first, under “Management systems”.'));
            f.niche = text('f-niche', r.niche, 80, 'e.g. Restaurant website'); nodes.push(field('Small label above the name', f.niche));
            f.blurb = area('f-blurb', r.blurb, 400, 3); var bw = field('Description', f.blurb); bw.appendChild(counter(f.blurb, 400)); nodes.push(bw);
            f.chips = text('f-chips', (r.chips || []).join(', '), 400, 'Booking flow, Gallery, Contact form'); nodes.push(field('Feature chips', f.chips, 'Separate with commas. Up to 8.'));
            f.stack = text('f-stack', r.stack, 80, 'React · TypeScript · Vite'); nodes.push(field('Tech line (optional)', f.stack));
            f.live = text('f-live', r.live_url, 500, 'https://example.com/'); nodes.push(field('Live link', f.live, 'A full https:// address. Sites on other domains open in a new tab (no in-page preview).'));
            f.source = text('f-source', r.source_url, 500, 'https://github.com/…'); nodes.push(field('Source code link (optional)', f.source));
            var pic = picker({ label: 'Screenshot', current: [r.image_url], sizes: [1280, 640], emptyText: 'Drop a screenshot here, click to choose, or paste with Ctrl V', note: 'A wide 16:9 screenshot of the top of the site works best. It is resized and compressed for you.' });
            nodes.push(pic.node);
            f.featured = check('f-featured', 'Show first on the home page', r.featured, 'Puts it at the front of the flip card on the home page.'); f.published = check('f-published', 'Visible on the site', r.published);
            nodes.push(f.featured, f.published);
            return {
                nodes: nodes, focus: f.name, pics: [{ p: pic, fields: ['image_url', 'image_sm_url'], folder: 'projects', sizes: [1280, 640] }],
                read: function () {
                    var name = f.name.value.trim(), live = f.live.value.trim(), source = f.source.value.trim(), chips = [];
                    f.chips.value.split(',').forEach(function (c) { c = c.trim().slice(0, 60); if (c && chips.indexOf(c) === -1) chips.push(c); });
                    if (!name) return { problem: 'Please enter a name.' };
                    if (!live || !okUrl(live)) return { problem: 'Please enter the live link as a full https:// address.' };
                    if (source && !/^https?:\/\/\S+$/i.test(source)) return { problem: 'The source code link must start with https://.' };
                    if (chips.length > 8) return { problem: 'Please use at most 8 feature chips.' };
                    return { row: { kind: f.kind.value, name: name, niche: f.niche.value.trim(), blurb: f.blurb.value.trim(), chips: chips, stack: f.stack.value.trim() || null, live_url: live, source_url: source || null, featured: f.featured.input.checked, published: f.published.input.checked } };
                }
            };
        },
        gallery: function (r) {
            var f = {}, nodes = [];
            f.title = text('f-title', r.title, 100); nodes.push(field('Title', f.title, 'Shown under the picture and in the full-size viewer.'));
            f.category = select('f-cat', Object.keys(CAT_LABEL).map(function (k) { return [k, CAT_LABEL[k]]; }), r.category); nodes.push(field('Category', f.category));
            f.alt = text('f-alt', r.alt, 200, 'e.g. Logo design for a coffee shop'); nodes.push(field('Picture description', f.alt, 'For screen readers and search engines. Describe what the picture shows.'));
            var pic = picker({ label: 'Picture', current: [r.image_md_url || r.image_url], sizes: [1600, 900, 480], clearLabel: 'Keep current', note: 'Choose a new file only if you want to replace the picture. Three sizes are created for you.' });
            pic.node.querySelector('.cx-picrow .adm-pill:last-child').hidden = true;
            nodes.push(pic.node);
            f.wide = check('f-wide', 'Show as a wide card', r.wide, 'Good for landscape photos and certificates.'); f.published = check('f-published', 'Visible on the site', r.published);
            nodes.push(f.wide, f.published);
            return {
                nodes: nodes, focus: f.title, pics: [{ p: pic, fields: ['image_url', 'image_md_url', 'image_sm_url'], folder: 'gallery', sizes: [1600, 900, 480], dims: 1 }],
                read: function () {
                    var title = f.title.value.trim(); if (!title) return { problem: 'Please enter a title.' };
                    return { row: { title: title, category: f.category.value, alt: f.alt.value.trim(), wide: f.wide.input.checked, published: f.published.input.checked } };
                }
            };
        },
        testimonials: function (r) {
            var f = {}, nodes = [];
            f.name = text('f-name', r.name, 80); nodes.push(field('Name', f.name));
            f.role = text('f-role', r.role, 100, 'e.g. Owner, Café Turte'); nodes.push(field('Role or company (optional)', f.role));
            f.quote = area('f-quote', r.quote, 700, 6); var qw = field('Testimonial', f.quote, 'You can shorten or fix typos before publishing. Keep the meaning as the person wrote it.'); qw.appendChild(counter(f.quote, 700)); nodes.push(qw);
            f.published = check('f-published', 'Visible on the site', r.published, 'Turn this off to keep it saved without showing it.'); nodes.push(f.published);
            return {
                nodes: nodes, focus: f.name, pics: [],
                read: function () {
                    var name = f.name.value.trim(), quote = f.quote.value.trim();
                    if (!name) return { problem: 'Please enter the person’s name.' };
                    if (!quote) return { problem: 'Please enter the testimonial.' };
                    return { row: { name: name, role: f.role.value.trim(), quote: quote, published: f.published.input.checked } };
                }
            };
        }
    };

    /* ---------- one section (list, filters, bulk actions, reordering) ---------- */
    var controllers = {};
    function makeView(T) {
        var S = { data: null, loadedAt: 0, filter: 'all', query: '', layout: null, select: false, picked: {}, error: null, dragId: null };
        var view = { id: T.id, title: T.title, icon: T.icon, order: T.order }, ui = {}, busy = false;
        var CATS = Object.keys(CAT_LABEL);

        function layout() { return T.listOnly ? 'list' : (S.layout || (lsGet('adm-layout') === 'list' ? 'list' : 'grid')); }
        function byId(id) { return (S.data || []).filter(function (r) { return r.id === id; })[0]; }
        function scopeKey(r) { return T.scopeBy ? r[T.scopeBy] : ''; }
        function cmp(a, b) { return (a.sort - b.sort) || String(a.created_at).localeCompare(String(b.created_at)); }
        function scopeList(r) { var k = scopeKey(r); return (S.data || []).filter(function (x) { return scopeKey(x) === k; }).sort(cmp); }
        function sortedAll() {
            var l = (S.data || []).slice().sort(cmp);
            if (T.scopeBy) l.sort(function (a, b) { return (CATS.indexOf(a.category) - CATS.indexOf(b.category)) || cmp(a, b); });
            return l;
        }
        function passes(r, f) {
            if (f === 'visible' && !r.published) return false;
            if (f === 'hidden' && r.published) return false;
            if (f === 'home' && !r.featured) return false;
            return T.match(r, f);
        }
        function visible() {
            var words = S.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
            return sortedAll().filter(function (r) {
                if (!passes(r, S.filter)) return false;
                if (!words.length) return true;
                var t = T.searchText(r).toLowerCase(); return words.every(function (w) { return t.indexOf(w) !== -1; });
            });
        }
        function canReorder() { return !S.query.trim() && (T.scopeBy ? !!CAT_LABEL[S.filter] : S.filter === 'all'); }
        function inUse(url) { return (S.data || []).some(function (r) { return T.images(r).indexOf(url) !== -1; }); }
        function nextSort(row) { var l = (S.data || []).filter(function (x) { return scopeKey(x) === (T.scopeBy ? row[T.scopeBy] : ''); }); return l.reduce(function (m, x) { return Math.max(m, x.sort); }, -1) + 1; }

        /* ----- loading ----- */
        function load() {
            return sb.from(T.table).select('*').order('sort', { ascending: true }).limit(2000).then(function (res) {
                if (res.error) { S.error = setupError(res.error) ? 'setup' : res.error.message; if (!S.data) S.data = []; }
                else { S.error = null; S.data = res.data || []; S.loadedAt = Date.now(); }
                render(); return S.data;
            });
        }
        function ensure() { return S.data ? Promise.resolve(S.data) : load(); }

        /* ----- skeleton ----- */
        view.mount = function (root) {
            view.root = root;
            var addBtn = A.btn(T.add, 'btn--solid', function () { openForm(null); }, 'plus');
            root.appendChild(A.head(T.title, T.hint, [A.link('View on site', T.page, 'ext'), addBtn]));
            ui.h2 = $('h2', root); ui.count = el('span', 'cx-count'); ui.h2.appendChild(document.createTextNode(' ')); ui.h2.appendChild(ui.count);

            var bar = el('div', 'cx-toolbar');
            var sw = el('div', 'adm-searchbox'); sw.appendChild(icon('search'));
            ui.search = el('input'); ui.search.type = 'search'; ui.search.placeholder = 'Search ' + T.title.toLowerCase() + '…'; ui.search.setAttribute('aria-label', 'Search ' + T.title.toLowerCase()); ui.search.autocomplete = 'off';
            ui.search.addEventListener('input', function () { S.query = ui.search.value; render(); });
            sw.appendChild(ui.search); bar.appendChild(sw);
            var right = el('div', 'cx-toolbar-r');
            if (!T.listOnly) {
                ui.lay = el('div', 'adm-seg'); ui.lay.setAttribute('role', 'group'); ui.lay.setAttribute('aria-label', 'Layout');
                [['grid', 'Grid view', 'grid'], ['list', 'List view', 'list']].forEach(function (x) {
                    var b = A.iconBtn(x[2], x[1], '', function () { S.layout = x[0]; lsSet('adm-layout', x[0]); render(); }); b.dataset.layout = x[0]; ui.lay.appendChild(b);
                });
                right.appendChild(ui.lay);
            }
            ui.selBtn = A.btn('Select', '', function () { S.select = !S.select; S.picked = {}; render(); }, 'check'); right.appendChild(ui.selBtn);
            bar.appendChild(right); root.appendChild(bar);
            ui.chips = el('div', 'adm-chips'); root.appendChild(ui.chips);
            ui.bulk = el('div', 'adm-bulk adm-hidden'); root.appendChild(ui.bulk);
            ui.note = el('p', 'cx-reorder-note'); root.appendChild(ui.note);
            ui.list = el('div'); root.appendChild(ui.list);

            if (T.id === 'gallery') {   // drop pictures anywhere on the Gallery page to add them
                root.addEventListener('dragover', function (e) { if (!S.dragId && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault(); });
                root.addEventListener('drop', function (e) {
                    var files = imageFiles(e.dataTransfer && e.dataTransfer.files);
                    if (files.length && !S.dragId) { e.preventDefault(); openBulkAdd(files); }
                });
            }
        };
        view.reset = function () { S.data = null; S.error = null; S.filter = 'all'; S.query = ''; S.select = false; S.picked = {}; };
        view.focusSearch = function () { if (ui.search) { ui.search.focus(); ui.search.select(); } };
        view.add = function () { openForm(null); };
        view.show = function (params) {
            if (params.filter) { S.filter = params.filter; S.query = ''; if (ui.search) ui.search.value = ''; }
            if (S.data) { render(); if (Date.now() - S.loadedAt > 20000) load(); } else { ui.list.textContent = ''; ui.list.appendChild(el('div', 'adm-empty', 'Loading…')); load(); }
            if (params.add || params.edit) ensure().then(function () {
                if (params.add) openForm(null);
                else { var r = byId(params.edit); if (r) openForm(r); }
            });
        };

        /* ----- render ----- */
        function render() {
            if (!view.root || !ui.list) return;
            var all = S.data || [], hidden = all.filter(function (r) { return !r.published; }).length;
            ui.count.textContent = all.length + (hidden ? ' · ' + hidden + ' hidden' : '');
            // filter chips with counts
            ui.chips.textContent = '';
            T.filters.forEach(function (f) {
                if (f[0] === 'home' && !T.home) return;
                var n = all.filter(function (r) { return passes(r, f[0]); }).length;
                if (n === 0 && S.filter !== f[0] && ['hidden', 'nopic', 'noalt'].indexOf(f[0]) !== -1) return;
                var c = el('button', 'adm-pill' + (S.filter === f[0] ? ' active' : '')); c.type = 'button'; c.appendChild(el('span', '', f[1])); c.appendChild(el('b', '', String(n)));
                c.addEventListener('click', function () { S.filter = f[0]; render(); }); ui.chips.appendChild(c);
            });
            if (ui.lay) $$('button', ui.lay).forEach(function (b) { b.classList.toggle('active', b.dataset.layout === layout()); b.setAttribute('aria-pressed', b.dataset.layout === layout() ? 'true' : 'false'); });
            ui.selBtn.classList.toggle('btn--solid', S.select);
            renderBulk();
            ui.note.textContent = all.length > 1 ? (canReorder() ? 'Drag the handle, or use the arrows, to change the order on your site.' : (T.scopeBy ? 'Choose a category to change the order.' : 'Clear the search and filters to change the order.')) : '';

            var list = ui.list; list.textContent = '';
            if (S.error === 'setup') { list.appendChild(setupCard()); return; }
            if (S.error) list.appendChild(el('div', 'adm-error-box', 'Could not load: ' + S.error));
            var items = visible();
            if (!items.length) {
                var e = el('div', 'adm-empty');
                if (all.length) { e.appendChild(el('p', '', 'Nothing matches your search or filter.')); var cl = el('button', 'adm-pill', 'Clear filters'); cl.type = 'button'; cl.addEventListener('click', function () { S.filter = 'all'; S.query = ''; ui.search.value = ''; render(); }); e.appendChild(cl); }
                else { e.appendChild(icon(T.icon, 'big')); e.appendChild(el('p', '', 'No ' + T.title.toLowerCase() + ' yet.')); e.appendChild(A.btn(T.add, 'btn--solid', function () { openForm(null); }, 'plus')); }
                list.appendChild(e); return;
            }
            var wrap = el('div', layout() === 'grid' ? 'cx-grid' + (T.fit ? ' fit-' + T.fit : '') : 'cx-rows');
            var reorder = canReorder();
            items.forEach(function (r) { wrap.appendChild(itemEl(r, reorder)); });
            list.appendChild(wrap);
        }
        function setupCard() {
            var c = el('div', 'adm-setup'); c.appendChild(icon('info', 'big'));
            c.appendChild(el('h3', '', 'One-time setup needed'));
            c.appendChild(el('p', '', 'The ' + T.title.toLowerCase() + ' table does not exist in your database yet. Open the Supabase SQL editor, paste the contents of supabase/extras.sql (and supabase/seed-gallery.sql for the pictures already on your site), and run them. Then reload this page.'));
            var a = el('a', 'btn btn--sm btn--solid', 'Open Supabase SQL editor'); a.href = 'https://supabase.com/dashboard/project/nqhnbxsamfyfjgmlufcs/sql/new'; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a);
            return c;
        }

        function itemEl(r, reorder) {
            var grid = layout() === 'grid';
            var it = el('div', 'cx-item' + (grid ? ' card' : ' row') + (r.published ? '' : ' is-off') + (S.picked[r.id] ? ' picked' : '')); it.dataset.id = r.id;
            if (S.select) {
                var c = el('input'); c.type = 'checkbox'; c.className = 'adm-check cx-sel'; c.checked = !!S.picked[r.id]; c.setAttribute('aria-label', 'Select ' + T.name(r));
                c.addEventListener('click', function (e) { e.stopPropagation(); S.picked[r.id] = c.checked; it.classList.toggle('picked', c.checked); renderBulk(); });
                it.appendChild(c);
            }
            if (reorder && !S.select) { var g = el('span', 'cx-grip', ''); g.appendChild(icon('grip')); g.title = 'Drag to reorder'; it.appendChild(g); }
            var src = T.thumb(r);
            if (src || !T.listOnly) {
                var th = el('div', 'cx-thumb' + (T.id === 'videos' && r.orient === 'portrait' ? ' tall' : ''));
                if (src) { var im = el('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; im.draggable = false; th.appendChild(im); } else th.appendChild(icon(T.icon));
                if (grid && !r.published) th.appendChild(el('span', 'cx-flag', 'Hidden'));
                it.appendChild(th);
            }
            var main = el('div', 'cx-main'); main.appendChild(el('strong', '', T.name(r)));
            var meta = el('div', 'cx-meta'); T.meta(r).forEach(function (m) { meta.appendChild(el('span', m === 'no description' ? 'cx-warn' : '', m)); });
            if (r.featured) meta.appendChild(el('span', 'cx-badge', T.first ? 'First' : 'Home')); if (!r.published && !grid) meta.appendChild(el('span', 'cx-badge off', 'Hidden'));
            main.appendChild(meta);
            if (T.quote) main.appendChild(el('p', 'cx-quote', T.quote(r)));
            it.appendChild(main);

            var act = el('div', 'cx-actions');
            function ib(name, label, fn, cls) { var b = A.iconBtn(name, label, cls, function (e) { e.stopPropagation(); fn(); }); act.appendChild(b); return b; }
            if (reorder && !S.select) { ib('up', 'Move earlier', function () { move(r.id, -1); }); ib('down', 'Move later', function () { move(r.id, 1); }); }
            if (T.home) { var st = ib('star', T.first ? (r.featured ? 'Remove the star' : 'Show first on the home page') : r.featured ? 'Remove from the home page' : 'Show on the home page', function () { patchRows([r], { featured: !r.featured }, T.first ? (r.featured ? 'Star removed' : 'Now shown first on the home page') : r.featured ? 'Removed from the home page' : 'Added to the home page'); }, r.featured ? 'on' : ''); st.setAttribute('aria-pressed', r.featured ? 'true' : 'false'); }
            var vis = ib(r.published ? 'eye' : 'eyeoff', r.published ? 'Visible: click to hide' : 'Hidden: click to show', function () { patchRows([r], { published: !r.published }, r.published ? 'Hidden from the site' : 'Now visible on the site'); }, r.published ? '' : 'off'); vis.setAttribute('aria-pressed', r.published ? 'true' : 'false');
            ib('edit', 'Edit', function () { openForm(r); });
            ib('copy', 'Duplicate', function () { duplicate(r); });
            ib('trash', 'Delete', function () { removeRows([r]); }, 'danger');
            it.appendChild(act);

            it.addEventListener('click', function (e) { if (e.target.closest('.cx-actions, .cx-sel')) return; if (S.select) { S.picked[r.id] = !S.picked[r.id]; render(); } else openForm(r); });

            if (reorder && !S.select) {
                it.draggable = true;
                it.addEventListener('dragstart', function (e) { S.dragId = r.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', r.id); } catch (x) {} it.classList.add('dragging'); });
                it.addEventListener('dragend', function () { S.dragId = null; $$('.dragging, .drop-before, .drop-after', ui.list).forEach(function (n) { n.classList.remove('dragging', 'drop-before', 'drop-after'); }); });
                it.addEventListener('dragover', function (e) {
                    if (!S.dragId || S.dragId === r.id) return;
                    var d = byId(S.dragId); if (!d || scopeKey(d) !== scopeKey(r)) return;
                    e.preventDefault(); var rc = it.getBoundingClientRect();
                    var before = grid ? e.clientX < rc.left + rc.width / 2 : e.clientY < rc.top + rc.height / 2;
                    it.classList.toggle('drop-before', before); it.classList.toggle('drop-after', !before);
                });
                it.addEventListener('dragleave', function () { it.classList.remove('drop-before', 'drop-after'); });
                it.addEventListener('drop', function (e) {
                    if (!S.dragId) return; e.preventDefault();
                    var before = it.classList.contains('drop-before'); it.classList.remove('drop-before', 'drop-after');
                    moveTo(S.dragId, r.id, before);
                });
            }
            return it;
        }

        function pickedRows() { return Object.keys(S.picked).filter(function (k) { return S.picked[k]; }).map(byId).filter(Boolean); }
        function renderBulk() {
            var bar = ui.bulk; bar.classList.toggle('adm-hidden', !S.select); bar.textContent = '';
            if (!S.select) return;
            var rows = pickedRows(), n = rows.length;
            bar.appendChild(el('span', 'n', n + ' selected'));
            bar.appendChild(A.btn('Select all shown', 'btn--ghost', function () { visible().forEach(function (r) { S.picked[r.id] = true; }); render(); }));
            var show = A.btn('Show', '', function () { patchRows(rows, { published: true }, n + ' now visible'); }, 'eye'); show.disabled = !n; bar.appendChild(show);
            var hide = A.btn('Hide', '', function () { patchRows(rows, { published: false }, n + ' hidden'); }, 'eyeoff'); hide.disabled = !n; bar.appendChild(hide);
            if (T.home) {
                var on = A.btn(T.first ? 'Add star' : 'Add to home', '', function () { patchRows(rows, { featured: true }, n + (T.first ? ' starred' : ' added to the home page')); }, 'star'); on.disabled = !n; bar.appendChild(on);
                var off = A.btn(T.first ? 'Remove star' : 'Remove from home', '', function () { patchRows(rows, { featured: false }, n + (T.first ? ' no longer starred' : ' removed from the home page')); }); off.disabled = !n; bar.appendChild(off);
            }
            var del = A.btn('Delete', 'adm-danger-btn', function () { removeRows(rows); }, 'trash'); del.disabled = !n; bar.appendChild(del);
            bar.appendChild(A.btn('Done', 'btn--ghost', function () { S.select = false; S.picked = {}; render(); }));
        }

        /* ----- changes to existing rows ----- */
        function restore(rows, prev) {
            rows.forEach(function (r, i) { Object.keys(prev[i]).forEach(function (k) { r[k] = prev[i][k]; }); });
        }
        function patchRows(rows, values, okMsg) {
            if (!rows.length) return;
            var prev = rows.map(function (r) { var o = {}; Object.keys(values).forEach(function (k) { o[k] = r[k]; }); return o; });
            rows.forEach(function (r) { Object.keys(values).forEach(function (k) { r[k] = values[k]; }); }); render();
            sb.from(T.table).update(values).in('id', rows.map(function (r) { return r.id; })).then(function (res) {
                if (res.error) { restore(rows, prev); render(); toast('Could not save', { error: true }); return; }
                toast(okMsg || 'Saved', { undo: function () {
                    restore(rows, prev); render();
                    Promise.all(rows.map(function (r, i) { return sb.from(T.table).update(prev[i]).eq('id', r.id); })).then(function (rs) { if (rs.some(function (x) { return x.error; })) { toast('Could not undo', { error: true }); load(); } });
                } });
            });
        }
        function persistSort(rows) {
            return Promise.all(rows.map(function (x) { return sb.from(T.table).update({ sort: x.sort }).eq('id', x.id); })).then(function (rs) {
                if (rs.some(function (r) { return r.error; })) { toast('Could not reorder', { error: true }); load(); } else toast('Order saved');
            });
        }
        function renumber(list) { var ch = []; list.forEach(function (x, k) { if (x.sort !== k) { x.sort = k; ch.push(x); } }); return ch; }
        function move(id, dir) {
            var r = byId(id); if (!r) return; var l = scopeList(r), i = l.indexOf(r), j = i + dir;
            if (j < 0 || j >= l.length) return;
            var t = l[i]; l[i] = l[j]; l[j] = t; var ch = renumber(l); render(); persistSort(ch);
        }
        function moveTo(id, targetId, before) {
            var r = byId(id), t = byId(targetId); if (!r || !t || r === t) return;
            var l = scopeList(r).filter(function (x) { return x !== r; }), ti = l.indexOf(t); l.splice(before ? ti : ti + 1, 0, r);
            var ch = renumber(l); render(); if (ch.length) persistSort(ch);
        }
        function removeRows(rows) {
            if (!rows.length) return;
            var one = rows.length === 1;
            A.confirm({ title: one ? 'Delete “' + T.name(rows[0]) + '”?' : 'Delete ' + rows.length + ' ' + T.title.toLowerCase() + '?', body: 'It is removed from your site and cannot be recovered. To keep it for later, hide it instead.', ok: 'Delete', danger: true }).then(function (ok) {
                if (!ok) return;
                var ids = rows.map(function (r) { return r.id; });
                sb.from(T.table).delete().in('id', ids).then(function (res) {
                    if (res.error) { toast('Could not delete', { error: true }); return; }
                    S.data = S.data.filter(function (x) { return ids.indexOf(x.id) === -1; }); S.picked = {};
                    var urls = []; rows.forEach(function (r) { T.images(r).forEach(function (u) { if (u && urls.indexOf(u) === -1) urls.push(u); }); });
                    removeStored(urls.filter(function (u) { return !inUse(u); }));
                    render(); toast(one ? 'Deleted' : rows.length + ' deleted');
                });
            });
        }
        function duplicate(r) {
            var copy = {}; Object.keys(r).forEach(function (k) { if (['id', 'created_at', 'updated_at'].indexOf(k) === -1) copy[k] = r[k]; });
            var key = T.id === 'videos' || T.id === 'gallery' ? 'title' : 'name', lim = T.id === 'videos' ? 120 : (T.id === 'testimonials' ? 80 : 100);
            copy[key] = (copy[key] + ' (copy)').slice(0, lim); copy.published = false; if (T.home) copy.featured = false; copy.sort = nextSort(copy);
            sb.from(T.table).insert(copy).select().single().then(function (res) {
                if (res.error) { toast('Could not duplicate', { error: true }); return; }
                S.data.push(res.data); render(); toast('Duplicated. The copy is hidden until you show it.');
            });
        }

        /* ----- add / edit form ----- */
        function openForm(item, opts) {
            opts = opts || {};
            if (T.id === 'gallery' && !item) { openBulkAdd(opts.files); return; }
            if (!S.data) { ensure().then(function () { openForm(item, opts); }); return; }
            var editing = !!(item && item.id), r = Object.assign({}, T.blank, item || opts.prefill || {});
            var F = FORMS[T.id](r, editing);
            var box = el('form', 'cx-form'); box.noValidate = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
            var hd = el('div', 'cx-form-head'); hd.appendChild(el('h2', '', (editing ? 'Edit ' : 'Add ') + T.noun));
            hd.appendChild(A.iconBtn('x', 'Close', '', function () { rec.request(); })); box.appendChild(hd);
            F.nodes.forEach(function (n) { box.appendChild(n); });
            var err = el('p', 'adm-error'); err.setAttribute('role', 'alert'); box.appendChild(err);
            function showError(m) { err.textContent = m || ''; }
            var foot = el('div', 'cx-buttons');
            if (editing && r.updated_at) foot.appendChild(el('small', 'cx-last', 'Last edited ' + A.ago(r.updated_at)));
            var cancel = A.btn('Cancel', '', function () { rec.request(); });
            var again = !editing ? A.btn('Save and add another', '', null) : null; if (again) again.type = 'submit';
            var save = A.btn(editing ? 'Save changes' : 'Add to site', 'btn--solid', null); save.type = 'submit';
            foot.appendChild(cancel); if (again) foot.appendChild(again); foot.appendChild(save); box.appendChild(foot);

            function values() { return $$('input, textarea, select', box).filter(function (i) { return i.type !== 'file'; }).map(function (i) { return i.type === 'checkbox' ? (i.checked ? '1' : '0') : i.value; }).join('\u0001'); }
            var snap = values();
            function dirty() { return values() !== snap || F.pics.some(function (p) { return p.p.dirty(); }); }
            function dispose() { F.pics.forEach(function (p) { p.p.dispose(); }); document.removeEventListener('paste', onPaste); }
            function onPaste(e) { var fs = imageFiles(e.clipboardData && e.clipboardData.files); if (fs.length && F.pics[0]) { e.preventDefault(); F.pics[0].p.take(fs[0]); } }
            var rec = A.overlay(box, {
                cls: 'adm-overlay--form',
                onRequestClose: function () {
                    if (busy) return;
                    if (!dirty()) { dispose(); rec.close(); return; }
                    A.confirm({ title: 'Discard your changes?', body: 'You have unsaved changes in this form.', ok: 'Discard', cancel: 'Keep editing', danger: true }).then(function (ok) { if (ok) { dispose(); rec.close(); } });
                }
            });
            document.addEventListener('paste', onPaste);
            box.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save.click(); } });

            var submitter = null;
            [save, again].forEach(function (b) { if (b) b.addEventListener('click', function () { submitter = b; }); });
            box.addEventListener('submit', function (e) {
                e.preventDefault(); if (busy) return;
                var addAnother = submitter === again && !!again; submitter = null;
                var res = F.read(); if (res.problem) { showError(res.problem); return; }
                var row = res.row, oldUrls = [], uploaded = [], step = Promise.resolve();
                showError(''); busy = true; save.disabled = true; if (again) again.disabled = true; save.lastChild.textContent = 'Saving…';
                F.pics.forEach(function (pc) {
                    var stt = pc.p.state;
                    if (stt.blobs) {
                        pc.fields.forEach(function (k) { if (r[k]) oldUrls.push(r[k]); });
                        stt.blobs.forEach(function (blob, i) { step = step.then(function () { return upload(pc.folder, blob).then(function (u) { uploaded.push(u); row[pc.fields[i]] = u; }); }); });
                        if (pc.dims) { row.width = stt.blobs[1].__w; row.height = stt.blobs[1].__h; }
                    } else if (stt.cleared) { pc.fields.forEach(function (k) { if (r[k]) oldUrls.push(r[k]); row[k] = null; }); }
                });
                step.then(function () {
                    if (editing) {
                        if (T.scopeBy && row[T.scopeBy] !== r[T.scopeBy]) row.sort = nextSort(row);   // moved to another category: go to its end
                        return sb.from(T.table).update(row).eq('id', r.id).select().single();
                    }
                    row.sort = nextSort(row); return sb.from(T.table).insert(row).select().single();
                }).then(function (res2) {
                    if (res2.error) throw new Error(/check constraint/.test(res2.error.message) ? 'One of the fields is too long or not valid.' : 'Could not save: ' + res2.error.message);
                    var saved = res2.data;
                    if (editing) S.data = S.data.map(function (y) { return y.id === saved.id ? saved : y; }); else S.data = S.data.concat([saved]);
                    removeStored(oldUrls.filter(function (u) { return uploaded.indexOf(u) === -1 && !inUse(u); }));
                    dispose(); busy = false; rec.close(); render();
                    toast(editing ? 'Changes saved' : 'Added to the site');
                    if (opts.onSaved) opts.onSaved(saved);
                    if (addAnother) openForm(null);
                }).catch(function (e2) {
                    removeStored(uploaded); busy = false; save.disabled = false; if (again) again.disabled = false; save.lastChild.textContent = editing ? 'Save changes' : 'Add to site';
                    showError(e2.message || 'Something went wrong.');
                });
            });
            if (F.focus) setTimeout(function () { F.focus.focus(); }, 30);
        }

        /* ----- gallery: add many pictures at once ----- */
        function openBulkAdd(initialFiles) {
            if (!S.data) { ensure().then(function () { openBulkAdd(initialFiles); }); return; }
            var staged = [], working = false;
            var box = el('div', 'cx-form cx-form--wide'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
            var hd = el('div', 'cx-form-head'); hd.appendChild(el('h2', '', 'Add pictures')); hd.appendChild(A.iconBtn('x', 'Close', '', function () { rec.request(); })); box.appendChild(hd);
            var cat = select('b-cat', CATS.map(function (k) { return [k, CAT_LABEL[k]]; }), CAT_LABEL[S.filter] ? S.filter : 'graphic');
            box.appendChild(field('Category', cat, 'All the pictures below are added to this category. You can change a picture’s category later.'));
            var zone = el('div', 'cx-drop cx-drop--multi'); zone.tabIndex = 0; zone.setAttribute('role', 'button');
            var hint = el('span', 'cx-drop-hint'); hint.appendChild(icon('upload')); hint.appendChild(el('span', '', 'Drop pictures here, click to choose, or paste with Ctrl V')); zone.appendChild(hint);
            var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.multiple = true; file.hidden = true;
            box.appendChild(zone); box.appendChild(file);
            var listEl = el('div', 'cx-stage'); box.appendChild(listEl);
            var err = el('p', 'adm-error'); err.setAttribute('role', 'alert'); box.appendChild(err);
            var foot = el('div', 'cx-buttons'); var prog = el('small', 'cx-last', ''); foot.appendChild(prog);
            var cancel = A.btn('Cancel', '', function () { rec.request(); }); var go = A.btn('Upload', 'btn--solid', upAll, 'upload'); go.disabled = true;
            foot.appendChild(cancel); foot.appendChild(go); box.appendChild(foot);
            function cleanup() { staged.forEach(function (s) { URL.revokeObjectURL(s.url); }); document.removeEventListener('paste', onPaste); }
            function onPaste(e) { var fs = imageFiles(e.clipboardData && e.clipboardData.files); if (fs.length) { e.preventDefault(); add(fs); } }
            var rec = A.overlay(box, { cls: 'adm-overlay--form', onRequestClose: function () {
                if (working) return;
                if (!staged.length) { cleanup(); rec.close(); return; }
                A.confirm({ title: 'Discard these pictures?', body: staged.length + ' picture' + (staged.length > 1 ? 's are' : ' is') + ' waiting to be uploaded.', ok: 'Discard', cancel: 'Keep editing', danger: true }).then(function (ok) { if (ok) { cleanup(); rec.close(); } });
            } });
            document.addEventListener('paste', onPaste);

            function existing() { return (S.data || []).filter(function (x) { return x.category === cat.value; }).length; }
            function autoFill() {
                staged.forEach(function (s, i) {
                    var n = String(existing() + i + 1).padStart(2, '0');
                    if (s.autoTitle) s.title = CAT_TITLE[cat.value] + ' ' + n;
                    if (s.autoAlt) s.alt = CAT_ALT[cat.value] + ' ' + n;
                    if (s.autoWide) s.wide = CAT_WIDE[cat.value] || s.ratio > 1.6;
                });
            }
            function draw() {
                listEl.textContent = '';
                staged.forEach(function (s, i) {
                    var row = el('div', 'cx-stage-row' + (s.error ? ' bad' : ''));
                    var th = el('div', 'cx-thumb'); var im = el('img'); im.src = s.url; im.alt = ''; th.appendChild(im); row.appendChild(th);
                    var f = el('div', 'cx-stage-f');
                    var t = text('', s.title, 100); t.setAttribute('aria-label', 'Title'); t.placeholder = 'Title'; t.addEventListener('input', function () { s.title = t.value; s.autoTitle = false; });
                    var a = text('', s.alt, 200); a.setAttribute('aria-label', 'Picture description'); a.placeholder = 'Picture description'; a.addEventListener('input', function () { s.alt = a.value; s.autoAlt = false; });
                    f.appendChild(t); f.appendChild(a);
                    var w = el('label', 'cx-check'); var wc = el('input'); wc.type = 'checkbox'; wc.checked = s.wide; wc.addEventListener('change', function () { s.wide = wc.checked; s.autoWide = false; }); w.appendChild(wc); w.appendChild(el('span', '', 'Wide card')); f.appendChild(w);
                    if (s.error) f.appendChild(el('small', 'cx-note cx-err', s.error));
                    row.appendChild(f);
                    row.appendChild(A.iconBtn('x', 'Remove', '', function () { URL.revokeObjectURL(s.url); staged.splice(i, 1); autoFill(); draw(); }));
                    listEl.appendChild(row);
                });
                go.disabled = !staged.length || working; go.lastChild.textContent = staged.length ? 'Upload ' + plural(staged.length, 'picture') : 'Upload';
            }
            function add(files) {
                imageFiles(files).forEach(function (f) {
                    var s = { file: f, url: URL.createObjectURL(f), title: '', alt: '', wide: false, ratio: 1, autoTitle: true, autoAlt: true, autoWide: true, error: '' };
                    staged.push(s);
                    loadImage(f).then(function (im) { s.ratio = im.naturalWidth / im.naturalHeight; autoFill(); draw(); }).catch(function () { s.error = 'This file cannot be read as a picture.'; draw(); });
                });
                autoFill(); draw();
            }
            cat.addEventListener('change', function () { autoFill(); draw(); });
            zone.addEventListener('click', function () { file.click(); }); zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
            file.addEventListener('change', function () { add(file.files); file.value = ''; });
            ['dragenter', 'dragover'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('over'); }); });
            ['dragleave', 'drop'].forEach(function (ev) { zone.addEventListener(ev, function () { zone.classList.remove('over'); }); });
            zone.addEventListener('drop', function (e) { e.preventDefault(); add(e.dataTransfer.files); });

            function upOne(s, sortVal) {
                var urls = [];
                return loadImage(s.file).then(function (im) { return Promise.all([shrink(im, 1600), shrink(im, 900), shrink(im, 480)]); }).then(function (bl) {
                    return upload('gallery', bl[0]).then(function (a) { urls.push(a); return upload('gallery', bl[1]); }).then(function (b) { urls.push(b); return upload('gallery', bl[2]); }).then(function (c) {
                        urls.push(c);
                        return sb.from(T.table).insert({ category: cat.value, title: s.title.trim() || 'Untitled', alt: s.alt.trim(), image_url: urls[0], image_md_url: urls[1], image_sm_url: urls[2], width: bl[1].__w, height: bl[1].__h, wide: s.wide, published: true, sort: sortVal }).select().single();
                    });
                }).then(function (res) { if (res.error) throw new Error(res.error.message); S.data.push(res.data); }).catch(function (e) { removeStored(urls); throw e; });
            }
            function upAll() {
                if (working || !staged.length) return;
                working = true; err.textContent = ''; go.disabled = true; cancel.disabled = true;
                var total = staged.length, done = 0, failed = 0, base = nextSort({ category: cat.value }), queue = staged.slice(), p = Promise.resolve();
                queue.forEach(function (s, i) {
                    p = p.then(function () {
                        prog.textContent = 'Uploading ' + (done + failed + 1) + ' of ' + total + '…';
                        return upOne(s, base + i).then(function () { done++; URL.revokeObjectURL(s.url); staged.splice(staged.indexOf(s), 1); }, function (e) { failed++; s.error = e.message || 'Upload failed'; });
                    });
                });
                p.then(function () {
                    working = false; cancel.disabled = false; render(); prog.textContent = '';
                    if (!failed) { cleanup(); rec.close(); toast(plural(done, 'picture') + ' added to the gallery'); }
                    else { err.textContent = done + ' uploaded, ' + failed + ' failed. The ones that failed are still listed so you can try again.'; draw(); }
                });
            }
            draw();
            if (initialFiles && initialFiles.length) add(initialFiles);
        }

        controllers[T.id] = { openForm: openForm, ensure: ensure };
        A.register(view);
        window.addEventListener('adm:ready', function () { if (!S.data) ensure(); });   // so the search box can find your content right away
        A.addCommands(function () { return [{ label: T.add, group: 'Actions', icon: 'plus', run: function () { A.go(T.id, { add: true }); } }]; });
        A.addSearch(function (words) {
            return (S.data || []).filter(function (r) { var t = T.searchText(r).toLowerCase(); return words.every(function (w) { return t.indexOf(w) !== -1; }); }).slice(0, 5)
                .map(function (r) { return { label: T.name(r), group: T.title, icon: T.icon, hint: 'Edit', run: function () { A.go(T.id, { edit: r.id }); } }; });
        });
        return view;
    }

    Object.keys(TYPES).forEach(function (k) { makeView(TYPES[k]); });
    // lets other sections open a form (the Inbox adds testimonials this way)
    A.openItemForm = function (typeId, item, opts) { var c = controllers[typeId]; if (c) c.openForm(item, opts); };
})();
