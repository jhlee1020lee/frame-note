(() => {
'use strict';
const {questions,works}=window.FRAME_BANK;
const view=document.querySelector('#view'), dlg=document.querySelector('#setup');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count=n=>Number(n).toLocaleString('ko-KR');
const paths={
 book:'<path d="M3 5.5c3-1.2 6.1-.9 9 1.4 2.9-2.3 6-2.6 9-1.4v13c-3-1.1-6-.9-9 1.4-3-2.3-6-2.5-9-1.4zM12 7v13"/>',
 clapper:'<path d="M3.6 10.5H21v8.8a1.7 1.7 0 0 1-1.7 1.7H5.3a1.7 1.7 0 0 1-1.7-1.7zM3 5.7l16.4-3.5.8 3.8-16.5 3.6zM7 4.9l3 3M12.8 3.6l3.1 3"/>',
 film:'<rect x="3" y="3.5" width="18" height="17" rx="2"/><path d="M7.5 3.5v17M16.5 3.5v17M3 8h4M3 15h4M17 8h4M17 15h4M8 12h8"/>',
 tv:'<rect x="3" y="6.5" width="18" height="13" rx="2"/><path d="m8 2 4 4 4-4M8 22h8"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8zM3 12l9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>',
 bookOpen:'<path d="M3 5.5c3-1.2 6-.9 9 1.5 3-2.4 6-2.7 9-1.5v13c-3-1.1-6-.9-9 1.5-3-2.4-6-2.6-9-1.5zM12 7v13"/>',
 checkCircle:'<circle cx="12" cy="12" r="8.7"/><path d="m7.8 12 2.9 2.8 5.6-5.7"/>',
 target:'<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="m11 13 8-8m-1-2v3h3"/>',
 chart:'<path d="M4 3v17h17M8 15l4-5 3 2 5-7"/>',
 bookmark:'<path d="M6 4h12v17l-6-3.8L6 21z"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.3M3 12h.3M3 18h.3"/>',
 play:'<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
 shuffle:'<path d="M3 7h3.5c4 0 7 10 11 10H21m-3.5-3.5L21 17l-3.5 3.5M3 17h3c1.6 0 2.9-1.5 4.3-3.5M14 7.8c1-1 2-1.8 3.5-1.8H21m-3.5-3.5L21 6l-3.5 3.5"/>',
 search:'<circle cx="10.7" cy="10.7" r="6.5"/><path d="m16 16 4.8 4.8"/>',
 chevron:'<path d="m8 10 4 4 4-4"/>', right:'<path d="m9 5 7 7-7 7"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 check:'<path d="m4 12 5 5L20 6"/>',rotate:'<path d="M3 5v6h6M4 10a8 8 0 1 1 1 8"/>', filter:'<path d="M3 7h7m4 0h7M3 17h12m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>',
 pen:'<path d="m4 16 11-11 4 4L8 20l-5 1zM13 7l4 4"/>'
};
function icon(k,sz=20){return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||paths.book)+'</svg>'}
function notify(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2500)}
function mount(title,activeTab='home'){
 const key = activeTab.startsWith('read/') || activeTab.startsWith('review/') || ['review','stats','practice','results'].includes(activeTab) ? activeTab : 'home';
 if (location.hash === '#practice' && key !== 'practice' && profile) window.FrameSync.now();
 if(location.hash!=='#'+key) history.pushState(null,'','#'+key);
 document.title=title+' | 프레임노트';view.className='page '+(key==='home'?'dashboard':'study-page');
 document.querySelectorAll('.main-nav a').forEach(a=>{const cur=a.dataset.tab===(key.startsWith('review')?'review':key==='stats'?'stats':'home');a.toggleAttribute('data-current',cur);if(cur)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 view.replaceChildren();window.scrollTo(0,0);return view;
}
const drama=new Set(['모래시계','뉴스룸','오징어 게임 시즌 1','킹덤 시즌 1','무빙','응답하라 1997']);
const workIds=new Map(works.map(w=>[w.title,questions.filter(q=>q.work===w.title).map(q=>q.id)]));
let workType='all',week='',find='',lastFocus=null;
function smallStat(name,n,unit,ico,color){
 return '<div class="stat"><span class="stat-icon '+color+'">'+icon(ico,24)+'</span><div><p>'+name+'</p><strong>'+count(n)+'<small>'+unit+'</small></strong></div></div>';
}
function home(){
 const qz=window.FrameQuiz, stats=qz.getStats(),active=qz.getActive();mount('학습 홈');
 view.innerHTML='<section class="hero" aria-labelledby="hero-heading"><div class="hero-art"><img src="hero.webp" alt="" width="1448" height="1086" fetchpriority="high"></div><div class="hero-copy"><div class="hero-tag">'+icon('clapper',16)+'기말고사 대비</div><h1 id="hero-heading">커뮤니케이션학<br>영상 문제풀이</h1><p>'+(active?esc(active.title)+'　'+active.total+'문제 중 '+active.position+'번째':'영화와 드라마 27편의 장면을 떠올리며 풀어보세요.')+'</p><div class="hero-actions"><button id="launch" class="btn primary">'+icon('play',17)+(active?'이어서 풀기':'연습 시작하기')+'</button><button id="second" class="btn quiet">'+icon(active?'filter':'shuffle',17)+(active?'새 연습 설정':'랜덤 10문제')+'</button></div></div></section>'+
 '<section class="metrics" aria-label="내 학습 현황">'+smallStat('전체 문항',questions.length,'문제','layers','purple')+smallStat('푼 문제',stats.done,'문제','checkCircle','mint')+smallStat('정답률',stats.accuracy,'%','target','apricot')+'</section>'+
 '<section class="library" aria-labelledby="library-title"><div class="library-head"><div><h2 id="library-title">작품별 문제</h2><p>복습할 작품을 골라 연습을 시작하세요.</p></div><div class="library-search">'+icon('search',19)+'<input id="find" type="search" aria-label="작품명 또는 문제 번호 검색" placeholder="작품명 또는 문제 번호" autocomplete="off"></div></div><div class="library-filters"><div id="tabs" class="tabs" aria-label="작품 유형"></div><label class="select-wrap"><span class="sr">주차 선택</span><select id="week"><option value="">전체 주차</option>'+[...new Set(works.map(w=>w.week))].map(w=>'<option value="'+w+'">'+w+'주차</option>').join('')+'</select>'+icon('chevron',17)+'</label></div><div id="works" class="works"></div></section>';
 document.querySelector('#launch').onclick=()=>active?qz.resume(active.slot):setup();
 document.querySelector('#second').onclick=()=>active?setup():launch(random(questions.map(q=>q.id)).slice(0,10),'랜덤 10문제');
 const finder=document.querySelector('#find');finder.value=find;finder.oninput=()=>{find=finder.value;library()};
 const weekEl=document.querySelector('#week');weekEl.value=week;weekEl.onchange=()=>{week=weekEl.value;library()};drawTabs();library();
}
function drawTabs(){document.querySelector('#tabs').innerHTML=[['all','전체'],['film','영화'],['tv','드라마']].map(([k,t])=>'<button type="button" data-type="'+k+'" aria-pressed="'+(k===workType)+'" class="tab '+(k===workType?'selected':'')+'">'+t+(k==='all'?' <b>'+works.length+'</b>':'')+'</button>').join('');
 document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{workType=b.dataset.type;drawTabs();library();document.querySelector('[data-type="'+workType+'"]').focus()})}
function clean(s){return String(s).toLowerCase().replace(/\s/g,'')}
function library(){
 const el=document.querySelector('#works'), txt=find.trim(), records=window.FrameQuiz.getRecords();
 const saved = new Map(window.FrameQuiz.getSessions().map(s=>[s.slot,s]));
 const number=txt.match(/^(?:#|제)?\s*(\d+)\s*(?:번)?$/);const byNumber=number?questions.find(q=>q.id===Number(number[1])):null;
 const filtered=works.filter(w=>(!week||String(w.week)===week)&&(workType==='all'||(workType==='tv')===drama.has(w.title))&&(!txt||clean(w.title).includes(clean(txt))));
 let html='';
 if(byNumber&&(!week||String(byNumber.week)===week)&&(workType==='all'||(workType==='tv')===drama.has(byNumber.work))) html='<button class="number-result" id="number-result"><span class="tile-icon purple">'+icon('list',24)+'</span><span><small>'+esc(byNumber.work)+'　|　'+byNumber.week+'주차</small><strong>'+byNumber.id+'번　'+esc(window.FrameNames.annotate(byNumber.work,byNumber.stem,byNumber.id,'stem'))+'</strong></span>'+icon('right',17)+'</button>';
 html+=filtered.map(w=>{const ix=works.indexOf(w),ids=workIds.get(w.title),n=ids.filter(id=>Object.hasOwn(records,id)).length,series=drama.has(w.title),color=['lav','sage','bisque','aqua','rose','blue'][ix%6];
 const paused=saved.get('work:'+w.title);
 return '<button class="work-card" data-work="'+ix+'"><span class="tile-icon '+color+'">'+icon(series?'tv':ix%3===1?'film':'clapper',25)+'</span><span class="work-text"><small>'+w.week+'주차 <i></i> '+(series?'드라마':'영화')+'</small><strong>'+esc(w.title)+'</strong><span>'+icon('layers',13)+count(w.count)+'문제'+(paused?' <em>이어서 풀기</em>':n?' <em>'+n+'개 풀이</em>':'')+'</span></span><span class="work-angle">'+icon('right',15)+'</span></button>'}).join('');
 el.innerHTML=html||'<div class="empty-search">'+icon('search',27)+'<strong>검색 결과가 없어요</strong><span>다른 작품명이나 문제 번호를 입력해 보세요.</span><button class="btn quiet" id="clear">필터 초기화</button></div>';
 el.querySelectorAll('[data-work]').forEach(b=>b.onclick=()=>{const w=works[+b.dataset.work];setup(w.title)});
 if(el.querySelector('#number-result')) el.querySelector('#number-result').onclick=()=>launch([byNumber.id],byNumber.work+' '+byNumber.id+'번',false,true);
 if(el.querySelector('#clear')) el.querySelector('#clear').onclick=()=>{week=find='';workType='all';home();document.querySelector('#find').focus()};
}
function random(ids){let a=[...ids];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function sessionLabel(s) { return esc(s.title)+'　'+s.total+'문제 중 '+s.position+'번째 ('+s.questionId+'번)'; }
function continueSession(s) {
 if(dlg.open)dlg.close();
 window.FrameQuiz.resume(s.slot);
}
function launch(ids,title,fromSetup=false,resumeByNumber=false){
 if(!ids.length){notify('이 범위에 해당하는 문제가 없습니다.');return}
 const quiz=window.FrameQuiz;
 const begin=()=>{if(dlg.open)dlg.close();quiz.start(ids,title)};
 const slot=window.FrameProgress.slot({ids,title});
 const saved=quiz.getActive(slot) || (resumeByNumber && ids.length===1 && quiz.getSessions().find(s=>s.questionId===ids[0]));
 if(!saved || fromSetup){begin();return}
 lastFocus=document.activeElement;
 const content=document.querySelector('#setup-content');
 content.innerHTML='<div class="dialog-head"><span class="tile-icon lav">'+icon('bookmark',22)+'</span><button class="icon-btn" id="cancel" aria-label="닫기">'+icon('x')+'</button></div><h2 id="setup-title">진행 중인 연습</h2><p class="resume-description">'+sessionLabel(saved)+'</p><div class="resume-actions"><button type="button" id="resume-saved" class="btn primary">이어서 풀기</button><button type="button" id="start-fresh" class="btn quiet">새로 시작하기</button></div>';
 content.querySelector('#resume-saved').onclick=()=>continueSession(saved);
 content.querySelector('#start-fresh').onclick=begin;
 content.querySelector('#cancel').onclick=()=>dlg.close();
 if(!dlg.open)dlg.showModal();
}
function characterGuide(work) {
 const characters = window.FRAME_CHARACTERS[work];
 if (!characters) return '';
 const rows = characters.map(([name, description]) =>
  '<div><dt>' + esc(window.FrameNames.annotate(work,name,null,'guide')) + '</dt><dd>' + esc(window.FrameNames.annotate(work,description,null,'description')) + '</dd></div>'
 ).join('');
 const source=window.FRAME_CAST_SOURCES[work];
 return '<details class="cast-guide"><summary>' + icon('bookOpen', 18) +
  '<span>등장인물 보기</span>' + icon('chevron', 16) + '</summary><dl aria-label="' +
  esc(work) + ' 주요 인물">' + rows + '</dl><a class="cast-source" href="'+esc(source)+
  '" target="_blank" rel="noopener noreferrer">출연진 자료</a></details>';
}
function setup(selected=''){
 lastFocus=document.activeElement;const content=document.querySelector('#setup-content');
 const select=(id,label,options)=>'<label class="form-field"><span>'+label+'</span><span class="select-wrap"><select id="'+id+'">'+options+'</select>'+icon('chevron',18)+'</span></label>';
 const opts=xs=>xs.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
 content.innerHTML='<div class="dialog-head"><span class="tile-icon lav">'+icon('filter',22)+'</span><button class="icon-btn" id="cancel" aria-label="닫기">'+icon('x')+'</button></div><h2 id="setup-title">연습 설정</h2><form id="setup-form">'+select('s-work','작품',opts([['','전체 작품'],...works.map(w=>[w.title,w.title])]))+'<div id="s-resume" aria-live="polite"></div><div id="setup-cast"></div><div class="form-pair">'+select('s-kind','문제 유형',opts([['all','전체 유형'],['choice','객관식'],['written','서답형']]))+select('s-size','문제 수',opts([['10','10문제'],['20','20문제'],['50','50문제'],['all','전체 문제']]))+'</div><label class="shuffle"><input id="s-shuffle" type="checkbox" checked>순서 섞기</label><div class="launch-footer"><span id="s-hint" aria-live="polite"></span><button class="btn primary" id="s-start"></button></div><button type="button" class="btn quiet unseen-btn" id="s-unseen" hidden></button></form>';
 const workSelect = content.querySelector('#s-work');
 workSelect.value = selected;
 const showWorkGuides = () => {
  const work = workSelect.value;
  const firstId = workIds.get(work)?.[0];
  const guides = content.querySelector('#setup-cast');
  guides.innerHTML = firstId
   ? characterGuide(work) + '<a class="work-study-link" href="#read/' + firstId + '">' +
     icon('book',18) + ' 이 작품 해설 읽기</a>'
   : '';
  const reader = guides.querySelector('.work-study-link');
  if (reader) reader.onclick = () => dlg.close();
 };
 showWorkGuides();
 workSelect.addEventListener('change', showWorkGuides);
 const pool=()=>questions.filter(q=>(!content.querySelector('#s-work').value||q.work===content.querySelector('#s-work').value)&&(content.querySelector('#s-kind').value==='all'||q.kind===content.querySelector('#s-kind').value));
 const batchSize=()=>{const size=content.querySelector('#s-size').value;return size==='all'?Infinity:Number(size)};
 const unseen=items=>{const records=window.FrameQuiz.getRecords();return items.filter(q=>!records[q.id])};
 const begin=onlyUnseen=>{
  const items=pool();
  let ids=(onlyUnseen?unseen(items):items).map(q=>q.id);
  if(content.querySelector('#s-shuffle').checked)ids=random(ids);
  launch(ids.slice(0,batchSize()),workSelect.value||'전체 작품 연습',true);
 };
 const update=()=>{
  const work=workSelect.value, items=pool();
  const sessions=window.FrameQuiz.getSessions().filter(session=>!work || session.slot==='work:'+work);
  const saved=sessions.find(session=>session.slot==='all') || sessions[0];
  const panel=content.querySelector('#s-resume');
  if(saved){
   const selector=sessions.length>1;
   const detail=selector
    ? '<label class="form-field"><span>이어서 풀 연습</span><span class="select-wrap"><select id="resume-choice">'+
      sessions.map(session=>'<option value="'+esc(session.slot)+'">'+sessionLabel(session)+'</option>').join('')+'</select>'+icon('chevron',16)+'</span></label>'
    : '<div><strong>멈춘 곳에서 이어서</strong><p>'+sessionLabel(saved)+'</p></div>';
   panel.innerHTML='<div class="resume-panel'+(selector?' resume-list':'')+'">'+detail+'<button type="button" id="resume-saved" class="btn primary">이어서 풀기</button></div>';
   const choice=panel.querySelector('#resume-choice');
   if(choice)choice.value=saved.slot;
   panel.querySelector('button').onclick=()=>continueSession(choice?sessions.find(session=>session.slot===choice.value):saved);
  }else{panel.replaceChildren();}
  const n=Math.min(items.length,batchSize()), left=unseen(items).length;
  content.querySelector('#s-hint').textContent='총 '+count(items.length)+'문제 중 '+count(n)+'문제';
  const start=content.querySelector('#s-start');
  start.textContent=saved || left<items.length?'새로 시작하기':'시작하기';
  start.disabled=!n;
  const next=content.querySelector('#s-unseen');
  next.hidden=!left || left===items.length;
  next.textContent='아직 안 푼 문제로 새 연습 ('+Math.min(left,batchSize())+'문제)';
 };
 update();content.querySelectorAll('#s-work,#s-kind,#s-size').forEach(s=>s.addEventListener('change',update));content.querySelector('#cancel').onclick=()=>dlg.close();
 content.querySelector('#setup-form').onsubmit=e=>{e.preventDefault();begin(false)};
 content.querySelector('#s-unseen').onclick=()=>begin(true);
 dlg.showModal();
}
dlg.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus()});dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
const sessionKey='frame-note.cloud-name.v1';
function normalizeName(text){return String(text||'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,32)}
let profile='';
let loadingProfile=false;
try { profile=normalizeName(sessionStorage.getItem(sessionKey)); } catch (_) {}
window.FrameQuiz.selectProfile(profile);
function refreshIdentity(){
 document.body.classList.toggle('signed-out',!profile);
 document.querySelector('#who').textContent=profile;
 document.querySelector('#who').setAttribute('aria-label',profile+'님의 학습 기록');
}
function login(){
 document.title='이름으로 로그인 | 프레임노트';
 view.className='page login-page';
 view.innerHTML='<section class="login-card"><div class="login-art"><img src="hero.webp" alt=""></div><div class="login-panel"><h1>이름으로 로그인</h1><p>이름을 입력하면 내 풀이 기록과 오답노트를 이어서 볼 수 있어요.</p><form id="login-form"><label for="profile-name">이름 또는 별명</label><input id="profile-name" required maxlength="32" autocomplete="off" placeholder="사용할 이름 입력"><div id="legacy-option"></div><button class="btn primary" type="submit">학습 시작하기</button></form><small>기존 풀이 기록도 서버에 저장됩니다. 다른 기기에서 같은 이름을 입력하면 이어서 풀 수 있어요. 이름을 아는 사람은 답안과 기록을 보거나 바꿀 수 있습니다.</small></div></section>';
 if(window.FrameQuiz.hasLegacy())document.querySelector('#legacy-option').innerHTML='<label class="legacy-choice"><input type="checkbox" id="take-legacy"> 이전에 이름 없이 푼 기록 가져오기</label>';
 const field=document.querySelector('#profile-name');
 field.oninput=()=>field.setCustomValidity('');
 document.querySelector('#login-form').onsubmit=async e=>{
  e.preventDefault();
  const name=normalizeName(field.value);
  if(!name){field.setCustomValidity('이름을 입력해 주세요.');field.reportValidity();return}
  const migrate=document.querySelector('#take-legacy')?.checked;
  profile=name;window.FrameQuiz.selectProfile(name);
  try {sessionStorage.setItem(sessionKey,name)} catch (_) {}
  if(migrate && !window.FrameQuiz.importLegacy())notify('이전 기록을 가져오지 못했습니다. 기존 기록은 보관됩니다.');
  await openProfile();
 };
}
document.querySelector('#logout').onclick=async()=>{
 await window.FrameSync.now();
 profile='';window.FrameQuiz.selectProfile('');try {sessionStorage.removeItem(sessionKey)} catch (_) {}
 workType='all';week=find='';if(dlg.open)dlg.close();
 history.replaceState(null,'','#home');refreshIdentity();login();document.querySelector('#profile-name').focus();
};
refreshIdentity();
window.FrameUI={mount,home,icon,esc,notify,launch,characterGuide,profileName:()=>profile};
async function openProfile(){
 loadingProfile=true;refreshIdentity();view.innerHTML='<p role="status">학습 기록을 불러오는 중입니다.</p>';
 await window.FrameSync.now();
 loadingProfile=false;route();
}
function route(){
 if(loadingProfile)return;
 if(!profile){login();return}
 if(location.hash.startsWith('#review/')){
  const work=works.find(w=>'#review/'+encodeURIComponent(w.title)===location.hash);
  return window.FrameQuiz.renderReview(work?.title);
 }
 const reader = location.hash.match(/^#read\/([1-9]\d*)$/);
 if (reader) return window.FrameQuiz.renderStudy(reader[1]);
 switch(location.hash){
  case '#review': return window.FrameQuiz.renderReview();
  case '#stats': return window.FrameQuiz.renderStats();
  case '#results': if(window.FrameQuiz.hasResults?.())return window.FrameQuiz.renderResults();break;
  case '#practice': if(window.FrameQuiz.getActive())return window.FrameQuiz.resume();break;
  case '#home': return home();
 }
 history.replaceState(null,'','#home');return home();
}
document.querySelectorAll('.site-head a').forEach(a=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();const h=a.getAttribute('href');if(location.hash!==h)history.pushState(null,'',h);route()}));
window.addEventListener('hashchange',route);
document.querySelector('#sync-status').onclick=()=>window.FrameSync.now();
window.addEventListener('frame-sync-restored',()=>{
 if(!profile)return;
 if(!dlg.open){route();return}
 dlg.querySelector('#s-work')?.dispatchEvent(new Event('change'));
});
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon,17));if(profile)openProfile();else route();
})();
