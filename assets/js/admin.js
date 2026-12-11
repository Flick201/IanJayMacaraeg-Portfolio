/* Private inbox for the portfolio (admin.html).
   Talks to Supabase with the publishable key; Row Level Security + the admins table decide who may read anything. */
(function () {
    'use strict';

    var cfg = window.SITE_CONFIG || {};
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

    var views = { login: $('#login'), app: $('#app'), denied: $('#denied') };
    function show(name) { Object.keys(views).forEach(function (k) { views[k].classList.toggle('adm-hidden', k !== name); }); }

    if (!window.supabase || !cfg.supabaseUrl) { show('denied'); $('#denied-msg').textContent = 'The inbox could not start (library or settings missing).'; return; }
    var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

    // shared with admin-content.js (videos and web projects)
    window.__adm = { sb: sb, el: el, $: $, $$: $$, toast: null };
    var currentTab = 'inbox';
    function setTab(t) {
        currentTab = t;
        $$('.adm-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t ? 'true' : 'false'); });
        $('.adm-body').classList.toggle('adm-hidden', t !== 'inbox');
        $('#content-view').classList.toggle('adm-hidden', t === 'inbox');
        $('#export').classList.toggle('adm-hidden', t !== 'inbox');
        window.dispatchEvent(new CustomEvent('adm:tab', { detail: t }));
    }
    $$('.adm-tab').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });

    var STATUSES = ['new', 'read', 'replied', 'archived'];
    var messages = [];
    var filter = 'all';
    var query = '';
    var selectedId = null;
    var channel = null;
    var confirmDelete = false;
    var noteTimer = null;

    /* ---------- helpers ---------- */
    function toast(msg) {  /* exported below */
        var t = el('div', 'adm-toast', msg); t.setAttribute('role', 'status'); document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3200);
    }
    window.__adm.toast = toast;
    function when(iso) {
        var d = new Date(iso), now = new Date();
        var sameDay = d.toDateString() === now.toDateString();
        if (sameDay) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        var diff = (now - d) / 86400000;
        if (diff < 7) return d.toLocaleDateString([], { weekday: 'short' });
        return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
    }
    function fullDate(iso) { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
    function byId(id) { return messages.filter(function (m) { return m.id === id; })[0]; }
    function visible() {
        var q = query.trim().toLowerCase();
        return messages.filter(function (m) {
            if (filter !== 'all' && m.status !== filter) return false;
            if (!q) return true;
            return (m.name + ' ' + m.email + ' ' + (m.subject || '') + ' ' + m.message).toLowerCase().indexOf(q) !== -1;
        });
    }

    /* ---------- sign in ---------- */
    $('#login-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = $('#login-btn'), err = $('#login-error');
        err.textContent = ''; btn.disabled = true; btn.firstElementChild.textContent = 'Signing in…';
        sb.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value }).then(function (res) {
            btn.disabled = false; btn.firstElementChild.textContent = 'Sign in';
            if (res.error) { err.textContent = 'Wrong e-mail or password.'; return; }
            $('#password').value = '';
            enter(res.data.session);
        });
    });
    function signOut() {
        if (channel) { sb.removeChannel(channel); channel = null; }
        sb.auth.signOut().then(function () { messages = []; selectedId = null; setTab('inbox'); window.dispatchEvent(new Event('adm:signout')); show('login'); });
    }
    $('#signout').addEventListener('click', signOut);
    $('#denied-signout').addEventListener('click', signOut);

    /* ---------- load ---------- */
    function enter(session) {
        if (!session) { show('login'); return; }
        $('#who').textContent = session.user.email || '';
        sb.from('admins').select('user_id').maybeSingle().then(function (res) {
            if (res.error || !res.data) { show('denied'); return; }
            show('app');
            window.dispatchEvent(new Event('adm:ready'));
            return load();
        });
    }
    function load() {
        return sb.from('messages').select('*').order('created_at', { ascending: false }).limit(1000).then(function (res) {
            if (res.error) { toast('Could not load messages'); return; }
            messages = res.data || [];
            renderAll();
            subscribe();
        });
    }
    function subscribe() {
        if (channel) return;
        channel = sb.channel('inbox').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, function (p) {
            if (p.eventType === 'INSERT') {
                if (!byId(p.new.id)) { messages.unshift(p.new); toast('New message from ' + p.new.name); }
            } else if (p.eventType === 'UPDATE') {
                var i = messages.findIndex(function (m) { return m.id === p.new.id; });
                if (i !== -1) messages[i] = p.new;
            } else if (p.eventType === 'DELETE') {
                messages = messages.filter(function (m) { return m.id !== p.old.id; });
                if (selectedId === p.old.id) selectedId = null;
            }
            renderAll();
        }).subscribe();
    }

    /* ---------- render ---------- */
    function renderAll() { renderCounts(); renderList(); renderDetail(); }

    function renderCounts() {
        var counts = { all: messages.length, new: 0, read: 0, replied: 0, archived: 0 };
        messages.forEach(function (m) { counts[m.status] = (counts[m.status] || 0) + 1; });
        $$('.adm-filter').forEach(function (b) {
            b.classList.toggle('active', b.dataset.filter === filter);
            $('b', b).textContent = counts[b.dataset.filter] || 0;
        });
        document.title = (counts.new ? '(' + counts.new + ') ' : '') + 'Inbox';
    }

    function renderList() {
        var list = $('#list'); list.textContent = '';
        var items = visible();
        if (!items.length) {
            list.appendChild(el('div', 'adm-empty', messages.length ? 'No messages match.' : 'No messages yet. New ones appear here live.'));
            return;
        }
        items.forEach(function (m) {
            var b = el('button', 'adm-item' + (m.id === selectedId ? ' selected' : '') + (m.status === 'new' ? ' is-new' : ''));
            b.type = 'button'; b.dataset.id = m.id;
            var r1 = el('div', 'row');
            var from = el('div', 'from'); from.appendChild(el('i', 'dot ' + m.status)); from.appendChild(el('span', '', m.name));
            r1.appendChild(from); r1.appendChild(el('span', 'when', when(m.created_at)));
            b.appendChild(r1);
            b.appendChild(el('div', 'subj', m.subject || '(no subject)'));
            b.appendChild(el('div', 'snip', m.message.replace(/\s+/g, ' ')));
            b.addEventListener('click', function () { select(m.id); });
            list.appendChild(b);
        });
    }

    function renderDetail() {
        var box = $('#detail'); box.textContent = '';
        var m = selectedId && byId(selectedId);
        if (!m) { box.classList.remove('open'); var ph = el('div', 'placeholder'); ph.appendChild(el('p', '', 'Select a message to read it.')); box.appendChild(ph); return; }
        box.classList.add('open');

        var back = el('button', 'adm-mobile-back', '← Inbox'); back.type = 'button';
        back.addEventListener('click', function () { selectedId = null; renderAll(); });
        box.appendChild(back);

        box.appendChild(el('h2', '', m.subject || '(no subject)'));
        var meta = el('div', 'adm-meta');
        meta.appendChild(el('span', '', m.name));
        var mail = el('a', '', m.email); mail.href = 'mailto:' + m.email; meta.appendChild(mail);
        meta.appendChild(el('span', '', fullDate(m.created_at)));
        box.appendChild(meta);

        box.appendChild(el('div', 'adm-body-text', m.message));

        var actions = el('div', 'adm-actions');
        var reply = el('a', 'btn btn--solid btn--sm', 'Reply by e-mail');
        reply.href = 'mailto:' + m.email + '?subject=' + encodeURIComponent('Re: ' + (m.subject || 'your message')) + '&body=' + encodeURIComponent('\n\n--- ' + m.name + ' wrote on ' + fullDate(m.created_at) + ' ---\n' + m.message);
        reply.addEventListener('click', function () { if (m.status === 'new' || m.status === 'read') setStatus(m.id, 'replied'); });
        actions.appendChild(reply);
        STATUSES.forEach(function (s) {
            var c = el('button', 'adm-chip' + (m.status === s ? ' active' : ''), s[0].toUpperCase() + s.slice(1)); c.type = 'button';
            c.addEventListener('click', function () { setStatus(m.id, s); });
            actions.appendChild(c);
        });
        var del = el('button', 'adm-chip danger' + (confirmDelete ? ' confirm' : ''), confirmDelete ? 'Click again to delete' : 'Delete'); del.type = 'button';
        del.addEventListener('click', function () {
            if (!confirmDelete) { confirmDelete = true; renderDetail(); setTimeout(function () { confirmDelete = false; renderDetail(); }, 4000); return; }
            remove(m.id);
        });
        actions.appendChild(del);
        box.appendChild(actions);

        var note = el('div', 'adm-note');
        var lab = el('label'); lab.htmlFor = 'note'; lab.appendChild(el('span', '', 'Private note')); var saved = el('span', '', ''); saved.id = 'note-state'; lab.appendChild(saved);
        var ta = el('textarea'); ta.id = 'note'; ta.maxLength = 2000; ta.value = m.admin_note || ''; ta.placeholder = 'Only you can see this…';
        ta.addEventListener('input', function () { $('#note-state').textContent = 'unsaved'; clearTimeout(noteTimer); noteTimer = setTimeout(function () { saveNote(m.id, ta.value); }, 900); });
        ta.addEventListener('blur', function () { clearTimeout(noteTimer); if (((byId(m.id) || {}).admin_note || '') !== ta.value) saveNote(m.id, ta.value); });
        note.appendChild(lab); note.appendChild(ta); box.appendChild(note);
        box.scrollTop = 0;
    }

    /* ---------- actions ---------- */
    function select(id) {
        selectedId = id; confirmDelete = false;
        var m = byId(id);
        renderAll();
        if (m && m.status === 'new') setStatus(id, 'read', true);
    }
    function setStatus(id, status, quiet) {
        var m = byId(id); if (!m || m.status === status) return;
        var prev = m.status; m.status = status; renderAll();
        sb.from('messages').update({ status: status }).eq('id', id).then(function (res) {
            if (res.error) { m.status = prev; renderAll(); toast('Could not update'); }
            else if (!quiet) toast('Marked ' + status);
        });
    }
    function saveNote(id, text) {
        var m = byId(id); if (!m) return;
        var value = text.trim() === '' ? null : text;
        sb.from('messages').update({ admin_note: value }).eq('id', id).then(function (res) {
            if (res.error) { toast('Could not save note'); return; }
            m.admin_note = value; var s = $('#note-state'); if (s) s.textContent = 'saved';
        });
    }
    function remove(id) {
        sb.from('messages').delete().eq('id', id).then(function (res) {
            if (res.error) { toast('Could not delete'); return; }
            messages = messages.filter(function (m) { return m.id !== id; });
            selectedId = null; confirmDelete = false; renderAll(); toast('Message deleted');
        });
    }

    /* ---------- filters, search, export ---------- */
    $$('.adm-filter').forEach(function (b) { b.addEventListener('click', function () { filter = b.dataset.filter; renderAll(); }); });
    $('#search').addEventListener('input', function (e) { query = e.target.value; renderList(); });
    $('#export').addEventListener('click', function () {
        var rows = [['Received', 'Name', 'E-mail', 'Subject', 'Message', 'Status', 'Note']];
        visible().forEach(function (m) { rows.push([m.created_at, m.name, m.email, m.subject || '', m.message, m.status, m.admin_note || '']); });
        var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
        var a = el('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })); a.download = 'messages-' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a); a.click(); a.remove(); toast('Exported ' + (rows.length - 1) + ' messages');
    });
    $('#theme').addEventListener('click', function () {
        var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) {}
    });
    document.addEventListener('keydown', function (e) {
        if (views.app.classList.contains('adm-hidden') || currentTab !== 'inbox') return;
        var tag = (document.activeElement || {}).tagName;
        if (/INPUT|TEXTAREA/.test(tag)) { if (e.key === 'Escape') document.activeElement.blur(); return; }
        var items = visible(); if (!items.length) return;
        var i = items.findIndex(function (m) { return m.id === selectedId; });
        if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); select(items[Math.min(items.length - 1, i + 1)].id); }
        else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); select(items[Math.max(0, i - 1)].id); }
        else if (e.key === 'a' && selectedId) { var m = byId(selectedId); setStatus(selectedId, m.status === 'archived' ? 'read' : 'archived'); }
        else if (e.key === 'Escape') { selectedId = null; renderAll(); }
    });

    /* ---------- start ---------- */
    sb.auth.getSession().then(function (res) { enter(res.data && res.data.session); });
    sb.auth.onAuthStateChange(function (event) { if (event === 'SIGNED_OUT') show('login'); });
})();
