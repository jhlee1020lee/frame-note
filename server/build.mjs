// node server/build.mjs /path/to/worker/dist/server/index.js
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const scope={window:{}};
runInNewContext(read('../dist/bank.js'),scope);
const rows=scope.window.FRAME_BANK.questions.filter(q=>q.kind==='written');
const rubric=Object.fromEntries(rows.map(q=>[q.id,[q.work,q.stem,q.answer,q.note]]));
const titles=scope.window.FRAME_BANK.works.map(work=>work.title);
const slots=read('../dist/slots.js')+'\nconst WORK_TITLES=new Set('+JSON.stringify(titles)+');\n';
writeFileSync(process.argv[2],slots+'const GRADE_BANK='+JSON.stringify(rubric)+';\n'+read('grader.mjs')+'\n'+read('index.mjs'));
