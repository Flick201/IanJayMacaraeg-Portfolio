/* Insights: anonymous visit counters (page views, video plays, project previews) from the `stats` table. */
(function () {
    'use strict';
    var A = window.__adm; if (!A) return;
    var sb = A.sb, el = A.el, icon = A.icon;

    var range = 30, metric = 'page', rows = null, error = null, msgCounts = null;
    var view = { id: 'insights', title: 'Insights', icon: 'chart', order: 70 };
    var PAGE_NAME = { home: 'Home', projects: 'Projects', about: 'About', stack: 'My full stack', contact: 'Contact' };

    function pad(n) { return String(n).padStart(2, '0'); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    function sum(list) { return list.reduce(function (a, x) { return a + x.n; }, 0); }

    view.mount = function (root) { view.root = root; view.body = el('div'); root.appendChild(view.body); };
    view.reset = function () { rows = null; error = null; msgCounts = null; };
    view.show = function () { render(); load(); };

    function load() {
        var since = iso(addDays(new Date(), -(range * 2) + 1)), cur = addDays(new Date(), -range + 1).toISOString(), prev = addDays(new Date(), -range * 2 + 1).toISOString();
        var q = sb.from('stats').select('day,kind,label,n').gte('day', since).limit(20000);
        var mc = sb.from('messages').select('id', { count: 'exact', head: true }).gte('created_at', cur);
        var mp = sb.from('messages').select('id', { count: 'exact', head: true }).gte('created_at', prev).lt('created_at', cur);
        Promise.all([q, mc, mp]).then(function (r) {
            if (r[0].error) { error = (r[0].error.code === '42P01' || r[0].error.code === 'PGRST205' || /does not exist|schema cache/i.test(r[0].error.message)) ? 'setup' : r[0].error.message; rows = []; }
            else { error = null; rows = r[0].data || []; }
            msgCounts = { cur: r[1].count || 0, prev: r[2].count || 0 };
            render();
        });
    }

    function render() {
        if (!view.body) return;
        var b = view.body; b.textContent = '';
        var seg = el('div', 'adm-seg adm-seg--text'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Time range');
        [7, 30, 90].forEach(function (n) {
            var x = el('button', n === range ? 'active' : '', 'Last ' + n + ' days'); x.type = 'button'; x.setAttribute('aria-pressed', n === range ? 'true' : 'false');
            x.addEventListener('click', function () { range = n; rows = null; render(); load(); }); seg.appendChild(x);
        });
        b.appendChild(A.head('Insights', 'Anonymous counters: no cookies, no personal data, and your own visits are left out.', [seg]));
        if (rows === null) { b.appendChild(el('div', 'adm-empty', 'Loading…')); return; }
        if (error === 'setup') {
            var c = el('div', 'adm-setup'); c.appendChild(icon('info', 'big')); c.appendChild(el('h3', '', 'One-time setup needed'));
            c.appendChild(el('p', '', 'The visit counter is not set up in your database yet. Open the Supabase SQL editor, paste the contents of supabase/extras.sql and run it. Counting starts as soon as it exists.'));
            var a = el('a', 'btn btn--sm btn--solid', 'Open Supabase SQL editor'); a.href = 'https://supabase.com/dashboard/project/nqhnbxsamfyfjgmlufcs/sql/new'; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a);
            b.appendChild(c); return;
        }
        if (error) { b.appendChild(el('div', 'adm-error-box', 'Could not load: ' + error)); return; }

        var start = iso(addDays(new Date(), -range + 1));
        var cur = rows.filter(function (r) { return r.day >= start; }), prev = rows.filter(function (r) { return r.day < start; });
        function by(kind, list) { return list.filter(function (r) { return r.kind === kind; }); }
        function delta(c, p) { if (!p) return c ? 'new' : ''; var d = Math.round((c - p) / p * 100); return (d >= 0 ? '+' : '') + d + '% vs the period before'; }

        var cards = el('div', 'adm-stats');
        [['Page views', 'page'], ['Video plays', 'video'], ['Project previews', 'preview']].forEach(function (m) {
            var c1 = sum(by(m[1], cur)), p1 = sum(by(m[1], prev));
            var a = el('button', 'adm-stat' + (metric === m[1] ? ' sel' : '')); a.type = 'button'; a.appendChild(el('span', 'k', m[0])); a.appendChild(el('b', 'v', String(c1))); a.appendChild(el('span', 'sub', delta(c1, p1)));
            a.addEventListener('click', function () { metric = m[1]; render(); }); cards.appendChild(a);
        });
        var mc = el('div', 'adm-stat'); mc.appendChild(el('span', 'k', 'Messages received')); mc.appendChild(el('b', 'v', String(msgCounts ? msgCounts.cur : 0))); mc.appendChild(el('span', 'sub', msgCounts ? delta(msgCounts.cur, msgCounts.prev) : '')); cards.appendChild(mc);
        b.appendChild(cards);

        // daily chart for the selected counter
        var panel = el('div', 'adm-panel'); var lab = { page: 'Page views', video: 'Video plays', preview: 'Project previews' }[metric];
        panel.appendChild(el('h3', '', lab + ' per day'));
        var days = []; for (var i = range - 1; i >= 0; i--) days.push(iso(addDays(new Date(), -i)));
        var totals = days.map(function (d) { return sum(by(metric, cur).filter(function (r) { return r.day === d; })); });
        var max = Math.max.apply(null, totals.concat([1]));
        var chart = el('div', 'adm-chart'); chart.style.gap = range === 7 ? '12px' : range === 30 ? '4px' : '2px'; chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', lab + ' per day over the last ' + range + ' days. Total ' + sum(by(metric, cur)) + '.');
        days.forEach(function (d, k) {
            var col = el('div', 'bar'); var dt = new Date(d + 'T00:00:00');
            col.title = dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ': ' + totals[k];
            var fill = el('i'); fill.style.height = Math.max(totals[k] ? 4 : 1, totals[k] / max * 100) + '%'; col.appendChild(fill); chart.appendChild(col);
        });
        panel.appendChild(chart);
        var axis = el('div', 'adm-axis'); axis.appendChild(el('span', '', new Date(days[0] + 'T00:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' }))); axis.appendChild(el('span', '', 'today')); panel.appendChild(axis);
        b.appendChild(panel);

        // top lists
        var cols = el('div', 'adm-cols');
        function top(title, kind, nice) {
            var p = el('div', 'adm-panel'); p.appendChild(el('h3', '', title));
            var map = {}; by(kind, cur).forEach(function (r) { map[r.label] = (map[r.label] || 0) + r.n; });
            var list = Object.keys(map).map(function (k) { return [k, map[k]]; }).sort(function (a, b2) { return b2[1] - a[1]; }).slice(0, 8);
            if (!list.length) { p.appendChild(el('p', 'adm-muted', 'Nothing counted in this period yet.')); return p; }
            var mx = list[0][1];
            list.forEach(function (x) {
                var r = el('div', 'adm-toprow'); var n = el('span', 'name', nice ? (nice[x[0]] || x[0]) : x[0]); n.title = x[0]; r.appendChild(n);
                var bar = el('span', 'meter'); var f = el('i'); f.style.width = Math.max(4, x[1] / mx * 100) + '%'; bar.appendChild(f); r.appendChild(bar); r.appendChild(el('b', '', String(x[1]))); p.appendChild(r);
            });
            return p;
        }
        cols.appendChild(top('Most visited pages', 'page', PAGE_NAME));
        cols.appendChild(top('Most played videos', 'video'));
        b.appendChild(cols);
        var c2 = el('div', 'adm-cols'); c2.appendChild(top('Most previewed projects', 'preview')); b.appendChild(c2);
    }

    A.register(view);
})();
