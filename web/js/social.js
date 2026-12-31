/* School-only buddy prototype. Never use private wellbeing answers for matching. */
const socialInterests = {
  art:['🎨','美術','Art'], music:['♫','音樂','Music'], sport:['⚽','運動','Sport'], reading:['📖','閱讀','Reading'],
  science:['🔬','科學','Science'], games:['🎲','桌遊','Board games'], nature:['🌱','大自然','Nature'], making:['🛠','動手製作','Making']
};
const socialLearning = {together:['一起討論','Discuss together'],quiet:['安靜思考','Quiet reflection'],trying:['動手嘗試','Try it out'],planning:['先訂計劃','Plan first'],flexible:['彈性探索','Explore flexibly']};
let socialRenderVersion=0;
function interestLabel(key){const v=socialInterests[key];return v?`${v[0]} ${t(v[1],v[2])}`:'';}
function learningLabel(key){const v=socialLearning[key];return v?t(v[0],v[1]):'';}

function comparisonCard(stats) {
  return `<article class="connection-card comparison-card"><span class="section-kicker">${t('你並不孤單','YOU ARE NOT ALONE')}</span><h2>${t('有感受，可以說出來。','Your feelings deserve to be heard.')}</h2>
    ${stats.available ? `<div class="community-number"><strong>≈ ${stats.percent}%</strong><span>${t('曾感到要求難以應付','found demands hard to manage')}</span></div><div class="community-meter" role="img" aria-label="${stats.percent}%"><i style="width:${stats.percent}%"></i></div><p>${t('上月自願提供統計資料、並有回答第一題的學生中，約有以上比例在作答前7天至少有些日子覺得功課或其他要求難以應付。','Among students who voluntarily contributed and answered the first question last month, approximately this proportion found demands hard to manage on at least some days in the seven days before answering.')}</p>`:
    `<div class="community-empty" aria-hidden="true">♡ · ♡ · ♡</div><h3>${t('等更多同學自願參與','Waiting for more voluntary responses')}</h3><p>${t('暫不顯示百分比，以保護私隱。沒有足夠資料，不代表只有你有這種感受。','Percentages are hidden to protect privacy. Insufficient data does not mean you are the only one with this experience.')}</p>`}
    <p class="community-method">${t('統計月份','Reporting month')}: ${escapeHTML(stats.month)} (UTC)<br>${t('只計本平台上月每人最後一次壓力自評的第一題，須自願同意並有作答。最少20人，兩組答案各最少5人；比例四捨五入至5%。不代表全校學生，也不是診斷或健康排名。','Uses only question 1 of each student’s latest stress check-in in the previous month, with consent and an answer. Minimum 20 respondents and at least 5 in each response group; rounded to 5%. Not representative of the whole school, a diagnosis or a health ranking.')}</p>
    <p class="reflection-note">${t('不論有多少人有相似感受，你的需要都值得被聆聽。困擾持續或影響生活時，可找可信任的成人或學校社工。','Whatever the percentage, your needs matter. If difficulties persist or affect daily life, talk to a trusted adult or school social worker.')}</p></article>`;
}

function communityEntry() {
  return `<section class="shell community-entry"><div class="connection-orbits" aria-hidden="true"><span>✦</span><span>♡</span><span>✦</span></div><div><span class="section-kicker">${t('一起成長','GROW TOGETHER')}</span><h2>${t('找到共同興趣，不必公開心事。','Find common ground. Keep feelings private.')}</h2><p>${t('自願加入同班學習伙伴配對，或看看匿名群體統計。兩者獨立選擇，沒有壓力排名。','Opt into class learning buddies or explore anonymous group statistics. Two separate choices, with no stress rankings.')}</p></div><button class="button primary" id="open-community">${t('同伴小天地','Buddy space')} →</button></section>`;
}

async function renderCommunity() {
  if(!session)return renderLogin();
  currentView='community';
  const version=++socialRenderVersion, userId=session.id;
  if(session.role!=='student') {
    app.innerHTML=`<section class="shell page-hero"><div><h1>${t('同伴小天地','Buddy space')}</h1><p>${t('此區只供學生本人選擇參與。家長可查看學習參與進度，但不能查看私人答案、配對或代學生加入。','Students choose whether to participate themselves. Parents can view learning participation, but cannot see private answers or buddy matches, or join on a student’s behalf.')}</p><button class="button primary" id="community-back">${t('返回進度','Back to progress')}</button></div></section>`;
    document.querySelector('#community-back').onclick=()=>navigate('dashboard'); translatePage(); return;
  }
  app.innerHTML=`<section class="shell page-hero"><h1>${t('載入同伴小天地⋯','Loading buddy space…')}</h1></section>`;
  let data;
  try {data=await api('/api/community');}
  catch(error){if(currentView==='community'&&version===socialRenderVersion)app.innerHTML=`<section class="shell chart-card"><p role="alert">${t('暫時未能載入，請返回進度頁後再試。','Could not load. Please return to your progress page and try again.')}</p></section>`;return;}
  if(currentView!=='community'||version!==socialRenderVersion||session?.id!==userId)return;
  const p=data.profile;
  app.innerHTML=`<section class="shell wellbeing-hero community-hero"><div><span class="section-kicker">GROW TOGETHER</span><h1>${t('不同的我們，<br>一起成長。','Different people.<br>Shared possibilities.')}</h1><p>${t('你不需要跟別人一樣，才值得被理解。從一個共同興趣，開始一段友善的交流。','You do not need to be like anyone else to deserve understanding. Start a friendly connection through a shared interest.')}</p><div class="wellness-tags"><span>♡ ${t('自願參與','Optional')}</span><span>◈ ${t('只限同班','Your class only')}</span><span>∞ ${t('雙方同意','Mutual choice')}</span></div></div><img src="wellbeing.svg" alt="${t('一起照顧身心與關係','Caring for wellbeing and relationships together')}"/></section>
  <section class="shell community-layout">${comparisonCard(data.stats)}<article class="connection-card"><span class="section-kicker">${t('我的分享選擇','MY SHARING CHOICES')}</span><h2>${t('由你決定分享多少','You decide what to share')}</h2><p>${t('私人自評不會用來尋找同伴。只分享你在下方選取的興趣和學習方式。','Private check-ins are never used to find buddies. Share only the interests and learning approach you select below.')}</p>
  <p class="alias-chip">${t('你的同伴代號','Your buddy alias')}: <b>${escapeHTML(data.alias)}</b></p><form id="buddy-form"><fieldset class="interest-options"><legend>${t('選1–4項興趣','Choose 1–4 interests')}</legend>${Object.keys(socialInterests).map(k=>`<label><input type="checkbox" name="interest" value="${k}" ${p.interests.includes(k)?'checked':''}><span>${interestLabel(k)}</span></label>`).join('')}</fieldset>
  <label class="learning-label" for="buddy-learning">${t('想怎樣一起學習？（可不選）','How would you like to learn together? (optional)')}</label><select id="buddy-learning"><option value="">${t('暫不分享','Keep private')}</option>${Object.keys(socialLearning).map(k=>`<option value="${k}" ${p.learning===k?'selected':''}>${learningLabel(k)}</option>`).join('')}</select>
  <label class="social-consent"><input id="buddy-enabled" type="checkbox" ${p.enabled?'checked':''}><span>${t('我願意讓已加入的同班學生透過代號、共同興趣及相同學習方式找到我，並收發伙伴邀請。','I agree to be discoverable to participating classmates by alias, shared interests and learning approach, and to send or receive buddy invitations.')}</span></label>
  <small>${t('預設不參與。取消勾選並儲存，會隱藏個人檔案並移除邀請及伙伴關係（封鎖設定保留）。不分享姓名、登入名稱或自評答案。','Off by default. Uncheck and save to hide your profile and remove invitations and buddy links (blocks remain). Your name, login name and check-in answers are not shared.')}</small><button class="button primary" type="submit">${t('儲存分享選擇','Save sharing choices')}</button></form>
  <div class="aggregate-settings"><h3>${t('匿名統計：另外選擇','Group statistics: a separate choice')}</h3><p>${t('每次儲存壓力自評前，可自願分享第一題供群體統計。預設不分享，不會自動加入舊答案。','Before saving a stress check-in, you may contribute its first answer to group statistics. Sharing is off by default; past answers are not added automatically.')}</p><button class="button ghost" id="withdraw-stats" ${!data.has_shares?'disabled':''}>${t('撤回全部統計分享','Withdraw all contributions')}</button><small>${t('撤回不會刪除私人記錄；統計會重新計算。','Withdrawal keeps your private records and recalculates the statistics.')}</small></div></article></section>
  <section class="shell buddy-section"><span class="section-kicker">${t('同班學習伙伴','CLASS LEARNING BUDDIES')}</span><h2>${t('由共同興趣開始','Start with something in common')}</h2><p>${t('這是活動伙伴建議，不是人格相容度測試。不同偏好的同學也可以成為好朋友。','These are activity-buddy suggestions, not personality compatibility scores. People with different preferences can also become good friends.')}</p><p id="community-status" role="status"></p><div class="buddy-grid">${data.matches.length?data.matches.map(m=>buddyCard(m)).join(''):`<article class="connection-card"><h3>${p.enabled?t('暫未找到共同興趣的同伴','No shared-interest suggestions yet'):t('你目前未加入配對','You are not discoverable')}</h3><p>${p.enabled?t('等同班同學自願加入。平台不會建立虛構同學或假的配對。','Wait for classmates to opt in. The platform does not invent students or matches.'):t('想參加時，選好興趣並儲存上方分享選擇。你仍然可以使用所有學習活動。','Choose interests and save your sharing choices whenever you want to join. All learning activities remain available without joining.')}</p></article>`}</div>
  ${data.blocked.length?`<details class="source-notes"><summary>${t('已封鎖的代號','Blocked aliases')}</summary>${data.blocked.map(id=>`<p>Explorer ${String(id).padStart(3,'0')} <button class="text-link" data-buddy="${id}" data-action="unblock">${t('解除封鎖','Unblock')}</button></p>`).join('')}</details>`:''}
  <div class="reflection-note">${t('原型目前沒有私訊、公開動態或交換聯絡資料功能。可在老師安排的課堂活動中使用伙伴代號；遇到不舒服的互動，先停止並告訴可信任的成人。正式供學生使用前，學校需審核同意、資料保留及保障學生的流程。','This prototype has no direct messages, public feed or contact-detail exchange. Use buddy aliases in teacher-facilitated class activities; stop and tell a trusted adult if an interaction feels uncomfortable. Before real student use, the school must review consent, retention and safeguarding arrangements.')}</div>${supportBox()}</section>`;
  document.querySelector('#buddy-form').onsubmit=async e=>{
    e.preventDefault();const interests=[...app.querySelectorAll('[name="interest"]:checked')].map(x=>x.value),enabled=document.querySelector('#buddy-enabled').checked;
    if(interests.length>4||(enabled&&!interests.length)){announceSocial(t('請選1–4項興趣。','Please choose 1–4 interests.'));return;}
    await socialAction('/api/community/profile',{enabled,interests,learning:document.querySelector('#buddy-learning').value},t('分享選擇已儲存。','Sharing choices saved.'));
  };
  document.querySelector('#withdraw-stats').onclick=()=>socialAction('/api/community/withdraw',{},t('已撤回全部統計分享；私人記錄保留。','All contributions withdrawn; private records kept.'));
  app.querySelectorAll('[data-buddy]').forEach(b=>b.onclick=()=>socialAction('/api/community/request',{target:Number(b.dataset.buddy),action:b.dataset.action},t('伙伴選擇已更新。','Buddy choice updated.')));
  translatePage();
}
function announceSocial(message){const el=document.querySelector('#community-status');if(el){el.textContent=message;el.scrollIntoView({block:'nearest'});}}
async function socialAction(path,payload,message){
  const userId=session?.id;
  const buttons=[...app.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{await api(path,payload);if(currentView!=='community'||session?.id!==userId)return;await renderCommunity();announceSocial(message);}
  catch(_){buttons.forEach(b=>b.disabled=false);announceSocial(t('未能儲存，請重新整理後再試。','Could not save. Please refresh and try again.'));}
}
function buddyCard(m){
  const labels={suggested:t('共同興趣','Shared interests'),incoming:t('收到邀請','Invitation received'),outgoing:t('等待對方同意','Awaiting their choice'),accepted:t('雙方已同意','Both agreed')};
  const button=(action,zh,en)=>`<button class="button ${action==='invite'||action==='accept'?'primary':'ghost'}" data-buddy="${m.id}" data-action="${action}">${t(zh,en)}</button>`;
  return `<article class="connection-card buddy-card"><div class="buddy-avatar" aria-hidden="true">✦</div><span class="section-kicker">${labels[m.status]}</span><h3>${escapeHTML(m.alias)}</h3><div class="wellness-tags">${m.common.map(k=>`<span>${interestLabel(k)}</span>`).join('')}${m.learning?`<span>${learningLabel(m.learning)}</span>`:''}</div><p>${m.status==='accepted'?t('可請老師安排一起完成一個小任務。','Ask your teacher to help arrange a small shared activity.'):t('可以邀請，也可以不參與；沒有誰被排得更好。','You can invite or pass. Nobody is ranked as a better person.')}</p><div class="buddy-actions">${m.status==='suggested'?button('invite','邀請做伙伴','Invite buddy'):m.status==='incoming'?button('accept','接受','Accept')+button('decline','婉拒','Decline'):button('remove',m.status==='outgoing'?'取消邀請':'移除伙伴',m.status==='outgoing'?'Cancel invite':'Remove buddy')}${button('block','封鎖','Block')}</div></article>`;
}

const socialNavigate=navigate;
navigate=function(view){if(view==='community'){renderCommunity();window.scrollTo(0,0);return;}return socialNavigate(view);};
const socialRefreshAccount=refreshAccount;
refreshAccount=async function(){const previousId=session?.id;await socialRefreshAccount();if(previousId!==session?.id&&currentView==='community')renderDashboard();};
const socialDashboard=renderDashboard;
renderDashboard=function(){socialDashboard();if(currentView==='dashboard'){app.insertAdjacentHTML('beforeend',communityEntry());document.querySelector('#open-community').onclick=()=>navigate('community');}};
const socialWellbeing=renderWellbeing;
renderWellbeing=async function(){await socialWellbeing();if(currentView==='wellbeing'){app.insertAdjacentHTML('beforeend',communityEntry());document.querySelector('#open-community').onclick=()=>navigate('community');}};
const socialResults=renderActivityResults;
renderActivityResults=function(){
  socialResults();
  if(session?.role!=='student')return;
  if(activityDraft.id==='stress'){
    if(!activityDraft.saved&&activityDraft.answers[0]>=0)document.querySelector('.assessment-controls').insertAdjacentHTML('beforebegin',`<label class="social-consent contribution-consent"><input type="checkbox" id="share-aggregate"><span>${t('自願選項：把本次第一題（功課或其他要求難以應付）的答案加入下月群體統計。不分享其他答案；不會顯示我的姓名，最少20人且兩組各5人才顯示比例。可隨時在同伴小天地撤回。','Optional: contribute only this check-in’s first answer (schoolwork or other demands felt difficult to manage) to next month’s group statistics. No other answers or names are shared. Percentages require 20 respondents and 5 in each group. Withdraw anytime in Buddy space.')}</span></label>`);
    app.querySelector('.assessment-results').insertAdjacentHTML('beforeend','<div id="result-comparison"></div>');
    const target=document.querySelector('#result-comparison');
    api('/api/community').then(data=>{if(target.isConnected&&session?.role==='student')target.innerHTML=comparisonCard(data.stats);}).catch(()=>{if(target.isConnected)target.textContent=t('群體統計暫時未能載入。','Group statistics are temporarily unavailable.');});
  }
  app.insertAdjacentHTML('beforeend',communityEntry());document.querySelector('#open-community').onclick=()=>navigate('community');
};
