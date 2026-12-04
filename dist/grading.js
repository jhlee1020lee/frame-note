(() => {
  const equivalents={
    1:['동굴 안','동굴에서'],3:['3명 나호','세 명 나호','3명 나오','세 명 나오'],
    11:['수렁','늪','모래 수렁'],18:['흙과 물','물과 흙','흙, 물','물, 흙'],
    21:['300','삼백 명'],83:['3','3명','세 명'],336:['우산, 달고나 뒷면을 핥아서','우산 모양, 뒷면을 핥는다'],
    892:['무궁화꽃이 피었습니다'],943:['강풀','강도영','강풀 작가']
  };
  function normalized(text){
    return text.normalize('NFKC').toLowerCase().trim().replace(/[‘’“”"'「」『』]/g,'').replace(/[.!。]+$/,'').replace(/\s+/g,'');
  }
  async function grade(q,text){
    const a=normalized(text);
    const matches = value => normalized(value) === a ||
      normalized(window.FrameNames.annotate(q.work,value,q.id,'answer')) === a;
    if(a && [q.answer,...(equivalents[q.id]||[])].some(matches)){
      return {correct:true,reason:'모범답과 일치합니다.'};
    }
    const r=await fetch('https://frame-note-sync.lee1010202001.chatgpt.site/grade',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({id:q.id,answer:text}),signal:AbortSignal.timeout(32000)});
    if(!r.ok)throw Error(r.status===429?'채점 요청이 많습니다. 잠시 후 다시 제출해 주세요.':'채점 서버에 연결하지 못했습니다. 작성한 답은 보관되며 오답으로 기록되지 않습니다.');
    const result=await r.json();
    if(typeof result.correct!=='boolean'||typeof result.reason!=='string')throw Error('채점 결과를 받지 못했습니다. 다시 제출해 주세요.');
    return result;
  }
  window.FrameGrade={grade};
})();
