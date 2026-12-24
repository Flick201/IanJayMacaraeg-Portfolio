/* The words and structure of every public page. After a change, run: node build/build.js */
'use strict';
const { esc, scrub, SYSTEMS } = require('../assets/js/render.js');
const F = n => 'assets/img/frames/' + n + '.webp', I = n => 'assets/img/' + n + '-md.webp';
const EMAIL = 'macaraegianjay2003@gmail.com';

/* ---------- the timeline on the home page ----------
   s = months after December 2024 (so January 2025 is 1), l = length in months, lane = row (0 is the top one). */
const MONTHS = 27;
const frames = k => SYSTEMS[k].frames.map(f => F(f[0]));
// Stills of the AscendyX reels, taken from the saved content.
const reels = require('./data/videos.json').filter(v => v.orient !== 'landscape' && /AscendyX/.test(v.descr)).map(v => v.thumb_url);
const ASC = 'January 2025 to August 2026';
const CLIPS = [
    { lane: 0, track: 'systems', s: 23, l: 1, rank: 0, home: true, title: 'TrabahoFinder', role: 'Job portal, design and front end', when: 'November 2026', href: 'work/trabahofinder.html', link: 'Case study', frames: frames('trabahofinder') },
    { lane: 1, track: 'systems', s: 23, l: 1, rank: 1, title: 'LearnPath', role: 'School learning portal, design and front end', when: 'November 2026', href: 'work/learnpath.html', link: 'Case study', frames: frames('learnpath') },
    { lane: 0, track: 'systems', s: 24, l: 1, rank: 0, title: 'Inquiry Tracker', role: 'Follow-up tool, design and front end', when: 'December 2026', href: 'work/inquiry-tracker.html', link: 'Case study', frames: frames('client inquiry tracker') },
    { lane: 0, track: 'systems', s: 1, l: 20, rank: 4, title: 'AscendyX automations', role: 'GoHighLevel workflows, triggers and pipelines', when: ASC, href: 'work/ascendyx.html', link: 'Case study', text: 'Workflows, triggers and pipelines in GoHighLevel for a digital marketing agency.' },
    { lane: 1, track: 'systems', s: 0, l: 8, rank: 0, title: 'IT Adventure', role: 'Capstone game: art, animation and Unity scripts', when: 'December 2024 to July 2025', href: 'projects.html#design', link: 'See the art', frames: [I('landscape-poster-centered-revised-2'), I('loading-screen'), I('logo-title')] },
    { lane: 2, track: 'websites', s: 23, l: 1, rank: 2, title: 'Ten site templates', role: 'Small-business websites, design and code', when: 'November 2026', href: 'projects.html#websites', link: 'See all ten', frames: ['restaurant', 'real-estate', 'construction', 'gym', 'clinic'].map(n => 'assets/img/templates/' + n + '.webp') },
    { lane: 2, track: 'websites', s: 1, l: 20, rank: 3, title: 'AscendyX client sites', role: 'WordPress, Squarespace and custom code', when: ASC, href: 'work/ascendyx.html', link: 'Case study', text: 'Websites for an agency’s clients in WordPress, Squarespace and custom code.' },
    { lane: 3, track: 'websites', s: 2, l: 4, rank: 1, title: 'Internal portal', role: 'Redesign during my internship at DEPDev, Cordillera', when: 'February to May 2025', href: 'about.html', link: 'About me', frames: [I('department-of-economy-planning-and-development')] },
    { lane: 3, track: 'websites', s: 17, l: 8, rank: 3, title: 'This portfolio', role: 'Design, code and the admin page behind it', when: 'May 2026 to now', frames: [F('pf-1'), F('pf-2')] },
    { lane: 4, track: 'video', s: 1, l: 20, rank: 0, title: 'AscendyX reels', role: 'Short-form video editing', when: ASC, href: 'projects.html#video', link: 'Watch them', frames: reels.slice(2).map((_, i) => reels.slice(i, i + 3)) },
    { lane: 5, track: 'design', s: 1, l: 20, rank: 2, title: 'AscendyX graphics', role: 'Posts, flyers and a magazine', when: ASC, href: 'projects.html#design', link: 'See the designs', frames: [I('1'), I('2'), I('3'), I('7'), I('9')] },
    { lane: 6, track: 'design', s: 2, l: 4, rank: 2, title: 'Event design', role: 'Tarpaulins and certificates for a DEPDev workshop', when: 'February to May 2025', href: 'projects.html#design', link: 'See the designs', frames: [I('tarpaulin-design-draft-edit'), I('certificate-design-draft-edit-2')] },
    { lane: 0, track: 'systems', s: 25, l: 2.96, rank: 9, open: true, title: 'Your project', role: 'Open for new work', when: 'From January 2027', href: 'contact.html', link: 'Contact me', text: 'This part of the timeline is still empty. Tell me what you need built.' }
];
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function timeline() {
    const ruler = Array.from({ length: MONTHS + 1 }, (_, i) => { const m = (11 + i) % 12, y = 2024 + Math.floor((11 + i) / 12); return `<span style="--s:${i}">${NAMES[m]}${m === 0 || i === 0 ? ' ' + y : ''}</span>`; }).join('');
    const tracks = [['systems', 'Systems'], ['systems'], ['websites', 'Websites'], ['websites'], ['video', 'Video'], ['design', 'Design'], ['design']];
    const lanes = tracks.map(([t, label], i) => `<div class="lane${!tracks[i + 1] || tracks[i + 1][1] ? ' is-last' : ''}" style="--c:var(--${t})"><b>${label || ''}</b>${CLIPS.filter(c => c.lane === i).sort((a, b) => a.s - b.s).map(c => {
        const { lane, ...d } = c;
        return `<button type="button" class="clip${c.home ? ' is-on' : ''}${c.open ? ' is-open' : ''}" aria-pressed="${!!c.home}" style="--s:${c.s};--l:${c.l}" data-clip="${esc(JSON.stringify(d))}" aria-label="${esc(c.title + ', ' + c.when)}"><span>${esc(c.title)}</span></button>`;
    }).join('')}</div>`).join('');
    return `<div class="timeline"><div class="wrap tl-bar"><p class="tl-date" aria-hidden="true">November 2026</p><p class="tl-help">Drag the timeline, or pick a clip.</p><button type="button" class="btn" data-step="-1">Previous</button><button type="button" class="btn" data-step="1">Next</button></div>
<div class="tl-scroll" tabindex="0" role="group" aria-label="Career timeline, December 2024 to today"><div class="tl-inner" style="--n:${MONTHS}" data-months="${MONTHS}"><div class="ruler" aria-hidden="true">${ruler}</div>${lanes}</div></div><div class="playhead" aria-hidden="true"></div></div>`;
}
const ask = b => `<section class="ask"><div class="wrap"><div><h2>Have something that needs building?</h2><p class="lead">Tell me what it should do and when you need it. I reply by email.</p><p class="links"><a class="btn solid" href="${b}contact.html">Contact me</a><button type="button" class="link" data-copy="${EMAIL}">Copy my email address</button></p></div></div></section>`;
const head = (t, extra = '', c = '') => `<div class="block-head"${c ? ` style="--c:var(--${c})"` : ''}><h2>${t}</h2>${extra}</div>`;

const EXPERIENCE = `<dl class="rows">
<div><dt>Jan 2025 to Aug 2026</dt><dd><h3>Digital marketing assistant, AscendyX</h3><p>Independent contractor. I built GoHighLevel automations and client websites, edited short-form reels, made graphics in Canva and supported lead generation.</p></dd></div>
<div><dt>Dec 2024 to Jul 2025</dt><dd><h3>Capstone game, IT Adventure: The Code Conquest</h3><p>I planned the roadmap and wireframes, drew the interface, backgrounds and characters, animated them, and wrote C# scripts for movement, game mechanics and multiplayer in Unity.</p></dd></div>
<div><dt>Feb to May 2025</dt><dd><h3>Intern, Department of Economy, Planning and Development</h3><p>At the Cordillera office I redesigned the division’s internal portal, handled data entry and monitoring, ran audio and video for a stakeholders’ workshop, and designed its tarpaulins and certificates.</p></dd></div>
<div><dt>2021 to 2025</dt><dd><h3>BS Information Technology</h3><p>Pangasinan State University, Bayambang.</p></dd></div>
</dl>`;

const PERSON = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: 'Ian Jay Macaraeg', url: 'https://macaraegianjay.dpdns.org/', image: 'https://macaraegianjay.dpdns.org/assets/img/profile-lg.webp', jobTitle: 'Web Developer, Video Editor and Graphic Designer', alumniOf: 'Pangasinan State University', sameAs: ['https://www.linkedin.com/in/ian-jay-macaraeg-761606292/', 'https://github.com/Flick201', 'https://www.facebook.com/jayiannnn', 'https://www.instagram.com/_yanjeiii/'] });

function caseStudy(o) {
    return {
        file: o.file, nav: 'work', page: o.file.replace('.html', ''), title: o.name + ' case study | Ian Jay Macaraeg', description: o.description,
        body: ({ base }) => `<article class="wrap" style="--c:var(--${o.track || 'systems'})"><header class="page-head"><h1>${o.name}</h1><p class="lead">${o.lead}</p></header>
<dl class="facts">${o.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${o.frames ? scrub(o.frames, base, { href: o.demo, name: o.name, eager: true, sizes: '(max-width: 1340px) 94vw, 1250px' }) : ''}
<p class="links" style="margin-top:1rem">${o.demo ? `<a class="btn solid" href="${base}${o.demo}" data-open="${o.track_as || ''}">Try the demo</a>` : ''}${o.source ? `<a class="link" href="${o.source}" rel="noopener">Source code</a>` : ''}${(o.links || []).map(([h, t]) => `<a class="link" href="${base}${h}">${t}</a>`).join('')}</p>
${o.parts.map(([h, b]) => `<section class="case"><h2>${h}</h2><div class="case-body">${typeof b === 'function' ? b(base) : b}</div></section>`).join('\n')}
<p class="next"><a class="link" href="${base}projects.html">All work</a><a class="link" href="${base}${o.next[0]}">Next: ${o.next[1]}</a></p></article>`
    };
}
const ul = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;

module.exports = [
    {
        file: 'index.html', page: 'home', title: 'Ian Jay Macaraeg | Web systems, websites and video', description: 'Ian Jay Macaraeg is an IT graduate in the Philippines who builds web systems and websites, edits video and designs graphics. Scroll through two years of work.',
        head: ({ base }) => `<link rel="preload" as="image" href="${F('tf-1-sm')}" imagesrcset="${F('tf-1-sm')} 640w, ${F('tf-1')} 1280w" imagesizes="(max-width: 900px) 94vw, 640px" fetchpriority="high">\n<script type="application/ld+json">${PERSON}</script>\n`,
        body: ({ list }) => {
            const h = CLIPS[0];
            return `<section class="suite" data-suite aria-label="Introduction"><div class="wrap suite-top"><div class="suite-text"><h1>I build web systems, websites and video.</h1><p>I’m Ian Jay, an IT graduate from Pangasinan. This timeline is my last two years of work. Move it to see what I was making.</p><p class="links"><a class="btn solid" href="projects.html">See all work</a><a class="link" href="contact.html">Contact me</a></p></div>
<div class="monitor"><div class="monitor-screen" data-kind="img" data-n="1"><img src="${F('tf-1-sm')}" srcset="${F('tf-1-sm')} 640w, ${F('tf-1')} 1280w" sizes="(max-width: 900px) 94vw, 640px" width="1280" height="800" alt="${h.title}" fetchpriority="high"></div><div class="monitor-cap"><div><h2>${h.title}</h2><p class="monitor-role">${h.role}</p><p class="monitor-when">${h.when}</p></div><a class="btn" href="${h.href}">${h.link}</a></div></div></div>
${timeline()}</section>
<section class="block wrap">${head('Systems you can try', '<a class="link" href="projects.html#systems">All systems</a><p>Each one is a working demo with made-up data. Move or swipe across a screenshot to see its other screens.</p>', 'systems')}${list('home-systems', 'home-systems')}</section>
<section class="block wrap">${head('Websites for small businesses', '<a class="link" href="projects.html#websites">All ten templates</a>', 'websites')}${list('home-sites', 'sites')}</section>
<section class="block wrap">${head('Video', '<a class="link" href="projects.html#video">All videos</a><div class="strip-nav"><button type="button" class="btn" data-strip="-1" aria-controls="film">Back</button><button type="button" class="btn" data-strip="1" aria-controls="film">Forward</button></div>', 'video')}${list('home-videos', 'strip', 'div', ' id="film" tabindex="0" role="group" aria-label="Featured videos"')}</section>
<section class="block wrap">${head('Experience', '<a class="link" href="about.html">More about me</a>')}${EXPERIENCE}</section>
<section class="block wrap" data-hide-empty${list('quotes', 'q').includes('<figure') ? '' : ' hidden'}>${head('What people say')}${list('quotes', 'quotes')}</section>
${ask('')}`;
        }
    },
    {
        file: 'projects.html', page: 'projects', nav: 'work', title: 'Work | Ian Jay Macaraeg', description: 'Web systems with live demos, ten small-business website templates, edited videos, graphics, logos and photo edits by Ian Jay Macaraeg.',
        body: ({ list, count }) => `<header class="wrap page-head"><h1>Work</h1><p class="lead">Systems and websites you can open and use, then the videos and designs.</p></header>
<div class="filters" role="group" aria-label="Show"><div class="wrap"><button type="button" data-filter="all" aria-pressed="true">All</button>${[['systems', 'Systems', 'systems'], ['websites', 'Websites', 'sites'], ['video', 'Video', 'videos'], ['design', 'Design', 'design']].map(([k, t, c]) => `<button type="button" data-filter="${k}" aria-pressed="false" style="--c:var(--${k})">${t} ${count(c)}</button>`).join('')}</div></div>
<section class="block wrap" id="systems" data-section="systems">${head('Systems', '<p>Working demos with made-up data. Nothing you type is sent anywhere.</p>', 'systems')}${list('systems', 'systems')}</section>
<section class="block wrap" id="websites" data-section="websites">${head('Websites', '<p>Ten templates for small businesses, written in plain HTML, CSS and JavaScript. The business names are invented.</p>', 'websites')}${list('sites', 'sites')}</section>
<section class="block wrap" id="video" data-section="video">${head('Video', '', 'video')}<h3 class="group">Reels</h3>${list('reels', 'reels')}<h3 class="group">Longer edits</h3>${list('films', 'films')}</section>
<section class="block wrap" id="design" data-section="design">${head('Design', '', 'design')}${list('design', 'design')}
<h3 class="group" id="documents">Documents</h3><div class="docs"><div><h4>AscendyX magazine, sample issue</h4><p class="links"><a class="link" href="uploads/docs/AsxcendyX.pdf" data-pdf="AscendyX magazine, sample issue">Read it here</a><a class="link" href="uploads/docs/AsxcendyX.pdf" download>Download PDF, 2.8 MB</a></p></div><div><h4>Internship presentation, DEPDev Cordillera</h4><p class="links"><a class="link" href="uploads/docs/DEPARTMENT%20OF%20ECONOMY%20PLANNING%20AND%20DEVELOPMENT.pptx" download>Download PowerPoint, 21 MB</a></p></div></div></section>
${ask('')}`
    },
    caseStudy({
        file: 'work/trabahofinder.html', name: 'TrabahoFinder', track_as: 'TRABAHOFINDER', demo: 'systems/trabahofinder/', source: 'https://github.com/Flick201/system-templates/tree/main/trabahofinder-template', frames: SYSTEMS.trabahofinder.frames, next: ['work/learnpath.html', 'LearnPath'],
        description: 'How a Pangasinan job portal that reloaded on every search became a live, responsive job board for seekers, employers and admins.',
        lead: 'A job portal for Pangasinan, rebuilt so that searching, applying and hiring each happen without leaving the page.',
        facts: [['Role', 'Design and front end'], ['Date', 'November 2026'], ['Built with', 'React, TypeScript, Vite'], ['Status', 'Demo with fictional data']],
        parts: [
            ['The starting point', '<p>The original portal was written in PHP and MySQL. Every search reloaded the page, sign-up was one very long pop-up, and applications were a plain table. The pages had a fixed width, so they did not adapt to phones.</p>'],
            ['What changed', `<table class="compare"><thead><tr><th scope="col">Part</th><th scope="col">Before</th><th scope="col">After</th></tr></thead><tbody>${[['Job search', 'A page reload for each search', 'Results change as you type or filter, and the filtered view has its own link to share'], ['Sign-up', 'One long pop-up', 'Four steps, each checked before the next'], ['Applications', 'A table', 'A status pipeline for applicants, and a review panel with resume and history for employers'], ['Approvals', 'Job posts only', 'Job posts and employers, with a note when something is sent back'], ['Phones', 'Fixed-width pages', 'Bottom tab bar, cards in place of tables']].map(r => `<tr><th scope="row">${r[0]}</th><td data-l="Before:">${r[1]}</td><td data-l="After:">${r[2]}</td></tr>`).join('')}</tbody></table>`],
            ['Decisions', ul(['<strong>Keep its identity.</strong> The charcoal and forest green, the magnifier logo and the “Search, Apply, Succeed” line stayed, so people who knew the old site would recognise it.', '<strong>Explain every match.</strong> Recommended jobs show a match percentage together with the reasons behind it.', '<strong>Separate the screens from the server.</strong> The whole interface talks to one backend layer. Today that is sample data in the browser, and a real server can take its place without redrawing the screens.'])],
            ['Three people, one system', ul(['<strong>Job seekers</strong> search, save and apply, build a resume and follow each application.', '<strong>Employers</strong> post jobs, review applicants, send interview invitations and chat.', '<strong>Admins</strong> approve employers and job posts, and change the site’s colours and features.'])],
            ['Checks and limits', '<p>28 automated tests cover the search, matching, approval and application rules.</p><p>It is a front-end demo. Accounts and data stay in your browser, and no emails are sent. A live version would need its own server for logins, files and email.</p>']
        ]
    }),
    caseStudy({
        file: 'work/learnpath.html', name: 'LearnPath', track_as: 'LearnPath', demo: 'systems/learnpath/', source: 'https://github.com/Flick201/system-templates/tree/main/learning-template', frames: SYSTEMS.learnpath.frames, next: ['work/inquiry-tracker.html', 'Client Inquiry Tracker'],
        description: 'A school learning portal where lessons unlock in order, with quizzes, exams, certificates and a teacher gradebook.',
        lead: 'A school learning portal where each lesson opens only after the one before it is understood.',
        facts: [['Role', 'Design and front end'], ['Date', 'November 2026'], ['Built with', 'React, TypeScript, Vite'], ['Status', 'Demo with sample students']],
        parts: [
            ['The idea', '<p>LearnPath is based on an existing PHP and MySQL courseware system. I kept its rules, redesigned the screens around them, and made it a template any school can put its own name and subject on.</p>'],
            ['The rules students follow', ul(['Passing a lesson’s quiz unlocks the next lesson.', 'The quarterly exam opens once every lesson in that quarter is passed.', 'The second quarter opens after the first exam.', 'The certificate appears only when both exams are passed.'])],
            ['Decisions', ul(['<strong>One question at a time.</strong> Quizzes show a single question, then a review of the answers and a chance to retry.', '<strong>Always show the next step.</strong> The student home opens with the lesson to continue, and locked lessons say what unlocks them.', '<strong>A gradebook that reads at a glance.</strong> Teachers see each student’s best scores as a coloured grid, and can export it as a spreadsheet.'])],
            ['For teachers', '<p>Teachers manage students, edit lessons, build quizzes and exams, set pass marks and change the school’s colours, all from the same place.</p>'],
            ['Checks and limits', '<p>Six automated tests cover unlocking, grading, ranking and certificates.</p><p>It is a front-end demo. The login accepts anything, and data stays in your browser. For real classes, grading and accounts would need to move to a server.</p>']
        ]
    }),
    caseStudy({
        file: 'work/inquiry-tracker.html', name: 'Client Inquiry Tracker', demo: 'systems/client-inquiry-tracker/', frames: SYSTEMS['client inquiry tracker'].frames, next: ['work/ascendyx.html', 'AscendyX'],
        description: 'A small tool that follows a client inquiry from first message to reply to follow-up.',
        lead: 'A small tool that follows a client inquiry from the first message to the follow-up.',
        facts: [['Role', 'Design and front end'], ['Date', 'December 2026'], ['Built with', 'React, TypeScript'], ['Status', 'Demo with sample inquiries']],
        parts: [
            ['The problem', '<p>For a small business, an inquiry usually sits in an inbox. Once it is answered, nothing reminds anyone to follow up.</p>'],
            ['How it works', ul(['Each inquiry is new, replied or closed.', 'A follow-up date puts it in a separate list, sorted into overdue, today and upcoming.', 'Every change and note is kept in the inquiry’s history.'])],
            ['Try it', '<p>Add a sample inquiry, mark it as replied, then set a follow-up date and open the Follow-ups tab. No login is needed.</p>'],
            ['Limits', '<p>It is a prototype. It is not connected to a real inbox, and nothing is sent to anyone.</p>']
        ]
    }),
    caseStudy({
        file: 'work/ascendyx.html', name: 'AscendyX', track: 'video', next: ['work/trabahofinder.html', 'TrabahoFinder'], links: [['projects.html#video', 'Watch the reels'], ['uploads/docs/AsxcendyX.pdf', 'Read the sample magazine (PDF)']],
        description: 'Twenty months of automations, websites, reels and graphics for the digital marketing agency AscendyX.',
        lead: 'Twenty months with a digital marketing agency, working on automations, websites, video and graphics.',
        facts: [['Role', 'Digital marketing assistant'], ['Dates', 'January 2025 to August 2026'], ['Type', 'Independent contractor'], ['Tools', 'GoHighLevel, WordPress, Squarespace, Canva']],
        parts: [
            ['Automations', '<p>I set up GoHighLevel workflows, triggers and pipelines for following up with leads.</p>'],
            ['Websites', '<p>I built websites in WordPress and Squarespace, and some with custom code.</p>'],
            ['Reels', b => `<p>I edited short-form videos that explain marketing to business owners, along with a few humorous ones.</p><div class="reels">${reels.slice(3, 7).map(v => `<div class="video-frame"><img src="${b}${v}" width="360" height="640" alt="Still from an AscendyX reel" loading="lazy"></div>`).join('')}</div>`],
            ['Graphics', b => `<p>Social posts, flyers and a sample magazine, made in Canva.</p><div class="pictures">${['1', '2', '7'].map(n => `<a class="picture" style="--r:1" href="${b}assets/img/${n}-lg.webp" data-light="AscendyX graphic"><img src="${b}assets/img/${n}-sm.webp" width="480" height="480" alt="AscendyX graphic" loading="lazy"></a>`).join('')}</div>`],
            ['Support', '<p>I also helped with lead generation and outreach.</p>']
        ]
    }),
    {
        file: 'about.html', page: 'about', nav: 'about', title: 'About | Ian Jay Macaraeg', description: 'Ian Jay Macaraeg is an IT graduate from Pangasinan State University who builds web systems, edits video and designs graphics.',
        scripts: ['assets/js/supabase.min.js', 'assets/js/credentials.js', 'assets/js/public-credentials.js'],
        body: () => `<div class="wrap about"><div class="about-text"><h1>I started with code and kept picking up the rest.</h1><p>I’m Ian Jay Macaraeg, an IT graduate from Pangasinan, Philippines. I like working on the whole of a thing: how a system behaves, how its screens look, and how it gets explained to people.</p><p>That is why my work covers web systems, websites, video and graphics. At AscendyX I worked on automations, websites, reels and graphics for the same agency. For my capstone I drew the characters and also wrote the scripts that moved them.</p><p>I’m looking for a job in web development, and I also take on freelance projects.</p><p class="links" style="margin-top:1.75rem"><a class="btn solid" href="contact.html">Contact me</a><a class="link" href="uploads/docs/Ian-Jay-Macaraeg-Resume.pdf">Resume (PDF)</a></p></div><div class="about-photo"><img src="assets/img/about1-md.webp" srcset="assets/img/about1-sm.webp 480w, assets/img/about1-md.webp 900w" sizes="(max-width: 900px) 22rem, 30vw" width="900" height="1200" alt="Ian Jay Macaraeg sitting on a staircase, seen from above"></div></div>
<section class="block wrap">${head('Experience')}${EXPERIENCE}</section>
<section class="block wrap" id="credentials" hidden>${head('Credentials')}<div class="credential-list"></div></section>
<section class="block wrap">${head('Tools')}<dl class="rows"><div><dt>Development</dt><dd>HTML, CSS, JavaScript, TypeScript, React, Bootstrap, PHP, MySQL, Unity (C#), VS Code</dd></div><div><dt>Websites and automation</dt><dd>WordPress, Squarespace, Google Sites, GoHighLevel</dd></div><div><dt>Video</dt><dd>Premiere Pro, CapCut, PowerDirector</dd></div><div><dt>Design</dt><dd>Photoshop, Lightroom, Figma, Adobe XD, Canva, DragonBones</dd></div><div><dt>Data and office</dt><dd>Google Sheets, Looker Studio, Excel, Word, PowerPoint</dd></div></dl></section>
${ask('')}`
    },
    {
        file: 'contact.html', page: 'contact', nav: 'contact', title: 'Contact | Ian Jay Macaraeg', description: 'Send Ian Jay Macaraeg a message about a job, a web system, a website or a video, or leave a testimonial.',
        scripts: ['assets/js/emailjs.min.js'],
        body: () => `<header class="wrap page-head"><h1>Contact</h1><p class="lead">Tell me what you need, or leave a testimonial if we’ve worked together.</p></header>
<div class="wrap contact"><form id="contactForm" novalidate>
<fieldset><legend class="hint">What are you sending?</legend><label><input type="radio" name="kind" value="message" checked> A message</label><label><input type="radio" name="kind" value="testimonial"> A testimonial</label></fieldset>
<div class="field"><label for="name">Name</label><input id="name" name="name" type="text" maxlength="100" autocomplete="name" required aria-describedby="nameError"><p class="error" id="nameError"></p></div>
<div class="field"><label for="email">Email</label><input id="email" name="email" type="email" maxlength="150" autocomplete="email" required aria-describedby="emailError"><p class="error" id="emailError"></p></div>
<div class="field" data-for="message"><label for="subject">Subject (optional)</label><input id="subject" name="subject" type="text" maxlength="150"></div>
<div class="field" data-for="testimonial" hidden><label for="role">Your role or company (optional)</label><input id="role" name="role" type="text" maxlength="90" autocomplete="organization-title"></div>
<div class="field"><label for="message" id="messageLabel">Message</label><textarea id="message" name="message" maxlength="3000" required aria-describedby="messageError"></textarea><p class="error" id="messageError"></p><p class="count" role="status"></p><p class="hint" data-for="testimonial" hidden>I read testimonials before they go on the site. Your email is never shown.</p></div>
<div class="trap" aria-hidden="true"><label for="website">Leave this field empty</label><input id="website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<div id="turnstileBox"></div>
<button type="submit" class="btn solid" id="submitBtn">Send message</button><p id="formStatus" role="status"></p></form>
<aside class="ways"><h2>Or write directly</h2><p class="mail"><a href="mailto:${EMAIL}">${EMAIL}</a></p><button type="button" class="btn" data-copy="${EMAIL}">Copy address</button><p class="small">I’m in the Philippines (GMT+8).</p><ul><li><a class="link" href="https://www.linkedin.com/in/ian-jay-macaraeg-761606292/" rel="noopener">LinkedIn</a></li><li><a class="link" href="https://www.facebook.com/jayiannnn" rel="noopener">Facebook</a></li><li><a class="link" href="https://www.instagram.com/_yanjeiii/" rel="noopener">Instagram</a></li><li><a class="link" href="https://www.threads.com/@_yanjeiii" rel="noopener">Threads</a></li></ul></aside></div>`
    },
    {
        file: '404.html', base: '/', noindex: true, title: 'Page not found | Ian Jay Macaraeg', description: 'This page does not exist.',
        body: () => `<div class="wrap page-head"><h1>There’s nothing at this address.</h1><p class="lead">The page may have moved when I redesigned the site. My work is all on one page now.</p><p class="links" style="margin-top:1.5rem"><a class="btn solid" href="/projects.html">See the work</a><a class="link" href="/">Go to the home page</a></p></div>`
    }
];
