// Presentation only. The server owns scores, drops, loadouts and arena rules.
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function readArenaPresentation(bytes){
 if(bytes.length>16000)throw new RangeError('Arena presentation exceeds bound');
 let p;try{p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new RangeError('Invalid arena presentation');}
 const point=r=>finite(r.x,0,10000)&&finite(r.y,0,10000);
 const keys=p&&Object.keys(p).filter(k=>k!=='santa').sort().join();
 const santa=p?.santa;
 const waveOk=santa===undefined||(p.mode==='happy'&&santa&&Object.keys(santa).sort().join()==='begin,end,notice,wave'
  &&Number.isInteger(santa.wave)&&santa.wave>=0&&santa.wave<=3&&finite(santa.begin,p.begin,p.end)&&finite(santa.end,santa.begin,p.end)
  &&(santa.notice===null||(santa.notice&&Object.keys(santa.notice).sort().join()==='end,id,text'
   &&[3101,3102,3103,3104,3105].includes(santa.notice.id)&&typeof santa.notice.text==='string'&&santa.notice.text.length<=200&&finite(santa.notice.end,santa.begin,santa.end))));
 if(!p||keys!=='areas,begin,drops,end,lava,loadouts,mode,sceneId,v'||!waveOk||p.v!==1||!Number.isInteger(p.sceneId)||p.sceneId<1||!['happy','fireball'].includes(p.mode)
  ||!finite(p.begin,0,1e15)||!finite(p.end,p.begin,p.begin+900000)
  ||!Array.isArray(p.drops)||p.drops.length>24||!p.drops.every(r=>Number.isInteger(r.id)&&r.id>0&&point(r)&&finite(r.end,0,1e15)&&finite(r.value,0,40)&&Number.isInteger(r.template)&&['points','super','scatter','strong','rapid','blink','haste','blackhole','reflect','hook','wave'].includes(r.kind))
  ||!Array.isArray(p.lava)||p.lava.length>4||!p.lava.every(r=>Array.isArray(r)&&r.length===4&&r.every(v=>finite(v,0,10000))&&r[0]<r[2]&&r[1]<r[3])
  ||!Array.isArray(p.areas)||p.areas.length>10||!p.areas.every(r=>point(r)&&finite(r.radius,1,1000)&&finite(r.end,0,1e15))
  ||!Array.isArray(p.loadouts)||p.loadouts.length>10||!p.loadouts.every(r=>Number.isInteger(r.objectId)&&r.objectId>0&&[1040061,1040071,1040081,1040091,1040101].includes(r.q)&&Number.isInteger(r.qUses)&&r.qUses>=0&&r.qUses<=3&&['','blink','haste','blackhole','reflect','hook','wave'].includes(r.space)))throw new RangeError('Unreviewed arena presentation');
 return p;
}
