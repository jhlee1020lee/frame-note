const origin = 'https://jhlee1020lee.github.io';
const headers = {'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Vary':'Origin','X-Content-Type-Options':'nosniff'};
function reply(status,object){return new Response(JSON.stringify(object),{status,headers})}
function map(v){return !!v && typeof v==='object' && !Array.isArray(v)}
function id(n){return Number.isInteger(n)&&n>=1&&n<=1039}
function stamp(n){return Number.isSafeInteger(n)&&n>=0&&n<=Date.now()+86400000}
function validSlot(key){return typeof key==='string'&&/^(?:work:.{1,70}|question:[1-9]\d{0,3}|all|random|review|practice)$/.test(key)}
function validSession(x){
 if(x===null)return true;
 return map(x)&&typeof x.title==='string'&&typeof x.token==='string'&&typeof x.finished==='boolean'&&Array.isArray(x.ids)&&x.ids.length>0&&x.ids.length<=1039&&x.ids.every(id)&&Number.isInteger(x.index)&&id(x.index+1)&&x.index<x.ids.length&&map(x.entries)&&Object.entries(x.entries).every(([k,e])=>id(+k)&&map(e)&&(!('text' in e)||typeof e.text==='string')&&(!('pick' in e)||e.pick===null||Number.isInteger(e.pick)));
}
function valid(s){
 if(!map(s)||!map(s.records)||!stamp(s.sessionAt)||!validSession(s.session))return false;
 for(const [k,r] of Object.entries(s.records)){
  if(!id(+k)||String(+k)!==k||!map(r)||typeof r.correct!=='boolean'||!stamp(r.at)||!Number.isSafeInteger(r.attempts)||r.attempts<1)return false;
 }
 if(!('paused' in s))return true;
 return map(s.paused)&&Object.entries(s.paused).every(([key,item])=>
  validSlot(key)&&map(item)&&stamp(item.at)&&validSession(item.session));
}
export default {async fetch(req,env){
 if(new URL(req.url).pathname==='/grade')return gradeWritten(req,env);
 if(new URL(req.url).pathname!=='/progress')return reply(404,{error:'not_found'});
 if(req.method!=='POST')return reply(405,{error:'use_post'});
 const site=req.headers.get('Origin');if(site&&site!==origin)return reply(403,{error:'origin'});
 if(Number(req.headers.get('Content-Length'))>3000000)return reply(413,{error:'size'});
 let body;try{const text=await req.text();if(text.length>3000000)return reply(413,{error:'size'});body=JSON.parse(text)}catch{return reply(400,{error:'json'})}
 if(!map(body)||typeof body.profile!=='string'||!/^[0-9a-f]{64}$/.test(body.profile))return reply(400,{error:'profile'});
 const key='progress/v1/'+body.profile+'.json';
 if(body.action==='read'){const obj=await env.BUCKET.get(key);return reply(200,obj?{revision:obj.etag,state:await obj.json()}:{revision:null,state:null})}
 if(body.action!=='write'||!valid(body.state)||!(body.revision===null||typeof body.revision==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(body.revision)))return reply(400,{error:'state'});
 // An older tab can submit a valid snapshot without the newer per-work checkpoints.
 if(body.revision!==null && !Object.hasOwn(body.state,'paused')){
  const prior=await env.BUCKET.get(key);
  if(!prior||prior.etag!==body.revision)return reply(409,{error:'changed'});
  const saved=await prior.json();
  if(saved.paused)body.state.paused=saved.paused;
  const old=saved.session;
  if(old&&old.token!==body.state.session?.token){
   const slot=validSlot(old.slot)?old.slot:frameSessionSlot(old,WORK_TITLES);
   body.state.paused||={};
   body.state.paused[slot]={at:saved.sessionAt,session:old.finished?null:old};
  }
 }
 const obj=await env.BUCKET.put(key,JSON.stringify(body.state),{onlyIf:body.revision===null?{etagDoesNotMatch:'*'}:{etagMatches:body.revision}});
 return obj?reply(200,{revision:obj.etag}):reply(409,{error:'changed'});
}};
