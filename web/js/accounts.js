let linkedStudents = [];
let selectedStudentId = null;
let chartDays = 7;
const t = (zh, en) => authCopy(zh, en);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

async function api(path, body) {
  const response = await fetch(path, {method: body ? 'POST' : 'GET', credentials: 'same-origin',
    headers: body ? {'Content-Type':'application/json','X-QTS-Request':'1'} : {},
    body: body ? JSON.stringify(body) : undefined});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'network');
  return result;
}
function activeStudent() { return linkedStudents.find(student => student.id === selectedStudentId) || linkedStudents[0]; }
async function refreshAccount() {
  const result = await api('/api/me');
  session = result.user;
  linkedStudents = result.students;
  const student = activeStudent();
  selectedStudentId = student?.id;
  state.completed = Boolean(student?.lessons.some(lesson => lesson.day === 1));
  updateAccountUI();
}
function clearAccount() {
  session = null; linkedStudents = []; selectedStudentId = null;
  Object.assign(state, {completed: false, selections: [], mood: null});
  updateAccountUI();
}
function errorMessage(error) {
  const messages = {
    credentials: t('帳戶、密碼或身份不正確，請再試一次。','The username, password or role is incorrect. Please try again.'),
    rate_limit: t('嘗試次數過多，請五分鐘後再試。','Too many attempts. Please try again in five minutes.'),
    signin: t('請重新登入以儲存進度。','Please sign in again to save your progress.'),
    read_only: t('家長可以預覽內容；只有學生帳戶可以儲存學習進度。','Parents can preview lessons; only student accounts can save progress.')
  };
  return messages[error.message] || t('暫時無法連接。請確認本機服務正在運行，然後再試。','Unable to connect. Check that the local app server is running, then try again.');
}
const originalLoginView = renderLogin;
renderLogin = function () {
  originalLoginView();
  document.querySelector('.auth-benefits').insertAdjacentHTML('beforebegin', `<img class="family-art" src="family.svg" alt="${t('家長和學生一起閱讀成長日記','A parent and student sharing a growth journal')}" />`);
};

bindAuthActions = function () {
  const form = document.querySelector('#login-form');
  const username = document.querySelector('#login-id');
  const password = document.querySelector('#login-code');
  password.previousSibling.nodeValue = t('密碼','Password');
  password.value = '';
  password.placeholder = t('輸入密碼','Enter password');
  form.querySelector('button[type="submit"]').innerHTML = `${t('登入','Sign in')} <span>→</span>`;
  form.insertAdjacentHTML('beforeend', '<p class="form-error" role="alert" hidden></p>');
  const note = form.querySelector('.demo-note');
  function roleChanged(role) {
    document.querySelector('#login-role').value = role;
    document.querySelectorAll('[data-role]').forEach(button => {
      button.classList.toggle('active', button.dataset.role === role);
      button.setAttribute('aria-pressed', String(button.dataset.role === role));
    });
    username.previousSibling.nodeValue = t('帳戶名稱','Username');
    username.value = role === 'student' ? 'QTS-2401' : 'PARENT-2401';
    username.placeholder = username.value;
    document.querySelector('#auth-subtitle').textContent = role === 'student'
      ? t('登入以繼續你的學習進度','Sign in to continue your learning journey')
      : t('查看與你帳戶連結的學生進度','View students linked to your parent account');
    note.innerHTML = `${t('示範家庭','Sample families')}:<br>QTS-2401 ↔ PARENT-2401<br>QTS-2402 ↔ PARENT-2402<br>${t('四個示範帳戶密碼均為','All four sample passwords are')} <b>growth</b>`;
    form.querySelector('.form-error').hidden = true;
  }
  document.querySelectorAll('[data-role]').forEach(button => button.addEventListener('click', () => roleChanged(button.dataset.role)));
  roleChanged('student');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    const error = form.querySelector('.form-error');
    button.disabled = true; error.hidden = true;
    try {
      await api('/api/login', {username: username.value.trim(), password: password.value,
        role: document.querySelector('#login-role').value, remember: form.querySelector('[type="checkbox"]').checked});
      password.value = '';
      await refreshAccount();
      renderDashboard();
    } catch (failure) { error.textContent = errorMessage(failure); error.hidden = false; }
    finally { button.disabled = false; }
  });
};

function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
function localDays(count) { return Array.from({length: count}, (_, index) => {const day = new Date(); day.setHours(12,0,0,0); day.setDate(day.getDate() - count + 1 + index); return dateKey(day);}); }
function streak(lessons) {
  const completed = new Set(lessons.map(lesson => dateKey(new Date(lesson.completed_at))));
  const days = localDays(280).reverse();
  let index = completed.has(days[0]) ? 0 : 1;
  let total = 0; while (index < days.length && completed.has(days[index++])) total++;
  return total;
}

renderDashboard = function () {
  if (!session) return renderLogin();
  currentView = 'dashboard';
  const student = activeStudent();
  const parent = session.role === 'parent';
  const lessons = student?.lessons || [];
  const total = lessons.length;
  const percent = (total / 280 * 100).toFixed(1);
  app.innerHTML = `
    <section class="account-hero shell"><div><span class="section-kicker">${parent ? t('家長同行','PARENT SPACE') : t('我的成長空間','MY GROWTH SPACE')}</span>
    <h1>${t('你好，','Hello, ')}${escapeHTML(session.name)}</h1><p>${parent ? t('了解孩子的練習，陪伴每一個小進步。','Follow your child’s practice and support every small step.') : t('每一次練習，都讓你更了解自己。','Every practice helps you understand yourself a little more.')}</p></div>
    <div class="dashboard-actions"><button class="button ghost" id="refresh-progress">↻ ${t('更新進度','Refresh')}</button><button class="button ghost" id="logout-button">${t('登出','Sign out')}</button></div></section>
    <div class="shell"><p id="dashboard-message" role="status" class="form-error" hidden></p></div>
    ${student ? `<section class="shell account-grid">
      <article class="account-summary"><div class="student-line"><div class="student-avatar">${escapeHTML(student.name[0])}</div><div><small>${parent ? t('已連結學生','LINKED STUDENT') : t('學生檔案','STUDENT PROFILE')}</small><h2>${escapeHTML(student.name)}</h2><p>${escapeHTML(student.classroom)} · ${escapeHTML(student.username)}</p></div><span class="active-chip">${t('已連結','Connected')}</span></div>
      ${parent && linkedStudents.length > 1 ? `<label class="student-picker">${t('切換學生','Select student')}<select id="student-picker">${linkedStudents.map(s => `<option value="${s.id}" ${s.id === student.id ? 'selected' : ''}>${escapeHTML(s.name)}</option>`).join('')}</select></label>` : ''}
      <div class="metric-row"><div><strong>${total}<small>/280</small></strong><span>${t('已完成課節','Lessons completed')}</span></div><div><strong>${streak(lessons)}</strong><span>${t('連續學習日數','Day streak')}</span></div><div><strong>${total ? 1 : 0}</strong><span>${t('起步徽章','Starter badges')}</span></div></div>
      <div class="link-proof"><span>⌘</span>${parent ? `${escapeHTML(session.username)} → ${escapeHTML(student.username)}` : t('學習記錄已連結至你的學生帳戶','Learning records are linked to your student account')}</div></article>
      <article class="illustrated-mission"><img src="family.svg" alt="${t('一起閱讀、練習和成長','Reading, practising and growing together')}"/><div><span class="section-kicker">${t('今天的小步驟','TODAY’S SMALL STEP')}</span><h2>${t('我現在是甚麼感受？','What am I feeling right now?')}</h2><button class="button primary" data-start-day>${parent ? t('預覽課節','Preview lesson') : total ? t('重溫第1天','Revisit Day 1') : t('開始第1天','Start Day 1')} →</button></div></article>
    </section>
    <section class="shell analytics-grid">
      <article class="chart-card activity-card"><div class="chart-heading"><div><span class="section-kicker">${t('持續的小步驟','SMALL STEPS, OVER TIME')}</span><h2>${t('學習活動','Learning activity')}</h2></div><div class="chart-tabs">${[7,28].map(days => `<button data-chart-days="${days}" aria-pressed="${chartDays === days}" class="${chartDays === days ? 'active' : ''}">${days}${t('天',' days')}</button>`).join('')}</div></div><div id="activity-chart"></div><p id="chart-detail" class="chart-detail" aria-live="polite">${t('選擇日期查看完成課節數。','Select a date to see completed lessons.')}</p></article>
      <article class="chart-card"><span class="section-kicker">${t('你的旅程','YOUR JOURNEY')}</span><h2>${t('280天成長進度','280-day progress')}</h2><div class="donut-wrap"><svg viewBox="0 0 180 180" role="img" aria-label="${total} / 280"><circle cx="90" cy="90" r="70" fill="none" stroke="#e9f1f4" stroke-width="15"/><circle cx="90" cy="90" r="70" fill="none" stroke="#12a6a5" stroke-width="15" pathLength="280" stroke-dasharray="${total} 280" transform="rotate(-90 90 90)"/></svg><div><strong>${percent}%</strong><span>${total} / 280</span></div></div><p class="chart-detail">${t('完成記錄與教材開放數量分開計算；課節目錄正在載入。','Completed records are separate from available lessons; the lesson catalogue is loading.')}</p></article>
      <article class="chart-card stage-chart"><span class="section-kicker">${t('七個成長階段','SEVEN GROWTH STAGES')}</span><h2>${t('練習版圖','Your practice map')}</h2><div class="stage-bars">${stages.map(stageCopy).map((stage,index) => {
        const count = lessons.filter(l => Math.floor((l.day-1)/40) === index).length;
        return `<button class="stage-bar-row" data-stage-detail="${index}" style="--stage-color:${stage.color}"><span class="stage-mini-icon">${stage.icon}</span><span>${escapeHTML(stage.title)}</span><span class="stage-bar-track"><i style="width:${count/40*100}%"></i></span><b>${count}/40</b></button>`;
      }).join('')}</div><p id="stage-detail" class="chart-detail" aria-live="polite">${t('選擇階段，了解學習重點。','Select a stage to explore its focus.')}</p></article>
      <article class="chart-card"><span class="section-kicker">${t('學習足跡','LEARNING FOOTPRINTS')}</span><h2>${t('最近完成','Recent completions')}</h2>${lessons.length ? `<ol class="activity-history">${[...lessons].reverse().slice(0,5).map(l => `<li><span>✓</span><div><b>${t('第','Day ')}${l.day}${t('天','')} · ${t('情緒覺察','Emotional awareness')}</b><small>${new Date(l.completed_at).toLocaleDateString(language === 'en' ? 'en-GB' : 'zh-HK')}</small></div></li>`).join('')}</ol>` : `<div class="empty-growth"><span>🌱</span><h3>${t('準備好開始成長','Ready to grow')}</h3><p>${t('完成任何一課後，你的學習足跡會出現在這裡。','Your first learning footprint will appear here after any lesson.')}</p></div>`}</article>
    </section>` : `<section class="shell chart-card"><h2>${t('尚未連結學生','No linked student yet')}</h2><p>${t('請聯絡學校管理員連結你的學生帳戶。','Ask the school administrator to link your student account.')}</p></section>`}
    <section class="shell parent-insights"><article class="home-prompt"><span>⌂</span><div><small>${t('家庭延伸問題','TRY AT HOME')}</small><h3>${t('「今天有沒有一個時刻，你的身體先告訴你有感受？」','“Was there a moment today when your body told you about a feeling first?”')}</h3><p>${t('先聆聽，再一起探索。','Listen first, then explore together.')}</p></div></article><article class="privacy-panel"><span>✓</span><div><h3>${t('一起成長，保留個人空間','Grow together, with room for privacy')}</h3><p>${t('家長可以查看已連結學生的完成進度；個人心情和逐題答案只供學生帳戶查看。','Parents can view completion progress for linked students. Personal moods and individual answers remain available only to the student account.')}</p></div></article></section>`;
  if (!parent && student?.reflections?.length) {
    const reflection = student.reflections.find(record => record.day === 1);
    if (reflection) {
      const words = ['尷尬','害怕','生氣','失望','興奮','放鬆'];
      const choices = JSON.parse(reflection.selections).map(index => translated(words[index])).join(' · ');
      document.querySelector('.parent-insights').insertAdjacentHTML('beforebegin', `<section class="shell private-record"><details class="chart-card"><summary>${t('我的私人反思 · 第1天','My private reflection · Day 1')}</summary><p>${t('我選擇的情緒詞','The emotion words I chose')}: ${escapeHTML(choices)}</p><p>${t('當時的心情','How I felt then')}: ${['😟','😕','😐','🙂','😊'][reflection.mood]}</p><small>${t('這項記錄不會顯示於家長帳戶。','This record is not shown to the parent account.')}</small></details></section>`);
    }
  }
  document.querySelector('#logout-button').onclick = async () => {
    try { await api('/api/logout', {}); clearAccount(); renderLogin(); }
    catch (failure) { dashboardError(failure); }
  };
  document.querySelector('#refresh-progress').onclick = async () => {
    try { await refreshAccount(); renderDashboard(); } catch (failure) { dashboardError(failure); }
  };
  document.querySelector('#student-picker')?.addEventListener('change', event => { selectedStudentId = Number(event.target.value); renderDashboard(); });
  document.querySelectorAll('[data-chart-days]').forEach(button => button.onclick = () => { chartDays = Number(button.dataset.chartDays); renderDashboard(); });
  document.querySelectorAll('[data-stage-detail]').forEach(button => button.onclick = () => {
    const stage = stageCopy(stages[Number(button.dataset.stageDetail)]);
    document.querySelector('#stage-detail').textContent = `${stage.range} · ${stage.desc}`;
    document.querySelectorAll('[data-stage-detail]').forEach(b => b.classList.toggle('selected', b === button));
  });
  if (student) renderActivityChart(lessons);
  bindPageActions(); translatePage();
};

function dashboardError(error) {
  const message = document.querySelector('#dashboard-message');
  message.hidden = false; message.textContent = errorMessage(error);
}
function renderActivityChart(lessons) {
  const days = localDays(chartDays);
  const counts = days.map(day => lessons.filter(l => dateKey(new Date(l.completed_at)) === day).length);
  const maximum = Math.max(1, ...counts);
  document.querySelector('#activity-chart').innerHTML = `<div class="bar-chart" style="--bars:${chartDays}">${days.map((day,index) => `<button class="activity-bar" aria-label="${day}: ${counts[index]} ${t('課節','lessons')}" data-date="${day}" data-count="${counts[index]}"><span class="bar-value">${counts[index]}</span><span class="bar-column"><i style="height:${counts[index]/maximum*100}%"></i></span><small>${chartDays === 7 || index % 7 === 0 || index === chartDays-1 ? day.slice(5).replace('-','/') : '·'}</small></button>`).join('')}</div>`;
  document.querySelectorAll('.activity-bar').forEach(button => button.onclick = () => {
    document.querySelectorAll('.activity-bar').forEach(b => b.classList.toggle('selected',b === button));
    document.querySelector('#chart-detail').textContent = `${button.dataset.date} · ${button.dataset.count} ${t('課節已完成','lessons completed')}`;
  });
}

const originalLesson = renderLesson;
renderLesson = function(step = 0) {
  if (!session) return renderLogin();
  if (step === 0) { state.selections = []; state.mood = null; }
  originalLesson(step);
  if (step === 0) document.querySelector('.story-box').insertAdjacentHTML('beforebegin', `<img class="lesson-art" src="family.svg" alt="${t('閱讀和感受探索','Reading and exploring feelings')}"/>`);
  if (session.role === 'parent') {
    document.querySelector('.lesson-topline').insertAdjacentHTML('afterend', `<p class="preview-banner">${t('家長預覽模式：不會更改學生進度。','Parent preview: this will not change student progress.')}</p>`);
    const button = document.querySelector('[data-complete]');
    if (button) button.textContent = t('結束預覽','Finish preview');
  }
};
async function completeLesson(event) {
  if (session?.role === 'parent') return renderDashboard();
  const button = event.currentTarget;
  button.disabled = true;
  try { await saveState(); await refreshAccount(); renderLesson(5); }
  catch (failure) {
    button.disabled = false;
    let error = document.querySelector('.save-error');
    if (!error) { error = document.createElement('p'); error.className = 'form-error save-error'; error.setAttribute('role','alert'); button.closest('article').append(error); }
    error.textContent = errorMessage(failure);
  }
}
updateAccountUI = function () {
  const avatar = document.querySelector('.avatar');
  avatar.textContent = session ? session.name.charAt(0) : t('登入','Sign in');
  avatar.classList.toggle('signed-in', Boolean(session));
  avatar.classList.toggle('sign-in-label', !session);
  avatar.setAttribute('aria-label', session ? t('開啟帳戶頁面','Open account dashboard') : t('學生或家長登入','Student or parent sign in'));
};

// Keep the school/home copy accurate now that account data lives in SQLite.
english['這是成長反思，不是成績或心理診斷。個人答案只保存在這部裝置。'] = 'Progress is saved to your account. Parents see completion, while personal reflections stay private.';
const originalTranslate = translatePage;
translatePage = function () {
  originalTranslate(); updateAccountUI();
  const note = document.querySelector('.privacy-note');
  if (note) note.innerHTML = `✓ ${t('進度會儲存至帳戶。家長可看完成記錄，個人反思保留給學生。','Progress is saved to your account. Parents see completion, while personal reflections stay private.')}`;
};
window.addEventListener('focus', async () => {
  if (!session) return;
  try { await refreshAccount(); if (currentView === 'dashboard') renderDashboard(); }
  catch (error) { if (error.message === 'signin') { clearAccount(); renderLogin(); } }
});
async function startPlatform() {
  try { await refreshAccount(); renderDashboard(); }
  catch (error) {
    clearAccount(); renderHome();
    if (error.message !== 'signin') app.insertAdjacentHTML('afterbegin', `<p class="shell form-error" role="alert">${escapeHTML(errorMessage(error))}</p>`);
  }
}
startPlatform();
