/* Original educational reflections; no clinical screening scores or fixed type labels. */
let wellbeingCatalog = [];
let wellbeingReady = Promise.all(['/activities.json','/life-planning.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw new Error('catalog');return r.json();}))).then(data=>{wellbeingCatalog=data.flatMap(d=>d.activities);if(currentView==='dashboard')renderDashboard();});
wellbeingReady.catch(() => {});
let unitFilter = 0;
let themeFilter = 'all';
const unitActivityCount = id => wellbeingCatalog.filter(a=>a.unit===id).length;
let activityDraft = null;
const localText = value => value[language === 'en' ? 'en' : 'zh'];
const frequencies = () => [t('沒有','Never'), t('有些日子','Some days'), t('大部分日子','Most days'), t('每天','Every day')];
const kindLabel = kind => ({check:t('生活自評','Life check-in'), scenario:t('情境挑戰','Scenario challenge'), preferences:t('偏好探索','Preference explorer'),planning:t('生涯情境','Life-planning scenario')}[kind]);
const savedRuns = () => session?.role === 'student' ? activeStudent()?.activity_runs || [] : [];
const refreshLearningAccount = refreshAccount;
refreshAccount = async function() {
  const previousId = session?.id;
  await refreshLearningAccount();
  if (previousId && previousId !== session?.id) {
    activityDraft = null;
    if (['activity','activity-results','wellbeing'].includes(currentView)) renderDashboard();
  }
};
const safeText = value => escapeHTML(localText(value));
function planningFeedback(a,q,answer){
  if(a.kind==='planning'&&Number.isInteger(answer)&&answer>=0)return `<b>${t('這個選擇的思考點','Thinking about this choice')}</b><p>${safeText(q.feedback[answer])}</p>`;
  if(a.kind==='scenario')return `<b>${t('可以考慮：','Consider: ')}${safeText(q.options[q.helpful])}</b><p>${safeText(q.explanation)}</p>`;
  return '';
}
english['探索與自評'] = 'Explore & reflect'; english['自評'] = 'Reflect';

function supportBox() {
  return `<details class="support-box"><summary>♡ ${t('想找人談談？','Want to talk to someone?')}</summary><p>${t('如果困擾持續，或影響休息、上學、關係和日常生活，可以找可信任的成人、老師、學校社工或醫護人員。你不需要等到某個分數才求助。','If difficulties persist or affect rest, school, relationships or daily life, talk to a trusted adult, teacher, school social worker or health professional. You do not need a particular score to ask for support.')}</p><p>${t('香港24小時精神健康支援','Hong Kong 24-hour mental health support')}: <a href="tel:18111">18111</a> · <a href="https://www.shallwetalk.hk/en/get-help/emergency-helplines/" target="_blank" rel="noopener">${t('支援資訊','Support information')}</a></p><small>${t('本平台沒有即時監察、診斷或自動通知老師的功能。','This platform does not provide live monitoring, diagnosis or automatic alerts to teachers.')}</small></details>`;
}

async function renderWellbeing() {
  currentView = 'wellbeing';
  app.innerHTML = `<section class="shell page-hero"><h1>${t('載入探索活動⋯','Loading activities…')}</h1></section>`;
  try { await wellbeingReady; }
  catch (_) { app.innerHTML = `<section class="shell chart-card"><p>${t('未能載入活動，請重新整理頁面。','Activities could not be loaded. Please refresh the page.')}</p></section>`; return; }
  if (currentView !== 'wellbeing') return;
  const runs = savedRuns();
  const completed = new Set(runs.map(r => r.activity_id));
  app.innerHTML = `<section class="shell wellbeing-hero"><div><span class="section-kicker">${t('身體 · 心情 · 人際','BODY · MIND · CONNECTION')}</span><h1>${t('探索自己的<br>更多面向。','Discover more<br>of yourself.')}</h1><p>${t(`七個單元，${wellbeingCatalog.length}個自評與情境活動，包括7個生涯規劃探索。從認識自己，到練習選擇下一步。`,`Seven units, ${wellbeingCatalog.length} reflection activities, including 7 life-planning explorations. Get to know yourself and practise choosing a next step.`)}</p><div class="wellness-tags"><span>◉ ${t('身體照顧','Physical care')}</span><span>♡ ${t('心理健康','Mental wellbeing')}</span><span>∞ ${t('社交連結','Social connection')}</span></div></div><img src="wellbeing.svg" alt="${t('身體活動、情緒照顧和人際連結','Movement, emotional care and social connection')}"/></section>
    <section class="shell"><div class="reflection-note">${t('自編教育活動，並非經驗證的心理測驗或診斷。MBTI啟發活動並非官方MBTI測評。你可略過任何題目；沒有好壞人格、健康排名或及格分數。','These are original educational activities, not validated psychological tests or diagnoses. The MBTI-inspired activity is not an official MBTI assessment. You may skip any question; there are no good/bad personalities, health rankings or pass marks.')}</div>
    ${session?.role === 'parent' ? `<p class="preview-banner">${t('家長預覽：可以體驗題目；結果不會寫入學生帳戶。','Parent preview: explore the questions without writing results to a student account.')}</p>` : ''}
    <div class="life-planning-banner"><span aria-hidden="true">↗</span><div><h2>${t('生涯規劃：不只選工作，更是選擇怎樣生活。','Life planning: more than a job choice.')}</h2><p>${t('價值觀、時間、選科、家人意見、資源、未來路線和修訂計劃。閱讀情境，再探索不同選擇。','Values, time, subjects, family conversations, resources, future routes and revising plans. Read a situation and explore different choices.')}</p></div></div><div class="unit-filter theme-filter" aria-label="${t('活動主題','Activity theme')}"><button data-theme="all" aria-pressed="${themeFilter==='all'}">${t('全部活動','All activities')}</button><button data-theme="life-planning" aria-pressed="${themeFilter==='life-planning'}">↗ ${t('生涯規劃 · 7個活動','Life planning · 7 activities')}</button></div><div class="unit-filter" aria-label="${t('單元篩選','Unit filter')}">${[0,...stages.map(s=>s.id)].map(id=>`<button data-unit="${id}" aria-pressed="${id===unitFilter}">${id ? `${id} · ${escapeHTML(stageCopy(stages[id-1]).title)}` : t('全部單元','All units')}</button>`).join('')}</div>
    <div class="wellness-grid">${wellbeingCatalog.filter(a => (!unitFilter || a.unit === unitFilter) && (themeFilter==='all'||a.theme===themeFilter)).map(a=>`<article class="wellness-card" style="--accent:${stages[a.unit-1].color}"><div class="wellness-card-top"><span>${stages[a.unit-1].icon}</span><small>${t('單元','UNIT ')} ${a.unit} · ${kindLabel(a.kind)}</small>${completed.has(a.id) ? `<b>✓</b>` : ''}</div><h2>${safeText(a.title)}</h2><p>${safeText(a.intro)}</p><div class="wellness-card-bottom"><small>${a.questions.length} ${t('題','questions')} · ${t('約3–5分鐘','3–5 min')}</small><button class="button ghost" data-activity="${a.id}">${completed.has(a.id) ? t('再探索','Explore again') : t('開始','Start')} →</button></div></article>`).join('')}</div>
    ${session?.role==='student' ? `<section class="checkin-history chart-card"><span class="section-kicker">${t('只供自己查看','JUST FOR YOU')}</span><h2>${t('我的探索記錄','My reflection history')}</h2>${runs.length ? `<div class="history-rows">${runs.slice(0,12).map(run=>{const a=wellbeingCatalog.find(x=>x.id===run.activity_id); return a ? `<button data-run="${run.id}"><span>${safeText(a.title)}</span><small>${new Date(run.completed_at).toLocaleString(language==='en'?'en-GB':'zh-HK')}</small><span>↗</span></button>`:'';}).join('')}</div>` : `<p>${t('完成活動並選擇儲存後，記錄會顯示於這裡。','Complete an activity and choose to save it to add a record here.')}</p>`}</section>`:''}
    ${supportBox()}<details class="source-notes"><summary>${t('內容設計參考','Design references')}</summary><p>${t('題目為本平台原創，未經臨床驗證。以下資料用於一般自我照顧、偏好解讀與支援資訊；不是對本活動的認證。','The questions are original and not clinically validated. These sources informed general self-care, interpretation of preferences and support information; they do not endorse these activities.')}</p><a href="https://www.nhs.uk/mental-health/children-and-young-adults/help-for-teenagers-young-adults-and-students/student-stress-self-help-tips/" target="_blank" rel="noopener">NHS · Student stress</a> · <a href="https://www.myersbriggs.org/unique-features-of-myers-briggs/is-the-mbti-a-test/" target="_blank" rel="noopener">Myers & Briggs Foundation · Preferences</a></details></section>`;
  app.querySelectorAll('[data-unit]').forEach(b => b.onclick = () => { unitFilter=Number(b.dataset.unit); renderWellbeing(); });
  app.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{themeFilter=b.dataset.theme;unitFilter=0;renderWellbeing();});
  app.querySelectorAll('[data-activity]').forEach(b => b.onclick = () => startActivity(b.dataset.activity));
  app.querySelectorAll('[data-run]').forEach(b => b.onclick = () => {
    const run = runs.find(r=>r.id===Number(b.dataset.run));
    activityDraft={id:run.activity_id,answers:JSON.parse(run.answers),step:0,saved:true,savedAt:run.completed_at};
    renderActivityResults(); window.scrollTo(0,0);
  });
  translatePage();
}

function startActivity(id) {
  if (!session) return renderLogin();
  const a = wellbeingCatalog.find(x=>x.id===id);
  activityDraft={id,answers:Array(a.questions.length).fill(null),step:0,saved:false};
  renderActivityQuestion(); window.scrollTo(0,0);
}
function activityToolbar(a) {
  return `<div class="lesson-topline"><button class="back-button" id="activity-exit">← ${t('活動目錄','All activities')}</button><span>${t('單元','Unit')} ${a.unit} · ${kindLabel(a.kind)}</span><span>${session?.role==='parent'?t('預覽','Preview'):t('私人','Private')}</span></div>`;
}
function renderActivityQuestion() {
  currentView='activity';
  const a = wellbeingCatalog.find(x=>x.id===activityDraft.id), i=activityDraft.step, q=a.questions[i];
  const answers=q.options ? q.options.map(localText) : frequencies();
  app.innerHTML=`<section class="shell assessment-shell">${activityToolbar(a)}<div class="assessment-progress"><span style="width:${(i+1)/a.questions.length*100}%"></span></div><article class="lesson-card assessment-card"><span class="lesson-tag">${i+1} / ${a.questions.length} · ${safeText(a.title)}</span> ${a.reading?`<details class="life-reading" ${i===0?'open':''}><summary>▤ ${t('情境閱讀','Read the situation')}</summary><p>${safeText(a.reading)}</p></details>`:''}<h1>${safeText(q.text)}</h1><p>${a.kind==='check'?t('回想過去7天，選擇最接近你的經驗。','Think about the past seven days and choose what best reflects your experience.'):a.kind==='preferences'?t('兩種選擇同樣有價值；視乎情況也可以。','Both choices have value. It is fine if it depends on the situation.'):a.kind==='planning'?t('沒有唯一正確的人生路線。選一個你想探索的做法，再看看它的取捨。','There is no single right life path. Choose an approach to explore and consider its trade-offs.'):t('選一個你願意嘗試的回應。','Choose a response you would be willing to try.')}</p><div class="assessment-options">${answers.map((answer,index)=>`<button class="choice ${activityDraft.answers[i]===index?'selected':''}" data-answer="${index}" aria-pressed="${activityDraft.answers[i]===index}"><span>${a.kind==='check'?['○','◔','◑','●'][index]:String.fromCharCode(65+index)}</span>${escapeHTML(answer)}</button>`).join('')}</div><div id="question-feedback" class="lesson-feedback" ${!['scenario','planning'].includes(a.kind)||activityDraft.answers[i]===null||activityDraft.answers[i]===-1?'hidden':''}>${planningFeedback(a,q,activityDraft.answers[i])}</div><div class="assessment-controls"><button class="button ghost" id="question-back" ${i===0?'disabled':''}>${t('上一題','Back')}</button><button class="text-link" id="question-skip">${t('略過這題','Skip this question')}</button><button class="button primary" id="question-next" ${activityDraft.answers[i]===null?'disabled':''}>${i===a.questions.length-1?t('查看反思','View reflection'):t('下一題','Next')} →</button></div><small>${t('你可以略過或離開。只有按「儲存」才會保留這次答案。','You can skip or leave. Answers are stored only when you choose Save.')}</small></article></section>`;
  document.querySelector('#activity-exit').onclick=renderWellbeing;
  app.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{activityDraft.answers[i]=Number(b.dataset.answer);renderActivityQuestion();});
  document.querySelector('#question-back').onclick=()=>{activityDraft.step--;renderActivityQuestion();};
  const next=()=>{if(i===a.questions.length-1) renderActivityResults();else {activityDraft.step++;renderActivityQuestion();}window.scrollTo(0,0);};
  document.querySelector('#question-next').onclick=next;
  document.querySelector('#question-skip').onclick=()=>{activityDraft.answers[i]=-1;next();};
  translatePage();
}
function preferenceChart(a) {
  const axes=[ [t('充電方式','Recharging'),t('與人一起','With others'),t('安靜獨處','Quiet time')], [t('接收資訊','Information'),t('具體資料','Concrete details'),t('概念可能','Concepts & possibilities')], [t('決策起點','Decision starting point'),t('準則理由','Criteria & reasons'),t('價值感受','Values & feelings')], [t('安排方式','Planning'),t('先有計劃','Have a plan'),t('保持彈性','Stay flexible')] ];
  return `<div class="preference-results">${axes.map((axis,n)=>{const indices=a.questions.map((q,i)=>q.axis===n?i:-1).filter(i=>i>=0);const vals=indices.map(i=>activityDraft.answers[i]);const left=vals.filter(x=>x===0).length,right=vals.filter(x=>x===1).length, mixed=vals.filter(x=>x===2).length;return `<article><h3>${axis[0]}</h3><div class="preference-labels"><span>${axis[1]} · ${left}</span><span>${axis[2]} · ${right}</span></div><div class="preference-track"><span style="width:${left*50}%"></span><i style="width:${right*50}%"></i></div><small>${mixed} ${t('題視乎情況','context-dependent')} · ${vals.filter(x=>x===-1).length} ${t('題略過','skipped')}</small></article>`;}).join('')}</div><p>${t('圖表顯示你本次選擇的題數，並非偏好強度或人格分數。不會據此分配四字母類型、職業或能力標籤。','The chart shows counts of choices in this activity, not preference strength or personality scores. It does not assign a four-letter type, career or ability label.')}</p>`;
}
function renderActivityResults() {
  currentView='activity-results';
  const a=wellbeingCatalog.find(x=>x.id===activityDraft.id);
  const answered=activityDraft.answers.filter(x=>Number.isInteger(x)&&x>=0).length;
  app.innerHTML=`<section class="shell assessment-shell">${activityToolbar(a)}<article class="lesson-card assessment-results"><span class="lesson-tag">${t('我的反思快照','MY REFLECTION SNAPSHOT')}</span><h1>${safeText(a.title)}</h1><p>${answered} / ${a.questions.length} ${t('題已回應。這次記錄代表當下的觀察。','questions answered. This record represents your observations at this moment.')}</p>${a.kind==='preferences'?preferenceChart(a):`<div class="answer-review">${a.questions.map((q,i)=>{const answer=activityDraft.answers[i];const label=answer===-1?t('已略過','Skipped'):q.options?localText(q.options[answer]):frequencies()[answer];return `<article><h3>${i+1}. ${safeText(q.text)}</h3><p>${escapeHTML(label)}</p>${a.kind==='check'?`<div class="response-dots" aria-hidden="true">${[0,1,2,3].map(n=>`<i class="${answer>=n?'filled':''}"></i>`).join('')}</div>`:answer!==-1?`<p class="scenario-insight">${safeText(a.kind==='planning'?q.feedback[answer]:q.explanation)}</p>`:''}</article>`;}).join('')}</div>`}
    <div class="action-recipe"><span>↗</span><div><h2>${t('下一個小行動','One small next step')}</h2><p>${safeText(a.action)}</p></div></div>
    <p class="reflection-note">${t('這是教育反思活動，不提供臨床分數或診斷。無論答案如何，你都可以尋求支援。','This educational reflection does not provide clinical scores or a diagnosis. You can seek support regardless of your answers.')}</p>
    ${supportBox()}<div class="assessment-controls"><button class="button ghost" id="result-back">${t('返回活動目錄','Back to activities')}</button>${session?.role==='student'?`<button class="button primary" id="save-checkin" ${!answered||activityDraft.saved?'disabled':''}>${activityDraft.saved?t('已儲存 ✓','Saved ✓'):t('儲存至我的私人記錄','Save to my private records')}</button>`:`<span>${t('家長預覽不會儲存結果。','Parent previews do not save results.')}</span>`}</div><p id="save-status" role="status">${!answered?t('你已略過全部題目，沒有答案需要儲存。','You skipped every question; there are no answers to save.'):activityDraft.savedAt?new Date(activityDraft.savedAt).toLocaleString(language==='en'?'en-GB':'zh-HK'):t('儲存後，家長只會看到單元參與數，不會看到答案或結果。','After saving, parents see only unit participation counts, not answers or results.')}</p></article></section>`;
  document.querySelector('#activity-exit').onclick=renderWellbeing;
  document.querySelector('#result-back').onclick=renderWellbeing;
  document.querySelector('#save-checkin')?.addEventListener('click',async event=>{
    event.currentTarget.disabled=true;
    const status=document.querySelector('#save-status');
    try {await api('/api/checkins',{activity_id:a.id,answers:activityDraft.answers,share_aggregate:document.querySelector('#share-aggregate')?.checked===true}); activityDraft.saved=true; await refreshAccount(); renderActivityResults();}
    catch(error){status.textContent=errorMessage(error);const button=document.querySelector('#save-checkin');if(button)button.disabled=activityDraft.saved;}
  });
  translatePage();
}

const learningNavigate = navigate;
navigate = function(view) {
  if(view==='wellbeing') {renderWellbeing();window.scrollTo(0,0);return;}
  if(view==='activity'&&activityDraft) return renderActivityQuestion();
  if(view==='activity-results'&&activityDraft) return renderActivityResults();
  return learningNavigate(view);
};
const learningDashboard = renderDashboard;
renderDashboard = function() {
  learningDashboard();
  if(currentView!=='dashboard') return;
  const student=activeStudent();
  const progress=student?.activity_progress||[];
  const count=progress.reduce((sum,item)=>sum+item.completed,0);
  document.querySelector('.account-grid')?.insertAdjacentHTML('afterend',`<section class="shell wellbeing-dashboard"><img src="wellbeing.svg" alt="${t('身體、心情與連結','Body, mind and connection')}"/><div><span class="section-kicker">${t('探索與自評','EXPLORE & REFLECT')}</span><h2>${t('照顧身體，也照顧心情和關係。','Care for your body, feelings and connections.')}</h2><p>${t('每個單元都有身心探索及生涯情境：練習選科、安排時間、了解不同路線和修訂計劃。','Each unit combines wellbeing reflection with life-planning situations: subjects, time, future pathways and revising plans.')}</p><button class="button primary" id="open-wellbeing">${t(`探索${wellbeingCatalog.length||'…'}個活動`,`Explore ${wellbeingCatalog.length||'…'} activities`)} →</button></div><div class="wellbeing-count"><strong>${count}<small>/${wellbeingCatalog.length||'…'}</small></strong><span>${t('已參與活動','Activities explored')}</span></div></section><section class="shell unit-participation">${stages.map(stageCopy).map(stage=>`<div><span>${stage.icon} ${stage.title}</span><b>${progress.find(p=>p.unit===stage.id)?.completed||0}/${unitActivityCount(stage.id)||'…'}</b></div>`).join('')}</section>`);
  document.querySelector('#open-wellbeing')?.addEventListener('click',()=>navigate('wellbeing'));
};
const learningJourney=renderJourney;
renderJourney=function(){learningJourney();app.querySelectorAll('.journey-row').forEach((row,index)=>{row.insertAdjacentHTML('beforeend',`<button class="text-link unit-explore" data-unit-explore="${index+1}">${t(`${unitActivityCount(index+1)||'…'}個探索活動`,`${unitActivityCount(index+1)||'…'} reflection activities`)} →</button>`);});app.querySelectorAll('[data-unit-explore]').forEach(b=>b.onclick=()=>{themeFilter='all';unitFilter=Number(b.dataset.unitExplore);navigate('wellbeing');});};
// Results are cleared when a different account signs in or signs out.
const clearLearningAccount=clearAccount;
clearAccount=function(){activityDraft=null;clearLearningAccount();};
