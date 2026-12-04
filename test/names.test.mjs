import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const window = {};
for (const file of ['cast','names']) {
  runInNewContext(readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8'),{window});
}
const label=window.FrameNames.annotate;
test('named actors follow the character and stay inside the correct work', () => {
  assert.equal(label('기생충','기우와 기정은',314,'stem'),'기우(최우식)와 기정(박소담)은');
  assert.equal(label('우주전쟁','모자의 팀은 어디인가?',992,'stem'),'모자의 팀은 어디인가?');
  assert.equal(label('뉴스룸','티파티에 돈을 대는 세력',734,'stem'),'티파티에 돈을 대는 세력');
  assert.equal(label('시카고','보여 준 일기장',68,'before'),'보여 준 일기장');
});
test('names retain their credits before Korean predicate and alternative endings', () => {
  assert.equal(label('이창','돌보는 사람은 스텔라다.',268,'why'),'돌보는 사람은 스텔라(셀마 리터)다.');
  assert.equal(label('시카고','록시지만 빌리여서',61,'why'),'록시(르네 젤위거)지만 빌리(리처드 기어)여서');
  assert.equal(label('라라랜드','미아나 세바스찬',614,'before'),'미아(엠마 스톤)나 세바스찬(라이언 고슬링)');
  assert.equal(label('시카고','준비하면서',66,'after'),'준비하면서');
  assert.equal(label('시카고','신문을 건네 준다.',56,'scene'),'신문을 건네 준다.');
  assert.equal(label('시카고','준이다.',56,'scene'),'준(디드리 굿윈)이다.');
});
test('a flashback can change the performer within a single explanation', () => {
  assert.match(label('300','소년 레오니다스',17,'stem'),/타일러 나이첼/);
  assert.match(label('300','왕이 된 레오니다스',17,'after'),/제라드 버틀러/);
  assert.match(label('모래시계','태수와 우석',120,'stem'),/김정현.*홍경인/);
  assert.match(label('모래시계','태수와 우석',635,'stem'),/최민수.*박상원/);
});
test('names mentioned as titles or things do not get an acting credit', () => {
  assert.equal(label('1987','이한열 합창단',87,'why'),'이한열 합창단');
  assert.equal(label('이미테이션 게임','기계에 붙인 크리스토퍼',140,'why'),'기계에 붙인 크리스토퍼');
  assert.equal(label('소셜 네트워크','숀 패닝',769,'option'),'숀 패닝');
  assert.equal(label('이창','감독 앨프리드 히치콕이',804,'stem'),'감독 앨프리드 히치콕이');
});
