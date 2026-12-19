import {NORMAL_TICK_MS} from './battle_effects.js';
import {serverTimeAt} from './combat_state.js';
const names={super:'Cầu lớn',scatter:'Tỏa 3',strong:'Đẩy mạnh',rapid:'Liên xạ',blink:'Dịch chuyển',haste:'Tăng tốc',blackhole:'Hố đen',reflect:'Phản xạ',hook:'Móc kéo',wave:'Sóng đẩy'};
export const arenaRemaining=(state,now)=>state.arenaEvent?Math.max(0,(state.arenaEvent.end-Number(serverTimeAt(state,now)))/1000):null;
export function arenaRanking(state){return Object.entries(state.happyScores||{}).map(([id,score])=>({id:Number(id),score:score/1000,name:state.characters.find(c=>c.accountId===Number(id))?.name||String(id)})).sort((a,b)=>b.score-a.score||a.id-b.id);}
export function drawArenaWorld(view,state,now){
 const event=state.arenaEvent;if(!event)return;
 const c=view.context,z=view.camera.zoom,to=(x,y)=>view.screenPoint(x,y);c.save();
 for(const [l,t,r,b] of event.lava){const a=to(l,t),e=to(r,b);c.fillStyle='rgba(255,60,0,.45)';c.fillRect(a.x,a.y,e.x-a.x,e.y-a.y);c.strokeStyle='#ffc16a';c.lineWidth=2;c.strokeRect(a.x,a.y,e.x-a.x,e.y-a.y);}
 for(const area of event.areas){const p=to(area.x,area.y);c.fillStyle='#1e002b88';c.strokeStyle='#d785ff';c.beginPath();c.arc(p.x,p.y,area.radius*z,0,Math.PI*2);c.fill();c.stroke();}
 for(const drop of event.drops){
  const p=to(drop.x,drop.y);if(p.x< -70||p.y< -70||p.x>view.width+70||p.y>view.height+70)continue;
  const asset=view.prepared.catalog.arenaPresentation?.pointIcons?.[drop.template],image=asset&&view.store.image(asset);
  if(drop.kind==='points'&&image)view.surface.draw(image,{x:p.x,y:p.y,sw:image.width,sh:image.height,width:42*z,height:42*z});
  else{c.fillStyle='#22345bdd';c.strokeStyle='#ffdb6a';c.beginPath();c.arc(p.x,p.y,24*z,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#fff';c.font=`bold ${Math.max(10,12*z)}px Arial`;c.textAlign='center';c.fillText(names[drop.kind]||'Đạo cụ',p.x,p.y+4);}
 }c.restore();
}
export function drawArenaProjectile(view,state,bullet,now,layer){
 if(state.arenaEvent?.mode!=='fireball'||![1040061,1040071,1040081,1040091,1040101].includes(bullet.templateId))return false;
 if(layer!=='above-actors')return true;
 const end={x:bullet.destX,y:bullet.destY},distance=Math.hypot(end.x-bullet.startX,end.y-bullet.startY),t=bullet.speed>0?Math.max(0,Math.min(1,(now-bullet.startedAt)*bullet.speed/1000/Math.max(1,distance))):1;
 const p=view.screenPoint(bullet.startX+(end.x-bullet.startX)*t,bullet.startY+(end.y-bullet.startY)*t);
 const meta=view.prepared.catalog.arenaPresentation?.fireballSprites?.[bullet.templateId]||view.prepared.catalog.arenaPresentation?.fireballSprites?.[1040061],image=meta&&view.store.image(meta.asset);
 if(image){const w=image.width/meta.frames,frame=Math.floor((now-bullet.startedAt)/(NORMAL_TICK_MS*(Number(view.prepared.catalog.exhibits?.[bullet.templateId===1040091?59402:bullet.templateId===1040071?59403:59401]?.nBulletRefreshFrame)||1)))%meta.frames,scale=(meta.scale||1)*view.camera.zoom;
  view.surface.draw(image,{sx:frame*w,sy:0,sw:w,sh:image.height,x:p.x,y:p.y,width:60*scale,height:100*scale,rotation:Math.atan2(end.y-bullet.startY,end.x-bullet.startX)+Math.PI/2});
 }return true;
}
export function drawArenaHud(view,state){
 const event=state.arenaEvent;if(!event)return;
 const c=view.context;c.save();c.font='bold 13px Arial';c.textAlign='left';c.fillStyle='#08233ee8';const w=Math.min(310,view.width-16),x=(view.width-w)/2;c.fillRect(x,72,w,event.santa?68:event.mode==='happy'?48:64);c.fillStyle='#fff0a5';
 if(event.mode==='happy'){
  const rank=arenaRanking(state),mine=rank.findIndex(r=>r.id===state.selfAccountId);c.fillText(`Vui vẻ · ${mine>=0?rank[mine].score:0} điểm · Hạng ${mine>=0&&rank[mine].score>0?mine+1:'—'}`,x+10,90);
  c.font='12px Arial';c.fillStyle='white';c.fillText(rank.slice(0,3).map((r,i)=>`${i+1}. ${r.name.slice(0,12)}: ${r.score}`).join(' · '),x+10,109,w-20);
  if(event.santa){c.fillStyle='#fff0a5';c.fillText(`Santa · Wave ${event.santa.wave}/3 · Lịch chuyển wave thử nghiệm`,x+10,129,w-20);
   const notice=event.santa.notice;if(notice&&Number(serverTimeAt(state,performance.now()))<notice.end){
    const nw=Math.min(390,view.width-16);c.fillStyle='#08233eee';c.fillRect((view.width-nw)/2,148,nw,30);c.fillStyle='white';c.textAlign='center';c.fillText(notice.text,view.width/2,168,nw-16);
   }
  }
 }else{
  const load=event.loadouts.find(r=>r.objectId===state.selfObjectId),q={1040061:'Thường',1040071:'Cầu lớn',1040081:'Tỏa 3',1040091:'Đẩy mạnh',1040101:'Liên xạ'};
  c.fillText('Bóng lửa · Đấu trường riêng · Tránh vùng dung nham',x+10,90);c.font='12px Arial';c.fillStyle='white';c.fillText(`Q / Chuột: ${q[load?.q]||'Thường'}${load?.qUses?' ×'+load.qUses:''} · Space: ${names[load?.space]||'Chiêu tank'}`,x+10,109);c.fillText('Nhặt đạo cụ để thay Q hoặc Space · HP ×3',x+10,126);
 }c.restore();
}
