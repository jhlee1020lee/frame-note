(() => {
  'use strict';

  const legacyKey = 'frame-study.quiz.v1';
  const savedInTab = new Map();
  let key = null;
  function selectProfile(name) {
    if (key) savedInTab.set(key, memory);
    key = name ? 'frame-study.profile.v1:' + name : null;
    memory = savedInTab.get(key) || {session:null, records:{}};
    usingMemory = false;
    storageNoticeShown = false;
  }
  function hasLegacy() {
    try { const data=JSON.parse(localStorage.getItem(legacyKey)); return Boolean(data && (data.session || Object.keys(data.records || {}).length)); }
    catch (_) { return false; }
  }
  function importLegacy() {
    if (!key || !hasLegacy() || read().session || Object.keys(read().records).length) return false;
    try {
      const raw=localStorage.getItem(legacyKey);
      localStorage.setItem(key,raw);
      localStorage.removeItem(legacyKey);
      return true;
    } catch (_) { return false; }
  }
  let memory = { session: null, records: {} };
  let usingMemory = false;
  let storageNoticeShown = false;
  let lookupSource, lookup;

  function questions() { return Array.isArray(window.FRAME_BANK?.questions) ? window.FRAME_BANK.questions : []; }
  function bank() {
    const source = questions();
    if (lookupSource !== source) {
      lookupSource = source;
      lookup = new Map(source.map(question => [String(question.id), question]));
    }
    return lookup;
  }
  function read() {
    if (!key || usingMemory) return memory;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return (memory = { session: null, records: {} });
      const saved = JSON.parse(raw);
      if (saved && typeof saved.records === 'object' && saved.records !== null && !Array.isArray(saved.records)) memory = saved;
    } catch (_) { usingMemory = true; }
    return memory;
  }
  function save(state, localChange=true) {
    if (!key) return;
    if (localChange) {
      state.sessionAt = Math.max(Date.now(), (state.sessionAt || 0)+1);
      if (state.session) state.session.slot = window.FrameProgress.slot(state.session);
    }
    memory = state;
    if (!usingMemory) {
      try { window.localStorage.setItem(key, JSON.stringify(state)); }
      catch (_) { usingMemory = true; }
    }
    if(localChange) window.FrameSync?.changed();
    if (usingMemory && !storageNoticeShown) {
      storageNoticeShown = true;
      window.FrameUI?.notify?.('이 기기에 임시 기록을 저장할 수 없습니다. 창을 닫기 전에 서버 저장 상태를 확인해 주세요.');
    }
  }
  function active(state = read()) {
    const s = state.session;
    return s && !s.finished && Array.isArray(s.ids) && s.ids.length && bank().has(String(s.ids[s.index])) ? s : null;
  }
  function getSessions() {
    return window.FrameProgress.available(read()).map(([slot, {session}]) => ({
      slot, title:session.title, position:session.index + 1, total:session.ids.length,
      questionId:session.ids[session.index], token:session.token
    }));
  }
  function getActive(slot) {
    const sessions = getSessions();
    return (slot ? sessions.find(s => s.slot === slot) : sessions[0]) || null;
  }
  function getRecords() {
    const entries = Object.entries(read().records).filter(([id, rec]) => bank().has(id) && rec && typeof rec.correct === 'boolean');
    return Object.fromEntries(entries.map(([id, rec]) => [id, {...rec}]));
  }
  function getStats() {
    const records = Object.values(getRecords());
    const done = records.length;
    const correct = records.filter(rec => rec.correct).length;
    return {done, correct, wrong:done - correct, accuracy:done ? Math.round(100 * correct / done) : 0};
  }
  const sym = {
    back:'<path d="m10 5-7 7 7 7M3 12h18"/>', next:'<path d="m14 5 7 7-7 7M21 12H3"/>',
    check:'<path d="m4.5 12 5 5L19.5 7"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
    link:'<path d="M13 4h7v7m0-7L10 14"/><path d="M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/>',
    book:'<path d="M12 6C8.5 3.5 5 4.5 2 5.5v13c3-1 6.5-2 10 .5 3.5-2.5 7-1.5 10-.5v-13c-3-1-6.5-2-10 .5Zm0 0v13"/>',
    chart:'<path d="M4 3v17h17M8 16v-4m5 4V7m5 9v-6"/>', retry:'<path d="M3 5v6h6M4 10a8 8 0 1 1 1 8"/>',
    list:'<path d="M8 6h12M8 12h12M8 18h12M3.5 6h.1M3.5 12h.1m-.1 6h.1"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>', flag:'<path d="M5 21V4c5-4 8 3 14-1v11c-6 4-9-3-14 1"/>'
  };
  function icon(name, size = 18) { return '<svg aria-hidden="true" focusable="false" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (sym[name] || '') + '</svg>'; }
  const esc = val => String(val ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const named = (q, text, part) => esc(window.FrameNames.annotate(q.work, text, q.id, part));
  const count = n => n.toLocaleString('ko-KR');
  const format = q => q.kind === 'choice' ? '객관식' : '서답형';
  const context = q => [q.week ? q.week + '주차' : '', q.work || '', q.episode ? q.episode + '회' : ''].filter(Boolean).map(esc).join('<i aria-hidden="true"></i>');
  const hasGrade = entry => typeof entry?.grade === 'boolean';
  const home = () => window.FrameUI.home();
  const button = (text, action, variant = 'secondary', extra = '') => '<button type="button" class="fq-btn fq-' + variant + '" data-fq="' + action + '" ' + extra + '>' + text + '</button>';
  function mount(title, tab) {
    const target = window.FrameUI.mount(title, tab);
    if (!target) throw Error('학습 화면을 열 수 없습니다.');
    target.replaceChildren();
    const view = document.createElement('div');
    view.className = 'fq-page';
    target.append(view);
    return view;
  }
  function bind(view, actions) {
    view.addEventListener('click', event => {
      const trigger = event.target.closest('button[data-fq]');
      if (trigger && view.contains(trigger) && !trigger.disabled) actions[trigger.dataset.fq]?.(trigger);
    });
  }
  function moveFocus(view, selector) {
    const target = view.querySelector(selector);
    if (target) target.focus({preventScroll:true});
  }
  function source(url, label) {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) return '';
      return '<a class="fq-source" href="' + esc(parsed.href) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + icon('link', 14) + '</a>';
    } catch (_) { return ''; }
  }
  function sources(q) {
    return '<div class="fq-sources">' + source(q.url,'근거 자료') + (q.moreUrl && q.moreUrl !== q.url ? source(q.moreUrl,'추가 자료') : '') + '</div>';
  }
  function start(ids, title = '문제 풀기') {
    const valid = Array.from(new Set(Array.from(ids || [], id => bank().get(String(id))?.id).filter(id => id != null)));
    if (!valid.length) { window.FrameUI.notify?.('풀 수 있는 문제가 없습니다.'); return false; }
    const state = read();
    const session = {token:Date.now().toString(36) + Math.random().toString(36).slice(2, 9), title:String(title || '문제 풀기'), ids:valid, index:0, entries:{}, finished:false};
    window.FrameProgress.activate(state, session);
    save(state);
    renderQuestion();
    return true;
  }
  function resume(slot) {
    const state = read();
    const saved = window.FrameProgress.available(state);
    const selected = slot ? saved.find(([id]) => id === slot) : saved[0];
    if (!selected) { home(); return; }
    const session = selected[1].session;
    if (state.session?.token !== session.token) {
      window.FrameProgress.activate(state, session);
      save(state);
    }
    renderQuestion('question');
  }
  function answerBody(q, entry) {
    if (q.kind === 'choice') {
      return '<fieldset class="fq-options"' + (entry.revealed ? ' disabled' : '') + '><legend class="fq-visually-hidden">보기 선택</legend>' + q.options.map((text, i) => {
        const selected = entry.pick === i;
        const showCorrect = entry.revealed && q.correct === i;
        const showWrong = entry.revealed && selected && !showCorrect;
        const mark = showCorrect ? '<span class="fq-opt-mark">' + icon('check', 16) + '정답</span>' : showWrong ? '<span class="fq-opt-mark">' + icon('close', 15) + '내 선택</span>' : '';
        const clean = String(text).replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '');
        const cls = (selected ? ' fq-selected' : '') + (showCorrect ? ' fq-opt-correct' : '') + (showWrong ? ' fq-opt-wrong' : '');
        return '<label class="fq-option' + cls + '"><input type="radio" name="fq-option" value="' + i + '"' + (selected ? ' checked' : '') + '><span class="fq-option-no" aria-hidden="true">' + (i + 1) + '</span><span class="fq-option-text">' + named(q, clean, 'option') + '</span>' + mark + '</label>';
      }).join('') + '</fieldset>';
    }
    if (entry.revealed) return '<div class="fq-own"><span>내 답</span><p>' + (entry.text?.trim() ? esc(entry.text) : '작성한 답이 없습니다.') + '</p></div>';
    return '<label class="fq-input-label" for="fq-written">내 답</label><textarea class="fq-written" id="fq-written" rows="4" maxlength="1200" aria-describedby="fq-grading-note" placeholder="기억나는 장면이나 답을 적어 보세요.">' + esc(entry.text || '') + '</textarea><p class="fq-note" id="fq-grading-note">의미 채점이 필요하면 문항과 작성한 답을 OpenAI로 보냅니다.</p>';
  }
  function studyExplanation(q, feedback = '') {
    const {before, scene, after, why, cue, contextLabel = '장면 떠올리기'} = q.study;
    const position = cue ? '<small class="fq-scene-cue">자료 기준 ' + esc(cue) + '</small>' : '';
    const personal = feedback
      ? '<p class="fq-feedback"><strong>내 답 채점 이유</strong> ' + esc(feedback) + '</p>'
      : '';
    const step = (part, label, text, cue = '') => '<dt class="fq-step fq-step-' + part + '">' + label +
      cue + '</dt><dd data-study="' + part + '">' + named(q, text, part) + '</dd>';
    return '<p class="fq-model">' + named(q, q.answer, 'answer') + '</p>' + personal + '<dl class="fq-study">' +
      step('before', q.id === 943 ? '작품의 도입 장면' : '앞 장면', before) +
      step('scene', esc(contextLabel), scene, position) +
      step('after', q.id === 943 ? '도입에 이어지는 장면' : '뒤 장면', after) +
      step('why', '정답의 단서', why) + '</dl>' +
      '<details class="fq-evidence"><summary>근거와 확인 위치</summary><p class="fq-note">' +
      esc(q.note) + '</p>' + sources(q) + '</details>';
  }
  function explanation(q, entry) {
    if (!entry.revealed) return '';
    const title = q.kind === 'choice' ? '정답과 해설' : '모범답과 해설';
    const outcome = hasGrade(entry)
      ? '<span class="fq-verdict ' + (entry.grade ? 'fq-yes' : 'fq-no') + '">' +
        icon(entry.grade ? 'check' : 'retry',16) + (entry.grade ? '정답' : '오답') + '</span>'
      : '';
    return '<section class="fq-explain" tabindex="-1" aria-labelledby="fq-model">' +
      '<div class="fq-explain-head"><h3 id="fq-model">' + title + '</h3>' + outcome + '</div>' +
      studyExplanation(q, entry.feedback) + '</section>';
  }
  function record(state, session, q, entry, correct) {
    if (hasGrade(entry)) return;
    entry.grade = correct;
    const before = state.records[q.id];
    state.records[q.id] = {correct, attempts:(Number(before?.attempts) || 0) + 1, at:Date.now()};
    session.entries[q.id] = entry;
  }
  const grading = new Set();
  function renderQuestion(focus = '') {
    const s = active();
    if (!s) { home(); return; }
    const q = bank().get(String(s.ids[s.index]));
    const entry = {...s.entries[q.id]};
    const graded = hasGrade(entry);
    if (q.kind === 'written' && !graded) entry.revealed = false;
    const profileName=window.FrameUI.profileName();
    const ticket=JSON.stringify([profileName,s.token,q.id]);
    const busy=grading.has(ticket);
    const view = mount(s.title, 'practice');
    const current = s.index + 1;
    const percent = Math.round(100 * current / s.ids.length);
    const submitLabel = busy ? '채점 중…' : q.kind === 'choice' ? '정답 확인' : '답안 채점하기';
    const submitDisabled = busy || (q.kind === 'choice' && !Number.isInteger(entry.pick));
    const primary = graded
      ? button((current === s.ids.length ? '결과 보기' : '다음 문제') + icon('next', 17), 'next', 'primary')
      : button(submitLabel + icon('next', 17), 'reveal', 'primary', submitDisabled ? 'disabled' : '');
    view.innerHTML = '<div class="fq-session-bar"><button type="button" class="fq-leave" data-fq="home">' + icon('back',16) + ' 학습 홈</button><span>문제 풀이</span></div>' +
      '<div class="fq-progress-head"><h1>' + esc(s.title) + '</h1><span><b>' + current + '</b> / ' + s.ids.length + '</span></div>' +
      '<div class="fq-progress" role="progressbar" aria-label="문제 위치" aria-valuemin="0" aria-valuemax="' + s.ids.length + '" aria-valuenow="' + current + '"><span style="width:' + percent + '%"></span></div>' +
      '<article class="fq-card fq-question"><div class="fq-meta"><span class="fq-format">' + format(q) + '</span><span class="fq-context">' + context(q) + '</span><span class="fq-id">' + q.id + '번</span></div>' +
      '<h2 class="fq-stem" tabindex="-1">' + named(q,q.stem,'stem') + '</h2>' + window.FrameUI.characterGuide(q.work) + answerBody(q, entry) + explanation(q, entry) +
      '<div class="fq-controls">' + button(icon('back', 16) + ' 이전 문제','prev','plain', s.index === 0 ? 'disabled' : '') + '<div class="fq-controls-right">' + (!entry.revealed ? button('아직 모르겠어요', 'unknown', 'plain', busy ? 'disabled' : '') : '') + primary + '</div></div></article>';
    function edit(task, after) {
      const state = read(), now = active(state);
      if (!now || now.token !== s.token || now.index !== s.index) { resume(); return; }
      const latest = now.entries[q.id] || {};
      task(state, now, latest);
      save(state);
      if (after) after();
    }
    const textInput = view.querySelector('#fq-written');
    if (textInput) textInput.disabled = busy;
    if (textInput) textInput.addEventListener('input', () => edit((state, now, latest) => {
      if (!hasGrade(latest)) { latest.text = textInput.value; now.entries[q.id] = latest; }
    }));
    const options = view.querySelector('.fq-options');
    if (options) options.addEventListener('change', event => {
      if (!event.target.matches('input[type="radio"]')) return;
      const choice = Number(event.target.value);
      edit((state, now, latest) => {
        if (!latest.revealed) { latest.pick = choice; now.entries[q.id] = latest; }
      }, () => {
        options.querySelectorAll('.fq-option').forEach(label => label.classList.toggle('fq-selected', label.querySelector('input').checked));
        const confirm = view.querySelector('[data-fq="reveal"]');
        if (confirm) confirm.disabled = false;
      });
    });
    async function submitWritten(){
      if(grading.has(ticket))return;
      const answer=(textInput?.value ?? entry.text ?? '').trim();
      if(!answer){window.FrameUI.notify('답을 먼저 입력하거나 ‘아직 모르겠어요’를 선택해 주세요.');textInput?.focus();return;}
      if(answer.length>1200){window.FrameUI.notify('답은 1,200자 이내로 입력해 주세요.');return;}
      edit((state, now, latest) => {
        latest.text = answer;
        now.entries[q.id] = latest;
      });
      grading.add(ticket);
      view.querySelector('[data-fq="unknown"]').disabled = true;
      const submit=view.querySelector('[data-fq="reveal"]');submit.disabled=true;submit.textContent='채점 중…';
      if(textInput)textInput.disabled=true;
      try{
        const result=await window.FrameGrade.grade(q,answer);
        if(window.FrameUI.profileName()!==profileName)return;
        const state=read();
        const checkpoint=window.FrameProgress.available(state).find(([,item])=>item.session.token===s.token);
        const session=checkpoint?.[1].session;
        if(!session)return;
        const latest=session.entries[q.id]||{};
        if(hasGrade(latest)||((latest.text||'').trim()!==answer))return;
        latest.revealed=true;latest.feedback=result.reason;
        record(state,session,q,latest,result.correct);
        if (state.session?.token === session.token) {
          save(state);
        } else {
          state.paused[checkpoint[0]].at = Math.max(Date.now(), state.paused[checkpoint[0]].at + 1);
          save(state, false);
          window.FrameSync.changed();
        }
      }catch(error){
        if(window.FrameUI.profileName()===profileName)window.FrameUI.notify(error.name==='TimeoutError'?'응답이 지연됐습니다. 답을 다시 제출해 주세요.':(error instanceof TypeError ? '채점 서버에 연결하지 못했습니다. 답을 다시 제출해 주세요.' : error.message));
      }finally{
        grading.delete(ticket);
        const current=active();
        if(location.hash==='#practice'&&window.FrameUI.profileName()===profileName&&current?.token===s.token&&current.index===s.index)renderQuestion('explain');
      }
    }
    bind(view, {
      home,
      unknown:() => edit((state, now, latest) => {
        if (hasGrade(latest) || grading.has(ticket)) return;
        if (textInput) latest.text = textInput.value;
        if (q.kind === 'choice') delete latest.pick;
        latest.revealed = true;
        record(state, now, q, latest, false);
      }, () => renderQuestion('explain')),
      reveal:() => q.kind==='written' ? submitWritten() : edit((state, now, latest) => {
        if (latest.revealed || (q.kind === 'choice' && !Number.isInteger(latest.pick))) return;
        if (textInput) latest.text = textInput.value;
        latest.revealed = true;
        if (q.kind === 'choice') record(state, now, q, latest, latest.pick === q.correct);
        now.entries[q.id] = latest;
      }, () => renderQuestion('explain')),
      prev:() => edit((state, now) => { if (now.index) now.index--; }, () => renderQuestion('question')),
      next:() => edit((state, now, latest) => {
        if (!hasGrade(latest)) return;
        if (now.index < now.ids.length - 1) now.index++;
        else now.finished = true;
      }, () => { if (read().session?.finished) renderResults(); else renderQuestion('question'); })
    });
    if (focus === 'explain' || focus === 'graded') {
      const panel = view.querySelector('.fq-explain');
      moveFocus(view, focus === 'graded' ? '[data-fq="next"]' : '.fq-explain');
      panel?.scrollIntoView({block:'nearest'});
    } else if (focus === 'question') moveFocus(view, '.fq-stem');
  }
  function renderStudy(id) {
    const q = bank().get(String(id));
    if (!q) {
      history.replaceState(null, '', '#home');
      home();
      return;
    }
    const list = questions().filter(item => item.work === q.work);
    const index = list.indexOf(q);
    const view = mount(q.work + ' 해설', 'read/' + q.id);
    const navLink = (item, label) => item
      ? '<a class="fq-btn fq-secondary" href="#read/' + item.id + '">' + label + '</a>'
      : '';
    const options = list.map(item => '<option value="' + item.id + '"' +
      (item.id === q.id ? ' selected' : '') + '>' + item.id + '번　' + named(item,item.stem,'stem') + '</option>').join('');
    view.innerHTML = '<div class="fq-session-bar"><a class="fq-leave" href="#home">' +
      icon('back', 16) + ' 학습 홈</a><span>해설 읽기</span></div><header class="fq-heading"><h1>' +
      esc(q.work) + '</h1></header><label class="fq-reader-jump">문항 이동<select>' + options +
      '</select></label><article class="fq-card fq-question"><div class="fq-meta"><span class="fq-format">' +
      format(q) + '</span><span class="fq-context">' + context(q) + '</span><span class="fq-id">' +
      q.id + '번</span></div><h2 class="fq-stem" tabindex="-1">' + named(q,q.stem,'stem') + '</h2>' +
      (q.kind === 'choice' ? answerBody(q, {revealed:true}) : '') + explanation(q, {revealed:true}) +
      '<nav class="fq-reader-nav" aria-label="작품 해설 탐색">' + navLink(list[index - 1], '이전 해설') +
      '<span>' + (index + 1) + ' / ' + list.length + '</span>' + navLink(list[index + 1], '다음 해설') +
      '</nav></article>';
    view.querySelector('.fq-reader-jump select').onchange = event => {
      location.hash = 'read/' + event.target.value;
    };
    moveFocus(view, '.fq-stem');
  }
  function heading(title, detail) {
    return '<header class="fq-heading"><h1>' + esc(title) + '</h1>' + (detail ? '<p>' + esc(detail) + '</p>' : '') + '</header>';
  }
  function empty(iconName, title, detail) {
    return '<section class="fq-card fq-empty"><span class="fq-empty-icon">' + icon(iconName, 30) + '</span><h2>' + esc(title) + '</h2><p>' + esc(detail) + '</p>' + button('학습 홈으로 ' + icon('next',16), 'home','primary') + '</section>';
  }
  function hasResults() {
    const s = read().session;
    return Boolean(s?.finished && Array.isArray(s.ids) && s.ids.length);
  }
  function renderResults() {
    const s = read().session;
    if (!s?.finished) { resume(); return; }
    const view = mount('풀이 결과', 'results');
    const wrong = s.ids.filter(id => s.entries[id]?.grade === false);
    const right = s.ids.filter(id => s.entries[id]?.grade === true).length;
    const total = s.ids.length;
    view.innerHTML = '<div class="fq-session-bar"><button type="button" data-fq="home" class="fq-leave">' + icon('back',16) + ' 학습 홈</button></div>' +
      '<section class="fq-card fq-result"><span class="fq-result-icon">' + icon('flag',30) + '</span><p class="fq-result-kind">' + esc(s.title) + '</p><h1>풀이를 마쳤어요</h1><p class="fq-result-sub">' + count(total) + '문제 중 ' + count(right) + '문제를 맞혔어요.</p><div class="fq-result-score"><b>' + Math.round(100 * right / total) + '<small>%</small></b><span>이번 풀이 정답률</span></div><div class="fq-result-counts"><span>' + icon('check',18) + ' 맞은 문제 <strong>' + right + '</strong></span><span>' + icon('retry',17) + ' 틀린 문제 <strong>' + wrong.length + '</strong></span></div><div class="fq-result-actions">' + (wrong.length ? button(icon('retry',16) + ' 틀린 문제 다시 풀기','retry','primary') : button('학습 홈으로 ' + icon('next',16),'home','primary')) + button(icon('chart',16) + ' 학습 기록','stats') + '</div></section>';
    bind(view, {home, stats:renderStats, retry:() => start(wrong, '이번 풀이 오답 복습')});
  }
  function retryFromReview(ids, title = '오답노트 복습') {
    const launch = window.FrameUI.launch || start;
    return launch(ids, title);
  }
  function wrongEntries() { return Object.entries(getRecords()).filter(([,rec]) => !rec.correct).sort((a,b) => b[1].at - a[1].at); }
  function renderReview(work = '', limit = 20) {
    const route = work ? 'review/' + encodeURIComponent(work) : 'review';
    const view = mount(work ? work + ' 오답노트' : '오답노트', route);
    const all = wrongEntries();
    const wrong = work ? all.filter(([id]) => bank().get(id).work === work) : all;
    view.innerHTML = heading(work ? work + ' 오답노트' : '오답노트', '최근 풀이에서 틀린 문제를 작품별로 복습하세요. 다시 맞힌 문제는 목록에서 빠집니다.');
    if (work) view.insertAdjacentHTML('beforeend', '<a class="fq-leave" href="#review">' + icon('back',16) + ' 작품 목록</a>');
    if (!wrong.length) {
      view.insertAdjacentHTML('beforeend', empty('book','다시 풀 문제가 없어요',work ? '이 작품에는 현재 복습할 오답이 없습니다.' : '틀렸거나 ‘아직 모르겠어요’를 누른 문제가 여기에 모입니다.'));
      bind(view, {home}); return;
    }
    if (!work) {
      const groups = new Map();
      for (const [id] of wrong) {
        const title = bank().get(id).work;
        if (!groups.has(title)) groups.set(title, []);
        groups.get(title).push(id);
      }
      const groupsHtml = window.FRAME_BANK.works.filter(w => groups.has(w.title)).map(({title}) =>
        '<div class="fq-review-row fq-review-line"><a class="fq-work-link" href="#review/' + encodeURIComponent(title) + '">' +
        esc(title) + ' <small>오답 ' + count(groups.get(title).length) + '문제</small></a>' +
        button('오답 풀기','work','small','data-work="' + esc(title) + '" aria-label="' + esc(title) + ' 오답 풀기"') + '</div>');
      view.insertAdjacentHTML('beforeend', '<div class="fq-sectionbar"><h2>작품별 오답 <b>' + groups.size + '편</b></h2>' +
        button('전체 다시 풀기 (' + count(all.length) + ')','retry','primary') + '</div><div class="fq-card fq-review-list">' + groupsHtml.join('') + '</div>');
      bind(view, {retry:() => retryFromReview(all.map(([id]) => id)), work:btn => {
        const title = btn.dataset.work;
        retryFromReview(groups.get(title), title + ' 오답 복습');
      }});
      return;
    }
    const visible = Math.min(limit, wrong.length);
    const rows = wrong.slice(0,visible).map(([id]) => {
      const q = bank().get(id);
      return '<article class="fq-review-row"><div class="fq-review-line"><div class="fq-review-copy"><div class="fq-meta"><span class="fq-format">' + format(q) + '</span><span class="fq-context">' + context(q) + '</span></div><h3><span>' + q.id + '번</span> ' + named(q,q.stem,'stem') + '</h3></div>' + button(icon('retry',16) + '<span>다시 풀기</span>','one','small','data-id="' + esc(id) + '"') + '</div><details class="fq-detail"><summary>정답과 해설 ' + icon('chevron',13) + '</summary><div>' + studyExplanation(q) + '</div></details></article>';
    });
    view.insertAdjacentHTML('beforeend', '<div class="fq-sectionbar"><h2>다시 풀 문제 <b>' + count(wrong.length) + '</b></h2>' + button(icon('retry',16) + ' 이 작품 오답 풀기','retry','primary') + '</div><div class="fq-card fq-review-list">' + rows.join('') + '</div>' + (visible < wrong.length ? '<div class="fq-more">' + button('문제 더 보기 (' + visible + ' / ' + count(wrong.length) + ')','more') + '</div>' : ''));
    bind(view, {retry:() => retryFromReview(wrong.map(([id]) => id), work + ' 오답 복습'), one:btn => retryFromReview([btn.dataset.id], work + ' ' + btn.dataset.id + '번'), more:() => renderReview(work, visible + 20)});
  }
  function renderStats() {
    const stats = getStats(), records = getRecords();
    const view = mount('학습 기록', 'stats');
    const metrics = [['푼 문제',count(stats.done),'문제'],['맞은 문제',count(stats.correct),'문제'],['틀린 문제',count(stats.wrong),'문제'],['정답률',stats.accuracy,'%']];
    view.innerHTML = heading(window.FrameUI.profileName()+'님의 학습 기록','같은 문제를 여러 번 풀면 가장 최근에 채점한 결과를 반영합니다.') + '<div class="fq-metrics">' + metrics.map(([label,value,unit]) => '<section class="fq-card fq-metric"><h2>' + label + '</h2><div><strong>' + value + '</strong><span>' + unit + '</span></div></section>').join('') + '</div>';
    if (!stats.done) {
      view.insertAdjacentHTML('beforeend', empty('chart','첫 문제를 풀어 보세요','문제를 채점하면 작품별 학습 현황이 여기에 표시됩니다.'));
      bind(view,{home}); return;
    }
    const byWork = new Map();
    for (const q of questions()) {
      if (!byWork.has(q.work)) byWork.set(q.work,{week:q.week, total:0, done:0, right:0});
      const row = byWork.get(q.work); row.total++;
      const rec = records[q.id];
      if (rec) { row.done++; if (rec.correct) row.right++; }
    }
    const rows = Array.from(byWork).filter(([,row]) => row.done).map(([work,row]) => {
      const percent = Math.round(100 * row.done / row.total);
      return '<div class="fq-work-stat"><div><h3>' + esc(work) + '</h3><span>' + esc(row.week) + '주차</span></div><div><span>풀이 ' + row.done + ' / ' + row.total + '문제</span><div class="fq-mini-progress" aria-hidden="true"><span style="width:' + percent + '%"></span></div></div><div><strong>' + Math.round(100 * row.right / row.done) + '%</strong><span>정답률</span></div></div>';
    });
    view.insertAdjacentHTML('beforeend','<div class="fq-sectionbar"><h2>학습한 작품 <b>' + rows.length + '</b></h2>' + (stats.wrong ? button('오답노트 ' + icon('next',15),'review','small') : '') + '</div><div class="fq-card fq-work-list">' + rows.join('') + '</div>');
    bind(view,{home,review:() => renderReview()});
  }
  window.FrameQuiz = {snapshot:read, restore:state=>save(state,false), selectProfile, hasLegacy, importLegacy, start, resume, getActive, getSessions, getRecords, getStats, renderStudy, renderReview, renderStats, renderResults, hasResults, home};
})();
