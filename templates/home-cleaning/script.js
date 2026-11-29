/* ==========================================================================
   ZESTLY: cleaning & home services template. Behaviour.
   --------------------------------------------------------------------------
   Contents
   00 Config (CURRENCY, SERVICE_AREAS, prices, hours)
   01 Helpers (DOM, money, tween, sparkle, radio group, tabs)
   02 Reveal, counters, price hydration
   03 Header, active section, off-canvas menu
   04 ZIP checker, service-area map
   05 Services tabs and repair dialog
   06 Instant quote calculator
   07 Room checklist and sparkle meter
   08 Booking widget (4 steps, promo, .ics)
   09 Before / after slider
   10 Plans slider
   11 Carousels, FAQ accordion
   12 Contact form, opening hours
   13 Init
   ========================================================================== */
(function () {
  'use strict';

  /* ========================================================================
     00 CONFIG: edit these for each client
     ======================================================================== */

  /** Currency symbol used everywhere (all prices are formatted by money()). */
  const CURRENCY = '$';

  /** Promo codes: code -> fraction off the total. Replace with a server check in production. */
  const PROMO_CODES = { FRESH10: 0.10 };

  /**
   * Postcodes/ZIPs you serve. x/y position the pin on the SVG map (percent).
   * days = how many days until the next free slot; slot = start time.
   */
  const SERVICE_AREAS = [
    { zip: '40101', name: 'Bayfield',    x: 46, y: 36, days: 1, slot: '9 AM' },
    { zip: '40102', name: 'Old Mill',    x: 20, y: 28, days: 1, slot: '11 AM' },
    { zip: '40103', name: 'Harbor Row',  x: 62, y: 60, days: 1, slot: '2 PM' },
    { zip: '40104', name: 'Linden Park', x: 80, y: 26, days: 2, slot: '9 AM' },
    { zip: '40105', name: 'Quarry Hill', x: 30, y: 52, days: 2, slot: '10 AM' },
    { zip: '40106', name: 'Westbrook',   x: 11, y: 60, days: 2, slot: '1 PM' },
    { zip: '40107', name: 'Eastgate',    x: 87, y: 54, days: 3, slot: '9 AM' },
    { zip: '40108', name: 'Cedar Flats', x: 50, y: 86, days: 3, slot: '12 PM' }
  ];

  /** Repeat-visit discounts */
  const FREQUENCIES = {
    once:     { label: 'One-time',  off: 0 },
    weekly:   { label: 'Weekly',    off: 0.15 },
    biweekly: { label: 'Bi-weekly', off: 0.10 },
    monthly:  { label: 'Monthly',   off: 0.05 }
  };

  /**
   * Cleaning price model: base + beds + baths + sqft rate (all in CURRENCY).
   * t0/tBed/tBath/tSqft are minutes of labour, used for crew size and time on site.
   */
  const CLEANING = {
    clean:  { name: 'Home cleaning',   base: 39,  bed: 14, bath: 18, sqft: 0.030, t0: 45,  tBed: 20, tBath: 25, tSqft: 0.03, minCrew: 1, repeat: true,  rooms: ['Bedrooms', 'Bathrooms'] },
    deep:   { name: 'Deep clean',      base: 79,  bed: 24, bath: 30, sqft: 0.060, t0: 120, tBed: 50, tBath: 60, tSqft: 0.12, minCrew: 2, repeat: false, rooms: ['Bedrooms', 'Bathrooms'] },
    move:   { name: 'Move-in / out',   base: 99,  bed: 28, bath: 34, sqft: 0.070, t0: 120, tBed: 45, tBath: 55, tSqft: 0.10, minCrew: 2, repeat: false, rooms: ['Bedrooms', 'Bathrooms'] },
    office: { name: 'Office cleaning', base: 59,  bed: 12, bath: 20, sqft: 0.035, t0: 40,  tBed: 15, tBath: 25, tSqft: 0.03, minCrew: 1, repeat: true,  rooms: ['Rooms', 'Restrooms'] }
  };

  const ADDONS = {
    oven:    { label: 'Inside oven',   price: 35, min: 30 },
    fridge:  { label: 'Inside fridge', price: 30, min: 25 },
    windows: { label: 'Windows',       price: 45, min: 45 },
    laundry: { label: 'Laundry',       price: 28, min: 30 },
    pets:    { label: 'Pet hair',      price: 25, min: 20 },
    balcony: { label: 'Balcony',       price: 22, min: 20 }
  };

  /** Home repairs: fixed call-out price ("from") plus typical jobs for the dialog */
  const REPAIRS = {
    plumbing: {
      name: 'Plumbing', icon: 'i-wrench', from: 79, sub: 'Leaks, blocked drains and water heaters. Same-day slots most days.',
      jobs: [['Leaking tap or pipe', 89], ['Blocked drain or toilet', 119], ['Water heater check', 99], ['Fit a new tap or showerhead', 109]]
    },
    hvac: {
      name: 'Aircon & HVAC', icon: 'i-snow', from: 89, sub: 'Servicing, repairs and new installs for split and ducted systems.',
      jobs: [['Aircon service and filter clean (per unit)', 89], ['Not cooling: diagnosis', 99], ['Gas top-up', 149], ['Install a split unit, from', 449]]
    },
    electrical: {
      name: 'Electrical', icon: 'i-bolt', from: 85, sub: 'Licensed electricians for the small jobs that never get done.',
      jobs: [['Replace a socket or switch', 85], ['Fit a light fitting', 99], ['Tripping breaker diagnosis', 119], ['Ceiling fan install', 139]]
    },
    pest: {
      name: 'Pest control', icon: 'i-bug', from: 99, sub: 'Safe treatments for homes with kids and pets, with a follow-up visit.',
      jobs: [['Ants and cockroaches', 99], ['Rodent inspection and proofing', 149], ['Bed bug treatment', 249], ['Wasp nest removal', 129]]
    }
  };

  /** Subscription plans: price per visit for a 2 bed / 1 bath home, and the volume discount by visits per month */
  const PLANS = { essential: { name: 'Essential', per: 96 }, plus: { name: 'Plus', per: 118 }, premier: { name: 'Premier', per: 142 } };
  const PLAN_DISCOUNT = { 1: 0, 2: 0.10, 3: 0.12, 4: 0.15, 5: 0.17, 6: 0.18, 7: 0.19, 8: 0.20 };

  /** Opening hours, indexed by Date.getDay() (0 = Sunday). 24h clock. */
  const HOURS = [
    { day: 'Sunday',    open: 9,  close: 16 },
    { day: 'Monday',    open: 7,  close: 19 },
    { day: 'Tuesday',   open: 7,  close: 19 },
    { day: 'Wednesday', open: 7,  close: 19 },
    { day: 'Thursday',  open: 7,  close: 19 },
    { day: 'Friday',    open: 7,  close: 19 },
    { day: 'Saturday',  open: 8,  close: 18 }
  ];

  /** Arrival windows (24h start hour) */
  const WINDOWS = [
    { label: '8 to 11 AM', start: 8 },
    { label: '11 AM to 2 PM', start: 11 },
    { label: '2 to 5 PM', start: 14 }
  ];

  /** Room checklist. Each item: [text, isDeepCleanExtra] */
  const ROOMS = {
    kitchen: { label: 'Kitchen', items: [
      ['Counters and backsplash wiped', 0], ['Stovetop cleaned, hood wiped outside', 0], ['Sink scrubbed and shined', 0],
      ['Microwave wiped inside and out', 0], ['Appliance fronts polished', 0], ['Floor swept and mopped', 0], ['Bins emptied, fresh liner', 0],
      ['Inside the oven, fully degreased', 1], ['Inside the fridge and shelves', 1], ['Cabinet fronts and handles scrubbed', 1],
      ['Behind and under appliances', 1], ['Range hood filter soaked clean', 1]
    ] },
    bathroom: { label: 'Bathroom', items: [
      ['Toilet scrubbed and sanitised', 0], ['Shower and tub scrubbed', 0], ['Sink and taps polished', 0],
      ['Mirror streak-free', 0], ['Floor mopped', 0], ['Towels straightened, bin emptied', 0],
      ['Grout scrubbed line by line', 1], ['Limescale removed from glass and taps', 1], ['Exhaust fan cover wiped', 1],
      ['Baseboards washed', 1], ['Inside vanity drawers wiped', 1]
    ] },
    bedroom: { label: 'Bedroom', items: [
      ['Bed made, fresh linen on request', 0], ['Surfaces dusted', 0], ['Floors vacuumed', 0], ['Mirrors and glass cleaned', 0], ['Bins emptied', 0],
      ['Under the bed vacuumed', 1], ['Wardrobe fronts and shelves wiped', 1], ['Ceiling fan and light fittings dusted', 1],
      ['Baseboards and door frames washed', 1], ['Window sills and tracks cleaned', 1]
    ] },
    living: { label: 'Living area', items: [
      ['Furniture and shelves dusted', 0], ['Sofa vacuumed, cushions plumped', 0], ['Floors vacuumed and mopped', 0],
      ['Screens and electronics wiped', 0], ['Glass and mirrors cleaned', 0], ['Surfaces tidied', 0],
      ['Behind and under furniture', 1], ['Upholstery spot-treated', 1], ['Vents and skirting boards wiped', 1],
      ['Switches and door handles disinfected', 1], ['Window tracks cleaned', 1]
    ] }
  };

  /* ========================================================================
     01 HELPERS
     ======================================================================== */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const SVGNS = 'http://www.w3.org/2000/svg';

  function money(n) {
    const v = Math.round(n * 100) / 100;
    return CURRENCY + v.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
      maximumFractionDigits: 2
    });
  }

  function fmtHours(h) {
    const r = Math.round(h * 2) / 2;
    return r + (r === 1 ? ' hr' : ' hrs');
  }

  function fmtHour(h) {
    return (((h + 11) % 12) + 1) + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function icon(id) {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'ico');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const use = document.createElementNS(SVGNS, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function goTo(selector) {
    const target = $(selector);
    if (target) target.scrollIntoView();
  }

  /** Animate a number into an element. Falls back to the final text if rAF is throttled. */
  const tweens = new WeakMap();
  function tweenText(node, to, format, duration) {
    const prev = tweens.get(node) || { value: 0 };
    cancelAnimationFrame(prev.raf);
    clearTimeout(prev.fallback);
    const from = prev.value;
    const state = { value: to };
    tweens.set(node, state);
    if (isReduced() || document.hidden || from === to) {
      node.textContent = format(to);
      return;
    }
    const dur = duration || 550;
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = format(Math.round(from + (to - from) * eased));
      if (t < 1) state.raf = requestAnimationFrame(step);
    };
    state.raf = requestAnimationFrame(step);
    state.fallback = setTimeout(() => { cancelAnimationFrame(state.raf); node.textContent = format(to); }, dur + 120);
  }

  /** Four-point sparkle burst around a positioned host element */
  function sparkBurst(host, count) {
    if (!host || isReduced()) return;
    const n = count || 8;
    for (let i = 0; i < n; i++) {
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'spark');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      svg.setAttribute('viewBox', '-10 -10 20 20');
      const use = document.createElementNS(SVGNS, 'use');
      use.setAttribute('href', '#sparkle');
      svg.appendChild(use);
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const dist = 34 + Math.random() * 40;
      svg.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
      svg.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
      host.appendChild(svg);
      setTimeout(() => svg.remove(), 900);
    }
  }

  /** Confetti pieces falling from the top of a container */
  function confetti(host, count) {
    if (!host || isReduced()) return;
    const colors = ['var(--sky)', 'var(--lemon)', 'var(--leaf)', 'var(--sky-deep)', 'var(--lemon-deep)'];
    const width = host.clientWidth || 600;
    for (let i = 0; i < (count || 40); i++) {
      const piece = el('span', 'piece');
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--dx', (Math.random() - 0.5) * width * 0.9 + 'px');
      piece.style.setProperty('--dy', 120 + Math.random() * 360 + 'px');
      piece.style.setProperty('--r', (Math.random() - 0.5) * 900 + 'deg');
      piece.style.animationDelay = Math.random() * 200 + 'ms';
      host.appendChild(piece);
      setTimeout(() => piece.remove(), 2100);
    }
  }

  /**
   * Radio group: buttons with role="radio", roving tabindex, arrow/Home/End keys.
   * Items are looked up live so the group can be re-rendered (dates, windows).
   */
  function radioGroup(root, onChange) {
    const items = () => $$('[role="radio"]', root);
    const enabled = () => items().filter((i) => !i.disabled);

    function sync() {
      const all = items();
      const checked = all.find((i) => i.getAttribute('aria-checked') === 'true' && !i.disabled);
      const stop = checked || enabled()[0];
      all.forEach((i) => { i.tabIndex = i === stop ? 0 : -1; });
    }
    function select(value) {
      items().forEach((i) => i.setAttribute('aria-checked', String(i.dataset.value === String(value))));
      sync();
    }
    function value() {
      const c = items().find((i) => i.getAttribute('aria-checked') === 'true');
      return c ? c.dataset.value : null;
    }
    function choose(item, focus) {
      select(item.dataset.value);
      if (focus) item.focus();
      if (onChange) onChange(item.dataset.value);
    }
    root.addEventListener('click', (e) => {
      const item = e.target.closest('[role="radio"]');
      if (item && root.contains(item) && !item.disabled) choose(item, false);
    });
    root.addEventListener('keydown', (e) => {
      const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(e.key)) return;
      const list = enabled();
      if (!list.length) return;
      const current = list.indexOf(document.activeElement);
      let next;
      if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (current + 1) % list.length;
      else next = (current - 1 + list.length) % list.length;
      e.preventDefault();
      choose(list[next], true);
    });
    return { select, value, sync };
  }

  /** Tabs: role="tab" buttons with automatic activation and arrow/Home/End keys */
  function tabs(list, onSelect) {
    const all = $$('[role="tab"]', list);
    function activate(tab, focus) {
      all.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      if (focus) { tab.focus(); tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      onSelect(tab);
    }
    all.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % all.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + all.length) % all.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = all.length - 1;
        if (next > -1) { e.preventDefault(); activate(all[next], true); }
      });
    });
    return { activate, tabs: all };
  }

  function setRangeFill(input) {
    const min = +input.min || 0;
    const max = +input.max || 100;
    input.style.setProperty('--fill', ((+input.value - min) / (max - min)) * 100 + '%');
  }

  /* ========================================================================
     02 REVEAL, COUNTERS, PRICE HYDRATION
     ======================================================================== */
  function initReveal() {
    // Auto-stagger: children of [data-stagger] and sibling .rv blocks
    $$('[data-stagger]').forEach((group) => {
      Array.from(group.children).forEach((child, i) => { child.classList.add('rv'); child.style.setProperty('--i', i); });
    });
    const parents = new Set($$('.rv').map((n) => n.parentElement));
    parents.forEach((p) => {
      Array.from(p.children).filter((c) => c.classList.contains('rv') && !c.style.getPropertyValue('--i'))
        .forEach((c, i) => c.style.setProperty('--i', Math.min(i, 4)));
    });

    const targets = $$('.rv');
    const show = (n) => n.classList.add('in');
    if (!('IntersectionObserver' in window)) { targets.forEach(show); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((t) => io.observe(t));

    // Safety sweep: reveal anything already in or above the viewport that the observer missed
    let timer;
    const sweep = () => {
      const limit = window.innerHeight * 0.98;
      $$('.rv:not(.in)').forEach((n) => { if (n.getBoundingClientRect().top < limit) show(n); });
    };
    const queue = () => { clearTimeout(timer); timer = setTimeout(sweep, 140); };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', () => setTimeout(sweep, 100));
    setTimeout(sweep, 600);
    setTimeout(sweep, 2500);
    setTimeout(sweep, 6000);
  }

  function initCounters() {
    const nodes = $$('[data-count]');
    const finish = (n) => { n.textContent = Number(n.dataset.count).toLocaleString('en-US'); };
    if (!('IntersectionObserver' in window) || isReduced()) { nodes.forEach(finish); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        tweenText(entry.target, Number(entry.target.dataset.count), (v) => v.toLocaleString('en-US'), 1200);
      });
    }, { threshold: 0.5 });
    nodes.forEach((n) => io.observe(n));
  }

  /** Fill every price/discount in the markup from the config so CURRENCY lives in one place */
  function fromPrice(id) {
    if (REPAIRS[id]) return REPAIRS[id].from;
    return priceFor({ service: id, beds: id === 'office' ? 1 : 0, baths: 1, sqft: 400, freq: 'once', addons: new Set() }).total;
  }
  function hydrate() {
    $$('[data-money]').forEach((n) => { n.textContent = money(Number(n.dataset.money)); });
    $$('[data-from]').forEach((n) => { n.textContent = money(fromPrice(n.dataset.from)); });
    $$('[data-disc]').forEach((n) => { n.textContent = '-' + Math.round(FREQUENCIES[n.dataset.disc].off * 100) + '%'; });
    $$('[data-addon-price]').forEach((n) => { n.textContent = '+' + money(ADDONS[n.dataset.addonPrice].price); });
    $$('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });
  }

  /* ========================================================================
     03 HEADER, ACTIVE SECTION, OFF-CANVAS MENU
     ======================================================================== */
  function initHeader() {
    const hdr = $('#hdr');
    const onScroll = () => hdr.classList.toggle('is-stuck', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // Active-section highlighting
    const links = $$('.nav a');
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const setActive = (id) => {
      links.forEach((a) => {
        const on = byId.get(id) === a;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
      }, { rootMargin: '-35% 0px -60% 0px' });
      $$('main > section[id]').forEach((s) => io.observe(s));
    }
  }

  function initDrawer() {
    const burger = $('#burger');
    const drawer = $('#drawer');
    const scrim = $('#scrim');
    const closeBtn = $('#drawer-close');
    const background = ['#hdr', '#main', '.foot', '#mbar', '.demo-chip'].map((s) => $(s)).filter(Boolean);
    let open = false;

    function focusables() {
      return $$('a[href], button:not([disabled])', drawer).filter((n) => n.offsetParent !== null || n === closeBtn);
    }
    function setOpen(next, restoreFocus) {
      open = next;
      if (open) {
        scrim.hidden = false;
        void scrim.offsetWidth;
        scrim.classList.add('is-on');
        drawer.removeAttribute('inert');
        drawer.setAttribute('aria-hidden', 'false');
        drawer.classList.add('is-open');
        background.forEach((n) => n.setAttribute('inert', ''));
        burger.setAttribute('aria-expanded', 'true');
        document.body.classList.add('is-locked');
        void drawer.offsetWidth;
        closeBtn.focus({ preventScroll: true });
      } else {
        scrim.classList.remove('is-on');
        setTimeout(() => { if (!open) scrim.hidden = true; }, 300);
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        drawer.setAttribute('inert', '');
        background.forEach((n) => n.removeAttribute('inert'));
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('is-locked');
        if (restoreFocus) burger.focus({ preventScroll: true });
      }
    }
    burger.addEventListener('click', () => setOpen(true));
    closeBtn.addEventListener('click', () => setOpen(false, true));
    scrim.addEventListener('click', () => setOpen(false, true));
    $$('a', drawer).forEach((a) => a.addEventListener('click', () => setOpen(false, false)));
    document.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') { setOpen(false, true); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.matchMedia('(min-width: 1100px)').addEventListener('change', (m) => { if (m.matches && open) setOpen(false, false); });
  }

  /* ========================================================================
     04 ZIP CHECKER AND SERVICE-AREA MAP
     ======================================================================== */
  let checkedZip = '';

  function slotText(area) {
    let when = 'tomorrow';
    if (area.days > 1) {
      const d = new Date();
      d.setDate(d.getDate() + area.days);
      when = d.toLocaleDateString('en-US', { weekday: 'long' });
    }
    return when + ', ' + area.slot;
  }

  function initZip() {
    const form = $('#zip-form');
    const input = $('#zip-input');
    const result = $('#zip-result');
    $('#zip-demo').textContent = SERVICE_AREAS[0].zip;

    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 5); });

    function showMessage(text) {
      result.textContent = '';
      const p = el('p', 'field__err', text);
      result.appendChild(p);
    }

    function showWaitlist(zip) {
      result.textContent = '';
      const box = el('div', 'zres zres--no');
      const row = el('div', 'zres__row');
      const msg = el('p');
      msg.append(el('b', null, 'Not in ' + zip + ' yet. '), 'We are growing fast. Leave your email and we will tell you the moment we arrive.');
      row.appendChild(msg);
      const wait = el('form', 'zres__form');
      wait.noValidate = true;
      const label = el('label', 'sr-only', 'Email for the waitlist');
      label.htmlFor = 'wait-email';
      const email = el('input', 'field__input');
      email.id = 'wait-email'; email.type = 'email'; email.placeholder = 'you@example.com'; email.autocomplete = 'email';
      email.setAttribute('aria-describedby', 'wait-err');
      const btn = el('button', 'btn btn--blue btn--sm', 'Join waitlist');
      btn.type = 'submit';
      const err = el('p', 'field__err'); err.id = 'wait-err'; err.hidden = true;
      wait.append(label, email, btn, err);
      wait.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
          err.textContent = 'Enter a valid email, like you@example.com.'; err.hidden = false;
          email.setAttribute('aria-invalid', 'true'); email.focus();
          return;
        }
        // FRONT-END ONLY: send { email, zip } to your waitlist endpoint here.
        wait.replaceWith(el('p', 'zres__thanks', 'You are on the list! We will email you when we open in ' + zip + '.'));
        sparkBurst(box.querySelector('.zres__row'), 6);
      });
      box.append(row, wait);
      result.appendChild(box);
    }

    function check(zip) {
      checkedZip = '';
      const area = SERVICE_AREAS.find((a) => a.zip === zip);
      if (!area) { showWaitlist(zip); return null; }
      checkedZip = zip;
      result.textContent = '';
      const box = el('div', 'zres zres--ok');
      const badge = el('span', 'zres__badge spark-host');
      badge.appendChild(icon('i-check'));
      const msg = el('p');
      msg.append(el('b', null, 'We serve ' + area.name + '! '), 'Next slot: ' + slotText(area) + '. ');
      const link = el('a', null, 'Book that slot');
      link.href = '#book';
      msg.appendChild(link);
      box.append(badge, msg);
      result.appendChild(box);
      sparkBurst(badge, 8);
      return area;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!/^\d{5}$/.test(input.value)) {
        input.setAttribute('aria-invalid', 'true');
        showMessage('Enter all 5 digits of your ZIP, like ' + SERVICE_AREAS[0].zip + '.');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      check(input.value);
    });

    return { check, input };
  }

  function initMap(zipApi) {
    const pinsHost = $('#map-pins');
    const list = $('#area-list');
    const status = $('#map-status');

    SERVICE_AREAS.forEach((area) => {
      const pin = el('button', 'pin');
      pin.type = 'button';
      pin.style.setProperty('--x', area.x + '%');
      pin.style.setProperty('--y', area.y + '%');
      pin.dataset.zip = area.zip;
      pin.setAttribute('aria-label', area.name + ', ZIP ' + area.zip);
      pin.append(el('span', 'pin__drop'), el('span', 'pin__name', area.name));
      pinsHost.appendChild(pin);

      const li = el('li');
      const btn = el('button');
      btn.type = 'button';
      btn.dataset.zip = area.zip;
      btn.append(el('b', null, area.name), el('span', null, area.zip + ', from ' + slotText(area)));
      li.appendChild(btn);
      list.appendChild(li);
    });

    function pick(zip) {
      const area = SERVICE_AREAS.find((a) => a.zip === zip);
      $$('.pin, .arealist button').forEach((n) => n.classList.toggle('is-active', n.dataset.zip === zip));
      zipApi.input.value = zip;
      zipApi.input.removeAttribute('aria-invalid');
      zipApi.check(zip);
      status.textContent = '';
      status.append('Filled ' + zip + ' (' + area.name + ') into the ZIP checker. ');
      const jump = el('button', null, 'Jump to the checker');
      jump.type = 'button';
      jump.addEventListener('click', () => { goTo('#zip-form'); zipApi.input.focus({ preventScroll: true }); });
      status.appendChild(jump);
    }
    pinsHost.addEventListener('click', (e) => { const p = e.target.closest('.pin'); if (p) pick(p.dataset.zip); });
    list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.zip); });
  }

  /* ========================================================================
     05 SERVICES TABS AND REPAIR DIALOG
     ======================================================================== */
  function initServices(hooks) {
    const wrap = $('[data-tabs]');
    const panels = $$('[role="tabpanel"]', wrap);
    tabs($('.tabs__list', wrap), (tab) => {
      panels.forEach((p) => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
    });

    $$('[data-quote]').forEach((b) => b.addEventListener('click', () => hooks.priceService(b.dataset.quote)));
    $$('[data-book]').forEach((b) => b.addEventListener('click', () => hooks.bookService(b.dataset.book)));

    // Repair dialog
    const dlg = $('#repair-dialog');
    let opener = null;
    let current = null;
    $$('[data-repair]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = REPAIRS[btn.dataset.repair];
        current = btn.dataset.repair;
        opener = btn;
        const ico = $('#dlg-ico');
        ico.textContent = '';
        ico.appendChild(icon(r.icon));
        $('#dlg-title').textContent = r.name;
        $('#dlg-sub').textContent = r.sub;
        const jobs = $('#dlg-jobs');
        jobs.textContent = '';
        r.jobs.forEach(([name, price]) => {
          const li = el('li');
          li.append(el('span', null, name), el('b', null, money(price)));
          jobs.appendChild(li);
        });
        $('#dlg-price').textContent = money(r.from);
        $('#dlg-book').textContent = 'Book ' + r.name.toLowerCase();
        document.body.classList.add('is-locked');
        dlg.showModal();
      });
    });
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // backdrop click
    dlg.addEventListener('close', () => {
      document.body.classList.remove('is-locked');
      if (opener) opener.focus({ preventScroll: true });
    });
    $('#dlg-book').addEventListener('click', () => {
      const id = current;
      opener = null;
      dlg.close();
      hooks.bookService(id);
    });
  }

  /* ========================================================================
     06 INSTANT QUOTE CALCULATOR
     ======================================================================== */
  const quote = { service: 'clean', beds: 2, baths: 1, sqft: 1000, freq: 'once', addons: new Set() };

  /** Single pricing function used by the calculator and the booking widget */
  function priceFor(cfg) {
    const repair = REPAIRS[cfg.service];
    if (repair) {
      return { repair: true, lines: [{ label: repair.name + ' call-out and first 30 minutes', amount: repair.from }], subtotal: repair.from, discount: 0, total: repair.from, cleaners: 1, hours: 1, minutes: 60 };
    }
    const s = CLEANING[cfg.service];
    const lines = [{ label: s.name + ', base', amount: s.base }];
    if (cfg.beds > 0) lines.push({ label: cfg.beds + ' ' + s.rooms[0].toLowerCase().replace(/s$/, cfg.beds === 1 ? '' : 's'), amount: cfg.beds * s.bed });
    lines.push({ label: cfg.baths + ' ' + s.rooms[1].toLowerCase().replace(/s$/, cfg.baths === 1 ? '' : 's'), amount: cfg.baths * s.bath });
    lines.push({ label: cfg.sqft.toLocaleString('en-US') + ' sq ft', amount: Math.round(cfg.sqft * s.sqft) });
    let minutes = s.t0 + cfg.beds * s.tBed + cfg.baths * s.tBath + cfg.sqft * s.tSqft;
    cfg.addons.forEach((id) => { lines.push({ label: ADDONS[id].label, amount: ADDONS[id].price }); minutes += ADDONS[id].min; });
    const subtotal = lines.reduce((t, l) => t + l.amount, 0);
    const off = s.repeat ? FREQUENCIES[cfg.freq].off : 0;
    const discount = Math.round(subtotal * off * 100) / 100;
    const cleaners = Math.max(s.minCrew, minutes > 420 ? 3 : minutes > 210 ? 2 : 1);
    return {
      repair: false, lines, subtotal, discount, off, total: subtotal - discount,
      cleaners, minutes, hours: Math.max(1.5, minutes / cleaners / 60)
    };
  }

  function setFrequencyAvailability(group, allowed) {
    $$('[role="radio"]', group).forEach((b) => { if (b.dataset.value !== 'once') b.disabled = !allowed; });
  }

  function initQuote(hooks) {
    const form = $('#quote-form');
    const totalEl = $('#q-total');
    const spark = $('#q-spark');
    const linesEl = $('#q-lines');
    const sqft = $('#q-sqft');
    const status = $('#q-status');
    let statusTimer;
    let first = true;

    const svc = radioGroup($('#q-service'), (v) => { quote.service = v; clampSteppers(); applyService(); render(true); });
    const freq = radioGroup($('#q-freq'), (v) => { quote.freq = v; render(true); });

    function stepperBounds() {
      return { beds: [quote.service === 'office' ? 1 : 0, 8], baths: [1, 6] };
    }
    function clampSteppers() {
      const b = stepperBounds();
      quote.beds = clamp(quote.beds, b.beds[0], b.beds[1]);
      quote.baths = clamp(quote.baths, b.baths[0], b.baths[1]);
    }
    function applyService() {
      const s = CLEANING[quote.service];
      $('#beds-label').textContent = s.rooms[0];
      $('#baths-label').textContent = s.rooms[1];
      $$('[data-stepper="beds"] .stepper__btn')[0].setAttribute('aria-label', 'Fewer ' + s.rooms[0].toLowerCase());
      $$('[data-stepper="beds"] .stepper__btn')[1].setAttribute('aria-label', 'More ' + s.rooms[0].toLowerCase());
      $$('[data-stepper="baths"] .stepper__btn')[0].setAttribute('aria-label', 'Fewer ' + s.rooms[1].toLowerCase());
      $$('[data-stepper="baths"] .stepper__btn')[1].setAttribute('aria-label', 'More ' + s.rooms[1].toLowerCase());
      setFrequencyAvailability($('#q-freq'), s.repeat);
      $('#q-freq-note').hidden = s.repeat;
      if (!s.repeat) { quote.freq = 'once'; freq.select('once'); }
      freq.sync();
    }

    function bumpValue(node) {
      node.classList.remove('bump');
      void node.offsetWidth;
      node.classList.add('bump');
    }
    function renderSteppers(bumpKey) {
      const b = stepperBounds();
      ['beds', 'baths'].forEach((key) => {
        const out = $('#' + key + '-out');
        out.textContent = key === 'beds' && quote.beds === 0 ? 'Studio' : String(quote[key]);
        const btns = $$('[data-stepper="' + key + '"] .stepper__btn');
        btns[0].disabled = quote[key] <= b[key][0];
        btns[1].disabled = quote[key] >= b[key][1];
        if (bumpKey === key) bumpValue(out);
      });
    }

    $$('[data-stepper]').forEach((box) => {
      box.addEventListener('click', (e) => {
        const btn = e.target.closest('.stepper__btn');
        if (!btn || btn.disabled) return;
        const key = box.dataset.stepper;
        quote[key] += Number(btn.dataset.dir);
        clampSteppers();
        render(true, key);
      });
    });

    sqft.addEventListener('input', () => { quote.sqft = Number(sqft.value); render(true); });

    $('#q-addons').addEventListener('click', (e) => {
      const btn = e.target.closest('.addon');
      if (!btn) return;
      const id = btn.dataset.addon;
      const on = !quote.addons.has(id);
      if (on) quote.addons.add(id); else quote.addons.delete(id);
      btn.setAttribute('aria-pressed', String(on));
      if (on) sparkBurst(btn, 6);
      render(true);
    });

    form.addEventListener('submit', (e) => e.preventDefault());

    function render(animate, bumpKey) {
      const r = priceFor(quote);
      renderSteppers(bumpKey);
      setRangeFill(sqft);
      $('#q-sqft-out').textContent = quote.sqft.toLocaleString('en-US') + ' sq ft';

      linesEl.textContent = '';
      r.lines.forEach((l) => {
        const li = el('li');
        li.append(el('span', null, l.label), el('span', null, money(l.amount)));
        linesEl.appendChild(li);
      });
      if (r.discount > 0) {
        const li = el('li', 'is-off');
        li.append(el('span', null, FREQUENCIES[quote.freq].label + ' discount (' + Math.round(r.off * 100) + '%)'), el('span', null, '-' + money(r.discount)));
        linesEl.appendChild(li);
      }

      if (animate && !first) {
        tweenText(totalEl, Math.round(r.total), money, 550);
        totalEl.classList.remove('pulse');
        void totalEl.offsetWidth;
        totalEl.classList.add('pulse');
        sparkBurst(spark, 7);
      } else {
        tweens.set(totalEl, { value: Math.round(r.total) });
        totalEl.textContent = money(Math.round(r.total));
      }
      $('#q-per').textContent = quote.freq === 'once' ? 'for this clean' : 'per clean, ' + FREQUENCIES[quote.freq].label.toLowerCase();
      $('#q-crew').textContent = r.cleaners + (r.cleaners === 1 ? ' cleaner' : ' cleaners');
      $('#q-time').textContent = fmtHours(r.hours);

      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => { status.textContent = 'Your price is ' + money(Math.round(r.total)) + ', with ' + r.cleaners + (r.cleaners === 1 ? ' cleaner' : ' cleaners') + ' for about ' + fmtHours(r.hours) + '.'; }, 600);
      first = false;
      hooks.quoteChanged();
    }

    $('#q-book').addEventListener('click', () => hooks.bookFromQuote());

    applyService();
    render(false);

    return {
      setService(id) { svc.select(id); quote.service = id; clampSteppers(); applyService(); render(true); },
      setFreq(id) { quote.freq = id; freq.select(id); render(true); }
    };
  }

  /* ========================================================================
     07 ROOM CHECKLIST AND SPARKLE METER
     ======================================================================== */
  function initChecklist() {
    const root = $('.chk');
    const list = $('#chk-list');
    const panel = $('#chk-panel');
    const track = $('#meter-track');
    const fill = $('#meter-fill');
    const stars = $$('.meter__star');
    const checked = new Set();
    let room = 'kitchen';
    let level = 'standard';
    let lastPct = 0;

    const visible = (r) => ROOMS[r].items.map((it, i) => ({ id: r + ':' + i, text: it[0], deep: !!it[1] })).filter((it) => level === 'deep' || !it.deep);

    function updateMeter(celebrate) {
      let total = 0;
      let done = 0;
      Object.keys(ROOMS).forEach((r) => {
        const items = visible(r);
        const d = items.filter((it) => checked.has(it.id)).length;
        total += items.length;
        done += d;
        const badge = $('[data-room-n="' + r + '"]');
        if (badge) badge.textContent = d + '/' + items.length;
      });
      const pct = total ? Math.round((done / total) * 100) : 0;
      fill.style.setProperty('--p', pct + '%');
      track.setAttribute('aria-valuenow', String(pct));
      track.setAttribute('aria-valuetext', pct + ' percent sparkly');
      $('#meter-done').textContent = String(done);
      $('#meter-total').textContent = String(total);
      $('#meter-level').textContent = pct >= 100 ? 'Spotless' : pct >= 75 ? 'Gleaming' : pct >= 50 ? 'Fresh' : pct >= 25 ? 'Tidy' : 'Dusty';
      stars.forEach((s, i) => s.classList.toggle('lit', pct >= (i + 1) * 25));
      if (celebrate && pct === 100 && lastPct < 100) sparkBurst($('#meter-burst'), 14);
      lastPct = pct;
    }

    function renderList(markNew) {
      list.textContent = '';
      let n = 0;
      visible(room).forEach((it) => {
        const li = el('li');
        const label = el('label', 'check' + (it.deep ? ' check--deep' : '') + (it.deep && markNew ? ' is-new' : ''));
        if (it.deep && markNew) label.style.setProperty('--i', n++);
        const input = el('input');
        input.type = 'checkbox';
        input.checked = checked.has(it.id);
        input.dataset.id = it.id;
        const box = el('span', 'check__box');
        const svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(SVGNS, 'path');
        path.setAttribute('d', 'm5 12.5 4.5 4.5L19 7');
        svg.appendChild(path);
        box.appendChild(svg);
        label.append(input, box, el('span', 'check__txt', it.text));
        if (it.deep) label.appendChild(el('span', 'check__tag', 'Deep'));
        li.appendChild(label);
        list.appendChild(li);
      });
    }

    list.addEventListener('change', (e) => {
      const input = e.target;
      if (input.checked) checked.add(input.dataset.id); else checked.delete(input.dataset.id);
      updateMeter(true);
    });

    tabs($('#chk-tabs'), (tab) => {
      room = tab.dataset.room;
      panel.setAttribute('aria-labelledby', tab.id);
      renderList(false);
    });

    radioGroup($('#chk-level'), (v) => {
      level = v;
      root.classList.toggle('chk--standard', v === 'standard');
      root.classList.toggle('chk--deep', v === 'deep');
      renderList(v === 'deep');
      updateMeter(false);
    });

    $('#chk-all').addEventListener('click', () => {
      visible(room).forEach((it) => checked.add(it.id));
      renderList(false);
      updateMeter(true);
    });
    $('#chk-reset').addEventListener('click', () => {
      checked.clear();
      renderList(false);
      updateMeter(false);
    });

    root.classList.add('chk--standard');
    renderList(false);
    updateMeter(false);
  }

  /* ========================================================================
     08 BOOKING WIDGET
     ======================================================================== */
  const booking = { step: 1, service: 'clean', freq: 'once', date: null, win: null, promo: null, plan: null };
  const bookingDays = [];

  function windowAvailable(day, w) {
    if (day.date.getDay() === 0) return w === 1 && (day.index * 2 + w) % 5 !== 3; // Sundays: 11 AM to 2 PM only
    return (day.index * 2 + w) % 5 !== 3;
  }
  const dayAvailable = (day) => WINDOWS.some((_, w) => windowAvailable(day, w));

  function bookingPrice() {
    const p = priceFor(Object.assign({}, quote, { service: booking.service, freq: booking.freq }));
    const promoOff = booking.promo ? Math.round(p.total * booking.promo.pct * 100) / 100 : 0;
    return Object.assign({}, p, { promoOff, final: p.total - promoOff });
  }

  function serviceName(id) { return REPAIRS[id] ? REPAIRS[id].name : CLEANING[id].name; }
  function dayLabel(day) { return day.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
  function selectedDay() { return bookingDays.find((d) => d.iso === booking.date) || null; }

  function initBooking() {
    const form = $('#book-form');
    const nextBtn = $('#b-next');
    const backBtn = $('#b-back');
    const steps = $$('.step', form);
    const progress = $$('.progress__item');
    const nextLabels = { 1: 'Choose a time', 2: 'Add your details', 3: 'Review booking', 4: 'Confirm booking' };
    const fields = { street: $('#f-street'), zip: $('#f-zip'), name: $('#f-name'), phone: $('#f-phone'), email: $('#f-email') };

    // Step 1 groups
    const svcGroup = radioGroup($('#b-service'), (v) => {
      booking.service = v;
      const repeatable = !REPAIRS[v] && CLEANING[v].repeat;
      if (!repeatable) booking.freq = 'once';
      booking.plan = null;
      syncStep1();
      renderSide();
    });
    const freqGroup = radioGroup($('#b-freq'), (v) => { booking.freq = v; booking.plan = null; syncStep1(); renderSide(); });

    function syncStep1() {
      const repair = !!REPAIRS[booking.service];
      const repeatable = !repair && CLEANING[booking.service].repeat;
      svcGroup.select(booking.service);
      freqGroup.select(booking.freq);
      $('#b-freq-group').hidden = !repeatable;
      const home = $('#b-home');
      home.textContent = '';
      if (repair) {
        home.textContent = 'A licensed technician visits, quotes the job in writing and only starts once you say yes.';
      } else {
        const s = CLEANING[booking.service];
        const bedsText = quote.beds === 0 ? 'Studio' : quote.beds + ' ' + s.rooms[0].toLowerCase();
        home.append(bedsText + ', ' + quote.baths + ' ' + s.rooms[1].toLowerCase() + ', ' + quote.sqft.toLocaleString('en-US') + ' sq ft, ' + quote.addons.size + (quote.addons.size === 1 ? ' extra. ' : ' extras. '));
        const a = el('a', null, 'Adjust in the calculator');
        a.href = '#quote';
        home.appendChild(a);
      }
      const note = $('#b-plan');
      note.hidden = !booking.plan;
      if (booking.plan) note.textContent = booking.plan;
    }

    // Step 2: dates and windows
    const dateHost = $('#b-dates');
    const winHost = $('#b-windows');
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 1; i <= 14; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      bookingDays.push({ index: i, date, iso: date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') });
    }
    bookingDays.forEach((day) => {
      const b = el('button', 'dateopt');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.dataset.value = day.iso;
      b.disabled = !dayAvailable(day);
      const dow = day.index === 1 ? 'Tmrw' : day.date.toLocaleDateString('en-US', { weekday: 'short' });
      b.append(el('small', null, dow), el('b', null, String(day.date.getDate())), el('small', null, day.date.toLocaleDateString('en-US', { month: 'short' })));
      b.setAttribute('aria-label', dayLabel(day) + (b.disabled ? ', fully booked' : ''));
      dateHost.appendChild(b);
    });
    WINDOWS.forEach((w, i) => {
      const b = el('button', 'chip', w.label);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.dataset.value = String(i);
      winHost.appendChild(b);
    });
    const dateGroup = radioGroup(dateHost, (iso) => {
      booking.date = iso;
      updateWindows();
      renderSide();
      hideErr2();
    });
    const winGroup = radioGroup(winHost, (v) => { booking.win = Number(v); renderSide(); hideErr2(); });
    dateGroup.sync();
    winGroup.sync();

    function updateWindows() {
      const day = selectedDay();
      $$('[role="radio"]', winHost).forEach((b, i) => {
        const free = day ? windowAvailable(day, i) : true;
        b.disabled = !free;
        b.setAttribute('aria-label', WINDOWS[i].label + (free ? '' : ', full'));
      });
      if (booking.win != null && day && !windowAvailable(day, booking.win)) { booking.win = null; winGroup.select(''); }
      winGroup.sync();
    }
    function hideErr2() { $('#b-err2').hidden = true; }

    // Validation
    function setErr(input, msg) {
      const err = $('#' + input.id + '-err');
      if (msg) { input.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; }
      else { input.removeAttribute('aria-invalid'); err.hidden = true; err.textContent = ''; }
      return !msg;
    }
    function validateStep3() {
      const f = fields;
      const zip = f.zip.value.trim();
      const checks = [
        setErr(f.street, f.street.value.trim().length < 5 ? 'Enter your street address so we can find you.' : ''),
        setErr(f.zip, !/^\d{5}$/.test(zip) ? 'Enter a 5-digit ZIP.' : (!SERVICE_AREAS.some((a) => a.zip === zip) ? 'We do not serve ' + zip + ' yet. For this demo try ' + SERVICE_AREAS[0].zip + '.' : '')),
        setErr(f.name, f.name.value.trim().length < 2 ? 'Enter your full name.' : ''),
        setErr(f.phone, f.phone.value.replace(/\D/g, '').length < 10 ? 'Enter a mobile number with at least 10 digits.' : ''),
        setErr(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? 'Enter a valid email, like you@example.com.' : '')
      ];
      const firstBad = Object.values(f).find((input) => input.getAttribute('aria-invalid') === 'true');
      if (firstBad) firstBad.focus();
      return checks.every(Boolean);
    }
    Object.values(fields).forEach((input) => input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') setErr(input, ''); }));
    fields.zip.addEventListener('input', () => { fields.zip.value = fields.zip.value.replace(/\D/g, '').slice(0, 5); });

    // Step navigation
    function setStep(n, focus) {
      booking.step = n;
      steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
      progress.forEach((p) => {
        const i = Number(p.dataset.step);
        p.classList.toggle('is-done', i < n);
        p.classList.toggle('is-current', i === n);
        if (i === n) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
      });
      backBtn.hidden = n === 1;
      nextBtn.firstChild.textContent = nextLabels[n] + ' ';
      if (n === 3 && !fields.zip.value && checkedZip) fields.zip.value = checkedZip;
      if (n === 4) renderReview();
      renderSide();
      if (focus) {
        const title = $('.step__title', steps[n - 1]);
        if (title) title.focus({ preventScroll: true });
        const top = $('.book__main').getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.5) $('.book__main').scrollIntoView();
      }
    }

    function goNext() {
      if (booking.step === 2) {
        if (!booking.date || booking.win == null) {
          const err = $('#b-err2');
          err.textContent = !booking.date ? 'Pick a day to continue.' : 'Pick an arrival window to continue.';
          err.hidden = false;
          return;
        }
      }
      if (booking.step === 3 && !validateStep3()) return;
      if (booking.step === 4) { confirmBooking(); return; }
      setStep(booking.step + 1, true);
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); goNext(); });
    backBtn.addEventListener('click', () => setStep(booking.step - 1, true));

    // Review, side summary, promo
    function renderSide() {
      const p = bookingPrice();
      const side = $('#b-side');
      side.textContent = '';
      const row = (k, v) => { const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); side.appendChild(d); };
      row('Service', serviceName(booking.service));
      if (!REPAIRS[booking.service] && CLEANING[booking.service].repeat) row('How often', FREQUENCIES[booking.freq].label);
      const day = selectedDay();
      row('Day', day ? day.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Not chosen');
      row('Arrival', booking.win != null ? WINDOWS[booking.win].label : 'Not chosen');
      $('#b-side-total').textContent = money(p.final);
    }

    function renderReview() {
      const dl = $('#b-review');
      dl.textContent = '';
      const row = (k, v) => { dl.append(el('dt', null, k), el('dd', null, v)); };
      const day = selectedDay();
      row('Service', serviceName(booking.service));
      if (!REPAIRS[booking.service] && CLEANING[booking.service].repeat) row('How often', FREQUENCIES[booking.freq].label);
      if (booking.plan) row('Plan', booking.plan);
      row('When', (day ? dayLabel(day) : '') + ', ' + (booking.win != null ? WINDOWS[booking.win].label : ''));
      row('Where', fields.street.value.trim() + ($('#f-unit').value.trim() ? ', ' + $('#f-unit').value.trim() : '') + ', ' + fields.zip.value);
      row('Access', $('#f-access').value + '. ' + $('#f-pets').value + '. ' + $('#f-parking').value + '.');
      row('Contact', fields.name.value.trim() + ', ' + fields.phone.value.trim() + ', ' + fields.email.value.trim());
      renderReviewPrice();
    }
    function renderReviewPrice() {
      const p = bookingPrice();
      const ul = $('#b-lines');
      ul.textContent = '';
      p.lines.forEach((l) => { const li = el('li'); li.append(el('span', null, l.label), el('span', null, money(l.amount))); ul.appendChild(li); });
      if (p.discount > 0) { const li = el('li', 'is-off'); li.append(el('span', null, FREQUENCIES[booking.freq].label + ' discount'), el('span', null, '-' + money(p.discount))); ul.appendChild(li); }
      if (p.promoOff > 0) { const li = el('li', 'is-off'); li.append(el('span', null, 'Promo ' + booking.promo.code), el('span', null, '-' + money(p.promoOff))); ul.appendChild(li); }
      $('#b-total').textContent = money(p.final);
      renderSide();
    }

    const promoInput = $('#b-promo');
    const promoMsg = $('#b-promo-msg');
    $('#b-promo-apply').addEventListener('click', applyPromo);
    promoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
    function applyPromo() {
      const code = promoInput.value.trim().toUpperCase();
      promoMsg.className = 'promo__msg';
      if (!code) {
        booking.promo = null;
        promoMsg.textContent = 'Type a code first, or leave it blank to skip.';
        promoMsg.classList.add('is-err');
      } else if (PROMO_CODES[code]) {
        booking.promo = { code, pct: PROMO_CODES[code] };
        promoMsg.textContent = code + ' applied. That is ' + Math.round(PROMO_CODES[code] * 100) + '% off your total.';
        promoMsg.classList.add('is-ok');
        sparkBurst($('#b-promo-apply'), 8);
      } else {
        booking.promo = null;
        promoMsg.textContent = 'Hmm, "' + code + '" is not a code we know. Check the spelling, or try FRESH10.';
        promoMsg.classList.add('is-err');
      }
      renderReviewPrice();
    }

    // Confirm and success
    let confirmed = null;
    function buildBooking(ref) {
      const day = selectedDay();
      const p = bookingPrice();
      return {
        reference: ref, service: booking.service, frequency: booking.freq, date: booking.date, window: WINDOWS[booking.win].label,
        address: { street: fields.street.value.trim(), unit: $('#f-unit').value.trim(), zip: fields.zip.value },
        access: $('#f-access').value, pets: $('#f-pets').value, parking: $('#f-parking').value, notes: $('#f-notes').value.trim(),
        contact: { name: fields.name.value.trim(), phone: fields.phone.value.trim(), email: fields.email.value.trim() },
        promo: booking.promo ? booking.promo.code : null, total: p.final, crewHours: p.hours, dayLabel: dayLabel(day)
      };
    }
    function submitBooking(payload) {
      // FRONT-END ONLY: POST `payload` to your booking endpoint here, e.g.
      // return fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      return Promise.resolve(payload);
    }
    function confirmBooking() {
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let ref = 'ZST-';
      for (let i = 0; i < 5; i++) ref += alphabet[Math.floor(Math.random() * alphabet.length)];
      const payload = buildBooking(ref);
      nextBtn.disabled = true;
      submitBooking(payload).then(() => {
        confirmed = payload;
        nextBtn.disabled = false;
        form.hidden = true;
        $('.progress').hidden = true;
        const box = $('#book-success');
        box.hidden = false;
        $('#success-ref').textContent = ref;
        $('#success-when').textContent = payload.dayLabel + ', arriving ' + payload.window + ' at ' + payload.address.street + '.';
        box.focus({ preventScroll: true });
        $('.book__main').scrollIntoView();
        confetti($('#success-burst'), 44);
        sparkBurst($('.success__badge'), 10);
      });
    }

    $('#b-ics').addEventListener('click', () => { if (confirmed) downloadICS(confirmed); });
    $('#b-again').addEventListener('click', () => {
      confirmed = null;
      form.reset();
      booking.date = null; booking.win = null; booking.promo = null; booking.plan = null;
      dateGroup.select(''); winGroup.select('');
      updateWindows();
      promoMsg.textContent = ''; promoMsg.className = 'promo__msg';
      $$('[aria-invalid]', form).forEach((i) => i.removeAttribute('aria-invalid'));
      $$('.field__err', form).forEach((n) => { n.hidden = true; });
      $('#book-success').hidden = true;
      form.hidden = false;
      $('.progress').hidden = false;
      syncStep1();
      setStep(1, true);
    });

    syncStep1();
    setStep(1, false);

    return {
      setService(id, focus) {
        booking.service = id;
        if (REPAIRS[id] || !CLEANING[id].repeat) booking.freq = 'once';
        booking.plan = null;
        syncStep1();
        setStep(1, !!focus);
      },
      fromQuote() {
        booking.service = quote.service;
        booking.freq = quote.freq;
        booking.plan = null;
        syncStep1();
        setStep(1, true);
      },
      fromPlan(text, freqId) {
        booking.service = 'clean';
        booking.freq = freqId;
        booking.plan = text;
        syncStep1();
        setStep(1, true);
      },
      refresh() { syncStep1(); renderSide(); if (booking.step === 4) renderReviewPrice(); }
    };
  }

  /** Build and download an .ics calendar file for a confirmed booking */
  function downloadICS(b) {
    const day = bookingDays.find((d) => d.iso === b.date);
    const startHour = WINDOWS.find((w) => w.label === b.window).start;
    const begin = new Date(day.date);
    begin.setHours(startHour, 0, 0, 0);
    const end = new Date(begin.getTime() + Math.max(2, Math.ceil(b.crewHours)) * 3600000);
    const stamp = (d) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
    const esc = (t) => String(t).replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zestly//Booking//EN', 'BEGIN:VEVENT',
      'UID:' + b.reference + '@zestly.example',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(begin), 'DTEND:' + stamp(end),
      'SUMMARY:' + esc('Zestly: ' + serviceName(b.service)),
      'LOCATION:' + esc(b.address.street + ' ' + b.address.zip),
      'DESCRIPTION:' + esc('Reference ' + b.reference + '. Arrival window ' + b.window + '. Free changes until 24 hours before.'),
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = el('a');
    a.href = url;
    a.download = 'zestly-' + b.reference + '.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ========================================================================
     09 BEFORE / AFTER
     ======================================================================== */
  function initBeforeAfter() {
    const ba = $('#ba');
    const range = $('#ba-range');
    const update = () => {
      ba.style.setProperty('--pos', range.value + '%');
      range.setAttribute('aria-valuetext', range.value + ' percent before, ' + (100 - range.value) + ' percent after');
    };
    range.addEventListener('input', update);
    update();
  }

  /* ========================================================================
     10 PLANS SLIDER
     ======================================================================== */
  function initPlans(hooks) {
    const slider = $('#plan-visits');
    const out = $('#plan-visits-out');
    const save = $('#plan-save');

    function monthly(key, visits) { return Math.round(visits * PLANS[key].per * (1 - PLAN_DISCOUNT[visits])); }
    function render(animate) {
      const visits = Number(slider.value);
      const d = PLAN_DISCOUNT[visits];
      out.textContent = visits + (visits === 1 ? ' visit' : ' visits');
      setRangeFill(slider);
      Object.keys(PLANS).forEach((key) => {
        const price = $('[data-plan-price="' + key + '"]');
        const per = $('[data-plan-per="' + key + '"]');
        const total = monthly(key, visits);
        if (animate) { tweenText(price, total, money, 450); } else { tweens.set(price, { value: total }); price.textContent = money(total); }
        per.textContent = money(Math.round(PLANS[key].per * (1 - d)));
      });
      const yearly = Math.round(visits * PLANS.plus.per * d * 12);
      if (animate) tweenText(save, yearly, money, 600); else { tweens.set(save, { value: yearly }); save.textContent = money(yearly); }
    }
    slider.addEventListener('input', () => render(true));
    render(false);

    $$('[data-plan-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.planPick;
        const visits = Number(slider.value);
        const freqId = visits >= 4 ? 'weekly' : visits >= 2 ? 'biweekly' : 'monthly';
        hooks.bookPlan(PLANS[key].name + ' plan, ' + visits + (visits === 1 ? ' visit' : ' visits') + ' a month: ' + money(monthly(key, visits)) + ' a month.', freqId);
      });
    });
  }

  /* ========================================================================
     11 CAROUSELS AND FAQ ACCORDION
     ======================================================================== */
  function initCarousels() {
    $$('[data-carousel]').forEach((root) => {
      const viewport = $('.car__viewport', root);
      const slides = Array.from($('.car__track', root).children);
      const prev = $('[data-dir="-1"]', root);
      const next = $('[data-dir="1"]', root);
      const status = $('[data-car-status]', root);
      let timer;

      const behavior = () => (isReduced() ? 'auto' : 'smooth');
      const stepSize = () => slides[0].getBoundingClientRect().width + 16;
      function update() {
        prev.disabled = viewport.scrollLeft <= 2;
        next.disabled = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2;
      }
      function announce() {
        const index = clamp(Math.round(viewport.scrollLeft / stepSize()), 0, slides.length - 1);
        status.textContent = 'Showing ' + (index + 1) + ' of ' + slides.length;
      }
      function move(dir) { viewport.scrollBy({ left: dir * stepSize(), behavior: behavior() }); }

      prev.addEventListener('click', () => move(-1));
      next.addEventListener('click', () => move(1));
      viewport.addEventListener('scroll', () => { update(); clearTimeout(timer); timer = setTimeout(announce, 200); }, { passive: true });
      viewport.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      });
      window.addEventListener('resize', update);
      update();
    });
  }

  function initAccordion() {
    const root = $('[data-accordion]');
    const buttons = $$('.acc__btn', root);
    const panelOf = (b) => document.getElementById(b.getAttribute('aria-controls'));
    function set(btn, open) {
      btn.setAttribute('aria-expanded', String(open));
      panelOf(btn).classList.toggle('is-open', open);
    }
    buttons.forEach((btn, i) => {
      set(btn, btn.getAttribute('aria-expanded') === 'true');
      btn.addEventListener('click', () => {
        const willOpen = btn.getAttribute('aria-expanded') !== 'true';
        buttons.forEach((b) => set(b, false));
        set(btn, willOpen);
      });
      btn.addEventListener('keydown', (e) => {
        let n = -1;
        if (e.key === 'ArrowDown') n = (i + 1) % buttons.length;
        else if (e.key === 'ArrowUp') n = (i - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = buttons.length - 1;
        if (n > -1) { e.preventDefault(); buttons[n].focus(); }
      });
    });
  }

  /* ========================================================================
     12 CONTACT FORM AND OPENING HOURS
     ======================================================================== */
  function initContact() {
    const form = $('#contact-form');
    const ok = $('#contact-ok');
    const name = $('#c-name');
    const email = $('#c-email');
    const msg = $('#c-msg');
    function setErr(input, text) {
      const err = $('#' + input.id + '-err');
      if (text) { input.setAttribute('aria-invalid', 'true'); err.textContent = text; err.hidden = false; }
      else { input.removeAttribute('aria-invalid'); err.hidden = true; }
      return !text;
    }
    [name, email, msg].forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) setErr(i, ''); }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const good = [
        setErr(name, name.value.trim().length < 2 ? 'Enter your name.' : ''),
        setErr(email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? 'Enter a valid email, like you@example.com.' : ''),
        setErr(msg, msg.value.trim().length < 10 ? 'Tell us a little more, at least a sentence.' : '')
      ];
      if (!good.every(Boolean)) { [name, email, msg].find((i) => i.getAttribute('aria-invalid')).focus(); return; }
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      // FRONT-END ONLY: replace this timeout with fetch('/your-form-endpoint', { method: 'POST', body: new FormData(form) }).
      setTimeout(() => {
        btn.disabled = false;
        form.reset();
        ok.hidden = false;
        ok.focus();
        sparkBurst($('.form-ok__badge', ok), 8);
      }, 400);
    });
  }

  function initHours() {
    const body = $('#hours-body');
    const status = $('#open-status');
    // Monday first in the table
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
      const tr = el('tr');
      tr.dataset.day = String(d);
      tr.append(el('td', null, HOURS[d].day), el('td', null, fmtHour(HOURS[d].open) + ' to ' + fmtHour(HOURS[d].close)));
      body.appendChild(tr);
    });
    function update() {
      const now = new Date();
      const day = now.getDay();
      const h = now.getHours() + now.getMinutes() / 60;
      $$('tr', body).forEach((tr) => tr.classList.toggle('is-today', Number(tr.dataset.day) === day));
      const t = HOURS[day];
      let text;
      let open = false;
      if (h >= t.open && h < t.close) {
        open = true;
        text = h >= t.close - 1 ? 'Closing soon, we close at ' + fmtHour(t.close) : 'Open now, closes at ' + fmtHour(t.close);
      } else if (h < t.open) {
        text = 'Closed. Opens today at ' + fmtHour(t.open);
      } else {
        const nextDay = HOURS[(day + 1) % 7];
        text = 'Closed. Opens tomorrow at ' + fmtHour(nextDay.open);
      }
      status.textContent = text;
      status.classList.toggle('is-open', open);
    }
    update();
    setInterval(update, 60000);
  }

  /* ========================================================================
     13 INIT
     ======================================================================== */
  function init() {
    hydrate();
    initReveal();
    initCounters();
    initHeader();
    initDrawer();
    const zipApi = initZip();
    initMap(zipApi);

    let bookApi;
    let quoteApi;
    const hooks = {
      priceService(id) { quoteApi.setService(id); goTo('#quote'); },
      bookService(id) { bookApi.setService(id, false); goTo('#book'); },
      bookFromQuote() { bookApi.fromQuote(); goTo('#book'); },
      bookPlan(text, freqId) { bookApi.fromPlan(text, freqId); goTo('#book'); },
      quoteChanged() { if (bookApi) bookApi.refresh(); }
    };
    initServices(hooks);
    quoteApi = initQuote(hooks);
    initChecklist();
    bookApi = initBooking();
    initBeforeAfter();
    initPlans(hooks);
    initCarousels();
    initAccordion();
    initContact();
    initHours();
  }

  init();
})();
