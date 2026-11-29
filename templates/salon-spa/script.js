/* ==========================================================================
   Oleander & Oat | Salon, spa & barbershop template
   Vanilla JS, no dependencies. Sections:
   01 Config & data        08 Menu (tabs + basket buttons)   15 Gift card
   02 Helpers              09 Rituals                         16 Reviews carousel
   03 Header & nav         10 Basket store                    17 Hours & open status
   04 Scroll effects       11 Booking flow                    18 FAQ & newsletter
   05 Reveal on scroll     12 Team shortcuts                  19 Init
   06 Cursor glow          13 Before / after
   07 Toast                14 Gallery lightbox
   ========================================================================== */
(() => {
  'use strict';
  document.documentElement.classList.add('js-ready');

  /* 01 CONFIG & DATA ------------------------------------------------------ */
  const CURRENCY = '$';                      // change once, updates every price on the page
  const TIMEZONE = 'America/New_York';       // salon's timezone (used for open/closed + booking slots)
  const BOOKING = {
    slotStepMins: 30,                        // gap between bookable start times
    leadMins: 60,                            // earliest booking = now + this many minutes
    daysAhead: 21,                           // how many days the date strip shows
    business: 'Oleander & Oat',
    address: '48 Linden Row, Asheville, NC 28801',
    uidDomain: 'oleanderandoat.example',
    refPrefix: 'OO'
  };

  // Menu. price in whole currency units, mins = duration, from = "from" pricing
  const SERVICES = {
    hair: [
      { id: 'hair-cut', name: 'Signature cut & finish', desc: 'Consultation, shampoo, precision cut and a styled finish.', price: 85, mins: 60 },
      { id: 'hair-blow', name: 'Blowout & style', desc: 'Scalp massage, cleanse and a smooth, lasting blow-dry.', price: 55, mins: 45 },
      { id: 'hair-gloss', name: 'Restorative gloss treatment', desc: 'Bond-repairing mask and clear gloss for shine and strength.', price: 70, mins: 45 },
      { id: 'hair-updo', name: 'Occasion updo', desc: 'Weddings, galas and everything in between. Trial advised.', price: 120, mins: 75 },
      { id: 'hair-kids', name: 'Children\u2019s cut', desc: 'For under-12s, with a patient hand and a lollipop.', price: 38, mins: 30 }
    ],
    colour: [
      { id: 'col-root', name: 'Root retouch', desc: 'Ammonia-free colour matched to your existing shade.', price: 95, mins: 90 },
      { id: 'col-full', name: 'Full colour & gloss', desc: 'All-over colour, toner and a glossing finish.', price: 145, mins: 120 },
      { id: 'col-high', name: 'Partial highlights', desc: 'Face-framing or crown foils, toned and finished.', price: 165, mins: 120 },
      { id: 'col-bal', name: 'Balayage', desc: 'Hand-painted, lived-in colour with a soft grow-out.', price: 240, mins: 180, from: true },
      { id: 'col-fix', name: 'Colour correction', desc: 'Priced after consultation. Please book a 30-minute chat first.', price: 280, mins: 210, from: true }
    ],
    nails: [
      { id: 'nail-man', name: 'Classic manicure', desc: 'Shape, cuticle care, hand massage and polish.', price: 45, mins: 45 },
      { id: 'nail-gel', name: 'Gel manicure', desc: 'Long-wear gel colour with a warm paraffin finish.', price: 62, mins: 60 },
      { id: 'nail-ped', name: 'Spa pedicure', desc: 'Soak, scrub, mask, massage and polish.', price: 78, mins: 60 },
      { id: 'nail-gped', name: 'Gel pedicure', desc: 'Our spa pedicure finished with chip-free gel.', price: 88, mins: 75 },
      { id: 'nail-art', name: 'Nail art, per hand', desc: 'Hand-painted detail added to any manicure.', price: 18, mins: 20 }
    ],
    facials: [
      { id: 'fac-exp', name: 'Express radiance facial', desc: 'Cleanse, exfoliate and mask. Perfect before an event.', price: 75, mins: 45 },
      { id: 'fac-sig', name: 'Signature botanical facial', desc: 'Skin analysis, steam, extractions, massage and a plant-oil finish.', price: 135, mins: 75 },
      { id: 'fac-peel', name: 'Deep renewal peel', desc: 'Gentle fruit-acid peel to refine texture and tone.', price: 160, mins: 60 },
      { id: 'fac-lymph', name: 'Lymphatic sculpt facial', desc: 'Sculpting massage that releases puffiness and tension.', price: 150, mins: 75 }
    ],
    body: [
      { id: 'body-swe', name: 'Swedish massage', desc: 'Long, flowing strokes to ease the whole body.', price: 110, mins: 60 },
      { id: 'body-deep', name: 'Deep tissue massage', desc: 'Firm, focused work on knots, shoulders and lower back.', price: 135, mins: 75 },
      { id: 'body-stone', name: 'Hot stone massage', desc: 'Warmed basalt stones melt tension from the muscles.', price: 145, mins: 75 },
      { id: 'body-scalp', name: 'Scalp & shoulder ritual', desc: 'Warm oil, acupressure and a slow neck release.', price: 45, mins: 30 },
      { id: 'body-polish', name: 'Body polish & wrap', desc: 'Sea-salt scrub, botanical mask and a warm cocoon wrap.', price: 165, mins: 90 }
    ],
    barber: [
      { id: 'bar-cut', name: 'Classic cut', desc: 'Scissor and clipper work with a neck shave to finish.', price: 48, mins: 40 },
      { id: 'bar-fade', name: 'Skin fade', desc: 'A sharp, blended fade tailored to your head shape.', price: 55, mins: 45 },
      { id: 'bar-beard', name: 'Beard sculpt & hot towel', desc: 'Shape, trim and conditioning oil, finished with a hot towel.', price: 38, mins: 30 },
      { id: 'bar-works', name: 'The full works', desc: 'Cut, beard sculpt, hot towel and a scalp massage.', price: 80, mins: 70 },
      { id: 'bar-shave', name: 'Hot towel shave', desc: 'Straight razor, steaming towels and a calming balm.', price: 52, mins: 40 }
    ]
  };
  const CATEGORY_LABEL = { hair: 'Hair', colour: 'Colour', nails: 'Nails', facials: 'Facials', body: 'Massage & body', barber: 'Barber' };

  // Team. days = days they work (0 = Sunday). cats = menu categories they cover.
  const STYLISTS = [
    { id: 'odette', name: 'Odette Marchetti', short: 'Odette', role: 'Colour director', cats: ['hair', 'colour'], days: [3, 4, 5, 6] },
    { id: 'jonah', name: 'Jonah Reyes', short: 'Jonah', role: 'Barber & grooming', cats: ['barber', 'hair'], days: [2, 3, 4, 5, 6] },
    { id: 'mireille', name: 'Mireille Okafor', short: 'Mireille', role: 'Facialist & body therapist', cats: ['facials', 'body'], days: [2, 4, 5, 6, 0] },
    { id: 'sana', name: 'Sana Whitlock', short: 'Sana', role: 'Nails & hands', cats: ['nails'], days: [3, 4, 5, 6, 0] }
  ];

  // Signature rituals with two pricing modes
  const RITUALS = {
    bridal: { name: 'The Bridal Ritual', mins: 240,
      monthly: { price: 265, per: 'per month for 3 months', note: 'Spread the cost. Pause or cancel before the final instalment.' },
      package: { price: 725, per: 'one time', note: 'Pay once and save $70. Valid for 9 months.' } },
    couples: { name: 'Couples Spa Day', mins: 210,
      monthly: { price: 175, per: 'per month for 3 months', note: 'A day for two, paid in three easy parts.' },
      package: { price: 480, per: 'for two, one time', note: 'Pay once and save $45. Valid for 6 months.' } },
    glow: { name: 'Monthly Glow', mins: 150,
      monthly: { price: 98, per: 'per month, rolling', note: 'Visit every month. Pause or cancel with 7 days\u2019 notice.' },
      package: { price: 270, per: 'for three visits', note: 'Pay once and save $24. Use within 5 months.' } }
  };

  const GIFT_AMOUNTS = [50, 100, 150, 250];
  const GIFT_DEFAULT = 100;

  /* 02 HELPERS ------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const money = (n) => CURRENCY + Number(n).toLocaleString('en-US');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  function fmtDur(mins) {
    const h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return `${m} min`;
    return m ? `${h} hr ${m} min` : `${h} hr`;
  }
  function fmtClock(mins, compact) {
    const h = Math.floor(mins / 60), m = mins % 60;
    const h12 = h % 12 || 12, suffix = h >= 12 ? 'pm' : 'am';
    return compact && !m ? `${h12} ${suffix}` : `${h12}:${pad(m)} ${suffix}`;
  }
  const parseClock = (str) => { const [h, m] = str.split(':').map(Number); return h * 60 + m; };
  const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  /** Current date/time in the salon's timezone */
  function zonedNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short' }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return { y: +get('year'), m: +get('month'), d: +get('day'), dow: DOW_SHORT.indexOf(get('weekday')), mins: +get('hour') * 60 + +get('minute') };
  }

  /** Small deterministic hash so "taken" slots are stable between renders */
  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h; }

  /** Roving-tabindex radio group: arrows move + select. Items must be buttons with role="radio". */
  function radioGroup(container, itemSel) {
    container.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const items = $$(itemSel, container).filter((b) => !b.disabled);
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + step + items.length) % items.length;
      items[next].focus();
      items[next].click();
    });
  }
  function checkRadio(container, itemSel, active) {
    const items = $$(itemSel, container);
    items.forEach((b) => { const on = b === active; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    if (!active) { const first = items.find((b) => !b.disabled); if (first) first.tabIndex = 0; }
  }

  /* 03 HEADER & NAV ------------------------------------------------------- */
  const header = $('#header');
  const nav = $('#siteNav');
  const navToggle = $('#navToggle');
  const navBackdrop = $('#navBackdrop');
  const desktopNav = window.matchMedia('(min-width: 1080px)');
  let backdropTimer;

  function openNav() {
    nav.classList.add('is-open');
    navBackdrop.hidden = false;
    clearTimeout(backdropTimer);
    requestAnimationFrame(() => navBackdrop.classList.add('is-visible'));
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    document.body.style.overflow = 'hidden';
    const first = $('.nav__link', nav);
    if (first) first.focus();
  }
  function closeNav(returnFocus) {
    if (!nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    navBackdrop.classList.remove('is-visible');
    backdropTimer = setTimeout(() => { navBackdrop.hidden = true; }, 500);
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    document.body.style.overflow = '';
    if (returnFocus) navToggle.focus();
  }
  navToggle.addEventListener('click', () => (nav.classList.contains('is-open') ? closeNav(true) : openNav()));
  navBackdrop.addEventListener('click', () => closeNav(true));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) closeNav(false); });
  desktopNav.addEventListener('change', (e) => { if (e.matches) closeNav(false); });
  document.addEventListener('keydown', (e) => {
    if (!nav.classList.contains('is-open')) return;
    if (e.key === 'Escape') { closeNav(true); return; }
    if (e.key !== 'Tab') return;
    // Focus trap: toggle button + everything inside the panel
    const list = [navToggle, ...$$('a[href], button:not([disabled])', nav)];
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Active-section highlighting
  function initActiveNav() {
    const links = new Map($$('.nav__link').map((a) => [a.getAttribute('href').slice(1), a]));
    const setCurrent = (id) => links.forEach((a, key) => (key === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setCurrent(links.has(en.target.id) ? en.target.id : ''); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('main > section[id]').forEach((s) => io.observe(s));
  }

  /* 04 SCROLL EFFECTS: header state, draw-on lines, parallax ---------------- */
  const drawEls = $$('.draw');
  const parallaxEls = $$('[data-parallax]');
  let ticking = false;

  function onScrollFrame() {
    ticking = false;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', window.scrollY > 24);

    drawEls.forEach((svg) => {
      const r = svg.getBoundingClientRect();
      const p = clamp((vh * 0.92 - r.top) / (vh * 0.5 + r.height * 0.25), 0, 1);
      svg.style.setProperty('--draw', p.toFixed(3));
    });

    parallaxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const speed = parseFloat(el.dataset.parallax) || 0;
      const max = r.height * 0.06;
      const py = clamp(-(r.top + r.height / 2 - vh / 2) * speed, -max, max);
      el.style.setProperty('--py', py.toFixed(1) + 'px');
    });
  }
  function requestScrollFrame() { if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); } }

  function initScrollEffects() {
    if (!reduceMotion.matches) {
      if (drawEls.length) document.documentElement.classList.add('js-draw');
    } else {
      drawEls.forEach((svg) => svg.style.setProperty('--draw', '1'));
      parallaxEls.length = 0;
      drawEls.length = 0;
    }
    window.addEventListener('scroll', requestScrollFrame, { passive: true });
    window.addEventListener('resize', requestScrollFrame);
    onScrollFrame();
  }

  /* 05 REVEAL ON SCROLL ----------------------------------------------------- */
  function initReveal() {
    const items = $$('.reveal');
    // Stagger siblings that share a parent
    const counts = new Map();
    items.forEach((el) => {
      const n = counts.get(el.parentElement) || 0;
      counts.set(el.parentElement, n + 1);
      el.style.setProperty('--d', Math.min(n, 6) * 90 + 'ms');
    });
    const show = (el) => { el.classList.add('is-in'); setTimeout(() => el.style.setProperty('--d', '0ms'), 2200); };
    if (reduceMotion.matches || !('IntersectionObserver' in window)) { items.forEach(show); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        // Also reveal anything already scrolled past (anchor jumps can skip the intersecting state)
        if (en.isIntersecting || en.boundingClientRect.top < 0) { show(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));

    // Safety net: never leave content stranded invisible
    const sweep = () => items.forEach((el) => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < window.innerHeight * 0.98) show(el); });
    window.addEventListener('load', () => setTimeout(sweep, 1200));
    setTimeout(sweep, 4000);
  }

  /* 06 CURSOR GLOW (fine pointers only) ------------------------------------- */
  function initGlow() {
    const glow = $('#cursorGlow');
    if (!glow || !finePointer.matches || reduceMotion.matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, running = false;
    const loop = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) requestAnimationFrame(loop); else running = false;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!glow.classList.contains('is-on')) { x = tx; y = ty; glow.classList.add('is-on'); }
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener('mouseleave', () => glow.classList.remove('is-on'));
  }

  /* 07 TOAST ---------------------------------------------------------------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  /* 08 MENU: tabs + select buttons ------------------------------------------ */
  const ALL_SERVICES = Object.entries(SERVICES).flatMap(([cat, list]) => list.map((s) => ({ ...s, cat })));
  const findService = (id) => ALL_SERVICES.find((s) => s.id === id);

  function renderMenu() {
    Object.entries(SERVICES).forEach(([cat, list]) => {
      const ul = $(`[data-list="${cat}"]`);
      if (!ul) return;
      ul.innerHTML = list.map((s) => `
        <li class="menu-row">
          <div class="menu-row__head">
            <h3 class="menu-row__name">${esc(s.name)}</h3>
            <span class="menu-row__leader" aria-hidden="true"></span>
            <span class="menu-row__price">${s.from ? '<small>from</small>' : ''}${money(s.price)}</span>
          </div>
          <p class="menu-row__desc">${esc(s.desc)}</p>
          <div class="menu-row__foot">
            <span class="chip">${icon('clock')}${fmtDur(s.mins)}</span>
            <button type="button" class="select-btn" data-service="${s.id}" aria-pressed="false" aria-label="Select ${esc(s.name)}">${icon('plus')}<span>Select</span></button>
          </div>
        </li>`).join('');
    });
  }

  function initTabs() {
    const tablist = $('#menuTabs');
    const tabs = $$('[role="tab"]', tablist);
    const activate = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: behavior() });
    };
    tablist.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t) activate(t, false); });
    tablist.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const map = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      activate(tabs[map[e.key]], true);
    });
  }

  /* 09 RITUALS --------------------------------------------------------------- */
  let ritualMode = 'monthly';
  function paintRituals() {
    $$('[data-ritual]').forEach((card) => {
      const d = RITUALS[card.dataset.ritual][ritualMode];
      $('[data-price]', card).textContent = money(d.price);
      $('[data-per]', card).textContent = d.per;
      $('[data-note]', card).textContent = d.note;
    });
  }
  function initRituals() {
    const toggle = $('#ritualToggle');
    toggle.dataset.mode = ritualMode;
    paintRituals();
    toggle.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mode]');
      if (!btn || btn.dataset.mode === ritualMode) return;
      ritualMode = btn.dataset.mode;
      toggle.dataset.mode = ritualMode;
      $$('.toggle__btn', toggle).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const cards = $$('[data-ritual]');
      if (reduceMotion.matches) { paintRituals(); refreshRitualItems(); return; }
      cards.forEach((c) => c.classList.add('is-swap'));
      setTimeout(() => { paintRituals(); refreshRitualItems(); cards.forEach((c) => c.classList.remove('is-swap')); }, 280);
    });
  }
  const ritualItem = (key) => {
    const r = RITUALS[key], d = r[ritualMode];
    return { id: 'ritual-' + key, name: `${r.name} (${ritualMode === 'monthly' ? 'first month' : 'package'})`, price: d.price, mins: r.mins, cats: [] };
  };
  function refreshRitualItems() {
    let changed = false;
    basket.forEach((item, i) => { if (item.id.startsWith('ritual-')) { basket[i] = ritualItem(item.id.slice(7)); changed = true; } });
    if (changed) basketChanged(false);
  }

  /* 10 BASKET STORE ----------------------------------------------------------- */
  const basket = [];
  const basketTotal = () => basket.reduce((s, i) => s + i.price, 0);
  const basketMins = () => basket.reduce((s, i) => s + i.mins, 0);
  const requiredCats = () => [...new Set(basket.flatMap((i) => i.cats))];
  const inBasket = (id) => basket.some((i) => i.id === id);

  function addItem(item) { if (!inBasket(item.id)) basket.push(item); }
  function removeItem(id) { const i = basket.findIndex((b) => b.id === id); if (i > -1) basket.splice(i, 1); }
  function toggleItem(item) {
    if (inBasket(item.id)) { removeItem(item.id); toast(`Removed ${item.name}`); }
    else { addItem(item); toast(`Added ${item.name} to your basket`); }
    basketChanged(true);
  }

  const serviceToItem = (s) => ({ id: s.id, name: s.name, price: s.price, mins: s.mins, cats: [s.cat] });

  function basketItemHTML(item) {
    return `<li class="basket-item">
      <span class="basket-item__name">${esc(item.name)}</span>
      <span class="basket-item__price">${money(item.price)}</span>
      <button type="button" class="basket-item__remove" data-remove="${esc(item.id)}" aria-label="Remove ${esc(item.name)}">${icon('x')}</button>
      <span class="basket-item__meta">${fmtDur(item.mins)}</span>
    </li>`;
  }

  /** Re-render every place the basket appears. `scheduleDirty` clears chosen time when contents change. */
  function basketChanged(scheduleDirty) {
    if (scheduleDirty) invalidateSchedule();
    const html = basket.map(basketItemHTML).join('');
    $$('[data-basket-list]').forEach((ul) => { ul.innerHTML = html; });
    $$('[data-basket-empty]').forEach((p) => { p.hidden = basket.length > 0; });

    const total = basketTotal(), mins = basketMins();
    $('#basketTotal').textContent = money(total);
    $('#basketDur').textContent = fmtDur(mins);
    $$('[data-basket-count]').forEach((b) => {
      const was = b.textContent;
      b.textContent = basket.length;
      b.hidden = basket.length === 0 && !b.closest('.dock');
      if (was !== String(basket.length)) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
    });
    $$('[data-basket-total]').forEach((t) => { t.textContent = total ? money(total) : ''; });

    $$('[data-service]').forEach((btn) => {
      const on = inBasket(btn.dataset.service);
      btn.setAttribute('aria-pressed', String(on));
      $('span', btn).textContent = on ? 'Selected' : 'Select';
      $('use', btn).setAttribute('href', on ? '#i-check' : '#i-plus');
    });
    $$('[data-add-ritual]').forEach((btn) => {
      const on = inBasket('ritual-' + btn.dataset.addRitual);
      btn.textContent = on ? 'In your basket' : 'Reserve this ritual';
      btn.setAttribute('aria-pressed', String(on));
    });
    renderBasketMeta();
    syncStepAccess();
    if (state.step !== 5) {
      if (!basket.length && state.step > 1) goStep(1, false);
      else if (state.step === 2) renderStylists();
      else if (state.step === 3) renderDays();
    }
  }

  function renderBasketMeta() {
    const dl = $('#basketMeta');
    const rows = [];
    if (basket.length) {
      if (state.maxStep >= 2 || state.stylist !== 'any') rows.push(['Stylist', stylistName(state.stylist)]);
      if (state.date) rows.push(['Date', dayByKey(state.date).long]);
      if (state.time != null) rows.push(['Time', `${fmtClock(state.time)} to ${fmtClock(state.time + basketMins())}`]);
    }
    dl.hidden = rows.length === 0;
    dl.innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  }

  document.addEventListener('click', (e) => {
    const remove = e.target.closest('[data-remove]');
    if (remove) {
      removeItem(remove.dataset.remove);
      basketChanged(true);
      return;
    }
    const svc = e.target.closest('[data-service]');
    if (svc) { const s = findService(svc.dataset.service); if (s) toggleItem(serviceToItem(s)); return; }
    const rit = e.target.closest('[data-add-ritual]');
    if (rit) toggleItem(ritualItem(rit.dataset.addRitual));
  });

  /* 11 BOOKING FLOW --------------------------------------------------------- */
  const state = { step: 1, maxStep: 1, stylist: 'any', date: null, time: null, booking: null };
  const panels = $$('[data-step-panel]');
  const stepperBtns = $$('.stepper__btn');
  const stylistName = (id) => (id === 'any' ? 'Any available' : STYLISTS.find((s) => s.id === id).short);
  const stylistById = (id) => STYLISTS.find((s) => s.id === id);

  // Hours come from the Visit table so there is a single source of truth
  const HOURS = {};
  $$('#hoursTable tr').forEach((tr) => {
    HOURS[+tr.dataset.day] = tr.dataset.open ? { open: parseClock(tr.dataset.open), close: parseClock(tr.dataset.close) } : null;
  });

  const isoKey = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  let DAYS = [];
  function buildDays() {
    const t = zonedNow();
    DAYS = Array.from({ length: BOOKING.daysAhead }, (_, i) => {
      const d = new Date(Date.UTC(t.y, t.m - 1, t.d + i, 12));
      return {
        key: isoKey(d), dow: d.getUTCDay(), num: d.getUTCDate(), isToday: i === 0,
        dowLabel: i === 0 ? 'Today' : DOW_SHORT[d.getUTCDay()],
        mon: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        long: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
      };
    });
  }
  const dayByKey = (key) => DAYS.find((d) => d.key === key);

  function compatible(s) { return requiredCats().every((c) => s.cats.includes(c)); }

  /** Start times (in minutes) that fit the whole basket for a given day */
  function slotsFor(day) {
    const hrs = HOURS[day.dow];
    if (!hrs || !basket.length) return [];
    if (state.stylist !== 'any' && !stylistById(state.stylist).days.includes(day.dow)) return [];
    const total = basketMins(), now = zonedNow(), out = [];
    const takenRate = state.stylist === 'any' ? 18 : 34;
    for (let t = hrs.open; t + total <= hrs.close; t += BOOKING.slotStepMins) {
      if (day.isToday && t < now.mins + BOOKING.leadMins) continue;
      if (hash(`${day.key}|${state.stylist}|${t}`) % 100 < takenRate) continue;
      out.push(t);
    }
    return out;
  }

  function invalidateSchedule() {
    if (state.time == null) return;
    state.time = null;
    state.maxStep = Math.min(state.maxStep, 3);
    if (state.step === 4) { goStep(3, true); toast('Your time was cleared because your basket changed'); }
  }

  /* Stepper + panels */
  function goStep(n, userInitiated) {
    state.step = n;
    state.maxStep = Math.max(state.maxStep, n);
    panels.forEach((p) => { p.hidden = +p.dataset.stepPanel !== n; });
    stepperBtns.forEach((btn) => {
      const i = +btn.dataset.step, li = btn.parentElement;
      li.classList.toggle('is-current', i === n);
      li.classList.toggle('is-done', i < n);
      if (i === n) btn.setAttribute('aria-current', 'step'); else btn.removeAttribute('aria-current');
    });
    if (n === 2) renderStylists();
    if (n === 3) renderDays();
    renderBasketMeta();
    syncStepAccess();
    if (userInitiated) {
      const title = $('.step__title', $(`[data-step-panel="${n}"]`));
      $('#stepper').scrollIntoView({ block: 'start', behavior: behavior() });
      if (title) title.focus({ preventScroll: true });
    }
  }
  function syncStepAccess() {
    stepperBtns.forEach((btn) => {
      const i = +btn.dataset.step;
      btn.disabled = state.step === 5 ? i !== 5 : i > state.maxStep || i === 5 || (i > 1 && !basket.length);
    });
  }
  stepperBtns.forEach((btn) => btn.addEventListener('click', () => goStep(+btn.dataset.step, true)));
  panels.forEach((p) => {
    $$('[data-next]', p).forEach((b) => b.addEventListener('click', () => nextStep()));
    $$('[data-prev]', p).forEach((b) => b.addEventListener('click', () => goStep(state.step - 1, true)));
  });

  function showError(el, message) { el.textContent = message; el.hidden = false; }
  function nextStep() {
    if (state.step === 1) {
      const err = $('#step1Error');
      if (!basket.length) { showError(err, 'Choose at least one treatment to continue.'); return; }
      err.hidden = true;
    }
    if (state.step === 3) {
      const err = $('#step3Error');
      if (!state.date || state.time == null) { showError(err, 'Choose a date and a time to continue.'); return; }
      err.hidden = true;
    }
    goStep(state.step + 1, true);
  }

  /* Step 1: quick add */
  function renderQuickAdd() {
    $('#quickAdd').innerHTML = Object.entries(SERVICES).map(([cat, list]) =>
      `<optgroup label="${esc(CATEGORY_LABEL[cat])}">${list.map((s) => `<option value="${s.id}">${esc(s.name)} (${money(s.price)}, ${fmtDur(s.mins)})</option>`).join('')}</optgroup>`).join('');
    $('#quickAddBtn').addEventListener('click', () => {
      const s = findService($('#quickAdd').value);
      if (!s) return;
      if (inBasket(s.id)) { toast(`${s.name} is already in your basket`); return; }
      addItem(serviceToItem(s));
      toast(`Added ${s.name} to your basket`);
      $('#step1Error').hidden = true;
      basketChanged(true);
    });
  }

  /* Step 2: stylist */
  function renderStylists() {
    const wrap = $('#stylistPick');
    const hint = $('#stylistHint');
    const prefBefore = state.stylist;
    if (state.stylist !== 'any' && !compatible(stylistById(state.stylist))) state.stylist = 'any';
    const options = [{ id: 'any', name: 'Any available', sub: 'We will pair you with the first suitable specialist.', ok: true }]
      .concat(STYLISTS.map((s) => ({
        id: s.id, name: s.name, ok: compatible(s),
        sub: compatible(s) ? `${s.role}. Works ${s.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DOW_SHORT[d]).join(', ')}.` : 'Does not cover everything in your basket.'
      })));
    wrap.innerHTML = '<legend class="sr-only">Stylist</legend>' + options.map((o) => `
      <label class="stylist-opt${o.ok ? '' : ' is-disabled'}">
        <input type="radio" name="stylist" value="${o.id}"${state.stylist === o.id ? ' checked' : ''}${o.ok ? '' : ' disabled'}>
        <span class="stylist-opt__av" aria-hidden="true">${o.id === 'any' ? '&#10022;' : esc(o.name[0])}</span>
        <span><span class="stylist-opt__name">${esc(o.name)}</span><span class="stylist-opt__sub">${esc(o.sub)}</span></span>
      </label>`).join('');
    const mixed = requiredCats().length > 1 && STYLISTS.every((s) => !compatible(s));
    hint.textContent = prefBefore !== state.stylist
      ? `${stylistName(prefBefore)} does not cover everything in your basket, so we have set Any available.`
      : mixed ? 'Your basket spans several specialists, so we will line up the right team members back to back.'
      : 'Specialists are shown when they cover everything in your basket.';
  }
  $('#stylistPick').addEventListener('change', (e) => {
    if (e.target.name !== 'stylist') return;
    state.stylist = e.target.value;
    state.date = null; state.time = null;
    state.maxStep = Math.min(state.maxStep, 3);
    renderBasketMeta();
  });

  /* Step 3: date strip + time slots */
  function renderDays() {
    const strip = $('#dayStrip');
    $('#durationNote').textContent = `Your visit takes ${fmtDur(basketMins())}. Times shown fit the whole visit.`;
    if (state.date) { const d = dayByKey(state.date); if (!d || !slotsFor(d).length) { state.date = null; state.time = null; } }
    const avail = DAYS.map((d) => slotsFor(d).length > 0);
    strip.innerHTML = DAYS.map((d, i) => `
      <button type="button" class="day" role="radio" aria-checked="${state.date === d.key}" tabindex="-1" data-date="${d.key}"${avail[i] ? '' : ' disabled'} aria-label="${esc(d.long)}${avail[i] ? '' : ', unavailable'}">
        <span class="day__dow">${d.dowLabel}</span><span class="day__num">${d.num}</span><span class="day__mon">${d.mon}</span>
      </button>`).join('');
    checkRadio(strip, '.day', $(`.day[data-date="${state.date}"]`, strip));
    renderSlots();
    if (!avail.some(Boolean)) showError($('#step3Error'), 'Nothing fits in a single day. Remove a treatment or call us on (828) 555-0142.');
  }
  function renderSlots() {
    const box = $('#slots'), label = $('#slotsLabel');
    if (!state.date) { box.innerHTML = ''; label.textContent = 'Choose a date to see times.'; return; }
    const day = dayByKey(state.date), slots = slotsFor(day), total = basketMins();
    label.textContent = `${slots.length} ${slots.length === 1 ? 'time' : 'times'} available on ${day.long}`;
    box.innerHTML = slots.map((t, i) => `<button type="button" class="slot" role="radio" aria-checked="${state.time === t}" tabindex="-1" data-time="${t}" style="--i:${Math.min(i, 14)}" aria-label="${fmtClock(t)}, finishing at ${fmtClock(t + total)}" title="Finishes ${fmtClock(t + total)}">${fmtClock(t)}</button>`).join('');
    checkRadio(box, '.slot', $(`.slot[data-time="${state.time}"]`, box));
  }
  const dayStrip = $('#dayStrip'), slotsBox = $('#slots');
  radioGroup(dayStrip, '.day');
  radioGroup(slotsBox, '.slot');
  dayStrip.addEventListener('click', (e) => {
    const btn = e.target.closest('.day');
    if (!btn || btn.disabled) return;
    state.date = btn.dataset.date; state.time = null;
    checkRadio(dayStrip, '.day', btn);
    $('#step3Error').hidden = true;
    renderSlots();
    renderBasketMeta();
  });
  slotsBox.addEventListener('click', (e) => {
    const btn = e.target.closest('.slot');
    if (!btn) return;
    state.time = +btn.dataset.time;
    checkRadio(slotsBox, '.slot', btn);
    $('#step3Error').hidden = true;
    renderBasketMeta();
  });
  $('#stripPrev').addEventListener('click', () => dayStrip.scrollBy({ left: -260, behavior: behavior() }));
  $('#stripNext').addEventListener('click', () => dayStrip.scrollBy({ left: 260, behavior: behavior() }));

  /* Step 4: details form */
  const bookingForm = $('#bookingForm');
  const rules = {
    name: { test: (v) => v.trim().length >= 2, msg: 'Enter your full name.' },
    email: { test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: 'Enter a valid email address, like name@example.com.' },
    phone: { test: (v) => v.replace(/\D/g, '').length >= 7, msg: 'Enter a mobile number with at least 7 digits.' },
    terms: { test: (_v, el) => el.checked, msg: 'Please confirm you have read the cancellation policy.' }
  };
  function validateField(el) {
    const rule = rules[el.name];
    if (!rule) return true;
    const ok = rule.test(el.value, el);
    const err = $('#' + el.getAttribute('aria-describedby'));
    el.setAttribute('aria-invalid', String(!ok));
    err.hidden = ok;
    err.textContent = ok ? '' : rule.msg;
    return ok;
  }
  bookingForm.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') validateField(e.target); });
  bookingForm.addEventListener('change', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') validateField(e.target); });
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = ['name', 'email', 'phone', 'terms'].map((n) => bookingForm.elements[n]);
    const results = fields.map(validateField);
    const firstBad = fields[results.indexOf(false)];
    if (firstBad) { firstBad.focus(); return; }
    confirmBooking();
  });

  /** Replace this with a real request. `booking` holds everything the salon needs. */
  function submitBooking(booking) {
    // Example: fetch('https://your-endpoint.example/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(booking) });
    return Promise.resolve(booking);
  }

  function makeRef() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
    return `${BOOKING.refPrefix}-${code}`;
  }

  function confirmBooking() {
    const f = bookingForm.elements;
    const day = dayByKey(state.date), mins = basketMins();
    const booking = {
      ref: makeRef(), name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), notes: f.notes.value.trim(),
      items: basket.map((i) => ({ id: i.id, name: i.name, price: i.price, mins: i.mins })),
      total: basketTotal(), mins, stylist: stylistName(state.stylist), dateKey: day.key, dateLong: day.long, start: state.time, end: state.time + mins
    };
    submitBooking(booking).then(() => {
      state.booking = booking;
      $('#doneTitle').textContent = `You are booked in, ${booking.name.split(' ')[0]}`;
      $('#doneText').textContent = `A confirmation is on its way to ${booking.email}. We look forward to seeing you.`;
      $('#doneRef').textContent = booking.ref;
      $('#doneSummary').innerHTML = [
        ['Treatments', booking.items.map((i) => i.name).join(', ')],
        ['Stylist', booking.stylist],
        ['When', `${booking.dateLong}, ${fmtClock(booking.start)} to ${fmtClock(booking.end)}`],
        ['Where', BOOKING.address],
        ['Total to pay at the salon', money(booking.total)]
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      basket.length = 0;
      state.step = 5;
      basketChanged(false);
      goStep(5, true);
    });
  }

  /* Step 5: calendar file + restart */
  const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function buildICS(b) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const local = (mins) => `${b.dateKey.replace(/-/g, '')}T${pad(Math.floor(mins / 60))}${pad(mins % 60)}00`;
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${icsEscape(BOOKING.business)}//Booking//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', `UID:${b.ref}@${BOOKING.uidDomain}`, `DTSTAMP:${stamp}`,
      `DTSTART:${local(b.start)}`, `DTEND:${local(b.end)}`,
      `SUMMARY:${icsEscape(`${BOOKING.business}: ${b.items.map((i) => i.name).join(', ')}`)}`,
      `LOCATION:${icsEscape(`${BOOKING.business}, ${BOOKING.address}`)}`,
      `DESCRIPTION:${icsEscape(`Booking ${b.ref} with ${b.stylist}. Free changes up to 24 hours before.`)}`,
      'BEGIN:VALARM', 'TRIGGER:-PT24H', 'ACTION:DISPLAY', 'DESCRIPTION:Appointment tomorrow', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
  }
  $('#icsBtn').addEventListener('click', () => {
    if (!state.booking) return;
    const blob = new Blob([buildICS(state.booking)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `appointment-${state.booking.ref}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('#restartBtn').addEventListener('click', () => {
    Object.assign(state, { step: 1, maxStep: 1, stylist: 'any', date: null, time: null, booking: null });
    bookingForm.reset();
    $$('[aria-invalid]', bookingForm).forEach((el) => el.setAttribute('aria-invalid', 'false'));
    $$('.field__error', bookingForm).forEach((el) => { el.hidden = true; });
    basketChanged(false);
    goStep(1, true);
  });

  /* 12 TEAM SHORTCUTS ---------------------------------------------------------- */
  function initTeam() {
    $$('[data-book-with]').forEach((btn) => btn.addEventListener('click', () => {
      const s = stylistById(btn.dataset.bookWith);
      state.stylist = s.id; state.date = null; state.time = null;
      state.maxStep = Math.min(state.maxStep, 3);
      toast(basket.length ? `${s.short} is your preferred stylist` : `${s.short} noted. Now choose your services`);
      renderBasketMeta();
      if (state.step !== 1 && state.step !== 5) goStep(2, false);
      $('#booking').scrollIntoView({ behavior: behavior(), block: 'start' });
    }));
  }

  /* 13 BEFORE / AFTER ----------------------------------------------------------- */
  function initBeforeAfter() {
    $$('.ba').forEach((fig) => {
      const range = $('.ba__range', fig);
      let raf = 0;
      const setPos = (v) => {
        fig.style.setProperty('--pos', v);
        range.setAttribute('aria-valuetext', `${Math.round(v)} percent before, ${Math.round(100 - v)} percent after`);
      };
      range.addEventListener('input', () => { cancelAnimationFrame(raf); setPos(+range.value); });
      range.addEventListener('focus', () => fig.classList.toggle('is-focus', range.matches(':focus-visible')));
      range.addEventListener('blur', () => fig.classList.remove('is-focus'));
      range.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
      setPos(50);

      // One gentle demonstration sweep the first time it scrolls into view
      if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now(), from = 92, to = 50, dur = 1800;
        const tick = (now) => {
          const p = clamp((now - t0) / dur, 0, 1), eased = 1 - Math.pow(1 - p, 3);
          const v = from + (to - from) * eased;
          range.value = v; setPos(v);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }, { threshold: 0.6 });
      io.observe(fig);
    });
  }

  /* 14 GALLERY LIGHTBOX ---------------------------------------------------------- */
  function initLightbox() {
    const dlg = $('#lightbox'), stage = $('#lbStage'), cap = $('#lbCap');
    const items = $$('.g-item');
    let index = 0, opener = null;

    const show = (i) => {
      index = (i + items.length) % items.length;
      const item = items[index];
      const clone = $('svg, img', item).cloneNode(true);
      const [a, b] = getComputedStyle(item).getPropertyValue('--ratio').split('/').map(Number);
      stage.style.setProperty('--lb-ratio', (a / (b || 1)).toFixed(4));
      stage.replaceChildren(clone);
      cap.textContent = `${item.dataset.caption} (${index + 1} of ${items.length})`;
    };
    const open = (i, trigger) => {
      opener = trigger; show(i);
      dlg.showModal();
      document.body.style.overflow = 'hidden';
      $('#lbClose').focus();
    };
    items.forEach((btn, i) => btn.addEventListener('click', () => open(i, btn)));
    $('#lbPrev').addEventListener('click', () => show(index - 1));
    $('#lbNext').addEventListener('click', () => show(index + 1));
    $('#lbClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (!e.target.closest('button, .lightbox__stage, .lightbox__cap')) dlg.close(); });
    dlg.addEventListener('close', () => { document.body.style.overflow = ''; if (opener) opener.focus(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
      else if (e.key === 'Tab') {
        const f = $$('button', dlg), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* 15 GIFT CARD ------------------------------------------------------------------ */
  function initGift() {
    const card = $('#giftCard'), flipBtn = $('#giftFlip'), amounts = $('#giftAmounts');
    const to = $('#gf-to'), from = $('#gf-from'), msg = $('#gf-msg'), email = $('#gf-email'), form = $('#giftForm');
    let amount = GIFT_DEFAULT;

    amounts.innerHTML = GIFT_AMOUNTS.map((a) => `<button type="button" class="chip-amount" role="radio" aria-checked="${a === amount}" tabindex="${a === amount ? 0 : -1}" data-amount="${a}">${money(a)}</button>`).join('');
    radioGroup(amounts, '.chip-amount');
    amounts.addEventListener('click', (e) => {
      const b = e.target.closest('.chip-amount');
      if (!b) return;
      amount = +b.dataset.amount;
      checkRadio(amounts, '.chip-amount', b);
      paint(); flip('front');
    });

    function flip(side) {
      card.dataset.side = side;
      flipBtn.setAttribute('aria-pressed', String(side === 'back'));
      $('span', flipBtn).textContent = side === 'back' ? 'See front' : 'Flip card';
    }
    function paint() {
      $('#gcAmount').textContent = money(amount);
      $('#gcTo').textContent = to.value.trim() || 'someone special';
      $('#gcFrom').textContent = from.value.trim() || 'a friend';
      $('#gcMsg').textContent = msg.value.trim() || 'A little time that is entirely yours.';
      $('#gf-count').textContent = `${msg.value.length} / ${msg.maxLength}`;
    }
    [to, from, msg].forEach((el) => el.addEventListener('input', paint));
    msg.addEventListener('focus', () => flip('back'));
    [to, from, email].forEach((el) => el.addEventListener('focus', () => flip('front')));
    flipBtn.addEventListener('click', () => flip(card.dataset.side === 'front' ? 'back' : 'front'));
    card.addEventListener('click', () => flipBtn.click());

    const checks = [
      [to, (v) => v.trim().length > 0, 'Enter the name of the person receiving the card.'],
      [from, (v) => v.trim().length > 0, 'Enter your name so they know who it is from.'],
      [email, (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), 'Enter a valid email address to send the card to.']
    ];
    const run = ([el, test, message]) => {
      const ok = test(el.value), err = $('#' + el.getAttribute('aria-describedby'));
      el.setAttribute('aria-invalid', String(!ok));
      err.hidden = ok; err.textContent = ok ? '' : message;
      return ok;
    };
    checks.forEach((c) => c[0].addEventListener('input', () => { if (c[0].getAttribute('aria-invalid') === 'true') run(c); }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = checks.map(run);
      if (results.includes(false)) { checks[results.indexOf(false)][0].focus(); return; }
      // Front-end only. Send { amount, to, from, message, email } to your gift-card or payment provider here.
      const ok = $('#giftSuccess');
      ok.textContent = `Thank you, ${from.value.trim()}. A ${money(amount)} gift card for ${to.value.trim()} is on its way to ${email.value.trim()}.`;
      ok.hidden = false;
    });
    paint();
  }

  /* 16 REVIEWS CAROUSEL ------------------------------------------------------------ */
  function initReviews() {
    const slides = $$('.t-slide'), dotsBox = $('#tDots'), viewport = $('#carouselViewport');
    const toggleBtn = $('#tToggle'), carousel = $('#carousel');
    let index = 0, timer = 0, userPaused = reduceMotion.matches, hoverPaused = false, inView = true;
    const INTERVAL = 7500;

    dotsBox.innerHTML = slides.map((_, i) => `<button type="button" class="dot" data-i="${i}" aria-label="Show review ${i + 1} of ${slides.length}"></button>`).join('');
    const dots = $$('.dot', dotsBox);

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-active', k === index); });
      dots.forEach((d, k) => (k === index ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    }
    const playing = () => !userPaused && !hoverPaused && inView;
    function schedule() {
      clearInterval(timer);
      viewport.setAttribute('aria-live', playing() ? 'off' : 'polite');
      if (playing()) timer = setInterval(() => show(index + 1), INTERVAL);
    }
    function paintToggle() {
      $('use', toggleBtn).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      toggleBtn.setAttribute('aria-label', userPaused ? 'Start automatic rotation' : 'Pause automatic rotation');
      toggleBtn.setAttribute('aria-pressed', String(userPaused));
    }
    $('#tPrev').addEventListener('click', () => { show(index - 1); schedule(); });
    $('#tNext').addEventListener('click', () => { show(index + 1); schedule(); });
    dotsBox.addEventListener('click', (e) => { const d = e.target.closest('.dot'); if (d) { show(+d.dataset.i); schedule(); } });
    toggleBtn.addEventListener('click', () => { userPaused = !userPaused; paintToggle(); schedule(); });
    carousel.addEventListener('mouseenter', () => { hoverPaused = true; schedule(); });
    carousel.addEventListener('mouseleave', () => { hoverPaused = false; schedule(); });
    carousel.addEventListener('focusin', () => { hoverPaused = true; schedule(); });
    carousel.addEventListener('focusout', () => { hoverPaused = false; schedule(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { inView = en[0].isIntersecting; schedule(); }).observe(carousel);
    }
    show(0); paintToggle(); schedule();
  }

  /* 17 HOURS & OPEN STATUS ---------------------------------------------------------- */
  function updateOpenStatus() {
    const now = zonedNow(), today = HOURS[now.dow];
    let text, open = false;
    if (today && now.mins >= today.open && now.mins < today.close) {
      open = true;
      const left = today.close - now.mins;
      text = left <= 60 ? `Open now, closing soon at ${fmtClock(today.close, true)}` : `Open now until ${fmtClock(today.close, true)}`;
    } else {
      let when = '';
      for (let i = 0; i < 8; i++) {
        const dow = (now.dow + i) % 7, h = HOURS[dow];
        if (!h || (i === 0 && now.mins >= h.close)) continue;
        if (i === 0) { when = `today at ${fmtClock(h.open, true)}`; break; }
        when = `${i === 1 ? 'tomorrow' : DOW_NAMES[dow]} at ${fmtClock(h.open, true)}`;
        break;
      }
      text = `Closed now, opens ${when}`;
    }
    $$('[data-open-status]').forEach((el) => {
      el.textContent = text;
      const pill = el.parentElement;
      pill.classList.toggle('is-open', open);
      pill.classList.toggle('is-closed', !open);
    });
    $$('#hoursTable tr').forEach((tr) => {
      const isToday = +tr.dataset.day === now.dow;
      tr.classList.toggle('is-today', isToday);
      if (isToday) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
    });
  }

  /* 18 FAQ & NEWSLETTER -------------------------------------------------------------- */
  function initFaq() {
    const buttons = $$('.faq__q button');
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      buttons.forEach((b) => { b.setAttribute('aria-expanded', 'false'); b.closest('.faq__item').classList.remove('is-open'); });
      if (open) { btn.setAttribute('aria-expanded', 'true'); btn.closest('.faq__item').classList.add('is-open'); }
    }));
    $('.faq__list').addEventListener('keydown', (e) => {
      const i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      const map = { ArrowDown: (i + 1) % buttons.length, ArrowUp: (i - 1 + buttons.length) % buttons.length, Home: 0, End: buttons.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      buttons[map[e.key]].focus();
    });
  }
  function initNewsletter() {
    const form = $('#newsForm'), input = $('#news-email'), msg = $('#news-msg');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
      input.setAttribute('aria-invalid', String(!ok));
      msg.classList.toggle('is-error', !ok);
      msg.classList.toggle('is-ok', ok);
      if (!ok) { msg.textContent = 'Enter a valid email address, like name@example.com.'; input.focus(); return; }
      // Front-end only. POST input.value to your mailing-list provider here.
      msg.textContent = 'Thank you. Your first letter arrives in the next fortnight.';
      form.reset();
    });
  }

  /* 19 INIT --------------------------------------------------------------------------- */
  function initDock() {
    const dock = $('#dock'), booking = $('#booking');
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver((en) => dock.classList.toggle('is-hidden', en[0].isIntersecting), { threshold: 0.05 }).observe(booking);
  }

  buildDays();
  renderMenu();
  renderQuickAdd();
  initTabs();
  initRituals();
  initTeam();
  basketChanged(false);
  goStep(1, false);
  initActiveNav();
  initScrollEffects();
  initReveal();
  initGlow();
  initBeforeAfter();
  initLightbox();
  initGift();
  initReviews();
  initFaq();
  initNewsletter();
  initDock();
  updateOpenStatus();
  setInterval(updateOpenStatus, 60000);
  $('#year').textContent = new Date().getFullYear();
})();
