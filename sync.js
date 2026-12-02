(() => {
  'use strict';
  const endpoint='https://frame-note-sync.lee1010202001.chatgpt.site/progress';
  let running=null, pending=false, timer;
  async function identifier(name){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('frame-note/v1/'+name));
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function request(body){
    const reply=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
    if(reply.status===409)return {conflict:true};
    if(!reply.ok)throw Error('sync '+reply.status);
    return reply.json();
  }
  function shape(state){
    const s=state||{};
    return {session:s.session||null,sessionAt:s.sessionAt||0,records:s.records||{}};
  }
  function merge(local,remote){
    const a=shape(local), b=shape(remote);
    const winner=b.session && (!a.session || b.sessionAt>a.sessionAt)?b:a;
    const records={...b.records};
    for(const [id,r] of Object.entries(a.records)){
      if(!records[id]||r.at>=records[id].at)records[id]=r;
    }
    return {session:winner.session,sessionAt:winner.sessionAt,records};
  }
  function status(value){const el=document.querySelector('#sync-status');if(el)el.textContent=value}
  function now(){
    clearTimeout(timer);
    if(running){pending=true;return running}
    const name=window.FrameUI?.profileName();if(!name)return Promise.resolve();
    const quiz=window.FrameQuiz;
    const current=()=>window.FrameUI.profileName()===name;
    running=(async()=>{
      status('동기화 중');
      const profile=await identifier(name);
      for(let retry=0;retry<4&&current();retry++){
        const remote=await request({action:'read',profile});
        if(!current())return;
        const state=merge(quiz.snapshot(),remote.state);
        const before=JSON.stringify(shape(quiz.snapshot()));
        const data=JSON.stringify(state);
        if(data!==JSON.stringify(shape(remote.state))){
          const res=await request({action:'write',profile,revision:remote.revision,state});
          if(res.conflict)continue;
        }
        if(!current())return;
        if(before!==JSON.stringify(shape(quiz.snapshot()))){pending=true;return}
        if(before!==data){
          quiz.restore(state);
          window.dispatchEvent(new Event('frame-sync-restored'));
        }
        status('저장 완료');return;
      }
      if(current())throw Error('동시 변경');
    })().catch(()=>{if(current())status('동기화 재시도')}).finally(()=>{
      running=null;
      if(pending){pending=false;return now()}
    });
    return running;
  }
  function changed(){status('저장 대기');clearTimeout(timer);timer=setTimeout(now,350)}
  window.FrameSync={now,changed};
  window.addEventListener('online',now);
  window.addEventListener('focus',now);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'||timer)now()});
  setInterval(()=>{if(!document.hidden)now()},45000);
})();
