/* ==========================================================================
   ASHGROVE | Wood-fire restaurant template
   Vanilla JS, no dependencies. Sections:
     1. CONFIG (edit this for a new client)
     2. MENU DATA (edit this for a new client)
     3. Helpers
     4. Layers (focus trap, scroll lock)
     5. Prices, year
     6. Header, mobile nav, active section
     7. Scroll reveal + parallax
     8. Hero embers (canvas)
     9. Signature carousel
    10. Menu: tabs, dietary filter, favourites, tasting-list drawer
    11. Gallery lightbox
    12. Hours + open/closed status
    13. Reservation (party, dates, slots, validation, .ics)
    14. Private dining enquiry + newsletter
    15. Testimonials
    16. Mobile reserve bar
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. CONFIG
     ------------------------------------------------------------------------ */
  const CONFIG = {
    name: 'Ashgrove',
    currency: '$',                       // change once: used for every price on the page
    timeZone: 'America/New_York',        // restaurant's local time zone (IANA name)
    address: "48 Cooper's Lane, Millbrook, NY 12999",
    refPrefix: 'AG',                     // booking reference prefix
    /* Opening hours by weekday (0 = Sunday ... 6 = Saturday), 24h "HH:MM".
       Use null for a closed day. Drives the hours table, the open/closed
       badge, the date picker (closed days are disabled) and the time slots.
       Hours past midnight are not supported. */
    hours: {
      0: ['16:00', '21:00'],
      1: null,
      2: ['17:00', '22:00'],
      3: ['17:00', '22:00'],
      4: ['17:00', '22:00'],
      5: ['17:00', '23:00'],
      6: ['16:30', '23:00']
    },
    slotStepMins: 30,                    // interval between bookable times
    lastSeatingMinsBeforeClose: 90,      // last table is this long before closing
    minLeadMins: 60,                     // same-day bookings need this much notice
    bookingWindowDays: 30,               // how many days ahead the picker shows
    maxParty: 12,
    tastingMins: 150,                    // calendar length of the chef's tasting
    diningMins: 120                      // calendar length of a regular booking
  };

  /* ------------------------------------------------------------------------
     2. MENU DATA
     tags: V vegetarian, VG vegan, GF gluten-free, SP spicy
     (VG dishes also satisfy the Vegetarian filter automatically)
     ------------------------------------------------------------------------ */
  const MENU = {
    categories: [
      { id: 'starters', label: 'Starters', art: 'dish-marrow', intro: 'Small plates to begin, most of them made for sharing.' },
      { id: 'mains', label: 'Mains', art: 'dish-duck', intro: 'Slow, patient cooking over apple wood and coals.' },
      { id: 'grill', label: 'Wood-fire grill', art: 'dish-ribeye', intro: 'Live oak, a hot grate and a long rest. Sides are for the table.' },
      { id: 'desserts', label: 'Desserts', art: 'dish-tart', intro: 'Sweetness with a little char, finished at the pass.' },
      { id: 'drinks', label: 'Drinks', art: 'dish-cocktail', intro: 'Smoked cocktails, a short cellar list and zero-proof options.' }
    ],
    items: [
      { id: 's1', cat: 'starters', name: 'Bone marrow & charred sourdough', desc: 'Roasted split marrow bone, parsley and caper salad, flaky salt.', price: 19, tags: [] },
      { id: 's2', cat: 'starters', name: 'Ember-roasted beets', desc: 'Beets baked in the coals, whipped goat curd, hazelnut, blood orange.', price: 15, tags: ['V', 'GF'] },
      { id: 's3', cat: 'starters', name: 'Oak-smoked oysters', desc: 'Six oysters, cultured butter, chive, lemon.', price: 24, tags: ['GF'] },
      { id: 's4', cat: 'starters', name: 'Charred hispi cabbage', desc: 'Sesame, chilli crisp, lime and toasted seeds.', price: 14, tags: ['VG', 'GF', 'SP'] },
      { id: 's5', cat: 'starters', name: 'Burrata & blistered peppers', desc: 'Basil oil, fire-roasted peppers, grilled focaccia.', price: 17, tags: ['V'] },
      { id: 's6', cat: 'starters', name: 'Wood-fired octopus', desc: 'Crushed potato, smoked paprika, olives, gremolata.', price: 22, tags: ['GF'] },
      { id: 's7', cat: 'starters', name: 'Coal-roasted celeriac soup', desc: 'Hazelnut oil, shaved apple, thyme.', price: 13, tags: ['VG', 'GF'] },

      { id: 'm1', cat: 'mains', name: 'Whole-roasted cauliflower', desc: 'Two hours in apple wood, tahini, herb oil, pomegranate, dukkah.', price: 26, tags: ['VG', 'GF'] },
      { id: 'm2', cat: 'mains', name: 'Oak-smoked duck breast', desc: 'Sour cherry jus, charred shallot, braised fennel.', price: 38, tags: ['GF'] },
      { id: 'm3', cat: 'mains', name: 'Whole branzino', desc: 'Charred lemon, salsa verde, fennel, hearth potatoes.', price: 42, tags: ['GF'] },
      { id: 'm4', cat: 'mains', name: 'Wild mushroom & chestnut pie', desc: 'Hearth-baked pastry, roasted shallot gravy, buttered greens.', price: 27, tags: ['VG'] },
      { id: 'm5', cat: 'mains', name: 'Brick-pressed half chicken', desc: 'Brined for a day, pan jus, charred spring onion.', price: 33, tags: ['GF'] },
      { id: 'm6', cat: 'mains', name: 'Smoked tomato rigatoni', desc: "Spicy 'nduja, ricotta salata, basil, toasted crumb.", price: 29, tags: ['SP'] },

      { id: 'g1', cat: 'grill', name: 'Dry-aged ribeye, 12 oz', desc: 'Forty-five days on the bone, herb butter, rosemary.', price: 62, tags: ['GF'] },
      { id: 'g2', cat: 'grill', name: 'Bavette, chimichurri', desc: 'Grass-fed flank cut, red wine shallots, parsley and chilli.', price: 38, tags: ['GF', 'SP'] },
      { id: 'g3', cat: 'grill', name: 'Lamb chops', desc: 'Three chops, mint, preserved lemon, yoghurt.', price: 46, tags: ['GF'] },
      { id: 'g4', cat: 'grill', name: 'Cider-glazed pork chop', desc: 'Bone-in heritage pork, apple, sage, mustard seed.', price: 39, tags: ['GF'] },
      { id: 'g5', cat: 'grill', name: 'King oyster mushroom steak', desc: 'Miso glaze, charred leek, sesame salt.', price: 28, tags: ['VG'] },
      { id: 'g6', cat: 'grill', name: 'Hearth potatoes, marrow butter', desc: 'Side. Crisp edges, soft middles.', price: 11, tags: ['GF'] },
      { id: 'g7', cat: 'grill', name: 'Blistered greens, garlic & chilli', desc: 'Side. Charred broccolini, lemon, olive oil.', price: 10, tags: ['VG', 'GF', 'SP'] },

      { id: 'd1', cat: 'desserts', name: 'Burnt honey tart', desc: 'Torched to order, crème fraîche, thyme flowers, sea salt.', price: 14, tags: ['V'] },
      { id: 'd2', cat: 'desserts', name: 'Ember chocolate pot', desc: 'Dark chocolate, olive oil, smoked salt.', price: 13, tags: ['V', 'GF'] },
      { id: 'd3', cat: 'desserts', name: 'Roast apple & oat crumble', desc: 'Apple wood-baked fruit, brown butter, vanilla ice cream.', price: 13, tags: ['V'] },
      { id: 'd4', cat: 'desserts', name: 'Charred pineapple', desc: 'Rum caramel, coconut sorbet, lime.', price: 12, tags: ['VG', 'GF'] },
      { id: 'd5', cat: 'desserts', name: 'Hollis Farm cheeses', desc: 'Three cheeses, quince paste, oatcakes.', price: 18, tags: ['V'] },

      { id: 'r1', cat: 'drinks', name: 'Smoked Old Fashioned', desc: 'Rye, ember sugar, orange, oak smoke.', price: 17, tags: ['VG', 'GF'] },
      { id: 'r2', cat: 'drinks', name: 'Hearth Negroni', desc: 'Gin, charred orange vermouth, bitter.', price: 16, tags: ['VG', 'GF'] },
      { id: 'r3', cat: 'drinks', name: 'Orchard Sour', desc: 'Apple brandy, lemon, egg white, sage.', price: 16, tags: ['V', 'GF'] },
      { id: 'r4', cat: 'drinks', name: 'Black Pepper Margarita', desc: 'Blanco tequila, lime, cracked pepper, chilli salt.', price: 15, tags: ['VG', 'GF', 'SP'] },
      { id: 'r5', cat: 'drinks', name: 'Albariño, Rías Baixas', desc: 'Glass. Crisp, saline, stone fruit.', price: 14, tags: ['VG', 'GF'] },
      { id: 'r6', cat: 'drinks', name: 'Rioja Reserva', desc: 'Glass. Dark cherry, cedar, a little smoke.', price: 16, tags: ['VG', 'GF'] },
      { id: 'r7', cat: 'drinks', name: 'Ember Spritz', desc: 'Zero-proof. Smoked tea, verjus, tonic.', price: 9, tags: ['VG', 'GF'] }
    ]
  };

  const DIET_LABELS = { V: 'Vegetarian', VG: 'Vegan', GF: 'Gluten-free', SP: 'Spicy' };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ------------------------------------------------------------------------
     3. HELPERS
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (n) => String(n).padStart(2, '0');

  const fmtPrice = (n) => CONFIG.currency + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const fmtTime = (mins) => {
    const h = Math.floor(mins / 60), m = mins % 60;
    return `${((h + 11) % 12) + 1}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
  };
  const isoOf = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;

  /* Current date/time in the restaurant's own time zone */
  function zonedNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: CONFIG.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return {
      y: +get('year'), m: +get('month'), d: +get('day'),
      wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
      min: (+get('hour') % 24) * 60 + +get('minute')
    };
  }

  /* localStorage that never throws (private mode, blocked storage) */
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: feature still works for this visit */ } }
  };

  const srLive = $('#sr-live');
  function announce(message) {
    if (!srLive) return;
    srLive.textContent = '';
    window.setTimeout(() => { srLive.textContent = message; }, 40);
  }

  /* Scroll-driven tasks share one rAF-throttled listener */
  const scrollTasks = [];
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => { scrollTasks.forEach((fn) => fn()); scrollTicking = false; });
  }, { passive: true });

  /* ------------------------------------------------------------------------
     4. LAYERS: focus trap + background lock for the nav, drawer and lightbox
     ------------------------------------------------------------------------ */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const focusables = (root) => $$(FOCUSABLE, root).filter((el) => el.getClientRects().length > 0);

  function trapTab(event, nodes) {
    if (event.key !== 'Tab' || !nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  function lockBackground(on) {
    $$('[data-layer-bg]').forEach((el) => { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
    document.body.style.overflow = on ? 'hidden' : '';
  }

  /* Escape closes the topmost open layer */
  const layerStack = [];
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layerStack.length) layerStack[layerStack.length - 1]();
  });

  /* ------------------------------------------------------------------------
     5. PRICES + YEAR
     ------------------------------------------------------------------------ */
  function initStatics() {
    $$('[data-price]').forEach((el) => { el.textContent = fmtPrice(Number(el.dataset.price)); });
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
    const closed = Object.keys(CONFIG.hours).filter((d) => !CONFIG.hours[d]).map((d) => DAYS[d] + 's');
    $$('[data-closed-days]').forEach((el) => { el.textContent = closed.length ? closed.join(' and ') : 'Open every day'; });
  }

  /* ------------------------------------------------------------------------
     6. HEADER, MOBILE NAV, ACTIVE SECTION
     ------------------------------------------------------------------------ */
  function initHeader() {
    const header = $('#site-header');
    const toggle = $('#nav-toggle');
    const nav = $('#site-nav');
    const scrim = $('#nav-scrim');
    const desktop = window.matchMedia('(min-width: 1180px)');
    let isOpen = false;

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const setInert = (on) => { [$('main'), $('.footer')].forEach((el) => { if (el) el.inert = on; }); };

    function openNav() {
      isOpen = true;
      nav.classList.add('is-open');
      scrim.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      setInert(true);
      layerStack.push(closeNav);
      const first = $('a', nav);
      if (first) first.focus();
    }
    function closeNav(returnFocus = true) {
      if (!isOpen) return;
      isOpen = false;
      nav.classList.remove('is-open');
      scrim.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setInert(false);
      const i = layerStack.indexOf(closeNav);
      if (i > -1) layerStack.splice(i, 1);
      if (returnFocus === true) toggle.focus();
    }

    toggle.addEventListener('click', () => (isOpen ? closeNav() : openNav()));
    scrim.addEventListener('click', () => closeNav());
    $$('a', nav).forEach((a) => a.addEventListener('click', () => closeNav(false)));
    header.addEventListener('keydown', (e) => { if (isOpen) trapTab(e, [toggle, ...focusables(nav)]); });
    desktop.addEventListener('change', () => { if (desktop.matches) closeNav(false); });

    /* Active section highlighting */
    const links = $$('[data-nav]');
    const targets = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        links.forEach((a) => {
          if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach((t) => spy.observe(t));
    const hero = $('#top');
    if (hero) new IntersectionObserver(([e]) => {
      if (e.isIntersecting) links.forEach((a) => a.removeAttribute('aria-current'));
    }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
  }

  /* ------------------------------------------------------------------------
     7. SCROLL REVEAL + PARALLAX
     ------------------------------------------------------------------------ */
  function initReveal() {
    /* Stagger: children of a [data-reveal-group] get an increasing delay */
    $$('[data-reveal-group]').forEach((group) => {
      let i = 0;
      $$('[data-reveal]', group).forEach((el) => {
        if (el.closest('[data-reveal-group]') !== group) return;
        el.style.setProperty('--rd', Math.min(i, 8) * 90 + 'ms');
        i += 1;
      });
    });

    const items = $$('[data-reveal]');
    const show = (el) => el.classList.add('is-in');
    if (!('IntersectionObserver' in window)) { items.forEach(show); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));

    /* Safety net: anything already on screen after 2.5s is revealed regardless */
    window.setTimeout(() => {
      items.forEach((el) => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < window.innerHeight) show(el); });
    }, 2500);
  }

  function initParallax() {
    if (reduceMotion.matches) return;
    const items = $$('[data-parallax]').map((el) => ({ el, speed: parseFloat(el.dataset.parallax) || 0, visible: false }));
    if (!items.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { items.find((i) => i.el === e.target).visible = e.isIntersecting; });
    }, { rootMargin: '120px' });
    items.forEach((i) => io.observe(i.el));
    const update = () => {
      const vh = window.innerHeight;
      items.forEach((i) => {
        if (!i.visible) return;
        /* measure the (untransformed) parent so the offset never feeds back into itself */
        const r = i.el.parentElement.getBoundingClientRect();
        const offset = (r.top + r.height / 2 - vh / 2) * -i.speed;
        i.el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    };
    scrollTasks.push(update);
    update();
  }

  /* ------------------------------------------------------------------------
     8. HERO EMBERS (canvas, paused when off-screen, hidden or reduced motion)
     ------------------------------------------------------------------------ */
  function initEmbers() {
    const canvas = $('#embers');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, inView = true, particles = [];
    const rand = (a, b) => a + Math.random() * (b - a);

    const spawn = (anywhere) => ({
      x: rand(0, w), y: anywhere ? rand(0, h) : h + rand(0, 40),
      r: rand(0.6, 2.2), vy: rand(0.25, 0.95), sway: rand(0.4, 1.4),
      phase: rand(0, 6.28), life: rand(0.5, 1), twinkle: rand(0.8, 2.4)
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: Math.round(Math.min(70, Math.max(26, w / 20))) }, () => spawn(true));
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const s = t / 1000;
      particles.forEach((p, i) => {
        p.y -= p.vy;
        p.x += Math.sin(p.phase + s * p.sway) * 0.35 + 0.12;
        if (p.y < -10 || p.x > w + 10) { particles[i] = spawn(false); return; }
        const rise = Math.pow(Math.max(0, Math.min(1, p.y / h)), 0.8);
        const a = p.life * (0.6 + 0.4 * Math.sin(s * p.twinkle + p.phase)) * rise;
        ctx.fillStyle = `rgba(255, 140, 55, ${(a * 0.14).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(255, 200, 120, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
    }

    function sync() {
      const run = inView && !document.hidden && !reduceMotion.matches;
      if (run && !raf) raf = requestAnimationFrame(frame);
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, w, h); }
    }

    resize();
    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(resize, 150); });
    document.addEventListener('visibilitychange', sync);
    reduceMotion.addEventListener('change', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(canvas.closest('.hero'));
    }
    sync();
  }

  /* ------------------------------------------------------------------------
     9. SIGNATURE CAROUSEL (scroll-snap, arrows, keyboard, mouse drag)
     ------------------------------------------------------------------------ */
  function initCarousel() {
    const track = $('#dishes-track');
    const prev = $('#dishes-prev');
    const next = $('#dishes-next');
    const bar = $('#dishes-progress');
    if (!track) return;
    const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
    const step = () => {
      const card = $('.dish-card', track);
      return card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 16) : 300;
    };

    function update() {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      bar.style.setProperty('--p', ((track.scrollLeft + track.clientWidth) / track.scrollWidth).toFixed(3));
    }
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: behavior() }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: behavior() }));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: behavior() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: behavior() }); }
    });

    /* Mouse drag (touch and pen already scroll natively) */
    let startX = 0, startLeft = 0, dragging = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) track.classList.add('is-dragging');
      track.scrollLeft = startLeft - dx;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (track.classList.contains('is-dragging')) {
        track.classList.remove('is-dragging');
        const index = Math.round(track.scrollLeft / step());
        track.scrollTo({ left: index * step(), behavior: behavior() });
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  /* ------------------------------------------------------------------------
     10. MENU: tabs, dietary filter, favourites, tasting-list drawer
     ------------------------------------------------------------------------ */
  const menuApi = { listText: () => '' };

  function initMenu() {
    const menuEl = $('#menu');
    const tabsEl = $('#menu-tabs');
    const panelsEl = $('#menu-panels');
    const countEl = $('#menu-count');
    const hideChk = $('#hide-nonmatch');
    const clearBtn = $('#diet-clear');
    const chips = $$('.diet .chip');
    const active = new Set();
    const byId = new Map(MENU.items.map((it) => [it.id, it]));
    const catOf = (id) => MENU.categories.find((c) => c.id === id);

    /* ---- Render tabs + panels from MENU data ---- */
    const badgeHTML = (tag) => tag === 'SP'
      ? `<span class="badge badge--sp" title="${DIET_LABELS.SP}"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-flame"/></svg><span class="sr">${DIET_LABELS.SP}</span></span>`
      : `<span class="badge" title="${DIET_LABELS[tag]}"><span aria-hidden="true">${tag}</span><span class="sr">${DIET_LABELS[tag]}</span></span>`;

    MENU.categories.forEach((cat, i) => {
      const tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'tab'; tab.id = 'tab-' + cat.id; tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'panel-' + cat.id);
      tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.dataset.cat = cat.id;
      tab.innerHTML = `${cat.label}<span class="tab__n" aria-hidden="true"></span>`;
      tabsEl.appendChild(tab);

      const panel = document.createElement('div');
      panel.className = 'panel'; panel.id = 'panel-' + cat.id; panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id); panel.tabIndex = 0; panel.hidden = i !== 0;
      const dishes = MENU.items.filter((it) => it.cat === cat.id).map((it) => `
        <li class="dish" data-id="${it.id}">
          <div class="dish__row">
            <h4 class="dish__name">${it.name}</h4>
            ${it.tags.length ? `<span class="dish__badges">${it.tags.map(badgeHTML).join('')}</span>` : ''}
            <span class="dish__leader" aria-hidden="true"></span>
            <span class="dish__price">${fmtPrice(it.price)}</span>
          </div>
          <p class="dish__desc">${it.desc}</p>
          <button class="fav" type="button" data-fav="${it.id}" aria-pressed="false"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-heart"/></svg></button>
        </li>`).join('');
      panel.innerHTML = `
        <div class="panel__aside">
          <div class="media panel__art"><svg class="media__art" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><use href="#${cat.art}" width="400" height="400"/></svg></div>
          <p class="panel__intro">${cat.intro}</p>
        </div>
        <div>
          <ul class="dish-list" role="list">${dishes}</ul>
          <p class="menu__empty" hidden>No dishes here match your filters. Clear a filter to see them.</p>
        </div>`;
      panelsEl.appendChild(panel);
    });

    /* ---- Tabs: click + arrow/Home/End keys ---- */
    const tabs = $$('.tab', tabsEl);
    function selectTab(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#panel-' + t.dataset.cat).hidden = !on;
      });
      if (focus) tab.focus();
      updateCount();
    }
    tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab, false)));
    tabsEl.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let n = -1;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n < 0) return;
      e.preventDefault();
      selectTab(tabs[n], true);
    });
    const currentTab = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');

    /* ---- Dietary filter ---- */
    const matches = (item) => [...active].every((tag) => (tag === 'V' ? item.tags.includes('V') || item.tags.includes('VG') : item.tags.includes(tag)));

    function updateCount() {
      const total = MENU.items.length;
      const matching = MENU.items.filter(matches).length;
      const cat = catOf(currentTab().dataset.cat);
      const inCat = MENU.items.filter((it) => it.cat === cat.id);
      countEl.textContent = active.size === 0
        ? `${total} dishes across ${MENU.categories.length} sections. Heart a dish to start your tasting list.`
        : `${matching} of ${total} dishes match. Showing ${inCat.filter(matches).length} of ${inCat.length} in ${cat.label}.`;
    }

    function applyFilter() {
      $$('.dish', panelsEl).forEach((li) => li.classList.toggle('is-dim', !matches(byId.get(li.dataset.id))));
      MENU.categories.forEach((cat) => {
        const n = MENU.items.filter((it) => it.cat === cat.id && matches(it)).length;
        $('.tab__n', $('#tab-' + cat.id)).textContent = active.size ? n : '';
        $('.menu__empty', $('#panel-' + cat.id)).hidden = !(n === 0 && active.size);
      });
      clearBtn.hidden = active.size === 0;
      updateCount();
    }

    chips.forEach((chip) => chip.addEventListener('click', () => {
      const tag = chip.dataset.diet;
      if (active.has(tag)) active.delete(tag); else active.add(tag);
      chip.setAttribute('aria-pressed', String(active.has(tag)));
      applyFilter();
    }));
    clearBtn.addEventListener('click', () => {
      active.clear();
      chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
      applyFilter();
      chips[0].focus();
    });
    hideChk.addEventListener('change', () => { menuEl.dataset.mode = hideChk.checked ? 'hide' : 'dim'; });

    /* ---- Favourites + "My tasting list" drawer ---- */
    const KEY = 'ashgrove.tasting-list';
    const saved = store.get(KEY);
    const favs = new Set(Array.isArray(saved) ? saved.filter((id) => byId.has(id)) : []);
    const fab = $('#list-fab');
    const fabCount = $('#list-count');
    const drawer = $('#list-drawer');
    const dScrim = $('#list-scrim');
    const listEl = $('#list-items');
    const emptyEl = $('#list-empty');
    const totalEl = $('#list-total');
    const closeBtn = $('#list-close');
    let drawerOpen = false, opener = null;

    const favLabel = (item, on) => `${on ? 'Remove' : 'Add'} ${item.name} ${on ? 'from' : 'to'} my tasting list`;

    function syncFavs(popId) {
      $$('.fav', panelsEl).forEach((btn) => {
        const item = byId.get(btn.dataset.fav);
        const on = favs.has(item.id);
        btn.setAttribute('aria-pressed', String(on));
        btn.setAttribute('aria-label', favLabel(item, on));
        if (popId === item.id) { btn.classList.remove('is-pop'); void btn.offsetWidth; btn.classList.add('is-pop'); }
      });
      const items = [...favs].map((id) => byId.get(id));
      fabCount.textContent = items.length;
      fab.hidden = items.length === 0;
      if (popId) { fab.classList.remove('is-pop'); void fab.offsetWidth; fab.classList.add('is-pop'); }
      emptyEl.hidden = items.length > 0;
      totalEl.textContent = fmtPrice(items.reduce((sum, it) => sum + it.price, 0));
      listEl.innerHTML = items.map((it) => `
        <li class="drawer__item">
          <span class="drawer__item-name">${it.name}</span>
          <span class="drawer__item-price">${fmtPrice(it.price)}</span>
          <button class="round-btn" type="button" data-remove="${it.id}" aria-label="Remove ${it.name} from my tasting list"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-close"/></svg></button>
        </li>`).join('');
      $('#list-reserve').disabled = items.length === 0;
      $('#list-clear').hidden = items.length === 0;
      store.set(KEY, [...favs]);
    }

    function toggleFav(id) {
      const item = byId.get(id);
      const on = !favs.has(id);
      if (on) favs.add(id); else favs.delete(id);
      syncFavs(on ? id : null);
      announce(on ? `${item.name} added to your tasting list. ${favs.size} dishes saved.` : `${item.name} removed. ${favs.size} dishes saved.`);
    }
    panelsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fav]');
      if (btn) toggleFav(btn.dataset.fav);
    });

    function closeDrawer(returnFocus = true) {
      if (!drawerOpen) return;
      drawerOpen = false;
      drawer.classList.remove('is-open'); dScrim.classList.remove('is-open');
      lockBackground(false);
      const i = layerStack.indexOf(closeDrawer);
      if (i > -1) layerStack.splice(i, 1);
      const back = fab.hidden ? opener : fab;
      if (returnFocus === true && back) back.focus();
    }
    function openDrawer() {
      drawerOpen = true; opener = document.activeElement;
      drawer.classList.add('is-open'); dScrim.classList.add('is-open');
      lockBackground(true);
      layerStack.push(closeDrawer);
      closeBtn.focus();
    }
    fab.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', () => closeDrawer());
    dScrim.addEventListener('click', () => closeDrawer());
    drawer.addEventListener('keydown', (e) => trapTab(e, focusables(drawer)));
    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      toggleFav(btn.dataset.remove);
      const next = $('[data-remove]', listEl);
      (next || closeBtn).focus();
    });
    $('#list-clear').addEventListener('click', () => { favs.clear(); syncFavs(null); announce('Tasting list cleared.'); closeBtn.focus(); });
    $('#list-reserve').addEventListener('click', () => {
      closeDrawer(false);
      menuApi.onReserve();
    });

    menuApi.listText = () => [...favs].map((id) => byId.get(id).name).join(', ');
    menuApi.onReserve = () => {
      const target = $('#reserve');
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      if (menuApi.prefill) menuApi.prefill(`Dishes we would love to try: ${menuApi.listText()}.`);
    };

    syncFavs(null);
    applyFilter();
  }

  /* ------------------------------------------------------------------------
     11. GALLERY LIGHTBOX (arrows, Esc, focus trap, swipe)
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const lb = $('#lightbox');
    const art = $('#lb-art');
    const cap = $('#lb-caption');
    const count = $('#lb-count');
    const stage = $('#lb-stage');
    const items = $$('.gallery__btn');
    if (!lb || !items.length) return;
    let index = 0, opener = null, isOpen = false;

    function show(i, animate) {
      index = (i + items.length) % items.length;
      const b = items[index];
      const [vw, vh] = b.dataset.vb.split(' ').map(Number);
      art.style.setProperty('--ratio', (vw / vh).toFixed(3));
      art.innerHTML = `<svg viewBox="0 0 ${vw} ${vh}" preserveAspectRatio="xMidYMid slice" role="img"><use href="#${b.dataset.scene}" width="${vw}" height="${vh}"/></svg>`;
      art.firstElementChild.setAttribute('aria-label', b.dataset.caption);
      cap.textContent = b.dataset.caption;
      count.textContent = `${index + 1} of ${items.length}`;
      if (animate && !reduceMotion.matches && art.animate) art.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    }
    function close(returnFocus = true) {
      if (!isOpen) return;
      isOpen = false;
      lb.classList.remove('is-open');
      lockBackground(false);
      const i = layerStack.indexOf(close);
      if (i > -1) layerStack.splice(i, 1);
      if (returnFocus === true && opener) opener.focus();
    }
    function open(i, trigger) {
      isOpen = true; opener = trigger;
      show(i, false);
      lb.classList.add('is-open');
      lockBackground(true);
      layerStack.push(close);
      $('#lb-close').focus();
    }

    items.forEach((btn, i) => btn.addEventListener('click', () => open(i, btn)));
    $('#lb-close').addEventListener('click', () => close());
    $('#lb-prev').addEventListener('click', () => show(index - 1, true));
    $('#lb-next').addEventListener('click', () => show(index + 1, true));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(index - 1, true);
      else if (e.key === 'ArrowRight') show(index + 1, true);
      else trapTab(e, focusables(lb));
    });

    /* Swipe */
    let sx = null;
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1), true);
    });
    stage.addEventListener('pointercancel', () => { sx = null; });
  }

  /* ------------------------------------------------------------------------
     12. HOURS + OPEN/CLOSED STATUS (computed in the restaurant's time zone)
     ------------------------------------------------------------------------ */
  function initHours() {
    const body = $('#hours tbody');
    const order = [1, 2, 3, 4, 5, 6, 0];
    if (body) {
      body.innerHTML = order.map((wd) => {
        const h = CONFIG.hours[wd];
        return `<tr data-day="${wd}"${h ? '' : ' class="is-closed"'}><th scope="row">${DAYS[wd]}</th><td>${h ? `${fmtTime(toMin(h[0]))} to ${fmtTime(toMin(h[1]))}` : 'Closed'}</td></tr>`;
      }).join('');
    }

    function openState(now) {
      const h = CONFIG.hours[now.wd];
      if (h) {
        const o = toMin(h[0]), c = toMin(h[1]);
        if (now.min >= o && now.min < c) return { state: 'open', text: `Open now, until ${fmtTime(c)}` };
        if (now.min < o) return { state: 'soon', text: `Opens today at ${fmtTime(o)}` };
      }
      for (let i = 1; i <= 7; i += 1) {
        const wd = (now.wd + i) % 7;
        if (CONFIG.hours[wd]) return { state: 'closed', text: `Closed now, opens ${i === 1 ? 'tomorrow' : DAYS[wd]} at ${fmtTime(toMin(CONFIG.hours[wd][0]))}` };
      }
      return { state: 'closed', text: 'Closed' };
    }

    function update() {
      const now = zonedNow();
      $$('#hours tr').forEach((tr) => {
        const today = Number(tr.dataset.day) === now.wd;
        tr.classList.toggle('is-today', today);
        const th = $('th', tr);
        const tag = $('.today-tag', th);
        if (today && !tag) th.insertAdjacentHTML('beforeend', '<span class="today-tag">Today</span>');
        if (!today && tag) tag.remove();
        if (today) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
      });
      const s = openState(now);
      document.documentElement.dataset.openState = s.state;
      $$('[data-open-status]').forEach((el) => { el.textContent = s.text; });
    }
    update();
    window.setInterval(update, 60000);
  }

  /* ------------------------------------------------------------------------
     13. RESERVATION
     ------------------------------------------------------------------------ */
  function initReservation() {
    const form = $('#reserve-form');
    if (!form) return;
    const strip = $('#date-strip');
    const slotsEl = $('#time-slots');
    const slotNote = $('#slot-note');
    const partyOut = $('#party-out');
    const partyUnit = $('#party-unit');
    const partyHint = $('#party-hint');
    const summary = $('#r-summary');
    const confirmEl = $('#confirm');
    const notes = $('#r-notes');
    const occasion = $('#r-occasion');
    const state = { party: 2, date: null, time: null, tasting: false };

    /* Deterministic "demand" so some slots read as fully booked; swap for real availability */
    const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
    function isBooked(iso, mins, wd) {
      const peak = mins >= 19 * 60 && mins <= 20 * 60 + 30 ? 0.22 : 0;
      const weekend = wd === 5 || wd === 6 ? 0.12 : 0;
      const size = Math.max((state.party - 2) * 0.045, -0.05);
      return hash(`${CONFIG.name}|${iso}|${mins}`) < Math.min(0.85, 0.1 + peak + weekend + size);
    }

    const parseISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
    const longDate = (iso) => { const d = parseISO(iso); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
    const shortDate = (iso) => { const d = parseISO(iso); return `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };

    /* ---- Party stepper ---- */
    function setParty(n) {
      state.party = Math.max(1, Math.min(CONFIG.maxParty, n));
      partyOut.textContent = state.party;
      partyUnit.textContent = state.party === 1 ? 'guest' : 'guests';
      $('#party-minus').disabled = state.party <= 1;
      $('#party-plus').disabled = state.party >= CONFIG.maxParty;
      partyHint.textContent = state.party >= 9 ? 'Tables over eight are seated by arrangement. We will confirm by phone, or send a private dining enquiry below.'
        : state.party >= 6 ? 'Larger tables are seated at our long communal table by the hearth.' : '';
      renderSlots();
    }
    $('#party-minus').addEventListener('click', () => setParty(state.party - 1));
    $('#party-plus').addEventListener('click', () => setParty(state.party + 1));

    /* ---- Date strip: next N days, closed weekdays disabled ---- */
    function renderDates() {
      const now = zonedNow();
      let firstOpen = null;
      strip.innerHTML = Array.from({ length: CONFIG.bookingWindowDays }, (_, i) => {
        const d = new Date(now.y, now.m - 1, now.d + i);
        const iso = isoOf({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
        const closed = !CONFIG.hours[d.getDay()];
        if (!closed && !firstOpen) firstOpen = iso;
        return `<div class="date">
          <input class="vh" type="radio" name="date" id="d-${iso}" value="${iso}"${closed ? ' disabled' : ''}>
          <label for="d-${iso}"><span class="sr">${longDate(iso)}${closed ? ', closed' : ''}</span>
            <span class="date__wd" aria-hidden="true">${DAYS[d.getDay()].slice(0, 3)}</span>
            <span class="date__no" aria-hidden="true">${d.getDate()}</span>
            <span class="date__mo" aria-hidden="true">${closed ? 'Closed' : MONTHS[d.getMonth()].slice(0, 3)}</span></label>
        </div>`;
      }).join('');
      strip.insertAdjacentHTML('afterend', `<div class="dates-ctl">
        <button class="round-btn" type="button" data-scroll="-1" aria-label="Show earlier dates"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-arrow-l"/></svg></button>
        <button class="round-btn" type="button" data-scroll="1" aria-label="Show later dates"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-arrow-r"/></svg></button></div>`);
      $$('.dates-ctl [data-scroll]', strip.parentElement).forEach((b) => b.addEventListener('click', () => {
        strip.scrollBy({ left: Number(b.dataset.scroll) * strip.clientWidth * 0.8, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }));
      if (firstOpen) { $('#d-' + firstOpen).checked = true; state.date = firstOpen; }
    }
    strip.addEventListener('change', (e) => {
      if (e.target.name !== 'date') return;
      state.date = e.target.value; state.time = null;
      clearError('date');
      renderSlots();
    });

    /* ---- Time slots react to date + party size ---- */
    function renderSlots() {
      if (!state.date) { slotsEl.innerHTML = '<p class="hint">Choose a date to see times.</p>'; slotNote.textContent = ''; updateSummary(); return; }
      const d = parseISO(state.date);
      const h = CONFIG.hours[d.getDay()];
      const now = zonedNow();
      const today = state.date === isoOf(now);
      const list = [];
      for (let t = toMin(h[0]); t <= toMin(h[1]) - CONFIG.lastSeatingMinsBeforeClose; t += CONFIG.slotStepMins) {
        if (today && t < now.min + CONFIG.minLeadMins) continue;
        list.push({ t, full: isBooked(state.date, t, d.getDay()) });
      }
      if (state.time !== null && !list.some((s) => s.t === state.time && !s.full)) state.time = null;
      slotsEl.innerHTML = list.map((s) => `<div class="slot">
        <input class="vh" type="radio" name="time" id="t-${s.t}" value="${s.t}"${s.full ? ' disabled' : ''}${state.time === s.t ? ' checked' : ''}>
        <label for="t-${s.t}"><span class="slot__t">${fmtTime(s.t)}</span>${s.full ? '<span class="slot__full">Full</span>' : ''}</label></div>`).join('');
      const free = list.filter((s) => !s.full).length;
      slotNote.textContent = !list.length ? 'No more tables today. Please choose another date.'
        : !free ? `Fully booked for ${state.party} on ${shortDate(state.date)}. Try another night, or call us on (555) 014-2209.`
        : `${free} of ${list.length} times open for ${state.party} ${state.party === 1 ? 'guest' : 'guests'} on ${shortDate(state.date)}.`;
      updateSummary();
    }
    slotsEl.addEventListener('change', (e) => {
      if (e.target.name !== 'time') return;
      state.time = Number(e.target.value);
      clearError('time');
      updateSummary();
    });

    function updateSummary() {
      const bits = [`${state.party} ${state.party === 1 ? 'guest' : 'guests'}`];
      if (state.date) bits.push(shortDate(state.date));
      summary.textContent = state.date && state.time !== null
        ? `Your table: ${bits.join(', ')} at ${fmtTime(state.time)}.`
        : `Your table: ${bits.join(', ')}. Choose a time.`;
    }

    /* ---- Validation ---- */
    function fieldFor(name) { return { date: $('#err-date'), time: $('#err-time') }[name]; }
    function clearError(name) { const el = fieldFor(name); if (el) { el.hidden = true; el.textContent = ''; } }
    function setFieldError(input, message) {
      const err = document.getElementById(input.getAttribute('aria-describedby'));
      if (message) { input.setAttribute('aria-invalid', 'true'); err.textContent = message; err.hidden = false; }
      else { input.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
    }
    function validate() {
      let firstBad = null;
      const flag = (el) => { if (!firstBad) firstBad = el; };
      const name = $('#r-name'), email = $('#r-email'), phone = $('#r-phone');
      const nameBad = name.value.trim().length < 2;
      setFieldError(name, nameBad ? 'Enter your full name.' : ''); if (nameBad) flag(name);
      const emailBad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      setFieldError(email, emailBad ? 'Enter an email address like name@example.com.' : ''); if (emailBad) flag(email);
      const digits = phone.value.replace(/\D/g, '');
      const phoneBad = digits.length < 7 || digits.length > 15;
      setFieldError(phone, phoneBad ? 'Enter a phone number we can reach on the night, 7 to 15 digits.' : ''); if (phoneBad) flag(phone);
      if (!state.date) { const e = $('#err-date'); e.textContent = 'Choose a date.'; e.hidden = false; flag($('input[name="date"]:not(:disabled)', strip)); }
      if (state.time === null) {
        const e = $('#err-time'); e.hidden = false;
        e.textContent = $('input[name="time"]:not(:disabled)', slotsEl) ? 'Choose a time.' : 'No times are open on this date. Choose another date.';
        flag($('input[name="time"]:not(:disabled)', slotsEl) || $('input[name="date"]:checked', strip));
      }
      return firstBad;
    }
    [$('#r-name'), $('#r-email'), $('#r-phone')].forEach((input) => input.addEventListener('input', () => { if (input.getAttribute('aria-invalid')) setFieldError(input, ''); }));

    /* ---- Submit ---- */
    function submitReservation(data) {
      /* BACKEND HOOK: replace this with a real request, for example
         return fetch('/api/reservations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then((r) => r.json());
         It must resolve with { ref: 'ABC123' }. Front-end demo: generate a code locally. */
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '';
      for (let i = 0; i < 5; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
      return Promise.resolve({ ref: `${CONFIG.refPrefix}-${code}` });
    }

    let booking = null;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = validate();
      if (bad) { bad.focus(); return; }
      const data = {
        party: state.party, date: state.date, time: state.time,
        name: $('#r-name').value.trim(), email: $('#r-email').value.trim(), phone: $('#r-phone').value.trim(),
        occasion: occasion.value, notes: notes.value.trim()
      };
      const submitBtn = $('button[type="submit"]', form);
      submitBtn.disabled = true;
      submitReservation(data).then(({ ref }) => {
        booking = { ...data, ref, tasting: occasion.value === "Chef's tasting" };
        $('#confirm-lead').textContent = `Thank you, ${data.name.split(' ')[0]}. We have a table waiting by the fire.`;
        $('#confirm-ref').textContent = ref;
        $('#confirm-party').textContent = `${data.party} ${data.party === 1 ? 'guest' : 'guests'}${data.occasion ? ', ' + data.occasion.toLowerCase() : ''}`;
        $('#confirm-when').textContent = `${longDate(data.date)} at ${fmtTime(data.time)}`;
        $('#confirm-email').textContent = data.email;
        form.hidden = true; confirmEl.hidden = false;
        confirmEl.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        confirmEl.focus({ preventScroll: true });
        announce(`Reservation confirmed. Reference ${ref}.`);
      }).catch(() => {
        const e2 = $('#err-time'); e2.hidden = false; e2.textContent = 'Something went wrong. Please try again or call (555) 014-2209.';
      }).finally(() => { submitBtn.disabled = false; });
    });

    $('#rebook-btn').addEventListener('click', () => {
      confirmEl.hidden = true; form.hidden = false;
      form.reset(); state.time = null; notes.dataset.auto = '';
      setParty(2);
      const first = $('input[name="date"]:not(:disabled)', strip);
      if (first) { first.checked = true; state.date = first.value; }
      renderSlots();
      $('#r-name').focus();
    });

    /* ---- Add to calendar (.ics) ---- */
    const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const icsLocal = (dt) => `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
    $('#ics-btn').addEventListener('click', () => {
      if (!booking) return;
      const day = parseISO(booking.date);
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(booking.time / 60), booking.time % 60);
      const end = new Date(start.getTime() + (booking.tasting ? CONFIG.tastingMins : CONFIG.diningMins) * 60000);
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${CONFIG.name}//Reservations//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT', `UID:${booking.ref}@${CONFIG.name.toLowerCase()}.example`, `DTSTAMP:${stamp}`,
        `DTSTART:${icsLocal(start)}`, `DTEND:${icsLocal(end)}`,
        `SUMMARY:${icsEscape(`Dinner at ${CONFIG.name}`)}`,
        `LOCATION:${icsEscape(`${CONFIG.name}, ${CONFIG.address}`)}`,
        `DESCRIPTION:${icsEscape(`Table for ${booking.party}. Reference ${booking.ref}. Questions? Call (555) 014-2209.`)}`,
        'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(`Dinner at ${CONFIG.name} tonight`)}`, 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
      ];
      const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `${CONFIG.name.toLowerCase()}-${booking.ref}.ics`;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    /* ---- Prefill from the menu list / tasting CTA ---- */
    function prefill(text) {
      if (!notes.value.trim() || notes.dataset.auto === '1') { notes.value = text; notes.dataset.auto = '1'; }
    }
    notes.addEventListener('input', () => { notes.dataset.auto = ''; });
    menuApi.prefill = prefill;
    $$('[data-prefill="tasting"]').forEach((a) => a.addEventListener('click', () => {
      occasion.value = "Chef's tasting";
      if (state.party < 2) setParty(2);
      prefill("Chef's tasting menu, seven courses. Please note any dietary needs here.");
    }));

    renderDates();
    setParty(2);
  }

  /* ------------------------------------------------------------------------
     14. PRIVATE DINING ENQUIRY + NEWSLETTER
     ------------------------------------------------------------------------ */
  function initSimpleForms() {
    const setError = (input, message) => {
      const err = document.getElementById(input.getAttribute('aria-describedby'));
      if (message) { input.setAttribute('aria-invalid', 'true'); err.textContent = message; err.hidden = false; }
      else { input.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
    };
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

    const eventForm = $('#event-form');
    if (eventForm) {
      eventForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = $('#e-name'), email = $('#e-email'), guests = $('#e-guests');
        const n = Number(guests.value);
        const checks = [
          [name, name.value.trim().length < 2, 'Enter your full name.'],
          [email, !emailOk(email.value), 'Enter an email address like name@example.com.'],
          [guests, !Number.isInteger(n) || n < 2 || n > 60, 'Enter a guest count between 2 and 60.']
        ];
        let first = null;
        checks.forEach(([input, bad, msg]) => { setError(input, bad ? msg : ''); if (bad && !first) first = input; });
        if (first) { first.focus(); return; }
        /* BACKEND HOOK: send { name, email, type, guests } to your events inbox or CRM here. */
        eventForm.reset();
        const ok = $('#event-success'); ok.hidden = false;
        announce('Enquiry sent.');
      });
      $$('input', eventForm).forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) setError(i, ''); }));
    }

    const newsForm = $('#news-form');
    if (newsForm) {
      const input = $('#n-email');
      newsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!emailOk(input.value)) { setError(input, 'Enter an email address like name@example.com.'); input.focus(); return; }
        setError(input, '');
        /* BACKEND HOOK: POST input.value to your mailing-list provider here. */
        newsForm.reset();
        $('#news-success').hidden = false;
        announce('You are subscribed.');
      });
      input.addEventListener('input', () => { if (input.getAttribute('aria-invalid')) setError(input, ''); });
    }
  }

  /* ------------------------------------------------------------------------
     15. TESTIMONIALS (fade-cycle, pausable, accessible)
     ------------------------------------------------------------------------ */
  function initQuotes() {
    const wrap = $('#quotes');
    if (!wrap) return;
    const quotes = $$('.quote', wrap);
    const dotsEl = $('#quote-dots');
    const toggle = $('#quote-toggle');
    let index = 0, timer = 0, userPaused = reduceMotion.matches, hovering = false;

    quotes.forEach((q, i) => {
      q.setAttribute('role', 'group'); q.setAttribute('aria-roledescription', 'slide'); q.setAttribute('aria-label', `${i + 1} of ${quotes.length}`);
      const dot = document.createElement('button');
      dot.type = 'button'; dot.className = 'dot'; dot.setAttribute('aria-label', `Show quote ${i + 1} of ${quotes.length}`);
      dot.addEventListener('click', () => show(i, true));
      dotsEl.appendChild(dot);
    });
    const dots = $$('.dot', dotsEl);

    function show(i, manual) {
      index = (i + quotes.length) % quotes.length;
      quotes.forEach((q, n) => { q.classList.toggle('is-active', n === index); q.setAttribute('aria-hidden', String(n !== index)); });
      dots.forEach((d, n) => { if (n === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (manual) restart();
    }
    function running() { return !userPaused && !hovering; }
    function restart() {
      clearInterval(timer);
      wrap.setAttribute('aria-live', running() ? 'off' : 'polite');
      if (running()) timer = window.setInterval(() => { if (!document.hidden) show(index + 1, false); }, 7500);
    }
    function setPaused(p) {
      userPaused = p;
      toggle.setAttribute('aria-label', p ? 'Start automatic quote rotation' : 'Pause automatic quote rotation');
      $('use', toggle).setAttribute('href', p ? '#i-play' : '#i-pause');
      restart();
    }

    $('#quote-prev').addEventListener('click', () => show(index - 1, true));
    $('#quote-next').addEventListener('click', () => show(index + 1, true));
    toggle.addEventListener('click', () => setPaused(!userPaused));
    const section = $('#reviews');
    section.addEventListener('mouseenter', () => { hovering = true; restart(); });
    section.addEventListener('mouseleave', () => { hovering = false; restart(); });
    section.addEventListener('focusin', () => { hovering = true; restart(); });
    section.addEventListener('focusout', () => { hovering = false; restart(); });

    show(0, false);
    setPaused(userPaused);
  }

  /* ------------------------------------------------------------------------
     16. MOBILE RESERVE BAR (tucks away while the booking form is on screen)
     ------------------------------------------------------------------------ */
  function initReserveBar() {
    const bar = $('#reserve-bar');
    const target = $('#reserve');
    if (!bar || !target || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => bar.classList.toggle('is-hidden', e.isIntersecting), { threshold: 0.15 }).observe(target);
  }

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  initStatics();
  initHeader();
  initReveal();
  initParallax();
  initEmbers();
  initCarousel();
  initMenu();
  initLightbox();
  initHours();
  initReservation();
  initSimpleForms();
  initQuotes();
  initReserveBar();
})();
