(() => {
  'use strict';
  const titles = new Set(window.FRAME_BANK.works.map(work => work.title));
  function slot(session) {
    if (titles.has(session.title)) return 'work:' + session.title;
    if (session.title === '전체 작품 연습') return 'all';
    if (session.title === '랜덤 10문제') return 'random';
    if (session.title.includes('오답')) return 'review';
    if (session.ids.length === 1) return 'question:' + session.ids[0];
    return 'practice';
  }
  function shape(state) {
    return {session:state?.session || null, sessionAt:state?.sessionAt || 0,
      records:state?.records || {}, paused:state?.paused || {}};
  }
  function checkpoints(state) {
    const entries = new Map(Object.entries(state.paused || {}).filter(([, item]) =>
      item && Number.isSafeInteger(item.at) && (item.session === null || Array.isArray(item.session?.ids))));
    if (state.session) entries.set(slot(state.session), {at:state.sessionAt || 0, session:state.session});
    return entries;
  }
  function available(state) {
    return [...checkpoints(state)].filter(([, item]) => {
      const s = item?.session;
      return s && !s.finished && Array.isArray(s.ids) && s.ids[s.index] != null;
    }).sort((a, b) => {
      if (a[1].session.token === state.session?.token) return -1;
      if (b[1].session.token === state.session?.token) return 1;
      return b[1].at - a[1].at;
    });
  }
  function activate(state, session) {
    const nextKey = slot(session);
    const paused = {...state.paused};
    const previous = state.session;
    if (previous && slot(previous) !== nextKey) {
      paused[slot(previous)] = {at:state.sessionAt || 0, session:previous.finished ? null : previous};
    }
    state.sessionAt = Math.max(state.sessionAt || 0, paused[nextKey]?.at || 0);
    delete paused[nextKey];
    state.paused = paused;
    state.session = session;
  }
  function merge(local, remote) {
    const a = shape(local), b = shape(remote);
    const winner = b.session && (!a.session || b.sessionAt > a.sessionAt) ? b : a;
    const all = checkpoints(b);
    for (const [id, item] of checkpoints(a)) {
      if (!all.has(id) || item.at >= all.get(id).at) all.set(id, item);
    }
    // A finished exercise stays visible as a result only while it is the current exercise.
    const currentKey = winner.session && slot(winner.session);
    const latest = currentKey && all.get(currentKey);
    const current = latest && latest.at > winner.sessionAt ? latest.session : winner.session;
    if (currentKey) all.delete(currentKey);
    const paused = {};
    for (const id of [...all.keys()].sort()) {
      const item = all.get(id);
      paused[id] = {at:item.at, session:item.session?.finished ? null : item.session};
    }
    const records = {...b.records};
    for (const [id, record] of Object.entries(a.records)) {
      if (!records[id] || record.at >= records[id].at) records[id] = record;
    }
    return {session:current, sessionAt:Math.max(winner.sessionAt, latest?.at || 0), records, paused};
  }
  window.FrameProgress = {slot, shape, available, activate, merge};
})();
