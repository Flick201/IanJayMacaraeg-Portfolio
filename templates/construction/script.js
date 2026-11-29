/* ==========================================================================
   IRONBOUND BUILDERS : construction template script
   Vanilla JS, no dependencies. Sections:
   0. Config  1. Helpers  2. Header, nav, scroll spy  3. Reveal + counters
   4. Projects filter + modal  5. Before/after  6. Process timeline
   7. Quote estimator  8. Testimonial carousel  9. FAQ  10. Contact form
   11. Mobile quote bar + misc
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- 0. CONFIG: edit per client ---------- */
  const CURRENCY = '$';            // used by the estimator, project budgets and every [data-cur] in the HTML
  const AUTOPLAY_MS = 7000;        // testimonial rotation speed
  const ESTIMATOR = {
    // rate = base price per unit of size; round = rounding step for the displayed range
    types: {
      new:        { label: 'New home',              unit: 'sq ft', min: 900, max: 6000,  step: 50,  def: 2400, rate: 235, round: 1000, hint: 'A typical family home runs 2,000 to 3,000 sq ft of finished floor area.' },
      reno:       { label: 'Renovation or addition', unit: 'sq ft', min: 200, max: 4000,  step: 25,  def: 900,  rate: 155, round: 1000, hint: 'Count only the area being rebuilt or added, not the whole house.' },
      kitbath:    { label: 'Kitchen and bath',      unit: 'sq ft', min: 40,  max: 600,   step: 10,  def: 180,  rate: 340, round: 500,  hint: 'A mid-size kitchen is about 150 sq ft; a full bathroom is 50 to 80.' },
      commercial: { label: 'Commercial fit-out',    unit: 'sq ft', min: 500, max: 20000, step: 100, def: 3000, rate: 130, round: 1000, hint: 'A small clinic is about 3,000 sq ft; a retail unit is often 1,500 to 5,000.' },
      roofing:    { label: 'Roofing',               unit: 'sq ft', min: 600, max: 8000,  step: 50,  def: 2200, rate: 17,  round: 500,  hint: 'Roof area is larger than floor area: add about 15% for a typical pitch.' }
    },
    finish:   { essential: { label: 'Essential', mult: 0.85 }, signature: { label: 'Signature', mult: 1 }, premium: { label: 'Premium', mult: 1.4 } },
    timeline: { flexible: { label: 'Flexible', mult: 0.96 }, standard: { label: 'Standard, 6 to 8 weeks', mult: 1 }, fast: { label: 'Fast-track, 2 to 3 weeks', mult: 1.12 } },
    spread:   { low: 0.9, high: 1.12 }   // ballpark = estimate x low .. estimate x high
  };

  /* ---------- 1. HELPERS ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const fmtNum = (n) => Math.round(n).toLocaleString('en-US');
  const fmtMoney = (n) => CURRENCY + fmtNum(n);
  const fmtCompact = (n) => (n >= 1e6 ? CURRENCY + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : CURRENCY + Math.round(n / 1e3) + 'k');

  /* Number tweener: animates toward a value; always lands on the exact final value,
     even if requestAnimationFrame is throttled (background tab). */
  function makeTweener(onUpdate, start = 0) {
    let id = 0;
    let current = start;
    return (to, duration = 700) => {
      const mine = ++id;
      const from = current;
      if (reduceMotion.matches || duration <= 0 || from === to) { current = to; onUpdate(to); return; }
      const t0 = performance.now();
      const step = (now) => {
        if (mine !== id) return;
        const t = clamp((now - t0) / duration, 0, 1);
        current = from + (to - from) * (1 - Math.pow(1 - t, 3));
        onUpdate(current);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (mine === id) { current = to; onUpdate(to); } }, duration + 60);
    };
  }

  /* Shared form validation (messages say what to fix) */
  const validators = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Enter your full name.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address, like name@example.com.'),
    phone: (v) => (v.replace(/\D/g, '').length >= 7 ? '' : 'Enter a phone number with at least 7 digits.'),
    zip: (v) => (/^\d{5}$/.test(v.trim()) ? '' : 'Enter a 5-digit ZIP code.'),
    type: (v) => (v ? '' : 'Choose a project type.'),
    message: (v) => (v.trim().length >= 10 ? '' : 'Add a few details about the project (10 characters or more).')
  };
  function validateField(field) {
    const check = validators[field.name];
    if (!check) return true;
    const msg = check(field.value);
    const err = document.getElementById(field.getAttribute('aria-describedby') || '');
    if (err) err.textContent = msg;
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function validateForm(form) {
    let first = null;
    $$('[required]', form).forEach((f) => { if (!validateField(f) && !first) first = f; });
    if (first) first.focus();
    return !first;
  }
  function liveValidate(form) {
    form.addEventListener('focusout', (e) => { if (e.target.matches('[required]')) validateField(e.target); });
    form.addEventListener('input', (e) => { if (e.target.matches('[aria-invalid="true"]')) validateField(e.target); });
  }

  /* ---------- 2. HEADER, NAV, SCROLL SPY ---------- */
  const scrollTasks = [];
  const runScrollTasks = () => scrollTasks.forEach((fn) => fn());

  function initHeader() {
    const header = $('[data-header]');
    scrollTasks.push(() => header.classList.toggle('is-scrolled', window.scrollY > 12));
  }

  function initNav() {
    const toggle = $('[data-nav-toggle]');
    const nav = $('[data-nav]');
    const overlay = $('[data-nav-overlay]');
    const closeBtn = $('[data-nav-close]');
    const desktop = window.matchMedia('(min-width: 1180px)');
    // Everything outside the panel is made inert while it is open: this traps focus without extra key handling.
    const background = [$('main'), $('footer'), $('[data-quickbar]'), $('.demo-chip'), $('.brand', $('[data-header]')), toggle];
    let opener = null;

    function setOpen(open, restoreFocus = true) {
      if (open) opener = document.activeElement;   // capture before inert blurs it
      nav.classList.toggle('is-open', open);
      overlay.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      html.classList.toggle('is-locked', open);
      background.forEach((el) => { if (el) el.inert = open; });
      if (open) closeBtn.focus();
      else if (restoreFocus && opener) { opener.focus(); opener = null; }
    }

    toggle.addEventListener('click', () => setOpen(true));
    closeBtn.addEventListener('click', () => setOpen(false));
    overlay.addEventListener('click', () => setOpen(false));
    $$('.site-nav a', nav).forEach((a) => a.addEventListener('click', () => { if (nav.classList.contains('is-open')) setOpen(false, false); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false); });
    desktop.addEventListener('change', () => { if (desktop.matches && nav.classList.contains('is-open')) setOpen(false, false); });
  }

  function initScrollSpy() {
    const links = new Map($$('.site-nav__link').map((a) => [a.getAttribute('href').slice(1), a]));
    const sections = $$('main section[id]');
    scrollTasks.push(() => {
      const line = window.innerHeight * 0.35;
      let current = null;
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.dataset.nav || s.id; });
      links.forEach((a, id) => {
        const on = id === current;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    });
  }

  /* ---------- 3. REVEAL + COUNTERS ---------- */
  function initReveal() {
    // data-stagger="N": children get a delay index that repeats every N items (N = columns)
    $$('[data-stagger]').forEach((group) => {
      const cols = parseInt(group.dataset.stagger, 10) || 4;
      Array.from(group.children).forEach((child, i) => child.style.setProperty('--i', i % cols));
    });
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion.matches) { items.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        // also reveal anything already scrolled past (e.g. after an anchor jump)
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  }

  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;
    counters.forEach((el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const render = (v) => { el.textContent = fmtNum(v) + suffix; };
      const tween = makeTweener(render, 0);
      let started = false;
      const run = () => { if (started) return; started = true; tween(target, 1700); };
      if (!('IntersectionObserver' in window) || reduceMotion.matches) { render(target); return; }
      render(0);
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) { run(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(el);
      // failsafe: never leave a stat showing 0
      setTimeout(() => { if (!started) { started = true; render(target); } }, 8000);
    });
  }

  /* ---------- 4. PROJECTS: FILTER + MODAL ---------- */
  function initProjects() {
    const grid = $('[data-project-grid]');
    const cards = $$('.project', grid);
    const chips = $$('[data-filter]');
    const status = $('[data-filter-status]');
    const dialog = $('[data-dialog]');

    /* Filter with FLIP: measure, change layout, then animate each card from its old spot */
    function applyFilter(cat) {
      const first = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
      cards.forEach((c) => { c.hidden = !(cat === 'all' || c.dataset.category.split(' ').includes(cat)); });
      const visible = cards.filter((c) => !c.hidden);
      status.textContent = `Showing ${visible.length} ${cat === 'all' ? '' : cat + ' '}project${visible.length === 1 ? '' : 's'}.`;
      if (reduceMotion.matches || !grid.animate) return;
      visible.forEach((c) => {
        const from = first.get(c);
        const to = c.getBoundingClientRect();
        if (from) {
          const dx = from.left - to.left;
          const dy = from.top - to.top;
          if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
        } else {
          c.animate([{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
        }
      });
    }
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((c) => { const on = c === chip; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
      applyFilter(chip.dataset.filter);
    }));

    /* Modal: native <dialog> gives focus trapping, Esc to close and focus return */
    const out = {
      media: $('[data-dlg-media]'), kind: $('[data-dlg-kind]'), title: $('[data-dlg-title]'), summary: $('[data-dlg-summary]'),
      location: $('[data-dlg-location]'), year: $('[data-dlg-year]'), duration: $('[data-dlg-duration]'), budget: $('[data-dlg-budget]'), scope: $('[data-dlg-scope]')
    };
    let opener = null;

    function openProject(card, trigger) {
      const d = card.dataset;
      out.kind.textContent = d.kind;
      out.title.textContent = d.title;
      out.summary.textContent = d.summary;
      out.location.textContent = d.location;
      out.year.textContent = d.year;
      out.duration.textContent = d.duration;
      out.budget.textContent = `${fmtCompact(Number(d.budgetMin))} to ${fmtCompact(Number(d.budgetMax))}`;
      out.scope.replaceChildren(...d.scope.split('|').map((s) => Object.assign(document.createElement('li'), { textContent: s })));
      out.media.replaceChildren($('.media svg', card).cloneNode(true));
      opener = trigger;
      html.classList.add('is-locked');
      dialog.showModal();
    }
    function closeDialog() {
      if (dialog.open) dialog.close();
    }
    dialog.addEventListener('close', () => {
      html.classList.remove('is-locked');
      if (opener) { opener.focus({ preventScroll: true }); opener = null; }
    });
    // click on the backdrop (the dialog element itself) closes it
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(); });
    // the "Price a similar project" link jumps to the estimator, so focus should not return to the card
    $$('[data-dialog-close]', dialog).forEach((b) => b.addEventListener('click', () => { if (b.tagName === 'A') opener = null; closeDialog(); }));
    $$('[data-open-project]').forEach((btn) => btn.addEventListener('click', () => openProject(btn.closest('.project'), btn)));
  }

  /* ---------- 5. BEFORE / AFTER SLIDER ---------- */
  function initBeforeAfter() {
    const ba = $('[data-ba]');
    const range = $('[data-ba-range]');
    const update = () => {
      const v = Number(range.value);
      ba.style.setProperty('--pos', v + '%');
      range.setAttribute('aria-valuetext', v >= 97 ? 'Showing the bare frame only' : v <= 3 ? 'Showing the finished home only' : `${v}% bare frame, ${100 - v}% finished home`);
    };
    range.addEventListener('input', update);
    update();
  }

  /* ---------- 6. PROCESS TIMELINE ---------- */
  function initTimeline() {
    const tl = $('[data-timeline]');
    const steps = $$('.tl-step', tl);
    scrollTasks.push(() => {
      const rect = tl.getBoundingClientRect();
      const mid = window.innerHeight * 0.6;
      tl.style.setProperty('--fill', clamp((mid - rect.top) / rect.height, 0, 1).toFixed(3));
      steps.forEach((s) => s.classList.toggle('is-active', s.getBoundingClientRect().top < mid));
    });
  }

  /* ---------- 7. QUOTE ESTIMATOR ---------- */
  function initEstimator() {
    const form = $('[data-est]');
    const done = $('[data-est-done]');
    const steps = $$('.est__step', form);
    const last = steps.length - 1;
    const el = {
      num: $('[data-est-stepnum]', form), title: $('[data-est-steptitle]', form), bar: $('[data-est-bar]', form),
      back: $('[data-est-back]', form), next: $('[data-est-next]', form), submit: $('[data-est-submit]', form),
      size: $('[data-est-size]', form), sizeOut: $('[data-est-sizeout]', form), sizeMin: $('[data-est-min]', form), sizeMax: $('[data-est-max]', form), sizeHint: $('[data-est-sizehint]', form),
      low: $('[data-est-low]', form), high: $('[data-est-high]', form), sr: $('[data-est-sr]', form)
    };
    const nextLabel = $('[data-est-nextlabel]', form);
    const pick = (name) => form.elements[name].value;
    let step = 0;
    let srTimer = 0;
    let range = { low: 0, high: 0 };

    const tweenLow = makeTweener((v) => { el.low.textContent = fmtMoney(v); });
    const tweenHigh = makeTweener((v) => { el.high.textContent = fmtMoney(v); });

    function configureSize() {
      const t = ESTIMATOR.types[pick('type')];
      el.size.min = t.min; el.size.max = t.max; el.size.step = t.step; el.size.value = t.def;
      el.sizeMin.textContent = `${fmtNum(t.min)} ${t.unit}`;
      el.sizeMax.textContent = `${fmtNum(t.max)} ${t.unit}`;
      el.sizeHint.textContent = t.hint;
    }

    function compute() {
      const t = ESTIMATOR.types[pick('type')];
      const base = Number(el.size.value) * t.rate * ESTIMATOR.finish[pick('finish')].mult * ESTIMATOR.timeline[pick('timeline')].mult;
      const snap = (n) => Math.round(n / t.round) * t.round;
      return { low: snap(base * ESTIMATOR.spread.low), high: snap(base * ESTIMATOR.spread.high) };
    }

    function render() {
      const t = ESTIMATOR.types[pick('type')];
      const size = Number(el.size.value);
      el.size.style.setProperty('--p', ((size - t.min) / (t.max - t.min)) * 100 + '%');
      el.sizeOut.textContent = `${fmtNum(size)} ${t.unit}`;
      range = compute();
      tweenLow(range.low);
      tweenHigh(range.high);
      $('[data-recap="type"]', form).textContent = t.label;
      $('[data-recap="size"]', form).textContent = `${fmtNum(size)} ${t.unit}`;
      $('[data-recap="finish"]', form).textContent = ESTIMATOR.finish[pick('finish')].label;
      $('[data-recap="timeline"]', form).textContent = ESTIMATOR.timeline[pick('timeline')].label;
      // announce the settled range once, not on every animation frame
      clearTimeout(srTimer);
      srTimer = setTimeout(() => { el.sr.textContent = `Ballpark range ${fmtMoney(range.low)} to ${fmtMoney(range.high)}.`; }, 700);
    }

    function show(i, moveFocus = true) {
      step = i;
      steps.forEach((s, n) => { s.hidden = n !== i; });
      el.num.textContent = i + 1;
      el.title.textContent = steps[i].dataset.title;
      el.bar.style.width = ((i + 1) / steps.length) * 100 + '%';
      el.back.hidden = i === 0;
      el.next.hidden = i === last;
      el.submit.hidden = i !== last;
      if (i < last) nextLabel.textContent = `Next: ${steps[i + 1].dataset.title}`;
      if (moveFocus) $('legend', steps[i]).focus();
    }

    function goNext() { if (step < last) show(step + 1); }

    form.elements.type.forEach((r) => r.addEventListener('change', () => { configureSize(); render(); }));
    form.addEventListener('input', (e) => { if (e.target.matches('[data-est-size], [name="finish"], [name="timeline"]')) render(); });
    el.back.addEventListener('click', () => show(step - 1));
    el.next.addEventListener('click', goNext);
    liveValidate(form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step < last) { goNext(); return; }   // Enter on an earlier step moves on instead of submitting
      if (!validateForm(form)) return;
      /* FRONT-END ONLY: send { type, size, finish, timeline, range, name, email, phone, zip } to your endpoint here, e.g.
         fetch('/api/estimate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }) */
      $('[data-est-donename]', done).textContent = form.elements.name.value.trim().split(/\s+/)[0];
      $('[data-est-doneemail]', done).textContent = form.elements.email.value.trim();
      $('[data-est-donerange]', done).textContent = `${fmtMoney(range.low)} to ${fmtMoney(range.high)}`;
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $('[data-est-reset]', done).addEventListener('click', () => resetEstimator(true));
    function resetEstimator(moveFocus) {
      form.reset();
      $$('[aria-invalid]', form).forEach((f) => f.removeAttribute('aria-invalid'));
      $$('.field__error', form).forEach((p) => { p.textContent = ''; });
      done.hidden = true;
      form.hidden = false;
      configureSize();
      render();
      show(0, moveFocus);
    }

    // "Price a ..." links in the services section pre-select the project type and jump to the size step
    $$('[data-estimate-type]').forEach((link) => link.addEventListener('click', () => {
      if (!done.hidden) resetEstimator(false);
      const radio = form.querySelector(`[name="type"][value="${link.dataset.estimateType}"]`);
      if (!radio) return;
      radio.checked = true;
      configureSize();
      render();
      show(1, false);
    }));

    configureSize();
    render();
    show(0, false);
    // first paint of the numbers: no counting up from zero before the section is on screen
    tweenLow(range.low, 0);
    tweenHigh(range.high, 0);
  }

  /* ---------- 8. TESTIMONIAL CAROUSEL ---------- */
  function initCarousel() {
    const root = $('[data-carousel]');
    const track = $('[data-carousel-track]', root);
    const slides = $$('.slide', track);
    const dotsWrap = $('[data-carousel-dots]', root);
    const toggle = $('[data-carousel-toggle]', root);
    const toggleIcon = $('use', toggle);
    const toggleSvg = $('svg', toggle);
    let index = 0;
    let userPaused = reduceMotion.matches;   // autoplay is off by default with reduced motion
    let hovering = false;
    let focusing = false;

    const dots = slides.map((_, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('aria-label', `Show testimonial ${n + 1} of ${slides.length}`);
      b.addEventListener('click', () => go(n));
      dotsWrap.appendChild(b);
      return b;
    });

    const isPlaying = () => !userPaused && !hovering && !focusing;

    function go(n) {
      index = (n + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      slides.forEach((s, k) => { s.inert = k !== index; s.setAttribute('aria-hidden', String(k !== index)); });
      dots.forEach((d, k) => { if (k === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    function syncLive() { track.setAttribute('aria-live', isPlaying() ? 'off' : 'polite'); }
    function syncToggle() {
      toggleIcon.setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      toggleSvg.classList.toggle('ico--fill', userPaused);
      toggle.setAttribute('aria-label', userPaused ? 'Start automatic rotation' : 'Pause automatic rotation');
    }

    $('[data-carousel-prev]', root).addEventListener('click', () => go(index - 1));
    $('[data-carousel-next]', root).addEventListener('click', () => go(index + 1));
    toggle.addEventListener('click', () => { userPaused = !userPaused; syncToggle(); syncLive(); });
    root.addEventListener('mouseenter', () => { hovering = true; syncLive(); });
    root.addEventListener('mouseleave', () => { hovering = false; syncLive(); });
    root.addEventListener('focusin', () => { focusing = true; syncLive(); });
    root.addEventListener('focusout', () => { focusing = false; syncLive(); });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { go(index - 1); } else if (e.key === 'ArrowRight') { go(index + 1); }
    });

    // swipe on touch screens
    let startX = null;
    root.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });

    setInterval(() => { if (isPlaying() && !document.hidden) go(index + 1); }, AUTOPLAY_MS);

    go(0);
    syncToggle();
    syncLive();
  }

  /* ---------- 9. FAQ ACCORDION ---------- */
  function initAccordion() {
    const buttons = $$('.acc__btn');
    buttons.forEach((btn, i) => {
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        panel.classList.toggle('is-open', open);
      });
      btn.addEventListener('keydown', (e) => {
        const target = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (target === undefined) return;
        e.preventDefault();
        buttons[(target + buttons.length) % buttons.length].focus();
      });
    });
  }

  /* ---------- 10. CONTACT FORM ---------- */
  function initContactForm() {
    const form = $('[data-contact-form]');
    const success = $('[data-form-success]', form);
    liveValidate(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;
      /* FRONT-END ONLY: post new FormData(form) to your endpoint here (Formspree, Netlify Forms, your API),
         then show the success state when the request resolves. */
      $('[data-success-name]', success).textContent = form.elements.name.value.trim().split(/\s+/)[0];
      $('.fields', form).hidden = true;
      $('button[type="submit"]', form).hidden = true;
      success.hidden = false;
      success.focus();
    });
  }

  /* ---------- 11. MOBILE QUOTE BAR + MISC ---------- */
  function initQuickbar() {
    const bar = $('[data-quickbar]');
    const hero = $('#hero');
    const formsInView = new Set();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) formsInView.add(en.target.id); else formsInView.delete(en.target.id); });
        update();
      }, { threshold: 0.15 });
      ['estimate', 'contact'].forEach((id) => io.observe(document.getElementById(id)));
    }
    function update() {
      bar.classList.toggle('is-visible', window.scrollY > hero.offsetHeight * 0.6 && formsInView.size === 0);
    }
    scrollTasks.push(update);
  }

  function initMisc() {
    $$('[data-cur]').forEach((n) => { n.textContent = CURRENCY; });
    $$('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });
  }

  /* ---------- INIT ---------- */
  initMisc();
  initHeader();
  initNav();
  initScrollSpy();
  initReveal();
  initCounters();
  initProjects();
  initBeforeAfter();
  initTimeline();
  initEstimator();
  initCarousel();
  initAccordion();
  initContactForm();
  initQuickbar();
  window.addEventListener('scroll', runScrollTasks, { passive: true });
  window.addEventListener('resize', runScrollTasks);
  runScrollTasks();
})();
