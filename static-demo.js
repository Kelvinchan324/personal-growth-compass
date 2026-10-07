/* GitHub Pages adapter.
 * The full school version uses server.py + SQLite. This public preview keeps
 * fictional demo progress only in the visitor's own browser.
 */
(() => {
  const isStaticDemo = location.hostname.endsWith('.github.io') ||
    new URLSearchParams(location.search).has('static-demo');
  if (!isStaticDemo) return;

  document.documentElement.classList.add('static-demo');
  const nativeFetch = window.fetch.bind(window);
  const storageKey = 'qts-growth-compass-public-preview-v1';
  const sessionKey = 'qts-growth-compass-public-session-v1';
  const siteBase = new URL('.', location.href).pathname;

  const now = () => new Date().toISOString();
  const emptyLearner = (code, name) => ({
    id: code === '2401' ? 1 : 2,
    username: `QTS-${code}`,
    role: 'student',
    name,
    classroom: 'Demo',
    lessons: [],
    daily_notes: [],
    reflections: [],
    activity_runs: [],
    activity_progress: [],
    companions: {
      settings: {companion: 'both', motion: true, dock: true},
      choices: [], practice: []
    },
    community: {enabled: false, interests: [], learning: '', has_shares: false}
  });

  const freshState = () => ({
    learners: {
      '2401': emptyLearner('2401', 'Kai Wong'),
      '2402': emptyLearner('2402', 'Mia Chan')
    },
    nextRunId: 1
  });

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey));
      if (parsed?.learners?.['2401'] && parsed?.learners?.['2402']) return parsed;
    } catch (_) {}
    return freshState();
  }
  function saveState(state) { localStorage.setItem(storageKey, JSON.stringify(state)); }
  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(sessionKey)); } catch (_) { return null; }
  }
  function setSession(value) {
    if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value));
    else sessionStorage.removeItem(sessionKey);
  }
  function reply(status, body) {
    return new Response(JSON.stringify(body), {
      status, headers: {'Content-Type': 'application/json; charset=utf-8'}
    });
  }
  function learnerFor(session, state) { return session ? state.learners[session.code] : null; }
  function publicLearner(learner, includePrivate) {
    const result = {
      id: learner.id, username: learner.username, role: 'student',
      name: learner.name, classroom: learner.classroom,
      lessons: learner.lessons,
      activity_progress: learner.activity_progress
    };
    if (includePrivate) {
      result.daily_notes = learner.daily_notes;
      result.reflections = learner.reflections;
      result.activity_runs = learner.activity_runs;
    }
    return result;
  }
  function recalculateActivities(learner) {
    const counts = new Map();
    learner.activity_runs.forEach(run => {
      if (!counts.has(run.unit)) counts.set(run.unit, new Set());
      counts.get(run.unit).add(run.activity_id);
    });
    learner.activity_progress = [...counts].map(([unit, ids]) => ({unit, completed: ids.size}));
  }
  async function activityUnit(id) {
    const urls = ['activities.json', 'life-planning.json'];
    for (const file of urls) {
      try {
        const response = await nativeFetch(new URL(file, location.href));
        const item = (await response.json()).activities.find(activity => activity.id === id);
        if (item) return item.unit;
      } catch (_) {}
    }
    return 0;
  }
  function companionData(learner) {
    const completedUnits = new Set(learner.lessons
      .filter(item => item.day >= 1 && item.day <= 280)
      .map(item => Math.floor((item.day - 1) / 40) + 1));
    learner.companions.practice.forEach(item => completedUnits.add(item.unit));
    const choices = [...learner.companions.choices].sort((a, b) => a.chapter - b.chapter);
    const chosen = new Set(choices.map(item => item.chapter));
    const available = [];
    for (let chapter = 1; chapter <= 7; chapter++) {
      if (completedUnits.has(chapter) && Array.from({length: chapter - 1}, (_, i) => i + 1).every(i => chosen.has(i))) {
        available.push(chapter);
      }
    }
    let ending = null;
    if (choices.length === 7) {
      const routes = choices.map(item => item.route);
      ending = [...new Set(routes)].sort((a, b) => {
        const count = route => routes.filter(value => value === route).length;
        return count(b) - count(a) || routes.lastIndexOf(b) - routes.lastIndexOf(a);
      })[0];
    }
    return {
      settings: learner.companions.settings,
      choices,
      practised_units: [...completedUnits].sort(),
      available,
      completed: choices.length,
      growth: choices.length === 7 ? 3 : choices.length >= 4 ? 2 : choices.length >= 2 ? 1 : 0,
      ending
    };
  }

  async function apiResponse(path, options = {}) {
    const state = loadState();
    const session = getSession();
    const body = options.body ? JSON.parse(options.body) : {};

    if (path === '/api/login' && options.method === 'POST') {
      const username = String(body.username || '').trim().toUpperCase();
      const match = username.match(/^(QTS|PARENT)-(2401|2402)$/);
      if (!match || body.password !== 'growth' ||
          (body.role === 'student' ? match[1] !== 'QTS' : match[1] !== 'PARENT')) {
        return reply(401, {error: 'credentials'});
      }
      const role = match[1] === 'QTS' ? 'student' : 'parent';
      setSession({code: match[2], role});
      return reply(200, {ok: true});
    }
    if (!session) return reply(401, {error: 'signin'});
    const learner = learnerFor(session, state);
    const user = session.role === 'student'
      ? {id: learner.id, username: learner.username, role: 'student', name: learner.name, classroom: learner.classroom}
      : {id: learner.id + 100, username: `PARENT-${session.code}`, role: 'parent', name: `Demo parent of ${learner.name}`, classroom: ''};

    if (path === '/api/me' && (!options.method || options.method === 'GET')) {
      return reply(200, {user, students: [publicLearner(learner, session.role === 'student')]});
    }
    if (path === '/api/logout') { setSession(null); return reply(200, {ok: true}); }
    if (session.role !== 'student') return reply(403, {error: 'read_only'});

    if (path === '/api/complete') {
      if (!learner.lessons.some(item => item.day === 1)) learner.lessons.push({day: 1, completed_at: now()});
      learner.reflections = learner.reflections.filter(item => item.day !== 1);
      learner.reflections.push({day: 1, mood: body.mood, selections: JSON.stringify(body.selections || [])});
      saveState(state); return reply(200, {ok: true});
    }
    if (path === '/api/daily/complete') {
      if (!learner.lessons.some(item => item.day === body.day)) learner.lessons.push({day: body.day, completed_at: now()});
      let privateSaved = false;
      if (body.save_private === true && typeof body.discovery === 'string' && body.discovery.trim()) {
        learner.daily_notes = learner.daily_notes.filter(item => item.day !== body.day);
        learner.daily_notes.push({day: body.day, discovery: body.discovery.trim(), updated_at: now()});
        privateSaved = true;
      }
      saveState(state); return reply(200, {ok: true, private_saved: privateSaved});
    }
    if (path === '/api/daily/forget') {
      learner.daily_notes = learner.daily_notes.filter(item => item.day !== body.day);
      saveState(state); return reply(200, {ok: true});
    }
    if (path === '/api/checkins') {
      const unit = await activityUnit(body.activity_id);
      if (!Array.isArray(body.answers) || body.answers.every(answer => answer === -1)) return reply(400, {error: 'empty'});
      const id = state.nextRunId++;
      learner.activity_runs.unshift({id, activity_id: body.activity_id, unit, answers: JSON.stringify(body.answers), completed_at: now()});
      if (body.share_aggregate === true) learner.community.has_shares = true;
      recalculateActivities(learner); saveState(state); return reply(200, {ok: true, id});
    }
    if (path === '/api/companions' && (!options.method || options.method === 'GET')) return reply(200, companionData(learner));
    if (path === '/api/companions/settings') {
      learner.companions.settings = {companion: body.companion, motion: body.motion, dock: body.dock};
      saveState(state); return reply(200, {ok: true, companions: companionData(learner)});
    }
    if (path === '/api/companions/practice') {
      const unit = await activityUnit(body.activity_id);
      if (unit && !learner.companions.practice.some(item => item.activity_id === body.activity_id)) {
        learner.companions.practice.push({activity_id: body.activity_id, unit});
      }
      saveState(state); return reply(200, {ok: true, companions: companionData(learner)});
    }
    if (path === '/api/companions/choice') {
      const current = companionData(learner);
      if (!current.available.includes(body.chapter)) return reply(403, {error: 'chapter_locked'});
      learner.companions.choices = learner.companions.choices.filter(item => item.chapter !== body.chapter);
      learner.companions.choices.push({chapter: body.chapter, route: body.route});
      saveState(state); return reply(200, {ok: true, companions: companionData(learner)});
    }
    if (path === '/api/community' && (!options.method || options.method === 'GET')) {
      return reply(200, {
        profile: {enabled: learner.community.enabled, interests: learner.community.interests, learning: learner.community.learning},
        matches: [], blocked: [], has_shares: learner.community.has_shares,
        alias: `Explorer ${String(learner.id).padStart(3, '0')}`,
        stats: {month: new Date().toISOString().slice(0, 7), available: false}
      });
    }
    if (path === '/api/community/profile') {
      learner.community = {...learner.community, enabled: body.enabled, interests: body.interests || [], learning: body.learning || ''};
      saveState(state); return reply(200, {ok: true});
    }
    if (path === '/api/community/withdraw') {
      learner.community.has_shares = false; saveState(state); return reply(200, {ok: true});
    }
    if (path === '/api/community/request') return reply(403, {error: 'unavailable'});
    return reply(404, {error: 'not_found'});
  }

  window.fetch = (input, options = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.startsWith('/api/')) return apiResponse(url, options);
    if (url.startsWith('/')) return nativeFetch(siteBase + url.slice(1), options);
    return nativeFetch(input, options);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const banner = document.createElement('div');
    banner.className = 'public-demo-banner';
    banner.innerHTML = `<span>公開試用版 · Public preview — progress stays only in this browser.</span>
      <span class="public-demo-banner-actions"><button type="button" id="reset-public-demo">重設 / Reset</button>
      <a href="https://github.com/Kelvinchan324/personal-growth-compass">GitHub</a></span>`;
    document.body.prepend(banner);
    document.querySelector('#reset-public-demo').addEventListener('click', () => {
      if (confirm('Reset all public-preview progress in this browser?')) {
        localStorage.removeItem(storageKey); sessionStorage.removeItem(sessionKey); location.reload();
      }
    });
  });
})();
