/* ==========================================================================
   Bright Margin Learning Studio: tutoring template
   All behaviour in one IIFE. Sections:
   00 Config (edit prices, hours, programs, schedule, tutors here)
   01 Helpers
   02 Header, nav drawer, scroll spy
   03 Reveal, count-up, hero marker
   04 Program finder
   05 Session path with moving pencil
   06 Try a question (quiz)
   07 Weekly schedule and reserve dialog
   08 Tutors
   09 Progress report
   10 Testimonial carousel
   11 Pricing calculator
   12 Enrolment wizard
   13 FAQ accordion
   14 Hours and open status
   15 Sticky bar and footer year
   ========================================================================== */
(() => {
  'use strict';

  /* ========================================================================
     00 CONFIG
     ======================================================================== */
  const CURRENCY = '$';          // defined once, used everywhere
  const REG_FEE = 45;            // one-time registration fee per family
  const SIBLING_PCT = 10;        // discount on a sibling's plan
  const WEEKS_PER_BLOCK = 4;     // prices are billed in four-week blocks
  const MAX_SESSIONS = 5;
  const RATES = { group: 22, small: 32, one: 58 };   // price per session
  const FORMATS = {
    group: { label: 'Group (up to 10)', short: 'Group' },
    small: { label: 'Small group (up to 6)', short: 'Small group' },
    one: { label: '1-on-1', short: '1-on-1' }
  };
  const BUSINESS = { name: 'Bright Margin Learning Studio', address: '48 Schoolhouse Lane, Fairhaven, OH 45000' };
  const STORAGE_KEY = 'bm-reserved-v1';

  const BANDS = [
    { id: 'k2', label: 'K–2', ages: 'Ages 5 to 8', long: 'Kindergarten to grade 2', icon: 'blocks' },
    { id: '35', label: '3–5', ages: 'Ages 8 to 11', long: 'grades 3 to 5', icon: 'pencil' },
    { id: '68', label: '6–8', ages: 'Ages 11 to 14', long: 'grades 6 to 8', icon: 'ruler' },
    { id: '912', label: '9–12', ages: 'Ages 14 to 18', long: 'grades 9 to 12', icon: 'cap' }
  ];
  const SUBJECTS = [
    { id: 'math', label: 'Math', icon: 'calc' },
    { id: 'reading', label: 'Reading & writing', icon: 'book' },
    { id: 'science', label: 'Science', icon: 'flask' },
    { id: 'test', label: 'Test prep', icon: 'target' },
    { id: 'study', label: 'Study skills', icon: 'bulb' },
    { id: 'coding', label: 'Coding', icon: 'code' }
  ];

  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  /* Opening hours by Date.getDay(): null = closed. 24-hour "HH:MM" */
  const HOURS = [null, ['14:30', '20:00'], ['14:30', '20:00'], ['14:30', '20:00'], ['14:30', '20:00'], ['14:30', '18:00'], ['09:00', '14:00']];

  /* Programs. price = RATES[format] x perWeek x WEEKS_PER_BLOCK */
  const PROGRAMS = [
    { id: 'num-sense', name: 'Number Sense Studio', subject: 'math', grades: ['k2'], format: 'small', perWeek: 2, does: ['Count, group and compare with blocks and games', 'Build confident adding and taking away', 'Finish with a quick picture-sum check'] },
    { id: 'fractions', name: 'Fraction Fluency', subject: 'math', grades: ['35'], format: 'small', perWeek: 2, does: ['Slice, share and compare fractions with paper strips', 'Practise times tables in short speed games', 'Explain answers out loud, not just write them'] },
    { id: 'pre-algebra', name: 'Pre-Algebra Bridge', subject: 'math', grades: ['68'], format: 'small', perWeek: 2, does: ['Turn word problems into equations, step by step', 'Build ratio, percent and integer fluency', 'Hunt for the slip in worked solutions'] },
    { id: 'algebra-geo', name: 'Algebra & Geometry Lab', subject: 'math', grades: ['912'], format: 'one', perWeek: 1, does: ['Work through homework with a tutor who knows the course', 'Fill gaps from earlier years, privately and kindly', 'Practise graphs and proofs until they feel natural'] },

    { id: 'story-sprouts', name: 'Story Sprouts', subject: 'reading', grades: ['k2'], format: 'small', perWeek: 2, does: ['Sound out new words with phonics games', 'Read aloud to a patient listener', 'Write a sentence or two about every story'] },
    { id: 'paragraph-power', name: 'Paragraph Power', subject: 'reading', grades: ['35'], format: 'small', perWeek: 2, does: ['Read short passages and talk about what they mean', 'Build paragraphs with a topic sentence and evidence', 'Learn spelling patterns in context'] },
    { id: 'essay-workshop', name: 'Essay Workshop', subject: 'reading', grades: ['68'], format: 'small', perWeek: 2, does: ['Plan, draft and revise a real essay each cycle', 'Practise finding evidence in a text', 'Get red-pen feedback that explains the why'] },
    { id: 'writing-analysis', name: 'Writing & Analysis Studio', subject: 'reading', grades: ['912'], format: 'one', perWeek: 1, does: ['Shape a clear thesis and a sturdy structure', 'Read challenging texts closely', 'Polish college and scholarship essays'] },

    { id: 'little-lab', name: 'Little Lab', subject: 'science', grades: ['k2'], format: 'group', perWeek: 1, does: ['Run simple, safe experiments', 'Draw and label what they see', 'Ask big questions about the world'] },
    { id: 'science-detectives', name: 'Science Detectives', subject: 'science', grades: ['35'], format: 'small', perWeek: 1, does: ['Investigate questions with hands-on mini experiments', 'Record observations and spot patterns', 'Build the vocabulary used in school science units'] },
    { id: 'life-physical', name: 'Life & Physical Science Lab', subject: 'science', grades: ['68'], format: 'small', perWeek: 2, does: ['Model cells, forces and energy with real materials', 'Write up lab reports with confidence', 'Review tricky units before the class test'] },
    { id: 'bio-chem', name: 'Biology & Chemistry Support', subject: 'science', grades: ['912'], format: 'small', perWeek: 2, does: ['Work through problem sets with a subject specialist', 'Balance equations and trace pathways, step by step', 'Turn dense chapters into one-page summaries'] },

    { id: 'state-tests', name: 'State Test Readiness', subject: 'test', grades: ['35'], format: 'small', perWeek: 2, does: ['Practise the question types your child will meet', 'Learn calm strategies for tricky questions', 'Review mistakes together, not alone'] },
    { id: 'placement', name: 'Placement & Entrance Prep', subject: 'test', grades: ['68'], format: 'small', perWeek: 2, does: ['Sample the style of placement and entrance papers', 'Build speed without losing accuracy', 'Practise reading and reasoning under gentle time limits'] },
    { id: 'sat-act', name: 'SAT & ACT Prep', subject: 'test', grades: ['912'], format: 'small', perWeek: 2, does: ['Take short timed sections and review every miss', 'Learn pacing and question-skipping strategies', 'Build a study plan around the test date'] },

    { id: 'homework-club', name: 'Homework Club', subject: 'study', grades: ['35', '68'], format: 'group', perWeek: 3, does: ['Start with whatever is due tonight', 'Break big tasks into small steps', 'Use a planner and a checklist that sticks'] },
    { id: 'study-skills', name: 'Study Skills Studio', subject: 'study', grades: ['68', '912'], format: 'small', perWeek: 1, does: ['Plan the week and keep a tidy planner', 'Take notes that make revision easier', 'Build a revision routine that fits real life'] },

    { id: 'scratch', name: 'Scratch Adventures', subject: 'coding', grades: ['35'], format: 'group', perWeek: 1, does: ['Build simple games with block coding', 'Learn loops and logic by solving puzzles', 'Show off a mini-project each term'] },
    { id: 'python-starters', name: 'Python Starters', subject: 'coding', grades: ['68'], format: 'small', perWeek: 1, does: ['Write first programs in Python', 'Debug like a detective, one clue at a time', 'Finish a small project to share at home'] },
    { id: 'python-web', name: 'Python & Web Projects', subject: 'coding', grades: ['912'], format: 'small', perWeek: 1, does: ['Build a web page and a small app', 'Learn version control and tidy code habits', 'Plan a portfolio project from idea to demo'] }
  ];

  /* Tutors. avatar = illustration options (see avatarSvg) */
  const TUTORS = [
    { id: 'nair', name: 'Ms. Priya Nair', short: 'Ms. Nair', role: 'Math lead, M.Ed. Elementary Education', subjects: ['math', 'test'], fun: 'Keeps a jar of the best wrong answers ever given.', bio: 'Priya taught fourth grade for nine years before joining us. She is known for turning fractions into pizza arguments and for never letting a child leave feeling "bad at math".', avatar: { skin: '#d9a273', hair: '#1f1718', style: 'long', glasses: false, shirt: 'var(--coral)' } },
    { id: 'okafor', name: 'Mr. Daniel Okafor', short: 'Mr. Okafor', role: 'Science, B.Sc. Biology, state certified', subjects: ['science', 'study'], fun: 'Once grew a bean plant inside a lunchbox, for science.', bio: 'Daniel ran a middle-school science department and still brings the best props. Expect real experiments, safety goggles and a lot of "what do you think will happen?".', avatar: { skin: '#8a5a3c', hair: '#14100f', style: 'short', glasses: true, shirt: 'var(--ink)' } },
    { id: 'lindqvist', name: 'Ms. Hannah Lindqvist', short: 'Ms. Lindqvist', role: 'Reading and writing, M.A. English', subjects: ['reading', 'study'], fun: 'Reads three books at once and finishes them all.', bio: 'Hannah has coached young writers from first sentences to college essays. She marks the good parts first, in red pen, so students see what is already working.', avatar: { skin: '#f1c3a0', hair: '#b5651d', style: 'bun', glasses: true, shirt: 'var(--chalk-bg)' } },
    { id: 'ruiz', name: 'Mr. Mateo Ruiz', short: 'Mr. Ruiz', role: 'Coding and math, B.Sc. Computer Science', subjects: ['coding', 'math'], fun: 'Built a robot that waters his tomato plants.', bio: 'Mateo teaches coding through games and puzzles, then lets students debug their own mistakes. Many of his Scratch students move on to Python by sixth grade.', avatar: { skin: '#c48a5e', hair: '#2a1d16', style: 'curly', glasses: false, shirt: 'var(--pencil-deep)' } },
    { id: 'tran', name: 'Ms. Grace Tran', short: 'Ms. Tran', role: 'Test prep, M.Ed. Secondary Education', subjects: ['test', 'reading'], fun: 'Can solve a Rubik\'s cube in under a minute.', bio: 'Grace has helped students feel calm and prepared for state tests, placement papers and the SAT and ACT. Her motto: practise the process, not just the answers.', avatar: { skin: '#f0c9a4', hair: '#1c1a22', style: 'long', glasses: false, shirt: 'var(--ink)' } },
    { id: 'whitaker', name: 'Mr. Ben Whitaker', short: 'Mr. Whitaker', role: 'Study skills and math, B.Ed.', subjects: ['study', 'math'], fun: 'Colour-codes everything, including his lunches.', bio: 'Ben is our planner whisperer. He teaches children how to start, how to stay organised and how to stop leaving everything until the night before.', avatar: { skin: '#e3b48c', hair: '#6b4a2b', style: 'short', glasses: true, shirt: 'var(--coral)' } },
    { id: 'johnson', name: 'Ms. Amara Johnson', short: 'Ms. Johnson', role: 'Early years, K–2 all subjects, M.Ed.', subjects: ['reading', 'math', 'science'], fun: 'Knows the words to every nursery rhyme, in three languages.', bio: 'Amara spent a decade in kindergarten and first-grade classrooms. Her sessions are full of songs, counters, picture books and very small victories celebrated loudly.', avatar: { skin: '#8a5a3c', hair: '#14100f', style: 'bun', glasses: false, shirt: 'var(--pencil-deep)' } },
    { id: 'fischer', name: 'Dr. Leo Fischer', short: 'Dr. Fischer', role: 'Science and test prep, Ph.D. Chemistry', subjects: ['science', 'test'], fun: 'Has a favourite element. It is bismuth.', bio: 'Leo taught high-school chemistry after his doctorate and loves the moment a hard idea clicks. He supports biology, chemistry and physics, plus science sections of the ACT.', avatar: { skin: '#f1c3a0', hair: '#a0a0a8', style: 'short', glasses: true, shirt: 'var(--chalk-bg)' } }
  ];

  /* Weekly timetable: day 1 = Monday ... 6 = Saturday. cap = seats, taken = already booked, mins = length (default 60) */
  const SESSIONS = [
    { id: 'm1', day: 1, start: '15:30', subject: 'math', band: '35', tutor: 'nair', cap: 6, taken: 4 },
    { id: 'm2', day: 1, start: '15:30', subject: 'reading', band: 'k2', tutor: 'johnson', cap: 6, taken: 5 },
    { id: 'm3', day: 1, start: '16:45', subject: 'science', band: '68', tutor: 'okafor', cap: 6, taken: 3 },
    { id: 'm4', day: 1, start: '17:00', subject: 'test', band: '912', tutor: 'tran', cap: 6, taken: 6, mins: 90 },
    { id: 'm5', day: 1, start: '18:15', subject: 'study', band: '68', tutor: 'whitaker', cap: 10, taken: 7 },
    { id: 't1', day: 2, start: '15:30', subject: 'coding', band: '35', tutor: 'ruiz', cap: 8, taken: 5 },
    { id: 't2', day: 2, start: '15:30', subject: 'math', band: 'k2', tutor: 'johnson', cap: 6, taken: 4 },
    { id: 't3', day: 2, start: '16:45', subject: 'reading', band: '68', tutor: 'lindqvist', cap: 6, taken: 4 },
    { id: 't4', day: 2, start: '17:00', subject: 'science', band: '912', tutor: 'fischer', cap: 6, taken: 3 },
    { id: 't5', day: 2, start: '18:15', subject: 'math', band: '912', tutor: 'nair', cap: 6, taken: 5 },
    { id: 'w1', day: 3, start: '15:30', subject: 'reading', band: '35', tutor: 'lindqvist', cap: 6, taken: 3 },
    { id: 'w2', day: 3, start: '15:30', subject: 'study', band: '35', tutor: 'whitaker', cap: 10, taken: 8 },
    { id: 'w3', day: 3, start: '16:45', subject: 'test', band: '35', tutor: 'tran', cap: 6, taken: 4 },
    { id: 'w4', day: 3, start: '17:00', subject: 'coding', band: '68', tutor: 'ruiz', cap: 6, taken: 5 },
    { id: 'w5', day: 3, start: '18:15', subject: 'science', band: '68', tutor: 'okafor', cap: 6, taken: 4 },
    { id: 'w6', day: 3, start: '18:15', subject: 'math', band: '68', tutor: 'whitaker', cap: 6, taken: 6 },
    { id: 'h1', day: 4, start: '15:30', subject: 'math', band: '35', tutor: 'nair', cap: 6, taken: 5 },
    { id: 'h2', day: 4, start: '15:30', subject: 'science', band: 'k2', tutor: 'johnson', cap: 10, taken: 6 },
    { id: 'h3', day: 4, start: '16:45', subject: 'test', band: '68', tutor: 'tran', cap: 6, taken: 3 },
    { id: 'h4', day: 4, start: '17:00', subject: 'reading', band: '912', tutor: 'lindqvist', cap: 6, taken: 4 },
    { id: 'h5', day: 4, start: '18:15', subject: 'coding', band: '912', tutor: 'ruiz', cap: 6, taken: 4 },
    { id: 'h6', day: 4, start: '18:30', subject: 'study', band: '912', tutor: 'whitaker', cap: 6, taken: 5 },
    { id: 'f1', day: 5, start: '15:00', subject: 'math', band: '68', tutor: 'whitaker', cap: 6, taken: 3 },
    { id: 'f2', day: 5, start: '15:30', subject: 'reading', band: 'k2', tutor: 'johnson', cap: 6, taken: 4 },
    { id: 'f3', day: 5, start: '15:30', subject: 'science', band: '35', tutor: 'okafor', cap: 6, taken: 5 },
    { id: 'f4', day: 5, start: '16:00', subject: 'test', band: '912', tutor: 'fischer', cap: 6, taken: 2, mins: 90 },
    { id: 'f5', day: 5, start: '16:45', subject: 'coding', band: '35', tutor: 'ruiz', cap: 8, taken: 3 },
    { id: 's1', day: 6, start: '09:00', subject: 'math', band: '35', tutor: 'nair', cap: 6, taken: 3 },
    { id: 's2', day: 6, start: '09:30', subject: 'reading', band: '35', tutor: 'lindqvist', cap: 6, taken: 2 },
    { id: 's3', day: 6, start: '10:30', subject: 'coding', band: '68', tutor: 'ruiz', cap: 6, taken: 5 },
    { id: 's4', day: 6, start: '10:30', subject: 'test', band: '912', tutor: 'tran', cap: 8, taken: 4, mins: 90 },
    { id: 's5', day: 6, start: '11:00', subject: 'science', band: 'k2', tutor: 'johnson', cap: 10, taken: 4 },
    { id: 's6', day: 6, start: '11:30', subject: 'math', band: '912', tutor: 'nair', cap: 6, taken: 6 },
    { id: 's7', day: 6, start: '12:30', subject: 'study', band: '68', tutor: 'whitaker', cap: 10, taken: 3 }
  ];

  /* Sample quiz. "¤" is replaced by CURRENCY. a = index of the right answer */
  const QUIZ = {
    k2: [
      { q: 'Which number comes next? 2, 4, 6, __', opts: ['7', '8', '9', '10'], a: 1, hint: 'Count by twos. Each step adds 2.', why: '6 + 2 = 8. The pattern counts up by twos.' },
      { q: 'Sam has 9 apples and eats 4. How many are left?', opts: ['4', '5', '6', '13'], a: 1, hint: 'Eating apples means taking some away.', why: '9 take away 4 leaves 5 apples.' },
      { q: 'Which word rhymes with "cake"?', opts: ['cat', 'cook', 'lake', 'cap'], a: 2, hint: 'Listen to the ending sound: c-AKE.', why: '"Lake" ends with the same -ake sound.' }
    ],
    35: [
      { q: 'What is 3/4 of 12?', opts: ['3', '6', '9', '16'], a: 2, hint: 'Find 1/4 of 12 first, then take 3 of those.', why: '1/4 of 12 is 3, and 3 groups of 3 make 9.' },
      { q: 'Which sentence is written correctly?', opts: ['Their going to the park.', 'There going to the park.', 'They\'re going to the park.', 'Theyre going to the park.'], a: 2, hint: '"They\'re" is short for "they are".', why: '"They are going to the park" works, so "They\'re" is right.' },
      { q: 'Plants make their own food using sunlight. What is this called?', opts: ['Evaporation', 'Photosynthesis', 'Digestion', 'Erosion'], a: 1, hint: '"Photo" means light.', why: 'Photosynthesis means "putting together with light".' }
    ],
    68: [
      { q: 'Solve: 3x + 5 = 20', opts: ['x = 3', 'x = 5', 'x = 7', 'x = 15'], a: 1, hint: 'Subtract 5 from both sides first.', why: '3x = 15, so x = 5.' },
      { q: 'A shirt costs ¤40 and is 25% off. What is the sale price?', opts: ['¤10', '¤15', '¤30', '¤35'], a: 2, hint: '25% is one quarter. Find a quarter of 40.', why: '25% of 40 is 10, and 40 minus 10 is 30.' },
      { q: 'Which is the strongest thesis for an essay on school uniforms?', opts: ['School uniforms exist.', 'I will write about uniforms.', 'Uniforms should be optional because they limit self-expression without improving focus.', 'Many schools have uniforms.'], a: 2, hint: 'A thesis takes a position someone could argue with.', why: 'It makes a claim and gives a reason. The others only describe.' }
    ],
    912: [
      { q: 'What is the slope of the line through (1, 3) and (3, 7)?', opts: ['1', '2', '4', '1/2'], a: 1, hint: 'Slope is rise over run.', why: 'Rise is 7 - 3 = 4, run is 3 - 1 = 2, so 4/2 = 2.' },
      { q: 'Which equation is balanced?', opts: ['H₂ + O₂ → H₂O', '2H₂ + O₂ → 2H₂O', 'H₂ + 2O₂ → H₂O', '2H₂ + 2O₂ → H₂O'], a: 1, hint: 'Count the atoms of each element on both sides.', why: 'Both sides have 4 hydrogen atoms and 2 oxygen atoms.' },
      { q: 'Which sentence uses a semicolon correctly?', opts: ['I studied all night; and still felt nervous.', 'I studied all night; I still felt nervous.', 'I studied; all night I still felt nervous.', 'I; studied all night I still felt nervous.'], a: 1, hint: 'Each side of a semicolon should work as a sentence on its own.', why: '"I studied all night" and "I still felt nervous" are both full sentences.' }
    ]
  };

  /* Sample progress report (made-up data) */
  const REPORT = {
    math: {
      label: 'Math', months: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'], points: [38, 46, 55, 61, 72, 80],
      skills: [['Fractions', 85], ['Decimals', 72], ['Word problems', 64], ['Times tables', 92]],
      status: 'On track', sig: 'Ms. Nair',
      note: 'Maya has gone from guessing at fractions to explaining why they work. Next month we tackle word problems, and I would love her to read the question twice before she starts.'
    },
    reading: {
      label: 'Reading', months: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'], points: [52, 55, 63, 66, 74, 83],
      skills: [['Finding evidence', 88], ['Vocabulary', 76], ['Paragraph writing', 70], ['Spelling patterns', 81]],
      status: 'Ahead', sig: 'Ms. Lindqvist',
      note: 'Maya\'s paragraphs now start with a clear main idea and she backs it up with a quote. Lovely work. Let\'s stretch her vocabulary next with a book she picks herself.'
    }
  };

  /* ========================================================================
     01 HELPERS
     ======================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');
  const money = n => CURRENCY + Math.round(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = name => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
  const band = id => BANDS.find(b => b.id === id);
  const subject = id => SUBJECTS.find(s => s.id === id);
  const tutor = id => TUTORS.find(t => t.id === id);
  const price = (format, perWeek) => RATES[format] * perWeek * WEEKS_PER_BLOCK;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function fmtTime(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
  }
  function toMinutes(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }

  /* localStorage can throw (private windows, blocked storage): always wrap */
  const store = {
    get(key, fallback) { try { const v = window.localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, value) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: reservations last for this visit only */ } }
  };

  /* Timer-based tween (still completes when the tab is in the background) */
  function tween(duration, onUpdate, onDone) {
    const t0 = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      onUpdate(1 - Math.pow(1 - p, 3));
      if (p >= 1) { clearInterval(id); if (onDone) onDone(); }
    }, 30);
  }

  function scrollToEl(el) { el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }

  /* Build radio cards / chips from config so the lists live in one place */
  function radioCards(container, name, onChange) {
    container.innerHTML = BANDS.map(b => `
      <label class="grade-card"><input type="radio" name="${name}" value="${b.id}">
        <span class="grade-card__body">${icon(b.icon)}<strong>${b.label}</strong><small>${b.ages}</small></span></label>`).join('');
    container.addEventListener('change', onChange);
  }
  function radioChips(container, name, onChange) {
    container.innerHTML = SUBJECTS.map(s => `
      <label class="chip"><input type="radio" name="${name}" value="${s.id}"><span>${icon(s.icon)}${esc(s.label)}</span></label>`).join('');
    container.addEventListener('change', onChange);
  }
  /* Single-select filter chips (aria-pressed buttons) */
  function filterChips(container, onChange, allLabel) {
    const items = [{ id: 'all', label: allLabel, icon: null }, ...SUBJECTS];
    container.innerHTML = items.map(s => `
      <button class="chip" type="button" data-id="${s.id}" aria-pressed="${s.id === 'all'}"><span>${s.icon ? icon(s.icon) : ''}${esc(s.label)}</span></button>`).join('');
    container.addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      $$('.chip', container).forEach(c => c.setAttribute('aria-pressed', String(c === btn)));
      onChange(btn.dataset.id);
    });
  }

  /* Accessible tabs: roving tabindex, arrows, Home/End. Returns select(). */
  function createTabs(list, items, panel, onSelect, initial) {
    let current = null;
    list.innerHTML = items.map(it => `
      <button class="tab" type="button" role="tab" id="${list.id}-${it.id}" data-id="${it.id}" aria-selected="false" tabindex="-1" aria-controls="${panel.id}">${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('');
    const tabs = $$('.tab', list);
    function select(id, focus) {
      current = id;
      tabs.forEach(t => {
        const on = t.dataset.id === id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on) {
          panel.setAttribute('aria-labelledby', t.id);
          if (focus) t.focus();
          const sc = t.closest('.scroller');
          if (sc) sc.scrollLeft = Math.max(0, t.offsetLeft - (sc.clientWidth - t.offsetWidth) / 2);
        }
      });
      onSelect(id);
    }
    list.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) select(t.dataset.id, false); });
    list.addEventListener('keydown', e => {
      const i = tabs.findIndex(t => t.dataset.id === current);
      let n = -1;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n < 0) return;
      e.preventDefault();
      select(tabs[n].dataset.id, true);
    });
    select(initial, false);
    return select;
  }

  /* ICS calendar file built in the browser */
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  function downloadICS(filename, { uid, title, start, mins, description }) {
    const local = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const end = new Date(start.getTime() + mins * 60000);
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bright Margin//Tutoring Template//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', `UID:${uid}@brightmargin.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
      `DTSTART:${local(start)}`, `DTEND:${local(end)}`, `SUMMARY:${icsText(title)}`,
      `DESCRIPTION:${icsText(description)}`, `LOCATION:${icsText(BUSINESS.name + ', ' + BUSINESS.address)}`,
      'END:VEVENT', 'END:VCALENDAR'
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /* Next date (after now) falling on weekday `day` at "HH:MM" */
  function nextOccurrence(day, hhmm) {
    const now = new Date();
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
    d.setDate(d.getDate() + ((day - now.getDay() + 7) % 7));
    if (d <= now) d.setDate(d.getDate() + 7);
    return d;
  }
  const shortDate = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  /* Form validation shared by the dialog and the wizard */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function setError(input, message) {
    const field = input.closest('.field');
    const err = document.getElementById(input.id + '-err');
    if (field) field.classList.toggle('is-invalid', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (err) { err.textContent = message || ''; err.hidden = !message; }
    return !message;
  }
  function checkField(input) {
    const v = input.value.trim();
    switch (input.dataset.rule) {
      case 'name': return setError(input, v.length < 2 ? 'Enter a name with at least two letters.' : '');
      case 'email': return setError(input, !EMAIL_RE.test(v) ? 'Enter an email address like name@example.com.' : '');
      case 'phone': return setError(input, v && v.replace(/\D/g, '').length < 7 ? 'Enter a phone number with at least seven digits, or leave it blank.' : '');
      case 'select': return setError(input, !v ? 'Choose a grade.' : '');
      case 'consent': return setError(input, !input.checked ? 'Please confirm you are the parent or guardian.' : '');
      default: return true;
    }
  }
  function validateAll(inputs) {
    let first = null;
    inputs.forEach(i => { if (!checkField(i) && !first) first = i; });
    if (first) first.focus();
    return !first;
  }
  function liveValidate(inputs) {
    inputs.forEach(i => {
      i.addEventListener('blur', () => { if (i.type !== 'checkbox') checkField(i); });
      i.addEventListener('input', () => { if (i.closest('.field').classList.contains('is-invalid')) checkField(i); });
      i.addEventListener('change', () => { if (i.type === 'checkbox' || i.tagName === 'SELECT') checkField(i); });
    });
  }

  function makeRef() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return 'BM-' + out;
  }

  /* Static tokens in the copy (fee, discount) */
  $$('[data-token]').forEach(el => {
    el.textContent = el.dataset.token === 'regFee' ? money(REG_FEE) : String(SIBLING_PCT);
  });

  /* ========================================================================
     02 HEADER, NAV DRAWER, SCROLL SPY
     ======================================================================== */
  const header = $('#siteHeader');
  const nav = $('#siteNav');
  const toggle = $('#navToggle');
  const scrim = $('#navScrim');
  const bgNodes = $$('[data-bg]');

  function onScrollHeader() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  function openNav() {
    nav.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    scrim.hidden = false;
    void scrim.offsetWidth; // let the opacity transition run
    scrim.classList.add('is-on');
    document.body.classList.add('is-locked');
    bgNodes.forEach(n => { n.inert = true; });
    $('#navClose').focus();
  }
  function closeNav(returnFocus) {
    if (!nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    scrim.classList.remove('is-on');
    setTimeout(() => { if (!nav.classList.contains('is-open')) scrim.hidden = true; }, 300);
    document.body.classList.remove('is-locked');
    bgNodes.forEach(n => { n.inert = false; });
    if (returnFocus) toggle.focus();
  }
  toggle.addEventListener('click', openNav);
  $('#navClose').addEventListener('click', () => closeNav(true));
  scrim.addEventListener('click', () => closeNav(true));
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeNav(false); });
  document.addEventListener('keydown', e => {
    if (!nav.classList.contains('is-open')) return;
    if (e.key === 'Escape') { closeNav(true); return; }
    if (e.key === 'Tab') { /* focus trap */
      const f = $$('a[href], button', nav).filter(el => el.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', () => { if (window.innerWidth >= 1180) closeNav(false); });

  /* Active-section highlight */
  const navLinks = $$('.nav__list a');
  const spyTargets = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        navLinks.forEach(a => {
          const on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyTargets.forEach(t => spy.observe(t));
    const clearSpy = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) navLinks.forEach(a => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    clearSpy.observe($('#hero'));
  }

  /* ========================================================================
     03 REVEAL, COUNT-UP, HERO MARKER
     ======================================================================== */
  const revealTargets = $$('[data-reveal], .star-stat, .scribble');

  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    el.dispatchEvent(new CustomEvent('revealed'));
  }
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach(el => io.observe(el));
  } else {
    revealTargets.forEach(reveal);
  }
  /* Safety sweep: reveal anything in or above the viewport (anchor jumps, fast scrolls, missed callbacks) */
  function sweep() {
    const vh = window.innerHeight;
    revealTargets.forEach(el => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < vh * 0.98) reveal(el); });
  }
  let sweepTimer;
  window.addEventListener('scroll', () => { clearTimeout(sweepTimer); sweepTimer = setTimeout(sweep, 140); }, { passive: true });
  window.addEventListener('resize', sweep);
  window.addEventListener('load', () => { sweep(); setTimeout(sweep, 1200); setTimeout(sweep, 3500); });
  window.addEventListener('beforeprint', () => revealTargets.forEach(reveal));

  /* Hero highlighter swipe draws once the page is ready */
  setTimeout(() => $('#heroMarker').classList.add('is-in'), 120);

  /* Count-up for the star stickers. HTML already holds the final number, so no-JS is correct. */
  $$('.star-stat').forEach(el => {
    const n = $('[data-count]', el);
    const target = Number(n.dataset.count);
    const suffix = n.dataset.suffix || '';
    const fmt = v => Math.round(v).toLocaleString('en-US') + suffix;
    n.textContent = fmt(target);
    if (reduced) return;
    el.addEventListener('revealed', () => {
      n.textContent = fmt(0);
      tween(1500, e => { n.textContent = fmt(target * e); }, () => { n.textContent = fmt(target); });
    });
  });

  /* ========================================================================
     04 PROGRAM FINDER
     ======================================================================== */
  const finder = { grade: '35', subject: 'math' };
  const noteColors = ['yellow', 'sky', 'coral', 'green'];
  const tilts = [-1.6, 1.2, -0.8, 1.7, -1.2, 0.9];

  function renderFinder() {
    const b = band(finder.grade);
    const s = subject(finder.subject);
    const list = PROGRAMS.filter(p => p.subject === s.id && p.grades.includes(b.id));
    const title = $('#finderTitle');
    const out = $('#finderResults');

    if (!list.length) {
      const alts = SUBJECTS.filter(x => PROGRAMS.some(p => p.subject === x.id && p.grades.includes(b.id))).slice(0, 3);
      title.textContent = `No ${s.label} program for ${b.label} yet`;
      out.innerHTML = `
        <article class="note note--empty">
          <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="32" style="fill:var(--pencil-soft);stroke:var(--ink);stroke-width:3;stroke-dasharray:6 6"/><text x="40" y="54" text-anchor="middle" font-size="46" style="font-family:var(--font-hand);font-weight:700;fill:var(--coral-deep)">?</text></svg>
          <h4 class="note__title">We do not run ${esc(s.label)} for ${esc(b.label)} yet</h4>
          <p>Here is what we do offer at this grade, or ask us and we will point you to the best fit.</p>
          <div class="hero__cta">
            ${alts.map(a => `<button class="btn btn--primary btn--sm" type="button" data-subject="${a.id}">See ${esc(a.label)}</button>`).join('')}
            <a class="btn btn--ghost btn--sm" href="#enrol">Ask for a recommendation</a>
          </div>
        </article>`;
      $('#finderLive').textContent = `No ${s.label} programs for ${b.long} yet. ${alts.length} other subjects are available.`;
      return;
    }

    title.textContent = `${plural(list.length, 'program')} for ${b.long.replace(/^./, c => c.toUpperCase())} in ${s.label}`;
    out.innerHTML = list.map((p, i) => `
      <article class="note note--${noteColors[(i + b.id.length) % noteColors.length]}" style="--tilt:${tilts[i % tilts.length]}deg;--d:${i * 90}ms">
        <h4 class="note__title">${esc(p.name)}</h4>
        <ul class="note__meta" aria-label="Program format">
          <li>${icon('users')}${FORMATS[p.format].label}</li>
          <li>${icon('calendar')}${plural(p.perWeek, 'session')} a week</li>
        </ul>
        <p class="note__price"><b>${money(price(p.format, p.perWeek))}</b><small>per month</small></p>
        <p class="note__does-title">What your child will do</p>
        <ul class="note__does">${p.does.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
        <button class="btn btn--sm" type="button" data-book="${p.id}">Book an assessment</button>
      </article>`).join('');
    $('#finderLive').textContent = `${plural(list.length, 'program')} found for ${b.long} in ${s.label}.`;
  }

  function setRadio(name, value) {
    const r = $(`input[name="${name}"][value="${value}"]`);
    if (r) r.checked = true;
  }
  radioCards($('#finderGrades'), 'fgrade', e => { finder.grade = e.target.value; renderFinder(); });
  radioChips($('#finderSubjects'), 'fsubject', e => { finder.subject = e.target.value; renderFinder(); });
  setRadio('fgrade', finder.grade);
  setRadio('fsubject', finder.subject);
  renderFinder();

  $('#finderResults').addEventListener('click', e => {
    const sw = e.target.closest('[data-subject]');
    if (sw) { finder.subject = sw.dataset.subject; setRadio('fsubject', finder.subject); renderFinder(); return; }
    const bk = e.target.closest('[data-book]');
    if (bk) {
      const p = PROGRAMS.find(x => x.id === bk.dataset.book);
      prefillWizard({ grade: finder.grade, subject: p.subject, format: p.format });
    }
  });

  /* ========================================================================
     05 SESSION PATH: winding dashed path, pencil follows scroll
     ======================================================================== */
  (function initPath() {
    const wrap = $('#path');
    const svg = $('#pathSvg');
    const base = $('#pathBase');
    const drawn = $('#pathDraw');
    const pencil = $('#pathPencil');
    const steps = $$('.step', wrap);
    let pts = [], table = [], len = 0, startY = 0, endY = 0;

    /* offset* values ignore transforms, so reveal animations cannot skew the path */
    function build() {
      const w = wrap.offsetWidth, h = wrap.offsetHeight;
      const list = $('.path__steps', wrap);
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      pts = steps.map(s => {
        const m = $('.step__marker', s);
        return { x: list.offsetLeft + s.offsetLeft + m.offsetLeft + m.offsetWidth / 2, y: list.offsetTop + s.offsetTop + m.offsetTop + m.offsetHeight / 2 };
      });
      const amp = window.innerWidth >= 900 ? w * 0.17 : 20;
      startY = Math.max(0, pts[0].y - 34);
      endY = pts[pts.length - 1].y + 40;
      let d = `M ${pts[0].x} ${startY} L ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], dy = q.y - p.y, s = i % 2 ? -1 : 1;
        d += ` C ${p.x + s * amp} ${p.y + dy * 0.3} ${q.x + s * amp} ${q.y - dy * 0.3} ${q.x} ${q.y}`;
      }
      d += ` L ${pts[pts.length - 1].x} ${endY}`;
      base.setAttribute('d', d);
      drawn.setAttribute('d', d);
      len = base.getTotalLength();
      drawn.style.strokeDasharray = len;
      table = [];
      for (let i = 0; i <= 160; i++) { const l = len * i / 160; table.push({ l, y: base.getPointAtLength(l).y }); }
      update();
    }
    function lengthAtY(y) {
      let lo = 0, hi = table.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (table[mid].y < y) lo = mid + 1; else hi = mid; }
      return table[lo].l;
    }
    function update() {
      if (!len) return;
      let y;
      if (reduced) y = endY;
      else y = clamp(window.innerHeight * 0.55 - wrap.getBoundingClientRect().top, startY, endY);
      const l = lengthAtY(y);
      const pt = base.getPointAtLength(l);
      drawn.style.strokeDashoffset = len - l;
      pencil.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(-40)`);
      steps.forEach((s, i) => s.classList.toggle('is-done', y >= pts[i].y - 4));
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', build);
    window.addEventListener('load', build);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    build();
  })();

  /* ========================================================================
     06 TRY A QUESTION
     ======================================================================== */
  (function initQuiz() {
    const panel = $('#quizPanel');
    const st = { band: '35', i: 0, score: 0, marks: [] };
    const LETTERS = ['A', 'B', 'C', 'D'];
    const fixMoney = s => s.replace(/¤/g, CURRENCY);

    function dots(total) {
      return Array.from({ length: total }, (_, k) => {
        const cls = st.marks[k] === true ? 'is-right' : st.marks[k] === false ? 'is-wrong' : k === st.i ? 'is-now' : '';
        return `<span class="${cls}"></span>`;
      }).join('');
    }

    function render() {
      const qs = QUIZ[st.band];
      if (st.i >= qs.length) { renderResult(qs.length); return; }
      const q = qs[st.i];
      panel.innerHTML = `
        <div class="quiz__top">
          <p class="quiz__count">Question ${st.i + 1} of ${qs.length}</p>
          <div class="quiz__dots" aria-hidden="true">${dots(qs.length)}</div>
          <p class="quiz__score">Score: <span id="qScore">${st.score}</span></p>
        </div>
        <h3 class="quiz__q" id="qTitle" tabindex="-1">${esc(fixMoney(q.q))}</h3>
        <ul class="quiz__opts">
          ${q.opts.map((o, k) => `<li><button class="opt" type="button" data-k="${k}"><span class="opt__key" aria-hidden="true">${LETTERS[k]}</span><span class="opt__text">${esc(fixMoney(o))}</span><span class="opt__mark" aria-hidden="true"></span></button></li>`).join('')}
        </ul>
        <div class="quiz__tools"><button class="btn btn--ghost btn--sm" type="button" id="qHint">${icon('bulb')}Need a hint?</button></div>
        <p class="quiz__hint hand-note" id="qHintText" hidden></p>
        <div id="qFeedback" role="status"></div>`;
    }

    function renderResult(total) {
      const stars = Array.from({ length: total }, (_, k) => `<svg viewBox="0 0 24 24" class="${k < st.score ? 'is-won' : ''}" style="--i:${k}" aria-hidden="true" focusable="false"><use href="#i-star"/></svg>`).join('');
      const msg = st.score === total ? 'All three right. Lovely thinking!' : st.score ? 'A good start. Let\'s build on it together.' : 'These were tricky. That is exactly what a tutor is for.';
      panel.innerHTML = `
        <div class="quiz__result">
          <div class="quiz__stars" role="img" aria-label="${st.score} out of ${total} gold stars">${stars}</div>
          <h3 id="qTitle" tabindex="-1">${st.score} out of ${total}</h3>
          <p>${msg} A free assessment finds the level where your child is challenged but not stuck.</p>
          <div class="hero__cta">
            <a class="btn btn--primary" href="#enrol" id="qBook">Book an assessment to find the right level</a>
            <button class="btn btn--ghost" type="button" id="qAgain">Try again</button>
          </div>
        </div>`;
    }

    function reset(focus) {
      st.i = 0; st.score = 0; st.marks = [];
      render();
      if (focus) $('#qTitle').focus({ preventScroll: true });
    }

    panel.addEventListener('click', e => {
      const opt = e.target.closest('.opt');
      if (opt && !opt.disabled) {
        const qs = QUIZ[st.band], q = qs[st.i], k = Number(opt.dataset.k), ok = k === q.a;
        $$('.opt', panel).forEach(b => {
          b.disabled = true;
          const bk = Number(b.dataset.k);
          if (bk === q.a) { b.classList.add('is-correct'); $('.opt__mark', b).innerHTML = icon('check'); }
          else if (bk === k) { b.classList.add('is-wrong'); $('.opt__mark', b).innerHTML = icon('x'); }
        });
        st.marks[st.i] = ok;
        if (ok) st.score++;
        $('#qScore').textContent = st.score;
        $('.quiz__dots', panel).innerHTML = dots(qs.length);
        $('#qHint').disabled = true;
        const last = st.i === qs.length - 1;
        $('#qFeedback').innerHTML = `
          <div class="quiz__feedback ${ok ? 'is-right' : 'is-wrong'}">
            <b>${ok ? 'Correct!' : 'Not quite.'}</b> ${esc(fixMoney(q.why))}
          </div>
          <button class="btn btn--primary quiz__next" type="button" id="qNext">${last ? 'See my stars' : 'Next question'}</button>`;
        $('#qNext').focus();
        return;
      }
      if (e.target.closest('#qHint')) {
        const q = QUIZ[st.band][st.i], h = $('#qHintText');
        h.textContent = 'Hint: ' + fixMoney(q.hint);
        h.hidden = false;
        return;
      }
      if (e.target.closest('#qNext')) { st.i++; render(); $('#qTitle').focus({ preventScroll: true }); return; }
      if (e.target.closest('#qAgain')) { reset(true); return; }
      if (e.target.closest('#qBook')) prefillWizard({ grade: st.band });
    });

    createTabs($('#quizTabs'), BANDS.map(b => ({ id: b.id, label: 'Grades ' + b.label })), panel, id => { st.band = id; reset(false); }, st.band);
  })();

  /* ========================================================================
     07 WEEKLY SCHEDULE AND RESERVE DIALOG
     ======================================================================== */
  let reserved = store.get(STORAGE_KEY, {});
  const sched = { day: 1, subject: 'all' };
  const seatsLeft = s => s.cap - s.taken - (reserved[s.id] ? 1 : 0);
  const sessionWhenLong = s => `${DAY_NAMES[s.day]} ${shortDate(nextOccurrence(s.day, s.start))}, ${fmtTime(s.start)}`;
  const sessionTitle = s => `${subject(s.subject).label} for grades ${band(s.band).label} with ${tutor(s.tutor).short}`;

  function renderSchedule() {
    const list = SESSIONS.filter(s => s.day === sched.day && (sched.subject === 'all' || s.subject === sched.subject))
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    const out = $('#sessionList');
    const subj = sched.subject === 'all' ? '' : ` ${subject(sched.subject).label}`;
    $('#scheduleCount').textContent = list.length ? `${plural(list.length, 'session')}${subj ? ' of' + subj : ''} on ${DAY_NAMES[sched.day]}` : '';

    if (!list.length) {
      out.innerHTML = `<li class="session__empty">No${subj} sessions on ${DAY_NAMES[sched.day]}. Try another day or choose All subjects.</li>`;
      return;
    }
    out.innerHTML = list.map((s, i) => {
      const left = seatsLeft(s), mine = reserved[s.id];
      const seatText = mine ? `Seat reserved for ${esc(mine.child)}` : left <= 0 ? 'Full' : left <= 2 ? `Only ${plural(left, 'seat')} left` : `${plural(left, 'seat')} left`;
      const seatCls = mine ? '' : left <= 0 ? 'is-full' : left <= 2 ? 'is-low' : '';
      const btn = mine
        ? `<button class="btn btn--ghost btn--sm" type="button" data-cancel="${s.id}">Cancel seat</button>`
        : left <= 0 ? `<button class="btn btn--ghost btn--sm" type="button" disabled>Full</button>`
        : `<button class="btn btn--primary btn--sm" type="button" data-reserve="${s.id}">Reserve seat</button>`;
      return `
        <li class="session${mine ? ' is-reserved' : ''}" style="--d:${i * 60}ms">
          <p class="session__time">${fmtTime(s.start)}<small>${s.mins || 60} min</small></p>
          <p class="session__subject">${icon(subject(s.subject).icon)}<span>${esc(subject(s.subject).label)}</span></p>
          <p class="session__band">Grades ${band(s.band).label}</p>
          <p class="session__tutor">with ${esc(tutor(s.tutor).short)}</p>
          <p class="session__seats ${seatCls}">${seatText}</p>
          ${btn}
        </li>`;
    }).join('');
  }

  /* Day tabs: Monday to Saturday (closed Sunday), default to today */
  const todayIdx = new Date().getDay();
  sched.day = todayIdx === 0 ? 1 : todayIdx;
  createTabs($('#dayTabs'),
    [1, 2, 3, 4, 5, 6].map(d => ({ id: String(d), label: DAY_NAMES[d].slice(0, 3), sub: shortDate(nextOccurrence(d, '23:59')) })),
    $('#sessionPanel'), id => { sched.day = Number(id); renderSchedule(); }, String(sched.day));
  filterChips($('#scheduleFilter'), id => { sched.subject = id; renderSchedule(); }, 'All subjects');

  /* Reserve dialog (native <dialog>: showModal gives focus trap, Esc and inert background) */
  const dlg = $('#reserveDialog');
  const resForm = $('#resForm');
  const resInputs = { name: $('#rName'), email: $('#rEmail'), child: $('#rChild'), grade: $('#rGrade'), consent: $('#rConsent') };
  Object.entries({ name: 'name', email: 'email', child: 'name', grade: 'select', consent: 'consent' }).forEach(([k, rule]) => { resInputs[k].dataset.rule = rule; });
  resInputs.grade.innerHTML = '<option value="">Choose a grade</option>' + BANDS.map(b => `<option value="${b.id}">Grades ${b.label}</option>`).join('');
  liveValidate(Object.values(resInputs));
  let activeSession = null, lastTrigger = null, lastReservation = null;

  function openReserve(id, trigger) {
    const s = SESSIONS.find(x => x.id === id);
    activeSession = s; lastTrigger = trigger;
    resForm.reset();
    Object.values(resInputs).forEach(i => setError(i, ''));
    resInputs.grade.value = s.band;
    $('#resSession').textContent = `${sessionWhenLong(s)}: ${sessionTitle(s)}`;
    $('#resFormView').hidden = false;
    $('#resDoneView').hidden = true;
    document.body.classList.add('is-locked');
    dlg.showModal();
    resInputs.name.focus();
  }

  dlg.addEventListener('close', () => {
    document.body.classList.remove('is-locked');
    const back = activeSession && $(`[data-reserve="${activeSession.id}"], [data-cancel="${activeSession.id}"]`);
    const target = back || lastTrigger;
    if (target && document.contains(target)) target.focus();
    else $('#sessionPanel').focus({ preventScroll: true });
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); /* backdrop click */
  $('#resClose').addEventListener('click', () => dlg.close());
  $('#resCancel').addEventListener('click', () => dlg.close());
  $('#resDone').addEventListener('click', () => dlg.close());

  $('#sessionList').addEventListener('click', e => {
    const r = e.target.closest('[data-reserve]');
    if (r) { openReserve(r.dataset.reserve, r); return; }
    const c = e.target.closest('[data-cancel]');
    if (c) {
      delete reserved[c.dataset.cancel];
      store.set(STORAGE_KEY, reserved);
      renderSchedule();
      const again = $(`[data-reserve="${c.dataset.cancel}"]`);
      if (again) again.focus();
    }
  });

  resForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateAll(Object.values(resInputs))) return;
    /* FRONT-END ONLY: send { parent, email, child, grade, sessionId } to your booking endpoint here.
       Only the child's first name and a reference are kept in this browser. */
    const ref = makeRef();
    const child = resInputs.child.value.trim();
    reserved[activeSession.id] = { ref, child };
    store.set(STORAGE_KEY, reserved);
    lastReservation = { ref, session: activeSession };
    $('#resFormView').hidden = true;
    $('#resDoneView').hidden = false;
    $('#resDoneText').textContent = `${child} has a seat in ${sessionTitle(activeSession)}, ${sessionWhenLong(activeSession)}. We will email ${resInputs.email.value.trim()} to confirm.`;
    $('#resRef').textContent = ref;
    $('#resDoneTitle').focus();
    renderSchedule();
  });
  $('#resIcs').addEventListener('click', () => {
    const { ref, session } = lastReservation;
    downloadICS('bright-margin-trial-session.ics', {
      uid: ref, title: `Bright Margin free trial: ${subject(session.subject).label}`, start: nextOccurrence(session.day, session.start), mins: session.mins || 60,
      description: `${sessionTitle(session)}. Booking reference ${ref}.`
    });
  });

  /* ========================================================================
     08 TUTORS
     ======================================================================== */
  function avatarSvg(a) {
    const hairCap = `<path d="M30 44c-3-24 37-28 40 0-6-10-14-13-20-13s-14 3-20 13z" style="fill:${a.hair}"/>`;
    const back = a.style === 'long' ? `<path d="M26 56C22 18 78 18 74 56l4 36H22z" style="fill:${a.hair}"/>` : a.style === 'bun' ? `<circle cx="50" cy="15" r="10" style="fill:${a.hair}"/>` : '';
    const front = a.style === 'curly'
      ? `<g style="fill:${a.hair}"><circle cx="34" cy="31" r="9"/><circle cx="46" cy="24" r="10"/><circle cx="59" cy="25" r="10"/><circle cx="68" cy="34" r="9"/><circle cx="31" cy="44" r="6"/><circle cx="69" cy="44" r="6"/></g>` : hairCap;
    const glasses = a.glasses ? `<g style="fill:none;stroke:var(--ink-deep);stroke-width:1.8"><circle cx="43" cy="47" r="6.5"/><circle cx="57" cy="47" r="6.5"/><path d="M49.500 47h1"/></g>` : '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      ${back}
      <path d="M10 102c0-22 17-33 40-33s40 11 40 33z" style="fill:${a.shirt}"/>
      <rect x="43" y="58" width="14" height="14" rx="5" style="fill:${a.skin}"/>
      <ellipse cx="50" cy="45" rx="19" ry="22" style="fill:${a.skin}"/>
      ${front}
      <circle cx="43" cy="47" r="2.200" style="fill:var(--ink-deep)"/><circle cx="57" cy="47" r="2.200" style="fill:var(--ink-deep)"/>
      <path d="M43 56q7 6 14 0" style="fill:none;stroke:var(--ink-deep);stroke-width:2.200;stroke-linecap:round"/>
      ${glasses}
    </svg>`;
  }

  const tutorState = { subject: 'all' };
  function renderTutors() {
    const list = TUTORS.filter(t => tutorState.subject === 'all' || t.subjects.includes(tutorState.subject));
    $('#tutorCount').textContent = tutorState.subject === 'all' ? `${TUTORS.length} tutors on the team` : `${plural(list.length, 'tutor')} for ${subject(tutorState.subject).label}`;
    $('#tutorGrid').innerHTML = list.map((t, i) => `
      <article class="tutor" style="--tilt:${tilts[i % tilts.length]}deg;--d:${i * 70}ms;--note-bg:var(--${['pencil-soft', 'card', 'coral-soft', 'green-soft'][i % 4]})">
        <span class="pin" aria-hidden="true"></span>
        <div class="tutor__top">
          <div class="media avatar">${avatarSvg(t.avatar)}</div>
          <div><h3>${esc(t.name)}</h3><p class="tutor__role">${esc(t.role)}</p></div>
        </div>
        <ul class="tutor__tags" aria-label="Subjects">${t.subjects.map(s => `<li>${esc(subject(s).label)}</li>`).join('')}</ul>
        <p class="tutor__fun hand-note"><span class="sr-only">Fun fact: </span>${esc(t.fun)}</p>
        <button class="tutor__toggle" type="button" aria-expanded="false" aria-controls="bio-${t.id}">Read bio${icon('chev')}</button>
        <div class="tutor__bio" id="bio-${t.id}" inert><div><p>${esc(t.bio)}</p></div></div>
      </article>`).join('');
  }
  filterChips($('#tutorFilter'), id => { tutorState.subject = id; renderTutors(); }, 'All tutors');
  renderTutors();
  $('#tutorGrid').addEventListener('click', e => {
    const b = e.target.closest('.tutor__toggle');
    if (!b) return;
    const open = b.getAttribute('aria-expanded') !== 'true';
    const bio = document.getElementById(b.getAttribute('aria-controls'));
    b.setAttribute('aria-expanded', String(open));
    b.firstChild.textContent = open ? 'Hide bio' : 'Read bio';
    bio.classList.toggle('is-open', open);
    bio.inert = !open;
  });

  /* ========================================================================
     09 PROGRESS REPORT
     ======================================================================== */
  (function initReport() {
    const panel = $('#reportPanel');
    const reportEl = panel.closest('.report');
    let current = 'math';

    function chart(r) {
      const W = 360, H = 190, L = 34, Rm = 18, T = 18, B = 30;
      const x = i => L + i * (W - L - Rm) / (r.points.length - 1);
      const y = v => T + (1 - v / 100) * (H - T - B);
      const grid = [0, 25, 50, 75, 100].map(v => `<line class="chart__grid" x1="${L}" x2="${W - Rm}" y1="${y(v)}" y2="${y(v)}"/><text class="chart__axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
      const labels = r.months.map((m, i) => `<text class="chart__axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${m}</text>`).join('');
      const d = r.points.map((v, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
      const dots = r.points.map((v, i) => `<circle class="chart__dot" style="--i:${i}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="6"/>`).join('');
      const last = r.points.length - 1;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart: topics mastered rose from ${r.points[0]} percent in ${r.months[0]} to ${r.points[last]} percent in ${r.months[last]}.">
        ${grid}${labels}<path class="chart__line" pathLength="1" d="${d}"/>${dots}
        <text class="chart__label" x="${x(last) - 4}" y="${y(r.points[last]) - 14}" text-anchor="end">${r.points[last]}% mastered</text></svg>`;
    }

    function render(id) {
      current = id;
      const r = REPORT[id];
      panel.classList.remove('is-drawn');
      panel.innerHTML = `
        <div class="chart"><p class="chart__title">Topics mastered, by month (percent)</p>${chart(r)}</div>
        <div class="skills"><p class="chart__title">Skills right now</p>
          ${r.skills.map(([n, v], i) => `<div class="skill"><div class="skill__row"><span>${esc(n)}</span><span>${v}%</span></div><div class="skill__bar" role="img" aria-label="${esc(n)}: ${v} percent"><span style="--w:${v}%;--i:${i}"></span></div></div>`).join('')}
        </div>
        <div class="teacher-note"><span class="stamp">${esc(r.status)}</span><p>${esc(r.note)}</p><p class="teacher-note__sig">${esc(r.sig)}</p></div>`;
      if (reportEl.classList.contains('is-in') || reduced) play();
    }
    function play() {
      setTimeout(() => { panel.classList.add('is-drawn'); $$('.chart', panel).forEach(c => c.classList.add('is-drawn')); }, 60);
    }
    reportEl.addEventListener('revealed', play);
    createTabs($('#reportTabs'), Object.entries(REPORT).map(([id, r]) => ({ id, label: r.label })), panel, render, current);
  })();

  /* ========================================================================
     10 TESTIMONIAL CAROUSEL
     ======================================================================== */
  (function initCarousel() {
    const root = $('#carousel');
    const track = $('#carouselTrack');
    const slides = $$('.slide', track);
    const dotsBox = $('#carDots');
    const pauseBtn = $('#carPause');
    let index = 0, paused = reduced, hover = false, timer = null;

    dotsBox.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show testimonial ${i + 1} of ${slides.length}"></button>`).join('');
    const dots = $$('button', dotsBox);

    function go(i, announce) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(${-index * 100}%)`;
      slides.forEach((s, k) => { s.inert = k !== index; s.setAttribute('aria-hidden', String(k !== index)); });
      dots.forEach((d, k) => { if (k === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      track.setAttribute('aria-live', announce ? 'polite' : 'off');
    }
    function setPaused(p) {
      paused = p;
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.innerHTML = `${icon(p ? 'play' : 'pause')}<span>${p ? 'Play' : 'Pause'}</span>`;
      restart();
    }
    function restart() {
      clearInterval(timer);
      if (!paused) timer = setInterval(() => { if (!hover && !document.hidden && !root.contains(document.activeElement)) go(index + 1, false); }, 7000);
    }
    $('#carPrev').addEventListener('click', () => go(index - 1, true));
    $('#carNext').addEventListener('click', () => go(index + 1, true));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i, true)));
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    root.addEventListener('mouseenter', () => { hover = true; });
    root.addEventListener('mouseleave', () => { hover = false; });
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { go(index + 1, true); } else if (e.key === 'ArrowLeft') { go(index - 1, true); }
    });
    /* Swipe */
    let sx = null;
    const vp = $('.carousel__viewport', root);
    vp.addEventListener('pointerdown', e => { sx = e.clientX; });
    vp.addEventListener('pointerup', e => {
      if (sx !== null && Math.abs(e.clientX - sx) > 50) go(index + (e.clientX < sx ? 1 : -1), true);
      sx = null;
    });
    vp.addEventListener('pointercancel', () => { sx = null; });
    go(0, false);
    setPaused(paused);
  })();

  /* ========================================================================
     11 PRICING CALCULATOR
     ======================================================================== */
  const pricing = { sessions: 2, sibling: false };
  function renderPricing(bump) {
    $('#sessValue').textContent = pricing.sessions;
    $('#sessMinus').disabled = pricing.sessions <= 1;
    $('#sessPlus').disabled = pricing.sessions >= MAX_SESSIONS;
    $$('.plan').forEach(card => {
      const p = price(card.dataset.plan, pricing.sessions);
      const el = $('[data-price]', card);
      el.textContent = money(p);
      if (bump) { el.classList.remove('price-bump'); void el.offsetWidth; el.classList.add('price-bump'); }
      const sib = $('[data-sib]', card);
      sib.hidden = !pricing.sibling;
      if (pricing.sibling) {
        const second = p * (1 - SIBLING_PCT / 100);
        sib.textContent = `Two children: ${money(p + second)} a month in total. Your sibling saves ${money(p - second)}.`;
      }
    });
  }
  $('#sessMinus').addEventListener('click', () => { pricing.sessions = Math.max(1, pricing.sessions - 1); renderPricing(true); });
  $('#sessPlus').addEventListener('click', () => { pricing.sessions = Math.min(MAX_SESSIONS, pricing.sessions + 1); renderPricing(true); });
  $('#siblingToggle').addEventListener('change', e => { pricing.sibling = e.target.checked; renderPricing(false); });
  $$('[data-plan-pick]').forEach(a => a.addEventListener('click', () => { wiz.format = a.dataset.planPick; setRadio('wformat', wiz.format); }));
  renderPricing(false);

  /* ========================================================================
     12 ENROLMENT WIZARD
     ======================================================================== */
  const wiz = { step: 1, grade: '', subject: '', format: 'any', slot: '' };
  const wizForm = $('#enrolForm');
  const panels = $$('.wiz-step', wizForm);
  const wizInputs = [$('#pName'), $('#pEmail'), $('#pPhone'), $('#cName'), $('#pConsent')];
  ['name', 'email', 'phone', 'name', 'consent'].forEach((rule, i) => { wizInputs[i].dataset.rule = rule; });
  liveValidate(wizInputs);
  let booking = null;

  radioCards($('#wizGrades'), 'egrade', e => { wiz.grade = e.target.value; wiz.slot = ''; });
  radioChips($('#wizSubjects'), 'esubject', e => { wiz.subject = e.target.value; wiz.slot = ''; });
  $('#wizFormats').addEventListener('change', e => { wiz.format = e.target.value; });

  const wizError = n => $(`#wiz${n}-error`);
  function showWizError(n, msg) { const el = wizError(n); el.textContent = msg; el.hidden = !msg; }

  function eligibleSlots() {
    return SESSIONS.filter(s => s.subject === wiz.subject && s.band === wiz.grade && seatsLeft(s) > 0)
      .sort((a, b) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start)).slice(0, 6);
  }
  function renderSlots() {
    const list = eligibleSlots();
    $('#wizSlotHint').textContent = list.length
      ? `Free 30-minute assessments run at these times for ${subject(wiz.subject).label}, grades ${band(wiz.grade).label}.`
      : `There are no open ${subject(wiz.subject).label} sessions for grades ${band(wiz.grade).label} this week. Choose "Not sure yet" and we will find a time for you.`;
    $('#wizSlots').innerHTML = list.map(s => `
      <label class="slot"><input type="radio" name="eslot" value="${s.id}" ${wiz.slot === s.id ? 'checked' : ''}>
        <span class="slot__body"><b>${sessionWhenLong(s)}</b><span>${esc(sessionTitle(s))}</span><small>${plural(seatsLeft(s), 'seat')} left</small></span></label>`).join('') + `
      <label class="slot"><input type="radio" name="eslot" value="any" ${wiz.slot === 'any' ? 'checked' : ''}>
        <span class="slot__body"><b>Not sure yet</b><span>We will call or email to find a time that suits you.</span></span></label>`;
  }
  $('#wizSlots').addEventListener('change', e => { wiz.slot = e.target.value; showWizError(2, ''); });

  function slotLabel() {
    if (wiz.slot === 'any') return 'We will contact you to find a time';
    const s = SESSIONS.find(x => x.id === wiz.slot);
    return s ? `${sessionWhenLong(s)} with ${tutor(s.tutor).short}` : '';
  }
  function renderReview() {
    const rows = [
      ['Student', `${wizInputs[3].value.trim()}, grades ${band(wiz.grade).label}`, 1],
      ['Help with', `${subject(wiz.subject).label}${wiz.format === 'any' ? '' : ', ' + FORMATS[wiz.format].label}`, 1],
      ['Assessment', slotLabel(), 2],
      ['Parent or guardian', wizInputs[0].value.trim(), 3],
      ['Contact', wizInputs[1].value.trim() + (wizInputs[2].value.trim() ? ', ' + wizInputs[2].value.trim() : ''), 3]
    ];
    $('#wizReview').innerHTML = rows.map(([k, v, s]) => `
      <div class="review__row"><dt>${k}</dt><dd>${esc(v)}</dd><button class="btn btn--ghost btn--sm" type="button" data-edit="${s}">Edit<span class="sr-only"> ${k.toLowerCase()}</span></button></div>`).join('');
  }

  function showStep(n, focus) {
    wiz.step = n;
    panels.forEach(p => { p.hidden = Number(p.dataset.step) !== n; });
    $('#wizBack').hidden = n === 1;
    $('#wizNext').hidden = n === 4;
    $('#wizSubmit').hidden = n !== 4;
    $$('[data-step-label]').forEach(li => {
      const k = Number(li.dataset.stepLabel);
      li.classList.toggle('is-done', k < n);
      li.classList.toggle('is-current', k === n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('#wizProgress').style.setProperty('--p', `${(n - 0.5) * 25}%`);
    if (n === 2) renderSlots();
    if (n === 4) renderReview();
    $('#wizLive').textContent = `Step ${n} of 4`;
    if (focus) {
      const h = $('h3', panels[n - 1]);
      h.focus({ preventScroll: true });
      const top = $('#wizard').getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.5) scrollToEl($('#wizard'));
    }
  }

  function validateStep(n) {
    if (n === 1) {
      if (!wiz.grade || !wiz.subject) { showWizError(1, !wiz.grade ? 'Choose your child\'s grade to continue.' : 'Choose what your child needs help with to continue.'); return false; }
      showWizError(1, ''); return true;
    }
    if (n === 2) {
      if (!wiz.slot) { showWizError(2, 'Choose a time, or "Not sure yet", to continue.'); return false; }
      showWizError(2, ''); return true;
    }
    if (n === 3) return validateAll(wizInputs);
    return true;
  }

  $('#wizNext').addEventListener('click', () => { if (validateStep(wiz.step)) showStep(wiz.step + 1, true); });
  $('#wizBack').addEventListener('click', () => showStep(wiz.step - 1, true));
  $('#wizReview').addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) showStep(Number(b.dataset.edit), true); });
  wizForm.addEventListener('keydown', e => { /* Enter advances instead of submitting early */
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio' && wiz.step < 4) { e.preventDefault(); $('#wizNext').click(); }
  });

  wizForm.addEventListener('submit', e => {
    e.preventDefault();
    if (wiz.step !== 4) return;
    /* FRONT-END ONLY: POST { grade, subject, format, slot, parentName, email, phone, childFirstName }
       to your booking endpoint here, then show the success state on a 2xx response. */
    const s = SESSIONS.find(x => x.id === wiz.slot);
    booking = { ref: makeRef(), session: s || null };
    $('#tkChild').textContent = `${wizInputs[3].value.trim()}, grades ${band(wiz.grade).label}`;
    $('#tkSlot').textContent = s ? sessionWhenLong(s) : 'Time to be confirmed';
    $('#tkProgram').textContent = `${subject(wiz.subject).label}${wiz.format === 'any' ? '' : ', ' + FORMATS[wiz.format].short}`;
    $('#tkRef').textContent = booking.ref;
    $('#wizDoneText').textContent = `Thank you, ${wizInputs[0].value.trim()}. We will email ${wizInputs[1].value.trim()} within one working day to confirm ${wizInputs[3].value.trim()}'s free assessment.`;
    $('#wizIcs').hidden = !s;
    wizForm.hidden = true;
    $('#wizProgress').hidden = true;
    $('#wizDone').hidden = false;
    $('#wizLive').textContent = 'Booking confirmed';
    $('#wizDoneTitle').focus({ preventScroll: true });
    scrollToEl($('#wizard'));
  });
  $('#wizIcs').addEventListener('click', () => {
    const s = booking.session;
    downloadICS('bright-margin-assessment.ics', {
      uid: booking.ref, title: 'Bright Margin free assessment', start: nextOccurrence(s.day, s.start), mins: 30,
      description: `Free assessment, ${sessionTitle(s)}. Booking reference ${booking.ref}.`
    });
  });
  $('#wizAgain').addEventListener('click', () => {
    wizForm.reset();
    Object.assign(wiz, { grade: '', subject: '', format: 'any', slot: '' });
    wizInputs.forEach(i => setError(i, ''));
    wizForm.hidden = false;
    $('#wizProgress').hidden = false;
    $('#wizDone').hidden = true;
    showStep(1, true);
  });

  /* Pre-fill from the program finder, quiz result or pricing, then jump to the form */
  function prefillWizard({ grade, subject: subj, format }) {
    if (!$('#wizDone').hidden) $('#wizAgain').click();
    if (grade) { wiz.grade = grade; setRadio('egrade', grade); }
    if (subj) { wiz.subject = subj; setRadio('esubject', subj); }
    if (format) { wiz.format = format; setRadio('wformat', format); }
    wiz.slot = '';
    showStep(1, false);
    setTimeout(() => scrollToEl($('#wizard')), 0);
  }
  showStep(1, false);

  /* ========================================================================
     13 FAQ ACCORDION
     ======================================================================== */
  (function initFaq() {
    const root = $('#accordion');
    const btns = $$('.acc__btn', root);
    root.addEventListener('click', e => {
      const b = e.target.closest('.acc__btn');
      if (!b) return;
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      b.closest('.acc').classList.toggle('is-open', open);
    });
    root.addEventListener('keydown', e => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let n = -1;
      if (e.key === 'ArrowDown') n = (i + 1) % btns.length;
      else if (e.key === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = btns.length - 1;
      if (n >= 0) { e.preventDefault(); btns[n].focus(); }
    });
  })();

  /* ========================================================================
     14 HOURS AND OPEN STATUS
     ======================================================================== */
  (function initHours() {
    const body = $('#hoursBody');
    const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
    body.innerHTML = order.map(d => {
      const h = HOURS[d];
      return `<tr data-day="${d}"><th scope="row">${DAY_NAMES[d]}</th><td>${h ? `${fmtTime(h[0])} to ${fmtTime(h[1])}` : 'Closed'}</td></tr>`;
    }).join('');

    function update() {
      const now = new Date();
      const day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
      $$('tr', body).forEach(tr => {
        const on = Number(tr.dataset.day) === day;
        tr.classList.toggle('is-today', on);
        const th = $('th', tr), old = $('.hours__today', th);
        if (on && !old) th.insertAdjacentHTML('beforeend', '<span class="hours__today">today</span>');
        if (!on && old) old.remove();
      });
      const status = $('#openStatus'), text = $('#openText');
      const h = HOURS[day];
      let msg, cls;
      if (h && mins >= toMinutes(h[0]) && mins < toMinutes(h[1])) {
        const left = toMinutes(h[1]) - mins;
        cls = 'is-open';
        msg = left <= 60 ? `Open, closing soon at ${fmtTime(h[1])}` : `Open now, until ${fmtTime(h[1])}`;
      } else {
        cls = 'is-closed';
        if (h && mins < toMinutes(h[0])) msg = `Closed, opens today at ${fmtTime(h[0])}`;
        else {
          let k = 1;
          while (k <= 7 && !HOURS[(day + k) % 7]) k++;
          const nd = (day + k) % 7;
          msg = `Closed, opens ${k === 1 ? 'tomorrow' : DAY_NAMES[nd]} at ${fmtTime(HOURS[nd][0])}`;
        }
      }
      status.classList.remove('is-open', 'is-closed');
      status.classList.add(cls);
      text.textContent = msg;
    }
    update();
    setInterval(update, 60000);
  })();

  /* ========================================================================
     15 STICKY MOBILE BAR AND FOOTER YEAR
     ======================================================================== */
  (function initBar() {
    const bar = $('#bottomBar');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        bar.classList.toggle('is-hidden', entries.some(e => e.isIntersecting));
      }, { threshold: 0.15 });
      io.observe($('#wizard'));
    }
    $('#year').textContent = new Date().getFullYear();
  })();
})();
