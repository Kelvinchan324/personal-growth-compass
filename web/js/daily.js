/* Authored daily learning, with optional private discoveries and participation-only progress. */
let dailyCatalog = [];
let dailyLoadError = false;
let dailyDraft = null;
const dailyDraftBook = DailyTools.createDraftBook();
let dailyUnit = 0;
let dailyQuery = '';
let dailyStatus = 'all';
const dailyText = value => value?.[language] || value?.zh || '';
const dx = value => escapeHTML(dailyText(value));
const dailyDone = () => new Set((activeStudent()?.lessons || []).map(row => row.day));
const dayLabel = day => t(`第 ${day} 天`, `Day ${day}`);
const nextDaily = () => dailyCatalog.find(row => !dailyDone().has(row.day)) || dailyCatalog[0];
const dailyCountCopy = () => {
  const state=DailyTools.coverage(dailyCatalog);
  return state.complete?t('280 課已開放 · 七個階段各 40 課','280 lessons available · 40 in each of seven stages'):t(`已開放 ${state.available} 課 · 完整規劃 280 天`,`${state.available} lessons available · 280 days planned`);
};
const dailyAvailabilityCopy = () => DailyTools.coverage(dailyCatalog).complete
  ? t('全部課節已開放；可按自己的步伐選課。開放不等於已完成，也不代表心理健康評分。','All lessons are available; choose your own pace. Availability is not completion or a mental-health score.')
  : t('未開放課節正在編寫；不需要先完成前一階段。','Remaining lessons are being authored; previous stages are not prerequisites.');

async function loadDailyCatalog() {
  try {
    const response = await fetch('/daily-lessons.json');
    if (!response.ok) throw new Error('catalog');
    const data = await response.json();
    const units = await Promise.all(data.files.map(async filename=>{const r=await fetch('/'+filename);if(!r.ok)throw new Error('unit');return r.json();}));
    dailyCatalog = units.flatMap(unit=>unit.lessons).sort((a,b) => a.day-b.day); dailyLoadError = false;
  } catch (_) { dailyLoadError = true; }
  if (currentView === 'journey') renderJourney();
  if (currentView === 'daily') renderDaily();
  if (currentView === 'dashboard') renderDashboard();
  if (currentView === 'profile') renderProfile();
  if (currentView === 'gallery') renderGallery();
  if (currentView === 'home') renderHome();
}
function dailyLoading() {
  app.innerHTML = `<section class="shell daily-empty"><h1>${t('每日探索','Daily discoveries')}</h1><p role="status">${dailyLoadError ? t('課程暫時未能載入，請重試。','Lessons could not load. Please retry.') : t('正在打開旅程……','Opening your journey…')}</p>${dailyLoadError ? `<button class="button primary" id="retry-daily">${t('重新載入','Try again')}</button>` : ''}</section>`;
  document.querySelector('#retry-daily')?.addEventListener('click',loadDailyCatalog);
}
function dailyHeader(kicker,title,description) {
  return `<section class="shell daily-hero"><div><span class="section-kicker">${escapeHTML(kicker)}</span><h1>${escapeHTML(title)}</h1><p>${escapeHTML(description)}</p></div><div class="daily-orbit" aria-hidden="true"><span>✦</span><i>🌱</i><b>🐾</b></div></section>`;
}
renderJourney = function() {
  if (!session) return renderLogin();
  currentView = 'journey';
  if (!dailyCatalog.length) return dailyLoading();
  const done = dailyDone(), pending = dailyDraftBook.pending(session.id);
  const courseDone = DailyTools.coverage(dailyCatalog.filter(row=>done.has(row.day))).complete;
  const visible=dailyCatalog.filter(l=>(!dailyUnit||l.unit===dailyUnit)&&DailyTools.matches(l,dailyQuery,dailyStatus,done));
  app.innerHTML = dailyHeader('SMALL ADVENTURES · REAL DISCOVERIES',t('每天，發現一點自己','A little more you, every day'),t('讀一個故事、試兩個挑戰，再把一個小發現帶回生活。可以按自己的步伐探索任何已開放課節。','Read a story, try two challenges and bring one small discovery into life. Explore any available lesson at your own pace.')) + `
    <section class="shell daily-summary"><div><strong>${done.size}<small> / 280</small></strong><span>${t('課節已完成 · 不代表心理健康評分','lessons completed · not a mental-health score')}</span></div><p>${dailyCountCopy()}<br>${dailyAvailabilityCopy()}</p><button class="button primary" id="daily-recommended">${dailyDraft && !dailyDraft.saved ? t('繼續探索','Continue exploring') : t('下一個小任務','Next small mission')} →</button></section>
    <section class="shell"><div class="daily-filters" role="group" aria-label="${t('按階段篩選','Filter by stage')}"><button data-daily-unit="0" aria-pressed="${dailyUnit===0}">${t('全部','All')}</button>${stages.map(s=>`<button data-daily-unit="${s.id}" aria-pressed="${dailyUnit===s.id}">${s.icon} ${escapeHTML(stageCopy(s).title)}</button>`).join('')}</div><div class="daily-library">${stages.filter(s=>!dailyUnit || s.id===dailyUnit).map(stage=>{
      const authored = dailyCatalog.filter(l=>l.unit===stage.id), count = [...done].filter(day=>Math.floor((day-1)/40)+1===stage.id).length;
      return `<article class="daily-unit-card" style="--unit:${stage.color};--unit-soft:${stage.soft}"><header><span class="daily-unit-icon">${stage.icon}</span><div><small>${(stage.id-1)*40+1}–${stage.id*40} · ${t('天','DAYS')}</small><h2>${escapeHTML(stageCopy(stage).title)}</h2></div><b>${count}/40</b></header><p>${escapeHTML(stageCopy(stage).desc)}</p><div class="daily-day-list">${authored.map(l=>`<button data-open-daily="${l.day}"><span class="daily-day-number">${done.has(l.day)?'✓':String(l.day).padStart(2,'0')}</span><span><small>${dayLabel(l.day)} · ${t('約 5–8 分鐘','about 5–8 min')}</small><strong>${dx(l.title)}</strong></span><span aria-hidden="true">↗</span></button>`).join('')}</div><footer><small>${authored.length}/40 ${t('課已開放','available')}</small><button class="text-button" data-daily-explore="${stage.id}">${t('延伸探索測驗','Extra discovery quizzes')} →</button></footer></article>`;
    }).join('')}</div></section>`;
  document.querySelector('.daily-filters').insertAdjacentHTML('beforebegin',`<form class="daily-search" id="daily-search-form"><label for="daily-search-input">${t('找一個今天想探索的主題','Find something to explore today')}<input id="daily-search-input" type="search" maxlength="120" value="${escapeHTML(dailyQuery)}" placeholder="${t('搜尋主題、關鍵字或日數，例如：朋友 / 82','Topic, keyword or day number, e.g. friends / 82')}"></label><label for="daily-status">${t('進度','Progress')}<select id="daily-status"><option value="all" ${dailyStatus==='all'?'selected':''}>${t('全部課節','All lessons')}</option><option value="todo" ${dailyStatus==='todo'?'selected':''}>${t('尚未完成','Not completed')}</option><option value="done" ${dailyStatus==='done'?'selected':''}>${t('已完成，可重溫','Completed / revisit')}</option></select></label><button class="button primary" type="submit">${t('找課節','Find lessons')}</button><button class="text-link" id="daily-clear-filters" type="button">${t('清除篩選','Clear filters')}</button></form><p class="daily-result-count" role="status">${t(`找到 ${visible.length} 課 · 搜尋只包括公開教材，不會搜尋私人答案。`,`${visible.length} lessons found · Search covers public lesson content, never private answers.`)}</p>`);
  document.querySelectorAll('.daily-unit-card').forEach(card=>{let shown=0;card.querySelectorAll('[data-open-daily]').forEach(button=>{const match=visible.some(l=>l.day===Number(button.dataset.openDaily));button.hidden=!match;if(match)shown++;});card.hidden=shown===0;});
  if(!visible.length)document.querySelector('.daily-library').insertAdjacentHTML('beforeend',`<article class="daily-empty-search"><span aria-hidden="true">🔎</span><h2>${t('沒有符合篩選的課節','No lessons match these filters')}</h2><p>${t('試用較短的關鍵字，或清除階段與進度篩選。可以用 1–280 的日數搜尋；結果只包含已開放課節。','Try a shorter keyword or clear the stage and progress filters. Search by a day from 1–280; results include available lessons only.')}</p></article>`);
  document.querySelector('#daily-search-form').onsubmit=e=>{e.preventDefault();dailyQuery=document.querySelector('#daily-search-input').value;dailyStatus=document.querySelector('#daily-status').value;renderJourney();document.querySelector('#daily-search-input').focus();};
  document.querySelector('#daily-clear-filters').onclick=()=>{dailyQuery='';dailyStatus='all';dailyUnit=0;renderJourney();document.querySelector('#daily-search-input').focus();};
  document.querySelector('#daily-status').onchange=e=>{dailyQuery=document.querySelector('#daily-search-input').value;dailyStatus=e.target.value;renderJourney();document.querySelector('#daily-status').focus();};
  document.querySelector('#daily-search-input').addEventListener('search',e=>{if(!e.target.value){dailyQuery='';renderJourney();document.querySelector('#daily-search-input').focus();}});
  if(courseDone){
    document.querySelector('.daily-summary').insertAdjacentHTML('afterend',`<section class="shell daily-course-complete" aria-labelledby="course-complete-title"><span aria-hidden="true">🌿</span><div><h2 id="course-complete-title">${session.role==='parent'?t('已連結學生已參與全部 280 課','Your linked student has participated in all 280 lessons'):t('280 個小探索，下一頁由你決定','280 small explorations; the next page is yours')}</h2><p>${t('這是課節參與記錄，不是能力、心理健康或生活實驗完成證明。可以重溫一個有用的方法、繼續伙伴故事，或先休息；沒有必須公開的反思，也不會自動指定故事結局。','This records lesson participation, not ability, mental health or completion of real-life experiments. Revisit a useful method, continue a companion story or rest. No reflection must be shared and no story ending is assigned automatically.')}</p><button class="text-button" id="course-review-final">${t('重溫第 280 天的延續計劃','Revisit Day 280’s next-page plan')} →</button><button class="text-button" id="course-visit-pets">${t('探望旅程伙伴','Visit your companions')} →</button></div></section>`);
    document.querySelector('#course-review-final').onclick=()=>openDaily(280);
    document.querySelector('#course-visit-pets').onclick=()=>navigate('companions');
  }
  const resume=pending[0];
  if(resume)document.querySelector('#daily-recommended').textContent=t(`繼續第 ${resume.day} 天 →`,`Resume Day ${resume.day} →`);
  else document.querySelector('#daily-recommended').textContent=dailyCatalog.every(l=>done.has(l.day))?t('選一課重溫 →','Revisit a lesson →'):t('下一個小任務 →','Next small mission →');
  document.querySelector('#daily-recommended').onclick=()=>openDaily(resume?.day||nextDaily().day);
  if(pending.length){
    document.querySelector('.daily-summary').insertAdjacentHTML('afterend',`<section class="shell daily-paused"><h2>${t('留個書籤，稍後再來','A bookmark for later')}</h2><p>${t('這些未完成課節只保留在本次頁面。切換課節不會清除；重新整理、關閉頁面或登出後不會保留，也不會計作完成。','These unfinished lessons stay in this page session when switching lessons. Refreshing, closing the page or signing out clears them. They are not counted as completed.')}</p><div>${pending.map(d=>{const l=dailyCatalog.find(l=>l.day===d.day);return l?`<button class="button secondary" data-resume-daily="${d.day}"><small>${dayLabel(d.day)} · ${t(`第 ${d.step+1}/5 步`,`Step ${d.step+1}/5`)}</small><span>${dx(l.title)} →</span></button>`:'';}).join('')}</div></section>`);
    document.querySelectorAll('[data-resume-daily]').forEach(b=>b.onclick=()=>openDaily(Number(b.dataset.resumeDaily)));
  }
  document.querySelectorAll('[data-open-daily]').forEach(b=>b.onclick=()=>openDaily(Number(b.dataset.openDaily)));
  document.querySelectorAll('[data-daily-unit]').forEach(b=>b.onclick=()=>{dailyQuery=document.querySelector('#daily-search-input').value;dailyUnit=Number(b.dataset.dailyUnit);renderJourney();});
  document.querySelectorAll('[data-daily-explore]').forEach(b=>b.onclick=()=>{unitFilter=Number(b.dataset.dailyExplore);themeFilter='all';navigate('wellbeing');});
  translatePage();
};
function openDaily(day) {
  if (!session) return renderLogin();
  currentView='daily';
  const lesson = dailyCatalog.find(l=>l.day===day) || nextDaily();
  if (!lesson) return dailyLoading();
  dailyDraft=dailyDraftBook.select(session.id,lesson.day,()=>({owner:session.id,day:lesson.day,step:0,games:lesson.games.map(()=>null),orders:lesson.games.map(g=>g.type==='order'?[...g.items.keys()].slice(1).concat(0):g.type==='match'?g.items.map(()=>null):null),discovery:null,savePrivate:false,saved:false,privateSaved:false,saving:false}));
  renderDaily(); window.scrollTo({top:0});
}
renderLesson = function() { openDaily(nextDaily()?.day); };
function dailySteps() { return [t('故事','Story'),t('選擇','Choices'),t('小實驗','Experiment'),t('我的線索','My clue'),t('帶回生活','Into life')]; }
function renderDaily() {
  if (!session) return renderLogin();
  currentView='daily';
  if (!dailyCatalog.length) return dailyLoading();
  if (!dailyDraft || dailyDraft.owner!==session.id) return openDaily(nextDaily().day);
  const d=dailyDraft, l=dailyCatalog.find(row=>row.day===d.day), stage=stages[l.unit-1], parent=session.role==='parent';
  const step=d.step;
  let body='';
  if (step===0) body=`<div class="daily-story-scene" aria-hidden="true"><span>${stage.icon}</span>${petPair(petState?.growth||0,petState?.settings?.companion||'both')}<small>SMALL STEPS, TOGETHER</small></div><span class="section-kicker">${t('先看看故事中的線索','START WITH THE CLUES')}</span><h2>${dx(l.title)}</h2><p class="daily-reading">${dx(l.story)}</p><aside class="daily-concept"><b>✦ ${t('今天帶走的概念','One idea to take away')}</b><p>${dx(l.concept)}</p></aside>`;
  if (step===1 || step===2) {
    const index=step-1,g=l.games[index],answer=d.games[index];
    body=`<span class="section-kicker">${t(`挑戰 ${step} / 2 · 可以比較不同做法`,`CHALLENGE ${step} / 2 · EXPLORE DIFFERENT APPROACHES`)}</span><h2>${dx(g.question)}</h2>`;
    if(g.type==='choice') body+=`<div class="daily-options">${g.options.map((option,i)=>`<button data-daily-choice="${i}" aria-pressed="${answer===i}" class="${answer===i?'selected':''}"><span>${String.fromCharCode(65+i)}</span>${dx(option)}</button>`).join('')}</div>${answer!==null?`<aside class="daily-feedback" role="status"><strong>✦ ${t('看看這個選擇','Explore this choice')}</strong><p>${dx(g.feedback[answer])}</p><small>${t('你可以選另一項，比較不同後果。這不是個人能力評分。','Try another option to compare outcomes. This is not an ability score.')}</small></aside>`:''}`;
    if(g.type==='order') body+=`<p>${t('用箭嘴調整次序，再比較一個建議流程。毋須拖拉。','Use the arrows to arrange a sequence, then compare one suggested approach. No dragging required.')}</p><ol class="daily-order">${d.orders[index].map((item,pos)=>`<li><span class="daily-order-number">${pos+1}</span><strong>${dx(g.items[item])}</strong><div><button data-order-move="${pos},-1" ${pos===0?'disabled':''} aria-label="${t('向上移動','Move up')}: ${dx(g.items[item])}">↑</button><button data-order-move="${pos},1" ${pos===g.items.length-1?'disabled':''} aria-label="${t('向下移動','Move down')}: ${dx(g.items[item])}">↓</button></div></li>`).join('')}</ol><button class="button secondary" id="compare-order">${t('比較建議流程','Compare a suggested sequence')}</button>${answer!==null?`<aside class="daily-feedback" role="status"><strong>${t('一個可嘗試的流程','One sequence to try')}</strong><ol>${g.items.map(item=>`<li>${dx(item)}</li>`).join('')}</ol><p>${dx(g.explanation)}</p></aside>`:''}`;
    if(g.type==='match') body+=`<p>${t('替每張卡選一個配對，再看看理由。每個選項只用一次。','Choose a match for each card, then explore the reasoning. Use each option once.')}</p><div class="daily-match">${g.items.map((item,i)=>`<label><span class="daily-day-number">${i+1}</span><strong>${dx(item.left)}</strong><select data-match-row="${i}" aria-label="${t('配對','Match')}: ${dx(item.left)}"><option value="">${t('選擇一張卡','Choose a card')}</option>${[...g.items.keys()].slice(1).concat(0).map(j=>`<option value="${j}" ${d.orders[index][i]===j?'selected':''}>${dx(g.items[j].right)}</option>`).join('')}</select></label>`).join('')}</div><button class="button secondary" id="compare-match" ${d.orders[index].includes(null)||new Set(d.orders[index]).size!==g.items.length?'disabled':''}>${t('打開配對線索','Reveal the connections')}</button>${new Set(d.orders[index].filter(i=>i!==null)).size!==d.orders[index].filter(i=>i!==null).length?`<p role="status">${t('有卡片重複了，試試把每張卡各用一次。','A card is used twice. Try using each card once.')}</p>`:''}${answer!==null?`<aside class="daily-feedback" role="status"><strong>${t('看看它們的連結','Explore the connections')}</strong><ul>${g.items.map(item=>`<li>${dx(item.left)} → <b>${dx(item.right)}</b></li>`).join('')}</ul><p>${dx(g.explanation)}</p><small>${t('配錯也可以繼續；重點是理解理由，不是得分。','You can continue after a mismatch; understanding the reasoning matters more than a score.')}</small></aside>`:''}`;
    if(g.type==='pick'){
      const selected=d.orders[index]||[];
      body+=`<p>${t(`替故事人物選 ${g.choose} 張卡，組成一個小方案。沒有唯一最佳組合；可以換卡比較。`,`Choose ${g.choose} cards for the fictional character’s small plan. There is no single best combination; swap cards to compare.`)}</p><p class="daily-pick-count" role="status">${t(`已選 ${selected.length} / ${g.choose} 張`,`Selected ${selected.length} / ${g.choose} cards`)}</p><div class="daily-options daily-pick-options">${g.options.map((option,i)=>`<button data-daily-pick="${i}" aria-pressed="${selected.includes(i)}" class="${selected.includes(i)?'selected':''}" ${selected.length>=g.choose&&!selected.includes(i)?'disabled':''}><span>${selected.includes(i)?'✓':String.fromCharCode(65+i)}</span>${dx(option)}</button>`).join('')}</div><p class="daily-private-note">${t('想換卡？先按一張已選卡取消。這是故事方案，不是私人評估。','To swap, deselect a chosen card first. This is a story plan, not a personal assessment.')}</p><button class="button secondary" id="compare-pick" ${selected.length!==g.choose?'disabled':''}>${t('看看方案的取捨','Explore the plan’s trade-offs')}</button>${answer!==null?`<aside class="daily-feedback" role="status"><strong>${t('你的故事方案','Your story plan')}</strong><ul>${answer.map(i=>`<li><b>${dx(g.options[i])}</b><br>${dx(g.feedback[i])}</li>`).join('')}</ul><p>${dx(g.explanation)}</p><small>${t('這裡沒有加總分數，也不會判斷你是哪一類人。','There is no total score or classification of you as a person.')}</small></aside>`:''}`;
    }
    body+=`<details class="daily-recap"><summary>${t('重看故事與概念','Revisit the story and idea')}</summary><p>${dx(l.story)}</p><p>${dx(l.concept)}</p></details>`;
  }
  if(step===3) body=`<span class="section-kicker">${t('不是測驗結果 · 是你選擇留意的方向','NOT A TEST RESULT · A DIRECTION YOU CHOOSE')}</span><h2>${dx(l.reflection.question)}</h2><p>${t('沒有標準答案。你可以選一條線索，也可以跳過；這不影響課節完成或寵物成長。','There is no standard answer. Choose a clue or skip it; neither affects lesson completion or pet growth.')}</p><div class="daily-options">${l.reflection.options.map((option,i)=>`<button data-discovery="${i}" aria-pressed="${d.discovery===i}" class="${d.discovery===i?'selected':''}"><span>◇</span>${dx(option)}</button>`).join('')}</div><button class="text-button" id="skip-discovery">${t('這次不選 / 清除選擇','Skip this time / clear selection')}</button><p class="daily-private-note">${t('這一步只在目前畫面暫存。下一步可自行選擇是否存到私人筆記。','This stays in the current page session. You can choose whether to save it to your private notebook on the next step.')}</p>`;
  if(step===4) body=`<span class="section-kicker">${t('小小生活實驗 · 今天或另選一天','A SMALL REAL-LIFE EXPERIMENT · TODAY OR ANOTHER DAY')}</span><h2>${t('把一個發現帶回生活','Bring one discovery into life')}</h2><ol class="daily-action-list">${l.action.map((action,i)=>`<li><span>${i+1}</span><p>${dx(action)}</p></li>`).join('')}</ol><aside class="daily-concept"><b>⌂ ${t('可選的同行對話','An optional conversation')}</b><p>${dx(l.home)}</p><small>${t('不用分享私人答案。可以只用故事中的人物討論。','No private answers are required. You can discuss the fictional characters instead.')}</small></aside><div class="daily-save-box"><h3>${t('今天我想留意的線索','A clue I want to notice')}</h3><p>${d.discovery===null?t('這次沒有選擇私人線索，仍可完成課節。','No personal clue selected; you can still complete the lesson.'):dx(l.reflection.options[d.discovery])}</p>${!parent&&d.discovery!==null?`<label><input id="save-daily-private" type="checkbox" ${d.savePrivate?'checked':''}> ${t('將這條線索存到我的私人筆記（家長看不到）','Save this clue to my private notebook (not visible to parents)')}</label>`:''}<small>${t('完成只表示你已看完本課，不表示你已做生活實驗。不儲存新線索不會刪除之前的筆記。','Completion records finishing the lesson, not doing the real-life experiment. Not saving a new clue will not delete earlier notes.')}</small></div><p id="daily-save-error" role="alert" class="form-error" hidden></p>`;
  if(step===5) body=`<div class="daily-celebrate" aria-hidden="true">🌱 ✦ 🐾</div><span class="section-kicker">${t('多一條線索，不是一個標籤','ONE MORE CLUE, NOT A LABEL')}</span><h2>${parent?t('預覽完成','Preview complete'):t('今天的小探索，已記下','Your small exploration is recorded')}</h2><p>${parent?t('沒有更改學生進度或私人筆記。','No student progress or private notes were changed.'):t(`${dayLabel(l.day)}完成。重溫不會重複增加課節數。`,`${dayLabel(l.day)} is complete. Revisits do not increase the lesson count.`)}</p><aside class="daily-concept"><b>${t('帶走這個想法','Take this idea with you')}</b><p>${dx(l.concept)}</p></aside><p>${d.privateSaved?t('你選擇的線索已儲存到「我的羅盤」私人筆記。','Your chosen clue is saved in the private notebook in My Compass.'):t('這次沒有新增私人筆記。','No new private note was added.')}</p><div class="daily-finish-actions"><button class="button primary" id="daily-finish-journey">${t('返回成長旅程','Back to the journey')} →</button><button class="button secondary" id="daily-finish-pets">${t('探望糯米與陽陽','Visit Mochi & Sunny')}</button><button class="text-button" id="daily-finish-notes">${t('我的發現筆記','My discovery notebook')}</button></div>`;
  const canNext=step===1||step===2?d.games[step-1]!==null:true;
  app.innerHTML=`<section class="shell daily-lesson" style="--unit:${stage.color};--unit-soft:${stage.soft}"><div class="daily-topline"><button class="text-button" id="daily-back-map">← ${t('成長旅程','Journey')}</button><span>${dayLabel(l.day)} · ${escapeHTML(stageCopy(stage).title)}</span><span>${t('約 5–8 分鐘','about 5–8 min')}</span></div>${parent?`<p class="preview-banner">${t('家長預覽：不會更改學生的記錄。','Parent preview: no student records will change.')}</p>`:''}<nav class="daily-stepper" aria-label="${t('課節步驟','Lesson steps')}">${dailySteps().map((name,i)=>`<span class="${i===step?'active':i<step?'done':''}" ${i===step?'aria-current="step"':''}><b>${i<step?'✓':i+1}</b>${name}</span>`).join('')}</nav><article class="daily-paper">${body}${step<5?`<footer class="daily-controls"><button class="button secondary" id="daily-prev" ${step===0||d.saving?'disabled':''}>← ${t('上一步','Back')}</button><small>${step+1} / 5</small><button class="button primary" id="daily-next" ${!canNext||d.saving?'disabled':''}>${d.saving?t('正在儲存…','Saving…'):step===4?(parent?t('完成預覽','Finish preview'):t('完成本課','Finish lesson')):t('下一步','Continue')} →</button></footer>`:''}</article><p class="daily-bottom-note">${t('可以隨時休息。離開此頁後仍可在本次登入繼續；重新整理前請完成儲存。','Take a break whenever you need. You can return during this sign-in session; finish saving before refreshing.')}</p></section>`;
  document.querySelector('#daily-back-map').onclick=()=>navigate('journey');
  document.querySelector('#daily-prev')?.addEventListener('click',()=>{d.step--;renderDaily();dailyFocus();});
  document.querySelector('#daily-next')?.addEventListener('click',()=>{if(d.step===4)finishDaily();else{d.step++;renderDaily();dailyFocus();}});
  document.querySelectorAll('[data-daily-choice]').forEach(b=>b.onclick=()=>{d.games[step-1]=Number(b.dataset.dailyChoice);renderDaily();document.querySelector(`[data-daily-choice="${b.dataset.dailyChoice}"]`)?.focus();});
  document.querySelectorAll('[data-order-move]').forEach(b=>b.onclick=()=>{const [pos,delta]=b.dataset.orderMove.split(',').map(Number),arr=d.orders[step-1];[arr[pos],arr[pos+delta]]=[arr[pos+delta],arr[pos]];d.games[step-1]=null;renderDaily();document.querySelector(`[data-order-move="${pos+delta},${delta}"]:not(:disabled)`)?.focus();});
  document.querySelector('#compare-order')?.addEventListener('click',()=>{d.games[step-1]=[...d.orders[step-1]];renderDaily();document.querySelector('#compare-order').focus();});
  document.querySelectorAll('[data-match-row]').forEach(select=>select.onchange=()=>{d.orders[step-1][Number(select.dataset.matchRow)]=select.value===''?null:Number(select.value);d.games[step-1]=null;renderDaily();document.querySelector(`[data-match-row="${select.dataset.matchRow}"]`)?.focus();});
  document.querySelector('#compare-match')?.addEventListener('click',()=>{d.games[step-1]=[...d.orders[step-1]];renderDaily();document.querySelector('#compare-match').focus();});
  document.querySelectorAll('[data-daily-pick]').forEach(b=>b.onclick=()=>{
    const index=step-1,g=l.games[index],value=Number(b.dataset.dailyPick),selected=d.orders[index]||[];
    if(selected.includes(value))d.orders[index]=selected.filter(i=>i!==value);
    else if(selected.length<g.choose)d.orders[index]=[...selected,value];
    d.games[index]=null;renderDaily();document.querySelector(`[data-daily-pick="${value}"]`)?.focus();
  });
  document.querySelector('#compare-pick')?.addEventListener('click',()=>{
    const selected=d.orders[step-1]||[];
    if(selected.length!==l.games[step-1].choose)return;
    d.games[step-1]=[...selected];renderDaily();document.querySelector('#compare-pick').focus();
  });
  document.querySelectorAll('[data-discovery]').forEach(b=>b.onclick=()=>{d.discovery=Number(b.dataset.discovery);renderDaily();document.querySelector(`[data-discovery="${b.dataset.discovery}"]`)?.focus();});
  document.querySelector('#skip-discovery')?.addEventListener('click',()=>{d.discovery=null;d.savePrivate=false;renderDaily();document.querySelector('#skip-discovery').focus();});
  document.querySelector('#save-daily-private')?.addEventListener('change',e=>{d.savePrivate=e.target.checked;});
  document.querySelector('#daily-finish-journey')?.addEventListener('click',()=>navigate('journey'));
  document.querySelector('#daily-finish-pets')?.addEventListener('click',()=>navigate('companions'));
  document.querySelector('#daily-finish-notes')?.addEventListener('click',()=>navigate(parent?'dashboard':'profile'));
  if(parent&&step===5)document.querySelector('#daily-finish-notes').textContent=t('返回家長進度','Back to parent progress');
  if(step===5){
    document.querySelector('.daily-bottom-note').textContent=parent?t('預覽已結束，沒有更改學生記錄。可以返回、重溫或休息。','Preview finished; no student records changed. Return, revisit or rest.'):t('本課參與記錄已儲存。可以放心返回、重新整理或休息；未儲存的其他課節草稿仍只保留於本次登入。','This lesson participation record is saved. You can return, refresh or rest; unfinished drafts for other lessons remain only in this sign-in session.');
    const next=DailyTools.nextInUnit(dailyCatalog,l.day,parent?[]:dailyDone());
    const area=document.querySelector('.daily-finish-actions');
    if(next){
      area.insertAdjacentHTML('beforebegin',`<aside class="daily-next-unit"><small>${t('想繼續時 · 同階段另一課','WHEN YOU WANT TO CONTINUE · SAME STAGE')}</small><h3>${dayLabel(next.day)} · ${dx(next.title)}</h3><p>${dx(next.concept)}</p><button class="button secondary" id="daily-next-unit">${t('探索這一課','Explore this lesson')} →</button></aside>`);
      document.querySelector('#daily-next-unit').onclick=()=>openDaily(next.day);
    }else {
      const stageDone=DailyTools.coverage(dailyCatalog.filter(row=>dailyDone().has(row.day)),l.unit).complete;
      const message=parent?t('此階段沒有其他已開放課節可預覽；沒有更改學生記錄。','There are no other available lessons to preview in this stage; no student records changed.')
        :stageDone?t('你已完成此階段的 40 課參與。這不是能力或心理健康評分；可以重溫、探索其他階段或休息。','You have completed participation in all 40 lessons of this stage. This is not an ability or mental-health score; revisit, explore another stage or rest.')
        :t('此階段目前沒有其他已開放而未完成的課節。可以重溫、探索其他階段或休息；這不代表全階段 40 課都已完成。','There are no other available unfinished lessons in this stage right now. Revisit, explore another stage or rest; this does not mean all 40 stage lessons are complete.');
      area.insertAdjacentHTML('beforebegin',`<p class="daily-private-note">${message}</p>`);
    }
  }
  translatePage();
}
function dailyFocus(){document.querySelector('.daily-paper h2')?.setAttribute('tabindex','-1');document.querySelector('.daily-paper h2')?.focus();window.scrollTo({top:0,behavior:'instant'});}
async function finishDaily() {
  const draft=dailyDraft;
  if(!draft||draft.saving)return;
  if(session.role==='parent'){draft.saved=true;draft.step=5;return renderDaily();}
  draft.saving=true;renderDaily();
  try {
    const result=await api('/api/daily/complete',{day:draft.day,games:draft.games,discovery:draft.discovery,save_private:draft.savePrivate});
    draft.saved=true;draft.privateSaved=result.private_saved;draft.step=5;
    await refreshAccount();
    if(dailyDraft===draft&&session?.id===draft.owner&&currentView==='daily')renderDaily();
  } catch(error) {
    if(dailyDraft===draft&&session?.id===draft.owner&&currentView==='daily'){
      draft.saving=false;renderDaily();
      const box=document.querySelector('#daily-save-error');
      if(box){box.hidden=false;box.textContent=errorMessage(error);}
      else if(draft.saved)app.insertAdjacentHTML('afterbegin',`<p class="shell form-error" role="alert">${t('課節已儲存，但進度未能重新載入。返回帳戶後再按更新。','Lesson saved, but progress could not refresh. Return to your account and refresh again.')}</p>`);
    }
  } finally {draft.saving=false;}
}

const beforeDailyHome=renderHome;
renderHome=function(){
  beforeDailyHome();
  if(!dailyCatalog.length)return;
  const lesson=nextDaily(),stage=stageCopy(stages[lesson.unit-1]);
  document.querySelector('.eyebrow').textContent=t(`每天一個小探索 · 已開放 ${dailyCatalog.length} 課`,`A small daily discovery · ${dailyCatalog.length} lessons available`);
  document.querySelector('.date-chip').textContent=`${dayLabel(lesson.day)} / 280`;
  document.querySelector('.today-number').textContent=String(lesson.day).padStart(2,'0');
  document.querySelector('.today-content h3').textContent=dailyText(lesson.title);
  document.querySelector('.today-content p').textContent=dailyText(lesson.concept);
  document.querySelector('.today-content .stage-pill').textContent=`${t('階段','Stage ')} ${lesson.unit} · ${stage.title}`;
  document.querySelector('.task-meta span').textContent=t('◷ 約 5–8 分鐘','◷ About 5–8 minutes');
  document.querySelector('.round-arrow').setAttribute('aria-label',t('開始探索這課','Explore this lesson'));
  document.querySelector('.compass-core strong').textContent=stage.title;
  document.querySelector('.core-day b').textContent=String(lesson.day).padStart(2,'0');
  document.querySelector('.card-a strong').textContent=t('每天一條新線索','A small daily clue');
  document.querySelector('.card-b small').textContent=t('可選私人筆記','Optional private note');
  document.querySelector('.card-b strong').textContent=t('我選擇留意的方向','A direction I choose');
  document.querySelector('.card-c small').textContent=t('原型課程','Prototype curriculum');
  document.querySelector('.card-c strong').textContent=t(`${dailyCatalog.length} 課已開放`,`${dailyCatalog.length} lessons open`);
  document.querySelectorAll('#home-stage-grid .stage-card').forEach((card,index)=>{card.classList.remove('locked');card.insertAdjacentHTML('beforeend',`<button class="text-link" data-home-unit="${index+1}">${t('探索已開放課節','Explore available lessons')} →</button>`);});
  document.querySelectorAll('[data-home-unit]').forEach(button=>button.onclick=()=>{dailyQuery='';dailyStatus='all';dailyUnit=Number(button.dataset.homeUnit);navigate('journey');});
};
const beforeDailyDashboard=renderDashboard;
renderDashboard=function(){
  beforeDailyDashboard();
  if(currentView!=='dashboard'||!dailyCatalog.length||!activeStudent())return;
  const recommended=nextDaily(),mission=document.querySelector('.illustrated-mission');
  if(mission){mission.querySelector('h2').textContent=dailyText(recommended.title);const button=mission.querySelector('button');button.removeAttribute('data-start-day');button.textContent=`${session.role==='parent'?t('預覽','Preview'):dailyDone().has(recommended.day)?t('重溫','Revisit'):t('探索','Explore')} ${dayLabel(recommended.day)} →`;button.onclick=()=>openDaily(recommended.day);}
  const note=document.querySelector('.donut-wrap')?.parentElement.querySelector('.chart-detail');if(note)note.textContent=dailyCountCopy();
  const home=document.querySelector('.home-prompt h3');if(home)home.textContent=dailyText(recommended.home);
  const recent=[...(activeStudent().lessons||[])].sort((a,b)=>new Date(b.completed_at)-new Date(a.completed_at)).slice(0,5);
  document.querySelectorAll('.activity-history li b').forEach((el,i)=>{const record=recent[i];if(record){const lesson=dailyCatalog.find(l=>l.day===record.day);el.textContent=`${dayLabel(record.day)} · ${lesson?dailyText(lesson.title):stageCopy(stages[Math.floor((record.day-1)/40)]).title}`;const date=el.parentElement.querySelector('small');if(date)date.textContent=new Date(record.completed_at).toLocaleDateString(language==='en'?'en-GB':'zh-HK');}});
  mission?.insertAdjacentHTML('beforeend',`<button class="text-button daily-library-link" id="dashboard-daily-library">${t('瀏覽所有每日課節','Browse all daily lessons')} →</button>`);
  document.querySelector('#dashboard-daily-library')?.addEventListener('click',()=>navigate('journey'));
};
renderProfile=function(){
  if(!session)return renderLogin();if(session.role==='parent')return renderDashboard();currentView='profile';
  if(!dailyCatalog.length)return dailyLoading();
  const notes=activeStudent()?.daily_notes||[],done=dailyDone();
  app.innerHTML=dailyHeader('MY FIELD GUIDE',t('我的發現，不是我的標籤','My discoveries, not my labels'),t('這裏記錄你選擇留意的方向，不是能力、人格或健康評分。線索可以改變；家長與同學看不到你的私人筆記。','These are directions you chose to notice, not ability, personality or health scores. Clues can change; parents and classmates cannot view your private notes.'))+`<section class="shell daily-practice-map">${stages.map(s=>{const count=[...done].filter(day=>Math.floor((day-1)/40)+1===s.id).length;return `<div><span style="color:${s.color}">${s.icon}</span><b>${escapeHTML(stageCopy(s).title)}</b><strong>${count}/40</strong><small>${t('課節參與','lesson participation')}</small></div>`;}).join('')}</section><section class="shell"><div class="daily-notebook-heading"><h2>${t('私人發現筆記','Private discovery notebook')}</h2><button class="button secondary" id="notes-journey">${t('再探索一課','Explore another lesson')} →</button></div><div class="daily-notebook">${notes.length?notes.map(note=>{const lesson=dailyCatalog.find(l=>l.day===note.day);if(!lesson)return '';return `<article class="daily-note-card"><span class="section-kicker">${dayLabel(note.day)} · ${t('只供自己查看','ONLY YOU CAN VIEW')}</span><h3>${dx(lesson.title)}</h3><p>${dx(lesson.reflection.options[note.discovery])}</p><small>${t('我選擇探索這個方向；它不是系統對我的判斷。','I chose to explore this direction; it is not a judgement made about me.')}</small><div><button class="text-button" data-note-review="${note.day}">${t('重溫課節','Revisit lesson')}</button><button class="text-button" data-note-forget="${note.day}">${t('刪除此私人線索','Delete this private clue')}</button></div></article>`;}).join(''):`<article class="daily-note-card"><h3>🌱 ${t('給下一個發現留一頁','A page for your next discovery')}</h3><p>${t('完成課節時，可以自行選擇儲存一條線索。不儲存也能完成課節。','At the end of a lesson you can choose to save a clue. Saving is not required for completion.')}</p></article>`}</div><p class="form-error" id="notes-error" role="alert" hidden></p></section>`;
  document.querySelector('#notes-journey').onclick=()=>navigate('journey');
  document.querySelectorAll('[data-note-review]').forEach(b=>b.onclick=()=>openDaily(Number(b.dataset.noteReview)));
  document.querySelectorAll('[data-note-forget]').forEach(b=>b.onclick=async()=>{if(b.dataset.confirm!=='yes'){b.dataset.confirm='yes';b.textContent=t('確定刪除？再按一次','Delete? Click again to confirm');return;}const owner=session.id;b.disabled=true;try{await api('/api/daily/forget',{day:Number(b.dataset.noteForget)});await refreshAccount();if(currentView==='profile'&&session?.id===owner)renderProfile();}catch(error){if(currentView==='profile'&&session?.id===owner){const box=document.querySelector('#notes-error');box.hidden=false;box.textContent=errorMessage(error);b.disabled=false;}}});
  translatePage();
};
renderGallery=function(){
  if(!session)return renderLogin();if(session.role==='parent')return renderDashboard();currentView='gallery';
  const done=dailyDone();
  app.innerHTML=dailyHeader('A COLLECTION OF SMALL STEPS',t('每一步都算數','Every small step counts'),t('徽章只記錄參與，不評定情緒好壞。休息或跳過私人反思不會失去進度。','Badges record participation, not good or bad emotions. Breaks and skipped personal reflections do not erase progress.'))+`<section class="shell daily-badges"><article class="daily-note-card"><span class="daily-badge-icon">🌱</span><h2>${t('開始探索','Beginning explorer')}</h2><p>${done.size?t('已完成至少一課','At least one lesson completed'):t('完成任何一課即可留下第一個足跡','Complete any lesson for your first footprint')}</p></article>${stages.map(s=>{const count=[...done].filter(day=>Math.floor((day-1)/40)+1===s.id).length;return `<article class="daily-note-card"><span class="daily-badge-icon" style="color:${s.color}">${s.icon}</span><h2>${escapeHTML(stageCopy(s).title)}</h2><p>${count}/40 ${t('課節參與','lessons explored')}</p><div class="daily-badge-track"><i style="width:${count/40*100}%;background:${s.color}"></i></div><small>${count===40?t('階段參與徽章已完成','Stage participation badge complete'):count?t('已留下這個階段的探索足跡','Your exploration of this stage has begun'):t('可以從任何已開放課節開始','Begin with any available lesson')}</small></article>`;}).join('')}</section>`;
  translatePage();
};
const beforeDailyNavigate=navigate;
navigate=function(view){
  if(['daily','journey','profile','gallery'].includes(view)){
    if(!session)return renderLogin();
    ({daily:renderDaily,journey:renderJourney,profile:renderProfile,gallery:renderGallery})[view]();window.scrollTo({top:0});return;
  }
  beforeDailyNavigate(view);
};
const beforeDailyClear=clearAccount;
clearAccount=function(){dailyDraft=null;dailyDraftBook.clear();dailyUnit=0;dailyQuery='';dailyStatus='all';beforeDailyClear();};
const beforeDailyRefresh=refreshAccount;
refreshAccount=async function(){await beforeDailyRefresh();dailyDraftBook.retainOwner(session?.id);if(dailyDraft&&dailyDraft.owner!==session?.id)dailyDraft=null;};
loadDailyCatalog();
