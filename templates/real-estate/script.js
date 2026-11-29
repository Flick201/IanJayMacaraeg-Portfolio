/* =========================================================================
   Meridian Row Residential: behaviour
   -------------------------------------------------------------------------
   Requires listings.js (CURRENCY, LOCALE, AREAS, LISTINGS, AGENTS).
   Sections
   1.  Utilities
   2.  SVG art generators (houses, interiors, floor plans, portraits)
   3.  Layers (off-canvas nav, drawer, modals) with focus trap
   4.  Header, active section, reveal-on-scroll, count-up
   5.  Saved homes
   6.  Listings: filters, cards, FLIP reflow, view toggle
   7.  Hero search panel
   8.  Property detail modal (gallery, mortgage calculator, viewing form)
   9.  Neighbourhood map
   10. Tabs (how it works)
   11. Home valuation
   12. Agents and agent message modal
   13. Testimonials carousel
   14. FAQ accordion
   15. Forms (validation and success states)
   16. Init
   ========================================================================= */
(() => {
  'use strict';

  /* ======================================================================
     1. UTILITIES
     ====================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const money = (n) => CURRENCY + Math.round(n).toLocaleString(LOCALE);
  const num = (n) => Math.round(n).toLocaleString(LOCALE);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const areaOf = (id) => AREAS.find((a) => a.id === id);
  const listingOf = (id) => LISTINGS.find((l) => l.id === id);
  const agentOf = (id) => AGENTS.find((a) => a.id === id);
  const priceText = (l) => money(l.price) + (l.status === 'rent' ? ' / mo' : '');

  const store = {
    get(key, fallback) {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: ignore */ }
    }
  };

  /* Eased number tween. A timeout guarantees the final value even if rAF is throttled. */
  function tween(duration, update, done) {
    if (reduceMotion.matches || duration <= 0) { update(1); if (done) done(); return; }
    const start = performance.now();
    let finished = false;
    const finish = () => { if (finished) return; finished = true; update(1); if (done) done(); };
    const step = (now) => {
      if (finished) return;
      const t = Math.min(1, (now - start) / duration);
      update(1 - Math.pow(1 - t, 3));
      if (t < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
    setTimeout(finish, duration + 250);
  }

  const srStatus = $('#sr-status');
  function announce(text) {
    srStatus.textContent = '';
    setTimeout(() => { srStatus.textContent = text; }, 40);
  }

  function scrollToEl(el) {
    el.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  /* ======================================================================
     2. SVG ART GENERATORS
     Every property image is generated from the `art` object in listings.js.
     Replace the output with an <img> to use real photography.
     ====================================================================== */
  const hexToRgb = (h) => {
    let s = h.replace('#', '');
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mix = (a, b, t) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const seeded = (seed) => {
    let t = seed >>> 0;
    return () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  let uidCount = 0;
  const nextUid = () => 'a' + (++uidCount);

  /* Sky presets: gradient stops, how strongly the scene is tinted, and how many windows are lit */
  const SKIES = {
    day:      { stops: [[0, '#5b9bd5'], [1, '#e4f1fb']], tint: '#ffffff', k: 0, litP: 0, glassA: '#cfe6f5', glassB: '#6ea4cb', sun: { x: 640, y: 96, r: 30, c: '#fff8dc' }, clouds: 3, cloudC: '#ffffff', cloudO: 0.9, hill: ['#a8c8b4', '#8db79d'], stars: 0 },
    dawn:     { stops: [[0, '#5f79ab'], [0.55, '#e9b3a1'], [1, '#fbe3bd']], tint: '#8a6a60', k: 0.1, litP: 0.5, glassA: '#f6d9c4', glassB: '#8fa0c0', sun: { x: 560, y: 336, r: 36, c: '#fff0c4' }, clouds: 3, cloudC: '#fde3d2', cloudO: 0.8, hill: ['#9aa3bb', '#7d8aa6'], stars: 0 },
    dusk:     { stops: [[0, '#0f2238'], [0.5, '#34506f'], [1, '#f0a964']], tint: '#17263f', k: 0.4, litP: 0.92, glassA: '#6f8fb3', glassB: '#25405f', sun: { x: 250, y: 338, r: 30, c: '#ffd9a0' }, clouds: 2, cloudC: '#f3b58a', cloudO: 0.45, hill: ['#37506d', '#243d58'], stars: 16 },
    night:    { stops: [[0, '#050d18'], [1, '#1d3452']], tint: '#06101c', k: 0.6, litP: 0.9, glassA: '#35506f', glassB: '#0f2338', moon: { x: 150, y: 92 }, clouds: 0, cloudC: '#fff', cloudO: 0, hill: ['#17293d', '#10202f'], stars: 44 },
    overcast: { stops: [[0, '#8b9cac'], [1, '#dde4ea']], tint: '#8996a2', k: 0.16, litP: 0, glassA: '#d5dee6', glassB: '#8da0b2', clouds: 6, cloudC: '#eef2f5', cloudO: 0.85, hill: ['#a7b5ba', '#94a5a8'], stars: 0 }
  };

  const GROUND = { modern: '#76a368', gabled: '#7fae6c', villa: '#e3d7bd', townhouse: '#cfcac0', apartment: '#cfcac0', loft: '#cfcac0' };
  const CITY_STYLES = ['townhouse', 'apartment', 'loft'];

  /* Exterior illustration. Returns an SVG string (800 x 520, scales to any slot). */
  function houseArt(o, opts = {}) {
    const uid = nextUid();
    const S = SKIES[o.sky] || SKIES.day;
    const rnd = seeded(o.seed || 1);
    const W = 800, H = 520, G = 404;
    const style = o.style || 'modern';
    const city = CITY_STYLES.includes(style);
    const T = (c) => (S.k ? mix(c, S.tint, S.k) : c);
    const R = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
    const wall = o.wall || '#e6e1d6', roof = o.roof || '#2b3a4a', acc = o.accent || '#c8993f', trim = '#f6f4ee';
    const lamp = S.litP > 0.5;

    /* Window: warm glow when lit, reflective glass otherwise */
    const glass = (x, y, w, h, g = {}) => {
      const lit = g.lit || rnd() < S.litP;
      const fill = lit ? `url(#lt${uid})` : `url(#gl${uid})`;
      const shape = g.arch
        ? `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`
        : `M${x} ${y}h${w}v${h}h${-w}z`;
      let s = '';
      if (lit) s += `<path d="${shape}" fill="#ffd58a" opacity=".22" transform="translate(${x + w / 2} ${y + h / 2}) scale(1.22) translate(${-(x + w / 2)} ${-(y + h / 2)})"/>`;
      s += `<path d="${shape}" fill="${fill}"/>`;
      if (lit) s += `<ellipse cx="${x + w * 0.5}" cy="${y + h * 0.86}" rx="${w * 0.3}" ry="${Math.max(2, h * 0.07)}" fill="#a35f1a" opacity=".25"/>`;
      else s += `<path d="M${x + w * 0.12} ${y + h}L${x + w * 0.52} ${y + (g.arch ? w / 2 : 0)}H${x + w * 0.7}L${x + w * 0.3} ${y + h}z" fill="#fff" opacity=".2"/>`;
      for (let k = 1; k <= (g.mul || 0); k++) {
        const mx = x + (w * k) / ((g.mul || 0) + 1);
        s += `<path d="M${mx} ${y + (g.arch ? w / 2 : 0)}V${y + h}" stroke="${T(trim)}" stroke-width="2"/>`;
      }
      s += `<path d="${shape}" fill="none" stroke="${T(trim)}" stroke-width="2"/>`;
      return s;
    };

    const cloud = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})" fill="${S.cloudC}" opacity="${S.cloudO}"><ellipse rx="72" ry="14"/><ellipse cx="-30" cy="-10" rx="38" ry="13"/><ellipse cx="24" cy="-13" rx="42" ry="15"/></g>`;

    const tree = (x, base, h, kind) => {
      const g1 = T('#4f8a52'), g2 = T('#3d7344'), g3 = T('#69a05f'), tk = T('#6b4a32');
      if (kind === 'cypress') {
        return `<ellipse cx="${x}" cy="${base - h * 0.5}" rx="${h * 0.14}" ry="${h * 0.5}" fill="${g2}"/><ellipse cx="${x + h * 0.03}" cy="${base - h * 0.55}" rx="${h * 0.07}" ry="${h * 0.38}" fill="${g1}" opacity=".6"/>`;
      }
      if (kind === 'palm') {
        const tx = x + h * 0.03, ty = base - h;
        const fronds = [[-1, -0.1], [-0.75, -0.55], [-0.3, -0.8], [0.3, -0.8], [0.75, -0.55], [1, -0.1]]
          .map(([fx, fy]) => `<path d="M${tx} ${ty}q${fx * h * 0.15} ${fy * h * 0.3} ${fx * h * 0.32} ${h * 0.12}" stroke="${fx % 2 ? g1 : g2}" stroke-width="${Math.max(3, h * 0.05)}" fill="none" stroke-linecap="round"/>`).join('');
        return `<path d="M${x} ${base}q${h * 0.07} ${-h * 0.5} ${h * 0.03} ${-h}" stroke="${tk}" stroke-width="${Math.max(4, h * 0.05)}" fill="none" stroke-linecap="round"/>${fronds}`;
      }
      return `<rect x="${x - h * 0.03}" y="${base - h * 0.5}" width="${h * 0.06}" height="${h * 0.5}" fill="${tk}"/><circle cx="${x}" cy="${base - h * 0.68}" r="${h * 0.3}" fill="${g2}"/><circle cx="${x - h * 0.2}" cy="${base - h * 0.55}" r="${h * 0.22}" fill="${g1}"/><circle cx="${x + h * 0.2}" cy="${base - h * 0.56}" r="${h * 0.23}" fill="${g1}"/><circle cx="${x - h * 0.06}" cy="${base - h * 0.78}" r="${h * 0.16}" fill="${g3}" opacity=".7"/>`;
    };

    const car = (x, y, c) => `<g transform="translate(${x} ${y})"><rect y="14" width="120" height="30" rx="10" fill="${T(c)}"/><path d="M18 16l16-16h50l22 16z" fill="${T(c)}"/><path d="M30 14l11-11h18v11zM66 14V3h18l16 11z" fill="${T('#bcd6e6')}"/><circle cx="26" cy="44" r="10" fill="#1b1f24"/><circle cx="94" cy="44" r="10" fill="#1b1f24"/><circle cx="26" cy="44" r="4" fill="#9aa3ab"/><circle cx="94" cy="44" r="4" fill="#9aa3ab"/></g>`;

    const streetLamp = (x) => `${R(x - 2, G - 150, 4, 172, T('#2a3441'))}${R(x - 2, G - 150, 22, 4, T('#2a3441'))}${lamp ? `<circle cx="${x + 20}" cy="${G - 140}" r="38" fill="#ffd58a" opacity=".3"/>` : ''}<circle cx="${x + 20}" cy="${G - 142}" r="5" fill="${lamp ? '#ffe9b8' : T('#e8e4d8')}"/>`;

    const street = (carColor) => {
      let s = R(0, G, W, 26, T('#cbc7bf')) + R(0, G + 26, W, H - G - 26, T('#555e69')) + R(0, G + 24, W, 3, T('#9a968e'));
      for (let x = 20; x < W; x += 80) s += R(x, G + 84, 44, 4, T('#e8e4d8'));
      return s + car(o.carX || 470, G + 44, carColor || acc);
    };

    /* ---- defs, sky and backdrop ---- */
    let defs = `<linearGradient id="sk${uid}" x1="0" y1="0" x2="0" y2="1">${S.stops.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    defs += `<linearGradient id="gl${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.glassA}"/><stop offset="1" stop-color="${S.glassB}"/></linearGradient>`;
    defs += `<linearGradient id="lt${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a6"/><stop offset="1" stop-color="#f4a94c"/></linearGradient>`;
    const gc = o.ground || GROUND[style];
    defs += `<linearGradient id="gr${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T(gc)}"/><stop offset="1" stop-color="${T(mix(gc, '#0b1b2b', 0.25))}"/></linearGradient>`;
    if (S.sun) defs += `<radialGradient id="sg${uid}"><stop offset="0" stop-color="${S.sun.c}" stop-opacity=".7"/><stop offset="1" stop-color="${S.sun.c}" stop-opacity="0"/></radialGradient>`;
    if (style === 'loft') defs += `<pattern id="br${uid}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 12H24M0 0H24M0 0V12M12 12V24" stroke="#000" stroke-opacity=".16" fill="none"/></pattern>`;
    defs += `<linearGradient id="pl${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T('#62c8d8')}"/><stop offset="1" stop-color="${T('#1b7a96')}"/></linearGradient>`;

    let sky = R(0, 0, W, H, `url(#sk${uid})`);
    for (let i = 0; i < S.stars; i++) sky += `<circle cx="${(rnd() * W) | 0}" cy="${(rnd() * 230) | 0}" r="${(0.6 + rnd() * 1.1).toFixed(1)}" fill="#fff" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`;
    if (S.sun) sky += `<circle cx="${S.sun.x}" cy="${S.sun.y}" r="${S.sun.r * 4}" fill="url(#sg${uid})"/><circle cx="${S.sun.x}" cy="${S.sun.y}" r="${S.sun.r}" fill="${S.sun.c}"/>`;
    if (S.moon) sky += `<circle cx="${S.moon.x}" cy="${S.moon.y}" r="64" fill="#cfe0f2" opacity=".08"/><path d="M${S.moon.x} ${S.moon.y - 22}a22 22 0 1 0 17 36 17 17 0 1 1-17-36z" fill="#f6efdc"/>`;
    for (let i = 0; i < S.clouds; i++) sky += cloud(rnd() * W, 50 + rnd() * 140, 0.7 + rnd() * 0.9);

    let back = '';
    if (city) {
      const skyline = T(mix(S.stops[S.stops.length - 1][1], '#5a6a7a', 0.45));
      let x = 0;
      while (x < W) { const bw = 40 + rnd() * 60, bh = 80 + rnd() * 150; back += R(x, G - bh, bw, bh, skyline, 'opacity=".7"'); x += bw + 4; }
    } else {
      [[330, 70, S.hill[0]], [362, 40, S.hill[1]]].forEach(([y0, amp, col]) => {
        let p = `M0 ${G}V${y0}`;
        for (let i = 1; i <= 6; i++) p += `Q${((i - 0.5) * W) / 6} ${(y0 - rnd() * amp).toFixed(0)} ${(i * W) / 6} ${(y0 - rnd() * amp * 0.5).toFixed(0)}`;
        back += `<path d="${p}V${G}Z" fill="${T(col)}"/>`;
      });
    }

    let body = R(0, G, W, H - G, `url(#gr${uid})`);
    body += `<ellipse cx="400" cy="${G + 2}" rx="330" ry="10" fill="#000" opacity=".14"/>`;

    /* ---- architecture ---- */
    if (style === 'modern') {
      const dk = T(roof), wd = T(acc), wl = T(wall), tr = T(trim);
      body += `<path d="M480 ${G}h140l56 ${H - G}h-250z" fill="${T('#c9c6bf')}"/>`;
      body += R(110, 300, 540, G - 300, wl) + R(110, 300, 540, G - 300, '#000', 'opacity=".05"');
      body += R(280, 196, 300, 104, dk) + R(500, 196, 80, 104, wd);
      for (let x = 506; x < 580; x += 9) body += R(x, 196, 2, 104, '#000', 'opacity=".2"');
      body += R(92, 292, 576, 10, tr) + R(262, 186, 336, 11, tr);
      body += glass(300, 214, 184, 70, { mul: 3 }) + glass(140, 320, 254, 76, { mul: 4 });
      body += R(410, 322, 40, G - 322, wd) + R(440, 356, 3, 26, tr);
      body += R(482, 330, 138, G - 330, wd);
      for (let y = 338; y < G; y += 12) body += R(482, y, 138, 2, '#000', 'opacity=".22"');
      body += R(104, 302, 6, G - 302, dk) + R(650, 302, 6, G - 302, dk);
      body += `<rect x="110" y="${G - 14}" width="150" height="18" rx="9" fill="${T('#4b7f4f')}"/><rect x="540" y="${G - 14}" width="110" height="18" rx="9" fill="${T('#5a8f58')}"/>`;
      if (lamp) body += [[300, 424], [450, 424], [160, 436]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#ffd58a" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.5" fill="#ffe9b8"/>`).join('');
    }

    if (style === 'gabled') {
      const wl = T(wall), rf = T(roof), tr = T(trim), ac = T(acc);
      body += `<path d="M385 ${G}h30l44 ${H - G}h-118z" fill="${T('#d8d0c0')}"/>`;
      body += R(522, 138, 32, 70, T('#9c5b49')) + R(517, 132, 42, 8, tr);
      body += R(190, 226, 420, G - 226, wl);
      for (let y = 240; y < G - 10; y += 14) body += R(190, y, 420, 1.5, '#000', 'opacity=".06"');
      body += `<polygon points="158,234 400,124 642,234" fill="${rf}"/><polygon points="158,234 400,124 642,234 400,230" fill="#fff" opacity=".05"/>`;
      body += `<path d="M158 234L400 124L642 234" fill="none" stroke="${tr}" stroke-width="5" stroke-linejoin="round"/>`;
      body += `<circle cx="400" cy="190" r="15" fill="${tr}"/>` + glass(388, 178, 24, 24);
      [[218], [294], [456], [532]].forEach(([x]) => {
        body += R(x - 11, 252, 10, 50, ac) + R(x + 51, 252, 10, 50, ac) + glass(x, 252, 50, 50, { mul: 1 });
        body += R(x - 11, 330, 10, 58, ac) + R(x + 51, 330, 10, 58, ac) + glass(x, 330, 50, 58, { mul: 1 });
      });
      body += glass(380, 256, 40, 44, { mul: 1 });
      body += `<polygon points="332,306 400,262 468,306" fill="${rf}"/>` + R(344, 306, 7, G - 306, tr) + R(449, 306, 7, G - 306, tr);
      body += R(380, 322, 40, G - 322, ac) + `<circle cx="412" cy="366" r="2.5" fill="${tr}"/>` + R(362, G - 6, 76, 6, tr);
      body += R(190, G - 10, 420, 10, T('#8a8a84'));
      for (let x = 90; x < 712; x += 16) if (x < 366 || x > 432) body += R(x, G - 34, 9, 34, tr);
      body += R(90, G - 28, 620, 4, tr) + R(90, G - 12, 620, 4, tr);
      if (lamp) body += `<circle cx="400" cy="${G - 120}" r="60" fill="#ffd58a" opacity=".12"/>`;
    }

    if (style === 'villa') {
      const wl = T(wall), rf = T(roof), tr = T(trim);
      body += `<rect x="0" y="${G}" width="${W}" height="${H - G}" fill="${T('#e6dac2')}"/>`;
      body += `<rect x="215" y="438" width="370" height="68" rx="28" fill="${T('#efe6d2')}"/><rect x="226" y="446" width="348" height="52" rx="22" fill="url(#pl${uid})"/>`;
      body += `<g fill="#fff" opacity=".28"><rect x="250" y="458" width="90" height="4" rx="2"/><rect x="400" y="474" width="120" height="4" rx="2"/></g>`;
      body += R(110, 262, 580, G - 262, wl);
      body += `<polygon points="84,272 176,206 624,206 716,272" fill="${rf}"/><polygon points="84,272 176,206 624,206 716,272" fill="#fff" opacity=".07"/>`;
      body += R(100, 266, 600, 10, tr);
      body += R(342, 152, 116, 114, wl) + `<polygon points="318,160 400,92 482,160" fill="${rf}"/>` + R(334, 154, 132, 8, tr);
      body += glass(378, 178, 44, 70, { arch: true, mul: 1 });
      for (let i = 0; i < 6; i++) {
        const x = 146 + i * 92;
        body += `<path d="M${x - 6} ${G}V${344}a34 34 0 0 1 68 0V${G}z" fill="#7a6650" opacity=".3"/>`;
        body += glass(x, 330, 56, G - 330, { arch: true, mul: 1 });
        body += glass(x + 13, 280, 30, 40, { arch: true });
      }
      body += R(110, G - 8, 580, 8, tr);
    }

    if (style === 'townhouse') {
      const cols = [wall, mix(wall, '#27405a', 0.6), mix(wall, '#f3ecdc', 0.6), mix(wall, acc, 0.45)];
      const tops = [186, 212, 172, 202];
      cols.forEach((c, i) => {
        const x = 100 + i * 150, top = tops[i], wl = T(c), tr = T(trim), rf = T(roof);
        body += R(x, top, 150, G - top, wl) + R(x, top, 2, G - top, '#000', 'opacity=".16"');
        body += i % 2 === 0
          ? `<polygon points="${x - 4},${top} ${x + 75},${top - 40} ${x + 154},${top}" fill="${rf}"/>`
          : R(x - 4, top - 10, 158, 12, tr);
        body += glass(x + 22, top + 24, 40, 56, { mul: 1 }) + glass(x + 88, top + 24, 40, 56, { mul: 1 });
        body += glass(x + 22, top + 100, 40, 56, { mul: 1 }) + glass(x + 88, top + 100, 40, 56, { mul: 1 });
        const doorX = i % 2 ? x + 22 : x + 88, winX = i % 2 ? x + 88 : x + 22;
        body += R(doorX, G - 82, 40, 82, T(i % 2 ? acc : roof)) + `<circle cx="${doorX + 33}" cy="${G - 40}" r="2.5" fill="${tr}"/>`;
        body += glass(winX, G - 94, 40, 56, { mul: 1 });
        body += R(doorX - 6, G - 6, 52, 6, T('#b9b5ad')) + R(doorX - 2, G - 12, 44, 6, T('#c7c3bb'));
      });
      body += street('#2f5d62') + streetLamp(88);
    }

    if (style === 'apartment') {
      const floors = o.floors || 8, fh = 30, bx = 270, bw = 260, top = G - 62 - floors * fh;
      const wl = T(wall), tr = T(trim), dk = T(roof), bg = T(mix(wall, S.stops[S.stops.length - 1][1], 0.35));
      body += R(108, G - 176, 154, 176, bg) + R(538, G - 128, 154, 128, T(mix(wall, '#9fb0bf', 0.4)));
      for (let y = G - 160; y < G - 20; y += 26) for (let x = 120; x < 250; x += 30) body += R(x, y, 16, 14, rnd() < S.litP * 0.7 ? '#f4c36a' : T('#8fa6b8'), 'opacity=".8"');
      for (let y = G - 112; y < G - 20; y += 26) for (let x = 550; x < 680; x += 30) body += R(x, y, 16, 14, rnd() < S.litP * 0.7 ? '#f4c36a' : T('#8fa6b8'), 'opacity=".8"');
      body += R(bx, top, bw, G - top, wl) + R(bx, top, 6, G - top, '#000', 'opacity=".08"') + R(bx + bw - 6, top, 6, G - top, '#000', 'opacity=".1"');
      for (let r = 0; r < floors; r++) {
        const y = top + r * fh;
        for (let c = 0; c < 4; c++) body += glass(bx + 14 + c * 60, y + 5, 52, 20);
        body += R(bx - 6, y + fh - 3, bw + 12, 4, tr);
        if (r % 2 === 0) body += R(bx - 6, y + fh - 14, bw + 12, 11, '#fff', 'opacity=".18"');
      }
      body += R(bx - 4, top - 8, bw + 8, 8, tr) + R(bx + 90, top - 24, 60, 16, dk) + R(bx + 188, top - 40, 3, 32, dk);
      body += R(bx, G - 62, bw, 62, dk) + glass(bx + 14, G - 52, bw - 28, 52, { mul: 3, lit: lamp }) + R(bx - 8, G - 70, bw + 16, 10, T(acc));
      body += street(acc) + streetLamp(98);
    }

    if (style === 'loft') {
      const wl = T(wall), dk = T(roof), tr = T(trim);
      body += R(110, 150, 580, G - 150, wl) + R(110, 150, 580, G - 150, `url(#br${uid})`) + R(100, 140, 600, 14, dk);
      body += R(526, 124, 5, 18, dk) + R(580, 124, 5, 18, dk) + R(520, 80, 70, 44, T('#7a5a42')) + R(520, 94, 70, 3, dk) + R(520, 108, 70, 3, dk) + `<polygon points="514,80 555,52 596,80" fill="${dk}"/>`;
      for (let row = 0; row < 2; row++) for (let c = 0; c < 6; c++) {
        const x = 138 + c * 92, y = 176 + row * 82;
        body += glass(x, y, 64, 62, { arch: true, mul: 1 }) + R(x - 4, y + 62, 72, 6, tr);
      }
      body += `<g stroke="${dk}" stroke-width="3" fill="none"><path d="M646 258H690M646 340H690M652 262L688 336M688 262L652 336"/></g>`;
      body += R(138, 340, 64, 64, dk) + R(130, 330, 80, 8, T(acc));
      body += `<polygon points="226,332 398,332 406,350 218,350" fill="${T(acc)}"/>` + glass(232, 354, 160, 50, { mul: 2 });
      body += glass(420, 354, 90, 50, { mul: 1 }) + glass(530, 354, 130, 50, { mul: 2 });
      body += street('#3a4a5c') + streetLamp(88);
    }

    /* ---- landscaping ---- */
    let front = '';
    const xs = [58, 742, 112, 690, 30, 770];
    for (let i = 0; i < (o.trees || 0); i++) {
      front += tree(xs[i], G + (city ? 20 : 10), 125 + rnd() * 55, i % 2 === 0 && o.treeKind === 'cypress' ? 'cypress' : o.treeKind || 'round');
    }
    if (style === 'villa' || style === 'modern') {
      front += `<ellipse cx="640" cy="${G + 54}" rx="22" ry="9" fill="${T('#4f8a52')}"/><ellipse cx="170" cy="${G + 62}" rx="30" ry="10" fill="${T('#3d7344')}"/>`;
    }

    const label = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${label}><defs>${defs}</defs>${sky}${back}${body}${front}</svg>`;
  }

  /* Living-space illustration: a window onto the same sky the exterior uses */
  function interiorArt(o, opts = {}) {
    const uid = nextUid();
    const S = SKIES[o.sky] || SKIES.day;
    const rnd = seeded((o.seed || 1) * 3 + 1);
    const W = 800, H = 520;
    const R = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
    const dark = S.litP > 0.5;
    const wallC = mix(o.wall || '#e6e1d6', '#ffffff', 0.62);
    const sofas = ['#2f5d62', '#233446', '#b4553a', '#6b7d6a', '#8a6f52', '#43526a'];
    const rugs = ['#d9cdb5', '#b9c7d3', '#cfa98f', '#c9d2b9'];
    const woods = ['#b58a5b', '#a37a50', '#c49a6a', '#8f6a46'];
    const sofa = sofas[Math.floor(rnd() * sofas.length)];
    const rug = rugs[Math.floor(rnd() * rugs.length)];
    const wood = woods[Math.floor(rnd() * woods.length)];
    const arch = o.style === 'villa' || o.style === 'loft';
    const wx = 430, wy = 60, ww = 320, wh = 300;
    const shape = arch
      ? `M${wx} ${wy + wh}V${wy + ww / 2}a${ww / 2} ${ww / 2} 0 0 1 ${ww} 0V${wy + wh}z`
      : `M${wx} ${wy}h${ww}v${wh}h${-ww}z`;
    let defs = `<linearGradient id="sk${uid}" x1="0" y1="0" x2="0" y2="1">${S.stops.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    defs += `<linearGradient id="fl${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wood}"/><stop offset="1" stop-color="${mix(wood, '#2a1c10', 0.35)}"/></linearGradient>`;
    defs += `<linearGradient id="wl${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(wallC, '#ffffff', 0.4)}"/><stop offset="1" stop-color="${wallC}"/></linearGradient>`;
    defs += `<radialGradient id="lg${uid}"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>`;
    defs += `<clipPath id="cp${uid}"><path d="${shape}"/></clipPath>`;

    let s = R(0, 0, W, 372, `url(#wl${uid})`) + R(0, 372, W, H - 372, `url(#fl${uid})`) + R(0, 364, W, 10, '#fff', 'opacity=".9"');
    for (let y = 392; y < H; y += 24) s += R(0, y, W, 1.5, '#000', 'opacity=".1"');
    for (let i = 0; i < 14; i++) s += R((rnd() * W) | 0, 380 + ((rnd() * 5) | 0) * 24, 1.5, 24, '#000', 'opacity=".08"');

    /* view through the window */
    let view = `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="url(#sk${uid})"/>`;
    if (S.sun) view += `<circle cx="${wx + 200}" cy="${wy + 170}" r="${S.sun.r * 1.4}" fill="${S.sun.c}" opacity=".9"/>`;
    if (S.moon) view += `<path d="M${wx + 90} ${wy + 40}a20 20 0 1 0 15 33 15 15 0 1 1-15-33z" fill="#f6efdc"/>`;
    for (let i = 0; i < S.stars / 2; i++) view += `<circle cx="${wx + rnd() * ww}" cy="${wy + rnd() * 130}" r="1.2" fill="#fff" opacity=".8"/>`;
    for (let i = 0; i < Math.min(3, S.clouds); i++) view += `<g transform="translate(${wx + 60 + i * 90} ${wy + 60 + (i % 2) * 40})" fill="${S.cloudC}" opacity="${S.cloudO}"><ellipse rx="44" ry="9"/><ellipse cx="-16" cy="-7" rx="22" ry="8"/><ellipse cx="14" cy="-8" rx="26" ry="9"/></g>`;
    view += `<path d="M${wx} ${wy + 250}Q${wx + 80} ${wy + 190} ${wx + 160} ${wy + 240}T${wx + ww} ${wy + 220}V${wy + wh}H${wx}z" fill="${S.hill[0]}"/>`;
    view += `<path d="M${wx} ${wy + 280}Q${wx + 100} ${wy + 240} ${wx + 200} ${wy + 275}T${wx + ww} ${wy + 262}V${wy + wh}H${wx}z" fill="${S.hill[1]}"/>`;
    view += `<circle cx="${wx + 250}" cy="${wy + 262}" r="22" fill="#3d7344" opacity=".8"/><circle cx="${wx + 280}" cy="${wy + 270}" r="16" fill="#4f8a52" opacity=".8"/>`;
    s += `<g clip-path="url(#cp${uid})">${view}</g>`;
    s += `<path d="${shape}" fill="none" stroke="#fff" stroke-width="9"/>`;
    s += `<path d="M${wx + ww / 2} ${wy}V${wy + wh}M${wx} ${wy + 170}H${wx + ww}" stroke="#fff" stroke-width="6"/>`;
    s += `<polygon points="${wx - 10},${wy + wh + 6} ${wx + ww + 10},${wy + wh + 6} ${wx + ww - 50},${H} ${wx - 90},${H}" fill="#fff" opacity="${dark ? 0.05 : 0.16}"/>`;

    /* furniture */
    s += `<ellipse cx="215" cy="452" rx="250" ry="42" fill="${rug}"/><ellipse cx="215" cy="452" rx="214" ry="32" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`;
    s += `<g fill="${mix(sofa, '#000', 0.15)}"><rect x="40" y="296" width="52" height="92" rx="18"/><rect x="348" y="296" width="52" height="92" rx="18"/></g>`;
    s += `<rect x="70" y="262" width="300" height="104" rx="22" fill="${sofa}"/><rect x="62" y="322" width="316" height="58" rx="16" fill="${mix(sofa, '#ffffff', 0.1)}"/>`;
    s += `<g fill="${mix(sofa, '#ffffff', 0.18)}"><rect x="84" y="296" width="92" height="42" rx="14"/><rect x="190" y="296" width="92" height="42" rx="14"/></g>`;
    s += `<rect x="298" y="292" width="46" height="42" rx="10" fill="${o.accent || '#c8993f'}" transform="rotate(-8 321 313)"/>`;
    s += `<g fill="#2a2420"><rect x="74" y="380" width="8" height="14"/><rect x="354" y="380" width="8" height="14"/></g>`;
    s += `<rect x="130" y="418" width="170" height="14" rx="4" fill="${mix(wood, '#000', 0.2)}"/><rect x="142" y="432" width="6" height="18" fill="#2a2420"/><rect x="282" y="432" width="6" height="18" fill="#2a2420"/>`;
    s += `<rect x="150" y="404" width="46" height="14" rx="2" fill="#f4efe4"/><rect x="154" y="398" width="38" height="8" rx="2" fill="${o.accent || '#c8993f'}"/><path d="M262 418v-22h14v22z" fill="#f4efe4"/><path d="M269 396q-8-16 0-22 8 6 0 22z" fill="#4f8a52"/>`;
    /* wall art and shelf */
    s += `<rect x="102" y="92" width="96" height="124" fill="#fff" stroke="#2a2420" stroke-width="5"/><circle cx="150" cy="140" r="26" fill="${o.accent || '#c8993f'}"/><path d="M110 206q30-50 80-12v12z" fill="${sofa}" opacity=".85"/>`;
    s += `<rect x="216" y="120" width="62" height="86" fill="#fff" stroke="#2a2420" stroke-width="5"/><path d="M226 196l20-50 16 30 10-14 6 34z" fill="${mix(sofa, '#fff', 0.35)}"/>`;
    s += R(296, 150, 110, 6, mix(wood, '#000', 0.2)) + R(310, 124, 18, 26, '#f4efe4') + R(334, 132, 22, 18, sofa) + `<circle cx="384" cy="140" r="10" fill="${o.accent || '#c8993f'}"/>`;
    /* floor lamp and plant */
    s += R(414, 250, 4, 130, '#2a2420') + `<path d="M396 252l14-44h26l14 44z" fill="${dark ? '#ffe3a6' : '#f4efe4'}"/><ellipse cx="423" cy="380" rx="18" ry="5" fill="#2a2420"/>`;
    if (dark) s += `<circle cx="423" cy="236" r="120" fill="url(#lg${uid})"/>`;
    s += `<path d="M692 458h52l-6 46h-40z" fill="#c9bba4"/><g fill="#4f8a52"><ellipse cx="718" cy="420" rx="12" ry="40" transform="rotate(-18 718 440)"/><ellipse cx="718" cy="416" rx="12" ry="44" transform="rotate(16 718 440)"/><ellipse cx="718" cy="410" rx="10" ry="46"/></g><ellipse cx="718" cy="420" rx="9" ry="34" fill="#69a05f" transform="rotate(34 718 440)"/>`;
    /* pendants */
    s += [[160, 70], [290, 96]].map(([x, y]) => `<path d="M${x} 0V${y}" stroke="#2a2420" stroke-width="2"/><path d="M${x - 30} ${y + 24}q30-44 60 0z" fill="${o.roof || '#233446'}"/>${dark ? `<ellipse cx="${x}" cy="${y + 30}" rx="40" ry="14" fill="#ffe3a6" opacity=".7"/>` : ''}`).join('');
    if (dark) s += R(0, 0, W, H, '#07121f', 'opacity=".28"');

    const label = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${label}><defs>${defs}</defs>${s}</svg>`;
  }

  /* Illustrative floor plan generated from beds, baths and size */
  function planArt(l, opts = {}) {
    const uid = nextUid();
    const W = 800, H = 520, x0 = 100, y0 = 84, w = 600, h = 330;
    const beds = Math.max(1, Math.min(5, l.beds));
    const baths = Math.max(1, Math.min(3, Math.ceil(l.baths)));
    const livW = 250, bedW = 190;
    const ink = '#0b1b2b', soft = '#7b8b9b';
    const t = (x, y, name, share, size = 13) => `<text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="${size}" font-weight="600" fill="${ink}">${name}</text><text x="${x}" y="${y + size + 3}" font-family="Inter, sans-serif" font-size="${size - 2}" fill="#566575">${num(l.sqft * share)} sq ft</text>`;
    let s = `<defs><pattern id="gd${uid}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#c8d4e0" stroke-width=".8"/></pattern></defs>`;
    s += `<rect width="${W}" height="${H}" fill="#eef3f8"/><rect width="${W}" height="${H}" fill="url(#gd${uid})"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fff" stroke="${ink}" stroke-width="7"/>`;
    const wallLine = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${ink}" stroke-width="3.5"/>`;
    s += wallLine(x0 + livW, y0, x0 + livW, y0 + h) + wallLine(x0 + livW + bedW, y0, x0 + livW + bedW, y0 + h);
    s += wallLine(x0, y0 + h * 0.56, x0 + livW, y0 + h * 0.56);
    const bh = h / beds;
    for (let i = 0; i < beds; i++) {
      const y = y0 + i * bh;
      if (i) s += wallLine(x0 + livW, y, x0 + livW + bedW, y);
      s += t(x0 + livW + 12, y + 24, i === 0 ? 'Primary bedroom' : `Bedroom ${i + 1}`, 0.34 / beds, bh < 80 ? 11 : 13);
      if (bh >= 64) s += `<rect x="${x0 + livW + bedW - 82}" y="${y + bh - 52}" width="68" height="42" rx="5" fill="none" stroke="${soft}" stroke-width="2"/><rect x="${x0 + livW + bedW - 76}" y="${y + bh - 46}" width="22" height="12" rx="4" fill="none" stroke="${soft}" stroke-width="2"/><rect x="${x0 + livW + bedW - 48}" y="${y + bh - 46}" width="22" height="12" rx="4" fill="none" stroke="${soft}" stroke-width="2"/>`;
    }
    const cells = baths + 1, ch = h / cells, bx = x0 + livW + bedW, bw = w - livW - bedW;
    for (let i = 0; i < cells; i++) {
      const y = y0 + i * ch;
      if (i) s += wallLine(bx, y, x0 + w, y);
      if (i < baths) {
        s += t(bx + 12, y + 24, i === 0 && baths > 1 ? 'En-suite' : 'Bathroom', 0.15 / baths, 12);
        if (ch >= 70) s += `<rect x="${bx + 12}" y="${y + ch - 42}" width="72" height="28" rx="12" fill="none" stroke="${soft}" stroke-width="2"/><circle cx="${bx + bw - 30}" cy="${y + ch - 28}" r="12" fill="none" stroke="${soft}" stroke-width="2"/>`;
      } else s += t(bx + 12, y + 24, 'Utility', 0.05, 12);
    }
    s += t(x0 + 14, y0 + 28, 'Living room', 0.3) + t(x0 + 14, y0 + h * 0.56 + 28, 'Kitchen and dining', 0.2);
    s += `<rect x="${x0 + 24}" y="${y0 + h * 0.56 - 74}" width="124" height="44" rx="8" fill="none" stroke="${soft}" stroke-width="2"/><circle cx="${x0 + 196}" cy="${y0 + h * 0.56 - 52}" r="20" fill="none" stroke="${soft}" stroke-width="2"/>`;
    s += `<rect x="${x0 + 24}" y="${y0 + h - 70}" width="130" height="38" rx="6" fill="none" stroke="${soft}" stroke-width="2"/><rect x="${x0 + 176}" y="${y0 + h - 62}" width="48" height="24" rx="4" fill="none" stroke="${soft}" stroke-width="2"/>`;
    /* entry door gap, dimension line and north arrow */
    s += `<path d="M${x0 + 90} ${y0 + h}h60" stroke="#fff" stroke-width="9"/><path d="M${x0 + 90} ${y0 + h}a60 60 0 0 1 60-60" fill="none" stroke="${soft}" stroke-width="1.6" stroke-dasharray="4 4"/>`;
    s += `<path d="M${x0} ${y0 - 28}H${x0 + w}M${x0} ${y0 - 36}v16M${x0 + w} ${y0 - 36}v16" stroke="${soft}" stroke-width="2"/><rect x="${x0 + w / 2 - 62}" y="${y0 - 40}" width="124" height="22" rx="11" fill="#eef3f8"/><text x="${x0 + w / 2}" y="${y0 - 24}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${ink}">${num(l.sqft)} sq ft total</text>`;
    s += `<g transform="translate(748 70)"><path d="M0 22V-14M-8-4L0-16L8-4" fill="none" stroke="${ink}" stroke-width="2.4"/><text y="42" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="${ink}">N</text></g>`;
    s += `<text x="${x0}" y="${H - 28}" font-family="Inter, sans-serif" font-size="12" fill="#566575">Illustrative layout, not to scale.</text>`;
    const label = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${label}>${s}</svg>`;
  }

  /* Flat portrait illustration for agents */
  function avatarArt(a, opts = {}) {
    const uid = nextUid();
    const skinShade = mix(a.skin, '#000000', 0.14);
    const hairHi = mix(a.hair, '#ffffff', 0.18);
    let s = `<defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.bg1}"/><stop offset="1" stop-color="${a.bg2}"/></linearGradient></defs>`;
    s += `<rect width="400" height="320" fill="url(#bg${uid})"/><circle cx="312" cy="70" r="120" fill="#fff" opacity=".2"/><circle cx="60" cy="300" r="90" fill="#fff" opacity=".14"/>`;
    s += `<path d="M0 250C80 230 140 262 220 250S350 226 400 244V320H0z" fill="#fff" opacity=".12"/>`;
    if (a.hairStyle === 'long') s += `<path d="M136 150C124 78 168 58 200 58s76 20 64 92l10 128c-30 20-118 20-148 0z" fill="${a.hair}"/>`;
    s += `<path d="M52 320C52 256 112 228 200 228s148 28 148 92z" fill="${a.shirt}"/><path d="M168 230L200 272L232 230" fill="#f4efe4"/><path d="M176 230L200 262L224 230" fill="${mix(a.shirt, '#fff', 0.1)}"/>`;
    s += `<rect x="176" y="192" width="48" height="50" rx="14" fill="${skinShade}"/>`;
    s += `<ellipse cx="200" cy="148" rx="57" ry="67" fill="${a.skin}"/><ellipse cx="144" cy="154" rx="9" ry="14" fill="${a.skin}"/><ellipse cx="256" cy="154" rx="9" ry="14" fill="${a.skin}"/>`;
    s += `<path d="M178 200q22 14 44 0v14q-22 10-44 0z" fill="${skinShade}" opacity=".5"/>`;
    if (a.hairStyle === 'short') s += `<path d="M142 142C138 84 168 70 200 70s62 14 58 72c-10-26-30-38-58-38s-48 12-58 38z" fill="${a.hair}"/><path d="M168 82c20-8 44-6 60 6" stroke="${hairHi}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    if (a.hairStyle === 'bun') s += `<circle cx="200" cy="62" r="24" fill="${a.hair}"/><path d="M140 148C134 86 166 72 200 72s66 14 60 76c-8-30-30-44-60-44s-52 14-60 44z" fill="${a.hair}"/>`;
    if (a.hairStyle === 'long') s += `<path d="M140 150C136 88 166 72 200 72s64 16 60 78c-6-34-26-50-60-50s-54 16-60 50z" fill="${a.hair}"/><path d="M164 84c22-10 50-6 66 8" stroke="${hairHi}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    if (a.hairStyle === 'fade') s += `<path d="M143 134C141 90 168 78 200 78s59 12 57 56c-10-22-28-32-57-32s-47 10-57 32z" fill="${a.hair}"/><path d="M143 134c-2 12 2 24 6 30M257 134c2 12-2 24-6 30" stroke="${a.hair}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>`;
    s += `<circle cx="180" cy="152" r="3.6" fill="#1b1612"/><circle cx="220" cy="152" r="3.6" fill="#1b1612"/>`;
    s += `<path d="M168 140q12-7 24-1M208 139q12-6 24 1" stroke="${a.hair}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M200 156v18q-6 4-10 2" stroke="${skinShade}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M182 184q18 14 36 0" stroke="#7a3d33" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    if (a.glasses) s += `<g fill="#fff" fill-opacity=".14" stroke="#1b1612" stroke-width="3.2"><rect x="160" y="140" width="38" height="28" rx="10"/><rect x="202" y="140" width="38" height="28" rx="10"/></g><path d="M198 152h4M160 150l-14-4M240 150l14-4" stroke="#1b1612" stroke-width="3.2"/>`;
    const label = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" ${label}>${s}</svg>`;
  }

  /* ======================================================================
     3. LAYERS (off-canvas nav, saved drawer, modals)
     One layer open at a time. Page content is made inert, focus is
     trapped, Esc and backdrop click close, focus returns to the opener.
     ====================================================================== */
  const pageEl = $('#page');
  const scrim = $('#scrim');
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const Layers = (() => {
    let current = null;
    const behind = [pageEl, $('.mobile-bar'), $('.demo-chip')].filter(Boolean); // made inert while a layer is open
    const setInert = (on) => behind.forEach((el) => { el.inert = on; });

    const focusables = (root) => $$(FOCUSABLE, root).filter((el) => el.getClientRects().length > 0);

    function open(el, { opener = null, onClose = null, focusEl = null } = {}) {
      if (current) close({ restore: false, instant: true });
      current = { el, opener, onClose };
      el.hidden = false;
      const isModal = el.classList.contains('modal');
      if (!isModal) { scrim.hidden = false; }
      void el.offsetWidth; // flush so transitions run from the closed state
      el.classList.add('is-open');
      if (!isModal) scrim.classList.add('is-open');
      setInert(true);
      document.documentElement.classList.add('is-locked');
      const target = focusEl || $('.modal__dialog', el) || $('[data-close]', el) || el;
      if (!target.hasAttribute('tabindex') && target === el) el.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    function close({ restore = true, instant = false } = {}) {
      if (!current) return;
      const { el, opener, onClose } = current;
      current = null;
      el.classList.remove('is-open');
      scrim.classList.remove('is-open');
      setInert(false);
      document.documentElement.classList.remove('is-locked');
      const finish = () => { if (!current || current.el !== el) { el.hidden = true; if (!current) scrim.hidden = true; } };
      if (instant || reduceMotion.matches) finish(); else setTimeout(finish, 420);
      if (onClose) onClose();
      if (restore && opener && document.contains(opener)) opener.focus({ preventScroll: true });
    }

    document.addEventListener('keydown', (e) => {
      if (!current) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const items = focusables(current.el);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1], active = document.activeElement;
      const inside = current.el.contains(active);
      if (e.shiftKey && (active === first || !inside || active.classList.contains('modal__dialog'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !inside)) { e.preventDefault(); first.focus(); }
    });

    scrim.addEventListener('click', () => close());
    document.addEventListener('click', (e) => {
      if (!current) return;
      if (e.target === current.el && current.el.classList.contains('modal')) { close(); return; }
      const closer = e.target.closest('[data-close]');
      if (closer && current.el.contains(closer)) close({ restore: !closer.matches('a') });
    });

    return { open, close, opener: () => (current ? current.opener : null), isOpen: () => !!current };
  })();

  /* ======================================================================
     4. HEADER, ACTIVE SECTION, REVEAL, COUNT-UP
     ====================================================================== */
  const header = $('.site-header');
  const navToggle = $('#nav-toggle');
  const mobileNav = $('#mobile-nav');

  function initHeader() {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
      updateActiveSection();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    navToggle.addEventListener('click', () => {
      Layers.open(mobileNav, {
        opener: navToggle,
        onClose: () => { navToggle.setAttribute('aria-expanded', 'false'); navToggle.setAttribute('aria-label', 'Open menu'); }
      });
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Close menu');
    });
    $$('a[href^="#"]', mobileNav).forEach((a) => a.addEventListener('click', () => Layers.close({ restore: false })));
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => { if (m.matches && Layers.isOpen() && !mobileNav.hidden) Layers.close(); });
  }

  const navLinks = $$('.primary-nav a[data-nav]');
  const watched = ['listings', 'neighbourhoods', 'how', 'valuation', 'agents', 'testimonials', 'faq', 'contact'].map((id) => $('#' + id)).filter(Boolean);
  function updateActiveSection() {
    const line = window.innerHeight * 0.4;
    let active = '';
    watched.forEach((sec) => { const r = sec.getBoundingClientRect(); if (r.top <= line && r.bottom > line) active = sec.id; });
    navLinks.forEach((a) => {
      if (a.dataset.nav === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  /* Reveal on scroll: IntersectionObserver plus a scroll sweep, so anything skipped by a
     fast jump (anchor links, scroll restoration) still appears. */
  const pendingReveal = new Set();
  function reveal(el) {
    if (!pendingReveal.delete(el)) return;
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(countUp);
    setTimeout(() => el.removeAttribute('data-reveal'), 1800);
  }
  function initReveal() {
    $$('[data-reveal]').forEach((el) => pendingReveal.add(el));
    if (!('IntersectionObserver' in window)) { pendingReveal.forEach(reveal); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    pendingReveal.forEach((el) => io.observe(el));
    const sweep = () => {
      pendingReveal.forEach((el) => {
        if (!el.getClientRects().length) return;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) reveal(el);
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });
    sweep();
  }

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const fmt = (v) => v.toLocaleString(LOCALE, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    tween(1500, (t) => { el.textContent = fmt(target * t); });
  }

  /* ======================================================================
     5. SAVED HOMES (localStorage, wrapped in try/catch)
     ====================================================================== */
  const SAVED_KEY = 'meridian-row-saved';
  const saved = new Set(store.get(SAVED_KEY, []).filter((id) => listingOf(id)));
  const savedDrawer = $('#saved-drawer');
  const savedBody = $('#saved-body');
  const savedFoot = $('#saved-foot');
  let lastSavedCount = saved.size;

  function toggleSaved(id) {
    const l = listingOf(id);
    if (!l) return;
    if (saved.has(id)) { saved.delete(id); announce(`Removed ${l.title} from saved homes`); }
    else { saved.add(id); announce(`Saved ${l.title}`); }
    store.set(SAVED_KEY, Array.from(saved));
    updateSavedUI();
  }

  function renderSavedDrawer() {
    const items = LISTINGS.filter((l) => saved.has(l.id));
    savedFoot.hidden = !items.length;
    if (!items.length) {
      savedBody.innerHTML = `<div class="saved-empty">${icon('heart')}<p>You have not saved any homes yet. Tap the heart on a listing and it will wait for you here.</p><a class="btn btn--dark" href="#listings" data-close>Browse homes</a></div>`;
      return;
    }
    savedBody.innerHTML = items.map((l) => `
      <div class="saved-item">
        <div class="saved-item__thumb media" aria-hidden="true">${houseArt(l.art)}</div>
        <div class="saved-item__info">
          <button class="saved-item__open" type="button" data-open="${l.id}">${esc(l.title)}</button>
          <span class="saved-item__price">${priceText(l)}</span>
          <span class="saved-item__addr">${esc(l.address)}</span>
          <button class="saved-item__remove" type="button" data-save="${l.id}" aria-label="Remove ${esc(l.title)} from saved homes">Remove</button>
        </div>
      </div>`).join('');
  }

  function updateSavedUI() {
    const n = saved.size;
    $$('[data-saved-count]').forEach((b) => {
      b.textContent = n;
      b.hidden = n === 0;
      if (n > lastSavedCount) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
    });
    lastSavedCount = n;
    $('[data-saved-count-text]').textContent = n ? `(${n})` : '';
    $$('.heart[data-save], .pm__save[data-save]').forEach((btn) => {
      const on = saved.has(btn.dataset.save);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const lab = $('.pm__save-label', btn);
      if (lab) lab.textContent = on ? 'Saved' : 'Save';
    });
    renderSavedDrawer();
  }

  function initSaved() {
    $$('[data-open-saved]').forEach((btn) => btn.addEventListener('click', () => Layers.open(savedDrawer, { opener: btn })));
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-save]');
      if (!btn) return;
      const inDrawer = savedDrawer.contains(btn);
      toggleSaved(btn.dataset.save);
      if (inDrawer) { const next = $('.saved-item__open, .saved-empty a', savedDrawer) || $('[data-close]', savedDrawer); next.focus(); }
    });
    $('#saved-clear').addEventListener('click', () => { saved.clear(); store.set(SAVED_KEY, []); announce('Cleared saved homes'); updateSavedUI(); $('[data-close]', savedDrawer).focus(); });
    $('#saved-enquire').addEventListener('click', () => {
      const titles = LISTINGS.filter((l) => saved.has(l.id)).map((l) => `${l.title} (${l.address})`);
      const msg = $('#c-msg');
      if (!msg.value.trim()) msg.value = `Hello, I would like to ask about these homes: ${titles.join('; ')}.`;
      Layers.close({ restore: false });
      scrollToEl($('#contact'));
    });
    updateSavedUI();
  }

  /* ======================================================================
     6. LISTINGS: filters, cards, FLIP reflow
     ====================================================================== */
  const PRICE_RANGE = {
    sale: { min: 300000, max: 2500000, step: 50000 },
    rent: { min: 1500, max: 7000, step: 100 }
  };
  const state = { status: 'sale', types: new Set(), maxPrice: PRICE_RANGE.sale.max, beds: 0, sort: 'newest', q: '', area: '', view: 'grid' };
  const grid = $('#listings-grid');
  const cards = new Map();
  let firstRender = true;

  function cardHTML(l, index) {
    const a = areaOf(l.area);
    const price = l.status === 'rent' ? `${money(l.price)}<small> / mo</small>` : money(l.price);
    return `
      <article class="card" data-id="${l.id}">
        <div class="card__media media" aria-hidden="true">${houseArt(l.art)}</div>
        <div class="card__badges"><span class="card__badge">${l.status === 'sale' ? 'For sale' : 'For rent'}</span>${l.days <= 7 ? '<span class="card__badge card__badge--new">New</span>' : ''}</div>
        <button class="heart" type="button" data-save="${l.id}" aria-pressed="false" aria-label="Save ${esc(l.title)}">${icon('heart', 'icon-off')}${icon('heart-fill', 'icon-on')}</button>
        <div class="card__body">
          <p class="card__price">${price}</p>
          <h3 class="card__title"><button class="card__open" type="button" data-open="${l.id}">${esc(l.title)}</button></h3>
          <p class="card__addr">${icon('pin')}<span>${esc(l.address)}, ${esc(a.name)}</span></p>
          <ul class="specs" aria-label="Key details">
            <li>${icon('bed')}<span>${l.beds} bed</span></li>
            <li>${icon('bath')}<span>${l.baths} bath</span></li>
            <li>${icon('size')}<span>${num(l.sqft)} sq ft</span></li>
          </ul>
        </div>
      </article>`;
  }

  function buildCards() {
    LISTINGS.forEach((l, i) => {
      const li = document.createElement('li');
      li.dataset.reveal = '';
      li.style.setProperty('--i', i % 3);
      li.innerHTML = cardHTML(l, i);
      cards.set(l.id, li);
      grid.appendChild(li);
    });
  }

  function matches(l) {
    if (l.status !== state.status) return false;
    if (state.types.size && !state.types.has(l.type)) return false;
    if (state.maxPrice < PRICE_RANGE[state.status].max && l.price > state.maxPrice) return false;
    if (l.beds < state.beds) return false;
    if (state.area && l.area !== state.area) return false;
    if (state.q) {
      const hay = [l.title, l.address, areaOf(l.area).name, l.type, l.desc, l.amenities.join(' ')].join(' ').toLowerCase();
      if (!state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  }

  const SORTS = {
    newest: (a, b) => a.days - b.days,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    size: (a, b) => b.sqft - a.sqft
  };

  function updateListings({ animate = true } = {}) {
    const doAnimate = animate && !firstRender && !reduceMotion.matches;
    const before = new Map();
    if (doAnimate) cards.forEach((li, id) => { if (!li.hidden) before.set(id, li.getBoundingClientRect()); });

    const list = LISTINGS.filter(matches).sort(SORTS[state.sort]);
    const ids = new Set(list.map((l) => l.id));
    list.forEach((l) => { const li = cards.get(l.id); li.hidden = false; grid.appendChild(li); });
    cards.forEach((li, id) => { if (!ids.has(id)) { li.hidden = true; grid.appendChild(li); } });
    grid.classList.toggle('listings-grid--list', state.view === 'list');

    if (!firstRender) cards.forEach((li) => { if (li.hasAttribute('data-reveal')) { pendingReveal.delete(li); li.removeAttribute('data-reveal'); } });

    if (doAnimate) {
      const ease = 'cubic-bezier(.2,.7,.2,1)';
      list.forEach((l, i) => {
        const li = cards.get(l.id), b = before.get(l.id);
        if (b) {
          const r = li.getBoundingClientRect(), dx = b.left - r.left, dy = b.top - r.top;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing: ease });
        } else {
          li.animate([{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: Math.min(i, 6) * 45, easing: ease, fill: 'backwards' });
        }
      });
    }

    const n = list.length;
    const noun = n === 1 ? 'home' : 'homes';
    const where = state.area ? ` in ${areaOf(state.area).name}` : '';
    $('#result-count').textContent = `${n} ${noun} ${state.status === 'sale' ? 'for sale' : 'to rent'}${where}`;
    grid.hidden = n === 0;
    $('#empty').hidden = n !== 0;
    $('#empty-text').textContent = state.q
      ? `Nothing matches "${state.q}" with these filters. Try a shorter keyword or widen the price range.`
      : 'Widen the price range, drop a property type or clear the neighbourhood filter to see more homes.';
    const chip = $('#area-chip');
    chip.hidden = !state.area;
    if (state.area) {
      chip.textContent = areaOf(state.area).name;
      chip.setAttribute('aria-label', `Neighbourhood: ${areaOf(state.area).name}. Remove filter`);
    }
    firstRender = false;
  }

  function syncFilterControls() {
    const r = PRICE_RANGE[state.status];
    $$('#f-status .seg__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.status === state.status)));
    $$('#f-types .chip').forEach((b) => b.setAttribute('aria-pressed', String(state.types.has(b.dataset.type))));
    $$('#f-beds .chip').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.beds) === state.beds)));
    const slider = $('#f-price');
    slider.min = r.min; slider.max = r.max; slider.step = r.step; slider.value = state.maxPrice;
    slider.style.setProperty('--fill', `${((state.maxPrice - r.min) / (r.max - r.min)) * 100}%`);
    $('#f-price-out').textContent = state.maxPrice >= r.max ? 'Any price' : `Up to ${money(state.maxPrice)}`;
    $('#f-sort').value = state.sort;
    $('#f-q').value = state.q;
    $$('.view-toggle button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  }

  /* Public entry point used by the hero search and the neighbourhood map */
  function applyFilters(next) {
    if (next.status && next.status !== state.status) { state.status = next.status; state.maxPrice = PRICE_RANGE[state.status].max; }
    if ('types' in next) state.types = new Set(next.types);
    if ('maxPrice' in next) state.maxPrice = Math.min(PRICE_RANGE[state.status].max, next.maxPrice);
    if ('beds' in next) state.beds = next.beds;
    if ('area' in next) state.area = next.area;
    if ('q' in next) state.q = next.q;
    syncFilterControls();
    updateListings();
  }

  function resetFilters() {
    state.sort = 'newest';
    applyFilters({ types: [], maxPrice: PRICE_RANGE[state.status].max, beds: 0, area: '', q: '' });
  }

  function initListings() {
    buildCards();
    $('[data-live-count]').textContent = LISTINGS.length;

    $('#f-status').addEventListener('click', (e) => {
      const b = e.target.closest('.seg__btn');
      if (b) applyFilters({ status: b.dataset.status });
    });
    $('#f-types').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      const t = new Set(state.types);
      if (t.has(b.dataset.type)) t.delete(b.dataset.type); else t.add(b.dataset.type);
      applyFilters({ types: t });
    });
    $('#f-beds').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (b) applyFilters({ beds: Number(b.dataset.beds) });
    });
    $('#f-price').addEventListener('input', (e) => applyFilters({ maxPrice: Number(e.target.value) }));
    $('#f-sort').addEventListener('change', (e) => { state.sort = e.target.value; updateListings(); });
    let debounce;
    $('#f-q').addEventListener('input', (e) => { clearTimeout(debounce); const v = e.target.value.trim(); debounce = setTimeout(() => { state.q = v; updateListings(); }, 140); });
    $('#f-reset').addEventListener('click', resetFilters);
    $('#empty-reset').addEventListener('click', resetFilters);
    $('#area-chip').addEventListener('click', () => applyFilters({ area: '' }));
    $$('.view-toggle button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; syncFilterControls(); updateListings(); }));
    const filters = $('#filters');
    const toggle = $('#filters-toggle');
    toggle.addEventListener('click', () => { const open = filters.classList.toggle('is-open'); toggle.setAttribute('aria-expanded', String(open)); });

    syncFilterControls();
    updateListings({ animate: false });
  }

  /* ======================================================================
     7. HERO SEARCH PANEL
     ====================================================================== */
  const PRICE_STEPS = {
    sale: [500000, 750000, 1000000, 1500000, 2000000],
    rent: [2000, 2500, 3000, 4000, 5000]
  };

  function initSearch() {
    const tabs = $$('.search__tab');
    const findForm = $('#spanel-find');
    const sellForm = $('#spanel-sell');
    const areaSel = $('#s-area');
    const priceSel = $('#s-price');
    let mode = 'sale';

    areaSel.innerHTML = '<option value="">Anywhere in Alderbrook</option>' + AREAS.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
    const fillPrices = () => {
      priceSel.innerHTML = '<option value="">Any price</option>' + PRICE_STEPS[mode].map((p) => `<option value="${p}">Up to ${money(p)}</option>`).join('');
    };

    function setMode(next, focusTab) {
      mode = next;
      tabs.forEach((t) => { const on = t.dataset.mode === mode; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focusTab) t.focus(); });
      const selling = mode === 'sell';
      findForm.hidden = selling;
      sellForm.hidden = !selling;
      if (!selling) { fillPrices(); findForm.setAttribute('aria-labelledby', `stab-${mode}`); }
    }

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setMode(t.dataset.mode));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); setMode(tabs[(i + k + tabs.length) % tabs.length].dataset.mode, true); }
        if (e.key === 'Home') { e.preventDefault(); setMode(tabs[0].dataset.mode, true); }
        if (e.key === 'End') { e.preventDefault(); setMode(tabs[tabs.length - 1].dataset.mode, true); }
      });
    });

    findForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const type = $('#s-type').value;
      applyFilters({
        status: mode,
        area: areaSel.value,
        types: type ? [type] : [],
        maxPrice: priceSel.value ? Number(priceSel.value) : PRICE_RANGE[mode].max,
        beds: Number($('#s-beds').value),
        q: ''
      });
      scrollToEl($('#listings'));
    });

    sellForm.addEventListener('submit', (e) => {
      e.preventDefault();
      $('#v-address').value = $('#s-address').value.trim();
      scrollToEl($('#valuation'));
      setTimeout(() => ($('#v-address').value ? $('#v-area') : $('#v-address')).focus({ preventScroll: true }), reduceMotion.matches ? 0 : 500);
    });

    $('#mb-search').addEventListener('click', () => setTimeout(() => $('.search__tab[aria-selected="true"]').focus({ preventScroll: true }), reduceMotion.matches ? 0 : 450));
    setMode('sale');
  }

  /* ======================================================================
     8. PROPERTY DETAIL MODAL
     ====================================================================== */
  const propertyModal = $('#property-modal');
  const pmBody = $('#pm-body');

  const VIEW_LABELS = ['Exterior', 'Living space', 'Floor plan'];
  function viewArt(l, i, labelled) {
    const label = labelled ? `${l.title}: ${VIEW_LABELS[i].toLowerCase()} (illustration)` : '';
    if (i === 0) return houseArt(l.art, { label });
    if (i === 1) return interiorArt(l.art, { label });
    return planArt(l, { label });
  }

  function dateOptions() {
    const out = [];
    const base = new Date();
    for (let i = 1; i <= 7; i++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      out.push({
        value: d.toISOString().slice(0, 10),
        dow: d.toLocaleDateString(LOCALE, { weekday: 'short' }),
        day: d.getDate(),
        mon: d.toLocaleDateString(LOCALE, { month: 'short' }),
        long: d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
      });
    }
    return out;
  }

  function propertyHTML(l) {
    const a = areaOf(l.area), agent = agentOf(l.agent), first = agent.name.split(' ')[0];
    const price = l.status === 'rent' ? `${money(l.price)}<small> / month</small>` : money(l.price);
    const facts = [
      ['bed', 'Bedrooms', l.beds], ['bath', 'Bathrooms', l.baths], ['size', 'Interior', `${num(l.sqft)} sq ft`],
      ['home', 'Type', l.type], ['calendar', 'Built', l.year], ['car', 'Parking', l.parking ? `${l.parking} ${l.parking === 1 ? 'space' : 'spaces'}` : 'Street']
    ];
    const times = ['9:00', '10:30', '12:00', '14:00', '16:30', '18:00'];
    const dates = dateOptions();

    const sidePanel = l.status === 'sale' ? `
      <section class="panel calc" aria-labelledby="calc-title">
        <h3 id="calc-title">Mortgage calculator</h3>
        <p class="panel__sub">Estimate your monthly repayment. Figures are illustrative only.</p>
        <form class="calc__grid" id="calc-form" novalidate>
          <div class="field field--wide"><label for="calc-price">Home price</label><input id="calc-price" type="number" inputmode="numeric" min="50000" step="5000" value="${l.price}"></div>
          <div class="field field--wide"><label for="calc-down">Down payment <output id="calc-down-out" for="calc-down" aria-live="off"></output></label><input id="calc-down" class="range" type="range" min="5" max="50" step="1" value="20"></div>
          <div class="field"><label for="calc-rate">Interest rate (%)</label><input id="calc-rate" type="number" inputmode="decimal" min="0" max="20" step="0.05" value="6.25"></div>
          <div class="field"><label for="calc-term">Loan term</label><div class="select"><select id="calc-term"><option value="15">15 years</option><option value="20">20 years</option><option value="25">25 years</option><option value="30" selected>30 years</option></select>${icon('chevron')}</div></div>
        </form>
        <div class="calc__result">
          <div>
            <p class="calc__label">Estimated monthly payment</p>
            <p class="calc__pay" id="calc-pay" aria-live="polite"></p>
            <ul class="calc__legend">
              <li><i class="swatch" aria-hidden="true"></i>Principal<b id="calc-prin"></b></li>
              <li><i class="swatch swatch--int" aria-hidden="true"></i>Interest<b id="calc-int"></b></li>
              <li>Total repaid<b id="calc-total"></b></li>
            </ul>
          </div>
          <div class="donut-wrap"><svg class="donut" viewBox="0 0 120 120" aria-hidden="true"><circle class="donut__int" cx="60" cy="60" r="48"/><circle class="donut__prin" id="calc-arc" cx="60" cy="60" r="48" stroke-dasharray="0 302"/></svg><span id="calc-pct" aria-hidden="true"></span></div>
        </div>
        <p class="calc__note">Principal and interest only. Taxes, insurance and fees are not included.</p>
      </section>` : `
      <section class="panel" aria-labelledby="movein-title">
        <h3 id="movein-title">Move-in costs</h3>
        <div class="movein">
          <div><span>First month's rent</span><span>${money(l.price)}</span></div>
          <div><span>Security deposit (one month)</span><span>${money(l.price)}</span></div>
          <div><span>Due at move-in</span><span>${money(l.price * 2)}</span></div>
        </div>
        <p class="calc__note">Applicants should show annual income of about ${money(l.price * 36)} (three times the monthly rent).</p>
      </section>`;

    return `
      <div class="pm__main">
        <div>
          <div class="pm__stage media" id="pm-stage">${viewArt(l, 0, true)}</div>
          <div class="pm__thumbs" role="group" aria-label="Gallery views">
            ${VIEW_LABELS.map((lab, i) => `<button class="pm__thumb" type="button" data-view="${i}" aria-pressed="${i === 0}"><span class="media" aria-hidden="true">${viewArt(l, i, false)}</span><span>${lab}</span></button>`).join('')}
          </div>
        </div>
        <div class="pm__head">
          <span class="pm__status">${l.status === 'sale' ? 'For sale' : 'For rent'} in ${esc(a.name)}</span>
          <h2 class="pm__title" id="pm-title">${esc(l.title)}</h2>
          <p class="pm__addr">${icon('pin')}<span>${esc(l.address)}, ${esc(a.name)}</span></p>
          <div class="pm__row">
            <p class="pm__price">${price}</p>
            <button class="pm__save" type="button" data-save="${l.id}" aria-pressed="${saved.has(l.id)}">${icon('heart', 'icon-off')}${icon('heart-fill', 'icon-on')}<span class="pm__save-label">${saved.has(l.id) ? 'Saved' : 'Save'}</span></button>
          </div>
        </div>
        <dl class="facts">${facts.map(([ic, k, v]) => `<div class="fact"><dt>${icon(ic)}${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <section class="pm__section" aria-labelledby="pm-about"><h3 id="pm-about">About this home</h3><p>${esc(l.desc)}</p></section>
        <section class="pm__section" aria-labelledby="pm-feat"><h3 id="pm-feat">Features</h3><ul class="amen">${l.amenities.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></section>
        <p class="pm__agent">Listed by ${esc(agent.name)}, ${esc(agent.role.toLowerCase())}.</p>
      </div>
      <div class="pm__side">
        ${sidePanel}
        <section class="panel viewing" aria-labelledby="view-title">
          <h3 id="view-title">Schedule a viewing</h3>
          <form class="form" id="view-form" novalidate>
            <fieldset class="field">
              <legend>Pick a day</legend>
              <div class="dates">
                ${dates.map((d) => `<label class="date"><input type="radio" name="day" value="${d.long}" required data-label="a day"><span>${d.dow}<b>${d.day}</b>${d.mon}</span></label>`).join('')}
              </div>
            </fieldset>
            <div class="field"><label for="vw-time">Time</label><div class="select"><select id="vw-time" name="time">${times.map((t) => `<option>${t}</option>`).join('')}</select>${icon('chevron')}</div></div>
            <div class="field"><label for="vw-name">Full name</label><input id="vw-name" name="name" type="text" required autocomplete="name" data-label="your name"></div>
            <div class="field-row">
              <div class="field"><label for="vw-email">Email</label><input id="vw-email" name="email" type="email" required autocomplete="email" data-label="your email address"></div>
              <div class="field"><label for="vw-phone">Phone <span class="opt">(optional)</span></label><input id="vw-phone" name="phone" type="tel" autocomplete="tel" pattern="[0-9+\\-\\(\\)\\s]{7,}" data-pattern-msg="Enter a phone number with at least 7 digits"></div>
            </div>
            <!-- Wire to your booking endpoint here (see README: "Wiring the forms") -->
            <button class="btn btn--dark" type="submit"><span>Request this viewing</span>${icon('arrow')}</button>
            <div class="form-success" hidden tabindex="-1" role="status">
              <span class="form-success__icon" aria-hidden="true">${icon('check')}</span>
              <h3>Viewing requested</h3>
              <p data-msg>${esc(first)} will confirm by email within a few hours.</p>
            </div>
          </form>
        </section>
      </div>`;
  }

  function bindCalc() {
    const price = $('#calc-price'), down = $('#calc-down'), rate = $('#calc-rate'), term = $('#calc-term');
    if (!price) return;
    const C = 2 * Math.PI * 48;
    const run = () => {
      const p = Math.max(0, Number(price.value) || 0);
      const pct = Number(down.value);
      const r = Math.max(0, Number(rate.value) || 0) / 100 / 12;
      const n = Number(term.value) * 12;
      const loan = p * (1 - pct / 100);
      const pay = r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
      const total = pay * n, interest = total - loan;
      const share = total > 0 ? loan / total : 1;
      down.style.setProperty('--fill', `${((pct - 5) / 45) * 100}%`);
      $('#calc-down-out').textContent = `${pct}% (${money(p * pct / 100)})`;
      $('#calc-pay').innerHTML = `${money(pay)}<small> / month</small>`;
      $('#calc-prin').textContent = money(loan);
      $('#calc-int').textContent = money(interest);
      $('#calc-total').textContent = money(total);
      $('#calc-arc').setAttribute('stroke-dasharray', `${(share * C).toFixed(1)} ${C.toFixed(1)}`);
      $('#calc-pct').textContent = `${Math.round((1 - share) * 100)}%`;
    };
    [price, down, rate, term].forEach((el) => el.addEventListener('input', run));
    $('#calc-form').addEventListener('submit', (e) => e.preventDefault());
    run();
  }

  function openProperty(id, opener) {
    const l = listingOf(id);
    if (!l) return;
    pmBody.innerHTML = propertyHTML(l);
    const stage = $('#pm-stage', pmBody);
    $$('.pm__thumb', pmBody).forEach((btn) => btn.addEventListener('click', () => {
      $$('.pm__thumb', pmBody).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      stage.innerHTML = viewArt(l, Number(btn.dataset.view), true);
    }));
    bindCalc();
    const agent = agentOf(l.agent);
    bindForm($('#view-form', pmBody), () => {
      const d = $('input[name="day"]:checked', pmBody).value, t = $('#vw-time', pmBody).value;
      return `You asked to see ${l.title} on ${d} at ${t}. ${agent.name.split(' ')[0]} will confirm by email within a few hours.`;
    });
    Layers.open(propertyModal, { opener, focusEl: $('.modal__dialog', propertyModal) });
    propertyModal.scrollTop = 0;
  }

  function initProperty() {
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open], [data-open-listing]');
      if (!trigger) return;
      const id = trigger.dataset.open || trigger.dataset.openListing;
      const opener = savedDrawer.contains(trigger) ? Layers.opener() : trigger;
      openProperty(id, opener);
    });
  }

  /* ======================================================================
     9. NEIGHBOURHOOD MAP
     ====================================================================== */
  function initHood() {
    const pinsWrap = $('#hood-pins');
    const regions = $$('.regions [data-area]');
    const route = $('#hood-route');
    const meter = $('#hood-meter'), bar = $('#hood-bar');
    let currentId = AREAS[0].id;

    pinsWrap.innerHTML = AREAS.map((a) => `
      <button class="hpin${a.pin.x > 60 ? ' hpin--left' : ''}" type="button" data-area="${a.id}" aria-pressed="false" style="left:${a.pin.x}%;top:${a.pin.y}%">
        <svg class="hpin__icon" viewBox="0 0 38 46" aria-hidden="true"><path d="M19 1C9.600 1 2 8.300 2 17.300 2 30 19 45 19 45s17-15 17-27.700C36 8.300 28.400 1 19 1z"/><circle cx="19" cy="17" r="6.500"/></svg>
        <span class="hpin__label">${esc(a.name)}</span>
      </button>`).join('');

    function select(id, animate) {
      currentId = id;
      const a = areaOf(id);
      $$('.hpin', pinsWrap).forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.area === id)));
      regions.forEach((r) => r.classList.toggle('is-active', r.dataset.area === id));
      $('#hood-name').textContent = a.name;
      $('#hood-vibe').textContent = a.vibe;
      $('#hood-tags').innerHTML = a.highlights.map((h) => `<li>${esc(h)}</li>`).join('');
      const count = LISTINGS.filter((l) => l.area === id).length;
      $('#hood-link span').textContent = `View ${count} ${count === 1 ? 'listing' : 'listings'} in ${a.name}`;
      meter.setAttribute('aria-valuenow', a.walk);
      meter.setAttribute('aria-valuetext', `${a.walk} out of 100`);

      /* dotted route from the pin to the Civic Centre */
      const px = a.pin.x * 8, py = a.pin.y * 5.6, cx = 400, cy = 314;
      const mx = (px + cx) / 2 - (cy - py) * 0.18, my = (py + cy) / 2 + (cx - px) * 0.18;
      route.setAttribute('d', `M${px} ${py}Q${mx} ${my} ${cx} ${cy}`);

      const set = (t) => {
        $('#hood-price').textContent = money(a.avgPrice * t);
        $('#hood-commute').textContent = Math.round(a.commute * t);
        $('#hood-walk').textContent = Math.round(a.walk * t);
      };
      if (animate) {
        bar.style.width = '0%';
        tween(900, set);
        setTimeout(() => { bar.style.width = `${a.walk}%`; }, 40);
      } else { set(1); bar.style.width = `${a.walk}%`; }
    }

    pinsWrap.addEventListener('click', (e) => { const p = e.target.closest('.hpin'); if (p) select(p.dataset.area, true); });
    regions.forEach((r) => r.addEventListener('click', () => select(r.dataset.area, true)));

    $('#hood-link').addEventListener('click', () => {
      const hasSale = LISTINGS.some((l) => l.area === currentId && l.status === 'sale');
      const hasRent = LISTINGS.some((l) => l.area === currentId && l.status === 'rent');
      const status = state.status === 'sale' && !hasSale && hasRent ? 'rent' : state.status === 'rent' && !hasRent && hasSale ? 'sale' : state.status;
      applyFilters({ status, area: currentId, types: [], maxPrice: PRICE_RANGE[status].max, beds: 0, q: '' });
    });

    select(currentId, false);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { select(currentId, true); io.disconnect(); } }, { threshold: 0.4 });
      io.observe($('#hood-panel'));
    }
  }

  /* ======================================================================
     10. TABS (how it works)
     ====================================================================== */
  function initTabs() {
    const tabs = $$('.tabs__tab');
    const activate = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (move) { e.preventDefault(); activate(tabs[(i + move + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); activate(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); activate(tabs[tabs.length - 1], true); }
      });
    });
  }

  /* ======================================================================
     11. HOME VALUATION
     ====================================================================== */
  const TYPE_FACTOR = { House: 1, Apartment: 0.92, Villa: 1.35, Townhouse: 0.97 };

  function initValuation() {
    const form = $('#val-form');
    const areaSel = $('#v-area');
    areaSel.innerHTML = '<option value="">Choose a neighbourhood</option>' + AREAS.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
    const out = $('#val-out'), idle = $('#val-idle');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;
      const a = areaOf(areaSel.value);
      const size = Number($('#v-size').value);
      const beds = Number($('#v-beds').value);
      const cond = Number($('#v-cond').value);
      const mid = Math.round((a.ppsf * size * TYPE_FACTOR[$('#v-type').value] * (1 + (beds - 3) * 0.025) * cond) / 5000) * 5000;
      const low = Math.round((mid * 0.94) / 5000) * 5000, high = Math.round((mid * 1.06) / 5000) * 5000;

      idle.hidden = true;
      out.hidden = false;
      $('#val-for').textContent = $('#v-address').value.trim();
      $('#val-note').textContent = `Based on recent sales in ${a.name} at about ${money(a.ppsf)} per sq ft, adjusted for type, bedrooms and condition. An agent visit refines this figure.`;
      $('#val-sr').textContent = `Estimated value ${money(low)} to ${money(high)}.`;
      const fill = $('#val-fill');
      fill.style.width = '0%';
      setTimeout(() => { fill.style.width = '84%'; }, 40);
      tween(1300, (t) => { $('#val-low').textContent = money(low * t); $('#val-high').textContent = money(high * t); });
      if (window.matchMedia('(max-width: 959px)').matches) $('#val-result').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      out.focus({ preventScroll: true });
    });

    bindForm($('#lead-form'), (data) => `We will email your full valuation for ${$('#v-address').value.trim()} to ${data.email} within one working day.`);
  }

  /* ======================================================================
     12. AGENTS AND AGENT MESSAGE MODAL
     ====================================================================== */
  function initAgents() {
    $('#agents-grid').innerHTML = AGENTS.map((a, i) => {
      const first = a.name.split(' ')[0];
      return `
      <li class="agent" data-reveal style="--i:${i}">
        <div class="agent__art media" aria-hidden="true">${avatarArt(a.avatar)}</div>
        <div class="agent__body">
          <div><h3 class="agent__name">${esc(a.name)}</h3><p class="agent__role">${esc(a.role)}</p></div>
          <p class="agent__areas">${icon('pin')}<span>${esc(a.areas)}</span></p>
          <ul class="agent__chips" aria-label="Specialties">${a.specialties.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
          <p class="agent__langs">Speaks ${a.languages.join(', ')}</p>
          <dl class="agent__stats">
            <div><dt>Homes closed</dt><dd>${a.sold}</dd></div>
            <div><dt>Rating</dt><dd>${a.rating}</dd></div>
            <div><dt>Years</dt><dd>${a.years}</dd></div>
          </dl>
          <button class="btn btn--dark" type="button" data-contact="${a.id}"><span>Contact ${esc(first)}</span>${icon('arrow')}</button>
        </div>
      </li>`;
    }).join('');

    const modal = $('#agent-modal');
    const form = $('#agent-form');
    bindForm(form, () => `Your message is on its way to ${$('#am-title').textContent.replace('Message ', '')}. Expect a reply today.`);

    $('#agents-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-contact]');
      if (!btn) return;
      const a = agentOf(btn.dataset.contact), first = a.name.split(' ')[0];
      resetForm(form);
      $('#am-title').textContent = `Message ${first}`;
      $('#am-role').textContent = `${a.role}, ${a.areas}`;
      $('#am-avatar').innerHTML = avatarArt(a.avatar);
      $('#a-msg').value = `Hi ${first}, I would like to talk about homes in ${a.areas}. Could we speak this week?`;
      Layers.open(modal, { opener: btn, focusEl: $('#a-name') });
    });
  }

  /* ======================================================================
     13. TESTIMONIALS CAROUSEL
     ====================================================================== */
  function initCarousel() {
    $$('[data-listing-art]').forEach((el) => { const l = listingOf(el.dataset.listingArt); if (l) el.innerHTML = houseArt(l.art); });
    const track = $('#car-track');
    const slides = $$('.slide', track);
    const dotsWrap = $('#car-dots');
    let index = 0;

    dotsWrap.innerHTML = slides.map((_, i) => `<button class="dot" type="button" aria-label="Show review ${i + 1} of ${slides.length}"></button>`).join('');
    const dots = $$('.dot', dotsWrap);

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      slides.forEach((s, k) => {
        const on = k === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        s.inert = !on;
      });
      dots.forEach((d, k) => { if (k === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    $('#car-prev').addEventListener('click', () => { track.setAttribute('aria-live', 'polite'); go(index - 1); });
    $('#car-next').addEventListener('click', () => { track.setAttribute('aria-live', 'polite'); go(index + 1); });
    dots.forEach((d, i) => d.addEventListener('click', () => { track.setAttribute('aria-live', 'polite'); go(i); }));
    $('.carousel').addEventListener('keydown', (e) => {
      if (!e.target.closest('.carousel__controls')) return;
      if (e.key === 'ArrowLeft') { track.setAttribute('aria-live', 'polite'); go(index - 1); }
      if (e.key === 'ArrowRight') { track.setAttribute('aria-live', 'polite'); go(index + 1); }
    });
    let startX = null;
    const vp = $('.carousel__viewport');
    vp.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    vp.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    });
    vp.addEventListener('pointercancel', () => { startX = null; });
    go(0);
  }

  /* ======================================================================
     14. FAQ ACCORDION
     ====================================================================== */
  function initFaq() {
    const buttons = $$('.faq__q');
    const setOpen = (btn, open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.closest('.faq__item').classList.toggle('is-open', open);
    };
    buttons.forEach((btn, i) => {
      setOpen(btn, i === 0);
      btn.addEventListener('click', () => setOpen(btn, btn.getAttribute('aria-expanded') !== 'true'));
      btn.addEventListener('keydown', (e) => {
        const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        buttons[(to + buttons.length) % buttons.length].focus();
      });
    });
  }

  /* ======================================================================
     15. FORMS: validation, inline errors and success states
     All forms are front-end only. Replace the marked line in bindForm
     with a real request (fetch, Formspree, Netlify Forms, your CRM).
     ====================================================================== */
  function messageFor(el) {
    const v = el.validity;
    if (v.valid) return '';
    const label = el.dataset.label || 'this field';
    if (v.valueMissing) return el.type === 'radio' ? 'Pick a day for your viewing' : el.tagName === 'SELECT' ? `Choose ${label}` : `Enter ${label}`;
    if (v.typeMismatch) return 'Enter a valid email address, like name@example.com';
    if (v.patternMismatch) return el.dataset.patternMsg || 'Check this value and try again';
    if (v.rangeUnderflow || v.rangeOverflow) return `Enter ${label} between ${el.min} and ${el.max}`;
    if (v.badInput) return `Enter ${label} as a number`;
    return 'Check this value and try again';
  }

  function errorHost(el) { return el.closest('.field') || el.closest('fieldset') || el.parentElement; }

  function showError(el, msg) {
    const host = errorHost(el);
    let err = $('.field__error', host);
    if (!err) {
      err = document.createElement('p');
      err.className = 'field__error';
      err.id = `${(el.form && el.form.id) || 'f'}-${el.name || el.id}-err`;
      host.appendChild(err);
    }
    err.textContent = msg;
    host.classList.add('field--invalid');
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', err.id);
  }

  function clearError(el) {
    if (!el || !el.matches || !el.matches('input, select, textarea')) return;
    const host = errorHost(el);
    const err = $('.field__error', host);
    if (err) err.remove();
    host.classList.remove('field--invalid');
    $$('[aria-invalid]', host).forEach((x) => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  }

  function validateForm(form) {
    let first = null;
    const seen = new Set();
    $$('input, select, textarea', form).forEach((el) => {
      if (el.disabled || el.type === 'hidden') return;
      if (el.type === 'radio') { if (seen.has(el.name)) return; seen.add(el.name); }
      const msg = messageFor(el);
      if (msg) { showError(el, msg); first = first || el; } else clearError(el);
    });
    if (first) { first.focus(); return false; }
    return true;
  }

  function resetForm(form) {
    form.reset();
    form.classList.remove('is-sent');
    const ok = $('.form-success', form);
    if (ok) ok.hidden = true;
    $$('input, select, textarea', form).forEach(clearError);
  }

  function bindForm(form, onValid) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;
      const data = Object.fromEntries(new FormData(form));
      /* >>> REAL ENDPOINT GOES HERE <<<
         e.g. fetch('https://your-endpoint.example/enquiry', { method: 'POST', body: new FormData(form) })
         then show the success state in .then(). The template simulates success immediately. */
      const msg = onValid ? onValid(data) : '';
      const ok = $('.form-success', form);
      if (ok) {
        if (msg) $('[data-msg]', ok).textContent = msg;
        form.classList.add('is-sent');
        ok.hidden = false;
        ok.focus();
      }
    });
    form.addEventListener('input', (e) => clearError(e.target));
    form.addEventListener('change', (e) => clearError(e.target));
    form.addEventListener('click', (e) => { if (e.target.closest('[data-reset]')) { resetForm(form); const f = $('input, textarea', form); if (f) f.focus(); } });
  }

  function initContactForm() {
    bindForm($('#contact-form'), (data) => `Thanks ${data.name.split(' ')[0]}. An agent will reply to ${data.email} within one working day.`);
  }

  /* ======================================================================
     16. INIT
     ====================================================================== */
  function init() {
    $('#year').textContent = new Date().getFullYear();
    $$('[data-money]').forEach((el) => { el.textContent = money(el.dataset.money); });
    initListings();
    initSaved();
    initProperty();
    initSearch();
    initHood();
    initTabs();
    initValuation();
    initAgents();
    initCarousel();
    initFaq();
    initContactForm();
    initHeader();
    initReveal();
  }

  init();
})();
