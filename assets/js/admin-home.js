/* Dashboard and Settings sections. */
(function () {
    'use strict';
    var A = window.__adm; if (!A) return;
    var sb = A.sb, el = A.el, icon = A.icon;

    function isoDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function spark(values) {
        var w = 120, h = 32, max = Math.max.apply(null, values.concat([1]));
        var pts = values.map(function (v, i) { return (i * (w / Math.max(1, values.length - 1))).toFixed(1) + ',' + (h - 3 - (v / max) * (h - 6)).toFixed(1); }).join(' ');
        var s = el('span', 'adm-spark'); s.setAttribute('aria-hidden', 'true');
        s.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="' + pts + '"/></svg>';
        return s;
    }
    function isTestimonialMsg(m) { return /^testimonial\b/i.test(m.subject || ''); }

    /* =========================== Dashboard =========================== */
    var dash = { id: 'dashboard', title: 'Dashboard', icon: 'dashboard', order: 10 };
    dash.mount = function (root) { dash.root = root; dash.body = el('div'); root.appendChild(dash.body); };
    dash.reset = function () { dash.loaded = false; };
    dash.show = function () { dash.render(null); dash.load(); };
    dash.load = function () {
        var since = new Date(Date.now() - 14 * 86400000);
        function tbl(t, cols) { return sb.from(t).select(cols).limit(3000).then(function (r) { return r.error ? { missing: true, data: [] } : { data: r.data || [] }; }); }
        Promise.all([
            sb.from('messages').select('id,name,subject,status,created_at,message').order('created_at', { ascending: false }).limit(300).then(function (r) { return r.error ? { missing: true, data: [] } : { data: r.data || [] }; }),
            tbl('videos', 'id,published'), tbl('web_projects', 'id,published,image_url'), tbl('gallery_items', 'id,published,alt'), tbl('testimonials', 'id,published'),
            sb.from('stats').select('day,kind,n').gte('day', isoDay(since)).limit(5000).then(function (r) { return r.error ? { missing: true, data: [] } : { data: r.data || [] }; })
        ]).then(function (r) { dash.render({ messages: r[0], videos: r[1], projects: r[2], gallery: r[3], testimonials: r[4], stats: r[5] }); });
    };
    dash.render = function (d) {
        var b = dash.body; b.textContent = '';
        var now = new Date(), hr = now.getHours();
        var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
        b.appendChild(A.head(greet + ', Ian Jay', now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + '. Here is how your site is doing.',
            [A.link('View live site', 'index.html', 'ext')]));
        if (!d) { b.appendChild(el('div', 'adm-empty', 'Loading…')); return; }

        var msgs = d.messages.data, newCount = msgs.filter(function (m) { return m.status === 'new'; }).length;
        A.setBadge('inbox', newCount);
        var days = []; for (var i = 13; i >= 0; i--) days.push(isoDay(new Date(Date.now() - i * 86400000)));
        function series(kind) { return days.map(function (day) { return d.stats.data.filter(function (s) { return s.kind === kind && s.day === day; }).reduce(function (a, s) { return a + s.n; }, 0); }); }
        function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

        var cards = el('div', 'adm-stats');
        function stat(label, value, sub, view, series_) {
            var c = el('a', 'adm-stat'); c.href = '#/' + view;
            c.appendChild(el('span', 'k', label)); c.appendChild(el('b', 'v', String(value)));
            if (sub) c.appendChild(el('span', 'sub', sub));
            if (series_) c.appendChild(spark(series_));
            return c;
        }
        function delta(s) { var cur = sum(s.slice(7)), prev = sum(s.slice(0, 7)); if (!cur && !prev) return 'last 7 days'; var d_ = cur - prev; return 'last 7 days · ' + (d_ >= 0 ? '+' : '') + d_ + ' vs the week before'; }
        var pv = series('page'), vp = series('video'), pp = series('preview');
        cards.appendChild(stat('New messages', newCount, newCount ? 'waiting for you' : 'all caught up', 'inbox'));
        cards.appendChild(stat('Page views', sum(pv.slice(7)), d.stats.missing ? 'not set up yet' : delta(pv), 'insights', pv));
        cards.appendChild(stat('Video plays', sum(vp.slice(7)), d.stats.missing ? 'not set up yet' : delta(vp), 'insights', vp));
        cards.appendChild(stat('Project previews', sum(pp.slice(7)), d.stats.missing ? 'not set up yet' : delta(pp), 'insights', pp));
        b.appendChild(cards);

        var cols = el('div', 'adm-cols');
        // attention
        var att = el('div', 'adm-panel'); att.appendChild(el('h3', '', 'Needs your attention'));
        var items = [];
        if (newCount) items.push(['mail', newCount + ' new message' + (newCount > 1 ? 's' : ''), function () { A.go('inbox'); }]);
        var tm = msgs.filter(function (m) { return isTestimonialMsg(m) && (m.status === 'new' || m.status === 'read'); }).length;
        if (tm) items.push(['quote', tm + ' testimonial' + (tm > 1 ? 's' : '') + ' sent by visitors to review', function () { A.go('inbox', { filter: 'testimonials' }); }]);
        var noPic = d.projects.data.filter(function (p) { return !p.image_url; }).length;
        if (noPic) items.push(['web', noPic + ' web project' + (noPic > 1 ? 's' : '') + ' without a screenshot', function () { A.go('projects', { filter: 'nopic' }); }]);
        var noAlt = d.gallery.data.filter(function (g) { return !g.alt; }).length;
        if (noAlt) items.push(['image', noAlt + ' picture' + (noAlt > 1 ? 's' : '') + ' without a description (helps accessibility and search)', function () { A.go('gallery', { filter: 'noalt' }); }]);
        var hidden = [['videos', d.videos], ['projects', d.projects], ['gallery', d.gallery], ['testimonials', d.testimonials]].map(function (x) { return [x[0], x[1].data.filter(function (r) { return !r.published; }).length]; }).filter(function (x) { return x[1]; });
        var NOUN = { videos: 'video', projects: 'web project', gallery: 'picture', testimonials: 'testimonial' };
        hidden.forEach(function (h) { items.push(['eyeoff', h[1] + ' hidden ' + NOUN[h[0]] + (h[1] > 1 ? 's' : '') + ' (not shown on the site)', function () { A.go(h[0], { filter: 'hidden' }); }]); });
        var setup = []; if (d.gallery.missing) setup.push('gallery'); if (d.testimonials.missing) setup.push('testimonials'); if (d.stats.missing) setup.push('visit statistics');
        if (setup.length) items.push(['info', 'Not set up yet: ' + setup.join(', ') + '. Run supabase/extras.sql in the Supabase SQL editor.', null]);
        if (!items.length) att.appendChild(el('p', 'adm-ok', 'Everything looks good. Nothing needs attention.'));
        var ul = el('ul', 'adm-todo');
        items.forEach(function (it) {
            var li = el('li'), x = el(it[2] ? 'button' : 'div', 'adm-todo-item'); if (it[2]) { x.type = 'button'; x.addEventListener('click', it[2]); }
            x.appendChild(icon(it[0])); x.appendChild(el('span', '', it[1])); li.appendChild(x); ul.appendChild(li);
        });
        att.appendChild(ul); cols.appendChild(att);

        // recent messages
        var rec = el('div', 'adm-panel'); rec.appendChild(el('h3', '', 'Recent messages'));
        if (!msgs.length) rec.appendChild(el('p', 'adm-muted', d.messages.missing ? 'Could not load messages.' : 'No messages yet.'));
        msgs.slice(0, 5).forEach(function (m) {
            var r = el('button', 'adm-recent' + (m.status === 'new' ? ' is-new' : '')); r.type = 'button';
            r.appendChild(el('i', 'dot ' + m.status));
            var t = el('span', 'txt'); t.appendChild(el('b', '', m.name)); t.appendChild(el('span', '', (m.subject || m.message).replace(/\s+/g, ' ').slice(0, 70))); r.appendChild(t);
            r.appendChild(el('small', '', A.ago(m.created_at)));
            r.addEventListener('click', function () { A.go('inbox', { open: m.id }); });
            rec.appendChild(r);
        });
        cols.appendChild(rec); b.appendChild(cols);

        // quick actions
        var qa = el('div', 'adm-panel'); qa.appendChild(el('h3', '', 'Quick actions'));
        var row = el('div', 'adm-quick');
        [['Add a video', 'video', 'videos'], ['Add a project', 'web', 'projects'], ['Add pictures', 'image', 'gallery'], ['Add a testimonial', 'quote', 'testimonials']].forEach(function (x) {
            var q = el('button', 'adm-quick-btn'); q.type = 'button'; q.appendChild(icon(x[1])); q.appendChild(el('span', '', x[0])); q.addEventListener('click', function () { A.go(x[2], { add: true }); }); row.appendChild(q);
        });
        qa.appendChild(row); b.appendChild(qa);

        // content overview
        var ov = el('div', 'adm-panel'); ov.appendChild(el('h3', '', 'On your site'));
        var og = el('div', 'adm-overview');
        [['videos', 'Videos', d.videos], ['projects', 'Web projects', d.projects], ['gallery', 'Pictures', d.gallery], ['testimonials', 'Testimonials', d.testimonials]].forEach(function (x) {
            var rows = x[2].data, vis = rows.filter(function (r) { return r.published; }).length;
            var c = el('a', 'adm-ovcard'); c.href = '#/' + x[0]; c.appendChild(el('b', '', x[2].missing ? '–' : String(rows.length))); c.appendChild(el('span', '', x[1]));
            c.appendChild(el('small', '', x[2].missing ? 'not set up' : vis + ' visible' + (rows.length - vis ? ' · ' + (rows.length - vis) + ' hidden' : '')));
            og.appendChild(c);
        });
        ov.appendChild(og); b.appendChild(ov);
    };
    A.register(dash);
    A.addCommands(function () { return [{ label: 'Refresh dashboard', group: 'Actions', icon: 'dashboard', run: function () { A.go('dashboard'); dash.load(); } }]; });

    /* =========================== Settings =========================== */
    var set = { id: 'settings', title: 'Settings', icon: 'settings', order: 90 };
    set.mount = function (root) { set.root = root; };
    set.show = function () {
        var r = set.root; r.textContent = '';
        r.appendChild(A.head('Settings', 'Your account, preferences and backups.'));
        function panel(title, sub) { var p = el('div', 'adm-panel'); p.appendChild(el('h3', '', title)); if (sub) p.appendChild(el('p', 'adm-muted', sub)); r.appendChild(p); return p; }
        function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
        function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

        // account
        var ac = panel('Account', 'Signed in as ' + ((A.user && A.user.email) || 'unknown') + '. Sign-ups are switched off, so only this account can open the admin.');
        var form = el('form', 'adm-form-inline'); form.noValidate = true;
        function pw(id, label) { var f = el('div', 'adm-field'); var l = el('label', '', label); l.htmlFor = id; var i = el('input'); i.type = 'password'; i.id = id; i.autocomplete = 'new-password'; i.minLength = 8; f.appendChild(l); f.appendChild(i); form.appendChild(f); return i; }
        var p1 = pw('pw1', 'New password'), p2 = pw('pw2', 'Repeat new password');
        var msg = el('p', 'adm-error'); msg.setAttribute('role', 'alert'); form.appendChild(msg);
        var save = A.btn('Change password', 'btn--solid', null, 'key'); save.type = 'submit'; form.appendChild(save);
        form.addEventListener('submit', function (e) {
            e.preventDefault(); msg.className = 'adm-error';
            if (p1.value.length < 8) { msg.textContent = 'Use at least 8 characters.'; return; }
            if (p1.value !== p2.value) { msg.textContent = 'The two passwords do not match.'; return; }
            save.disabled = true;
            sb.auth.updateUser({ password: p1.value }).then(function (res) {
                save.disabled = false;
                if (res.error) { msg.textContent = res.error.message; return; }
                p1.value = p2.value = ''; msg.className = 'adm-ok'; msg.textContent = 'Password changed.'; A.toast('Password changed');
            });
        });
        ac.appendChild(form);
        var all = A.btn('Sign out on every device', '', function () {
            A.confirm({ title: 'Sign out everywhere?', body: 'Every browser signed in to this admin will be signed out, including this one.', ok: 'Sign out everywhere' }).then(function (ok) {
                if (ok) sb.auth.signOut({ scope: 'global' }).then(function () { location.reload(); });
            });
        });
        all.style.marginTop = '1rem'; ac.appendChild(all);

        // preferences
        var pr = panel('Preferences');
        function check(label, note, on, fn) {
            var w = el('label', 'adm-switchrow'); var t = el('span', 'txt'); t.appendChild(el('b', '', label)); t.appendChild(el('small', '', note));
            var c = el('input'); c.type = 'checkbox'; c.className = 'adm-switch'; c.checked = on; c.addEventListener('change', function () { fn(c.checked); });
            w.appendChild(t); w.appendChild(c); pr.appendChild(w);
        }
        check('Do not count my own visits', 'Keeps the visit statistics clean. Applies to this browser only.', lsGet('notrack') !== '0', function (v) { lsSet('notrack', v ? '1' : '0'); A.toast(v ? 'Your visits are not counted' : 'Your visits are counted'); });
        check('Light theme', 'Switch between dark and light.', document.documentElement.dataset.theme === 'light', function (v) { document.documentElement.dataset.theme = v ? 'light' : 'dark'; lsSet('theme', v ? 'light' : 'dark'); });
        check('Show pictures as a grid', 'Default view for videos, projects and pictures.', lsGet('adm-layout') !== 'list', function (v) { lsSet('adm-layout', v ? 'grid' : 'list'); A.toast('Saved'); });

        // backup
        var bk = panel('Backup', 'Download a copy of everything you can edit here. Keep it somewhere safe; it contains no passwords.');
        var br = el('div', 'adm-head-tools');
        br.appendChild(A.btn('Download content (JSON)', 'btn--solid', function () {
            var names = ['videos', 'web_projects', 'gallery_items', 'testimonials'], out = { exported_at: new Date().toISOString() };
            Promise.all(names.map(function (t) { return sb.from(t).select('*').order('sort', { ascending: true }).then(function (r) { out[t] = r.error ? null : r.data; }); })).then(function () {
                A.download('portfolio-content-' + isoDay(new Date()) + '.json', JSON.stringify(out, null, 2), 'application/json'); A.toast('Backup downloaded');
            });
        }, 'download'));
        br.appendChild(A.btn('Download messages (CSV)', '', function () {
            sb.from('messages').select('*').order('created_at', { ascending: false }).limit(5000).then(function (res) {
                if (res.error) { A.toast('Could not load messages', { error: true }); return; }
                var rows = [['Received', 'Name', 'E-mail', 'Subject', 'Message', 'Status', 'Note']];
                res.data.forEach(function (m) { rows.push([m.created_at, m.name, m.email, m.subject || '', m.message, m.status, m.admin_note || '']); });
                A.download('messages-' + isoDay(new Date()) + '.csv', '﻿' + rows.map(function (x) { return x.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'text/csv;charset=utf-8');
                A.toast('Exported ' + res.data.length + ' messages');
            });
        }, 'download'));
        bk.appendChild(br);

        // links
        var ln = panel('Shortcuts to other tools');
        var lr = el('div', 'adm-head-tools');
        lr.appendChild(A.link('Supabase project', 'https://supabase.com/dashboard/project/nqhnbxsamfyfjgmlufcs', 'ext'));
        lr.appendChild(A.link('GitHub repository', 'https://github.com/Flick201/IanJayMacaraeg-Portfolio', 'ext'));
        lr.appendChild(A.link('Google Search Console', 'https://search.google.com/search-console', 'ext'));
        ln.appendChild(lr);
    };
    A.register(set);
})();
