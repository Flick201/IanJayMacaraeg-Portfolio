/* ==========================================================================
   Ashcombe & Rowe: law and accounting template
   Vanilla JS, no dependencies. Sections:
   00 Config           01 Helpers           02 Header, nav, scroll spy
   03 Reveal, counters 04 Magnetic links    05 Approach line
   06 Tabs             07 Accordion         08 Intake wizard
   09 Key dates        10 Fee guide         11 Team
   12 Scheduler        13 Insights filter   14 Carousel
   15 Contact hours    16 Boot
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     00 CONFIG: edit these per client
     ------------------------------------------------------------------ */
  const CURRENCY = '$';            // Defined once. Every price on the page is formatted through money().
  const LOCALE = 'en-US';
  const FIRM = {
    name: 'Ashcombe & Rowe',
    address: '48 Alder Court, Suite 1200, Carrow Heights, ST 55012',
    domain: 'ashcombe-rowe.example'
  };
  // Office hours by weekday (0 = Sunday), as [open, close] in minutes after midnight. null = closed.
  const OFFICE_HOURS = { 0: null, 1: [510, 1050], 2: [510, 1050], 3: [510, 1050], 4: [510, 1050], 5: [510, 990], 6: null };

  /* ------------------------------------------------------------------
     01 HELPERS
     ------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => CURRENCY + Math.round(n).toLocaleString(LOCALE);
  const smooth = () => (reduceMotion.matches ? 'auto' : 'smooth');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const fmtLong = (d) => d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fmtMinutes = (m) => {
    const h = Math.floor(m / 60), mm = m % 60, suffix = h >= 12 ? 'pm' : 'am';
    return `${((h + 11) % 12) + 1}:${pad(mm)} ${suffix}`;
  };

  /** Reference codes such as MTR-2611-K7QF (no look-alike characters). */
  function refCode(prefix) {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let tail = '';
    for (let i = 0; i < 4; i += 1) tail += chars[Math.floor(Math.random() * chars.length)];
    const d = new Date();
    return `${prefix}-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}-${tail}`;
  }

  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const validPhone = (v) => v.replace(/\D/g, '').length >= 7;

  /** Show or clear an inline error for a field name inside a form. */
  function setError(form, key, message) {
    const slot = $(`[data-err="${key}"]`, form);
    if (slot) slot.textContent = message || '';
    $$(`[name="${key}"]`, form).forEach((el) => {
      if (message) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    });
  }
  function clearErrors(form, keys) { keys.forEach((k) => setError(form, k, '')); }
  function focusField(form, key) {
    const el = $(`[name="${key}"]`, form);
    if (el) el.focus();
  }

  /** Fill every [data-amount] with the currency symbol and a grouped number. */
  $$('[data-amount]').forEach((el) => { el.textContent = money(Number(el.dataset.amount)); });

  /* ------------------------------------------------------------------
     02 HEADER, NAV, SCROLL SPY
     ------------------------------------------------------------------ */
  const header = $('[data-header]');
  const toggle = $('[data-navtoggle]');
  const nav = $('[data-nav]');
  const scrim = $('[data-scrim]');
  const desktopNav = window.matchMedia('(min-width: 1100px)');
  const backgroundEls = $$('main, footer, .mbar, .demo-chip, .skip');

  function onScrollHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  function setNav(open, returnFocus) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    scrim.classList.toggle('is-on', open);
    document.body.classList.toggle('is-locked', open);
    backgroundEls.forEach((el) => { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
    if (open) {
      const first = $(FOCUSABLE, nav);
      if (first) first.focus();
    } else if (returnFocus) {
      toggle.focus();
    }
  }
  const navIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  toggle.addEventListener('click', () => setNav(!navIsOpen(), true));
  scrim.addEventListener('click', () => setNav(false, true));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => { if (navIsOpen()) setNav(false, false); }));
  desktopNav.addEventListener('change', (e) => { if (e.matches && navIsOpen()) setNav(false, false); });

  // Esc closes the menu; Tab is trapped between the toggle and the panel while it is open
  document.addEventListener('keydown', (e) => {
    if (!navIsOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); setNav(false, true); return; }
    if (e.key !== 'Tab') return;
    const items = [toggle, ...$$(FOCUSABLE, nav)];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // In-page links: move focus to the target so keyboard and screen reader users land there too
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.hasAttribute('data-placeholder-link')) { e.preventDefault(); return; }
    const id = link.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    window.setTimeout(() => target.focus({ preventScroll: true }), 50);
  });

  // Scroll spy: highlight the nav link for the section crossing the upper-middle of the viewport
  const spyLinks = new Map($$('.nav__list a').map((a) => [a.getAttribute('href').slice(1), a]));
  function setActive(id) {
    spyLinks.forEach((a, key) => {
      if (key === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('main > section[id]').forEach((s) => spy.observe(s));
  }

  /* ------------------------------------------------------------------
     03 REVEAL AND COUNTERS
     ------------------------------------------------------------------ */
  $$('[data-stagger], .hero__copy, .steps__list').forEach((group) => {
    $$(':scope > .reveal', group).forEach((el, i) => el.style.setProperty('--i', String(i)));
  });

  const revealEls = $$('.reveal, .label');
  const showEl = (el) => el.classList.add('is-in');
  let revealIO = null;

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    revealIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { showEl(en.target); revealIO.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealIO.observe(el));
  } else {
    revealEls.forEach(showEl);
  }

  // Safety sweep: anything at or above the fold (anchor jumps, restored scroll, hidden tabs) is revealed.
  function sweep() {
    const limit = window.innerHeight * 1.02;
    revealEls.forEach((el) => {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < limit) {
        showEl(el);
        if (revealIO) revealIO.unobserve(el);
      }
    });
  }
  let sweepTimer = 0;
  const queueSweep = () => { window.clearTimeout(sweepTimer); sweepTimer = window.setTimeout(sweep, 140); };
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep);
  window.addEventListener('hashchange', queueSweep);
  window.addEventListener('load', () => { sweep(); window.setTimeout(sweep, 1500); window.setTimeout(sweep, 4000); });

  // Number tickers. The final value is already in the markup, so nothing breaks without JS.
  function runCount(el) {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const final = end.toLocaleString(LOCALE) + suffix;
    if (reduceMotion.matches || document.hidden) { el.textContent = final; return; }
    const duration = 1700;
    const t0 = performance.now();
    const tick = (now) => {
      const p = clamp((now - t0) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased).toLocaleString(LOCALE) + suffix;
      if (p < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
    window.setTimeout(() => { el.textContent = final; }, duration + 400);
  }
  const counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { runCount(en.target); countIO.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach((el) => countIO.observe(el));
  }

  /* ------------------------------------------------------------------
     04 MAGNETIC UNDERLINE: the line grows from the side the pointer enters
     ------------------------------------------------------------------ */
  function setOrigin(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const link = e.target.closest('.ul-link');
    if (!link || (e.relatedTarget && link.contains(e.relatedTarget))) return;
    const r = link.getBoundingClientRect();
    link.style.setProperty('--ox', e.clientX < r.left + r.width / 2 ? 'left' : 'right');
  }
  document.addEventListener('pointerover', setOrigin);
  document.addEventListener('pointerout', setOrigin);

  /* ------------------------------------------------------------------
     05 APPROACH: the vertical line draws as you scroll
     ------------------------------------------------------------------ */
  const stepsWrap = $('[data-steps]');
  const stepsFill = $('[data-steps-fill]');
  const stepItems = $$('.step-item', stepsWrap || document);

  function updateSteps() {
    if (!stepsWrap || !stepsFill) return;
    if (reduceMotion.matches) {
      stepsFill.style.setProperty('--p', '1');
      stepItems.forEach((s) => s.classList.add('is-lit'));
      return;
    }
    const vh = window.innerHeight;
    const r = stepsWrap.getBoundingClientRect();
    const mark = vh * 0.65;
    stepsFill.style.setProperty('--p', clamp((mark - r.top) / r.height, 0, 1).toFixed(3));
    stepItems.forEach((s) => s.classList.toggle('is-lit', s.getBoundingClientRect().top + 18 < mark));
  }
  window.addEventListener('scroll', updateSteps, { passive: true });
  window.addEventListener('resize', updateSteps);
  updateSteps();

  /* ------------------------------------------------------------------
     06 TABS: ARIA tabs with arrow keys, Home and End
     ------------------------------------------------------------------ */
  function initTabs(root) {
    const list = $('[role="tablist"]', root);
    const tabs = $$('[role="tab"]', list);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));

    function select(i, focus) {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      root.dispatchEvent(new CustomEvent('tabchange', { detail: { index: i, tab: tabs[i] } }));
    }
    tabs.forEach((t, i) => t.addEventListener('click', () => select(i, false)));
    list.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) { e.preventDefault(); select(next, true); }
    });
  }
  $$('[data-tabs]').forEach(initTabs);

  /* ------------------------------------------------------------------
     07 ACCORDION: practice rows and FAQ (Up, Down, Home, End move between headers)
     ------------------------------------------------------------------ */
  function initAccordion(group) {
    const single = group.dataset.accordion === 'single';
    const buttons = $$('.acc__btn', group);
    const panelOf = (btn) => document.getElementById(btn.getAttribute('aria-controls'));

    function setOpen(btn, open) {
      btn.setAttribute('aria-expanded', String(open));
      panelOf(btn).classList.toggle('is-open', open);
    }
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const willOpen = btn.getAttribute('aria-expanded') !== 'true';
        if (single && willOpen) buttons.forEach((b) => { if (b !== btn) setOpen(b, false); });
        setOpen(btn, willOpen);
      });
      btn.addEventListener('keydown', (e) => {
        const i = buttons.indexOf(btn);
        let next = null;
        if (e.key === 'ArrowDown') next = (i + 1) % buttons.length;
        else if (e.key === 'ArrowUp') next = (i - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = buttons.length - 1;
        if (next !== null) { e.preventDefault(); buttons[next].focus(); }
      });
    });
  }
  $$('[data-accordion]').forEach(initAccordion);

  /* ------------------------------------------------------------------
     08 INTAKE WIZARD: five steps, state kept when going back
     ------------------------------------------------------------------ */
  const wizard = (() => {
    const form = $('[data-wizard]');
    if (!form) return { preselect() {} };

    const steps = $$('.wstep', form);
    const TOTAL = steps.length;
    const NAMES = ['Area', 'Situation', 'Urgency', 'Contact', 'Review'];
    const countEl = $('[data-wiz-count]', form);
    const nameEl = $('[data-wiz-name]', form);
    const bar = $('[data-wiz-bar]', form);
    const dots = $$('.wiz__dots li', form);
    const head = $('.wiz__head', form);
    const nav = $('.wiz__nav', form);
    const back = $('[data-wiz-back]', form);
    const next = $('[data-wiz-next]', form);
    const submit = $('[data-wiz-submit]', form);
    const done = $('[data-wiz-done]', form);
    const review = $('[data-review]', form);
    const phoneOpt = $('[data-phone-opt]', form);
    const radioVal = (name) => { const el = $(`input[name="${name}"]:checked`, form); return el ? el.value : ''; };
    const field = (id) => $(`#${id}`, form);
    let current = 1;

    // Deadline cannot be in the past
    field('f-deadline').min = isoDate(new Date());

    function show(n, focusTitle) {
      current = n;
      steps.forEach((s, i) => { s.hidden = i + 1 !== n; });
      countEl.textContent = `Step ${n} of ${TOTAL}`;
      nameEl.textContent = NAMES[n - 1];
      bar.setAttribute('aria-valuenow', String(n));
      bar.style.setProperty('--prog', String(n / TOTAL));
      dots.forEach((d, i) => {
        d.classList.toggle('is-done', i + 1 < n);
        d.classList.toggle('is-on', i + 1 === n);
      });
      back.hidden = n === 1;
      next.hidden = n === TOTAL;
      submit.hidden = n !== TOTAL;
      if (n === TOTAL) buildReview();
      if (focusTitle) {
        $('.wstep__title', steps[n - 1]).focus({ preventScroll: true });
        if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: smooth(), block: 'start' });
      }
    }

    const RULES = {
      1: () => (radioVal('area') ? {} : { area: 'Choose the area that fits best, or "Not sure yet".' }),
      2: () => (radioVal('situation') ? {} : { situation: 'Choose the option closest to your situation.' }),
      3: () => (radioVal('urgency') ? {} : { urgency: 'Tell us how soon you need to move.' }),
      4: () => {
        const errs = {};
        const name = field('f-name').value.trim();
        const email = field('f-email').value;
        const phone = field('f-phone').value;
        if (name.length < 2) errs.name = 'Enter your full name.';
        if (!validEmail(email)) errs.email = 'Enter an email address such as name@company.example.';
        if (radioVal('contactMethod') === 'Phone' && !validPhone(phone)) errs.phone = 'Enter a phone number so we can call you.';
        else if (phone && !validPhone(phone)) errs.phone = 'Enter a phone number with at least seven digits.';
        return errs;
      },
      5: () => (field('f-consent').checked ? {} : { consent: 'Please confirm you have read and agree before sending.' })
    };
    const KEYS = { 1: ['area'], 2: ['situation'], 3: ['urgency'], 4: ['name', 'email', 'phone'], 5: ['consent'] };

    function validate(n) {
      clearErrors(form, KEYS[n]);
      const errs = RULES[n]();
      const keys = Object.keys(errs);
      keys.forEach((k) => setError(form, k, errs[k]));
      if (keys.length) focusField(form, keys[0]);
      return keys.length === 0;
    }

    function addRow(label, value, step) {
      const row = document.createElement('div');
      row.className = 'review__row';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'review__edit';
      edit.textContent = 'Edit';
      edit.setAttribute('aria-label', `Edit ${label.toLowerCase()}`);
      edit.addEventListener('click', () => show(step, true));
      row.append(dt, dd, edit);
      review.append(row);
    }
    function buildReview() {
      review.replaceChildren();
      addRow('Area', radioVal('area') || 'Not chosen', 1);
      addRow('Situation', radioVal('situation') || 'Not chosen', 2);
      const brief = field('f-brief').value.trim();
      if (brief) addRow('Details', brief, 2);
      addRow('Urgency', radioVal('urgency') || 'Not chosen', 3);
      const dl = field('f-deadline').value;
      if (dl) addRow('Deadline', fmtLong(new Date(`${dl}T00:00:00`)), 3);
      addRow('Name', field('f-name').value.trim(), 4);
      addRow('Email', field('f-email').value.trim(), 4);
      if (field('f-phone').value.trim()) addRow('Phone', field('f-phone').value.trim(), 4);
      addRow('Preferred contact', radioVal('contactMethod'), 4);
    }

    next.addEventListener('click', () => { if (validate(current)) show(current + 1, true); });
    back.addEventListener('click', () => show(current - 1, true));

    // Clear a field's error as soon as the person fixes it
    form.addEventListener('input', (e) => { if (e.target.name) setError(form, e.target.name, ''); });
    form.addEventListener('change', (e) => {
      if (e.target.name) setError(form, e.target.name, '');
      if (e.target.name === 'contactMethod') phoneOpt.textContent = e.target.value === 'Phone' ? 'Required' : 'Optional';
    });

    // Enter moves forward instead of submitting early
    form.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.matches('input:not([type="checkbox"]):not([type="radio"]), select')) return;
      e.preventDefault();
      if (current < TOTAL) next.click();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate(TOTAL)) return;
      /* FRONT-END ONLY: nothing is sent. To go live, POST the values below to your endpoint or CRM, e.g.
         fetch('/api/intake', { method: 'POST', body: new FormData(form) }), and show the success state on a 2xx reply. */
      const data = Object.fromEntries(new FormData(form).entries());
      const method = data.contactMethod;
      const reply = method === 'Phone'
        ? `We will call you on ${data.phone} within one business day.`
        : method === 'Video call'
          ? `We will email ${data.email} within one business day to arrange a video call.`
          : `We will email ${data.email} within one business day.`;
      $('[data-wiz-ref]', form).textContent = refCode('MTR');
      $('[data-wiz-reply]', form).textContent = reply;
      steps.forEach((s) => { s.hidden = true; });
      head.hidden = true;
      nav.hidden = true;
      done.hidden = false;
      $('[data-done-title]', form).focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: smooth(), block: 'start' });
    });

    $('[data-wiz-reset]', form).addEventListener('click', () => {
      form.reset();
      phoneOpt.textContent = 'Optional';
      clearErrors(form, ['area', 'situation', 'urgency', 'name', 'email', 'phone', 'consent']);
      done.hidden = true;
      head.hidden = false;
      nav.hidden = false;
      show(1, true);
    });

    show(1, false);

    return {
      /** Called by "Start a matter" buttons: select the area and open step 2. */
      preselect(area) {
        if (!done.hidden) $('[data-wiz-reset]', form).click();
        const radio = $$('input[name="area"]', form).find((r) => r.value === area);
        if (radio) { radio.checked = true; setError(form, 'area', ''); }
        head.hidden = false;
        nav.hidden = false;
        show(radio ? 2 : 1, true);
      }
    };
  })();

  $$('[data-start-matter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizard.preselect(btn.dataset.startMatter);
      $('#intake').scrollIntoView({ behavior: smooth(), block: 'start' });
    });
  });

  /* ------------------------------------------------------------------
     09 KEY DATES: next five deadlines computed from today's date
     ------------------------------------------------------------------ */
  // Sample rules (month, day, who it applies to). Replace with the client's real jurisdiction and calendar.
  const CATS = { i: 'Individuals', b: 'Businesses', p: 'Payroll' };
  const DEADLINE_RULES = [
    { m: 1, d: 15, t: 'i', title: 'Fourth-quarter estimated tax payment', note: 'For individuals with income not covered by withholding.' },
    { m: 1, d: 31, t: 'b', title: 'Annual contractor payment statements', note: 'Statements for contractors paid during the prior year.' },
    { m: 1, d: 31, t: 'p', title: 'Year-end wage statements to employees', note: 'Employers issue statements for the prior payroll year.' },
    { m: 3, d: 15, t: 'b', title: 'Partnership and S-corporation returns', note: 'Pass-through entities on a calendar year.' },
    { m: 4, d: 15, t: 'i', title: 'Personal return and first estimated payment', note: 'Filing deadline for most individual returns.' },
    { m: 4, d: 15, t: 'b', title: 'Corporate return and first estimated payment', note: 'Calendar-year corporations.' },
    { m: 4, d: 30, t: 'b', title: 'First-quarter sales tax return', note: 'Businesses registered to collect sales tax.' },
    { m: 4, d: 30, t: 'p', title: 'First-quarter payroll return', note: 'Employers filing quarterly payroll returns.' },
    { m: 6, d: 15, t: 'i', title: 'Second-quarter estimated tax payment', note: 'For individuals paying in instalments.' },
    { m: 6, d: 15, t: 'b', title: 'Second corporate estimated payment', note: 'Calendar-year corporations.' },
    { m: 7, d: 31, t: 'b', title: 'Second-quarter sales tax return', note: 'Businesses registered to collect sales tax.' },
    { m: 7, d: 31, t: 'p', title: 'Second-quarter payroll return', note: 'Employers filing quarterly payroll returns.' },
    { m: 9, d: 15, t: 'i', title: 'Third-quarter estimated tax payment', note: 'For individuals paying in instalments.' },
    { m: 9, d: 15, t: 'b', title: 'Third corporate estimated payment', note: 'Calendar-year corporations.' },
    { m: 10, d: 15, t: 'i', title: 'Extended personal return deadline', note: 'For individuals who filed for an extension.' },
    { m: 10, d: 31, t: 'b', title: 'Third-quarter sales tax return', note: 'Businesses registered to collect sales tax.' },
    { m: 10, d: 31, t: 'p', title: 'Third-quarter payroll return', note: 'Employers filing quarterly payroll returns.' },
    { m: 12, d: 15, t: 'b', title: 'Fourth corporate estimated payment', note: 'Calendar-year corporations.' },
    { m: 12, d: 31, t: 'p', title: 'Year-end payroll cut-off review', note: 'Last chance to adjust the payroll year before wage statements are prepared.' }
  ];

  (() => {
    const section = $('#deadlines');
    if (!section) return;
    const today = startOfToday();
    const stripEl = $('[data-dl-strip]', section);
    const listEl = $('[data-dl-list]', section);
    const chips = $$('[data-dl-filter]', section);
    const remindFor = $('[data-remind-for]', section);
    const FOR_LABEL = { all: 'everyone', individual: 'individuals', business: 'businesses', payroll: 'payroll' };
    const FILTER_TYPE = { individual: 'i', business: 'b', payroll: 'p' };
    const dayMs = 86400000;
    const shortDate = (d) => d.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    // Next occurrence on or after today, rolled forward to Monday if it lands on a weekend
    const all = DEADLINE_RULES.map((rule, id) => {
      let date = new Date(today.getFullYear(), rule.m - 1, rule.d);
      if (date < today) date = new Date(today.getFullYear() + 1, rule.m - 1, rule.d);
      let moved = '';
      if (date.getDay() === 6) { date.setDate(date.getDate() + 2); moved = 'Saturday'; }
      else if (date.getDay() === 0) { date.setDate(date.getDate() + 1); moved = 'Sunday'; }
      return { ...rule, id, date, moved, days: Math.round((date - today) / dayMs) };
    }).sort((a, b) => a.date - b.date);

    let filter = 'all';
    let picked = null;

    const daysText = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`);
    const monthIndex = (d) => (d.getFullYear() - today.getFullYear()) * 12 + d.getMonth() - today.getMonth();

    function describe(item) {
      const parts = [`${CATS[item.t]}. ${item.note}`];
      if (item.moved) parts.push(`The date falls on a ${item.moved}, so the working deadline moves to Monday.`);
      return parts.join(' ');
    }

    function renderStrip(items) {
      stripEl.replaceChildren();
      for (let i = 0; i < 12; i += 1) {
        const first = new Date(today.getFullYear(), today.getMonth() + i, 1);
        const cell = document.createElement('div');
        cell.className = 'dl__month';
        const label = document.createElement('span');
        label.className = 'dl__mname';
        label.textContent = first.toLocaleDateString(LOCALE, { month: 'short' });
        if (i === 0 || first.getMonth() === 0) {
          const yr = document.createElement('small');
          yr.textContent = String(first.getFullYear());
          label.append(yr);
        }
        cell.append(label);
        if (i === 0) {
          const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
          const marker = document.createElement('span');
          marker.className = 'dl__today';
          marker.setAttribute('aria-hidden', 'true');
          marker.style.setProperty('--tx', `${((today.getDate() - 1) / daysInMonth) * 100}%`);
          cell.append(marker);
        }
        items.filter((it) => monthIndex(it.date) === i).forEach((it) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dl__dot';
          btn.dataset.id = String(it.id);
          btn.setAttribute('aria-pressed', String(picked === it.id));
          btn.setAttribute('aria-label', `${shortDate(it.date)}: ${it.title}, ${CATS[it.t]}`);
          const dot = document.createElement('span');
          dot.className = `dot dot--${it.t}`;
          dot.setAttribute('aria-hidden', 'true');
          dot.textContent = it.t.toUpperCase();
          btn.append(dot);
          cell.append(btn);
        });
        stripEl.append(cell);
      }
    }

    function renderList(items) {
      listEl.replaceChildren();
      const upcoming = items.slice(0, 5);
      upcoming.forEach((it) => {
        const li = document.createElement('li');
        li.className = 'dl__item';
        li.dataset.id = String(it.id);
        if (it.days <= 14) li.classList.add('is-soon');
        if (picked === it.id) li.classList.add('is-picked');

        const date = document.createElement('div');
        date.className = 'dl__date';
        const day = document.createElement('span');
        day.className = 'dl__day';
        day.textContent = String(it.date.getDate());
        const mon = document.createElement('span');
        mon.className = 'dl__mon';
        mon.textContent = it.date.toLocaleDateString(LOCALE, { month: 'short', year: 'numeric' });
        date.append(day, mon);

        const what = document.createElement('div');
        const title = document.createElement('p');
        title.className = 'dl__title';
        title.textContent = it.title;
        const note = document.createElement('p');
        note.className = 'dl__note';
        note.textContent = describe(it);
        what.append(title, note);

        const when = document.createElement('div');
        when.className = 'dl__when';
        when.textContent = `${it.date.toLocaleDateString(LOCALE, { weekday: 'long' })}, ${daysText(it.days)}`;

        li.append(date, what, when);
        listEl.append(li);
      });
      if (!upcoming.length) {
        const li = document.createElement('li');
        li.className = 'dl__empty';
        li.textContent = 'No sample dates for this group.';
        listEl.append(li);
      }
    }

    function render() {
      const items = filter === 'all' ? all : all.filter((it) => it.t === FILTER_TYPE[filter]);
      renderStrip(items);
      renderList(items);
      remindFor.textContent = FOR_LABEL[filter];
    }

    chips.forEach((chip) => chip.addEventListener('click', () => {
      filter = chip.dataset.dlFilter;
      picked = null;
      $('[data-dl-pick]', section).textContent = 'Select a marker on the strip for details.';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      render();
    }));

    stripEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.dl__dot');
      if (!btn) return;
      const id = Number(btn.dataset.id);
      picked = picked === id ? null : id;
      const item = all.find((it) => it.id === id);
      const out = $('[data-dl-pick]', section);
      out.replaceChildren();
      if (picked === null) {
        out.textContent = 'Select a marker on the strip for details.';
      } else {
        const b = document.createElement('b');
        b.textContent = `${shortDate(item.date)}: ${item.title}. `;
        out.append(b, document.createTextNode(`${describe(item)} ${daysText(item.days)}.`));
      }
      $$('.dl__dot', stripEl).forEach((d) => d.setAttribute('aria-pressed', String(Number(d.dataset.id) === picked)));
      $$('.dl__item', listEl).forEach((li) => li.classList.toggle('is-picked', Number(li.dataset.id) === picked));
    });

    // Reminder mini-form
    const remind = $('[data-remind]', section);
    const remindMsg = $('#remind-msg', section);
    const remindEmail = $('#remind-email', section);
    remind.addEventListener('submit', (e) => {
      e.preventDefault();
      remindMsg.className = 'remind__msg';
      if (!validEmail(remindEmail.value)) {
        remindEmail.setAttribute('aria-invalid', 'true');
        remindMsg.classList.add('is-err');
        remindMsg.textContent = 'Enter an email address such as name@company.example.';
        remindEmail.focus();
        return;
      }
      remindEmail.removeAttribute('aria-invalid');
      /* FRONT-END ONLY: send remindEmail.value and the current filter to your mailing list or CRM here. */
      $('.remind__form', remind).hidden = true;
      remindMsg.classList.add('is-ok');
      remindMsg.textContent = `Done. We will email ${remindEmail.value.trim()} a week before each date for ${FOR_LABEL[filter]}.`;
    });
    remindEmail.addEventListener('input', () => remindEmail.removeAttribute('aria-invalid'));

    render();
  })();

  /* ------------------------------------------------------------------
     10 FEE GUIDE: model toggle plus indicative estimator
     ------------------------------------------------------------------ */
  // Indicative ranges per service (before the complexity multiplier). Edit per client.
  const BLENDED_RATE = { legal: 360, accounting: 225 };
  const SERVICES = {
    business:    { group: 'legal',      fixed: [1800, 3200], hours: [6, 12],  monthly: [500, 1100] },
    realestate:  { group: 'legal',      fixed: [1400, 2600], hours: [5, 10],  monthly: [400, 900] },
    employment:  { group: 'legal',      fixed: [1200, 2400], hours: [4, 9],   monthly: [450, 1000] },
    estates:     { group: 'legal',      fixed: [1500, 2800], hours: [5, 10],  monthly: [350, 800] },
    dispute:     { group: 'legal',      fixed: [3500, 7500], hours: [12, 30], monthly: [900, 2200] },
    immigration: { group: 'legal',      fixed: [2200, 4200], hours: [8, 14],  monthly: [500, 1200] },
    bookkeeping: { group: 'accounting', fixed: [1800, 3600], hours: [20, 40], monthly: [450, 1100] },
    tax:         { group: 'accounting', fixed: [450, 1400],  hours: [3, 8],   monthly: [300, 800] },
    payroll:     { group: 'accounting', fixed: [900, 2000],  hours: [8, 16],  monthly: [250, 700] },
    audit:       { group: 'accounting', fixed: [6500, 14000], hours: [40, 80], monthly: [1200, 2800] },
    advisory:    { group: 'accounting', fixed: [3000, 6500], hours: [12, 28], monthly: [1500, 3600] }
  };
  const FACTORS = {
    fixed: [0.8, 1, 1.3, 1.7, 2.2],
    hourly: [0.8, 1, 1.35, 1.8, 2.4],
    retainer: [0.8, 1, 1.25, 1.55, 1.9]
  };
  const LEVELS = ['Straightforward', 'Typical', 'Involved', 'Complex', 'Highly complex'];
  const MODEL_LABEL = { fixed: 'fixed fee', hourly: 'hourly', retainer: 'retainer' };

  (() => {
    const est = $('[data-estimator]');
    const feeTabs = $('[data-fee-tabs]');
    if (!est || !feeTabs) return;
    const serviceSel = $('[data-est-service]', est);
    const range = $('[data-est-range]', est);
    const levelEl = $('[data-est-level]', est);
    const modelEl = $('[data-est-model]', est);
    const outEl = $('[data-est-range-out]', est);
    const basisEl = $('[data-est-basis]', est);
    const round50 = (n) => Math.round(n / 50) * 50;
    let model = 'fixed';

    function update() {
      const svc = SERVICES[serviceSel.value];
      const level = Number(range.value);
      const f = FACTORS[model][level - 1];
      let lo, hi, suffix = '', basis;
      if (model === 'fixed') {
        lo = round50(svc.fixed[0] * f);
        hi = round50(svc.fixed[1] * f);
        basis = 'One price for a defined scope, covering the work of both desks where needed.';
      } else if (model === 'hourly') {
        const rate = BLENDED_RATE[svc.group];
        lo = round50(svc.hours[0] * f * rate);
        hi = round50(svc.hours[1] * f * rate);
        basis = `About ${Math.round(svc.hours[0] * f)} to ${Math.round(svc.hours[1] * f)} hours at a blended rate of ${money(rate)} an hour.`;
      } else {
        lo = round50(svc.monthly[0] * f);
        hi = round50(svc.monthly[1] * f);
        suffix = ' a month';
        basis = 'Billed monthly. The included work is listed in your engagement letter.';
      }
      levelEl.textContent = LEVELS[level - 1];
      range.setAttribute('aria-valuetext', LEVELS[level - 1]);
      modelEl.textContent = MODEL_LABEL[model];
      outEl.textContent = `${money(lo)} to ${money(hi)}${suffix}`;
      basisEl.textContent = basis;
    }
    serviceSel.addEventListener('change', update);
    range.addEventListener('input', update);
    feeTabs.addEventListener('tabchange', (e) => { model = e.detail.tab.dataset.model; update(); });
    update();
  })();

  /* ------------------------------------------------------------------
     11 TEAM: desk filter and "Book with" shortcut (hooks into the scheduler below)
     ------------------------------------------------------------------ */
  let scheduler = { setPerson() {} };

  (() => {
    const chips = $$('[data-team-filter]');
    const people = $$('[data-people] .person');
    chips.forEach((chip) => chip.addEventListener('click', () => {
      const group = chip.dataset.teamFilter;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      people.forEach((p) => { p.hidden = group !== 'all' && p.dataset.group !== group; });
    }));
    $$('[data-book]').forEach((btn) => btn.addEventListener('click', () => {
      scheduler.setPerson(btn.dataset.book);
      $('#schedule').scrollIntoView({ behavior: smooth(), block: 'start' });
    }));
  })();

  /* ------------------------------------------------------------------
     12 SCHEDULER: type, person, ten business days, time slots, confirmation and .ics
     ------------------------------------------------------------------ */
  scheduler = (() => {
    const root = $('[data-scheduler]');
    if (!root) return scheduler;
    const form = $('[data-sched-form]', root);
    const conf = $('[data-conf]', root);
    const daysEl = $('[data-days]', root);
    const slotsEl = $('[data-slots]', root);
    const slotsNote = $('[data-slots-note]', root);
    const withSel = $('[data-sched-with]', root);
    const sumMain = $('[data-sum-main]', root);
    const sumSub = $('[data-sum-sub]', root);
    const phoneOpt = $('[data-sphone-opt]', root);

    const TYPES = {
      phone: { label: 'Phone call', mins: 30 },
      video: { label: 'Video call', mins: 45 },
      office: { label: 'In office', mins: 60 }
    };
    const PEOPLE = {
      any: 'the first available specialist', eleanor: 'Eleanor Ashcombe', priya: 'Priya Nandakumar', tomas: 'Tomas Villaverde',
      marcus: 'Marcus Rowe', hannah: 'Hannah Okafor', meilin: 'Mei-Lin Zhao'
    };
    const TIMES = [];
    for (let m = 9 * 60; m <= 15 * 60 + 30; m += 30) TIMES.push(m);

    const days = [];
    const cursor = startOfToday();
    while (days.length < 10) {
      cursor.setDate(cursor.getDate() + 1);
      if (cursor.getDay() !== 0 && cursor.getDay() !== 6) days.push(new Date(cursor));
    }

    const state = { type: 'phone', who: 'any', day: '', slot: '' };
    let booking = null;

    // Deterministic pseudo-availability so slots differ by day, person and meeting type.
    // Replace availability() with a call to your calendar or booking system.
    function hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0) / 4294967295;
    }
    function availability(date) {
      const key = isoDate(date);
      const busy = state.who === 'any' ? 0.3 : 0.45;
      const out = TIMES.map((t) => {
        let free = hash(`${key}|${state.who}|${t}`) > busy;
        if (state.type === 'office' && hash(`${key}|office|${t}`) < 0.22) free = false;
        return { t, free };
      });
      if (out.filter((s) => s.free).length < 3) [2, 7, 11].forEach((i) => { out[i].free = true; });
      return out;
    }

    const selectedDate = () => days.find((d) => isoDate(d) === state.day) || null;

    function renderDays() {
      daysEl.replaceChildren();
      days.forEach((d) => {
        const iso = isoDate(d);
        const open = availability(d).filter((s) => s.free).length;
        const label = document.createElement('label');
        label.className = 'day';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'day';
        input.value = iso;
        input.checked = iso === state.day;
        const span = document.createElement('span');
        const wd = document.createElement('span'); wd.className = 'day__wd'; wd.textContent = d.toLocaleDateString(LOCALE, { weekday: 'short' });
        const n = document.createElement('span'); n.className = 'day__n'; n.textContent = String(d.getDate());
        const m = document.createElement('span'); m.className = 'day__m'; m.textContent = d.toLocaleDateString(LOCALE, { month: 'short' });
        const o = document.createElement('span'); o.className = 'day__open'; o.textContent = `${open} open`;
        span.append(wd, n, m, o);
        label.append(input, span);
        daysEl.append(label);
      });
    }

    function renderSlots() {
      slotsEl.replaceChildren();
      const date = selectedDate();
      if (!date) { slotsNote.textContent = 'Choose a day to see open times.'; return; }
      const list = availability(date);
      const free = list.filter((s) => s.free);
      if (state.slot && !free.some((s) => String(s.t) === state.slot)) {
        state.slot = '';
        slotsNote.textContent = 'Your earlier time is not open for this choice. Please pick another.';
      } else {
        slotsNote.textContent = `${free.length} of ${list.length} times open on ${fmtLong(date)}. Times are office local time.`;
      }
      list.forEach((s) => {
        const label = document.createElement('label');
        label.className = 'slot';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'slot';
        input.value = String(s.t);
        input.disabled = !s.free;
        input.checked = String(s.t) === state.slot;
        const span = document.createElement('span');
        span.textContent = fmtMinutes(s.t);
        if (!s.free) span.title = 'Booked';
        label.append(input, span);
        slotsEl.append(label);
      });
    }

    function renderSummary() {
      const date = selectedDate();
      const type = TYPES[state.type];
      sumMain.textContent = date && state.slot
        ? `${date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtMinutes(Number(state.slot))}`
        : date ? `${date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}, choose a time` : 'Choose a day and time';
      sumSub.textContent = `${type.label}, ${type.mins} minutes, with ${PEOPLE[state.who]}`;
      phoneOpt.textContent = state.type === 'phone' ? 'Required' : 'Optional';
    }

    function refresh() { renderDays(); renderSlots(); renderSummary(); }

    form.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'ctype') { state.type = t.value; refresh(); }
      else if (t.name === 'with') { state.who = t.value; refresh(); }
      else if (t.name === 'day') { state.day = t.value; setError(form, 'pick', ''); renderSlots(); renderDays(); renderSummary(); focusDay(); }
      else if (t.name === 'slot') { state.slot = t.value; setError(form, 'pick', ''); renderSummary(); }
      else if (t.name) setError(form, t.name, '');
    });
    form.addEventListener('input', (e) => { if (e.target.name && !['day', 'slot'].includes(e.target.name)) setError(form, e.target.name, ''); });
    // Re-rendering the day list drops focus; hand it back to the chosen day
    function focusDay() {
      const input = $(`input[name="day"][value="${state.day}"]`, daysEl);
      if (input) input.focus({ preventScroll: true });
    }

    function buildICS(b) {
      const end = new Date(b.start.getTime() + TYPES[b.type].mins * 60000);
      const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
      const utc = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const esc = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
      const where = b.type === 'office' ? FIRM.address : b.type === 'video' ? 'Video call (link sent by email)' : 'Phone call';
      // Floating local time (no time zone) so it lands at the same wall-clock time in the viewer's calendar.
      return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${FIRM.name}//Consultation//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT', `UID:${b.ref}@${FIRM.domain}`, `DTSTAMP:${utc}`, `DTSTART:${stamp(b.start)}`, `DTEND:${stamp(end)}`,
        `SUMMARY:${esc(`Consultation with ${FIRM.name}`)}`, `LOCATION:${esc(where)}`,
        `DESCRIPTION:${esc(`Reference ${b.ref}. Topic: ${b.topic}. With ${PEOPLE[b.who]}.`)}`,
        'END:VEVENT', 'END:VCALENDAR'
      ].join('\r\n');
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const keys = ['name', 'email', 'phone', 'topic', 'pick'];
      clearErrors(form, keys);
      const errs = {};
      const v = (n) => form.elements[n].value;
      if (!state.day || !state.slot) errs.pick = 'Choose a day and a time above.';
      if (v('name').trim().length < 2) errs.name = 'Enter your full name.';
      if (!validEmail(v('email'))) errs.email = 'Enter an email address such as name@company.example.';
      if (state.type === 'phone' && !validPhone(v('phone'))) errs.phone = 'Enter a phone number so we can call you.';
      else if (v('phone') && !validPhone(v('phone'))) errs.phone = 'Enter a phone number with at least seven digits.';
      if (!v('topic')) errs.topic = 'Choose the closest topic.';
      const bad = Object.keys(errs);
      bad.forEach((k) => setError(form, k, errs[k]));
      if (bad.length) {
        const first = ['pick', 'name', 'email', 'phone', 'topic'].find((k) => errs[k]);
        if (first === 'pick') { const target = $('input[name="day"]:checked', daysEl) || $('input[name="day"]', daysEl); target.focus(); }
        else focusField(form, first);
        return;
      }
      /* FRONT-END ONLY: nothing is sent. To go live, POST the booking below to your calendar or CRM
         and show the confirmation once it replies. */
      const date = selectedDate();
      const start = new Date(date);
      start.setHours(0, Number(state.slot), 0, 0);
      booking = { ref: refCode('CNS'), type: state.type, who: state.who, start, topic: v('topic') };
      const type = TYPES[state.type];
      const endMin = Number(state.slot) + type.mins;
      $('[data-conf-ref]', conf).textContent = booking.ref;
      $('[data-conf-email]', conf).textContent = v('email').trim();
      $('[data-conf-when]', conf).textContent = `${fmtLong(date)}, ${fmtMinutes(Number(state.slot))} to ${fmtMinutes(endMin)}`;
      $('[data-conf-how]', conf).textContent = state.type === 'phone'
        ? `Phone call. We will call you on ${v('phone').trim()}.`
        : state.type === 'video' ? 'Video call. A secure link will be emailed to you.' : `In office, ${FIRM.address}.`;
      $('[data-conf-who]', conf).textContent = PEOPLE[state.who].charAt(0).toUpperCase() + PEOPLE[state.who].slice(1);
      $('[data-conf-topic]', conf).textContent = v('topic');
      $('[data-conf-note]', conf).textContent = state.type === 'office'
        ? 'Please arrive ten minutes early. To change or cancel, call the office or reply to your confirmation email.'
        : 'To change or cancel, call the office or reply to your confirmation email.';
      form.hidden = true;
      conf.hidden = false;
      $('[data-conf-title]', conf).focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: smooth(), block: 'start' });
    });

    $('[data-conf-ics]', conf).addEventListener('click', () => {
      if (!booking) return;
      const blob = new Blob([buildICS(booking)], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consultation-${booking.ref}.ics`;
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    $('[data-conf-reset]', conf).addEventListener('click', () => {
      form.reset();
      Object.assign(state, { type: 'phone', who: 'any', day: '', slot: '' });
      booking = null;
      clearErrors(form, ['name', 'email', 'phone', 'topic', 'pick']);
      conf.hidden = true;
      form.hidden = false;
      refresh();
      withSel.focus({ preventScroll: true });
    });

    refresh();

    return {
      /** Called by "Book with X" on the team cards. */
      setPerson(id) {
        if (!PEOPLE[id]) return;
        if (!conf.hidden) $('[data-conf-reset]', conf).click();
        state.who = id;
        withSel.value = id;
        refresh();
        withSel.focus({ preventScroll: true });
      }
    };
  })();

  /* ------------------------------------------------------------------
     13 INSIGHTS FILTER
     ------------------------------------------------------------------ */
  (() => {
    const chips = $$('[data-ins-filter]');
    const cards = $$('[data-articles] .article');
    const empty = $('[data-articles-empty]');
    chips.forEach((chip) => chip.addEventListener('click', () => {
      const cat = chip.dataset.insFilter;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      let shown = 0;
      cards.forEach((card) => {
        const match = cat === 'all' || card.dataset.cat.split(' ').includes(cat);
        card.hidden = !match;
        if (match) shown += 1;
      });
      empty.hidden = shown > 0;
    }));
  })();

  /* ------------------------------------------------------------------
     14 CAROUSEL: scroll-snap track, no auto-advance
     ------------------------------------------------------------------ */
  (() => {
    const root = $('[data-carousel]');
    if (!root) return;
    const track = $('[data-track]', root);
    const slides = $$('.slide', track);
    const dots = $$('.cdot', root);
    const label = $('[data-count-label]', root);
    let index = 0;
    let settle = 0;

    function paint() {
      dots.forEach((d, i) => { if (i === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      label.textContent = `${index + 1} of ${slides.length}`;
    }
    function goTo(i) {
      index = (i + slides.length) % slides.length;
      track.scrollTo({ left: index * track.clientWidth, behavior: smooth() });
      paint();
    }
    $('[data-prev]', root).addEventListener('click', () => goTo(index - 1));
    $('[data-next]', root).addEventListener('click', () => goTo(index + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    });
    // Swipes and trackpad scrolls change the index once the track settles
    track.addEventListener('scroll', () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const i = clamp(Math.round(track.scrollLeft / track.clientWidth), 0, slides.length - 1);
        if (i !== index) { index = i; paint(); }
      }, 90);
    }, { passive: true });
    window.addEventListener('resize', () => { track.scrollTo({ left: index * track.clientWidth, behavior: 'auto' }); });
    paint();
  })();

  /* ------------------------------------------------------------------
     15 CONTACT: today's row and open/closed status (uses the visitor's clock)
     ------------------------------------------------------------------ */
  function updateOpenStatus() {
    const status = $('[data-open-status]');
    if (!status) return;
    const text = $('[data-open-text]', status);
    const now = new Date();
    const day = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    $$('.hours tr[data-day]').forEach((tr) => {
      const today = Number(tr.dataset.day) === day;
      tr.classList.toggle('is-today', today);
      if (today) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
    });
    const today = OFFICE_HOURS[day];
    if (today && mins >= today[0] && mins < today[1]) {
      status.dataset.state = 'open';
      text.textContent = today[1] - mins <= 45 ? `Open now, closing soon at ${fmtMinutes(today[1])}` : `Open now, until ${fmtMinutes(today[1])}`;
      return;
    }
    status.dataset.state = 'closed';
    if (today && mins < today[0]) { text.textContent = `Closed, opens today at ${fmtMinutes(today[0])}`; return; }
    for (let i = 1; i <= 7; i += 1) {
      const d = (day + i) % 7;
      if (OFFICE_HOURS[d]) {
        const when = i === 1 ? 'tomorrow' : new Date(now.getFullYear(), now.getMonth(), now.getDate() + i).toLocaleDateString(LOCALE, { weekday: 'long' });
        text.textContent = `Closed, opens ${when} at ${fmtMinutes(OFFICE_HOURS[d][0])}`;
        return;
      }
    }
  }

  /* ------------------------------------------------------------------
     16 BOOT
     ------------------------------------------------------------------ */
  const yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);
})();
