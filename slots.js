function frameSessionSlot(session, titles) {
  if (titles.has(session.title)) return 'work:' + session.title;
  if (session.title === '전체 작품 연습') return 'all';
  if (session.title === '랜덤 10문제') return 'random';
  if (session.title.includes('오답')) return 'review';
  if (session.ids.length === 1) return 'question:' + session.ids[0];
  return 'practice';
}
