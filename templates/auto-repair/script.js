/* =====================================================================
   APEXLINE AUTO WORKS: behaviour
   Vanilla JS, no dependencies. Sections:
   0.  Config (currency, hours, units) and helpers
   1.  Shared booking store
   2.  Header, nav drawer, scroll-spy
   3.  Reveal on scroll, odometer counters
   4.  Hero gauge, shop open/closed status
   5.  Services
   6.  Warning light guide
   7.  Maintenance planner
   8.  Booking widget
   9.  Detailing packages
   10. Before / after slider
   11. Receipt ("show me the old part")
   12. Reviews carousel, FAQ accordion, contact form
   13. Sticky book bar, boot
   ===================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     0. CONFIG: edit these for a real client
     ------------------------------------------------------------------ */
  const CURRENCY = '$';                       // used everywhere, including every [data-cur] in the HTML
  const CONFIG = {
    distUnit: 'mi',                           // odometer unit in the planner
    tz: 'America/Los_Angeles',                // shop time zone, so open/closed is right for every visitor
    pickupFee: 25,                            // pick-up service surcharge
    waitMaxHours: 3,                          // longest job offered as "wait while you service"
    shop: { name: 'Apexline Auto Works', address: '418 Fulton Row, Harbor Point, OR 97000', phone: '(555) 014-2290', email: 'hello@apexline.example', domain: 'apexline.example' },
    // Opening hours in minutes after midnight, by weekday (0 = Sunday). null = closed.
    hours: { 0: null, 1: [450, 1080], 2: [450, 1080], 3: [450, 1080], 4: [450, 1080], 5: [450, 1080], 6: [480, 960] },
    dropOffEvery: 60                          // minutes between drop-off slots
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const money = (n, d = 0) => CURRENCY + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pad = (n) => String(n).padStart(2, '0');
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const liveEl = $('#live');
  function announce(msg) {
    if (!liveEl) return;
    liveEl.textContent = '';
    setTimeout(() => { liveEl.textContent = msg; }, 60);
  }

  function hoursText(h) {
    const mins = Math.round(h * 60);
    if (mins < 60) return `${mins} min`;
    const hr = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${hr} hr ${m} min` : `${hr} hr`;
  }

  function fmtTime(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
  }

  /* Number tween. Falls back to the final value when motion is reduced or the
     tab is hidden (requestAnimationFrame does not run then). */
  function tween(owner, from, to, dur, apply) {
    const id = (owner._tw = (owner._tw || 0) + 1);
    if (reduced() || document.hidden || dur <= 0 || from === to) { apply(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (owner._tw !== id) return;
      const p = Math.min(1, (now - t0) / dur);
      apply(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (owner._tw === id) apply(to); }, dur + 150);
  }

  function goTo(sel) {
    const el = $(sel);
    if (el) el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }

  function applyCurrency() {
    $$('[data-cur]').forEach((el) => { el.textContent = CURRENCY; });
    const pu = $('#pickup-price');
    if (pu) pu.textContent = `+${money(CONFIG.pickupFee)}`;
  }

  /* Shop clock: current weekday/date/minutes in the shop's own time zone */
  function shopNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: CONFIG.tz, weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { dow, y: +get('year'), m: +get('month'), d: +get('day'), min: (+get('hour') % 24) * 60 + +get('minute') };
  }

  /* ------------------------------------------------------------------
     1. SHARED BOOKING STORE
     Services come from the .svc cards in the HTML (data-* attributes), so
     prices live in one place. The detailing tiers add one extra "detail" item.
     ------------------------------------------------------------------ */
  const Store = {
    catalog: new Map(),
    sel: new Set(),
    detail: null,
    pkg: null,
    subs: [],
    subscribe(fn) { this.subs.push(fn); },
    emit() { this.subs.forEach((fn) => fn()); },
    has(id) { return this.sel.has(id); },
    count() { return this.sel.size + (this.detail ? 1 : 0); },
    items() {
      const list = [...this.sel].map((id) => this.catalog.get(id)).filter(Boolean);
      return this.detail ? list.concat(this.detail) : list;
    },
    estimate() {
      return this.items().reduce((t, s) => ({ from: t.from + s.from, to: t.to + s.to, hours: t.hours + s.hours }), { from: 0, to: 0, hours: 0 });
    },
    add(id) { if (this.catalog.has(id) && !this.sel.has(id)) { this.sel.add(id); this.emit(); } },
    remove(id) { if (this.sel.delete(id)) this.emit(); },
    toggle(id) { this.has(id) ? this.remove(id) : this.add(id); },
    setDetail(d) { this.detail = d; this.emit(); },
    clear() { this.sel.clear(); this.detail = null; this.pkg = null; this.emit(); }
  };

  function initCatalog() {
    $$('.svc[data-service]').forEach((card) => {
      const d = card.dataset;
      Store.catalog.set(d.service, { id: d.service, name: d.name, from: +d.from, to: +d.to, hours: +d.hours, card });
    });
  }

  /* Badge counts in the header and the sticky bar */
  function initCounts() {
    const badges = $$('[data-book-count]');
    const sr = $('[data-book-count-sr]');
    const label = $('[data-book-count-label]');
    let last = 0;
    Store.subscribe(() => {
      const n = Store.count();
      const text = n === 0 ? 'No services selected' : `${n} service${n === 1 ? '' : 's'} selected`;
      badges.forEach((b) => {
        b.textContent = n;
        if (b.closest('.hdr-book')) b.hidden = n === 0;
        if (n !== last) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
      });
      if (sr) sr.textContent = text;
      if (label) label.textContent = text;
      last = n;
    });
  }

  /* ------------------------------------------------------------------
     2. HEADER, NAV DRAWER, SCROLL-SPY
     ------------------------------------------------------------------ */
  const bookbarState = { inBooking: false, navOpen: false };
  function syncBookbar() {
    const bar = $('#bookbar');
    if (bar) bar.classList.toggle('is-hidden', bookbarState.inBooking || bookbarState.navOpen);
  }

  function initNav() {
    const toggle = $('#nav-toggle');
    const nav = $('#site-nav');
    const scrim = $('#nav-scrim');
    if (!toggle || !nav) return;
    const background = [$('#main'), $('.footer'), $('#bookbar'), $('.skip'), $('.demo-chip')].filter(Boolean);
    const desktop = window.matchMedia('(min-width: 1080px)');
    let open = false;

    const focusables = () => $$('a[href], button:not([disabled])', nav).filter((el) => el.offsetParent !== null);

    function setOpen(next, returnFocus = true) {
      if (open === next) return;
      open = next;
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      scrim.hidden = !open;
      document.documentElement.classList.toggle('no-scroll', open);
      background.forEach((el) => { el.inert = open; });
      bookbarState.navOpen = open;
      syncBookbar();
      if (open) {
        const f = focusables();
        if (f.length) f[0].focus();
      } else if (returnFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener('click', () => setOpen(!open));
    $('[data-nav-close]', nav).addEventListener('click', () => setOpen(false));
    scrim.addEventListener('click', () => setOpen(false));
    $$('a', nav).forEach((a) => a.addEventListener('click', () => setOpen(false, false)));
    desktop.addEventListener('change', (e) => { if (e.matches) setOpen(false, false); });

    document.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!nav.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    });
  }

  /* Header solid state, active-section highlighting, hero needle (one throttled scroll handler) */
  function initScroll(hero) {
    const header = $('#site-header');
    const links = $$('.nav__link');
    const sections = $$('main > section[id]');
    // Sections without their own nav link highlight a neighbour
    const alias = { booking: null, results: 'detailing', faq: 'reviews', top: null };
    let lastRun = 0;
    let timer = 0;

    function run() {
      lastRun = performance.now();
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 24);
      const line = (header.offsetHeight || 64) + window.innerHeight * 0.3;
      let current = null;
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.id; });
      const target = current in alias ? alias[current] : current;
      links.forEach((a) => {
        const on = a.getAttribute('href') === `#${target}`;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      if (hero) hero.onScroll(y);
    }
    function onScroll() {
      const wait = 50 - (performance.now() - lastRun);
      if (wait <= 0) run();
      else if (!timer) timer = setTimeout(() => { timer = 0; run(); }, wait);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    run();
  }

  /* ------------------------------------------------------------------
     3. REVEAL ON SCROLL, ODOMETERS
     ------------------------------------------------------------------ */
  function buildOdometer(el) {
    const text = el.textContent.trim();
    el.textContent = '';
    el._cols = [];
    [...text].forEach((ch) => {
      if (/\d/.test(ch)) {
        const wrap = document.createElement('span');
        wrap.className = 'odo__d';
        wrap.setAttribute('aria-hidden', 'true');
        const strip = document.createElement('span');
        strip.className = 'odo__r';
        for (let i = 0; i < 20; i += 1) {
          const s = document.createElement('span');
          s.textContent = i % 10;
          strip.appendChild(s);
        }
        wrap.appendChild(strip);
        el.appendChild(wrap);
        el._cols.push({ strip, target: 10 + Number(ch) });
      } else {
        const sep = document.createElement('span');
        sep.className = 'odo__sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = ch;
        el.appendChild(sep);
      }
    });
  }
  function runOdometer(el) {
    if (el._ran) return;
    el._ran = true;
    el._cols.forEach((c, i) => {
      c.strip.style.setProperty('--dd', `${i * 110}ms`);
      c.strip.style.setProperty('--n', c.target);
    });
  }

  function initReveal() {
    $$('[data-stagger]').forEach((parent) => {
      $$(':scope > [data-reveal]', parent).forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 8) * 80}ms`));
    });
    const els = $$('[data-reveal]');
    const odos = $$('.odo[data-count]');
    odos.forEach(buildOdometer);
    const show = (el) => el.classList.add('is-in');

    if (!('IntersectionObserver' in window)) {
      els.forEach(show);
      odos.forEach(runOdometer);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));

    const ioOdo = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runOdometer(e.target); ioOdo.unobserve(e.target); } });
    }, { threshold: 0.4 });
    odos.forEach((el) => ioOdo.observe(el));

    // Safety sweep: nothing is ever left invisible
    function sweep(all) {
      els.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        if (all || el.getBoundingClientRect().top < window.innerHeight * 1.1) show(el);
      });
      odos.forEach((el) => { if (all || el.getBoundingClientRect().top < window.innerHeight) runOdometer(el); });
    }
    let t = 0;
    window.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => sweep(false), 200); }, { passive: true });
    window.addEventListener('load', () => setTimeout(() => sweep(false), 1200));
    setTimeout(() => sweep(false), 2500);
    setTimeout(() => sweep(true), 8000);
  }

  /* ------------------------------------------------------------------
     4. HERO GAUGE, SHOP STATUS
     Needle angle: -135deg = 0 rpm, +135deg = 8000 rpm (33.75deg per 1000).
     ------------------------------------------------------------------ */
  function initHero() {
    const needle = $('#hero-needle');
    const readout = $('#hero-rpm');
    const temp = $('#hero-temp');
    const fuel = $('#hero-fuel');
    if (!needle || !readout) return null;
    const IDLE = 0.9;
    let ready = reduced();

    const setRpm = (v) => {
      needle.style.setProperty('--a', `${-135 + v * 33.75}deg`);
      readout.textContent = v.toFixed(1);
    };
    const setAngle = (el, a) => el.style.setProperty('--a', `${a}deg`);

    if (!reduced()) {
      // Load sequence: needle sweeps to the redline and settles at idle
      needle.classList.add('is-sweep');
      setRpm(0);
      setAngle(temp, -90);
      setAngle(fuel, -90);
      setTimeout(() => {
        setRpm(7.9);
        tween(readout, 0, 7.9, 1100, (v) => { readout.textContent = v.toFixed(1); });
        setAngle(temp, -20);
        setAngle(fuel, 42);
      }, 500);
      setTimeout(() => {
        setRpm(IDLE);
        tween(readout, 7.9, IDLE, 900, (v) => { readout.textContent = v.toFixed(1); });
      }, 1750);
      setTimeout(() => { needle.classList.remove('is-sweep'); ready = true; }, 2800);
    }

    return {
      // Scroll raises the revs: idle at the top, about 7k at the bottom of the page
      onScroll(y) {
        if (!ready) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? clamp(y / max, 0, 1) : 0;
        setRpm(IDLE + p * 6.2);
      }
    };
  }

  function initStatus() {
    const leds = $$('[data-shop-led]');
    const chip = $('[data-shop-status]');
    const note = $('[data-open-note]');
    const rows = $$('#hours-list li');

    function nextOpen(now) {
      for (let i = 1; i <= 7; i += 1) {
        const dow = (now.dow + i) % 7;
        if (CONFIG.hours[dow]) return `${i === 1 ? 'tomorrow' : DAY_NAMES[dow]} at ${fmtTime(CONFIG.hours[dow][0])}`;
      }
      return 'soon';
    }
    function update() {
      const now = shopNow();
      const h = CONFIG.hours[now.dow];
      let state; let text; let hoursNote;
      if (h && now.min >= h[0] && now.min < h[1]) {
        if (h[1] - now.min <= 60) {
          state = 'soon';
          text = `Closing soon \u2014 last drop-off ${fmtTime(h[1] - 30)}`;
          hoursNote = `Closing soon, at ${fmtTime(h[1])}`;
        } else {
          state = 'open';
          text = 'Open now \u2014 bay available today';
          hoursNote = `Open now, closes ${fmtTime(h[1])}`;
        }
      } else {
        state = 'closed';
        const when = h && now.min < h[0] ? `today at ${fmtTime(h[0])}` : nextOpen(now);
        text = `Closed \u2014 opens ${when}`;
        hoursNote = `Closed, opens ${when}`;
      }
      leds.forEach((l) => { l.dataset.state = state; });
      if (chip) chip.textContent = text;
      if (note) note.textContent = hoursNote;
      rows.forEach((li) => {
        const today = Number(li.dataset.dow) === now.dow;
        li.classList.toggle('is-today', today);
        if (today) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current');
      });
    }
    update();
    setInterval(update, 60000);
  }

  /* ------------------------------------------------------------------
     5. SERVICES: "Add to booking" toggles
     ------------------------------------------------------------------ */
  function initServices() {
    Store.catalog.forEach((svc) => {
      const btn = $('.svc__add', svc.card);
      btn.addEventListener('click', () => {
        const adding = !Store.has(svc.id);
        Store.toggle(svc.id);
        const n = Store.count();
        announce(`${svc.name} ${adding ? 'added to' : 'removed from'} your booking. ${n} service${n === 1 ? '' : 's'} selected.`);
      });
    });
    Store.subscribe(() => {
      Store.catalog.forEach((svc) => {
        const on = Store.has(svc.id);
        const btn = $('.svc__add', svc.card);
        svc.card.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.textContent = on ? 'Added to booking' : 'Add to booking';
      });
    });
  }

  /* ------------------------------------------------------------------
     6. WARNING LIGHT GUIDE
     level: stop = Stop now, soon = Book soon, monitor = Monitor
     service: id of the .svc card the "Book this check" button adds
     ------------------------------------------------------------------ */
  const LEVELS = {
    stop: { label: 'Stop now', color: 'var(--red-on-dark)' },
    soon: { label: 'Book soon', color: 'var(--amber)' },
    monitor: { label: 'Monitor', color: 'var(--green)' }
  };
  const WARNINGS = {
    'check-engine': {
      name: 'Check engine', level: 'soon', service: 'diagnostics',
      mean: 'The engine computer has stored a fault in the engine, fuel or emissions system. A steady light can wait a few days. A flashing light means an active misfire, which can wreck the catalytic converter.',
      steps: ['If it is flashing, ease off the throttle and pull over safely. Do not keep driving hard.', 'If it is steady, check the fuel cap is tight, then keep trips short and smooth.', 'Book a diagnostic scan. We read the stored codes and give you a written fault report.']
    },
    'oil-pressure': {
      name: 'Oil pressure', level: 'stop', service: 'oil',
      mean: 'Oil is not circulating at a safe pressure. An engine run like this can be destroyed within minutes.',
      steps: ['Pull over as soon as it is safe and switch the engine off.', 'Once it has cooled for five minutes, check the dipstick. Do not restart if it reads dry.', 'Call roadside on (555) 014-2299 rather than driving it to us.']
    },
    battery: {
      name: 'Battery', level: 'soon', service: 'battery',
      mean: 'The charging system is not keeping the battery topped up. A failing alternator, a slipping belt or a worn battery are the usual causes. You have limited driving time before the car stalls.',
      steps: ['Switch off heated seats, the rear screen and the stereo to save power.', 'Drive straight to a safe place or to us. Do not switch the engine off on the way, it may not restart.', 'Book a battery and charging test.']
    },
    brake: {
      name: 'Brake', level: 'stop', service: 'brakes',
      mean: 'The handbrake is on, brake fluid is low, or there is a fault in the hydraulic system. Braking power may be reduced.',
      steps: ['Check the handbrake is fully released.', 'If the light stays on, stop safely. Do not drive on a soft or sinking pedal.', 'Call roadside for a tow, or book a brake inspection straight away.']
    },
    abs: {
      name: 'ABS', level: 'soon', service: 'brakes',
      mean: 'The anti-lock system has switched itself off. Normal brakes still work, but the wheels can lock in a hard stop or on wet roads.',
      steps: ['Leave extra following distance and brake earlier than usual.', 'If the main brake light is also on, stop and call us.', 'Book a brake check. A dirty wheel-speed sensor is a common, quick fix.']
    },
    'tyre-pressure': {
      name: 'Tyre pressure', level: 'monitor', service: 'tyres',
      mean: 'One or more tyres are at least a quarter below the recommended pressure. A cold snap or a slow puncture are the usual causes.',
      steps: ['Check all four tyres with a gauge, cold if you can.', 'Inflate to the pressure on the sticker inside the driver\u2019s door.', 'If the light is back within a week, you likely have a slow puncture. Book a tyre check.']
    },
    temperature: {
      name: 'Temperature', level: 'stop', service: 'oil',
      mean: 'The engine is overheating. Driving on can warp the cylinder head and turn a small repair into a very big one.',
      steps: ['Pull over, switch off and let it cool for at least 30 minutes.', 'Never open the radiator cap while it is hot. Check coolant only when cool.', 'Call roadside. Book a cooling system check once the car is safe to move.']
    },
    airbag: {
      name: 'Airbag', level: 'soon', service: 'diagnostics',
      mean: 'A fault has been found in the airbag or seatbelt pre-tensioner system. In a crash, the airbags may not deploy.',
      steps: ['The car is safe to drive, but book soon.', 'Do not try to reset it yourself or work near the airbag wiring.', 'Book a diagnostic scan. We read the airbag codes and quote the fix before any work starts.']
    },
    'power-steering': {
      name: 'Power steering', level: 'soon', service: 'suspension',
      mean: 'Steering assist is reduced or lost. The wheel still turns, but it is much heavier, especially at low speed.',
      steps: ['Slow down and allow extra room for turns and parking.', 'If your car has a fluid reservoir, check the level and top up only with the specified fluid.', 'Book a steering check. Leaks and worn pumps are common causes.']
    },
    dpf: {
      name: 'Diesel filter', level: 'monitor', service: 'diagnostics',
      mean: 'The diesel particulate filter is filling with soot. It clears itself on a longer, faster drive. Left alone it blocks and forces a costly clean or replacement.',
      steps: ['Take a 20 to 30 minute drive at steady highway speed, above 45 mph.', 'If the light is still on after two drives, avoid short trips.', 'Book a diagnostic. We can force a regeneration or clean the filter.']
    }
  };

  function initWarnings() {
    const grid = $('#lamp-grid');
    const panel = $('#warning-panel');
    const cluster = $('#cluster');
    if (!grid || !panel) return;
    const lamps = $$('.lamp', grid);
    let current = null;

    lamps.forEach((lamp) => {
      const w = WARNINGS[lamp.dataset.warning];
      lamp.style.setProperty('--lamp', LEVELS[w.level].color);
      lamp.addEventListener('click', () => select(lamp.dataset.warning));
    });

    function bookLabel(w) { return Store.has(w.service) ? 'Added. Continue to booking' : 'Book this check'; }

    function select(id) {
      const w = WARNINGS[id];
      current = id;
      const lvl = LEVELS[w.level];
      lamps.forEach((l) => l.setAttribute('aria-pressed', String(l.dataset.warning === id)));
      const href = $('use', lamps.find((l) => l.dataset.warning === id)).getAttribute('href');
      const segs = Object.entries(LEVELS).map(([key, v]) =>
        `<span class="urg__seg${key === w.level ? ' is-on' : ''}" style="--seg-c:${v.color}"><span>${v.label}</span></span>`).join('');
      panel.style.setProperty('--lamp-c', lvl.color);
      panel.innerHTML = `
        <div class="warn-panel__grid">
          <div>
            <div class="warn-panel__head">
              <span class="warn-panel__badge"><svg class="ico" aria-hidden="true" focusable="false"><use href="${href}"/></svg></span>
              <h3>${w.name}</h3>
            </div>
            <p class="warn-panel__mean">${w.mean}</p>
            <div class="urg" role="img" aria-label="Urgency: ${lvl.label}. The scale runs Stop now, Book soon, Monitor.">${segs}</div>
          </div>
          <div>
            <h4>What to do</h4>
            <ol>${w.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
            <button class="btn btn--red" type="button" data-warn-book><span>${bookLabel(w)}</span><svg class="ico" aria-hidden="true" focusable="false"><use href="#u-arrow"/></svg></button>
          </div>
        </div>`;
    }

    panel.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-warn-book]');
      if (!btn || !current) return;
      const w = WARNINGS[current];
      if (Store.has(w.service)) { goTo('#booking'); return; }
      Store.add(w.service);
      announce(`${Store.catalog.get(w.service).name} added to your booking.`);
    });
    Store.subscribe(() => {
      const btn = $('[data-warn-book] span', panel);
      if (btn && current) btn.textContent = bookLabel(WARNINGS[current]);
    });

    // Arrow keys move between lights
    grid.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      const i = lamps.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      lamps[(i + keys[e.key] + lamps.length) % lamps.length].focus();
    });

    select('check-engine');

    // Ignition self-test when the cluster first scrolls into view
    if ('IntersectionObserver' in window && !reduced()) {
      const speed = $('#cl-speed');
      const tach = $('#cl-tach');
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        cluster.classList.add('is-check');
        speed.style.setProperty('--a', '115deg');
        tach.style.setProperty('--a', '80deg');
        setTimeout(() => {
          cluster.classList.remove('is-check');
          speed.style.setProperty('--a', '-135deg');
          tach.style.setProperty('--a', '-135deg');
        }, 1500);
      }, { threshold: 0.5 });
      io.observe(cluster);
    }
  }

  /* ------------------------------------------------------------------
     7. MAINTENANCE PLANNER
     every = interval in miles. svc = booking service the job maps to.
     ------------------------------------------------------------------ */
  const PLAN = [
    { label: 'Oil and filter', every: 5000, cost: 89, svc: 'oil' },
    { label: 'Tyre rotation', every: 10000, cost: 45, svc: 'tyres' },
    { label: 'Air filters', every: 15000, cost: 79, svc: 'full' },
    { label: 'Alignment check', every: 20000, cost: 109, svc: 'tyres' },
    { label: 'Battery test', every: 25000, cost: 39, svc: 'battery' },
    { label: 'Brake fluid', every: 30000, cost: 119, svc: 'brakes' },
    { label: 'Pads and rotors', every: 45000, cost: 389, svc: 'brakes' },
    { label: 'Spark plugs', every: 60000, cost: 219, svc: 'full' },
    { label: 'Coolant flush', every: 60000, cost: 169, svc: 'oil' },
    { label: 'Transmission fluid', every: 60000, cost: 249, svc: 'oil' },
    { label: 'Drive belts', every: 90000, cost: 329, svc: 'full' }
  ];
  const PLAN_MAX = 120000;

  function initPlanner() {
    const range = $('#plan-range');
    const lanesEl = $('#plan-lanes');
    if (!range || !lanesEl) return;
    const odo = $('#plan-odo');
    const dueEl = $('#plan-due');
    const totalEl = $('#plan-total');
    const noteEl = $('#plan-note');
    const bookBtn = $('#plan-book');
    $('#plan-unit').textContent = CONFIG.distUnit;
    let shown = 0;

    // Build lanes once: one dot per interval
    PLAN.forEach((item) => {
      const lane = document.createElement('div');
      lane.className = 'lane';
      const label = document.createElement('span');
      label.className = 'lane__l';
      label.textContent = item.label;
      const track = document.createElement('div');
      track.className = 'lane__t';
      item.dots = [];
      for (let m = item.every; m <= PLAN_MAX; m += item.every) {
        const dot = document.createElement('i');
        dot.className = 'dot';
        dot.style.setProperty('--x', `${(m / PLAN_MAX) * 100}%`);
        track.appendChild(dot);
        item.dots.push({ m, dot });
      }
      lane.append(label, track);
      lanesEl.appendChild(lane);
    });
    const cursor = document.createElement('div');
    cursor.className = 'lanes__cursor';
    cursor.innerHTML = '<i></i>';
    lanesEl.appendChild(cursor);

    function update() {
      const miles = Number(range.value);
      const pct = (miles / PLAN_MAX) * 100;
      range.style.setProperty('--pct', `${pct}%`);
      lanesEl.style.setProperty('--pos', `${pct}%`);
      range.setAttribute('aria-valuetext', `${fmt(miles)} ${CONFIG.distUnit}`);
      const digits = String(miles).padStart(6, '0');
      odo.textContent = `${digits.slice(0, 3)},${digits.slice(3)}`;

      const due = PLAN.filter((p) => miles > 0 && miles % p.every === 0);
      PLAN.forEach((item) => item.dots.forEach(({ m, dot }) => {
        dot.classList.toggle('is-due', m === miles);
        dot.classList.toggle('is-past', m < miles);
      }));

      dueEl.innerHTML = due.length
        ? due.map((p) => `<li><span>${p.label}</span><span>${money(p.cost)}</span></li>`).join('')
        : `<li class="due__none">Nothing due yet. A new car&rsquo;s first oil service falls at ${fmt(5000)} ${CONFIG.distUnit}.</li>`;
      const total = due.reduce((t, p) => t + p.cost, 0);
      tween(totalEl, shown, total, 450, (v) => { totalEl.textContent = money(v); });
      shown = total;
      noteEl.textContent = due.length
        ? `${due.length} job${due.length === 1 ? '' : 's'} due at ${fmt(miles)} ${CONFIG.distUnit}. A rough guide for a typical car. Your written quote confirms the real price.`
        : 'Rough guide for a typical car. Your quote is confirmed in writing before any work starts.';
      bookBtn.disabled = due.length === 0;
      bookBtn._due = due;
    }

    range.addEventListener('input', update);
    bookBtn.addEventListener('click', () => {
      const due = bookBtn._due || [];
      if (!due.length) return;
      const total = due.reduce((t, p) => t + p.cost, 0);
      [...new Set(due.map((p) => p.svc))].forEach((id) => Store.sel.add(id));
      Store.pkg = { miles: Number(range.value), total };
      Store.emit();
      announce(`Package for ${fmt(Number(range.value))} ${CONFIG.distUnit} added to your booking. ${Store.count()} services selected.`);
      goTo('#booking');
    });
    update();
  }

  /* ------------------------------------------------------------------
     8. BOOKING WIDGET
     ------------------------------------------------------------------ */
  const MAKES = {
    Audi: ['A3', 'A4', 'Q5', 'Q7', 'e-tron'],
    BMW: ['3 Series', '5 Series', 'M2', 'X3', 'X5'],
    Chevrolet: ['Bolt EV', 'Equinox', 'Malibu', 'Silverado', 'Tahoe'],
    Ford: ['Escape', 'Explorer', 'F-150', 'Focus', 'Mustang'],
    Honda: ['Accord', 'Civic', 'CR-V', 'Odyssey', 'Pilot'],
    'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'GLC', 'GLE'],
    Subaru: ['Crosstrek', 'Forester', 'Impreza', 'Outback', 'WRX'],
    Tesla: ['Model 3', 'Model S', 'Model X', 'Model Y'],
    Toyota: ['Camry', 'Corolla', 'Highlander', 'Prius', 'RAV4', 'Tacoma'],
    Volkswagen: ['Atlas', 'Golf', 'ID.4', 'Jetta', 'Tiguan']
  };
  const METHOD_LABEL = { wait: 'Wait while we service it', drop: 'Drop and collect', pickup: 'Pick-up service' };

  function initBooking() {
    const form = $('#booking-form');
    if (!form) return;
    const card = $('.booking__main');
    const make = $('#bk-make');
    const model = $('#bk-model');
    const year = $('#bk-year');
    const plate = $('#bk-plate');
    const pickList = $('#pick-list');
    const dayList = $('#day-list');
    const slotList = $('#slot-list');
    const back = $('#bk-back');
    const next = $('#bk-next');
    const steps = $$('.step', form);
    const stepItems = $$('.steps__i');
    const progress = $('#bk-progress');
    const done = $('#bk-done');
    let step = 1;
    let day = null;     // { iso, label, dow, slots }
    let slot = null;    // minutes after midnight
    let days = [];
    let icsUrl = '';

    /* ---- Step 1: vehicle ---- */
    Object.keys(MAKES).forEach((m) => make.add(new Option(m, m)));
    const thisYear = new Date().getFullYear();
    for (let y = thisYear + 1; y >= thisYear - 25; y -= 1) year.add(new Option(y, y));

    make.addEventListener('change', () => {
      model.length = 0;
      if (make.value) {
        model.add(new Option('Select model', ''));
        MAKES[make.value].forEach((m) => model.add(new Option(m, m)));
        model.disabled = false;
      } else {
        model.add(new Option('Choose a make first', ''));
        model.disabled = true;
      }
      renderSummary();
    });
    [model, year].forEach((el) => el.addEventListener('change', renderSummary));
    plate.addEventListener('input', () => {
      plate.value = plate.value.replace(/[^a-z0-9 ]/gi, '').toUpperCase();
      renderSummary();
    });

    /* ---- Errors ---- */
    function setErr(input, msg) {
      const el = $(`#${input.id}-err`);
      if (msg) {
        el.textContent = msg;
        el.hidden = false;
        input.setAttribute('aria-invalid', 'true');
      } else {
        el.hidden = true;
        input.removeAttribute('aria-invalid');
      }
      return !msg;
    }
    function setBlockErr(id, msg) {
      const el = $(id);
      el.textContent = msg || '';
      el.hidden = !msg;
    }
    form.addEventListener('input', (e) => { if (e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) validateField(e.target); });
    form.addEventListener('change', (e) => { if (e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) validateField(e.target); });

    const rules = {
      'bk-make': (v) => (v ? '' : 'Choose your vehicle make.'),
      'bk-model': (v) => (v ? '' : 'Choose your vehicle model.'),
      'bk-year': (v) => (v ? '' : 'Choose the model year.'),
      'bk-plate': (v) => (v.replace(/\s/g, '').length >= 2 ? '' : 'Enter your plate, 2 to 8 letters or numbers.'),
      'bk-name': (v) => (v.trim().length >= 2 ? '' : 'Enter your full name.'),
      'bk-phone': (v) => (v.replace(/\D/g, '').length >= 7 ? '' : 'Enter a mobile number we can text, at least 7 digits.'),
      'bk-email': (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email like name@example.com.')
    };
    function validateField(input) {
      if (input.id === 'bk-consent') return setErr(input, input.checked ? '' : 'Tick the box so we can contact you about this booking.');
      return setErr(input, rules[input.id] ? rules[input.id](input.value) : '');
    }
    function validateStep(n) {
      const fieldsByStep = { 1: [make, model, year, plate], 4: [$('#bk-name'), $('#bk-phone'), $('#bk-email'), $('#bk-consent')] };
      let firstBad = null;
      (fieldsByStep[n] || []).forEach((f) => { if (!validateField(f) && !firstBad) firstBad = f; });
      if (n === 2) {
        const ok = Store.count() > 0;
        setBlockErr('#bk-services-err', ok ? '' : 'Choose at least one service to continue.');
        if (!ok) firstBad = $('input', pickList);
      }
      if (n === 3) {
        const ok = !!(day && slot !== null);
        setBlockErr('#bk-when-err', ok ? '' : 'Pick a drop-off day and a time.');
        if (!ok) firstBad = $('input:not(:disabled)', dayList);
      }
      if (firstBad) firstBad.focus();
      return !firstBad;
    }

    /* ---- Step 2: services ---- */
    const priceRange = (a, b) => (a === b ? money(a) : `${money(a)} to ${money(b)}`);
    function buildPicks() {
      pickList.innerHTML = '';
      Store.catalog.forEach((svc) => {
        const label = document.createElement('label');
        label.className = 'pick';
        label.dataset.id = svc.id;
        label.innerHTML = `<input type="checkbox" value="${svc.id}"><span class="pick__n">${svc.name}<small>About ${hoursText(svc.hours)}</small></span><span class="pick__p">${priceRange(svc.from, svc.to)}</span>`;
        $('input', label).addEventListener('change', (e) => {
          if (e.target.checked) Store.add(svc.id); else Store.remove(svc.id);
          if (Store.count() > 0) setBlockErr('#bk-services-err', '');
        });
        pickList.appendChild(label);
      });
      const dl = document.createElement('label');
      dl.className = 'pick';
      dl.id = 'pick-detail';
      dl.hidden = true;
      dl.innerHTML = '<input type="checkbox" checked><span class="pick__n"></span><span class="pick__p"></span>';
      $('input', dl).addEventListener('change', (e) => { if (!e.target.checked) Store.setDetail(null); });
      pickList.appendChild(dl);
    }
    function syncPicks() {
      $$('.pick[data-id]', pickList).forEach((l) => {
        const on = Store.has(l.dataset.id);
        $('input', l).checked = on;
        l.classList.toggle('is-on', on);
      });
      const dl = $('#pick-detail');
      dl.hidden = !Store.detail;
      if (Store.detail) {
        dl.classList.add('is-on');
        $('.pick__n', dl).innerHTML = `${Store.detail.name}<small>From the detailing packages. Untick to remove.</small>`;
        $('.pick__p', dl).textContent = money(Store.detail.from);
        $('input', dl).checked = true;
      }
    }

    /* ---- Estimates and summary ---- */
    function currentMethod() { return (form.elements.method.value || 'wait'); }
    function estimateText() {
      const e = Store.estimate();
      const fee = currentMethod() === 'pickup' ? CONFIG.pickupFee : 0;
      return {
        price: e.hours === 0 && !Store.count() ? money(0) : priceRange(e.from + fee, e.to + fee),
        time: Store.count() ? `about ${hoursText(e.hours)} in the bay` : 'Add a service to see an estimate',
        hours: e.hours
      };
    }
    function syncMethods() {
      const e = Store.estimate();
      const tooLong = e.hours > CONFIG.waitMaxHours;
      const waitInput = $('input[value="wait"]', form);
      waitInput.disabled = tooLong;
      waitInput.closest('.method').classList.toggle('is-off', tooLong);
      if (tooLong && waitInput.checked) form.elements.method.value = 'drop';
      $$('.method', form).forEach((m) => m.classList.toggle('is-on', $('input', m).checked));
    }
    function renderSummary() {
      const est = estimateText();
      $('#bk-est').textContent = est.price;
      $('#bk-time').textContent = est.time;
      $('#sum-est').textContent = est.price;
      $('#sum-time').textContent = est.time;
      const v = [year.value, make.value, model.value].filter(Boolean).join(' ');
      const p = plate.value.trim();
      $('#sum-vehicle').textContent = v || p ? `${v}${p ? (v ? ', ' : '') + p : ''}` : 'Not chosen yet';
      const items = Store.items();
      const ul = $('#sum-services');
      ul.innerHTML = items.length ? items.map((s) => `<li>${s.name}</li>`).join('') : '<li class="muted">None selected</li>';
      if (Store.pkg) {
        const li = document.createElement('li');
        li.className = 'muted';
        li.textContent = `Planner package at ${fmt(Store.pkg.miles)} ${CONFIG.distUnit}, about ${money(Store.pkg.total)}`;
        ul.appendChild(li);
      }
      $('#sum-when').textContent = day && slot !== null ? `${day.label}, ${fmtTime(slot)}` : 'Not chosen yet';
    }
    Store.subscribe(() => { syncPicks(); syncMethods(); renderSummary(); });

    /* ---- Step 3: day and time ---- */
    function slotsFor(dayInfo, now) {
      const h = CONFIG.hours[dayInfo.dow];
      if (!h) return [];
      const seed = dayInfo.y * 10000 + dayInfo.m * 100 + dayInfo.d;
      const out = [];
      for (let t = h[0], i = 0; t <= h[1] - 60; t += CONFIG.dropOffEvery, i += 1) {
        const pastToday = dayInfo.offset === 0 && t < now.min + 30;
        const booked = ((seed * 31 + i * 17 + i * i * 3) % 11) < 3;   // deterministic "busy" slots for the demo
        out.push({ min: t, ok: !pastToday && !booked });
      }
      return out;
    }
    function buildDays() {
      const now = shopNow();
      const base = Date.UTC(now.y, now.m - 1, now.d);
      days = [];
      for (let i = 0; i < 14; i += 1) {
        const dt = new Date(base + i * 86400000);
        const info = { offset: i, y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), dow: dt.getUTCDay() };
        info.iso = `${info.y}-${pad(info.m)}-${pad(info.d)}`;
        info.label = `${DAY_NAMES[info.dow].slice(0, 3)} ${info.d} ${MONTHS[info.m - 1]}`;
        info.slots = slotsFor(info, now);
        info.left = info.slots.filter((s) => s.ok).length;
        days.push(info);
      }
      dayList.setAttribute('role', 'radiogroup');
      dayList.setAttribute('aria-label', 'Drop-off day');
      dayList.innerHTML = days.map((d) => {
        const closed = !CONFIG.hours[d.dow];
        const note = closed ? 'Closed' : d.left ? `${d.left} left` : 'Full';
        return `<label class="day"><input type="radio" name="day" value="${d.iso}"${closed || !d.left ? ' disabled' : ''}><span>${DAY_NAMES[d.dow].slice(0, 3)}<strong>${d.d}</strong>${MONTHS[d.m - 1]}<em>${note}</em></span></label>`;
      }).join('');
      day = null; slot = null;
      slotList.innerHTML = '<p class="slots__empty">Pick a day to see times.</p>';
    }
    dayList.addEventListener('change', (e) => {
      day = days.find((d) => d.iso === e.target.value);
      slot = null;
      slotList.setAttribute('role', 'radiogroup');
      slotList.setAttribute('aria-label', `Drop-off times on ${day.label}`);
      slotList.innerHTML = day.slots.map((s) => `<label class="slot"><input type="radio" name="slot" value="${s.min}"${s.ok ? '' : ' disabled'}><span>${fmtTime(s.min)}</span></label>`).join('');
      setBlockErr('#bk-when-err', '');
      renderSummary();
    });
    slotList.addEventListener('change', (e) => {
      if (e.target.name !== 'slot') return;
      slot = Number(e.target.value);
      setBlockErr('#bk-when-err', '');
      renderSummary();
    });
    $$('input[name="method"]', form).forEach((r) => r.addEventListener('change', () => { syncMethods(); renderSummary(); }));

    /* ---- Step navigation ---- */
    function goStep(n, moveFocus = true) {
      step = n;
      steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
      stepItems.forEach((li) => {
        const i = Number(li.dataset.stepI);
        li.classList.toggle('is-current', i === n);
        li.classList.toggle('is-done', i < n);
        if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      progress.style.width = `${(n / 4) * 100}%`;
      back.hidden = n === 1;
      $('span', next).textContent = n === 4 ? 'Confirm booking' : 'Continue';
      if (n === 3) { if (!days.length) buildDays(); syncMethods(); }
      renderSummary();
      if (moveFocus) {
        $(`#bk-h${n}`).focus({ preventScroll: true });
        if (card.getBoundingClientRect().top < 70) goTo('.booking__main');
      }
    }
    next.addEventListener('click', () => {
      if (!validateStep(step)) return;
      if (step < 4) goStep(step + 1); else finish();
    });
    back.addEventListener('click', () => goStep(step - 1));
    form.addEventListener('submit', (e) => { e.preventDefault(); next.click(); });
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') { e.preventDefault(); next.click(); }
    });

    /* ---- Confirmation, calendar file ---- */
    function reference() {
      const a = new Uint32Array(1);
      (window.crypto || { getRandomValues: (x) => { x[0] = Math.floor(Math.random() * 4294967295); } }).getRandomValues(a);
      return `APX-${a[0].toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
    }
    const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    function buildIcs(ref, summary, startMin, lengthMin) {
      const stamp = (y, m, d, mins) => {
        const t = new Date(Date.UTC(y, m - 1, d, 0, mins));
        return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`;
      };
      const n = new Date();
      const dtstamp = `${n.getUTCFullYear()}${pad(n.getUTCMonth() + 1)}${pad(n.getUTCDate())}T${pad(n.getUTCHours())}${pad(n.getUTCMinutes())}00Z`;
      return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${CONFIG.shop.name}//Booking//EN`, 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        `UID:${ref}@${CONFIG.shop.domain}`, `DTSTAMP:${dtstamp}`,
        `DTSTART:${stamp(day.y, day.m, day.d, startMin)}`, `DTEND:${stamp(day.y, day.m, day.d, startMin + lengthMin)}`,
        `SUMMARY:${icsEscape(`${CONFIG.shop.name}: ${summary}`)}`,
        `LOCATION:${icsEscape(`${CONFIG.shop.name}, ${CONFIG.shop.address}`)}`,
        `DESCRIPTION:${icsEscape(`Booking ${ref}. Questions? Call ${CONFIG.shop.phone}.`)}`,
        'END:VEVENT', 'END:VCALENDAR'
      ].join('\r\n');
    }
    function finish() {
      const ref = reference();
      const est = estimateText();
      const items = Store.items();
      const payload = {
        ref,
        vehicle: { make: make.value, model: model.value, year: year.value, plate: plate.value },
        services: items.map((s) => ({ id: s.id, name: s.name })),
        date: day.iso, time: fmtTime(slot), method: currentMethod(),
        contact: { name: $('#bk-name').value.trim(), phone: $('#bk-phone').value.trim(), email: $('#bk-email').value.trim(), notes: $('#bk-notes').value.trim() }
      };
      // To go live, send `payload` to your booking endpoint here, e.g.
      // fetch('https://example.com/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      // then show the confirmation below when it resolves. This template makes no network calls.
      void payload;

      $('#bk-ref').textContent = ref;
      const rows = [
        ['Vehicle', `${year.value} ${make.value} ${model.value}, ${plate.value.trim()}`],
        ['Services', items.map((s) => s.name).join(', ')],
        ['Drop-off', `${day.label}, ${fmtTime(slot)}`],
        ['Option', METHOD_LABEL[currentMethod()]],
        ['Estimate', est.price],
        ['Contact', $('#bk-name').value.trim()]
      ];
      $('#bk-done-sum').innerHTML = rows.map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join('');
      $$('#bk-done-sum dd').forEach((dd, i) => { dd.textContent = rows[i][1]; });

      if (icsUrl) URL.revokeObjectURL(icsUrl);
      const ics = buildIcs(ref, items.map((s) => s.name).join(', '), slot, Math.max(60, Math.round(Store.estimate().hours * 60)));
      icsUrl = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      $('#bk-ics').href = icsUrl;

      form.hidden = true;
      $('.steps').hidden = true;
      $('.speedbar').hidden = true;
      done.hidden = false;
      done.classList.remove('is-filled');
      setTimeout(() => done.classList.add('is-filled'), 120);
      done.focus();
      announce(`Booking confirmed. Reference ${ref}.`);
      if (card.getBoundingClientRect().top < 0) goTo('.booking__main');
    }

    $('#bk-again').addEventListener('click', () => {
      form.reset();
      model.length = 0;
      model.add(new Option('Choose a make first', ''));
      model.disabled = true;
      $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
      $$('.field__err', form).forEach((el) => { el.hidden = true; });
      day = null; slot = null; days = [];
      Store.clear();
      form.hidden = false;
      $('.steps').hidden = false;
      $('.speedbar').hidden = false;
      done.hidden = true;
      goStep(1);
    });

    buildPicks();
    syncPicks();
    syncMethods();
    goStep(1, false);
  }

  /* ------------------------------------------------------------------
     9. DETAILING PACKAGES: size and exterior/interior toggles
     Prices and hours are read from each .tier's data-* attributes.
     ------------------------------------------------------------------ */
  function initDetailing() {
    const sec = $('#detailing');
    if (!sec) return;
    const SIZES = ['Compact', 'Sedan or SUV', 'Large'];
    const MODES = { ext: 'exterior', int: 'interior' };
    const live = $('#detail-live');
    let size = 1;
    let mode = 'ext';
    const list = (s) => s.split(',').map(Number);
    const tiers = $$('.tier', sec).map((el) => ({
      el, id: el.dataset.tier, name: el.dataset.name,
      ext: list(el.dataset.ext), int: list(el.dataset.int), hours: list(el.dataset.hours),
      amt: $('.tier__amt', el), hrs: $('.tier__hrs', el), btn: $('.tier__add', el), shown: 0
    }));
    tiers.forEach((t) => { t.shown = Number(t.amt.textContent); });

    const price = (t) => t[mode][size];
    const hours = (t) => t.hours[mode === 'ext' ? 0 : 1];
    const detailFor = (t) => ({ id: 'detail', tier: t.id, name: `${t.name} detail (${SIZES[size]}, ${MODES[mode]})`, from: price(t), to: price(t), hours: hours(t) });

    function update(speak) {
      sec.dataset.mode = mode;
      tiers.forEach((t) => {
        const p = price(t);
        tween(t.amt, t.shown, p, 500, (v) => { t.amt.textContent = fmt(Math.round(v)); });
        t.shown = p;
        t.hrs.textContent = `about ${hours(t) % 1 ? hours(t).toFixed(1) : hours(t)} hr`;
      });
      if (Store.detail) {
        const t = tiers.find((x) => x.id === Store.detail.tier);
        Store.setDetail(detailFor(t));
      }
      if (speak && live) live.textContent = `Showing ${MODES[mode]} prices for a ${SIZES[size].toLowerCase()} vehicle.`;
    }
    $$('input[name="dsize"]', sec).forEach((r) => r.addEventListener('change', () => { size = Number(r.value); update(true); }));
    $$('input[name="dmode"]', sec).forEach((r) => r.addEventListener('change', () => { mode = r.value; update(true); }));

    tiers.forEach((t) => {
      t.btn.addEventListener('click', () => {
        const same = Store.detail && Store.detail.tier === t.id;
        Store.setDetail(same ? null : detailFor(t));
        announce(`${t.name} detail ${same ? 'removed from' : 'added to'} your booking.`);
      });
    });
    Store.subscribe(() => {
      tiers.forEach((t) => {
        const on = !!Store.detail && Store.detail.tier === t.id;
        t.btn.setAttribute('aria-pressed', String(on));
        t.btn.textContent = on ? 'Added to booking' : 'Add to booking';
      });
    });
    update(false);
  }

  /* ------------------------------------------------------------------
     10. BEFORE / AFTER SLIDER (a transparent range input drives it)
     ------------------------------------------------------------------ */
  function initBeforeAfter() {
    const ba = $('#ba');
    const range = $('#ba-range');
    if (!ba || !range) return;
    const set = () => {
      ba.style.setProperty('--pos', `${range.value}%`);
      range.setAttribute('aria-valuetext', `${range.value}% before, ${100 - range.value}% after`);
    };
    range.addEventListener('input', set);
    set();
  }

  /* ------------------------------------------------------------------
     11. RECEIPT: untick extras and the total recalculates
     ------------------------------------------------------------------ */
  function initReceipt() {
    const receipt = $('#receipt');
    if (!receipt) return;
    const lines = $$('.rc-line', receipt);
    const totalEl = $('#rc-total');
    let shown = 0;
    const isOn = (li) => { const c = $('input[type="checkbox"]', li); return !c || c.checked; };
    const target = () => lines.reduce((t, li) => t + (isOn(li) ? Number(li.dataset.price) : 0), 0);

    lines.forEach((li) => {
      $('.rc-line__p', li).textContent = money(Number(li.dataset.price), 2);
      const c = $('input[type="checkbox"]', li);
      li.classList.toggle('is-off', !isOn(li));
      if (c) c.addEventListener('change', () => { li.classList.toggle('is-off', !isOn(li)); refresh(450); });
    });
    function refresh(dur) {
      const to = target();
      tween(totalEl, shown, to, dur, (v) => { totalEl.textContent = money(v, 2); });
      shown = to;
    }
    shown = target();
    totalEl.textContent = money(shown, 2);

    // Count the total up the first time the receipt is seen
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const to = target();
        shown = 0;
        refresh(1400);
        shown = to;
      }, { threshold: 0.35 });
      io.observe(receipt);
    }

    const btn = $('#oldpart-btn');
    const panel = $('#oldpart');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      $('span', btn).textContent = open ? 'Hide the old part' : 'Show me the old part';
    });
  }

  /* ------------------------------------------------------------------
     12. REVIEWS CAROUSEL, FAQ, CONTACT FORM
     ------------------------------------------------------------------ */
  function initCarousel() {
    const view = $('#rev-track');
    if (!view) return;
    const slides = $$('.rev', view);
    const prev = $('#rev-prev');
    const nextBtn = $('#rev-next');
    const cur = $('#rev-cur');
    $('#rev-total').textContent = slides.length;

    const stepSize = () => slides[0].offsetWidth + (parseFloat(getComputedStyle(view).columnGap) || 16);
    function update() {
      const atEnd = view.scrollLeft + view.clientWidth >= view.scrollWidth - 2;
      cur.textContent = atEnd ? slides.length : clamp(Math.round(view.scrollLeft / stepSize()) + 1, 1, slides.length);
      prev.disabled = view.scrollLeft <= 2;
      nextBtn.disabled = atEnd;
    }
    const move = (dir) => view.scrollBy({ left: dir * stepSize(), behavior: reduced() ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => move(-1));
    nextBtn.addEventListener('click', () => move(1));
    view.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    });
    view.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initFaq() {
    const btns = $$('.acc__btn');
    btns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        btn.closest('.acc__item').classList.toggle('is-open', open);
      });
      btn.addEventListener('keydown', (e) => {
        const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        btns[(to + btns.length) % btns.length].focus();
      });
    });
  }

  function initContactForm() {
    const form = $('#contact-form');
    if (!form) return;
    const ok = $('#contact-ok');
    const checks = {
      'c-name': (v) => (v.trim().length >= 2 ? '' : 'Enter your name.'),
      'c-email': (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email like name@example.com.'),
      'c-msg': (v) => (v.trim().length >= 10 ? '' : 'Write at least a sentence so we can help.')
    };
    const check = (input) => {
      const msg = checks[input.id](input.value);
      const el = $(`#${input.id}-err`);
      el.textContent = msg;
      el.hidden = !msg;
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      return !msg;
    };
    const inputs = Object.keys(checks).map((id) => $(`#${id}`));
    inputs.forEach((i) => i.addEventListener('input', () => { if (i.hasAttribute('aria-invalid')) check(i); }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = inputs.filter((i) => !check(i));
      if (bad.length) { bad[0].focus(); return; }
      // To go live, POST the form data here, e.g.
      // fetch('https://example.com/api/contact', { method: 'POST', body: new FormData(form) })
      // and show the success message when it resolves. This template makes no network calls.
      form.reset();
      ok.hidden = false;
      ok.focus();
    });
  }

  /* ------------------------------------------------------------------
     13. STICKY BOOK BAR, BOOT
     ------------------------------------------------------------------ */
  function initBookbar() {
    const booking = $('#booking');
    if (!booking || !('IntersectionObserver' in window)) return;
    new IntersectionObserver((entries) => {
      bookbarState.inBooking = entries.some((e) => e.isIntersecting);
      syncBookbar();
    }, { threshold: 0.12 }).observe(booking);
  }

  function boot() {
    applyCurrency();
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
    initCatalog();
    initCounts();
    initNav();
    initReveal();
    const hero = initHero();
    initScroll(hero);
    initStatus();
    initServices();
    initWarnings();
    initPlanner();
    initBooking();
    initDetailing();
    initBeforeAfter();
    initReceipt();
    initCarousel();
    initFaq();
    initContactForm();
    initBookbar();
    Store.emit();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
