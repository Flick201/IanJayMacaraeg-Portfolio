/* Videos and web projects manager (admin.html).
   Reads and writes the `videos` and `web_projects` tables and uploads pictures to the public `portfolio` bucket.
   Row Level Security decides who may change anything: only accounts listed in the `admins` table. */
(function () {
    'use strict';
    var A = window.__adm;
    if (!A) return;
    var sb = A.sb, el = A.el, $ = A.$, $$ = A.$$;
    function toast(m) { (A.toast || function () {})(m); }

    var BUCKET = 'portfolio';
    var view = $('#content-view');
    var data = { videos: null, projects: null };
    var TABS = {
        videos: {
            table: 'videos', title: 'Videos', noun: 'video', add: 'Add a video', page: 'index.html#videos',
            hint: 'YouTube videos shown on the Projects page. Videos marked "Home" also appear in the home page reels.'
        },
        projects: {
            table: 'web_projects', title: 'Web projects', noun: 'project', add: 'Add a project', page: 'projects.html#web',
            hint: 'Websites and systems shown in Web & Systems. Projects marked "Home" also appear on the home page.'
        }
    };
    var current = null, tab = null, confirmId = null, confirmTimer = null, busy = false;

    /* ---------- helpers ---------- */
    function ytId(u) { var m = String(u || '').match(/(?:youtu\.be\/|shorts\/|[?&]v=|embed\/)([\w-]{6,})/); return m ? m[1] : ''; }
    function thumbOf(tabName, r) {
        if (tabName === 'videos') return r.thumb_url || (ytId(r.youtube_url) ? 'https://i.ytimg.com/vi/' + ytId(r.youtube_url) + '/hqdefault.jpg' : '');
        return r.image_sm_url || r.image_url || '';
    }
    function storedPath(url) { var m = String(url || '').match(/\/storage\/v1\/object\/public\/portfolio\/(.+)$/); return m ? decodeURIComponent(m[1]) : null; }
    function removeStored(urls) {
        var paths = urls.map(storedPath).filter(Boolean);
        if (paths.length) sb.storage.from(BUCKET).remove(paths).then(function () {}, function () {});
    }
    function sortedList(t) { return (data[t] || []).slice().sort(function (a, b) { return a.sort - b.sort; }); }

    /* ---------- loading ---------- */
    function load(t) {
        return sb.from(TABS[t].table).select('*').order('sort', { ascending: true }).then(function (res) {
            if (res.error) { toast('Could not load ' + TABS[t].title.toLowerCase()); return; }
            data[t] = res.data || [];
            if (tab === t) render();
        });
    }
    window.addEventListener('adm:tab', function (e) {
        tab = TABS[e.detail] ? e.detail : null;
        confirmId = null;
        if (!tab) return;
        if (data[tab]) render(); else { view.textContent = ''; view.appendChild(el('div', 'adm-empty', 'Loading…')); load(tab); }
    });
    window.addEventListener('adm:signout', function () { data = { videos: null, projects: null }; view.textContent = ''; closeForm(); });

    /* ---------- list ---------- */
    function render() {
        var cfg = TABS[tab], list = sortedList(tab);
        view.textContent = '';
        var wrap = el('div', 'cx');
        var head = el('div', 'cx-head');
        var hl = el('div');
        hl.appendChild(el('h2', '', cfg.title + ' '));
        hl.firstChild.appendChild(el('span', 'cx-count', String(list.length)));
        hl.appendChild(el('p', 'cx-hint', cfg.hint + ' Changes show on the live site within seconds.'));
        head.appendChild(hl);
        var tools = el('div', 'cx-tools');
        var viewLink = el('a', 'btn btn--sm', 'View on site'); viewLink.href = cfg.page; viewLink.target = '_blank'; viewLink.rel = 'noopener';
        var add = el('button', 'btn btn--solid btn--sm', cfg.add); add.type = 'button';
        add.addEventListener('click', function () { openForm(null); });
        tools.appendChild(viewLink); tools.appendChild(add);
        head.appendChild(tools);
        wrap.appendChild(head);

        if (!list.length) wrap.appendChild(el('div', 'adm-empty', 'Nothing here yet. Use "' + cfg.add + '".'));
        var rows = el('div', 'cx-rows');
        list.forEach(function (r, i) { rows.appendChild(row(r, i, list.length)); });
        wrap.appendChild(rows);
        view.appendChild(wrap);
    }

    function row(r, i, n) {
        var isVideo = tab === 'videos';
        var d = el('div', 'cx-row' + (r.published ? '' : ' is-off'));
        var src = thumbOf(tab, r);
        var th = el('div', 'cx-thumb' + (isVideo && r.orient === 'portrait' ? ' tall' : ''));
        if (src) { var im = el('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; th.appendChild(im); }
        d.appendChild(th);

        var main = el('div', 'cx-main');
        main.appendChild(el('strong', '', isVideo ? r.title : r.name));
        var meta = el('div', 'cx-meta');
        if (isVideo) meta.appendChild(el('span', '', r.orient === 'portrait' ? 'Portrait reel' : 'Landscape'));
        else { meta.appendChild(el('span', '', r.kind === 'system' ? 'Management system' : 'Website / template')); if (r.niche) meta.appendChild(el('span', '', r.niche)); }
        if (r.featured) meta.appendChild(el('span', 'cx-badge', 'Home'));
        if (!r.published) meta.appendChild(el('span', 'cx-badge off', 'Hidden'));
        main.appendChild(meta);
        d.appendChild(main);

        var act = el('div', 'cx-actions');
        var up = el('button', 'adm-chip', '↑'); up.type = 'button'; up.title = 'Move up'; up.setAttribute('aria-label', 'Move up'); up.disabled = i === 0;
        var dn = el('button', 'adm-chip', '↓'); dn.type = 'button'; dn.title = 'Move down'; dn.setAttribute('aria-label', 'Move down'); dn.disabled = i === n - 1;
        up.addEventListener('click', function () { move(r.id, -1); });
        dn.addEventListener('click', function () { move(r.id, 1); });
        var edit = el('button', 'adm-chip', 'Edit'); edit.type = 'button'; edit.addEventListener('click', function () { openForm(r); });
        var vis = el('button', 'adm-chip', r.published ? 'Hide' : 'Show'); vis.type = 'button';
        vis.addEventListener('click', function () { patch(r, { published: !r.published }, r.published ? 'Hidden from the site' : 'Visible on the site'); });
        var del = el('button', 'adm-chip danger' + (confirmId === r.id ? ' confirm' : ''), confirmId === r.id ? 'Click again to delete' : 'Delete'); del.type = 'button';
        del.addEventListener('click', function () {
            if (confirmId !== r.id) { confirmId = r.id; render(); clearTimeout(confirmTimer); confirmTimer = setTimeout(function () { confirmId = null; if (tab) render(); }, 4000); return; }
            remove(r);
        });
        [up, dn, edit, vis, del].forEach(function (b) { act.appendChild(b); });
        d.appendChild(act);
        return d;
    }

    /* ---------- changes to existing rows ---------- */
    function patch(r, values, okMsg) {
        var t = tab, prev = {};
        Object.keys(values).forEach(function (k) { prev[k] = r[k]; r[k] = values[k]; });
        render();
        sb.from(TABS[t].table).update(values).eq('id', r.id).then(function (res) {
            if (res.error) { Object.keys(prev).forEach(function (k) { r[k] = prev[k]; }); if (tab === t) render(); toast('Could not save'); }
            else toast(okMsg || 'Saved');
        });
    }
    function move(id, dir) {
        var t = tab, list = sortedList(t), i = list.findIndex(function (x) { return x.id === id; }), j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
        var changes = [];
        list.forEach(function (x, k) { if (x.sort !== k) { x.sort = k; changes.push(x); } });
        render();
        Promise.all(changes.map(function (x) { return sb.from(TABS[t].table).update({ sort: x.sort }).eq('id', x.id); })).then(function (rs) {
            if (rs.some(function (r) { return r.error; })) { toast('Could not reorder'); load(t); } else toast('Order saved');
        });
    }
    function remove(r) {
        var t = tab;
        sb.from(TABS[t].table).delete().eq('id', r.id).then(function (res) {
            if (res.error) { toast('Could not delete'); return; }
            data[t] = data[t].filter(function (x) { return x.id !== r.id; });
            removeStored([r.thumb_url, r.image_url, r.image_sm_url]);
            confirmId = null; if (tab === t) render(); toast('Deleted');
        });
    }

    /* ---------- pictures ---------- */
    function loadImage(file) {
        return new Promise(function (resolve, reject) {
            var url = URL.createObjectURL(file), img = new Image();
            img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('That file is not a picture the browser can read.')); };
            img.src = url;
        });
    }
    // scales a picture down (never up) so that its longest side is `max`, as WebP (JPEG if the browser can't)
    function shrink(img, max) {
        var s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return new Promise(function (resolve) {
            c.toBlob(function (b) {
                if (b && b.type === 'image/webp') resolve(b); else c.toBlob(function (j) { resolve(j); }, 'image/jpeg', 0.85);
            }, 'image/webp', 0.82);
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

    /* ---------- add / edit form ---------- */
    var overlay = null;
    function closeForm() { if (overlay) { overlay.remove(); overlay = null; document.body.style.overflow = ''; } }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay) closeForm(); });

    function field(label, input, note) {
        var f = el('div', 'adm-field'); var l = el('label', '', label); f.appendChild(l); f.appendChild(input);
        if (input.id) l.htmlFor = input.id;
        if (note) f.appendChild(el('small', 'cx-note', note));
        return f;
    }
    function text(id, value, max, ph) { var i = el('input'); i.id = id; i.type = 'text'; i.value = value || ''; i.maxLength = max; if (ph) i.placeholder = ph; i.autocomplete = 'off'; return i; }
    function area(id, value, max) { var t = el('textarea'); t.id = id; t.value = value || ''; t.maxLength = max; t.rows = 3; return t; }
    function select(id, opts, value) { var s = el('select'); s.id = id; opts.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.appendChild(op); }); return s; }
    function check(id, label, on) { var w = el('label', 'cx-check'); var c = el('input'); c.type = 'checkbox'; c.id = id; c.checked = !!on; w.appendChild(c); w.appendChild(el('span', '', label)); return w; }

    function openForm(item) {
        if (overlay) closeForm();
        var isVideo = tab === 'videos', editing = !!item, t = tab;
        var r = item || (isVideo ? { orient: 'portrait', featured: false, published: true } : { kind: 'template', featured: false, published: true });
        var pending = { main: null, sm: null, preview: null };

        overlay = el('div', 'cx-overlay');
        var box = el('form', 'cx-form'); box.noValidate = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        box.appendChild(el('h2', '', (editing ? 'Edit ' : 'Add ') + TABS[t].noun));
        var f = {};

        if (isVideo) {
            f.title = text('f-title', r.title, 120); box.appendChild(field('Title', f.title));
            f.descr = area('f-descr', r.descr, 300); box.appendChild(field('Short description', f.descr, 'Shown under the title.'));
            f.url = text('f-url', r.youtube_url, 300, 'https://www.youtube.com/watch?v=…'); box.appendChild(field('YouTube link', f.url, 'Paste the link from YouTube (watch, youtu.be or Shorts links all work). Unlisted videos work too.'));
            f.orient = select('f-orient', [['portrait', 'Portrait (reel / short)'], ['landscape', 'Landscape (normal video)']], r.orient); box.appendChild(field('Shape', f.orient));
        } else {
            f.name = text('f-name', r.name, 100); box.appendChild(field('Name', f.name));
            f.kind = select('f-kind', [['template', 'Website / template'], ['system', 'Management system']], r.kind); box.appendChild(field('Type', f.kind, 'Systems are listed first, under "Management systems".'));
            f.niche = text('f-niche', r.niche, 80, 'e.g. Restaurant website'); box.appendChild(field('Small label above the name', f.niche));
            f.blurb = area('f-blurb', r.blurb, 400); box.appendChild(field('Description', f.blurb));
            f.chips = text('f-chips', (r.chips || []).join(', '), 400, 'Booking flow, Gallery, Contact form'); box.appendChild(field('Feature chips', f.chips, 'Separate with commas. Up to 8.'));
            f.stack = text('f-stack', r.stack, 80, 'React · TypeScript · Vite'); box.appendChild(field('Tech line (optional)', f.stack));
            f.live = text('f-live', r.live_url, 500, 'https://example.com/'); box.appendChild(field('Live link', f.live, 'A full https:// address. Sites on other domains open in a new tab (no in-page preview).'));
            f.source = text('f-source', r.source_url, 500, 'https://github.com/…'); box.appendChild(field('Source code link (optional)', f.source));
        }

        // picture
        var pic = el('div', 'adm-field');
        pic.appendChild(el('label', '', isVideo ? 'Thumbnail (optional)' : 'Screenshot'));
        var prev = el('div', 'cx-preview' + (isVideo && f.orient.value === 'portrait' ? ' tall' : ''));
        var pimg = el('img'); pimg.alt = ''; prev.appendChild(pimg);
        var empty = el('span', '', isVideo ? 'Uses the YouTube thumbnail' : 'No picture yet'); prev.appendChild(empty);
        function showPreview(src) { if (src) { pimg.src = src; pimg.style.display = ''; empty.style.display = 'none'; } else { pimg.removeAttribute('src'); pimg.style.display = 'none'; empty.style.display = ''; } }
        showPreview(isVideo ? (r.thumb_url || '') : (r.image_url || ''));
        pic.appendChild(prev);
        var file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp'; file.id = 'f-file';
        var clear = el('button', 'adm-chip', isVideo ? 'Use YouTube thumbnail' : 'Remove picture'); clear.type = 'button';
        var pr = el('div', 'cx-picrow'); pr.appendChild(file); pr.appendChild(clear); pic.appendChild(pr);
        pic.appendChild(el('small', 'cx-note', isVideo ? 'PNG, JPG or WebP. It is resized and compressed for you.' : 'A wide 16:9 screenshot of the top of the site works best. PNG, JPG or WebP; resized and compressed for you.'));
        var cleared = false;
        file.addEventListener('change', function () {
            var fl = file.files && file.files[0]; if (!fl) return;
            if (fl.size > 15 * 1024 * 1024) { showError('That picture is too large (15 MB max).'); file.value = ''; return; }
            showError('');
            loadImage(fl).then(function (img) {
                return Promise.all([shrink(img, isVideo ? 800 : 1280), isVideo ? null : shrink(img, 640)]);
            }).then(function (bl) {
                pending.main = bl[0]; pending.sm = bl[1]; cleared = false;
                if (pending.preview) URL.revokeObjectURL(pending.preview);
                pending.preview = URL.createObjectURL(bl[0]); showPreview(pending.preview);
            }).catch(function (e) { showError(e.message); file.value = ''; });
        });
        clear.addEventListener('click', function () { pending.main = pending.sm = null; cleared = true; file.value = ''; showPreview(''); });
        if (isVideo) f.orient.addEventListener('change', function () { prev.classList.toggle('tall', f.orient.value === 'portrait'); });
        box.appendChild(pic);

        var flags = el('div', 'cx-flags');
        f.featured = check('f-featured', 'Show on the home page', r.featured); f.published = check('f-published', 'Visible on the site', r.published);
        flags.appendChild(f.featured); flags.appendChild(f.published); box.appendChild(flags);

        var err = el('p', 'adm-error'); err.setAttribute('role', 'alert'); box.appendChild(err);
        function showError(m) { err.textContent = m || ''; }
        var btns = el('div', 'cx-buttons');
        var cancel = el('button', 'btn btn--sm', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', closeForm);
        var save = el('button', 'btn btn--solid btn--sm', editing ? 'Save changes' : 'Add to site'); save.type = 'submit';
        btns.appendChild(cancel); btns.appendChild(save); box.appendChild(btns);

        box.addEventListener('submit', function (e) {
            e.preventDefault(); if (busy) return;
            var row, problem = null;
            if (isVideo) {
                var title = f.title.value.trim(), url = f.url.value.trim();
                if (!title) problem = 'Please enter a title.';
                else if (!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url) || !ytId(url)) problem = 'Please paste a valid YouTube link (starting with https://).';
                row = { title: title, descr: f.descr.value.trim(), youtube_url: url, orient: f.orient.value, featured: f.featured.firstChild.checked, published: f.published.firstChild.checked };
            } else {
                var name = f.name.value.trim(), live = f.live.value.trim(), source = f.source.value.trim();
                var chips = []; f.chips.value.split(',').forEach(function (c) { c = c.trim().slice(0, 60); if (c && chips.indexOf(c) === -1) chips.push(c); });
                var okUrl = function (u) { return /^https?:\/\/\S+$/i.test(u) || (!/^[a-z][a-z0-9+.\-]*:/i.test(u) && /^[\w\-./#?=&%~]+$/.test(u)); };
                if (!name) problem = 'Please enter a name.';
                else if (!live || !okUrl(live)) problem = 'Please enter the live link as a full https:// address.';
                else if (source && !/^https?:\/\/\S+$/i.test(source)) problem = 'The source code link must start with https://.';
                else if (chips.length > 8) problem = 'Please use at most 8 feature chips.';
                row = { kind: f.kind.value, name: name, niche: f.niche.value.trim(), blurb: f.blurb.value.trim(), chips: chips.slice(0, 8), stack: f.stack.value.trim() || null, live_url: live, source_url: source || null, featured: f.featured.firstChild.checked, published: f.published.firstChild.checked };
            }
            if (problem) { showError(problem); return; }
            showError(''); busy = true; save.disabled = true; save.textContent = 'Saving…';

            var oldUrls = isVideo ? [r.thumb_url] : [r.image_url, r.image_sm_url], uploaded = [];
            var folder = isVideo ? 'videos' : 'projects';
            var step = Promise.resolve();
            if (pending.main) {
                step = upload(folder, pending.main).then(function (u) {
                    uploaded.push(u);
                    if (isVideo) row.thumb_url = u; else row.image_url = u;
                    if (!isVideo && pending.sm) return upload(folder, pending.sm).then(function (s) { uploaded.push(s); row.image_sm_url = s; });
                });
            } else if (cleared) {
                if (isVideo) row.thumb_url = null; else { row.image_url = null; row.image_sm_url = null; }
            }
            step.then(function () {
                if (editing) return sb.from(TABS[t].table).update(row).eq('id', r.id).select().single();
                var list = data[t] || [], max = list.reduce(function (m, x) { return Math.max(m, x.sort); }, -1);
                row.sort = max + 1;
                return sb.from(TABS[t].table).insert(row).select().single();
            }).then(function (res) {
                if (res.error) throw new Error(res.error.message.indexOf('check constraint') !== -1 ? 'One of the fields is too long or not valid.' : 'Could not save: ' + res.error.message);
                var saved = res.data;
                if (editing) data[t] = data[t].map(function (x) { return x.id === saved.id ? saved : x; }); else data[t] = (data[t] || []).concat([saved]);
                if (pending.main || cleared) removeStored(oldUrls.filter(function (u) { return u && uploaded.indexOf(u) === -1; }));
                if (pending.preview) URL.revokeObjectURL(pending.preview);
                busy = false; closeForm(); if (tab === t) render();
                toast(editing ? 'Changes saved' : 'Added to the site');
            }).catch(function (e) {
                removeStored(uploaded);
                busy = false; save.disabled = false; save.textContent = editing ? 'Save changes' : 'Add to site';
                showError(e.message || 'Something went wrong.');
            });
        });

        overlay.appendChild(box);
        overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeForm(); });
        document.body.appendChild(overlay); document.body.style.overflow = 'hidden';
        (f.title || f.name).focus();
    }
})();
