(() => {
  'use strict';
  const endpoint='https://frame-note-sync.lee1010202001.chatgpt.site/progress';
  let running=null, pending=false, timer, lastSynced=null;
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
  const {shape, merge} = window.FrameProgress;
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
        let revision=remote.revision;
        if(data!==JSON.stringify(shape(remote.state))){
          const res=await request({action:'write',profile,revision:remote.revision,state});
          if(res.conflict)continue;
          revision=res.revision;
        }
        if(!current())return;
        lastSynced={name,profile,revision,data};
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
  function leaving() {
    if (!lastSynced || lastSynced.name !== window.FrameUI?.profileName()) return;
    const state=shape(window.FrameQuiz.snapshot());
    if (JSON.stringify(state) === lastSynced.data) return;
    const body=JSON.stringify({action:'write',profile:lastSynced.profile,revision:lastSynced.revision,state});
    // Browsers limit keepalive requests to 64 KiB. Larger drafts are already on this device.
    if (new Blob([body]).size > 64000) return;
    fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
      headers:{'Content-Type':'text/plain;charset=UTF-8'},body}).catch(()=>{});
  }
  window.FrameSync={now,changed};
  window.addEventListener('pagehide',leaving);
  window.addEventListener('online',now);
  window.addEventListener('focus',now);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'||timer)now()});
  setInterval(()=>{if(!document.hidden)now()},45000);
})();
