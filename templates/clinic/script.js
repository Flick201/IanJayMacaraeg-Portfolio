/* ==========================================================================
   Clearbrook Family Clinic: interactions (vanilla JS, no dependencies)
   Contents
   00 Config + helpers       06 Doctors (filter + flip)    12 Carousel
   01 Data read from HTML    07 Form validation helpers    13 FAQ accordion
   02 Open-now status        08 Booking widget             14 Small extras
   03 Header + nav           09 Contact form               15 Init
   04 Scroll reveal          10 Scroll effects + journey
   05 Services tabs          11 Insurance marquee
   ========================================================================== */
(() => {
  'use strict';

  /* ======================================================================
     00 CONFIG + HELPERS
     ====================================================================== */
  const CONFIG = {
    currency: '$',                 // change once: used for every price on the page
    locale: 'en-US',               // date formatting
    address: '214 Willow Lane, Brookfield, CA 90210',
    clinicName: 'Clearbrook Family Clinic',
    refPrefix: 'CBC',              // booking reference prefix
    slotMinutes: 30,               // length of each bookable time slot
    leadMinutes: 60,               // no booking within this many minutes from now
    bookingWindowDays: 14,         // how far ahead patients can book
    busyPercent: 38,               // demo only: share of slots shown as already taken
    closingSoonMinutes: 60,        // badge turns amber this long before closing
    autoplayMs: 7000               // testimonial carousel delay
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => CONFIG.currency + n;
  const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtDate = (d, opts) => d.toLocaleDateString(CONFIG.locale, opts);
  const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const fmtTime = (mins) => {
    const h = Math.floor(mins / 60), m = mins % 60;
    const h12 = h % 12 || 12;
    return `${h12}${m ? ':' + pad(m) : ''} ${h >= 12 ? 'PM' : 'AM'}`;
  };
  // Small deterministic hash so the demo slot pattern is stable for a given doctor/day/time
  const hash = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  /* ======================================================================
     01 DATA READ FROM THE HTML (single source of truth = the markup)
     ====================================================================== */
  // Prices: <span data-money="85"> is rendered with the configured currency
  $$('[data-money]').forEach((el) => { el.textContent = money(el.dataset.money); });

  // Opening hours come from the table in the Contact section
  const HOURS = {};
  $$('#hoursTable tbody tr').forEach((row) => {
    const day = Number(row.dataset.day);
    if (!row.dataset.open) { HOURS[day] = null; return; }
    HOURS[day] = { open: toMinutes(row.dataset.open), close: toMinutes(row.dataset.close), bookable: row.dataset.bookable === 'true' };
    row.lastElementChild.textContent = `${fmtTime(HOURS[day].open)} to ${fmtTime(HOURS[day].close)}${HOURS[day].bookable ? '' : ' (walk-in)'}`;
  });

  // Services come from the tab buttons, doctors from the doctor cards
  const SERVICES = $$('.svc-tab').map((tab) => ({
    key: tab.dataset.key,
    name: $('.svc-name', tab).textContent.trim(),
    duration: Number(tab.dataset.duration),
    price: Number(tab.dataset.price),
    blurb: tab.dataset.blurb,
    icon: $('use', tab).getAttribute('href')
  }));
  const DOCTORS = $$('.doc').map((card) => ({
    id: card.dataset.id,
    name: card.dataset.name,
    role: $('.doc__role', card).textContent.trim(),
    services: card.dataset.services.split(' '),
    days: card.dataset.days.split(',').map(Number),
    el: card
  }));
  const serviceByKey = (key) => SERVICES.find((s) => s.key === key);
  const doctorById = (id) => DOCTORS.find((d) => d.id === id);

  /**
   * Bookable slots for a day. doctorId may be 'any'. serviceKey narrows 'any' to doctors who offer it.
   * Demo availability: a stable pseudo-random share of slots is "taken". Replace this function
   * with a call to your scheduling system's availability endpoint.
   */
  function slotsFor(date, doctorId, serviceKey) {
    const hours = HOURS[date.getDay()];
    if (!hours || !hours.bookable) return [];
    const pool = doctorId && doctorId !== 'any'
      ? DOCTORS.filter((d) => d.id === doctorId)
      : DOCTORS.filter((d) => !serviceKey || d.services.includes(serviceKey));
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const today = sameDay(date, now);
    const found = new Map();
    pool.forEach((doc) => {
      if (!doc.days.includes(date.getDay())) return;
      for (let t = hours.open; t + CONFIG.slotMinutes <= hours.close; t += CONFIG.slotMinutes) {
        if (today && t < nowMinutes + CONFIG.leadMinutes) continue;
        if (hash(`${doc.id}|${dateKey(date)}|${t}`) % 100 < CONFIG.busyPercent) continue;
        if (!found.has(t)) found.set(t, doc.id);
      }
    });
    return Array.from(found, ([time, doctorId]) => ({ time, doctorId })).sort((a, b) => a.time - b.time);
  }

  /* ======================================================================
     02 OPEN-NOW STATUS + HOURS TABLE + HERO "NEXT AVAILABLE"
     ====================================================================== */
  function nextOpening(now, minutes) {
    for (let i = 0; i < 8; i++) {
      const day = (now.getDay() + i) % 7;
      const hours = HOURS[day];
      if (!hours || (i === 0 && minutes >= hours.open)) continue;
      return { open: hours.open, when: i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY_NAMES[day] };
    }
    return null;
  }

  function updateStatus() {
    const badge = $('#statusBadge');
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const today = HOURS[now.getDay()];
    let state, main, sub = '';
    if (today && minutes >= today.open && minutes < today.close) {
      const soon = today.close - minutes <= CONFIG.closingSoonMinutes;
      state = soon ? 'soon' : 'open';
      main = soon ? 'Closing soon' : 'Open now';
      sub = `Closes at ${fmtTime(today.close)}`;
    } else {
      const next = nextOpening(now, minutes);
      state = 'closed';
      main = 'Closed now';
      sub = next ? `Opens ${next.when} at ${fmtTime(next.open)}` : '';
    }
    badge.classList.remove('is-open', 'is-soon', 'is-closed');
    badge.classList.add(`is-${state}`);
    $('#statusMain').textContent = main;
    $('#statusSub').textContent = sub;

    // Highlight today in the hours table
    $$('#hoursTable tbody tr').forEach((row) => {
      const isToday = Number(row.dataset.day) === now.getDay();
      row.classList.toggle('is-today', isToday);
      const label = row.firstElementChild;
      const tag = $('.today-tag', label);
      if (isToday && !tag) label.insertAdjacentHTML('beforeend', '<span class="today-tag">Today</span>');
      if (!isToday && tag) tag.remove();
    });
  }

  function initHeroSlot() {
    const today = startOfDay(new Date());
    for (let i = 0; i < CONFIG.bookingWindowDays; i++) {
      const date = addDays(today, i);
      const [first] = slotsFor(date, 'any', null);
      if (!first) continue;
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' });
      $('#nextSlot').textContent = `${label}, ${fmtTime(first.time)}`;
      $('#nextDoc').textContent = `With ${doctorById(first.doctorId).name}`;
      return;
    }
  }

  /* ======================================================================
     03 HEADER + OFF-CANVAS NAV
     ====================================================================== */
  function initNav() {
    const toggle = $('#navToggle');
    const nav = $('#primaryNav');
    const backdrop = $('#navBackdrop');
    const desktop = window.matchMedia('(min-width: 1040px)');
    // Everything outside the open menu is made inert so focus and screen readers stay inside it
    const behind = [$('main'), $('.site-footer'), $('#mobileBar'), $('.demo-chip'), $('.brand', $('#siteHeader'))].filter(Boolean);

    function setOpen(open, restoreFocus = true) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      backdrop.hidden = !open;
      document.documentElement.classList.toggle('nav-open', open);
      behind.forEach((el) => { el.inert = open; });
      if (open) $('a', nav).focus();
      else if (restoreFocus) toggle.focus();
    }
    const isOpen = () => nav.classList.contains('is-open');

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    backdrop.addEventListener('click', () => setOpen(false));
    $$('a', nav).forEach((a) => a.addEventListener('click', () => { if (isOpen()) setOpen(false, false); }));
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); return; }
      if (e.key !== 'Tab') return;
      const items = [toggle, ...$$('a[href]', nav)];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    desktop.addEventListener('change', () => { if (desktop.matches && isOpen()) setOpen(false, false); });
  }

  /* ======================================================================
     04 SCROLL REVEAL (IntersectionObserver, staggered)
     ====================================================================== */
  function initReveal() {
    const items = $$('.reveal');
    const showAll = () => items.forEach((el) => el.classList.add('is-in'));
    if (!('IntersectionObserver' in window) || reducedMotion()) { showAll(); return; }

    // Stagger siblings that don't already carry a custom delay
    const counts = new Map();
    items.forEach((el) => {
      if (el.style.getPropertyValue('--d')) return;
      const n = counts.get(el.parentElement) || 0;
      counts.set(el.parentElement, n + 1);
      el.style.setProperty('--d', `${Math.min(n, 6) * 90}ms`);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));

    // Safety net: anything already on screen after load is revealed even if the observer was slow
    window.addEventListener('load', () => {
      setTimeout(() => {
        items.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
        });
      }, 1200);
    });
  }

  function initCounters() {
    const counters = $$('[data-count]');
    function run(el) {
      const target = parseFloat(el.dataset.count);
      const decimals = Number(el.dataset.decimals || 0);
      const format = (v) => (el.dataset.sep === 'true'
        ? v.toLocaleString(CONFIG.locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : v.toFixed(decimals));
      if (reducedMotion()) { el.textContent = format(target); return; }
      const duration = 1600;
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min((now - t0) / duration, 1);
        el.textContent = format(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      el.textContent = format(0);
      requestAnimationFrame(step);
      setTimeout(() => { el.textContent = format(target); }, duration + 400); // guarantees the final value
    }
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    counters.forEach((el) => io.observe(el));
  }

  /* ======================================================================
     05 SERVICES TABS (ARIA tabs, arrow keys, Home/End)
     ====================================================================== */
  function initServices() {
    const tablist = $('#svcTabs');
    const tabs = $$('.svc-tab', tablist);
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const wide = window.matchMedia('(min-width: 1000px)');
    const syncOrientation = () => tablist.setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal');
    syncOrientation();
    wide.addEventListener('change', syncOrientation);

    function select(index, focus) {
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[index].focus();
      if (tablist.scrollWidth > tablist.clientWidth) {
        tablist.scrollTo({ left: tabs[index].offsetLeft - 16, behavior: reducedMotion() ? 'auto' : 'smooth' });
      }
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', (e) => {
        const last = tabs.length - 1;
        const map = { ArrowRight: i === last ? 0 : i + 1, ArrowDown: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, ArrowUp: i === 0 ? last : i - 1, Home: 0, End: last };
        if (!(e.key in map)) return;
        e.preventDefault();
        select(map[e.key], true);
      });
    });
  }

  /* ======================================================================
     06 DOCTORS: filter chips + flip cards
     ====================================================================== */
  function initDoctors() {
    const chips = $$('#docFilters .chip');
    const count = $('#docCount');

    function applyFilter(key) {
      let shown = 0;
      DOCTORS.forEach((doc) => {
        const match = key === 'all' || doc.services.includes(key);
        const wasHidden = doc.el.hidden;
        doc.el.hidden = !match;
        if (!match) return;
        shown++;
        if (wasHidden) { doc.el.classList.remove('is-entering'); void doc.el.offsetWidth; doc.el.classList.add('is-entering'); }
      });
      count.textContent = `Showing ${shown} ${shown === 1 ? 'doctor' : 'doctors'}`;
    }
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      applyFilter(chip.dataset.filter);
    }));

    DOCTORS.forEach(({ el: card }) => {
      const flipBtn = $('.doc__flip', card);
      const backBtn = $('.doc__unflip', card);
      let pinned = false; // true once opened with a click/keyboard, so mouse-leave won't close it
      const setFlip = (on) => { card.classList.toggle('is-flipped', on); flipBtn.setAttribute('aria-expanded', String(on)); };

      flipBtn.addEventListener('click', () => { pinned = true; setFlip(true); backBtn.focus({ preventScroll: true }); });
      backBtn.addEventListener('click', () => { pinned = false; setFlip(false); flipBtn.focus({ preventScroll: true }); });
      $('.doc__actions a', card).addEventListener('click', () => { pinned = false; setFlip(false); });
      card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setFlip(true); });
      card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned) setFlip(false); });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && card.classList.contains('is-flipped')) { pinned = false; setFlip(false); flipBtn.focus({ preventScroll: true }); }
      });
    });
  }

  /* ======================================================================
     07 FORM VALIDATION HELPERS (used by booking step 4 + contact)
     ====================================================================== */
  const MESSAGES = {
    pName: 'Please enter your full name.',
    pEmail: 'Please enter your email address.',
    pPhone: 'Please enter a phone number we can reach you on.',
    pConsent: 'Please tick this box so we can contact you about this visit.',
    cName: 'Please enter your name.',
    cEmail: 'Please enter your email address.',
    cMessage: 'Please write a short message.'
  };

  function validateField(input) {
    const value = input.value.trim();
    let message = '';
    if (input.type === 'checkbox') {
      if (input.required && !input.checked) message = MESSAGES[input.id] || 'This box needs to be ticked.';
    } else if (input.required && !value) {
      message = MESSAGES[input.id] || 'This field is required.';
    } else if (input.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      message = 'Enter a valid email address, like name@example.com.';
    } else if (input.type === 'tel' && value && value.replace(/\D/g, '').length < 7) {
      message = 'Enter a phone number with at least 7 digits.';
    }
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    const slot = document.getElementById(`${input.id}-err`);
    if (slot) slot.textContent = message;
    return message;
  }

  /** Validates every input, focuses the first problem, returns true when all are valid. */
  function validateAll(inputs) {
    let firstBad = null;
    inputs.forEach((input) => { if (validateField(input) && !firstBad) firstBad = input; });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  /** Validate on blur, then re-validate as the user fixes a flagged field. */
  function watchFields(inputs) {
    inputs.forEach((input) => {
      input.addEventListener('blur', () => { if (input.type !== 'checkbox') validateField(input); });
      const recheck = () => { if (input.hasAttribute('aria-invalid')) validateField(input); };
      input.addEventListener('input', recheck);
      input.addEventListener('change', recheck);
    });
  }

  /* ======================================================================
     08 BOOKING WIDGET (5 steps; state lives in one object so Back never loses data)
     ====================================================================== */
  function initBooking() {
    const form = $('#bookingForm');
    const panels = $$('.bk-panel', form);
    const stepButtons = $$('#stepper .step');
    const progress = $('#progressBar');
    const backBtn = $('#bkBack');
    const nextBtn = $('#bkNext');
    const hint = $('#bkHint');
    const controls = $('#bkControls');
    const booking = $('#booking');
    const svcBox = $('#svcOptions');
    const docBox = $('#docOptions');
    const calGrid = $('#calGrid');
    const slotList = $('#slotList');
    const slotTitle = $('#slotTitle');
    const detailInputs = ['#pName', '#pEmail', '#pPhone', '#pConsent'].map((s) => $(s));
    const TOTAL = panels.length;
    let icsUrl = null;

    const state = { step: 1, service: null, doctor: null, date: null, slot: null, ref: null };
    slotTitle.setAttribute('aria-live', 'polite');

    // How far the patient may jump: each step needs the previous one complete
    const reachable = () => {
      if (state.service && state.doctor && state.date && state.slot) return 4;
      if (state.service && state.doctor) return 3;
      return state.service ? 2 : 1;
    };
    const canAdvance = (step) => ({ 1: !!state.service, 2: !!state.doctor, 3: !!(state.date && state.slot), 4: true }[step]);

    /* ---- Step 1: services ---- */
    function renderServices() {
      svcBox.innerHTML = SERVICES.map((s) => `
        <label class="opt">
          <input type="radio" name="service" value="${esc(s.key)}"${state.service === s.key ? ' checked' : ''}>
          <span class="opt__card">
            <span class="opt__ico"><svg class="ico" aria-hidden="true" focusable="false"><use href="${esc(s.icon)}"/></svg></span>
            <span class="opt__text">
              <span class="opt__title">${esc(s.name)}</span>
              <span class="opt__sub">${esc(s.blurb)}</span>
              <span class="opt__meta">About ${s.duration} min, from ${money(s.price)}</span>
            </span>
            <span class="opt__check" aria-hidden="true"></span>
          </span>
        </label>`).join('');
    }

    /* ---- Step 2: doctors for the chosen service ---- */
    function renderDoctors() {
      const list = DOCTORS.filter((d) => d.services.includes(state.service));
      if (state.doctor && state.doctor !== 'any' && !list.some((d) => d.id === state.doctor)) state.doctor = null;
      const option = (value, visual, title, sub) => `
        <label class="opt">
          <input type="radio" name="doctor" value="${esc(value)}"${state.doctor === value ? ' checked' : ''}>
          <span class="opt__card">
            ${visual}
            <span class="opt__text"><span class="opt__title">${esc(title)}</span><span class="opt__sub">${esc(sub)}</span></span>
            <span class="opt__check" aria-hidden="true"></span>
          </span>
        </label>`;
      const anyOption = option('any',
        '<span class="opt__ico"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-users"/></svg></span>',
        'First available', 'We will match you with whoever has the earliest time');
      docBox.innerHTML = anyOption + list.map((d) => {
        const days = d.days.map((n) => DAY_SHORT[n]).join(', ');
        const avatar = $('.avatar', d.el).cloneNode(true);
        avatar.removeAttribute('role');
        avatar.setAttribute('aria-hidden', 'true');
        return option(d.id, `<span class="opt__ico opt__ico--avatar">${avatar.outerHTML}</span>`, d.name, `${d.role}. ${days}`);
      }).join('');
    }

    /* ---- Step 3: calendar + slots ---- */
    function renderCalendar() {
      const today = startOfDay(new Date());
      const last = addDays(today, CONFIG.bookingWindowDays - 1);
      const offset = (today.getDay() + 6) % 7; // Monday-first grid
      const start = addDays(today, -offset);
      const cells = Math.ceil((offset + CONFIG.bookingWindowDays) / 7) * 7;

      if (state.date && !slotsFor(state.date, state.doctor, state.service).length) { state.date = null; state.slot = null; }
      $('#calRange').textContent = `${fmtDate(today, { month: 'short', day: 'numeric' })} to ${fmtDate(last, { month: 'short', day: 'numeric' })}`;

      calGrid.innerHTML = '';
      for (let i = 0; i < cells; i++) {
        const date = addDays(start, i);
        const inWindow = date >= today && date <= last;
        const count = inWindow ? slotsFor(date, state.doctor, state.service).length : 0;
        const weekend = date.getDay() === 0 || date.getDay() === 6;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cal__day${weekend ? ' is-weekend' : ''}${sameDay(date, today) ? ' is-today' : ''}`;
        btn.dataset.date = dateKey(date);
        btn.disabled = count === 0;
        const long = fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' });
        btn.setAttribute('aria-label', count ? `${long}, ${count} times available` : `${long}, unavailable`);
        btn.setAttribute('aria-pressed', String(!!state.date && sameDay(state.date, date)));
        const note = count ? `${count} open` : inWindow ? (weekend ? 'Closed' : 'Full') : '';
        btn.innerHTML = `<span aria-hidden="true">${date.getDate()}</span><small aria-hidden="true">${note}</small>`;
        btn.addEventListener('click', () => {
          state.date = date; state.slot = null;
          $$('.cal__day', calGrid).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          renderSlots(); refresh();
        });
        calGrid.appendChild(btn);
      }
      renderSlots();
    }

    function renderSlots() {
      slotList.innerHTML = '';
      if (!state.date) { slotTitle.textContent = 'Pick a day to see times'; return; }
      const slots = slotsFor(state.date, state.doctor, state.service);
      if (state.slot && !slots.some((s) => s.time === state.slot.time)) state.slot = null;
      slotTitle.textContent = `Times on ${fmtDate(state.date, { weekday: 'long', month: 'long', day: 'numeric' })}`;
      [['Morning', slots.filter((s) => s.time < 720)], ['Afternoon', slots.filter((s) => s.time >= 720)]].forEach(([label, group]) => {
        if (!group.length) return;
        const wrap = document.createElement('div');
        wrap.className = 'slots__group';
        wrap.innerHTML = `<h4>${label}</h4><div class="slots__chips"></div>`;
        group.forEach((slot) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'slot';
          chip.textContent = fmtTime(slot.time);
          chip.setAttribute('aria-pressed', String(!!state.slot && state.slot.time === slot.time));
          chip.addEventListener('click', () => {
            state.slot = slot;
            $$('.slot', slotList).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
            refresh();
          });
          $('.slots__chips', wrap).appendChild(chip);
        });
        slotList.appendChild(wrap);
      });
    }

    // Arrow keys move between available days (Left/Right = day, Up/Down = week)
    calGrid.addEventListener('keydown', (e) => {
      const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (!(e.key in steps)) return;
      const days = $$('.cal__day', calGrid);
      let i = days.indexOf(document.activeElement) + steps[e.key];
      while (i >= 0 && i < days.length && (days[i].disabled || getComputedStyle(days[i]).display === 'none')) i += steps[e.key];
      if (i >= 0 && i < days.length) { e.preventDefault(); days[i].focus(); }
    });

    /* ---- Summary, stepper, controls ---- */
    function setSummary(id, text) {
      const el = document.getElementById(id);
      el.textContent = text || 'Not chosen yet';
      el.classList.toggle('is-empty', !text);
    }
    function updateSummary() {
      const service = serviceByKey(state.service);
      const docId = state.doctor === 'any' ? (state.slot && state.slot.doctorId) : state.doctor;
      setSummary('sumService', service && service.name);
      setSummary('sumDoctor', state.doctor === 'any' && !docId ? 'First available' : docId && doctorById(docId).name);
      setSummary('sumDate', state.date && fmtDate(state.date, { weekday: 'short', month: 'long', day: 'numeric' }));
      setSummary('sumTime', state.slot && fmtTime(state.slot.time));
      $('#sumPrice').textContent = service ? money(service.price) : '\u2013';
    }

    function updateStepper() {
      const reach = reachable();
      stepButtons.forEach((btn) => {
        const n = Number(btn.dataset.step);
        const current = n === state.step;
        btn.classList.toggle('is-done', n < state.step);
        if (current) btn.setAttribute('aria-current', 'step'); else btn.removeAttribute('aria-current');
        btn.disabled = !current && (state.step === TOTAL || n > reach);
      });
      progress.style.width = `${(state.step / TOTAL) * 100}%`;
    }

    const HINTS = { 1: 'Choose a service to continue', 2: 'Choose a doctor to continue', 3: 'Choose a day and a time to continue', 4: '' };
    function updateControls() {
      controls.hidden = state.step === TOTAL;
      backBtn.style.visibility = state.step === 1 ? 'hidden' : '';
      nextBtn.textContent = state.step === 4 ? 'Confirm booking' : 'Continue';
      nextBtn.disabled = state.step < 4 && !canAdvance(state.step);
      hint.classList.remove('is-error');
      hint.textContent = nextBtn.disabled ? HINTS[state.step] : '';
    }

    function refresh() { updateSummary(); updateStepper(); updateControls(); }

    function goTo(step, { focus = true } = {}) {
      state.step = step;
      panels.forEach((p) => { p.hidden = Number(p.dataset.panel) !== step; });
      if (step === 2) renderDoctors();
      if (step === 3) renderCalendar();
      refresh();
      if (!focus) return;
      $(`[data-panel="${step}"] h3`, form).focus({ preventScroll: true });
      const top = booking.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.5) booking.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }

    /* ---- Choices ---- */
    svcBox.addEventListener('change', (e) => {
      if (e.target.name !== 'service') return;
      state.service = e.target.value;
      const doc = state.doctor && state.doctor !== 'any' && doctorById(state.doctor);
      if (doc && !doc.services.includes(state.service)) { state.doctor = null; state.date = null; state.slot = null; }
      refresh();
    });
    docBox.addEventListener('change', (e) => {
      if (e.target.name !== 'doctor') return;
      state.doctor = e.target.value; state.date = null; state.slot = null;
      refresh();
    });

    /* ---- Navigation ---- */
    stepButtons.forEach((btn) => btn.addEventListener('click', () => {
      const n = Number(btn.dataset.step);
      if (!btn.disabled && n !== state.step) goTo(n);
    }));
    backBtn.addEventListener('click', () => { if (state.step > 1) goTo(state.step - 1); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (state.step < 4) { if (canAdvance(state.step)) goTo(state.step + 1); return; }
      if (state.step !== 4) return;
      if (!validateAll(detailInputs)) {
        hint.textContent = 'Please fix the highlighted fields.';
        hint.classList.add('is-error');
        return;
      }
      confirmBooking();
    });
    watchFields(detailInputs);

    /* ---- Step 5: confirmation + .ics download ---- */
    function newReference() {
      const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      const bytes = new Uint8Array(6);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else bytes.forEach((_, i) => { bytes[i] = Math.random() * 256; });
      return `${CONFIG.refPrefix}-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
    }

    const icsEscape = (text) => String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const icsStamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

    function buildIcs(service, doctor) {
      const start = new Date(state.date.getFullYear(), state.date.getMonth(), state.date.getDate(), 0, state.slot.time);
      const end = new Date(start.getTime() + service.duration * 60000);
      const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${CONFIG.clinicName}//Booking//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:${state.ref}@${location.hostname || 'clinic.example'}`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
        `DTSTART:${icsStamp(start)}`, `DTEND:${icsStamp(end)}`,
        `SUMMARY:${icsEscape(`${service.name} at ${CONFIG.clinicName}`)}`,
        `LOCATION:${icsEscape(CONFIG.address)}`,
        `DESCRIPTION:${icsEscape(`${service.name} with ${doctor.name}. Booking reference ${state.ref}. Please arrive 10 minutes early.`)}`,
        'BEGIN:VALARM', 'TRIGGER:-PT60M', 'ACTION:DISPLAY', 'DESCRIPTION:Appointment reminder', 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
      ];
      return lines.join('\r\n');
    }

    function confirmBooking() {
      const service = serviceByKey(state.service);
      const doctor = doctorById(state.doctor === 'any' ? state.slot.doctorId : state.doctor);
      state.ref = newReference();

      /* BACKEND HOOK: this template makes no network calls. To go live, POST the booking here, e.g.
         fetch('https://your-endpoint.example/book', { method: 'POST', headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ ref: state.ref, service: service.key, doctor: doctor.id,
             date: dateKey(state.date), minutes: state.slot.time, name: $('#pName').value, email: $('#pEmail').value,
             phone: $('#pPhone').value, patientType: form.patientType.value, reason: $('#pReason').value }) })
         and only call goTo(5) once the request succeeds. */

      $('#cfEmail').textContent = $('#pEmail').value.trim();
      $('#cfRef').textContent = state.ref;
      $('#cfService').textContent = service.name;
      $('#cfDoctor').textContent = doctor.name;
      $('#cfDate').textContent = fmtDate(state.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      $('#cfTime').textContent = fmtTime(state.slot.time);

      if (icsUrl) URL.revokeObjectURL(icsUrl);
      icsUrl = URL.createObjectURL(new Blob([buildIcs(service, doctor)], { type: 'text/calendar;charset=utf-8' }));
      const link = $('#icsLink');
      link.href = icsUrl;
      link.download = `appointment-${state.ref}.ics`;
      goTo(5);
    }

    function reset() {
      Object.assign(state, { step: 1, service: null, doctor: null, date: null, slot: null, ref: null });
      form.reset();
      detailInputs.forEach((i) => { i.removeAttribute('aria-invalid'); const e = document.getElementById(`${i.id}-err`); if (e) e.textContent = ''; });
      renderServices();
      goTo(1);
    }
    $('#bkReset').addEventListener('click', reset);

    /* ---- Entry points from elsewhere on the page ---- */
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-book-service], [data-book-doctor], [data-book-reset]');
      if (!trigger) return;
      if (state.step === TOTAL) reset();
      if (trigger.dataset.bookService) {
        state.service = trigger.dataset.bookService;
        state.doctor = null; state.date = null; state.slot = null;
        renderServices();
        goTo(2, { focus: false });
      } else if (trigger.dataset.bookDoctor) {
        const doc = doctorById(trigger.dataset.bookDoctor);
        if (!doc.services.includes(state.service)) state.service = doc.services[0];
        state.doctor = doc.id; state.date = null; state.slot = null;
        renderServices();
        goTo(3, { focus: false });
      }
    });

    renderServices();
    goTo(1, { focus: false });
  }

  /* ======================================================================
     09 CONTACT FORM (front-end only)
     ====================================================================== */
  function initContactForm() {
    const form = $('#contactForm');
    const success = $('#contactSuccess');
    const inputs = ['#cName', '#cEmail', '#cMessage'].map((s) => $(s));
    watchFields(inputs);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateAll(inputs)) return;
      /* BACKEND HOOK: send the message here, e.g.
         fetch('https://your-endpoint.example/contact', { method: 'POST', body: new FormData(form) })
         then show the success state once the request succeeds. */
      $('#contactName').textContent = $('#cName').value.trim().split(' ')[0];
      form.hidden = true;
      success.hidden = false;
      success.focus();
    });
    $('#contactReset').addEventListener('click', () => {
      form.reset();
      inputs.forEach((i) => { i.removeAttribute('aria-invalid'); $(`#${i.id}-err`).textContent = ''; });
      success.hidden = true;
      form.hidden = false;
      $('#cName').focus();
    });
  }

  /* ======================================================================
     10 SCROLL EFFECTS: sticky header, active nav link, journey line
     ====================================================================== */
  function initScrollEffects() {
    const header = $('#siteHeader');
    const links = $$('#primaryNav .nav__list a');
    const sections = links.map((a) => ({ a, el: document.querySelector(a.getAttribute('href')) })).filter((s) => s.el);
    const journey = $('#journeyList');
    const steps = $$('.j-step', journey);
    let activeLink = null;

    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 24);

      const line = window.innerHeight * 0.35;
      const current = sections.find(({ el }) => { const r = el.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
      const link = current ? current.a : null;
      if (link !== activeLink) {
        if (activeLink) activeLink.removeAttribute('aria-current');
        if (link) link.setAttribute('aria-current', 'true');
        activeLink = link;
      }

      // Patient journey: the connecting line fills as the section scrolls into view
      const r = journey.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = clamp((vh * 0.75 - r.top) / (r.height + vh * 0.25), 0, 1);
      journey.style.setProperty('--p', p.toFixed(3));
      steps.forEach((step, i) => step.classList.toggle('is-active', p > 0.02 && p >= i / (steps.length - 1) - 0.02));
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ======================================================================
     11 INSURANCE MARQUEE
     ====================================================================== */
  function initMarquee() {
    const marquee = $('#marquee');
    const track = $('#marqueeTrack');
    const list = track.firstElementChild;
    const clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true'); // duplicate for a seamless loop; hidden from assistive tech
    track.appendChild(clone);

    const btn = $('#marqueePause');
    const label = $('span', btn);
    const icon = $('use', btn);
    btn.addEventListener('click', () => {
      const paused = marquee.classList.toggle('is-paused');
      label.textContent = paused ? 'Play' : 'Pause';
      icon.setAttribute('href', paused ? '#i-play' : '#i-pause');
    });
  }

  /* ======================================================================
     12 TESTIMONIAL CAROUSEL (ARIA carousel pattern, swipe, autoplay with pause)
     ====================================================================== */
  function initCarousel() {
    const root = $('#carousel');
    const track = $('#carTrack');
    const slides = $$('.slide', track);
    const dotsBox = $('#carDots');
    const pauseBtn = $('#carPause');
    let index = 0, timer = null;
    let userPaused = reducedMotion();
    let hovering = false, focusing = false;

    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', `Show review ${i + 1} of ${slides.length}`);
      dot.addEventListener('click', () => show(i));
      dotsBox.appendChild(dot);
      return dot;
    });

    function show(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(${-index * 100}%)`;
      slides.forEach((slide, k) => { slide.inert = k !== index; });
      dots.forEach((dot, k) => { if (k === index) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
    }

    function sync() {
      clearInterval(timer);
      const playing = !userPaused && !hovering && !focusing;
      track.setAttribute('aria-live', userPaused || hovering || focusing ? 'polite' : 'off');
      if (playing) timer = setInterval(() => { if (!document.hidden) show(index + 1); }, CONFIG.autoplayMs);
    }

    $('#carPrev').addEventListener('click', () => show(index - 1));
    $('#carNext').addEventListener('click', () => show(index + 1));
    pauseBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-label', userPaused ? 'Start automatic rotation' : 'Pause automatic rotation');
      $('use', pauseBtn).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      sync();
    });
    root.addEventListener('mouseenter', () => { hovering = true; sync(); });
    root.addEventListener('mouseleave', () => { hovering = false; sync(); });
    root.addEventListener('focusin', () => { focusing = true; sync(); });
    root.addEventListener('focusout', () => { focusing = false; sync(); });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });

    // Swipe on touch screens
    const viewport = $('.carousel__viewport', root);
    let startX = null;
    viewport.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    viewport.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    });
    viewport.addEventListener('pointercancel', () => { startX = null; });

    if (userPaused) {
      pauseBtn.setAttribute('aria-label', 'Start automatic rotation');
      $('use', pauseBtn).setAttribute('href', '#i-play');
    }
    show(0);
    sync();
  }

  /* ======================================================================
     13 FAQ ACCORDION (button + region, arrow-key navigation)
     ====================================================================== */
  function initFaq() {
    const buttons = $$('.faq__q');
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        btn.closest('.faq__item').classList.toggle('is-open', !open);
      });
      btn.addEventListener('keydown', (e) => {
        const last = buttons.length - 1;
        const map = { ArrowDown: i === last ? 0 : i + 1, ArrowUp: i === 0 ? last : i - 1, Home: 0, End: last };
        if (!(e.key in map)) return;
        e.preventDefault();
        buttons[map[e.key]].focus();
      });
    });
  }

  /* ======================================================================
     14 SMALL EXTRAS: hero parallax, mobile bar, placeholder links, year
     ====================================================================== */
  function initExtras() {
    // Gentle pointer parallax on the hero cards (fine pointers only)
    const hero = $('.hero');
    const art = $('#heroArt');
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion()) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        art.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * -22).toFixed(1));
        art.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * -22).toFixed(1));
      });
    }

    // Hide the sticky mobile bar while the booking section is on screen
    const bar = $('#mobileBar');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => bar.classList.toggle('is-hidden', entry.isIntersecting), { threshold: 0.15 }).observe($('#book'));
    }

    // Placeholder links (href="#") shouldn't jump to the top of the page
    $$('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
    $('#year').textContent = new Date().getFullYear();
  }

  /* ======================================================================
     15 INIT
     ====================================================================== */
  updateStatus();
  setInterval(updateStatus, 60000);
  initHeroSlot();
  initNav();
  initReveal();
  initCounters();
  initServices();
  initDoctors();
  initBooking();
  initContactForm();
  initScrollEffects();
  initMarquee();
  initCarousel();
  initFaq();
  initExtras();
})();
