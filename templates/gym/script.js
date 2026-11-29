/* =====================================================================
   TORQUE ATHLETIC CLUB: script.js
   Vanilla JS, no dependencies. Sections:
   0 config + data   1 helpers          2 header + nav      3 reveal + sweep
   4 hero            5 marquee + stats  6 programs          7 plan finder (quiz)
   8 schedule        9 booking dialogs  10 plans            11 coaches
   12 results slider 13 floor plan      14 testimonials     15 sign up
   16 faq            17 visit + hours   18 mobile dock      19 init
   ===================================================================== */
(function () {
  'use strict';

  /* ===================================================================
     0. CONFIG + DATA (edit this block to re-skin the content)
     =================================================================== */
  const CURRENCY = '$';                       // defined once, used everywhere prices appear
  const STUDIO_ADDRESS = '214 Foundry Row, Eastbank, Riverton, OR 97214';
  const STORAGE_KEY = 'torque.bookings.v1';
  const PROFILE_KEY = 'torque.profile.v1';

  // Opening hours in minutes from midnight, keyed by Date.getDay() (0 = Sunday)
  const HOURS = {
    0: [7 * 60, 19 * 60], 1: [5 * 60, 22 * 60], 2: [5 * 60, 22 * 60], 3: [5 * 60, 22 * 60],
    4: [5 * 60, 22 * 60], 5: [5 * 60, 22 * 60], 6: [7 * 60, 20 * 60]
  };

  const DISCIPLINES = {
    hiit:     { label: 'HIIT',            icon: 'i-pulse',   room: 'Studio A',        starter: 'Torque 45',           advanced: 'Engine Room' },
    strength: { label: 'Strength',        icon: 'i-barbell', room: 'Strength floor',  starter: 'Barbell Foundations', advanced: 'Heavy Day' },
    yoga:     { label: 'Yoga & Mobility', icon: 'i-studio',  room: 'Studio B',        starter: 'Flow & Mobility',     advanced: 'Slow Strength Yoga' },
    boxing:   { label: 'Boxing',          icon: 'i-glove',   room: 'Studio C',        starter: 'Footwork & Pads',     advanced: 'Bag Work' },
    spin:     { label: 'Spin',            icon: 'i-bike',    room: 'Spin room',       starter: 'Rhythm Ride',         advanced: 'Hill Repeats' },
    recovery: { label: 'Recovery',        icon: 'i-sauna',   room: 'Recovery suite',  starter: 'Contrast Recovery',   advanced: 'Deep Mobility Lab' }
  };

  const COACHES = {
    dani:   { name: 'Dani Okafor',  first: 'Dani' },
    marcus: { name: 'Marcus Reyes', first: 'Marcus' },
    ines:   { name: 'Ines Varga',   first: 'Ines' },
    tommy:  { name: 'Tomasz Kruk',  first: 'Tomasz' },
    priya:  { name: 'Priya Nair',   first: 'Priya' },
    jonah:  { name: 'Jonah Pike',   first: 'Jonah' }
  };

  const PLANS = [
    { id: 'floor', name: 'Floor', tag: 'Train on your own schedule', monthly: 39, annual: 31,
      perks: ['Strength and cardio floor, 5 AM to 10 PM', '8 group classes a month', 'Locker rooms and showers', 'Book up to 3 days ahead'] },
    { id: 'club', name: 'Club', tag: 'Most picked', monthly: 69, annual: 55, highlight: true,
      perks: ['Everything in Floor', 'Unlimited group classes', 'Sauna and cold plunge', 'Book up to 7 days ahead', '1 guest pass a month'] },
    { id: 'elite', name: 'Elite', tag: 'Coached all the way', monthly: 119, annual: 95,
      perks: ['Everything in Club', 'Monthly 1:1 coach session', 'Quarterly body scan and plan reset', 'Book up to 14 days ahead', '3 guest passes a month', 'Towel service included'] }
  ];

  const GOAL_LABELS = { strength: 'Get stronger', burn: 'Burn fat, build stamina', move: 'Move and feel better', fight: 'Learn to box' };

  // Plan finder: four questions. Budget labels are built from PLANS so prices stay in sync.
  const QUIZ = [
    { id: 'goal', q: 'What are you training for?', opts: [
      { v: 'strength', t: 'Get stronger',            d: 'Lift heavier and build muscle',   icon: 'i-barbell' },
      { v: 'burn',     t: 'Burn fat, build stamina', d: 'A bigger engine and more energy', icon: 'i-pulse' },
      { v: 'move',     t: 'Move and feel better',    d: 'Mobility, posture and recovery',  icon: 'i-studio' },
      { v: 'fight',    t: 'Learn to box',            d: 'Technique, footwork, fitness',    icon: 'i-glove' } ] },
    { id: 'exp', q: 'How much have you trained before?', opts: [
      { v: 'new',  t: 'Brand new',              d: 'I want to learn the basics properly', icon: 'i-heart' },
      { v: 'some', t: 'On and off',             d: 'I know my way around a gym',          icon: 'i-clock' },
      { v: 'pro',  t: 'Consistent for years',   d: 'I want a harder challenge',           icon: 'i-bolt' } ] },
    { id: 'days', q: 'How many days a week can you show up?', opts: [
      { v: '1-2', t: '1 to 2 days', d: 'Short and focused',        icon: 'i-calendar' },
      { v: '3-4', t: '3 to 4 days', d: 'A solid routine',          icon: 'i-calendar' },
      { v: '5+',  t: '5 or more',   d: 'Training is the hobby',    icon: 'i-calendar' } ] },
    { id: 'budget', q: 'What feels right per month?', opts: [
      { v: 'low',  t: 'Under ' + CURRENCY + PLANS[1].monthly,                              d: 'Keep it lean',                icon: 'i-ticket' },
      { v: 'mid',  t: CURRENCY + PLANS[1].monthly + ' to ' + CURRENCY + (PLANS[2].monthly - 1), d: 'Good value, full access', icon: 'i-ticket' },
      { v: 'high', t: CURRENCY + PLANS[2].monthly + ' and up',                            d: 'Whatever gets results',       icon: 'i-ticket' } ] }
  ];
  const QUIZ_GOAL_CLASSES = {
    strength: ['strength', 'hiit', 'recovery'],
    burn:     ['hiit', 'spin', 'boxing'],
    move:     ['yoga', 'recovery', 'strength'],
    fight:    ['boxing', 'hiit', 'spin']
  };
  const QUIZ_FREQ = { '1-2': [1, 1, 0], '3-4': [2, 1, 1], '5+': [3, 2, 1] };

  // Weekly timetable template. Row format: time, discipline, coach, intensity (1-5), capacity, minutes, class name.
  const cls = (time, disc, coach, bolts, cap, mins, name) => ({ time, disc, coach, bolts, cap, mins, name });
  const TIMETABLE = [
    /* Mon */ [cls('06:00', 'strength', 'marcus', 3, 14, 60, 'Barbell Foundations'), cls('07:15', 'hiit', 'dani', 4, 20, 45, 'Torque 45'), cls('09:30', 'yoga', 'ines', 2, 16, 60, 'Flow & Mobility'), cls('12:15', 'hiit', 'marcus', 4, 18, 30, 'Lunch Ladder'), cls('17:30', 'spin', 'priya', 4, 22, 45, 'Rhythm Ride'), cls('18:30', 'boxing', 'tommy', 4, 16, 50, 'Bag Work'), cls('19:45', 'yoga', 'ines', 2, 18, 60, 'Slow Strength Yoga')],
    /* Tue */ [cls('06:00', 'spin', 'priya', 4, 22, 45, 'Rhythm Ride'), cls('07:15', 'strength', 'marcus', 5, 12, 60, 'Heavy Day'), cls('09:30', 'recovery', 'jonah', 1, 10, 45, 'Contrast Recovery'), cls('12:15', 'hiit', 'dani', 5, 18, 40, 'Engine Room'), cls('17:30', 'boxing', 'tommy', 3, 16, 50, 'Footwork & Pads'), cls('18:30', 'hiit', 'dani', 4, 20, 45, 'Torque 45'), cls('19:45', 'recovery', 'jonah', 1, 14, 45, 'Deep Mobility Lab')],
    /* Wed */ [cls('06:00', 'strength', 'jonah', 4, 14, 60, 'Posterior Chain'), cls('07:15', 'boxing', 'tommy', 4, 16, 50, 'Bag Work'), cls('09:30', 'yoga', 'ines', 2, 16, 60, 'Flow & Mobility'), cls('12:15', 'spin', 'priya', 5, 22, 40, 'Hill Repeats'), cls('17:30', 'hiit', 'marcus', 4, 20, 45, 'Torque 45'), cls('18:30', 'strength', 'marcus', 3, 14, 60, 'Barbell Foundations'), cls('19:45', 'yoga', 'ines', 2, 18, 60, 'Slow Strength Yoga')],
    /* Thu */ [cls('06:00', 'hiit', 'dani', 4, 20, 45, 'Torque 45'), cls('07:15', 'spin', 'priya', 4, 22, 45, 'Rhythm Ride'), cls('09:30', 'recovery', 'jonah', 1, 10, 45, 'Contrast Recovery'), cls('12:15', 'hiit', 'tommy', 4, 18, 30, 'Lunch Ladder'), cls('17:30', 'strength', 'marcus', 5, 12, 60, 'Heavy Day'), cls('18:30', 'boxing', 'tommy', 3, 16, 50, 'Footwork & Pads'), cls('19:45', 'yoga', 'ines', 2, 18, 60, 'Flow & Mobility')],
    /* Fri */ [cls('06:00', 'hiit', 'dani', 5, 20, 40, 'Engine Room'), cls('07:15', 'strength', 'marcus', 3, 14, 60, 'Barbell Foundations'), cls('09:30', 'yoga', 'ines', 2, 16, 60, 'Slow Strength Yoga'), cls('12:15', 'spin', 'priya', 5, 22, 40, 'Hill Repeats'), cls('17:30', 'hiit', 'dani', 5, 24, 40, 'Friday Finisher'), cls('18:30', 'boxing', 'tommy', 4, 16, 50, 'Bag Work')],
    /* Sat */ [cls('08:00', 'hiit', 'dani', 5, 24, 60, 'Saturday Sweat'), cls('09:30', 'spin', 'priya', 4, 22, 45, 'Rhythm Ride'), cls('10:45', 'boxing', 'tommy', 2, 16, 60, 'Open Technique'), cls('12:00', 'recovery', 'jonah', 1, 14, 45, 'Deep Mobility Lab')],
    /* Sun */ [cls('08:30', 'yoga', 'ines', 2, 18, 60, 'Flow & Mobility'), cls('10:00', 'strength', 'marcus', 4, 12, 60, 'Strength Lab'), cls('11:30', 'recovery', 'jonah', 1, 10, 45, 'Contrast Recovery'), cls('17:00', 'yoga', 'ines', 1, 20, 60, 'Sunday Reset')]
  ];

  const MEMBERS = [
    { id: 'mia',    name: 'Mia, 41',    bw: 1.2,  aw: 1,    quote: 'I walked in convinced I was too far behind. Twelve weeks of Foundations and Posterior Chain later I deadlift more than I weigh.',
      stats: [['-11 kg', 'body weight'], ['+42 kg', 'deadlift'], ['3 a wk', 'sessions kept']] },
    { id: 'devon',  name: 'Devon, 36',  bw: .94,  aw: 1.1,  quote: 'The 6:30 PM HIIT plus two strength days turned a 29-minute 5K into a 26-minute one, with muscle I did not have before.',
      stats: [['-3:10', '5K time'], ['+6 kg', 'lean mass'], ['4 a wk', 'sessions kept']] },
    { id: 'sasha',  name: 'Sasha, 33',  bw: 1.06, aw: 1.02, quote: 'Mobility and recovery fixed the shoulder three physios could not. Now I overhead press and use the sauna as my reward.',
      stats: [['0 / 10', 'shoulder pain'], ['+18 kg', 'overhead press'], ['5 a wk', 'sessions kept']] }
  ];

  const FLOOR_ZONES = {
    weights: { title: 'Strength floor',       text: 'Eight racks, two lifting platforms, dumbbells to 60 kg and a 20 m sled lane. A floor coach is on every shift.' },
    cardio:  { title: 'Cardio deck',          text: 'Rowers, ski-ergs, air bikes and treadmills facing the street windows. Free to use whenever the club is open.' },
    sauna:   { title: 'Sauna and cold plunge', text: 'Cedar sauna at 85 degrees and a plunge held at 8. Included with Club and Elite. Towels on the shelf outside.' },
    studio:  { title: 'Three studios',        text: 'Sprung floors, studio sound and dimmable lighting. Studio A for HIIT and yoga, B for yoga and boxing, C for spin.' },
    lockers: { title: 'Locker rooms',         text: 'Full-size lockers, hair dryers and fourteen showers. Day lockers for visitors and free-week guests.' }
  };

  /* ===================================================================
     1. HELPERS
     =================================================================== */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => CURRENCY + n;
  const dateKey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const dayLabel = (d) => DOW_SHORT[d.getDay()] + ' ' + d.getDate() + ' ' + MON_SHORT[d.getMonth()];
  const fmtMinutes = (m) => { const h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + pad(mm) + ' ' + (h < 12 ? 'AM' : 'PM'); };
  const fmtTime = (hhmm) => { const p = hhmm.split(':'); return fmtMinutes(Number(p[0]) * 60 + Number(p[1])); };
  const scrollBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  // Deterministic 0..1 value from a string (keeps "spots left" stable between renders)
  function hash01(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10000) / 10000;
  }

  function randomCode(len) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  // localStorage can throw (private mode, blocked data): always wrap
  const store = {
    get(key, fallback) { try { const v = window.localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, value) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: bookings last for this visit only */ } }
  };

  function scrollToEl(el) {
    if (el) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }

  /* Open/closed status from the HOURS table, using the visitor's local clock
     (a real client site should compute this in the studio's own time zone). */
  function studioStatus(now) {
    const day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    const today = HOURS[day];
    if (mins >= today[0] && mins < today[1]) return { open: true, text: 'Open now, closes ' + fmtMinutes(today[1]) };
    if (mins < today[0]) return { open: false, text: 'Closed, opens today at ' + fmtMinutes(today[0]) };
    const next = HOURS[(day + 1) % 7];
    return { open: false, text: 'Closed, opens tomorrow at ' + fmtMinutes(next[0]) };
  }

  /* ===================================================================
     2. HEADER + OFF-CANVAS NAV
     =================================================================== */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const nav = $('#site-nav');
  const backdrop = $('#nav-backdrop');
  const desktopNav = window.matchMedia('(min-width: 1180px)');
  const inertTargets = () => [$('#main'), $('#footer'), $('#dock'), $('.demo-chip'), $('.skip-link')].filter(Boolean);
  let menuOpen = false;

  function setMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    backdrop.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    html.classList.toggle('is-locked', open);
    inertTargets().forEach((el) => { el.inert = open; });
    if (open) { const first = $('a', nav); if (first) first.focus(); }
  }

  function initNav() {
    menuToggle.addEventListener('click', () => setMenu(!menuOpen));
    backdrop.addEventListener('click', () => { setMenu(false); menuToggle.focus(); });
    $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (!menuOpen) return;
      if (e.key === 'Escape') { setMenu(false); menuToggle.focus(); return; }
      if (e.key !== 'Tab') return;
      // Focus trap: the toggle plus every link in the panel
      const items = [menuToggle].concat($$('a, button', nav));
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    const closeOnDesktop = () => { if (desktopNav.matches) setMenu(false); };
    if (desktopNav.addEventListener) desktopNav.addEventListener('change', closeOnDesktop); else desktopNav.addListener(closeOnDesktop);

    // Sticky header state
    const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Active-section highlight
    const links = $$('.nav__list a');
    const sections = $$('main section[id]');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) => {
            if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      sections.forEach((s) => io.observe(s));
    }
  }

  /* ===================================================================
     3. REVEAL ON SCROLL + SAFETY SWEEP
     =================================================================== */
  function initReveal() {
    const items = $$('[data-reveal]');
    const show = (el) => {
      el.classList.add('is-in');
      // Once the entrance has finished, drop the hook so components' own hover transforms apply again
      setTimeout(() => el.removeAttribute('data-reveal'), 2400);
    };
    if (!('IntersectionObserver' in window) || reduceMotion.matches) { items.forEach(show); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));

    // Safety net 1: after any scroll pause, reveal everything already on screen
    let sweepTimer = 0;
    const sweep = (reach) => {
      const limit = window.innerHeight * reach;
      items.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < limit && r.bottom > -window.innerHeight) { show(el); io.unobserve(el); }
      });
    };
    window.addEventListener('scroll', () => { clearTimeout(sweepTimer); sweepTimer = setTimeout(() => sweep(1), 160); }, { passive: true });
    window.addEventListener('hashchange', () => setTimeout(() => sweep(1), 300));
    // Safety net 2: shortly after load, un-hide anything within a screen and a half of the top
    setTimeout(() => sweep(1.5), 3500);
    // Safety net 3: printing or reduced-motion changes reveal everything
    window.addEventListener('beforeprint', () => items.forEach(show));
  }

  /* ===================================================================
     4. HERO: load-in, live status chip, heart-rate readout
     =================================================================== */
  // Used by the hero chip and the schedule: the next class from `now` that still has room
  function nextOpenClass(week, now) {
    const t = now.getTime();
    for (let d = 0; d < week.length; d++) {
      const hit = week[d].classes.find((c) => c.start.getTime() > t && c.spotsLeft > 0);
      if (hit) return { cls: hit, isToday: d === 0 };
    }
    return null;
  }

  function initHero(week) {
    const hero = $('.hero');
    setTimeout(() => hero.classList.add('is-loaded'), 60);
    window.addEventListener('load', () => hero.classList.add('is-loaded'));

    const chip = $('#live-chip');
    const text = $('#live-text');
    const update = () => {
      const now = new Date();
      const status = studioStatus(now);
      const nxt = nextOpenClass(week, now);
      let msg = status.open ? '<strong>Studio is open.</strong> ' : '<strong>Studio is closed.</strong> ';
      if (nxt) {
        const n = nxt.cls.spotsLeft;
        const when = nxt.isToday ? 'the ' + fmtTime(nxt.cls.time) + ' class' : (nxt.cls.dayIndex === 1 ? 'tomorrow’s ' : DOW_LONG[nxt.cls.start.getDay()] + '’s ') + fmtTime(nxt.cls.time) + ' class';
        msg += n + (n === 1 ? ' spot' : ' spots') + ' left in ' + when + '.';
      } else {
        msg += 'Check the schedule for next week.';
      }
      text.innerHTML = msg;
      chip.classList.toggle('is-closed', !status.open);
    };
    update();
    setInterval(update, 60000);

    // Gentle heart-rate drift: a random walk between 126 and 158 bpm
    const bpm = $('#bpm-num');
    if (bpm && !reduceMotion.matches) {
      let v = 142;
      setInterval(() => { v = Math.max(126, Math.min(158, v + Math.round((Math.random() - 0.5) * 8))); bpm.textContent = v; }, 1300);
    }
  }

  /* ===================================================================
     5. MARQUEE (speed follows scroll velocity) + COUNT-UP STATS
     =================================================================== */
  function initMarquee() {
    const root = $('.marquee');
    const tracks = $$('[data-marquee]');
    if (!root || reduceMotion.matches || !tracks.length || !tracks[0].animate) return;

    const anims = tracks.map((track) => track.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
      { duration: 42000, iterations: Infinity, easing: 'linear', direction: Number(track.dataset.dir) < 0 ? 'reverse' : 'normal' }
    ));

    let rate = 1, target = 1, ticking = 0, lastY = window.scrollY, lastT = performance.now();
    const apply = () => {
      rate += (target - rate) * 0.18;
      target += (1 - target) * 0.08;
      if (Math.abs(rate - 1) < 0.02 && Math.abs(target - 1) < 0.02) { rate = target = 1; clearInterval(ticking); ticking = 0; }
      anims.forEach((a) => a.updatePlaybackRate(rate));
      root.classList.toggle('is-fast', rate > 3);
    };
    window.addEventListener('scroll', () => {
      const now = performance.now(), y = window.scrollY;
      const v = Math.abs(y - lastY) / Math.max(now - lastT, 1);   // px per ms
      lastY = y; lastT = now;
      target = Math.max(target, Math.min(1 + v * 3.2, 9));
      if (!ticking) ticking = setInterval(apply, 40);
    }, { passive: true });

    // Pause the bands while they are off screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => anims.forEach((a) => (e.isIntersecting ? a.play() : a.pause())));
      }).observe(root);
    }
  }

  function initCounters() {
    const nums = $$('[data-count]');
    const finalText = (el) => {
      const d = Number(el.dataset.decimals || 0);
      return Number(el.dataset.count).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    };
    nums.forEach((el) => { el.textContent = finalText(el); });   // final value is the baseline
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

    const run = (el) => {
      const end = Number(el.dataset.count), d = Number(el.dataset.decimals || 0), dur = 1700, t0 = performance.now();
      const fmt = (n) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
      el.textContent = fmt(0);
      // setInterval (not rAF) so the count always finishes even in a throttled background tab
      const id = setInterval(() => {
        const p = Math.min((performance.now() - t0) / dur, 1);
        el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
        if (p >= 1) { clearInterval(id); el.textContent = finalText(el); }
      }, 32);
      setTimeout(() => { clearInterval(id); el.textContent = finalText(el); }, dur + 600);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    nums.forEach((el) => io.observe(el));
  }

  /* ===================================================================
     6. PROGRAMS: expanding panels (desktop) / accordion (mobile)
     =================================================================== */
  function initPrograms() {
    const panels = $$('.disc__panel');
    const wide = window.matchMedia('(min-width: 900px)');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let hoverTimer = 0;

    const setActive = (panel, on) => {
      panel.classList.toggle('is-active', on);
      $('.disc__btn', panel).setAttribute('aria-expanded', String(on));
    };
    const activate = (panel) => panels.forEach((p) => setActive(p, p === panel));

    panels.forEach((panel) => {
      const btn = $('.disc__btn', panel);
      btn.addEventListener('click', () => {
        if (wide.matches) { activate(panel); return; }
        const open = !panel.classList.contains('is-active');   // phones: one open at a time, and it can be closed again
        panels.forEach((p) => setActive(p, p === panel && open));
      });
      btn.addEventListener('focus', () => { if (wide.matches) activate(panel); });
      panel.addEventListener('mouseenter', () => {
        if (!wide.matches || !canHover.matches) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => activate(panel), 90);
      });
      panel.addEventListener('mouseleave', () => clearTimeout(hoverTimer));
      btn.addEventListener('keydown', (e) => {
        const i = panels.indexOf(panel);
        let n = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % panels.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + panels.length) % panels.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = panels.length - 1;
        if (n < 0) return;
        e.preventDefault();
        $('.disc__btn', panels[n]).focus();
        if (!wide.matches) { panels.forEach((p, k) => setActive(p, k === n)); }
      });
    });

    $$('[data-go-disc]').forEach((b) => b.addEventListener('click', () => goToDiscipline(b.dataset.goDisc)));
  }

  /* ===================================================================
     7. FIND YOUR PLAN (quiz)
     =================================================================== */
  const quiz = { step: 0, answers: {} };
  let quizEls = null;

  function renderQuizStep(focus) {
    const q = QUIZ[quiz.step];
    const { legend, opts, next, back, bar, step, track } = quizEls;
    legend.textContent = q.q;
    opts.classList.remove('is-entering');
    opts.innerHTML = q.opts.map((o, i) =>
      '<label class="opt" style="--i:' + i + '"><input type="radio" name="' + q.id + '" value="' + o.v + '"' + (quiz.answers[q.id] === o.v ? ' checked' : '') + '>' +
      '<span class="opt__body"><svg class="ico opt__ico" aria-hidden="true"><use href="#' + o.icon + '"/></svg>' +
      '<span class="opt__text"><span class="opt__title">' + o.t + '</span><span class="opt__desc">' + o.d + '</span></span></span></label>'
    ).join('');
    void opts.offsetWidth;                           // restart the entrance animation
    if (!reduceMotion.matches) opts.classList.add('is-entering');
    bar.style.width = ((quiz.step + 1) / QUIZ.length * 100) + '%';
    track.setAttribute('aria-valuenow', String(quiz.step + 1));
    step.textContent = 'Question ' + (quiz.step + 1) + ' of ' + QUIZ.length;
    back.disabled = quiz.step === 0;
    next.disabled = !quiz.answers[q.id];
    next.firstChild.textContent = quiz.step === QUIZ.length - 1 ? 'Show my plan ' : 'Next ';
    if (focus) legend.focus({ preventScroll: true });
  }

  function recommendPlan(a) {
    const budgetIdx = { low: 0, mid: 1, high: 2 }[a.budget];
    const daysIdx = { '1-2': 0, '3-4': 1, '5+': 2 }[a.days];
    const idx = Math.min(budgetIdx, daysIdx);
    const goalNote = {
      strength: 'Coached barbell blocks keep your lifts progressing.',
      burn: 'Intervals and rides build stamina fastest when you can mix them freely.',
      move: 'Mobility and recovery sessions are where this plan pays you back.',
      fight: 'Boxing technique sticks when you train it more than once a week.'
    }[a.goal];
    const daysNote = [
      'Eight classes a month covers one to two sessions a week, plus the floor whenever you want it.',
      'Unlimited classes comfortably cover three to four sessions a week.',
      'Five or more days a week needs unlimited classes, and a monthly 1:1 keeps the plan honest.'
    ][idx];
    const capped = daysIdx > budgetIdx ? ' It fits your budget, and you can upgrade the day you want more classes.' : '';
    return { plan: PLANS[idx], why: daysNote + capped + ' ' + goalNote };
  }

  function showQuizResult() {
    const { form, progress, result } = quizEls;
    const a = quiz.answers;
    const rec = recommendPlan(a);
    const picks = QUIZ_GOAL_CLASSES[a.goal];
    const freq = QUIZ_FREQ[a.days];
    const rows = picks.map((id, i) => {
      const d = DISCIPLINES[id];
      const lead = a.exp === 'new' ? 'Start with ' + d.starter : a.exp === 'some' ? 'Try ' + d.starter + ', then ' + d.advanced : 'Go straight to ' + d.advanced;
      const perWeek = freq[i] ? freq[i] + (freq[i] === 1 ? ' class' : ' classes') + ' a week' : 'whenever you want a change';
      return '<div class="qr__row"><svg class="ico" aria-hidden="true"><use href="#' + d.icon + '"/></svg><strong>' + d.label + '</strong><span>' + lead + ', ' + perWeek + '.</span></div>';
    }).join('');
    result.innerHTML =
      '<div class="qr__plan"><p class="qr__kicker">Your best fit</p>' +
      '<h3 class="qr__name" id="qr-name" tabindex="-1">' + rec.plan.name + '</h3>' +
      '<p class="qr__price">' + money(rec.plan.monthly) + ' a month, or ' + money(rec.plan.annual) + ' paid yearly</p>' +
      '<p class="qr__why">' + rec.why + '</p></div>' +
      '<div class="qr__classes"><h4 class="qr__h">Book these first</h4>' + rows + '</div>' +
      '<div class="qr__actions"><button class="btn btn--volt" type="button" id="qr-start">Start free week</button>' +
      '<button class="btn btn--line" type="button" id="qr-browse">See these classes</button>' +
      '<button class="btn btn--line" type="button" id="qr-retake">Retake the quiz</button></div>';
    form.hidden = true; progress.hidden = true; result.hidden = false;
    $('#qr-name').focus({ preventScroll: true });
    $('#qr-start').addEventListener('click', () => prefillSignup({ plan: rec.plan.id, goal: a.goal, note: 'From your plan finder: ' + rec.plan.name + ' and "' + GOAL_LABELS[a.goal] + '".' }));
    $('#qr-browse').addEventListener('click', () => goToDiscipline(picks[0]));
    $('#qr-retake').addEventListener('click', () => {
      quiz.step = 0; quiz.answers = {};
      result.hidden = true; form.hidden = false; progress.hidden = false;
      renderQuizStep(true);
    });
  }

  function initQuiz() {
    quizEls = {
      form: $('#quiz-form'), progress: $('#quiz-progress'), result: $('#quiz-result'), legend: $('#quiz-legend'),
      opts: $('#quiz-opts'), next: $('#quiz-next'), back: $('#quiz-back'), bar: $('#quiz-bar'), step: $('#quiz-step'),
      track: $('.quiz__bar')
    };
    renderQuizStep(false);
    quizEls.opts.addEventListener('change', (e) => {
      if (e.target.name) { quiz.answers[e.target.name] = e.target.value; quizEls.next.disabled = false; }
    });
    quizEls.back.addEventListener('click', () => { if (quiz.step > 0) { quiz.step--; renderQuizStep(true); } });
    quizEls.form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!quiz.answers[QUIZ[quiz.step].id]) return;
      if (quiz.step < QUIZ.length - 1) { quiz.step++; renderQuizStep(true); } else showQuizResult();
    });
  }

  /* ===================================================================
     8. SCHEDULE: data, filters, list
     =================================================================== */
  let bookings = [];
  const sched = { day: 0, disc: 'all', coach: 'all' };
  let week = [];
  let els = {};

  function buildWeek() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const out = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(today); date.setDate(today.getDate() + i);
      const tpl = TIMETABLE[(date.getDay() + 6) % 7];            // Monday-first table
      const classes = tpl.map((c) => {
        const p = c.time.split(':');
        const start = new Date(date); start.setHours(Number(p[0]), Number(p[1]), 0, 0);
        const id = dateKey(date) + '-' + c.time.replace(':', '') + '-' + c.disc;
        const taken = Math.min(c.cap, Math.round(c.cap * (0.4 + hash01(id) * 0.7)));
        return Object.assign({}, c, { id, date, start, dayIndex: i, spotsLeft: c.cap - taken });
      });
      out.push({ date, classes });
    }
    return out;
  }

  const findClass = (id) => { for (const d of week) { const c = d.classes.find((x) => x.id === id); if (c) return c; } return null; };
  const bookingFor = (id) => bookings.find((b) => b.classId === id);

  function renderDayTabs() {
    els.tabs.innerHTML = week.map((d, i) =>
      '<button class="daytab" type="button" role="tab" id="day-tab-' + i + '" aria-selected="' + (i === sched.day) + '" aria-controls="day-panel" tabindex="' + (i === sched.day ? 0 : -1) + '" data-day="' + i + '">' +
      '<span class="daytab__dow">' + DOW_SHORT[d.date.getDay()] + '</span><span class="daytab__num">' + d.date.getDate() + '</span>' +
      (i === 0 ? '<span class="daytab__today">Today</span>' : '<span class="daytab__today">' + MON_SHORT[d.date.getMonth()] + '</span>') + '</button>'
    ).join('');
    els.panel.setAttribute('aria-labelledby', 'day-tab-' + sched.day);
  }

  function renderChips() {
    const mk = (group, key, items) => {
      els[group].innerHTML = items.map(([val, label]) =>
        '<button class="chip-btn" type="button" aria-pressed="' + (sched[key] === val) + '" data-' + key + '="' + val + '">' + label + '</button>'
      ).join('');
    };
    mk('discChips', 'disc', [['all', 'All classes']].concat(Object.keys(DISCIPLINES).map((k) => [k, DISCIPLINES[k].label])));
    mk('coachChips', 'coach', [['all', 'All coaches']].concat(Object.keys(COACHES).map((k) => [k, COACHES[k].name])));
  }

  const bolts = (n) => '<span class="cls__bolts bolts" role="img" aria-label="Intensity ' + n + ' of 5">' +
    [1, 2, 3, 4, 5].map((i) => '<svg class="ico' + (i <= n ? ' on' : '') + '" aria-hidden="true"><use href="#i-bolt"/></svg>').join('') + '</span>';

  function classRow(c, i, now) {
    const past = c.start.getTime() <= now;
    const b = bookingFor(c.id);
    const full = c.spotsLeft === 0;
    const left = b && !b.waitlist ? Math.max(0, c.spotsLeft - 1) : c.spotsLeft;
    const spots = full ? '<span class="cls__spots spots spots--full">Full, waitlist open</span>'
      : left <= 3 ? '<span class="cls__spots spots spots--low">Last ' + left + (left === 1 ? ' spot' : ' spots') + '</span>'
      : '<span class="cls__spots spots">' + left + ' spots left</span>';
    const label = ' <span class="sr-only">' + c.name + ' at ' + fmtTime(c.time) + '</span>';
    let btn;
    if (past) btn = '<button class="btn btn--sm btn--line" type="button" disabled data-act-id="' + c.id + '">Started' + label + '</button>';
    else if (b) btn = '<button class="btn btn--sm cls__booked" type="button" data-mine data-act-id="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>' + (b.waitlist ? 'Waitlisted' : 'Booked') + label + '</button>';
    else if (full) btn = '<button class="btn btn--sm btn--line" type="button" data-book="' + c.id + '" data-act-id="' + c.id + '">Join waitlist' + label + '</button>';
    else btn = '<button class="btn btn--sm btn--volt" type="button" data-book="' + c.id + '" data-act-id="' + c.id + '">Book' + label + '</button>';
    return '<li class="cls' + (past ? ' is-past' : '') + '" style="--i:' + i + '">' +
      '<div class="cls__time"><span class="cls__clock">' + fmtTime(c.time) + '</span><span class="cls__dur">' + c.mins + ' min</span></div>' +
      '<div class="cls__main"><p class="cls__name">' + c.name + '</p><p class="cls__sub"><span class="cls__tag">' + DISCIPLINES[c.disc].label + '</span><span>with ' + COACHES[c.coach].name + '</span></p></div>' +
      '<div class="cls__meta">' + bolts(c.bolts) + spots + '</div>' +
      '<div class="cls__act">' + btn + '</div></li>';
  }

  function renderList(animate) {
    const now = Date.now();
    const day = week[sched.day];
    const list = day.classes.filter((c) => (sched.disc === 'all' || c.disc === sched.disc) && (sched.coach === 'all' || c.coach === sched.coach));
    const filtered = sched.disc !== 'all' || sched.coach !== 'all';
    const when = DOW_LONG[day.date.getDay()] + ', ' + day.date.getDate() + ' ' + MON_SHORT[day.date.getMonth()];
    els.list.classList.remove('is-entering');

    if (!list.length) {
      // Offer the next day that does have a match
      let jump = -1;
      for (let k = 1; k < week.length; k++) {
        const idx = (sched.day + k) % week.length;
        if (week[idx].classes.some((c) => (sched.disc === 'all' || c.disc === sched.disc) && (sched.coach === 'all' || c.coach === sched.coach))) { jump = idx; break; }
      }
      els.list.innerHTML = '<li class="empty"><p><strong>No matching classes on ' + when + '.</strong></p>' +
        (jump > -1 ? '<button class="btn btn--sm btn--ink" type="button" data-jump="' + jump + '">Jump to ' + DOW_LONG[week[jump].date.getDay()] + '</button>' : '') +
        (filtered ? '<button class="btn btn--sm btn--line" type="button" data-clear>Clear filters</button>' : '') + '</li>';
      els.count.textContent = 'No classes match on ' + when + '.';
      return;
    }
    els.list.innerHTML = list.map((c, i) => classRow(c, i, now)).join('');
    els.count.textContent = list.length + (list.length === 1 ? ' class' : ' classes') + ' on ' + when + (filtered ? ' matching your filters' : '') + '.';
    if (animate && !reduceMotion.matches) { void els.list.offsetWidth; els.list.classList.add('is-entering'); }
  }

  function setDay(i, focusTab) {
    sched.day = i;
    renderDayTabs();
    renderList(true);
    if (focusTab) $('#day-tab-' + i).focus();
  }

  function refreshSchedule() {
    renderChips();
    renderDayTabs();
    renderList(true);
  }

  function initSchedule() {
    els = { tabs: $('#day-tabs'), panel: $('#day-panel'), list: $('#class-list'), count: $('#sched-count'), discChips: $('#disc-chips'), coachChips: $('#coach-chips') };
    week = buildWeek();
    refreshSchedule();

    els.tabs.addEventListener('click', (e) => { const t = e.target.closest('[data-day]'); if (t) setDay(Number(t.dataset.day), false); });
    els.tabs.addEventListener('keydown', (e) => {
      let n = sched.day;
      if (e.key === 'ArrowRight') n = (n + 1) % 7;
      else if (e.key === 'ArrowLeft') n = (n + 6) % 7;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = 6;
      else return;
      e.preventDefault();
      setDay(n, true);
    });
    els.discChips.addEventListener('click', (e) => { const t = e.target.closest('[data-disc]'); if (t) { sched.disc = t.dataset.disc; renderChips(); renderList(true); } });
    els.coachChips.addEventListener('click', (e) => { const t = e.target.closest('[data-coach]'); if (t) { sched.coach = t.dataset.coach; renderChips(); renderList(true); } });
    els.list.addEventListener('click', (e) => {
      const book = e.target.closest('[data-book]');
      if (book) { openBooking(book.dataset.book, book); return; }
      const mine = e.target.closest('[data-mine]');
      if (mine) { openMyBookings(mine); return; }
      const jump = e.target.closest('[data-jump]');
      if (jump) { setDay(Number(jump.dataset.jump), false); return; }
      if (e.target.closest('[data-clear]')) { sched.disc = 'all'; sched.coach = 'all'; renderChips(); renderList(true); }
    });
  }

  // Entry points from other sections: set filters, jump to the first matching day, scroll
  function focusSchedule(filters) {
    sched.disc = filters.disc || 'all';
    sched.coach = filters.coach || 'all';
    const now = Date.now();
    let target = week.findIndex((d) => d.classes.some((c) => c.start.getTime() > now &&
      (sched.disc === 'all' || c.disc === sched.disc) && (sched.coach === 'all' || c.coach === sched.coach)));
    if (target < 0) target = 0;
    sched.day = target;
    refreshSchedule();
    scrollToEl($('#schedule'));
    setTimeout(() => els.panel.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 700);
  }
  function goToDiscipline(id) { focusSchedule({ disc: id }); }
  function goToCoach(id) { focusSchedule({ coach: id }); }

  /* ===================================================================
     9. BOOKING + MY BOOKINGS DIALOGS
     =================================================================== */
  const dlgBook = $('#book-dialog');
  const dlgMine = $('#bookings-dialog');
  let current = null;      // class being booked
  let lastBooking = null;  // booking just confirmed (for the .ics button)

  function openDialog(dlg, opener) {
    const key = opener && opener.dataset ? opener.dataset.actId : null;
    dlg.restoreFocus = () => {
      const target = (key && $('[data-act-id="' + key + '"]')) || (opener && document.contains(opener) ? opener : null);
      if (target && !target.disabled) target.focus({ preventScroll: true });
    };
    dlg.showModal();
    html.classList.add('is-locked');
  }
  function wireDialog(dlg) {
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });           // backdrop click
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('close', () => {
      if (!$('dialog[open]')) html.classList.remove('is-locked');
      if (dlg.restoreFocus) { dlg.restoreFocus(); dlg.restoreFocus = null; }
    });
  }

  function saveBookings() { store.set(STORAGE_KEY, bookings); updateBookingCount(); }
  function updateBookingCount() {
    const n = bookings.length;
    $('#bookings-count').textContent = n;
    $('#dock-count').textContent = n;
    $('#my-bookings-btn').setAttribute('aria-label', 'My bookings, ' + n);
    $('#dock-bookings').setAttribute('aria-label', 'My bookings, ' + n);
  }

  function setField(input, msg) {
    const err = $('#' + input.id + '-err');
    const field = input.closest('.field');
    if (err) err.textContent = msg || '';
    field.classList.toggle('has-error', Boolean(msg));
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  }
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const digits = (v) => v.replace(/\D/g, '');

  function summaryHTML(c) {
    const d = DISCIPLINES[c.disc];
    return '<strong>' + c.name + '</strong><span>' + dayLabel(c.date) + ' at ' + fmtTime(c.time) + ', ' + c.mins + ' min</span><span>With ' + COACHES[c.coach].name + ', ' + d.room + '</span>';
  }

  function openBooking(id, opener) {
    const c = findClass(id);
    if (!c) return;
    current = c;
    const waitlist = c.spotsLeft === 0;
    $('#book-title').textContent = waitlist ? 'Join the waitlist' : 'Book your spot';
    $('#book-summary').innerHTML = summaryHTML(c);
    $('#book-submit').textContent = waitlist ? 'Join waitlist' : 'Confirm booking';
    $('#book-form-view').hidden = false;
    $('#book-done-view').hidden = true;
    const profile = store.get(PROFILE_KEY, {});
    $('#b-name').value = profile.name || ''; $('#b-email').value = profile.email || ''; $('#b-phone').value = profile.phone || '';
    ['#b-name', '#b-email', '#b-phone'].forEach((s) => setField($(s), ''));
    openDialog(dlgBook, opener);
  }

  function initBooking() {
    wireDialog(dlgBook);
    wireDialog(dlgMine);
    $('#book-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#b-name'), email = $('#b-email'), phone = $('#b-phone');
      const ok = [
        setField(name, name.value.trim().length < 2 ? 'Enter your full name.' : ''),
        setField(email, validEmail(email.value.trim()) ? '' : 'Enter an email like name@example.com.'),
        setField(phone, digits(phone.value).length >= 7 ? '' : 'Enter a mobile number with at least 7 digits.')
      ];
      if (ok.includes(false)) { [name, email, phone].find((i) => i.getAttribute('aria-invalid')).focus(); return; }

      // FRONT-END ONLY: replace this block with a fetch() to your booking API, then show the same confirmation on success.
      const waitlist = current.spotsLeft === 0;
      const existing = bookingFor(current.id);
      if (existing) { dlgBook.close(); openMyBookings(); return; }
      const booking = {
        ref: (waitlist ? 'WL-' : 'TRQ-') + randomCode(5), classId: current.id, waitlist,
        name: name.value.trim(), email: email.value.trim(), phone: phone.value.trim(),
        title: current.name, coach: COACHES[current.coach].name, room: DISCIPLINES[current.disc].room,
        start: dateKey(current.date) + 'T' + current.time, mins: current.mins
      };
      bookings.push(booking);
      saveBookings();
      store.set(PROFILE_KEY, { name: booking.name, email: booking.email, phone: booking.phone });
      lastBooking = booking;
      renderList(false);

      $('#book-title').textContent = waitlist ? 'You are on the waitlist' : 'You are booked';
      $('#book-done-summary').innerHTML = summaryHTML(current);
      $('#book-ref').textContent = booking.ref;
      $('#book-note').textContent = waitlist
        ? 'We will text ' + booking.phone + ' if a spot opens. Waitlist places are released two hours before class.'
        : 'Arrive ten minutes early. Free cancellation up to four hours before class from the My bookings list.';
      $('#book-form-view').hidden = true;
      $('#book-done-view').hidden = false;
      const title = $('#book-title'); title.tabIndex = -1; title.focus();
    });
    $('#book-ics').addEventListener('click', () => lastBooking && downloadIcs(lastBooking));

    $('#my-bookings-btn').addEventListener('click', (e) => openMyBookings(e.currentTarget));
    $('#dock-bookings').addEventListener('click', (e) => openMyBookings(e.currentTarget));
    $('#mybook-list').addEventListener('click', (e) => {
      const ics = e.target.closest('[data-ics]');
      const cancel = e.target.closest('[data-cancel]');
      if (ics) { const b = bookings.find((x) => x.ref === ics.dataset.ics); if (b) downloadIcs(b); }
      if (cancel) {
        bookings = bookings.filter((x) => x.ref !== cancel.dataset.cancel);
        saveBookings(); renderList(false); renderMyBookings();
        const next = $('#mybook-list button') || $('#bookings-title');
        if (next.tagName === 'H2') next.tabIndex = -1;
        next.focus();
      }
    });
  }

  function renderMyBookings() {
    const list = $('#mybook-list');
    const sorted = bookings.slice().sort((a, b) => a.start.localeCompare(b.start));
    $('#mybook-empty').hidden = sorted.length > 0;
    list.innerHTML = sorted.map((b) => {
      const d = new Date(b.start + ':00');
      return '<li><div><span class="mybook__name">' + b.title + '</span>' + (b.waitlist ? '<span class="mybook__badge">Waitlist</span>' : '') +
        '<p class="mybook__when">' + dayLabel(d) + ' at ' + fmtMinutes(d.getHours() * 60 + d.getMinutes()) + ' with ' + b.coach + '. Ref ' + b.ref + '</p></div>' +
        '<div class="mybook__btns"><button class="btn btn--sm btn--line" type="button" data-ics="' + b.ref + '">Add to calendar</button>' +
        '<button class="btn btn--sm btn--line" type="button" data-cancel="' + b.ref + '">' + (b.waitlist ? 'Leave waitlist' : 'Cancel booking') + '</button></div></li>';
    }).join('');
  }
  function openMyBookings(opener) {
    renderMyBookings();
    if (dlgBook.open) dlgBook.close();
    openDialog(dlgMine, opener && opener.nodeType ? opener : null);
  }

  /* Build and download an .ics calendar file (floating local time, no network) */
  function downloadIcs(b) {
    const s = new Date(b.start + ':00');
    const e = new Date(s.getTime() + b.mins * 60000);
    const fmt = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
    const esc = (t) => String(t).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Torque Athletic Club//Class booking//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + b.ref + '@torque.example', 'DTSTAMP:' + stamp, 'DTSTART:' + fmt(s), 'DTEND:' + fmt(e),
      'SUMMARY:' + esc(b.title + ' at Torque'), 'LOCATION:' + esc(b.room + ', ' + STUDIO_ADDRESS),
      'DESCRIPTION:' + esc('Coach: ' + b.coach + '. Reference ' + b.ref + (b.waitlist ? '. Waitlist: we will text you if a spot opens.' : '. Arrive ten minutes early.')),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'torque-' + b.ref.toLowerCase() + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function loadBookings() {
    const saved = store.get(STORAGE_KEY, []);
    const cutoff = Date.now();
    bookings = Array.isArray(saved) ? saved.filter((b) => b && b.ref && new Date(b.start + ':00').getTime() + (b.mins || 60) * 60000 > cutoff) : [];
    store.set(STORAGE_KEY, bookings);
    updateBookingCount();
  }

  /* ===================================================================
     10. PLANS: billing toggle, price swap, comparison table
     =================================================================== */
  let annual = false;

  function renderPlans() {
    const grid = $('#plans-grid');
    const maxSave = Math.max.apply(null, PLANS.map((p) => Math.round((1 - p.annual / p.monthly) * 100)));
    $('#save-tag').textContent = 'Save up to ' + maxSave + '%';
    grid.innerHTML = PLANS.map((p, i) =>
      '<article class="plan-card' + (p.highlight ? ' plan-card--hl' : '') + '" data-reveal="up" style="--i:' + i + '">' +
      (p.highlight ? '<span class="plan-card__badge">Most picked</span>' : '') +
      '<h3 class="plan-card__name">' + p.name + '</h3>' +
      '<p class="plan-card__tag">' + p.tag + '</p>' +
      '<p class="price"><span class="price__cur">' + CURRENCY + '</span><span class="price__mask"><span class="price__num" data-plan="' + p.id + '">' + p.monthly + '</span></span><span class="price__per">per month</span></p>' +
      '<p class="plan-card__bill" data-bill="' + p.id + '">Billed monthly. Cancel any time.</p>' +
      '<p class="plan-card__save" data-save="' + p.id + '"></p>' +
      '<ul class="perks-list">' + p.perks.map((t) => '<li><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg><span>' + t + '</span></li>').join('') + '</ul>' +
      '<button class="btn btn--volt" type="button" data-plan-cta="' + p.id + '">Start free week</button></article>'
    ).join('');
  }

  function setBilling(next, instant) {
    annual = next;
    const sw = $('#billing-switch');
    sw.setAttribute('aria-checked', String(annual));
    PLANS.forEach((p) => {
      const num = $('[data-plan="' + p.id + '"]');
      const value = annual ? p.annual : p.monthly;
      const pct = Math.round((1 - p.annual / p.monthly) * 100);
      const commit = () => { num.textContent = value; };
      if (instant || reduceMotion.matches) commit();
      else {
        num.classList.add('is-out');
        setTimeout(() => {
          commit();
          num.classList.remove('is-out');
          num.classList.add('is-pre');
          void num.offsetWidth;
          num.classList.remove('is-pre');
        }, 230);
      }
      $('[data-bill="' + p.id + '"]').textContent = annual ? money(p.annual * 12) + ' billed once a year.' : 'Billed monthly. Cancel any time.';
      $('[data-save="' + p.id + '"]').innerHTML = annual ? '<span>Save ' + pct + '%</span>' : '';
    });
  }

  function initPlans() {
    renderPlans();
    setBilling(false, true);
    $('#billing-switch').addEventListener('click', () => setBilling(!annual));
    $('#bill-m-label').addEventListener('click', () => setBilling(false));
    $('#bill-a-label').addEventListener('click', () => setBilling(true));
    $('#plans-grid').addEventListener('click', (e) => {
      const cta = e.target.closest('[data-plan-cta]');
      if (cta) prefillSignup({ plan: cta.dataset.planCta, note: 'Plan selected: ' + PLANS.find((p) => p.id === cta.dataset.planCta).name + '. Change it below if you like.' });
    });

    const table = $('#compare-table'), more = $('#compare-more');
    more.addEventListener('click', () => {
      const open = table.classList.toggle('is-open');
      more.setAttribute('aria-expanded', String(open));
      $('span', more).textContent = open ? 'Show fewer features' : 'Show all features';
      $('use', more).setAttribute('href', open ? '#i-minus' : '#i-plus');
    });
  }

  /* ===================================================================
     11. COACHES
     =================================================================== */
  function initCoaches() {
    $$('[data-coach].coach__book').forEach((b) => b.addEventListener('click', () => goToCoach(b.dataset.coach)));
  }

  /* ===================================================================
     12. RESULTS: before / after slider
     =================================================================== */
  function initResults() {
    const ba = $('#ba'), range = $('#ba-range');
    const setPos = () => {
      const v = Number(range.value);
      ba.style.setProperty('--pos', v + '%');
      range.setAttribute('aria-valuetext', (100 - v) + ' percent of week 12 showing');
    };
    range.addEventListener('input', setPos);
    setPos();

    const wrap = $('#members');
    wrap.innerHTML = MEMBERS.map((m, i) => '<button class="chip-btn" type="button" aria-pressed="' + (i === 0) + '" data-member="' + m.id + '">' + m.name + '</button>').join('');
    const apply = (id) => {
      const m = MEMBERS.find((x) => x.id === id);
      $$('[data-member]', wrap).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.member === id)));
      $('#member-quote').textContent = '“' + m.quote + '”';
      $('#member-stats').innerHTML = m.stats.map((s) => '<li class="rs"><span class="rs__num">' + s[0] + '</span><span class="rs__label">' + s[1] + '</span></li>').join('');
      $('#ba-fig-before').style.setProperty('--w', m.bw);
      $('#ba-fig-after').style.setProperty('--w', m.aw);
    };
    wrap.addEventListener('click', (e) => { const b = e.target.closest('[data-member]'); if (b) apply(b.dataset.member); });
    apply(MEMBERS[0].id);
  }

  /* ===================================================================
     13. FLOOR PLAN HOTSPOTS
     =================================================================== */
  function initFloorPlan() {
    const stage = $('#plan-stage'), tip = $('#plan-tip');
    const hots = $$('.hot', stage);
    let pinned = null, shown = null;

    const hide = () => {
      tip.hidden = true; shown = null;
      hots.forEach((h) => h.setAttribute('aria-expanded', 'false'));
      $$('.zone', stage).forEach((z) => z.classList.remove('is-lit'));
    };
    const show = (hot) => {
      const z = FLOOR_ZONES[hot.dataset.hot];
      tip.innerHTML = '<strong></strong><span></span>';
      tip.firstChild.textContent = z.title;
      tip.lastChild.textContent = z.text;
      tip.hidden = false;
      hots.forEach((h) => h.setAttribute('aria-expanded', String(h === hot)));
      $$('.zone', stage).forEach((el) => el.classList.toggle('is-lit', el.dataset.zone === hot.dataset.hot));
      // Position beside the hotspot, kept inside the stage
      const w = tip.offsetWidth, h = tip.offsetHeight, x = hot.offsetLeft, y = hot.offsetTop;
      const left = Math.max(8, Math.min(x - w / 2, stage.clientWidth - w - 8));
      let top = y + 30;
      if (top + h > stage.clientHeight - 8) top = y - 30 - h;
      tip.style.left = left + 'px';
      tip.style.top = Math.max(8, top) + 'px';
      shown = hot;
    };

    hots.forEach((hot) => {
      hot.addEventListener('mouseenter', () => { if (!pinned) show(hot); });
      hot.addEventListener('mouseleave', () => { if (!pinned) hide(); });
      hot.addEventListener('focus', () => { if (!pinned) show(hot); });
      hot.addEventListener('blur', () => { if (!pinned) hide(); });
      hot.addEventListener('click', () => {
        if (pinned === hot) { pinned = null; hide(); return; }
        pinned = hot; show(hot);
      });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown) { pinned = null; hide(); } });
    document.addEventListener('click', (e) => { if (pinned && !e.target.closest('.hot') && !e.target.closest('.plan__tip')) { pinned = null; hide(); } });
  }

  /* ===================================================================
     14. TESTIMONIALS CAROUSEL
     =================================================================== */
  function initCarousel() {
    const track = $('#car-track'), dotsWrap = $('#car-dots');
    const slides = $$('.slide', track);
    dotsWrap.innerHTML = slides.map((s, i) => '<button class="car__dot" type="button" aria-label="Show review ' + (i + 1) + ' of ' + slides.length + '" data-i="' + i + '"><span></span></button>').join('');
    const dots = $$('.car__dot', dotsWrap);

    const index = () => {
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) return slides.length - 1;
      let best = 0, dist = Infinity;
      slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft - track.offsetLeft - track.scrollLeft); if (d < dist) { dist = d; best = i; } });
      return best;
    };
    const mark = () => { const i = index(); dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); };
    const goTo = (i) => {
      const n = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[n].offsetLeft - track.offsetLeft - 4, behavior: scrollBehavior() });
    };
    track.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    $('#car-prev').addEventListener('click', () => goTo(index() - 1));
    $('#car-next').addEventListener('click', () => goTo(index() + 1));
    dotsWrap.addEventListener('click', (e) => { const d = e.target.closest('[data-i]'); if (d) goTo(Number(d.dataset.i)); });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index() + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index() - 1); }
    });
    mark();
  }

  /* ===================================================================
     15. FREE WEEK SIGN UP
     =================================================================== */
  function prefillSignup(opts) {
    const plan = $('#j-plan'), goal = $('#j-goal'), note = $('#prefill-note');
    if (opts.plan) plan.value = opts.plan;
    if (opts.goal) goal.value = opts.goal;
    if (opts.note) { note.textContent = opts.note; note.hidden = false; }
    resetSignup();
    scrollToEl($('#join'));
    setTimeout(() => $('#j-name').focus({ preventScroll: true }), reduceMotion.matches ? 0 : 800);
  }

  function resetSignup() {
    $('#join-form').hidden = false;
    $('#pass-wrap').hidden = true;
  }

  function initSignup() {
    const form = $('#join-form');
    const plan = $('#j-plan');
    plan.innerHTML = '<option value="">Not sure yet</option>' + PLANS.map((p) => '<option value="' + p.id + '">' + p.name + ', ' + money(p.monthly) + ' a month</option>').join('');

    const start = $('#j-start');
    const today = new Date();
    const max = new Date(today); max.setDate(today.getDate() + 60);
    start.min = dateKey(today); start.max = dateKey(max); start.value = dateKey(today);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#j-name'), email = $('#j-email'), phone = $('#j-phone'), goal = $('#j-goal'), consent = $('#j-consent');
      const results = [
        setField(name, name.value.trim().length < 2 ? 'Enter your full name.' : ''),
        setField(email, validEmail(email.value.trim()) ? '' : 'Enter an email like name@example.com.'),
        setField(phone, phone.value.trim() && digits(phone.value).length < 7 ? 'Use at least 7 digits, or leave this blank.' : ''),
        setField(goal, goal.value ? '' : 'Choose your main goal.'),
        setField(start, start.value && start.value >= start.min && start.value <= start.max ? '' : 'Pick a day in the next 60 days.'),
        setField(consent, consent.checked ? '' : 'Tick the box so we can send your pass.')
      ];
      if (results.includes(false)) { [name, email, phone, goal, start, consent].find((i) => i.getAttribute('aria-invalid')).focus(); return; }

      // FRONT-END ONLY: send the form values to your CRM or email endpoint here (fetch POST), then show the pass on success.
      const first = new Date(start.value + 'T00:00:00');
      const last = new Date(first); last.setDate(first.getDate() + 6);
      const code = 'FW-' + randomCode(6);
      $('#pass-name').textContent = name.value.trim();
      $('#pass-dates').textContent = dayLabel(first) + ' to ' + dayLabel(last);
      $('#pass-plan').textContent = plan.value ? PLANS.find((p) => p.id === plan.value).name + ' access' : 'Club access';
      $('#pass-code').textContent = code;
      $('#pass-sub').textContent = 'We sent your pass to ' + email.value.trim() + '. Show it at the front desk on ' + dayLabel(first) + '.';
      drawBarcode($('#pass-bars'), code);
      form.hidden = true;
      $('#pass-wrap').hidden = false;
      const title = $('#pass-title'); title.focus();
    });
    $('#pass-reset').addEventListener('click', () => {
      form.reset();
      start.value = dateKey(new Date());
      $$('.field', form).forEach((f) => { f.classList.remove('has-error'); const i = $('input, select', f); if (i) i.removeAttribute('aria-invalid'); const er = $('.field__err', f); if (er) er.textContent = ''; });
      $('#prefill-note').hidden = true;
      resetSignup();
      $('#j-name').focus();
    });
  }

  // Decorative barcode drawn from the pass code so every ticket looks different
  function drawBarcode(svg, code) {
    let x = 0, out = '';
    for (let i = 0; x < 118; i++) {
      const w = 1 + Math.floor(hash01(code + i) * 4);
      if (i % 2 === 0) out += '<rect x="' + x + '" y="0" width="' + w + '" height="56"/>';
      x += w;
    }
    svg.innerHTML = out;
  }

  /* ===================================================================
     16. FAQ ACCORDION
     =================================================================== */
  function initFaq() {
    const qs = $$('.faq__q');
    qs.forEach((q, i) => {
      q.addEventListener('click', () => {
        const open = q.getAttribute('aria-expanded') !== 'true';
        q.setAttribute('aria-expanded', String(open));
        $('#' + q.getAttribute('aria-controls')).classList.toggle('is-open', open);
      });
      q.addEventListener('keydown', (e) => {
        let n = -1;
        if (e.key === 'ArrowDown') n = (i + 1) % qs.length;
        else if (e.key === 'ArrowUp') n = (i - 1 + qs.length) % qs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = qs.length - 1;
        if (n > -1) { e.preventDefault(); qs[n].focus(); }
      });
    });
  }

  /* ===================================================================
     17. VISIT: today's hours + live open/closed
     =================================================================== */
  function initVisit() {
    const chip = $('#open-chip'), text = $('#open-text');
    const paint = () => {
      const now = new Date(), s = studioStatus(now);
      text.textContent = s.text;
      chip.classList.toggle('is-closed', !s.open);
      $$('#hours-body tr').forEach((tr) => {
        const today = Number(tr.dataset.day) === now.getDay();
        tr.classList.toggle('is-today', today);
        const th = $('th', tr), tag = $('.today-tag', th);
        if (today && !tag) th.insertAdjacentHTML('beforeend', '<span class="today-tag">Today</span>');
        if (!today && tag) tag.remove();
      });
    };
    paint();
    setInterval(paint, 60000);
  }

  /* ===================================================================
     18. MOBILE DOCK: hides while the sign-up section is on screen
     =================================================================== */
  function initDock() {
    const dock = $('#dock'), join = $('#join');
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver((entries) => entries.forEach((e) => dock.classList.toggle('is-hidden', e.isIntersecting)), { threshold: 0.25 }).observe(join);
  }

  /* ===================================================================
     19. INIT
     =================================================================== */
  function init() {
    loadBookings();
    initNav();
    initPlans();               // renders cards that carry data-reveal, so it must run before initReveal
    initReveal();
    initSchedule();            // builds `week`
    initHero(week);
    initMarquee();
    initCounters();
    initPrograms();
    initQuiz();
    initBooking();
    initCoaches();
    initResults();
    initFloorPlan();
    initCarousel();
    initSignup();
    initFaq();
    initVisit();
    initDock();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
