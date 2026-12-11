/* Admin core: sign-in, navigation, notifications, dialogs, command palette and keyboard shortcuts.
   The sections (dashboard, inbox, videos, ...) live in admin-*.js and register themselves with __adm.register().
   Everything talks to Supabase with the publishable key; Row Level Security + the admins table decide who may read or change anything. */
(function () {
    'use strict';

    var cfg = window.SITE_CONFIG || {};
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

    var screens = { login: $('#login'), app: $('#app'), denied: $('#denied') };
    function showScreen(name) { Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('adm-hidden', k !== name); }); }

    if (!window.supabase || !cfg.supabaseUrl) { showScreen('denied'); $('#denied-msg').textContent = 'The admin could not start (library or settings missing).'; return; }
    var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

    /* ---------- icons ---------- */
    var P = {
        dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
        inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
        video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
        web: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
        image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="M21 15l-5-5L5 21"/>',
        quote: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
        chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
        settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
        menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
        star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
        eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/>',
        edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
        copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
        trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
        grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
        up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
        down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
        check: '<path d="M20 6L9 17l-5-5"/>',
        x: '<path d="M6 6l12 12M18 6L6 18"/>',
        ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
        upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
        download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
        list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
        archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/>',
        back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
        key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
    };
    function icon(name, cls) {
        var s = el('span', 'ic' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
        s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || '') + '</svg>';
        return s;
    }
    function iconBtn(name, label, cls, fn) { var b = el('button', 'adm-icon-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.appendChild(icon(name)); if (fn) b.addEventListener('click', fn); return b; }

    /* ---------- toasts ---------- */
    function toast(msg, opts) {
        opts = opts || {};
        var box = $('#toasts'), t = el('div', 'adm-toast' + (opts.error ? ' error' : '')); t.setAttribute('role', 'status');
        t.appendChild(el('span', '', msg));
        var timer;
        function close() { clearTimeout(timer); t.remove(); }
        if (opts.undo) { var u = el('button', 'adm-toast-undo', 'Undo'); u.type = 'button'; u.addEventListener('click', function () { close(); opts.undo(); }); t.appendChild(u); }
        box.appendChild(t);
        while (box.children.length > 4) box.firstChild.remove();
        timer = setTimeout(close, opts.ms || (opts.undo ? 6500 : 3200));
        return close;
    }

    /* ---------- overlays (dialogs) ---------- */
    var stack = [];
    function overlay(node, opts) {
        opts = opts || {};
        var ov = el('div', 'adm-overlay' + (opts.cls ? ' ' + opts.cls : ''));
        var rec = { ov: ov, request: null, prevFocus: document.activeElement };
        rec.close = function () {
            var i = stack.indexOf(rec); if (i === -1) return;
            stack.splice(i, 1); ov.remove();
            if (!stack.length) document.body.style.overflow = '';
            if (rec.prevFocus && rec.prevFocus.focus) { try { rec.prevFocus.focus({ preventScroll: true }); } catch (e) {} }
        };
        rec.request = function () { if (opts.onRequestClose) opts.onRequestClose(rec); else rec.close(); };
        ov.addEventListener('mousedown', function (e) { if (e.target === ov) rec.request(); });
        ov.appendChild(node);
        document.body.appendChild(ov); document.body.style.overflow = 'hidden';
        stack.push(rec);
        return rec;
    }
    function confirmDialog(o) {
        return new Promise(function (resolve) {
            var box = el('div', 'adm-dialog'); box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
            box.appendChild(el('h2', '', o.title || 'Are you sure?'));
            if (o.body) box.appendChild(el('p', '', o.body));
            var row = el('div', 'adm-dialog-btns');
            var no = el('button', 'btn btn--sm', o.cancel || 'Cancel'); no.type = 'button';
            var yes = el('button', 'btn btn--sm ' + (o.danger ? 'adm-danger-btn' : 'btn--solid'), o.ok || 'OK'); yes.type = 'button';
            row.appendChild(no); row.appendChild(yes); box.appendChild(row);
            var done = false;
            var rec = overlay(box, { cls: 'adm-overlay--center', onRequestClose: function () { finish(false); } });
            function finish(v) { if (done) return; done = true; rec.close(); resolve(v); }
            no.addEventListener('click', function () { finish(false); }); yes.addEventListener('click', function () { finish(true); });
            (o.danger ? no : yes).focus();
        });
    }

    /* ---------- views and routing ---------- */
    var views = {}, order = [], current = null, pendingParams = null;
    function register(def) { views[def.id] = def; order.push(def.id); order.sort(function (a, b) { return views[a].order - views[b].order; }); }
    function go(id, params) {
        pendingParams = params || null;
        if (location.hash === '#/' + id) route(); else location.hash = '#/' + id;
    }
    function route() {
        if (screens.app.classList.contains('adm-hidden')) return;
        var id = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
        if (!views[id]) id = 'dashboard';
        if (!views[id]) return;
        var params = pendingParams; pendingParams = null;
        if (current && current !== views[id] && current.hide) current.hide();
        current = views[id];
        var box = $('#views');
        order.forEach(function (k) { var v = views[k]; if (v.root) v.root.classList.toggle('adm-hidden', k !== id); });
        if (!current.root) { current.root = el('section', 'adm-view'); current.root.id = 'view-' + id; box.appendChild(current.root); current.mount(current.root); }
        current.root.classList.remove('adm-hidden');
        if (current.show) current.show(params || {});
        $$('.adm-navbtn').forEach(function (a) { var on = a.dataset.view === id; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
        $('#mobile-title').textContent = current.title;
        document.title = current.title + ' · Admin';
        closeDrawer();
        $('.adm-main').scrollTop = 0; box.scrollTop = 0;
    }
    window.addEventListener('hashchange', route);

    var badges = {};
    function setBadge(id, n) { badges[id] = n; var b = $('.adm-navbtn[data-view="' + id + '"] .adm-badge'); if (b) { b.textContent = n > 99 ? '99+' : String(n); b.hidden = !n; } }
    function buildNav() {
        var nav = $('#nav-items'); nav.textContent = '';
        order.forEach(function (id) {
            var v = views[id], a = el('a', 'adm-navbtn'); a.href = '#/' + id; a.dataset.view = id;
            a.appendChild(icon(v.icon)); a.appendChild(el('span', 'lbl', v.title));
            var b = el('span', 'adm-badge'); b.hidden = !badges[id]; if (badges[id]) b.textContent = badges[id]; a.appendChild(b);
            if (v.group) a.dataset.group = v.group;
            nav.appendChild(a);
        });
    }
    function openDrawer() { $('#app').classList.add('nav-open'); }
    function closeDrawer() { $('#app').classList.remove('nav-open'); }
    $('#menu-btn').appendChild(icon('menu')); $('#palette-btn-m').appendChild(icon('search'));
    $('#menu-btn').addEventListener('click', openDrawer); $('#scrim').addEventListener('click', closeDrawer);

    /* ---------- command palette ---------- */
    var commandSources = [], searchSources = [];
    function addCommands(fn) { commandSources.push(fn); }
    function addSearch(fn) { searchSources.push(fn); }
    var GO_KEYS = { d: 'dashboard', i: 'inbox', v: 'videos', p: 'projects', l: 'gallery', t: 'testimonials', s: 'insights' };
    function goKey(id) { var k = Object.keys(GO_KEYS).filter(function (x) { return GO_KEYS[x] === id; })[0]; return k ? 'g ' + k : (id === 'settings' ? 'g ,' : ''); }
    function openPalette() {
        if (stack.some(function (r) { return r.ov.classList.contains('adm-overlay--palette'); })) return;
        var box = el('div', 'adm-palette'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Search and commands');
        var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Jump to a section, run a command, or search your content…'; inp.setAttribute('aria-label', 'Search'); inp.autocomplete = 'off'; inp.spellcheck = false;
        var list = el('div', 'adm-palette-list'); list.setAttribute('role', 'listbox');
        box.appendChild(inp); box.appendChild(list);
        var rec = overlay(box, { cls: 'adm-overlay--palette' });
        var items = [], sel = 0;
        function all() {
            var out = [];
            order.forEach(function (id) { out.push({ label: 'Go to ' + views[id].title, group: 'Go to', icon: views[id].icon, key: goKey(id), run: function () { go(id); } }); });
            commandSources.forEach(function (fn) { try { fn().forEach(function (c) { out.push(c); }); } catch (e) {} });
            return out;
        }
        function render() {
            var q = inp.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
            var cmds = all().filter(function (c) { var t = (c.label + ' ' + (c.group || '')).toLowerCase(); return words.every(function (w) { return t.indexOf(w) !== -1; }); });
            var found = [];
            if (q.length >= 2) searchSources.forEach(function (fn) { try { fn(words).forEach(function (c) { found.push(c); }); } catch (e) {} });
            cmds.sort(function (a, b) { return (a.label.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.label.toLowerCase().indexOf(q) === 0 ? 0 : 1); });
            items = cmds.slice(0, q ? 8 : 30).concat(found.slice(0, 8));
            sel = Math.min(sel, Math.max(0, items.length - 1));
            list.textContent = '';
            if (!items.length) { list.appendChild(el('div', 'adm-empty', 'Nothing matches “' + inp.value.trim() + '”.')); return; }
            var lastGroup = '';
            items.forEach(function (c, i) {
                if (c.group !== lastGroup) { lastGroup = c.group; list.appendChild(el('div', 'adm-palette-group', c.group || 'Other')); }
                var b = el('button', 'adm-palette-item' + (i === sel ? ' sel' : '')); b.type = 'button'; b.setAttribute('role', 'option');
                b.appendChild(icon(c.icon || 'search')); b.appendChild(el('span', 'lbl', c.label));
                if (c.hint) b.appendChild(el('small', '', c.hint));
                if (c.key) b.appendChild(el('kbd', '', c.key));
                b.addEventListener('mousemove', function () { if (sel !== i) { sel = i; mark(); } });
                b.addEventListener('click', function () { run(i); });
                list.appendChild(b);
            });
        }
        function mark() { $$('.adm-palette-item', list).forEach(function (b, i) { b.classList.toggle('sel', i === sel); }); var s = $('.adm-palette-item.sel', list); if (s) s.scrollIntoView({ block: 'nearest' }); }
        function run(i) { var c = items[i]; if (!c) return; rec.close(); setTimeout(c.run, 0); }
        inp.addEventListener('input', function () { sel = 0; render(); });
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); mark(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
            else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
        });
        render(); inp.focus();
    }
    $('#palette-btn').addEventListener('click', openPalette); $('#palette-btn-m').addEventListener('click', openPalette);

    /* ---------- shortcuts help ---------- */
    var SHORTCUTS = [
        ['Ctrl K', 'Open search and commands'], ['g then d / i / v / p / l / t / s', 'Go to Dashboard, Inbox, Videos, Projects, Gallery, Testimonials, Insights'],
        ['n', 'Add a new item in the current section'], ['/', 'Focus the search box'], ['?', 'Show this list'], ['Esc', 'Close a dialog or leave a field'],
        ['j / k  or  ↓ / ↑', 'Inbox: next or previous message'], ['a', 'Inbox: archive or restore the open message'], ['u', 'Inbox: mark the open message as unread'], ['Ctrl Enter', 'Forms: save']
    ];
    function openHelp() {
        var box = el('div', 'adm-dialog adm-dialog--wide'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        box.appendChild(el('h2', '', 'Keyboard shortcuts'));
        var t = el('div', 'adm-keys');
        SHORTCUTS.forEach(function (s) { t.appendChild(el('kbd', '', s[0])); t.appendChild(el('span', '', s[1])); });
        box.appendChild(t);
        var row = el('div', 'adm-dialog-btns'); var ok = el('button', 'btn btn--sm btn--solid', 'Close'); ok.type = 'button'; row.appendChild(ok); box.appendChild(row);
        var rec = overlay(box, { cls: 'adm-overlay--center' }); ok.addEventListener('click', rec.close); ok.focus();
    }
    $('#help-btn').addEventListener('click', openHelp);

    var pendingG = false, gTimer = null;
    document.addEventListener('keydown', function (e) {
        if (screens.app.classList.contains('adm-hidden')) return;
        var mod = e.ctrlKey || e.metaKey;
        if (mod && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openPalette(); return; }
        if (e.key === 'Escape' && stack.length) { e.preventDefault(); stack[stack.length - 1].request(); return; }
        if (stack.length) return;
        var t = document.activeElement, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
        if (typing) { if (e.key === 'Escape') t.blur(); return; }
        if (mod || e.altKey) return;
        if (pendingG) { pendingG = false; clearTimeout(gTimer); if (e.key === ',' ) { go('settings'); e.preventDefault(); } else if (GO_KEYS[e.key]) { go(GO_KEYS[e.key]); e.preventDefault(); } return; }
        if (e.key === 'g') { pendingG = true; gTimer = setTimeout(function () { pendingG = false; }, 900); return; }
        if (e.key === '?') { e.preventDefault(); openHelp(); return; }
        if (current) {
            if (current.key && current.key(e)) { e.preventDefault(); return; }
            if (e.key === '/' && current.focusSearch) { e.preventDefault(); current.focusSearch(); }
            else if (e.key === 'n' && current.add) { e.preventDefault(); current.add(); }
        }
    });

    /* ---------- misc helpers shared by the sections ---------- */
    function ago(iso) {
        var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
        if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
        if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
        return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    }
    function download(name, text, type) {
        var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
    function head(title, sub, tools) {
        var h = el('div', 'adm-head'), l = el('div'); l.appendChild(el('h2', '', title)); if (sub) l.appendChild(el('p', '', sub)); h.appendChild(l);
        if (tools) { var t = el('div', 'adm-head-tools'); tools.forEach(function (x) { if (x) t.appendChild(x); }); h.appendChild(t); }
        return h;
    }
    function btn(label, cls, fn, iconName) {
        var b = el('button', 'btn btn--sm' + (cls ? ' ' + cls : '')); b.type = 'button';
        if (iconName) b.appendChild(icon(iconName)); b.appendChild(el('span', '', label)); if (fn) b.addEventListener('click', fn); return b;
    }
    function link(label, href, iconName) { var a = el('a', 'btn btn--sm'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; if (iconName) a.appendChild(icon(iconName)); a.appendChild(el('span', '', label)); return a; }

    var A = window.__adm = {
        sb: sb, el: el, $: $, $$: $$, icon: icon, iconBtn: iconBtn, toast: toast, overlay: overlay, confirm: confirmDialog,
        register: register, go: go, setBadge: setBadge, addCommands: addCommands, addSearch: addSearch, ago: ago, download: download, head: head, btn: btn, link: link,
        user: null, cfg: cfg
    };

    /* ---------- sign in / out ---------- */
    $('#login-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var b = $('#login-btn'), err = $('#login-error');
        err.textContent = ''; b.disabled = true; b.firstElementChild.textContent = 'Signing in…';
        sb.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value }).then(function (res) {
            b.disabled = false; b.firstElementChild.textContent = 'Sign in';
            if (res.error) { err.textContent = 'Wrong e-mail or password.'; return; }
            $('#password').value = '';
            enter(res.data.session);
        });
    });
    function signOut() {
        stack.slice().forEach(function (r) { r.close(); });
        sb.auth.signOut().then(function () {
            window.dispatchEvent(new Event('adm:signout'));
            order.forEach(function (k) { var v = views[k]; if (v.root) { v.root.remove(); v.root = null; } if (v.reset) v.reset(); });
            current = null; badges = {};
            history.replaceState(null, '', location.pathname); document.title = 'Admin'; showScreen('login');
        });
    }
    $('#signout').addEventListener('click', signOut); $('#denied-signout').addEventListener('click', signOut);
    $('#theme').addEventListener('click', function () {
        var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) {}
    });

    function enter(session) {
        if (!session) { showScreen('login'); return; }
        A.user = session.user;
        $('#who').textContent = session.user.email || '';
        sb.from('admins').select('user_id').maybeSingle().then(function (res) {
            if (res.error || !res.data) { showScreen('denied'); return; }
            // own visits are not counted by default (can be switched in Settings)
            try { if (localStorage.getItem('notrack') === null) localStorage.setItem('notrack', '1'); } catch (e) {}
            showScreen('app'); buildNav();
            window.dispatchEvent(new Event('adm:ready'));
            route();
        });
    }

    function start() {
        sb.auth.getSession().then(function (res) { enter(res.data && res.data.session); });
        sb.auth.onAuthStateChange(function (event) { if (event === 'SIGNED_OUT') showScreen('login'); });
    }
    // the section scripts load after this one; wait until they have all registered
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
