const stages = [
  { id: 1, range: "第1–40天", title: "情緒覺察", icon: "◉", color: "#12a6a5", soft: "#dcf6f1", desc: "以情緒詞、圖像及生活情境，認識自己的感受與身體訊號。", badge: "情緒觀察員" },
  { id: 2, range: "第41–80天", title: "調節與暫停", icon: "◷", color: "#2987c7", soft: "#e2f1fb", desc: "練習呼吸、暫停，並在回應前看見更多選擇。", badge: "冷靜導航員" },
  { id: 3, range: "第81–120天", title: "優勢與欣賞", icon: "✦", color: "#e2a93c", soft: "#fff4d9", desc: "從具體行動辨認努力、優勢，以及真誠欣賞別人的方法。", badge: "優勢發現者" },
  { id: 4, range: "第121–160天", title: "同理與溝通", icon: "∞", color: "#7d82d9", soft: "#ececfc", desc: "透過角色選擇，練習聆聽、表達和尊重不同觀點。", badge: "同理連結者" },
  { id: 5, range: "第161–200天", title: "合作與解難", icon: "⌘", color: "#e67f68", soft: "#fde9e4", desc: "完成家庭或同儕合作任務，比較不同解法與角色分工。", badge: "合作解難者" },
  { id: 6, range: "第201–240天", title: "目標與韌性", icon: "↗", color: "#2ca47e", soft: "#e2f5ee", desc: "設定小目標，面對挫折時修訂行動計劃，繼續前進。", badge: "韌性行動者" },
  { id: 7, range: "第241–280天", title: "習慣與回顧", icon: "◎", color: "#506d9b", soft: "#e8edf5", desc: "重溫有效策略，整理成長紀錄，設計自己的延續計劃。", badge: "成長導航員" }
];

const dimensions = [
  ["◉", "情緒覺察", "留意感受和身體訊號", "#12a6a5"],
  ["◷", "自我調節", "在反應前停一停", "#2987c7"],
  ["✦", "優勢運用", "從行動找出自己的力量", "#e2a93c"],
  ["∞", "同理溝通", "聆聽並表達真正需要", "#7d82d9"],
  ["⌘", "合作解難", "與別人找出可行方案", "#e67f68"],
  ["↗", "韌性行動", "遇到困難時調整方法", "#2ca47e"]
];

const hiddenBadges = ["溫暖聆聽者", "穩定前行者", "團隊推動者", "勇敢嘗試者"];
const state = { completed: false, selections: [], mood: null };
let language = localStorage.getItem("qts-language") || "zh";
let session = null;
let currentView = "home";
let lessonStep = 0;
const app = document.querySelector("#app");

function saveState() { return api('/api/complete', {day: 1, mood: state.mood, selections: state.selections}); }
function cloneTemplate(id) { return document.querySelector(id).content.cloneNode(true); }

const english = {
  "QTS 成長羅盤": "QTS Growth Compass", "成長旅程": "Growth Journey", "我的羅盤": "My Compass", "成就圖鑑": "Achievements",
  "首頁": "Home", "旅程": "Journey", "羅盤": "Compass", "成就": "Awards",
  "每日 8–12 分鐘 · 280天成長旅程": "8–12 minutes a day · A 280-day growth journey",
  "每天認識自己": "Understand yourself", "多一點。": "a little more each day.",
  "透過生活故事、互動遊戲、行動任務和個人反思，逐步建立情緒覺察、同理溝通與面對困難的能力。": "Build emotional awareness, empathetic communication and resilience through everyday stories, interactive games, action tasks and reflection.",
  "開始今天的任務": "Start today's mission", "查看完整旅程": "View the full journey",
  "這是成長反思，不是成績或心理診斷。個人答案只保存在這部裝置。": "This is a growth reflection—not a grade or diagnosis. Personal answers stay on this device.",
  "目前旅程": "Current journey", "情緒覺察": "Emotional awareness", "今日發現": "Today's discovery", "身體會先說話": "The body speaks first",
  "成長能量": "Growth energy", "新的情緒詞卡": "New emotion card", "即將解鎖": "Unlock next", "情緒觀察員": "Emotion Observer",
  "今日成長任務": "Today's growth mission", "第 1 / 280 天": "Day 1 / 280", "階段一 · 情緒覺察": "Stage 1 · Emotional awareness",
  "開始第一天": "Start Day 1", "最終成果": "Final outcome", "製作你的個人成長羅盤": "Create your personal Growth Compass", "把280天中真正有效的策略整理成下一個行動計劃。": "Turn the strategies that truly worked across 280 days into your next action plan.",
  "我現在到底是甚麼感受？": "What am I feeling right now?", "從身體訊號和生活情境出發，練習找出較準確的情緒詞。": "Use body signals and everyday situations to find more accurate emotion words.",
  "◷ 約 9 分鐘": "◷ About 9 minutes", "▦ 2 個互動遊戲": "▦ 2 interactive games", "◇ 1 個生活任務": "◇ 1 real-life mission",
  "七個階段，建立自己的成長羅盤": "Seven stages to build your Growth Compass", "查看280天地圖 →": "View the 280-day map →",
  "不是答題拿分，": "This is not about scoring points—", "而是每天多一個選擇。": "it is about gaining one more choice each day.",
  "每一天都以一個真實生活情境開始。你可以閱讀、選擇、嘗試，再記錄甚麼方法真正適合自己。": "Every day begins with a real-life situation. Read, choose, try and record which strategies truly work for you.",
  "閱讀情境": "Read a situation", "從校園、家庭和朋友間的故事出發": "Begin with stories from school, home and friendships",
  "互動選擇": "Interactive choices", "比較不同回應可能帶來的結果": "Compare the possible results of different responses",
  "生活行動": "Real-life action", "把一個小策略帶回真實生活": "Bring one small strategy into daily life",
  "成長記錄": "Growth record", "累積屬於自己的策略和成長證據": "Collect your own strategies and evidence of growth",
  "你的成長旅程": "Your growth journey", "七個階段，由認識感受開始，逐步學習溝通、合作、面對挫折和建立習慣。": "Seven stages that begin with understanding feelings, then develop communication, teamwork, resilience and healthy habits.",
  "整體進度": "Overall progress", "天已完成": "days completed", "可以開始": "Ready to begin", "完成前一階段後解鎖": "Unlock after completing the previous stage", "已完成": "completed",
  "我的成長羅盤": "My Growth Compass", "它顯示你目前較常使用的策略，不是分數，也不會把你固定成某一種人。": "It shows the strategies you currently use most often. It is not a score and does not define who you are.",
  "剛起步的探索者": "Beginning Explorer", "完成更多生活任務，讓羅盤慢慢顯示你的方向。": "Complete more real-life missions to reveal the directions of your compass.",
  "完成更多任務後，各個成長方向會逐漸展開。": "Each growth direction will expand as you complete more missions.",
  "你正在練習觀察自己": "You are learning to observe yourself", "你剛開始留意情緒與身體訊號之間的關係。下一步，可以試着用更準確的詞描述當刻感受。": "You are beginning to notice the link between emotions and body signals. Next, try using more accurate words for what you feel.",
  "停一停": "Pause", "先留意身體發生甚麼事": "Notice what is happening in your body", "找一個詞": "Find a word", "選擇最接近當刻感受的情緒詞": "Choose the emotion word that fits best", "說出原因": "Name the reason", "嘗試把感受與事件連起來": "Connect the feeling to what happened",
  "每項成就代表你曾經練習過的策略與行動，不是與同學比較的排名。": "Each achievement represents a strategy or action you practised—not a ranking against classmates.",
  "尚未發現": "Not discovered yet", "由不同成長方向的組合解鎖。": "Unlock through a combination of growth directions.",
  "← 返回首頁": "← Back to home", "步驟 1 / 5": "Step 1 / 5", "今日完成": "Completed today", "返回": "Back", "繼續": "Continue", "開始配對": "Start matching", "看看不同做法": "Explore different responses", "記錄今日心情": "Record today's mood", "完成今天": "Complete today", "查看我的羅盤": "View my compass", "回到首頁": "Back to home",
  "DAY 01 · 今日情境": "DAY 01 · TODAY'S SITUATION", "先閱讀小朗今天在課堂上遇到的事情。你不需要急着找「正確答案」，只需要留意故事中的線索。": "Read what happened to Siu Long in class today. Do not rush to find the ‘right answer’; simply notice the clues in the story.",
  "小朗在課堂上舉手回答問題，但答案不正確。幾位同學轉身望着他。他感到臉上很熱，心跳加快，之後整堂課都沒有再舉手。": "Siu Long raised his hand to answer a question in class, but his answer was incorrect. Several classmates turned to look at him. His face felt hot and his heart beat faster. He did not raise his hand again for the rest of the lesson.",
  "閱讀完成後，看看身體給了甚麼提示。": "After reading, look for the clues his body gave him.", "認識概念 · 身體訊號": "Learn the concept · Body signals",
  "身體有時會比語言更早說出感受。": "The body sometimes expresses a feeling before words do.", "臉熱、心跳快、想避開目光，可能與尷尬、緊張或害怕被取笑有關。同一件事情也可以同時帶來多種感受。": "A hot face, fast heartbeat or avoiding eye contact may relate to embarrassment, nervousness or fear of being laughed at. One situation can also bring several feelings at once.",
  "小提示": "A small tip", "我們不是要猜中小朗唯一的感受，而是要用故事中的線索解釋自己的判斷。": "We are not trying to guess Siu Long's one ‘correct’ feeling. We use clues from the story to explain our thinking.",
  "互動遊戲 1 · 情緒配對": "Interactive game 1 · Emotion matching", "小朗可能有甚麼感受？": "What might Siu Long be feeling?", "選擇最多兩項。只要你能找到故事證據，就值得考慮。": "Choose up to two. Any answer is worth considering if you can support it with evidence from the story.",
  "尷尬": "Embarrassed", "害怕": "Afraid", "生氣": "Angry", "失望": "Disappointed", "興奮": "Excited", "放鬆": "Relaxed",
  "沒有唯一答案。臉熱、心跳快和不再舉手，可能與尷尬或害怕被評價有關。": "There is no single answer. A hot face, fast heartbeat and not raising his hand again may relate to embarrassment or fear of being judged.",
  "互動遊戲 2 · 如果你是小朗": "Interactive game 2 · If you were Siu Long", "你會怎樣照顧自己？": "How would you take care of yourself?", "選擇一個你願意嘗試的做法。點選後會看到它可能帶來的幫助。": "Choose one response you would be willing to try. Select it to see how it might help.",
  "以後不再回答問題": "Never answer another question", "深呼吸，提醒自己答錯也是學習": "Breathe deeply and remember mistakes are part of learning", "下課詢問老師答案": "Ask the teacher after class", "告訴朋友自己有點尷尬": "Tell a friend you feel embarrassed",
  "今日成長記錄": "Today's growth record", "現在的你，感覺如何？": "How do you feel right now?", "這不是測驗，只是留下一個當刻記錄。你可以隨時改變答案。": "This is not a test—just a record of this moment. You can change your answer at any time.",
  "今日行動": "Today's action", "今天找一個時刻停下來，記錄一個情緒、一個身體訊號，以及可能引起感受的事情。": "Pause once today and record one emotion, one body signal and the event that may have caused the feeling.",
  "你完成了第一步。": "You completed the first step.", "你已經開始練習從身體訊號辨認感受。成長不是一次答對，而是願意多觀察一次。": "You have begun using body signals to identify feelings. Growth is not answering correctly once—it is being willing to observe once more.",
  "獲得：情緒詞卡 × 1": "Reward: Emotion card × 1", "「尷尬」——當我們擔心別人怎樣看自己時，可能出現的感受。": "‘Embarrassed’—a feeling that may appear when we worry about how others see us."
};

const stageEnglish = [
  ["Days 1–40", "Emotional awareness", "Use emotion words, images and everyday situations to recognise feelings and body signals.", "Emotion Observer"],
  ["Days 41–80", "Regulation & pause", "Practise breathing, pausing and noticing more choices before responding.", "Calm Navigator"],
  ["Days 81–120", "Strengths & appreciation", "Recognise effort and strengths through specific actions, and learn to appreciate others sincerely.", "Strength Spotter"],
  ["Days 121–160", "Empathy & communication", "Practise listening, expressing yourself and respecting different views through role choices.", "Empathy Connector"],
  ["Days 161–200", "Teamwork & problem-solving", "Complete family or peer missions and compare different solutions and team roles.", "Team Problem-solver"],
  ["Days 201–240", "Goals & resilience", "Set small goals and revise action plans when challenges appear.", "Resilient Doer"],
  ["Days 241–280", "Habits & reflection", "Review useful strategies, organise growth records and design a plan to continue.", "Growth Navigator"]
];

function translated(value) { return language === "en" ? (english[value] || value) : value; }
const originalLabels = new WeakMap();
function translatePage() {
  document.documentElement.lang = language === "en" ? "en" : "zh-Hant";
  document.title = language === "en" ? "QTS Growth Compass" : "QTS 成長羅盤";
  document.querySelectorAll("#app, header, .mobile-nav").forEach(root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      if (!originalLabels.has(node)) originalLabels.set(node, node.nodeValue);
      const raw = originalLabels.get(node); const clean = raw.trim();
      if (clean && english[clean]) node.nodeValue = raw.replace(clean, translated(clean));
    });
  });
  document.querySelector("#language-toggle").textContent = language === "en" ? "EN / 中" : "中 / EN";
  [
    ['.brand', '回到首頁', 'Return home'],
    ['#language-toggle', '切換至英文', 'Switch to Traditional Chinese'],
    ['.desktop-nav', '主要導覽', 'Main navigation'],
    ['.mobile-nav', '流動版導覽', 'Mobile navigation'],
    ['.hero-visual', '學生成長羅盤預覽', 'Student growth compass preview']
  ].forEach(([selector,zh,en])=>document.querySelector(selector)?.setAttribute('aria-label',language==='en'?en:zh));
}

function stageCopy(stage) {
  if (language === "zh") return stage;
  const copy = stageEnglish[stage.id - 1];
  return { ...stage, range: copy[0], title: copy[1], desc: copy[2], badge: copy[3] };
}

function renderHome() {
  currentView = "home";
  app.replaceChildren(cloneTemplate("#home-template"));
  const grid = document.querySelector("#home-stage-grid");
  stages.map(stageCopy).forEach((stage, index) => {
    const card = document.createElement("article");
    card.className = `stage-card ${index > 0 ? "locked" : ""} ${index === 6 ? "featured" : ""}`;
    card.style.setProperty("--stage-color", stage.color);
    card.style.setProperty("--stage-soft", stage.soft);
    card.innerHTML = `<div><div class="stage-icon">${stage.icon}</div><small>${stage.range}</small><h3>${stage.title}</h3><p>${stage.desc}</p></div>${index === 6 ? `<div><span class="stage-pill teal">最終成果</span><h3>製作你的個人成長羅盤</h3><p>把280天中真正有效的策略整理成下一個行動計劃。</p></div>` : ""}`;
    grid.append(card);
  });
  bindPageActions();
  translatePage();
}

function renderJourney() {
  currentView = "journey";
  app.replaceChildren(cloneTemplate("#journey-template"));
  const completed = state.completed ? 1 : 0;
  document.querySelector("#days-completed").textContent = completed;
  document.querySelector("#overall-percent").textContent = `${Math.round(completed / 280 * 100)}%`;
  document.querySelector("#overall-bar").style.width = `${Math.max(completed / 280 * 100, completed ? 1.5 : 0)}%`;
  const list = document.querySelector("#journey-list");
  stages.map(stageCopy).forEach((stage, index) => {
    const row = document.createElement("article");
    row.className = `journey-row ${index === 0 ? "active" : ""}`;
    row.style.setProperty("--stage-color", stage.color);
    row.style.setProperty("--stage-soft", stage.soft);
    const stageLabel = language === "en" ? `Stage ${stage.id} · ${stage.range}` : `階段 ${stage.id} · ${stage.range}`;
    const status = index === 0 ? (state.completed ? (language === "en" ? "1 / 40 completed" : "1 / 40 已完成") : translated("可以開始")) : translated("完成前一階段後解鎖");
    row.innerHTML = `<div class="stage-icon">${stage.icon}</div><div><span class="days">${stageLabel}</span><h3>${stage.title}</h3><p>${stage.desc}</p></div><div class="status">${status}</div><button class="open-stage" ${index === 0 ? "data-start-day" : "disabled"}>${index === 0 ? "→" : "·"}</button>`;
    list.append(row);
  });
  bindPageActions();
  translatePage();
}

function renderProfile() {
  currentView = "profile";
  app.replaceChildren(cloneTemplate("#profile-template"));
  const grid = document.querySelector("#dimension-grid");
  const dimensionEnglish = [
    ["◉", "Emotional awareness", "Notice feelings and body signals", "#12a6a5"], ["◷", "Self-regulation", "Pause before reacting", "#2987c7"],
    ["✦", "Using strengths", "Find your strengths through action", "#e2a93c"], ["∞", "Empathetic communication", "Listen and express real needs", "#7d82d9"],
    ["⌘", "Collaborative problem-solving", "Find workable solutions with others", "#e67f68"], ["↗", "Resilient action", "Adjust your approach when challenges appear", "#2ca47e"]
  ];
  (language === "en" ? dimensionEnglish : dimensions).forEach((item, i) => {
    const level = i === 0 && state.completed ? 2.5 : 0;
    const card = document.createElement("article");
    card.className = "dimension-card";
    card.innerHTML = `<span>${item[0]}</span><h3>${item[1]}</h3><p>${item[2]}</p><div class="mini-progress" style="--color:${item[3]};--level:${level}%"><b></b></div>`;
    grid.append(card);
  });
  bindPageActions();
  translatePage();
}

function renderGallery() {
  currentView = "gallery";
  app.replaceChildren(cloneTemplate("#gallery-template"));
  const unlocked = state.completed ? 1 : 0;
  document.querySelector("#unlocked-count").textContent = unlocked;
  const grid = document.querySelector("#badge-grid");
  const badgeItems = [...stages.map(stageCopy).map(s => ({ ...s, hidden: false })), ...hiddenBadges.map((title, i) => ({ title, icon: "", color: ["#7d82d9", "#2ca47e", "#e2a93c", "#2987c7"][i], soft: "#edf1f5", hidden: true }))];
  badgeItems.forEach((badge, i) => {
    const unlockedBadge = i === 0 && state.completed;
    const card = document.createElement("article");
    card.className = `badge-card ${unlockedBadge ? "" : "locked"}`;
    card.style.setProperty("--color", badge.color);
    card.style.setProperty("--soft", badge.soft);
    card.innerHTML = `<div class="badge-icon">${unlockedBadge ? badge.icon : ""}</div><h3>${unlockedBadge ? authCopy("起步觀察員", "First-step Observer") : translated("尚未發現")}</h3><p>${unlockedBadge ? authCopy("完成第一個情緒覺察任務。", "Completed your first emotional awareness mission.") : badge.hidden ? translated("由不同成長方向的組合解鎖。") : authCopy(`完成「${badge.title}」階段後解鎖。`, `Unlock after completing ${badge.title}.`)}</p>`;
    grid.append(card);
  });
  bindPageActions();
  translatePage();
}

const lessonScreens = [
  () => `<article class="lesson-card"><span class="lesson-tag">DAY 01 · 今日情境</span><h1>我現在到底是甚麼感受？</h1><p>先閱讀小朗今天在課堂上遇到的事情。你不需要急着找「正確答案」，只需要留意故事中的線索。</p><div class="story-box"><p>小朗在課堂上舉手回答問題，但答案不正確。幾位同學轉身望着他。他感到臉上很熱，心跳加快，之後整堂課都沒有再舉手。</p></div><div class="lesson-footer"><small>閱讀完成後，看看身體給了甚麼提示。</small><button class="button primary" data-next>繼續 <span>→</span></button></div></article>`,
  () => `<article class="lesson-card"><span class="lesson-tag">認識概念 · 身體訊號</span><h2>身體有時會比語言更早說出感受。</h2><p>臉熱、心跳快、想避開目光，可能與尷尬、緊張或害怕被取笑有關。同一件事情也可以同時帶來多種感受。</p><div class="story-box"><b>小提示</b><p>我們不是要猜中小朗唯一的感受，而是要用故事中的線索解釋自己的判斷。</p></div><div class="lesson-footer"><button class="button ghost" data-prev>返回</button><button class="button primary" data-next>開始配對 <span>→</span></button></div></article>`,
  () => `<article class="lesson-card"><span class="lesson-tag">互動遊戲 1 · 情緒配對</span><h2>小朗可能有甚麼感受？</h2><p>選擇最多兩項。只要你能找到故事證據，就值得考慮。</p><div class="choice-grid" data-choice-limit="2">${["尷尬", "害怕", "生氣", "失望", "興奮", "放鬆"].map(x => `<button class="choice">${x}</button>`).join("")}</div><div class="lesson-feedback" hidden>沒有唯一答案。臉熱、心跳快和不再舉手，可能與尷尬或害怕被評價有關。</div><div class="lesson-footer"><button class="button ghost" data-prev>返回</button><button class="button primary" data-next disabled>看看不同做法 <span>→</span></button></div></article>`,
  () => `<article class="lesson-card"><span class="lesson-tag">互動遊戲 2 · 如果你是小朗</span><h2>你會怎樣照顧自己？</h2><p>選擇一個你願意嘗試的做法。點選後會看到它可能帶來的幫助。</p><div class="choice-grid single-choice">${["以後不再回答問題", "深呼吸，提醒自己答錯也是學習", "下課詢問老師答案", "告訴朋友自己有點尷尬"].map(x => `<button class="choice">${x}</button>`).join("")}</div><div class="lesson-feedback" hidden></div><div class="lesson-footer"><button class="button ghost" data-prev>返回</button><button class="button primary" data-next disabled>記錄今日心情 <span>→</span></button></div></article>`,
  () => `<article class="lesson-card centered"><span class="lesson-tag">今日成長記錄</span><h2>現在的你，感覺如何？</h2><p>這不是測驗，只是留下一個當刻記錄。你可以隨時改變答案。</p><div class="emotion-scale">${["😟", "😕", "😐", "🙂", "😊"].map((x, i) => `<button data-mood="${i}">${x}</button>`).join("")}</div><div class="story-box"><b>今日行動</b><p>今天找一個時刻停下來，記錄一個情緒、一個身體訊號，以及可能引起感受的事情。</p></div><div class="lesson-footer"><button class="button ghost" data-prev>返回</button><button class="button primary" data-complete disabled>完成今天 <span>✓</span></button></div></article>`,
  () => `<article class="lesson-card centered"><div class="completion-burst">✦</div><span class="lesson-tag">DAY 01 COMPLETED</span><h1>你完成了第一步。</h1><p>你已經開始練習從身體訊號辨認感受。成長不是一次答對，而是願意多觀察一次。</p><div class="lesson-feedback"><b>獲得：情緒詞卡 × 1</b><br />「尷尬」——當我們擔心別人怎樣看自己時，可能出現的感受。</div><div class="hero-actions" style="justify-content:center"><button class="button primary" data-nav="profile">查看我的羅盤 <span>→</span></button><button class="button ghost" data-nav="home">回到首頁</button></div></article>`
];

function renderLesson(step = 0) {
  currentView = "lesson";
  lessonStep = step;
  app.replaceChildren(cloneTemplate("#lesson-template"));
  document.querySelector("#lesson-stage").innerHTML = lessonScreens[step]();
  const progress = Math.min((step + 1) / 5 * 100, 100);
  document.querySelector("#lesson-progress-bar").style.width = `${progress}%`;
  document.querySelector("#lesson-step-label").textContent = step < 5 ? authCopy(`步驟 ${step + 1} / 5`, `Step ${step + 1} / 5`) : translated("今日完成");
  bindPageActions();
  bindLessonInteractions();
  translatePage();
}

function bindLessonInteractions() {
  document.querySelectorAll(".choice-grid:not(.single-choice) .choice").forEach(btn => {
    btn.addEventListener("click", () => {
      btn.classList.toggle("selected");
      const selected = [...document.querySelectorAll(".choice.selected")];
      if (selected.length > 2) selected[0].classList.remove("selected");
      const current = [...document.querySelectorAll(".choice.selected")];
      document.querySelector(".lesson-feedback").hidden = current.length === 0;
      document.querySelector("[data-next]").disabled = current.length === 0;
      state.selections = current.map(x => [...document.querySelectorAll('.choice')].indexOf(x));
    });
  });
  document.querySelectorAll(".single-choice .choice").forEach((btn, index) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".single-choice .choice").forEach(x => x.classList.remove("selected"));
      btn.classList.add("selected");
      const feedbacks = [
        "避開可以短暫減少不舒服，但亦可能令你錯過下一次嘗試和學習的機會。",
        "深呼吸和重新理解『答錯』，可以幫助身體慢慢平靜，再決定下一步。",
        "主動詢問可以把尷尬轉化成一個找答案的行動。",
        "向信任的人說出感受，可以減少一個人承受的壓力。"
      ];
      const feedbacksEn = [
        "Avoiding the situation may reduce discomfort briefly, but it can also remove the next chance to try and learn.",
        "Deep breathing and reframing a mistake can help the body settle before you choose your next step.",
        "Asking a question can turn embarrassment into an action that helps you learn.",
        "Sharing a feeling with someone you trust can reduce the pressure of carrying it alone."
      ];
      const feedback = document.querySelector(".lesson-feedback");
      feedback.textContent = language === "en" ? feedbacksEn[index] : feedbacks[index]; feedback.hidden = false;
      document.querySelector("[data-next]").disabled = false;
    });
  });
  document.querySelectorAll("[data-mood]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-mood]").forEach(x => x.classList.remove("selected"));
    btn.classList.add("selected");
    state.mood = Number(btn.dataset.mood);
    document.querySelector("[data-complete]").disabled = false;
  }));
  document.querySelector("[data-complete]")?.addEventListener("click", completeLesson);
}

function authCopy(zh, en) { return language === "en" ? en : zh; }

function renderLogin() {
  currentView = "login";
  app.innerHTML = `
    <section class="auth-shell shell">
      <div class="auth-story">
        <span class="section-kicker">FAMILY GROWTH SPACE</span>
        <h1>${authCopy("一段旅程，兩種陪伴方式。", "One journey, two ways to support growth.")}</h1>
        <p>${authCopy("學生可以繼續每天的成長任務；家長則可以了解孩子的參與進度、近期練習方向和可在家中延伸的活動。", "Students can continue their daily missions. Parents can follow participation, recent learning themes and simple activities to try at home.")}</p>
        <div class="auth-benefits">
          <div><span>01</span><p><b>${authCopy("學生自主", "Student agency")}</b><small>${authCopy("個人反思內容預設只供學生查看", "Private reflections remain visible only to the student by default")}</small></p></div>
          <div><span>02</span><p><b>${authCopy("家長陪伴", "Parent support")}</b><small>${authCopy("家長看到進度和主題，不會看到敏感的逐題答案", "Parents see progress and themes—not sensitive answer-by-answer reflections")}</small></p></div>
          <div><span>03</span><p><b>${authCopy("正向記錄", "Positive records")}</b><small>${authCopy("重視練習、持續和成長證據，而非排名", "Focus on practice, consistency and evidence of growth—not ranking")}</small></p></div>
        </div>
      </div>
      <div class="auth-card">
        <div class="role-switch" role="tablist">
          <button class="active" data-role="student">${authCopy("學生登入", "Student sign in")}</button>
          <button data-role="parent">${authCopy("家長登入", "Parent sign in")}</button>
        </div>
        <div class="auth-heading"><span id="auth-icon">◇</span><div><h2 id="auth-title">${authCopy("歡迎回來", "Welcome back")}</h2><p id="auth-subtitle">${authCopy("登入後繼續你的成長旅程", "Sign in to continue your growth journey")}</p></div></div>
        <form id="login-form">
          <input type="hidden" id="login-role" value="student" />
          <label>${authCopy("學生編號", "Student ID")}<input id="login-id" autocomplete="username" placeholder="QTS-2401" value="QTS-2401" required /></label>
          <label>${authCopy("示範密碼", "Demo passcode")}<input id="login-code" type="password" autocomplete="current-password" placeholder="••••••" value="growth" required /></label>
          <label class="remember"><input type="checkbox" checked /> ${authCopy("在這部裝置保持登入", "Keep me signed in on this device")}</label>
          <button class="button primary full" type="submit">${authCopy("登入示範帳戶", "Sign in to demo account")} <span>→</span></button>
          <p class="demo-note">${authCopy("測試帳戶：QTS-2401／密碼 growth。這是本機原型，不會把資料傳送到伺服器。", "Demo account: QTS-2401 / passcode growth. This local prototype sends no data to a server.")}</p>
        </form>
      </div>
    </section>`;
  bindAuthActions();
  translatePage();
}

let bindAuthActions;
let renderDashboard;
let updateAccountUI;

function bindPageActions() {
  app.querySelectorAll("[data-nav]").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.nav)));
  document.querySelectorAll("[data-start-day]").forEach(btn => btn.addEventListener("click", () => renderLesson(0)));
  document.querySelector("[data-next]")?.addEventListener("click", () => renderLesson(Math.min(lessonStep + 1, 5)));
  document.querySelector("[data-prev]")?.addEventListener("click", () => renderLesson(Math.max(lessonStep - 1, 0)));
}

function navigate(view) {
  if (["profile", "gallery", "journey"].includes(view) && !session) return renderLogin();
  if (["profile", "gallery", "journey"].includes(view) && session?.role === 'parent') return renderDashboard();
  const routes = { home: renderHome, journey: renderJourney, profile: renderProfile, gallery: renderGallery, login: renderLogin, lesson: () => renderLesson(lessonStep), account: () => session ? renderDashboard() : renderLogin(), dashboard: renderDashboard };
  (routes[view] || renderHome)();
  window.scrollTo({ top: 0, behavior: "smooth" });
  app.focus({ preventScroll: true });
}

document.querySelectorAll("header [data-nav], .mobile-nav [data-nav]").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.nav)));
document.querySelector("#language-toggle").addEventListener("click", event => {
  language = language === "zh" ? "en" : "zh";
  localStorage.setItem("qts-language", language);
  const active = currentView;
  navigate(active);
});

// accounts.js restores the server session before the first render.
