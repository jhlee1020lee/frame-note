(() => {
  'use strict';
  const matches = new Map();
  const quote = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // A name can be followed directly by a Korean case particle or copula.
  // A longer word sharing the same prefix (such as 레이저 and 레이) is still a separate word.
  const ending = /^(?:다|지만|여서|나|(?:이|가|을|를|은|는|의|에|게|께|서|와|과|도|만|로|으|부터|까지|조차|마저|뿐|한테|더러|처럼|같이|보다|야|아|라|랑|짜리|네|였|인|임|일|답|밖에|에게|하고|이다|입니다|아닌|라는|이랑|이라|들이|들|든|면|인데|씨|역)[가-힣]*)?(?=$|[^\p{L}\p{N}])/u;
  function dictionary(work) {
    if (matches.has(work)) return matches.get(work);
    const people = new Map();
    for (const [actor, ...names] of window.FRAME_CAST[work] || []) {
      for (const name of names) people.set(name, actor);
    }
    const sorted = [...people.keys()].sort((a,b) => b.length-a.length);
    const pattern = sorted.length ? new RegExp('(' + sorted.map(quote).join('|') + ')(?:\\(([^()]{1,80})\\))?', 'gu') : null;
    const dictionary = {people, pattern};
    matches.set(work, dictionary);
    return dictionary;
  }
  function annotate(work, text, id, part) {
    const {people, pattern} = dictionary(work);
    if (!pattern || !text) return text;
    return text.replace(pattern, (full, name, parenthesis, index) => {
      const left = text.slice(0, index), right = text.slice(index + full.length);
      if (/[\p{L}\p{N}]$/u.test(left) || !ending.test(right)) return full;
      const actor = credit(work, name, people.get(name), left, right, id, part);
      if (!actor) return full;
      if (actor==='본인' && (name.endsWith('본인') || right.trimStart().startsWith('본인'))) return full;
      if (parenthesis === actor) return full;
      if (parenthesis && parenthesis.split(/\s*[,/]\s*/).every(alias => people.get(alias) === actor || /^[A-Za-z .-]+$/.test(alias))) {
        return name + '(' + actor + ', ' + parenthesis + ')';
      }
      return name + '(' + actor + ')' + (parenthesis ? '(' + annotate(work, parenthesis, id, part) + ')' : '');
    });
  }
  function credit(work, name, actor, left, right, id, part) {
    if (work==='1987' && name==='이한열' && right.startsWith(' 합창단')) return '';
    if (work==='이창' && name==='앨프리드 히치콕') return '';
    if (work === '300' && name === '레오니다스') {
      if (part === 'guide') return '성인 제라드 버틀러, 7세 일라이 스나이더, 15세 타일러 나이첼';
      if (id === 17 && !left.endsWith('왕이 된 ')) return '타일러 나이첼';
      if (id === 522) return '일라이 스나이더';
    }
    if (work === '모래시계') {
      if (part === 'guide') {
        if (name === '박태수') return '학생 김정현, 성인 최민수';
        if (name === '강우석') return '학생 홍경인, 성인 박상원';
        if (name === '윤혜린') return '어린 시절 고은아, 성인 고현정';
      }
      if ([120,121,122,123,632,633,634].includes(id)) {
        if (name === '태수' || name === '박태수') return '김정현';
        if (name === '우석' || name === '강우석') return '홍경인';
      }
      if (name === '혜린' && [129,642,643].includes(id) &&
          !(id===129 && (part==='answer' || left.endsWith('훗날 '))) && !(id===643 && part==='after')) return '고은아';
    }
    if (work === '이미테이션 게임') {
      if (name === '앨런 튜링' && part==='guide') return '성인 베네딕트 컴버배치, 학생 알렉스 로더';
      if (name === '크리스토퍼' && ![656,665].includes(id)) return '';
      if ((name==='튜링' || name==='앨런 튜링') && [656,665].includes(id) && !left.endsWith('성인이 된 ')) return '알렉스 로더';
    }
    if (work === '히든 피겨스') {
      if (name === '캐서린 고블' && part==='guide') return '성인 타라지 P. 헨슨, 어린 시절 리디아 주잇';
      if ((id===667 || id===668) && !left.endsWith('성인이 된 ')) {
        if (name==='캐서린') return '리디아 주잇';
        if (name==='캐서린의 어머니') return '카런 켄드릭';
      }
      if (name==='짐' && right.startsWith('을 정리')) return '';
    }
    if (work==='시카고' && name==='준' && (left.endsWith('보여 ') || /^다(?=$|[^가-힣])/u.test(right))) return '';
    if (work==='뉴스룸' && name==='돈' && (right.startsWith('을 대는') || left.endsWith('없는 '))) return '';
    if (work==='우주전쟁' && name==='팀' && /모자[에의].* $/.test(left.split('.').pop())) return '';
    if (work==='소셜 네트워크' && name==='숀' && right.startsWith(' 패닝')) return '';
    if (work==='무빙') {
      if (name==='봉석' && [389,917,931].includes(id)) return '5세 이정민, 9세 한창민';
      if (name==='강훈' && id===934) return '김시우';
    }
    if (name===actor && work==='응답하라 1997') return '배우 '+actor;
    return actor;
  }
  window.FrameNames = {annotate};
})();
