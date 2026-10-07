/* Fictional, non-clinical pets. Growth reads participation and story choices only. */
english['旅程伙伴']='Companions';
let petState=null,petOwner=null,petPending=null,petCatalog=null,petChapter=1,petPreview=null,petRenderId=0;
let petReaction='idle',petTimer=null,petDockCollapsed=true;
const petReady=fetch('/companions.json').then(r=>{if(!r.ok)throw new Error('catalog');return r.json();}).then(d=>petCatalog=d);
petReady.catch(()=>{});
const petStageNames=()=>[t('初遇小腳印','First little paws'),t('好奇小旅伴','Curious explorers'),t('同行好伙伴','Growing companions'),t('故事守護者','Story keepers')];
const petNames=()=>t('糯米 Mochi ＆ 陽陽 Sunny','Mochi & Sunny');

// Native SVG characters: separate tail, face and body groups support gentle animation.
function petArt(animal,stage=0){
 const cat=animal==='cat',coat=cat?'#f8d6a7':'#dfb17b',dark=cat?'#dba06d':'#b88253',label=cat?t('糯米，一隻奶油色小貓','Mochi, a cream-coloured cat'):t('陽陽，一隻金色小狗','Sunny, a golden dog');
 return `<svg class="pet-art pet-${animal} pet-growth-${stage}" viewBox="0 0 260 260" role="img" aria-label="${label}"><ellipse cx="130" cy="240" rx="80" ry="10" fill="#153e4420"/>
 <g class="pet-figure"><g class="pet-tail">${cat?`<path d="M180 210Q243 216 226 163Q219 148 210 159" fill="none" stroke="${coat}" stroke-width="22" stroke-linecap="round"/><path d="M226 163Q219 148 210 159" fill="none" stroke="${dark}" stroke-width="19" stroke-linecap="round"/>`:`<path d="M184 208Q225 195 219 171" fill="none" stroke="${dark}" stroke-width="23" stroke-linecap="round"/>`}</g>
 <ellipse cx="133" cy="193" rx="57" ry="48" fill="${coat}"/><ellipse cx="131" cy="195" rx="31" ry="33" fill="#fff2dc"/>
 <ellipse class="pet-paw" cx="94" cy="234" rx="25" ry="13" fill="${coat}"/><ellipse cx="168" cy="234" rx="25" ry="13" fill="${coat}"/><path d="M85 235v4m8-4v4m68-4v4m8-4v4" stroke="${dark}" stroke-width="2" stroke-linecap="round"/>
 <g class="pet-head">${cat?`<path d="M62 91L58 27Q85 21 107 67L155 63Q182 23 204 28L200 102Z" fill="${coat}"/><path d="M69 43L73 82L97 70Z M187 43L168 71L194 83Z" fill="#eeb0a2"/>`:`<path d="M78 63Q39 40 39 103Q40 146 73 137Z" fill="${dark}"/><path d="M182 63Q222 39 222 103Q220 146 188 137Z" fill="${dark}"/>`}
 <ellipse cx="130" cy="115" rx="81" ry="69" fill="${coat}"/>
 ${cat?`<path d="M110 49q6 34 13 33q8-3 7-34m16 3q-2 28 5 28q7 0 11-22" fill="${dark}" opacity=".55"/>`:`<ellipse cx="99" cy="91" rx="27" ry="30" fill="${dark}" opacity=".28"/>`}
 <ellipse cx="130" cy="144" rx="41" ry="28" fill="#fff3df"/>
 <g class="pet-eyes"><ellipse cx="98" cy="112" rx="8" ry="12" fill="#3e3944"/><ellipse cx="161" cy="112" rx="8" ry="12" fill="#3e3944"/><circle cx="100" cy="108" r="3" fill="white"/><circle cx="163" cy="108" r="3" fill="white"/></g>
 <g class="pet-sleep-eyes"><path d="M89 114q9 9 18 0m45 0q9 9 18 0" fill="none" stroke="#54434a" stroke-width="4" stroke-linecap="round"/></g>
 <ellipse cx="77" cy="137" rx="12" ry="7" fill="#edaa99" opacity=".7"/><ellipse cx="181" cy="137" rx="12" ry="7" fill="#edaa99" opacity=".7"/>
 ${cat?`<path d="M122 133q8-5 16 0q-1 9-8 9q-7 0-8-9" fill="#b57278"/>`:`<path d="M118 132q12-8 24 0q-1 12-12 12q-11 0-12-12" fill="#57444a"/>`}
 <path d="M130 142v5m0 0q-11 12-19 1m19-1q11 12 19 1" stroke="#685052" stroke-width="3" fill="none" stroke-linecap="round"/>
 ${cat?`<path d="M72 145l-23-3m24 12l-20 5m134-14l23-3m-23 12l20 5" stroke="#9a765e" stroke-width="2.5" stroke-linecap="round"/>`:`<path d="M122 153q8 5 16 0v9q-8 12-16 0Z" fill="#ed9e9c"/>`}</g>
 ${stage>=1?`<path d="M88 171q43 17 87-1l-5 14q-41 15-78 0Z" fill="${cat?'#5daba0':'#c5896d'}"/><path d="M147 180l22 29 10-30Z" fill="${cat?'#49978e':'#b8765d'}"/>`:''}
 ${stage>=2?`<path d="M81 179q-10 23-2 46" stroke="#99723e" stroke-width="8" fill="none"/><rect x="62" y="195" width="29" height="30" rx="9" fill="#b59561"/><path d="M65 207h22" stroke="#e4c28c" stroke-width="3"/>`:''}
 ${stage===3?`<path d="M131 184l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1Z" fill="#f3cc65" stroke="#bf933d" stroke-width="1.5"/>`:''}
 </g><g class="pet-sparkles" fill="#d88a88"><path d="M29 59c-13-12-21 8 0 19 21-11 13-31 0-19Z"/><path d="M229 47c-10-10-16 6 0 15 17-9 10-25 0-15Z"/></g><text class="pet-zzz" x="196" y="52" fill="#718493" font-size="24">z z</text></svg>`;
}
function petPair(stage=0,setting='both') {return `<div class="pet-pair pet-reaction-${petReaction}">${setting!=='dog'?petArt('cat',stage):''}${setting!=='cat'?petArt('dog',stage):''}</div>`;}
function petScene(stage,route='',preview=false){return `<div class="pet-scene ${route?'ending-'+route:''} ${preview?'pet-preview-scene':''}"><span class="pet-cloud cloud-one"></span><span class="pet-cloud cloud-two"></span><span class="pet-scene-sun"></span><span class="scene-spark s-one">✦</span><span class="scene-spark s-two">✧</span><span class="scene-spark s-three">✦</span><div class="pet-hill hill-back"></div><div class="pet-hill hill-front"></div><div class="pet-scene-sign">${route==='care'?'❀':route==='explore'?'✦':route==='create'?'⌂':'♡'}</div>${petPair(stage,petState?.settings.companion||'both')}<span class="pet-flower f-one">✿</span><span class="pet-flower f-two">✿</span></div>`;}

async function loadPets(force=false){
 if(session?.role!=='student'){petState=null;petOwner=null;return;}
 const id=session.id;
 if(!force&&petOwner===id&&petState)return;
 if(petPending?.id===id)return petPending.promise;
 const promise=api('/api/companions').then(data=>{if(session?.id===id){petState=data;petOwner=id;applyPetMotion();renderPetDock();}}).finally(()=>{if(petPending?.id===id)petPending=null;});
 petPending={id,promise};return promise;
}
function applyPetMotion(){document.body.classList.toggle('pets-still',petState?.settings.motion===false);}
function petGuide(){
 if(petReaction==='rest')return t('糯米和陽陽正在打盹。你也可以慢慢來。','Mochi and Sunny are resting. You can take your time too.');
 if(petReaction==='play')return t('陽陽轉了個小圈，糯米伸爪拍拍！','Sunny does a little turn. Mochi reaches out a paw!');
 if(petReaction==='pat')return t('呼嚕呼嚕⋯ 搖搖尾巴。謝謝這個溫柔時刻！','Purr, purr… wag, wag. A gentle moment together!');
 if(currentView==='activity-results')return t('留意到自己，就是一個小發現。沒有好壞答案。','Noticing something about yourself is a little discovery. There are no good or bad feelings.');
 if(currentView==='activity'||currentView==='lesson'||currentView==='daily')return t('慢慢看；需要時可以略過私人題目、休息，或找人幫忙。','Take your time. You can skip personal questions, rest or ask someone for help.');
 if(currentView==='community')return t('友誼不需要完全相同。先尊重彼此的選擇。','Friends do not have to be identical. Respect each other’s choices.');
 return t('今天走一小步，或先休息，都可以。','A small step or a rest—either is welcome today.');
}
function reactPet(kind){
 petReaction=kind;clearTimeout(petTimer);renderPetDock();
 document.querySelectorAll('#app .pet-pair').forEach(el=>{el.className=`pet-pair pet-reaction-${kind}`;});
 const speech=document.querySelector('#pet-speech');if(speech)speech.textContent=petGuide();
 petTimer=setTimeout(()=>{petReaction='idle';renderPetDock();document.querySelectorAll('#app .pet-pair').forEach(el=>el.className='pet-pair pet-reaction-idle');if(document.querySelector('#pet-speech'))document.querySelector('#pet-speech').textContent=petGuide();},kind==='rest'?12000:4500);
}
function renderPetDock(){
 let dock=document.querySelector('#pet-dock');
 if(!dock){dock=document.createElement('aside');dock.id='pet-dock';document.body.appendChild(dock);}
 if(session?.role!=='student'||!petState||petOwner!==session?.id||petState.settings.dock===false||currentView==='companions'||currentView==='login'){dock.hidden=true;return;}
 dock.hidden=false;dock.setAttribute('aria-label',t('旅程伙伴','Journey companions'));dock.className=petDockCollapsed?'pet-dock-collapsed':'pet-dock-open';
 if(petDockCollapsed){dock.innerHTML=`<button id="pet-dock-expand" class="pet-dock-pill" aria-label="${t('展開糯米和陽陽','Expand Mochi and Sunny')}" aria-expanded="false">${petPair(petState.growth,petState.settings.companion)}<span>${t('伙伴','Pals')} ♡</span></button>`;document.querySelector('#pet-dock-expand').onclick=()=>{petDockCollapsed=false;renderPetDock();};return;}
 dock.innerHTML=`<div class="pet-dock-title"><b>${petNames()}</b><button id="pet-dock-collapse" aria-label="${t('收起伙伴','Minimise companions')}">−</button></div>${petPair(petState.growth,petState.settings.companion)}<p id="pet-dock-speech" role="status">${petGuide()}</p><div class="pet-dock-actions"><button data-pet-reaction="pat">${t('摸摸','Pat')}</button><button data-pet-reaction="rest">${t('休息','Rest')}</button><button id="pet-dock-story">${t('故事','Story')} →</button></div>`;
 document.querySelector('#pet-dock-collapse').onclick=()=>{petDockCollapsed=true;renderPetDock();};document.querySelector('#pet-dock-story').onclick=()=>navigate('companions');
 dock.querySelectorAll('[data-pet-reaction]').forEach(b=>b.onclick=()=>reactPet(b.dataset.petReaction));
}

async function renderCompanions(){
 if(!session)return renderLogin();currentView='companions';const version=++petRenderId;
 app.innerHTML=`<section class="shell page-hero"><h1>${t('載入伙伴故事⋯','Loading your companions…')}</h1></section>`;
 try{await Promise.all([petReady,loadPets(true)]);}catch(_){if(currentView==='companions')app.innerHTML=`<section class="shell page-hero"><h1>${t('暫時未能載入故事','The story could not load')}</h1><button id="pet-retry" class="button primary">${t('再試一次','Try again')}</button></section>`;document.querySelector('#pet-retry')?.addEventListener('click',renderCompanions);return;}
 if(currentView!=='companions'||version!==petRenderId)return;
 const student=session.role==='student',data=student?petState:{growth:0,completed:0,available:[],choices:[],practised_units:[],ending:null,settings:{companion:'both',motion:true,dock:false}};
 const chapter=petCatalog.chapters.find(c=>c.id===petChapter)||petCatalog.chapters[0],saved=data.choices.find(c=>c.chapter===chapter.id),available=student&&data.available.includes(chapter.id);
 const ending=petCatalog.endings.find(e=>e.route===(petPreview||data.ending));
 app.innerHTML=`<section class="shell pet-hero"><div><span class="section-kicker">LITTLE PAWS · BIG JOURNEY</span><h1>${t('一起長大，<br>不用急着完美。','Grow together.<br>No need to be perfect.')}</h1><p>${t('認識糯米與陽陽：會呼嚕、會搖尾，也會陪你慢慢讀完一段故事的虛構小伙伴。','Meet Mochi and Sunny: fictional little companions who purr, wag and accompany you through the story at your own pace.')}</p><div class="pet-name-tags"><span>♡ ${t('糯米 · 好奇小貓','Mochi · Curious cat')}</span><span>☀ ${t('陽陽 · 溫柔小狗','Sunny · Gentle dog')}</span></div><p class="pet-stage-label">${petStageNames()[data.growth]} · ${data.completed}/7 ${t('故事章節','story chapters')}</p></div>${petScene(data.growth)}</section>
 <section class="shell"><div class="pet-safe-note">${t('成長來自參與和故事選擇，不是心理健康評分。感到難過、壓力大、略過題目或離開幾天，都不會令伙伴受傷、退化或離開。牠們不是心理治療或真人支援。','Growth comes from participation and story choices, not mental-health ratings. Feeling sad or stressed, skipping questions or being away never hurts the pets or makes them regress or leave. They are not therapy or a substitute for human support.')}</div>
 ${!student?`<p class="preview-banner">${t('家長故事預覽：不顯示學生的故事選擇，也不會更改學生進度。','Parent story preview: no student story choices are shown or changed.')}</p>`:''}
 <div class="pet-play-panel"><div><span class="section-kicker">${t('一個溫柔的小休息','A GENTLE LITTLE BREAK')}</span><p id="pet-speech" role="status">${petGuide()}</p></div><div class="pet-play-buttons"><button class="button ghost" data-pet-reaction="pat">♡ ${t('摸摸伙伴','Give a gentle pat')}</button><button class="button ghost" data-pet-reaction="play">✦ ${t('一起玩','Play together')}</button><button class="button ghost" data-pet-reaction="rest">☾ ${t('安靜休息','Rest quietly')}</button></div></div>
 <div class="pet-growth-track" aria-label="${t('伙伴成長階段','Companion growth stages')}">${petStageNames().map((name,i)=>`<div class="${i<=data.growth?'reached':''}"><span>${['♡','✿','✦','☀'][i]}</span><b>${name}</b><small>${[0,2,4,7][i]} ${t('章故事','chapters')}</small></div>`).join('')}</div>
 <section class="pet-story-section"><div class="pet-section-heading"><div><span class="section-kicker">${t('七章小冒險','SEVEN LITTLE CHAPTERS')}</span><h2>${t('你們一起畫出的地圖','The map you draw together')}</h2></div><p>${t('原型故事：每單元完成一課或參與一次活動，再依次作故事選擇。這不是280天課程的完成證明。','Prototype story: complete a daily lesson or explore one activity per unit, then make story choices in order. This does not certify completion of the 280-day course.')}</p></div>
 <div class="pet-chapter-tabs" role="group" aria-label="${t('選擇故事章節','Choose a story chapter')}">${petCatalog.chapters.map(c=>`<button data-pet-chapter="${c.id}" aria-pressed="${c.id===petChapter}"><span>${data.choices.some(x=>x.chapter===c.id)?'✓':c.id}</span>${safeText(c.title)}${!data.available.includes(c.id)?`<small>${t('可預覽','Preview')}</small>`:''}</button>`).join('')}</div>
 <article class="pet-story-card"><div class="pet-story-number">${String(chapter.id).padStart(2,'0')}</div><span class="section-kicker">${t('單元','UNIT')} ${chapter.id} · ${available?t('可作選擇','READY TO CHOOSE'):t('故事預覽','STORY PREVIEW')}</span><h2>${safeText(chapter.title)}</h2><p>${safeText(chapter.body)}</p>
 ${!available&&student?`<div class="pet-unlock-note">${data.practised_units.includes(chapter.id)?t('先完成上一章的故事選擇，然後再回來。','Make the previous chapter’s story choice first, then return.'):t(`可先完成單元${chapter.id}的一課，或探索一個延伸活動。延伸活動可只記錄參與、不儲存答案。`,`Complete a daily lesson in unit ${chapter.id}, or explore an extra activity and mark participation only without storing answers.`)}<button class="text-link" id="pet-open-unit">${t('前往這個單元','Explore this unit')} →</button></div>`:''}
 <div class="pet-story-options">${chapter.options.map(o=>`<button data-pet-choice="${o.route}" ${!available?'disabled':''} aria-pressed="${saved?.route===o.route}"><span>${{care:'❀',explore:'✦',create:'⌂'}[o.route]}</span>${safeText(o.text)}${saved?.route===o.route?'<b>✓</b>':''}</button>`).join('')}</div>
 ${saved?`<div class="pet-story-response" role="status">${safeText(chapter.options.find(o=>o.route===saved.route).response)}</div>`:''}<p id="pet-save-status" role="status"></p><small>${t('故事選擇可重選，沒有好壞分數。摸摸或玩耍不會額外加分，也不用每天簽到。','Story choices can be revised; there are no good or bad scores. Pats and play do not add points, and daily check-ins are not required.')}</small></article></section>
 <section class="pet-endings"><span class="section-kicker">${t('三種同樣美好的結局','THREE EQUALLY WELCOME ENDINGS')}</span><h2>${t('每段旅程，都有自己的光。','Every journey has its own light.')}</h2><p>${t('完成七章後，最常選的故事方向決定結局；同票時以較後章節的選擇決定。這不是人格或心理健康判斷。你可以重選故事，看看另一種可能。','After seven chapters, your most-chosen story direction shapes the ending; ties use the choice in the later chapter. This is not a personality or mental-health judgement. Revisit choices to explore another possibility.')}</p>
 <div class="pet-ending-grid">${petCatalog.endings.map(e=>`<button data-pet-ending="${e.route}" class="pet-ending-card ending-${e.route}" aria-pressed="${(petPreview||data.ending)===e.route}"><span>${e.icon}</span><h3>${safeText(e.title)}</h3><small>${data.ending===e.route?t('你的故事結局','Your story ending'):t('預覽結局 · 不改變進度','Preview · no progress change')}</small></button>`).join('')}</div>
 ${ending?`<article class="pet-ending-reveal ending-${ending.route}">${petScene(3,ending.route,true)}<div><span class="section-kicker">${petPreview?t('結局預覽','ENDING PREVIEW'):t('你的故事結局','YOUR STORY ENDING')}</span><h2>${safeText(ending.title)}</h2><p>${safeText(ending.body)}</p><small>${t('故事之後仍可繼續學習、重溫活動及尋求真人支持。','After the story, you can keep learning, revisit activities and seek human support.')}</small></div></article>`:''}</section>
 ${student?`<form id="pet-settings" class="pet-settings"><div><h3>${t('你的陪伴方式','Your companion settings')}</h3><label for="pet-display">${t('畫面上顯示','Show on screen')}</label><select id="pet-display"><option value="both" ${data.settings.companion==='both'?'selected':''}>${t('貓與狗一起','Cat and dog together')}</option><option value="cat" ${data.settings.companion==='cat'?'selected':''}>${t('糯米小貓','Mochi the cat')}</option><option value="dog" ${data.settings.companion==='dog'?'selected':''}>${t('陽陽小狗','Sunny the dog')}</option></select></div><label><input type="checkbox" id="pet-motion" ${data.settings.motion?'checked':''}> ${t('柔和動態（也尊重裝置減少動態設定）','Gentle animation (also respects device reduced-motion settings)')}</label><label><input type="checkbox" id="pet-show-dock" ${data.settings.dock?'checked':''}> ${t('學習時顯示小伙伴','Show companions while learning')}</label><button class="button primary" type="submit">${t('儲存設定','Save settings')}</button><p id="pet-settings-status" role="status"></p></form>`:''}${supportBox()}</section>`;
 translatePage();renderPetDock();applyPetMotion();
 app.querySelectorAll('[data-pet-reaction]').forEach(b=>b.onclick=()=>reactPet(b.dataset.petReaction));
 app.querySelectorAll('[data-pet-chapter]').forEach(b=>b.onclick=async()=>{petChapter=Number(b.dataset.petChapter);await renderCompanions();document.querySelector('.pet-story-card')?.scrollIntoView({block:'start'});});
 app.querySelectorAll('[data-pet-ending]').forEach(b=>b.onclick=async()=>{petPreview=b.dataset.petEnding;await renderCompanions();document.querySelector('.pet-ending-reveal')?.scrollIntoView({block:'center'});});
 document.querySelector('#pet-open-unit')?.addEventListener('click',()=>{themeFilter='all';unitFilter=chapter.id;navigate('wellbeing');});
 app.querySelectorAll('[data-pet-choice]').forEach(b=>b.onclick=()=>savePetChoice(chapter.id,b.dataset.petChoice));
 document.querySelector('#pet-settings')?.addEventListener('submit',async e=>{e.preventDefault();const owner=session.id,button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;const payload={companion:document.querySelector('#pet-display').value,motion:document.querySelector('#pet-motion').checked,dock:document.querySelector('#pet-show-dock').checked};try{await petWrite('/api/companions/settings',payload);if(currentView!=='companions'||session?.id!==owner)return;await renderCompanions();const status=document.querySelector('#pet-settings-status');if(status){status.textContent=t('設定已儲存。','Settings saved.');status.scrollIntoView({block:'nearest'});}}catch(_){const status=document.querySelector('#pet-settings-status');if(status)status.textContent=t('未能儲存，請再試。','Could not save. Please try again.');if(button.isConnected)button.disabled=false;}});
}
async function petWrite(path,payload){const id=session?.id;const result=await api(path,payload);if(session?.id===id){petState=result.companions;petOwner=id;applyPetMotion();renderPetDock();}return result;}
async function savePetChoice(chapter,route){
 app.querySelectorAll('[data-pet-choice]').forEach(b=>b.disabled=true);
 try{await petWrite('/api/companions/choice',{chapter,route});petPreview=null;if(currentView==='companions'){await renderCompanions();document.querySelector('.pet-story-response')?.scrollIntoView({block:'center'});}}
 catch(_){if(currentView==='companions'){document.querySelector('#pet-save-status').textContent=t('未能儲存；請重新載入故事再試。','Could not save; reload the story and try again.');app.querySelectorAll('[data-pet-choice]').forEach(b=>b.disabled=false);}}
}

const petNavigate=navigate;
navigate=function(view){if(view==='companions'){petPreview=null;renderCompanions();window.scrollTo(0,0);return;}return petNavigate(view);};
const petRefreshAccount=refreshAccount;
refreshAccount=async function(){await petRefreshAccount();await loadPets(true).catch(()=>{});};
const petDashboard=renderDashboard;
renderDashboard=function(){petDashboard();if(currentView!=='dashboard')return;app.insertAdjacentHTML('beforeend',`<section class="shell pet-dashboard"><div class="pet-dashboard-art">${petPair(0)}</div><div><span class="section-kicker">LITTLE PAWS · BIG JOURNEY</span><h2>${t('糯米和陽陽，陪你一起探索。','Explore with Mochi and Sunny.')}</h2><p>${t('七章小故事、四個成長階段、三種溫暖結局。你的步伐，由你決定。','Seven little chapters, four growth stages and three warm endings. You choose the pace.')}</p><button class="button primary" id="open-pet-home">${t('探訪旅程伙伴','Visit your companions')} →</button></div></section>`);document.querySelector('#open-pet-home').onclick=()=>navigate('companions');};
const petClearAccount=clearAccount;
clearAccount=function(){clearTimeout(petTimer);petState=null;petOwner=null;petPreview=null;petChapter=1;petReaction='idle';petDockCollapsed=true;petClearAccount();renderPetDock();};
const petResult=renderActivityResults;
renderActivityResults=function(){petResult();if(session?.role!=='student')return;
 app.querySelector('.assessment-results')?.insertAdjacentHTML('beforeend',`<div class="pet-practice-note"><b>♡ ${t('伙伴也記得這個小嘗試','A little practice for your companions')}</b><p>${t('不想儲存答案？可以只記錄這個活動的參與，解鎖相應故事章節。不會儲存答案、加入群體統計或增加課節完成數。','Prefer not to save answers? Mark participation in this activity to unlock its story chapter. This does not store answers, contribute to statistics or add a lesson completion.')}</p><button class="button ghost" id="pet-mark-practice">${t('只記錄參與，不儲存答案','Mark participation only, without answers')}</button><p id="pet-practice-status" role="status"></p></div>`);
 const activityId=activityDraft.id;
 document.querySelector('#pet-mark-practice').onclick=async e=>{const button=e.currentTarget;button.disabled=true;try{await petWrite('/api/companions/practice',{activity_id:activityId});if(button.isConnected){document.querySelector('#pet-practice-status').textContent=t('已記錄參與。可到旅程伙伴查看故事。','Participation recorded. Visit Companions for the story.');button.textContent=t('已記錄 ✓','Recorded ✓');}}catch(_){if(button.isConnected){button.disabled=false;document.querySelector('#pet-practice-status').textContent=t('未能儲存，請再試。','Could not save. Please try again.');}}};
};

// Keep the unobtrusive dock alongside all authored learning views, never inside a question.
let petObservedOwner=null;
new MutationObserver(()=>{
 if(petObservedOwner!==session?.id){petObservedOwner=session?.id;petState=null;petOwner=null;petPreview=null;petChapter=1;petReaction='idle';clearTimeout(petTimer);}
 if(session?.role==='student'&&!petState&&!petPending)loadPets().catch(()=>{});
 renderPetDock();
}).observe(app,{childList:true});
