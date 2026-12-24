/* Writes every public page of the site. Run it from the repository folder:
     node build/build.js           uses the saved copy of the content in build/data
     node build/build.js --pull    downloads the current content first
   The text of the pages is in build/pages.js. Do not edit the generated HTML files by hand. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = require('../assets/js/render.js');
const root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p);
const read = f => fs.readFileSync(at(f), 'utf8');
const TABLES = { videos: 'videos', web: 'web_projects', gallery: 'gallery_items', quotes: 'testimonials' };
const SITE = 'https://macaraegianjay.dpdns.org/';

async function pull() {
    const cfg = {}; new Function('window', read('assets/js/config.js'))(cfg);
    const { supabaseUrl, supabaseKey } = cfg.SITE_CONFIG;
    await Promise.all(Object.values(TABLES).map(async t => {
        const r = await fetch(`${supabaseUrl}/rest/v1/${t}?select=*&published=eq.true&order=sort.asc`, { headers: { apikey: supabaseKey } });
        if (!r.ok) throw new Error(`${t}: ${r.status}`);
        fs.writeFileSync(at('build/data', t + '.json'), JSON.stringify(await r.json(), null, 1) + '\n');
    }));
}
const minify = (f, loader) => {
    let esbuild; try { esbuild = require('esbuild'); } catch (e) { return read(f); }
    return esbuild.transformSync(read(f), { minify: true, target: loader === 'js' ? 'es2019' : undefined, loader }).code;
};

(async () => {
    if (process.argv.includes('--pull')) await pull();
    const data = {};
    for (const [k, t] of Object.entries(TABLES)) data[k] = JSON.parse(read(`build/data/${t}.json`));

    fs.writeFileSync(at('assets/css/site.min.css'), minify('assets/css/site.css', 'css'));
    fs.writeFileSync(at('assets/js/site.min.js'), minify('assets/js/render.js', 'js') + minify('assets/js/site.js', 'js'));
    const v = f => f + '?v=' + crypto.createHash('md5').update(fs.readFileSync(at(f))).digest('hex').slice(0, 8);

    const pages = require('./pages.js');
    for (const p of pages) {
        const base = p.base !== undefined ? p.base : '../'.repeat(p.file.split('/').length - 1);
        const list = (name, cls, tag = 'div', attrs = '') => { const html = R.LISTS[name](data, base); return `<${tag} class="${cls}" data-list="${name}" data-hash="${R.hash(html)}"${attrs}>${html}</${tag}>`; };
        const ctx = { base, data, list, R, count: k => `<span data-count="${k}">${R.counts(data)[k]}</span>` };
        const canonical = SITE + (p.file === 'index.html' ? '' : p.file);
        const nav = [['projects.html', 'Work', 'work'], ['about.html', 'About', 'about'], ['contact.html', 'Contact', 'contact']]
            .map(([h, t, k]) => `<a href="${base}${h}"${p.nav === k ? ' aria-current="page"' : ''}>${t}</a>`).join('');
        const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${R.esc(p.title)}</title>
<meta name="description" content="${R.esc(p.description)}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta name="author" content="Ian Jay Macaraeg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ian Jay Macaraeg">
<meta property="og:title" content="${R.esc(p.title)}">
<meta property="og:description" content="${R.esc(p.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}assets/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${base}assets/favicon.svg">
<script>(function(d){var t;try{t=localStorage.getItem('theme')}catch(e){}d.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})(document.documentElement)</script>
<link rel="preload" href="${base}assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
${p.head ? p.head(ctx) : ''}<link rel="stylesheet" href="${base}${v('assets/css/site.min.css')}">
<script type="speculationrules">{"prefetch":[{"where":{"href_matches":["/*.html","/"]},"eagerness":"moderate"}]}</script>
</head>
<body${p.page ? ` data-page="${p.page}"` : ''} data-base="${base}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="name" href="${base || './'}"${p.page === 'home' ? ' aria-current="page"' : ''}>Ian Jay Macaraeg</a><nav aria-label="Main">${nav}</nav>
<button type="button" class="theme" aria-label="Switch theme"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg></button></div></header>
<main id="main" tabindex="-1">
${p.body(ctx).trim()}
</main>
<footer class="foot"><div class="wrap"><p>Ian Jay Macaraeg, Pangasinan, Philippines</p><ul><li><a href="mailto:macaraegianjay2003@gmail.com">Email</a></li><li><a href="https://www.linkedin.com/in/ian-jay-macaraeg-761606292/" rel="noopener">LinkedIn</a></li><li><a href="https://github.com/Flick201" rel="noopener">GitHub</a></li><li><a href="https://www.facebook.com/jayiannnn" rel="noopener">Facebook</a></li><li><a href="https://www.instagram.com/_yanjeiii/" rel="noopener">Instagram</a></li></ul></div></footer>
<script defer src="${base}assets/js/config.js"></script>
${(p.scripts || []).map(s => `<script defer src="${base}${s}"></script>\n`).join('')}<script defer src="${base}${v('assets/js/site.min.js')}"></script>
</body>
</html>
`;
        fs.mkdirSync(path.dirname(at(p.file)), { recursive: true });
        fs.writeFileSync(at(p.file), html);
    }
    const urls = pages.filter(p => !p.noindex).map(p => `  <url><loc>${SITE}${p.file === 'index.html' ? '' : p.file}</loc></url>`).join('\n');
    fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
    console.log('Built', pages.length, 'pages');
})().catch(e => { console.error(e); process.exit(1); });
