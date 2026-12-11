/* Inbox: messages from the contact form (and testimonials visitors send through it). Live updates, bulk actions, notes, keyboard shortcuts. */
(function () {
    'use strict';
    var A = window.__adm; if (!A) return;
    var sb = A.sb, el = A.el, $ = A.$, $$ = A.$$, icon = A.icon, toast = A.toast;

    var STATUSES = ['new', 'read', 'replied', 'archived'];
    var messages = [], loaded = false, filter = 'all', query = '', selectedId = null, channel = null, noteTimer = null;
    var selectMode = false, picked = {};
    var view = { id: 'inbox', title: 'Inbox', icon: 'inbox', order: 20 };
    var ui = {};

    function isTesti(m) { return /^testimonial\b/i.test(m.subject || ''); }
    function testiRole(m) { var x = String(m.subject || '').split('|'); return x.length > 1 ? x.slice(1).join('|').trim() : ''; }
    function byId(id) { return messages.filter(function (m) { return m.id === id; })[0]; }
    function when(iso) {
        var d = new Date(iso), now = new Date();
        if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        if ((now - d) / 86400000 < 7) return d.toLocaleDateString([], { weekday: 'short' });
        return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
    }
    function fullDate(iso) { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
    function visible() {
        var words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        return messages.filter(function (m) {
            if (filter === 'testimonials') { if (!isTesti(m) || m.status === 'archived') return false; }
            else if (filter !== 'all' && m.status !== filter) return false;
            if (!words.length) return true;
            var t = (m.name + ' ' + m.email + ' ' + (m.subject || '') + ' ' + m.message).toLowerCase();
            return words.every(function (w) { return t.indexOf(w) !== -1; });
        });
    }

    /* ---------- layout ---------- */
    view.mount = function (root) {
        view.root = root;
        var tools = [];
        ui.selectBtn = A.btn('Select', '', function () { selectMode = !selectMode; picked = {}; renderAll(); }, 'check');
        ui.readAll = A.btn('Mark all read', '', markAllRead, 'eye');
        ui.export = A.btn('Export CSV', '', exportCsv, 'download');
        tools.push(ui.selectBtn, ui.readAll, ui.export);
        root.appendChild(A.head('Inbox', 'Messages from your contact form arrive here live.', tools));

        var body = el('div', 'ib'); root.appendChild(body);
        var left = el('div', 'ib-left');
        var sw = el('div', 'adm-searchbox'); sw.appendChild(icon('search'));
        ui.search = el('input'); ui.search.type = 'search'; ui.search.placeholder = 'Search messages…'; ui.search.setAttribute('aria-label', 'Search messages'); ui.search.autocomplete = 'off';
        ui.search.addEventListener('input', function () { query = ui.search.value; renderList(); renderBulk(); });
        sw.appendChild(ui.search); left.appendChild(sw);
        ui.chips = el('div', 'adm-chips'); left.appendChild(ui.chips);
        ui.bulk = el('div', 'adm-bulk adm-hidden'); left.appendChild(ui.bulk);
        ui.list = el('div', 'ib-list'); ui.list.setAttribute('aria-label', 'Messages'); left.appendChild(ui.list);
        ui.detail = el('section', 'ib-detail'); ui.detail.setAttribute('aria-live', 'polite');
        body.appendChild(left); body.appendChild(ui.detail);
    };
    view.focusSearch = function () { if (ui.search) { ui.search.focus(); ui.search.select(); } };
    view.reset = function () { messages = []; loaded = false; selectedId = null; picked = {}; selectMode = false; if (channel) { sb.removeChannel(channel); channel = null; } };
    view.show = function (params) {
        if (params.filter) filter = params.filter;
        if (params.open) { selectedId = params.open; filter = 'all'; }
        if (!loaded) load(); else renderAll();
    };

    /* ---------- data ---------- */
    function load() {
        return sb.from('messages').select('*').order('created_at', { ascending: false }).limit(1000).then(function (res) {
            if (res.error) { toast('Could not load messages', { error: true }); return; }
            messages = res.data || []; loaded = true; renderAll(); subscribe();
            if (selectedId && byId(selectedId) && byId(selectedId).status === 'new') setStatus([selectedId], 'read', true);
        });
    }
    function subscribe() {
        if (channel) return;
        channel = sb.channel('inbox').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, function (p) {
            if (p.eventType === 'INSERT') { if (!byId(p.new.id)) { messages.unshift(p.new); toast((isTesti(p.new) ? 'New testimonial from ' : 'New message from ') + p.new.name); } }
            else if (p.eventType === 'UPDATE') { var i = messages.findIndex(function (m) { return m.id === p.new.id; }); if (i !== -1) messages[i] = p.new; }
            else if (p.eventType === 'DELETE') { messages = messages.filter(function (m) { return m.id !== p.old.id; }); if (selectedId === p.old.id) selectedId = null; }
            renderAll();
        }).subscribe();
    }

    /* ---------- render ---------- */
    function renderAll() {
        A.setBadge('inbox', messages.filter(function (m) { return m.status === 'new'; }).length);
        if (!view.root || !ui.list) return;
        renderChips(); renderList(); renderBulk(); renderDetail();
    }

    function renderChips() {
        var counts = { all: messages.length, new: 0, read: 0, replied: 0, archived: 0, testimonials: 0 };
        messages.forEach(function (m) { counts[m.status]++; if (isTesti(m) && m.status !== 'archived') counts.testimonials++; });
        ui.chips.textContent = '';
        [['all', 'All'], ['new', 'New'], ['read', 'Read'], ['replied', 'Replied'], ['archived', 'Archived'], ['testimonials', 'Testimonials']].forEach(function (f) {
            if (f[0] === 'testimonials' && !counts.testimonials && filter !== 'testimonials') return;
            var c = el('button', 'adm-pill' + (filter === f[0] ? ' active' : '')); c.type = 'button'; c.appendChild(el('span', '', f[1])); c.appendChild(el('b', '', String(counts[f[0]])));
            c.addEventListener('click', function () { filter = f[0]; renderAll(); }); ui.chips.appendChild(c);
        });
        ui.readAll.disabled = !counts.new;
        ui.selectBtn.classList.toggle('btn--solid', selectMode);
    }

    function renderList() {
        var list = ui.list; list.textContent = '';
        var items = visible();
        if (!items.length) { list.appendChild(el('div', 'adm-empty', loaded ? (messages.length ? 'No messages match.' : 'No messages yet. New ones appear here live.') : 'Loading…')); return; }
        items.forEach(function (m) {
            var b = el('div', 'adm-item' + (m.id === selectedId ? ' selected' : '') + (m.status === 'new' ? ' is-new' : '')); b.dataset.id = m.id; b.tabIndex = 0; b.setAttribute('role', 'button');
            if (selectMode) { var c = el('input'); c.type = 'checkbox'; c.className = 'adm-check'; c.checked = !!picked[m.id]; c.setAttribute('aria-label', 'Select message from ' + m.name); c.addEventListener('click', function (e) { e.stopPropagation(); picked[m.id] = c.checked; renderBulk(); }); b.appendChild(c); }
            var main = el('div', 'main');
            var r1 = el('div', 'row'), from = el('div', 'from'); from.appendChild(el('i', 'dot ' + m.status)); from.appendChild(el('span', '', m.name));
            if (isTesti(m)) from.appendChild(el('em', 'adm-tag', 'Testimonial'));
            r1.appendChild(from); r1.appendChild(el('span', 'when', when(m.created_at))); main.appendChild(r1);
            main.appendChild(el('div', 'subj', m.subject || '(no subject)')); main.appendChild(el('div', 'snip', m.message.replace(/\s+/g, ' ')));
            b.appendChild(main);
            b.addEventListener('click', function () { if (selectMode) { picked[m.id] = !picked[m.id]; renderList(); renderBulk(); } else select(m.id); });
            b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
            list.appendChild(b);
        });
    }

    function pickedIds() { return Object.keys(picked).filter(function (k) { return picked[k]; }); }
    function renderBulk() {
        var bar = ui.bulk; bar.classList.toggle('adm-hidden', !selectMode); bar.textContent = '';
        if (!selectMode) return;
        var ids = pickedIds();
        bar.appendChild(el('span', 'n', ids.length + ' selected'));
        var all = A.btn('All', 'btn--ghost', function () { visible().forEach(function (m) { picked[m.id] = true; }); renderList(); renderBulk(); }); bar.appendChild(all);
        [['Read', 'read', 'eye'], ['Unread', 'new', 'mail'], ['Archive', 'archived', 'archive']].forEach(function (x) {
            var b = A.btn(x[0], '', function () { setStatus(pickedIds(), x[1]); }, x[2]); b.disabled = !ids.length; bar.appendChild(b);
        });
        var del = A.btn('Delete', 'adm-danger-btn', function () { removeMany(pickedIds()); }, 'trash'); del.disabled = !ids.length; bar.appendChild(del);
        var done = A.btn('Done', 'btn--ghost', function () { selectMode = false; picked = {}; renderAll(); }); bar.appendChild(done);
    }

    function renderDetail() {
        var box = ui.detail; box.textContent = '';
        var m = selectedId && byId(selectedId);
        if (!m) { box.classList.remove('open'); var ph = el('div', 'placeholder'); ph.appendChild(icon('mail')); ph.appendChild(el('p', '', 'Select a message to read it.')); ph.appendChild(el('small', '', 'Tip: j / k to move, a to archive, u to mark unread.')); box.appendChild(ph); return; }
        box.classList.add('open');
        var back = el('button', 'adm-mobile-back'); back.type = 'button'; back.appendChild(icon('back')); back.appendChild(el('span', '', 'Inbox'));
        back.addEventListener('click', function () { selectedId = null; renderAll(); }); box.appendChild(back);

        var h = el('h2', '', m.subject || '(no subject)'); box.appendChild(h);
        var meta = el('div', 'adm-meta'); meta.appendChild(el('span', '', m.name));
        var mail = el('a', '', m.email); mail.href = 'mailto:' + m.email; meta.appendChild(mail);
        var copy = el('button', 'adm-linkbtn', 'Copy e-mail'); copy.type = 'button';
        copy.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(m.email) : Promise.reject()).then(function () { toast('E-mail copied'); }, function () { toast('Could not copy', { error: true }); }); });
        meta.appendChild(copy); meta.appendChild(el('span', '', fullDate(m.created_at))); box.appendChild(meta);

        if (isTesti(m)) {
            var banner = el('div', 'adm-banner'); banner.appendChild(icon('quote'));
            var t = el('div', 'txt'); t.appendChild(el('b', '', 'This visitor sent a testimonial.')); t.appendChild(el('span', '', 'Read it, tidy it up if you like, then add it to the site. It only appears after you approve it.')); banner.appendChild(t);
            banner.appendChild(A.btn('Add to testimonials', 'btn--solid', function () {
                if (A.openItemForm) A.openItemForm('testimonials', null, { prefill: { name: m.name, role: testiRole(m), quote: m.message, published: true }, onSaved: function () { if (m.status === 'new' || m.status === 'read') setStatus([m.id], 'replied', true); toast('Added to testimonials'); } });
            }, 'plus'));
            box.appendChild(banner);
        }
        box.appendChild(el('div', 'adm-body-text', m.message));

        var actions = el('div', 'adm-actions');
        var reply = el('a', 'btn btn--solid btn--sm'); reply.appendChild(icon('mail')); reply.appendChild(el('span', '', 'Reply by e-mail'));
        reply.href = 'mailto:' + m.email + '?subject=' + encodeURIComponent('Re: ' + (m.subject || 'your message')) + '&body=' + encodeURIComponent('\n\n--- ' + m.name + ' wrote on ' + fullDate(m.created_at) + ' ---\n' + m.message);
        reply.addEventListener('click', function () { if (m.status === 'new' || m.status === 'read') setStatus([m.id], 'replied'); });
        actions.appendChild(reply);
        STATUSES.forEach(function (s) { var c = el('button', 'adm-pill' + (m.status === s ? ' active' : ''), s[0].toUpperCase() + s.slice(1)); c.type = 'button'; c.addEventListener('click', function () { setStatus([m.id], s); }); actions.appendChild(c); });
        var del = el('button', 'adm-pill danger'); del.type = 'button'; del.appendChild(icon('trash')); del.appendChild(el('span', '', 'Delete')); del.addEventListener('click', function () { removeMany([m.id]); });
        actions.appendChild(del); box.appendChild(actions);

        var note = el('div', 'adm-note');
        var lab = el('label'); lab.htmlFor = 'note'; lab.appendChild(el('span', '', 'Private note')); var saved = el('span', 'state'); saved.id = 'note-state'; lab.appendChild(saved);
        var ta = el('textarea'); ta.id = 'note'; ta.maxLength = 2000; ta.value = m.admin_note || ''; ta.placeholder = 'Only you can see this…';
        ta.addEventListener('input', function () { saved.textContent = 'unsaved'; clearTimeout(noteTimer); noteTimer = setTimeout(function () { saveNote(m.id, ta.value); }, 900); });
        ta.addEventListener('blur', function () { clearTimeout(noteTimer); if (((byId(m.id) || {}).admin_note || '') !== ta.value) saveNote(m.id, ta.value); });
        note.appendChild(lab); note.appendChild(ta); box.appendChild(note);
        box.scrollTop = 0;
    }

    /* ---------- actions ---------- */
    function select(id) {
        selectedId = id; var m = byId(id); renderAll();
        if (m && m.status === 'new') setStatus([id], 'read', true);
    }
    function setStatus(ids, status, quiet) {
        var changed = ids.map(byId).filter(function (m) { return m && m.status !== status; });
        if (!changed.length) return;
        var prev = changed.map(function (m) { return [m, m.status]; });
        changed.forEach(function (m) { m.status = status; }); renderAll();
        sb.from('messages').update({ status: status }).in('id', changed.map(function (m) { return m.id; })).then(function (res) {
            if (res.error) { prev.forEach(function (x) { x[0].status = x[1]; }); renderAll(); toast('Could not update', { error: true }); return; }
            if (!quiet) toast(changed.length > 1 ? changed.length + ' messages marked ' + status : 'Marked ' + status, { undo: function () { prev.forEach(function (x) { sb.from('messages').update({ status: x[1] }).eq('id', x[0].id).then(function () {}); x[0].status = x[1]; }); renderAll(); } });
        });
    }
    function markAllRead() { setStatus(messages.filter(function (m) { return m.status === 'new'; }).map(function (m) { return m.id; }), 'read'); }
    function saveNote(id, text) {
        var m = byId(id); if (!m) return; var value = text.trim() === '' ? null : text;
        sb.from('messages').update({ admin_note: value }).eq('id', id).then(function (res) {
            if (res.error) { toast('Could not save note', { error: true }); return; }
            m.admin_note = value; var s = $('#note-state'); if (s) s.textContent = 'saved';
        });
    }
    function removeMany(ids) {
        if (!ids.length) return;
        A.confirm({ title: ids.length > 1 ? 'Delete ' + ids.length + ' messages?' : 'Delete this message?', body: 'This cannot be undone. Consider archiving instead if you might need it later.', ok: 'Delete', danger: true }).then(function (ok) {
            if (!ok) return;
            sb.from('messages').delete().in('id', ids).then(function (res) {
                if (res.error) { toast('Could not delete', { error: true }); return; }
                messages = messages.filter(function (m) { return ids.indexOf(m.id) === -1; });
                if (ids.indexOf(selectedId) !== -1) selectedId = null; picked = {}; renderAll(); toast(ids.length > 1 ? ids.length + ' messages deleted' : 'Message deleted');
            });
        });
    }
    function exportCsv() {
        var rows = [['Received', 'Name', 'E-mail', 'Subject', 'Message', 'Status', 'Note']];
        visible().forEach(function (m) { rows.push([m.created_at, m.name, m.email, m.subject || '', m.message, m.status, m.admin_note || '']); });
        A.download('messages-' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'text/csv;charset=utf-8');
        toast('Exported ' + (rows.length - 1) + ' messages');
    }

    view.key = function (e) {
        var items = visible(); if (!items.length) return false;
        var i = items.findIndex(function (m) { return m.id === selectedId; });
        if (e.key === 'j' || e.key === 'ArrowDown') { select(items[Math.min(items.length - 1, i + 1)].id); return true; }
        if (e.key === 'k' || e.key === 'ArrowUp') { select(items[Math.max(0, i - 1)].id); return true; }
        if (e.key === 'a' && selectedId) { var m = byId(selectedId); setStatus([selectedId], m.status === 'archived' ? 'read' : 'archived'); return true; }
        if (e.key === 'u' && selectedId) { setStatus([selectedId], 'new'); return true; }
        if (e.key === 'Escape' && selectedId) { selectedId = null; renderAll(); return true; }
        return false;
    };

    A.register(view);
    A.addCommands(function () { return [
        { label: 'Mark all messages as read', group: 'Actions', icon: 'eye', run: function () { if (loaded) markAllRead(); else A.go('inbox'); } },
        { label: 'Export messages (CSV)', group: 'Actions', icon: 'download', run: function () { A.go('inbox'); setTimeout(exportCsv, 400); } }
    ]; });
    A.addSearch(function (words) {
        return messages.filter(function (m) { var t = (m.name + ' ' + m.email + ' ' + (m.subject || '') + ' ' + m.message).toLowerCase(); return words.every(function (w) { return t.indexOf(w) !== -1; }); }).slice(0, 5)
            .map(function (m) { return { label: m.name + ': ' + (m.subject || m.message).replace(/\s+/g, ' ').slice(0, 50), group: 'Messages', icon: 'mail', hint: when(m.created_at), run: function () { A.go('inbox', { open: m.id }); } }; });
    });
    // preload the unread count for the sidebar badge
    window.addEventListener('adm:ready', function () { if (!loaded) load(); });
})();
