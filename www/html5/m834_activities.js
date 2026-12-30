import {M831Events} from './m831_events.js';
import {GIFTS_NATIVE_CATALOG as C} from './m834_gifts_catalog.js';
import {nativeServerSeconds} from './m84_character.js';
import {WORLD_BOSS_REWARDS} from './m81330_worldboss_ui.js';
import {sourceCompetition,sourceCompetitionPrizes,sourceEventGuide,sourceEventChecklist,sourceEventMinimumLevel,luckyRoulettePreview,financeFundPreview} from './m834_original_rules.js';

const unpublishedRules={
 1:'Đã mở Đấu đội: đăng ký 5 người cùng đội Guild, thách đấu đội xếp trên trong 10 hạng. Xem phần cấu hình riêng và phần thưởng.',
 2:'Đã mở Siêu giải đấu thử nghiệm 4 đội: bán kết và chung kết, phần thưởng qua Hòm thư. Quy mô nhánh và quà cup là cấu hình riêng.',
 4:'Đã mở thưởng Tăng rơi PvP thử nghiệm cho trận ghép ngẫu nhiên. Gói cơ sở, giới hạn và điều kiện thời lượng là cấu hình riêng.',
 6:'Đã mở thưởng Tăng rơi PvP thử nghiệm cho trận ghép ngẫu nhiên. Xem luật và quà trước khi tham gia.',
 7:'Đã mở thưởng Tăng rơi PvP thử nghiệm cho trận ghép ngẫu nhiên. Xem luật và quà trước khi tham gia.',
 351:'Đã mở vòng quay kỳ thử nghiệm: nhận vé, quay 1/10 lượt, mở trứng. Xem cấu hình riêng trước khi dùng vé.',
 99007:'Đã mở đợt quay lại: theo dõi vắng mặt, quà chào mừng và nhiệm vụ đăng nhập/thắng xếp hạng. Lịch và quà là cấu hình riêng.',
 99016:'Đã mở các đợt 19:30–21:30, cần kết nối game tại mốc. Lịch và quà là cấu hình riêng.',
 99035:'Đã mở Mua chung kỳ thử nghiệm: quà bảo đảm vào túi, giải chính qua Hòm thư. Xem rõ luật trước khi mua.',
 99036:'Đã mở kỳ thử nghiệm: mua quỹ, nhận quà 7 ngày. Lịch và Xu Vàng thanh toán là cấu hình riêng; xem rõ thể lệ trước khi mua.',
 99042:'Đã mở quà online 5/15/30 phút, thời gian do máy chủ ghi nhận. Mốc và quà là cấu hình riêng.',
};

const NAMES={1:'Đấu đội',2:'Siêu giải đấu',3:'Giải đấu vui vẻ',4:'Tăng rơi PvP',5:'Kẻ Hủy Diệt',14:'Xếp hạng',28:'Hỏa lực',32:'Bóng lửa'};
// The saved event table provides no Vietnamese item-name translation for this
// exact gift. Keep its icon and ID binding, and localize only the known label.
const ITEM_NAMES={2009038:'Hòm quà tiêu dùng tháng 9'};
const DESCRIPTIONS={1:'Cùng đồng đội tham gia giải đấu theo lịch sự kiện.',2:'Giải đấu theo lịch mở của máy chủ.',3:'Tham gia các trận đấu sự kiện để nhận vật phẩm.',4:'Trận đấu sự kiện với phần thưởng vật liệu và ngọc.',5:'Đối đầu Kẻ Hủy Diệt theo lịch sự kiện.',14:'Tham gia xếp hạng từ 09:00 đến 22:00 hằng ngày.',28:'Chế độ Hỏa lực theo lịch sự kiện.',32:'Chế độ Bóng lửa theo lịch sự kiện.',107:'Hàng hóa chung toàn máy chủ. Số lượng và kỳ làm mới được cập nhật trực tiếp.',137:'Dùng Vé Vòng Quay để quay thưởng; đổi Vé VP lấy trứng Tank.',135:'Vòng quay sự kiện riêng, mở theo lịch máy chủ.',7:'Quà tri ân dành cho người chơi quay trở lại.',16:'Phần thưởng online trong khung giờ cao điểm.',35:'Mua chung vật phẩm trong thời gian sự kiện.',36:'Gói đầu tư và quà theo mốc sự kiện.',42:'Phần thưởng trao theo giờ máy chủ.',124:'Quà theo cấp nhân vật, Tank và trợ thủ.',40:'Cùng tiếp lửa để mở các mốc thưởng toàn máy chủ.'};
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});

function attachActivityScroll(container,viewport,assets){
 const urls=Object.fromEntries(['up','down','block','bk'].map(kind=>[kind,assets.get(`flow.scrollbar_${kind}`)?.url]));
 if(Object.values(urls).some(url=>!url))return {sync(){},dispose(){}};
 const track=el('div',null,'dark-scroll-track');
 Object.assign(track.style,{position:'absolute',left:'230px',top:'83px',width:'18px',height:'392px',zIndex:'3',transformOrigin:'0 0',background:`#04537f url("${urls.bk}") center/100% 100%`,pointerEvents:'auto'});
 viewport.classList.add('dark-scroll-content','dark-bbd-scroll');
 Object.assign(viewport.style,{display:'flex',flexDirection:'column',overflowY:'auto',overflowX:'hidden',scrollbarWidth:'none'});
 const button=(kind,label)=>{const node=el('button');node.type='button';node.title=label;node.setAttribute('aria-label',label);node.dataset.testid=`activity-native-scroll-${kind}`;Object.assign(node.style,{position:'absolute',left:'0',width:'18px',height:'18px',padding:'0',border:'0',background:`#08abd9 url("${urls[kind]}") center/100% 100% no-repeat`,touchAction:'none'});track.append(node);return node;};
 const up=button('up','Lên'),down=button('down','Xuống'),thumb=button('block','Kéo để cuộn');down.style.bottom='0';thumb.style.backgroundColor='#00aaf6';
 const abort=new AbortController(),height=392,step=77;
 const metrics=()=>{const client=viewport.clientHeight,max=Math.max(0,viewport.scrollHeight-client),travel=height-36,thumbHeight=Math.max(18,Math.round(travel*client/Math.max(1,client+max)));return{client,max,travel,thumbHeight,range:Math.max(1,travel-thumbHeight)};};
 const sync=()=>{const m=metrics();thumb.style.height=`${m.thumbHeight}px`;thumb.hidden=!m.max;thumb.style.top=`${18+(m.max?m.range*viewport.scrollTop/m.max:0)}px`;};
 up.addEventListener('click',()=>{viewport.scrollTop-=step;},{signal:abort.signal});down.addEventListener('click',()=>{viewport.scrollTop+=step;},{signal:abort.signal});
 viewport.addEventListener('scroll',sync,{passive:true,signal:abort.signal});
 track.addEventListener('wheel',event=>{if(!event.ctrlKey){event.preventDefault();viewport.scrollTop+=step*Math.sign(event.deltaY);}},{passive:false,signal:abort.signal});
 track.addEventListener('click',event=>{event.stopPropagation();if(event.target!==track)return;const rect=track.getBoundingClientRect(),scale=height/Math.max(1,rect.height),local=(event.clientY-rect.top)*scale;viewport.scrollTop+=viewport.clientHeight*(local>thumb.offsetTop?1:-1);},{signal:abort.signal});
 thumb.addEventListener('pointerdown',event=>{event.preventDefault();thumb.setPointerCapture(event.pointerId);const rect=track.getBoundingClientRect(),scale=height/Math.max(1,rect.height),startY=event.clientY,startScroll=viewport.scrollTop,m=metrics(),scrollPerPixel=scale*m.max/m.range;const move=next=>{viewport.scrollTop=startScroll+(next.clientY-startY)*scrollPerPixel;};const end=()=>{thumb.removeEventListener('pointermove',move);thumb.removeEventListener('lostpointercapture',end);};thumb.addEventListener('pointermove',move,{signal:abort.signal});thumb.addEventListener('lostpointercapture',end,{once:true,signal:abort.signal});},{signal:abort.signal});
 container.append(track);const observer=new ResizeObserver(sync);observer.observe(viewport);sync();
 return {sync,dispose:()=>{abort.abort();observer.disconnect();track.remove();}};
}

const alwaysOpen={309:'mystery',990040:'bonfire',350:'wheel',99124:'growth',99036:'finance',351:'roulette14',99035:'cloud',99007:'returning',99016:'online_peak',99042:'online_rewards',4:'pvp_drop',6:'pvp_drop',7:'pvp_drop',1:'team_ladder',2:'team_cup',401:'firepower',402:'firepower',3:'happy',5:'happy',403:'fireball',404:'fireball'};
const scheduledPanels=new Set(['pvp_drop','team_ladder','team_cup','firepower','happy','fireball']);
export function activityImplemented(row){return row.nId===39||row.nId===8||Object.hasOwn(alwaysOpen,row.nId);}
export function filterActivities(rows,filter){
 return rows.filter(row=>filter==='available'?activityImplemented(row):filter==='locked'?!activityImplemented(row):true);
}
const vnHour=seconds=>Math.floor(seconds/3600+7)%24;
export function activityAvailability(row,{phase='lobby',level=1,hour=null,serverSeconds=null}={}){
 if(phase!=='lobby')return {route:null,message:'Về sảnh để tham gia sự kiện.'};
 const route=row.nId===39?'ranked':row.nId===8?'worldboss':alwaysOpen[row.nId];
 if(!route)return {route:null,message:'Sự kiện này chưa mở trên máy chủ.'};
 const minLevel=sourceEventMinimumLevel(row);
 if(level<minLevel)return {route:null,message:`Cần đạt cấp ${minLevel} để tham gia.`};
 if(route==='ranked'){
  if(hour===null)return {route:null,message:'Đang đồng bộ giờ máy chủ…'};
  if(hour<9||hour>=22)return {route:null,message:'Xếp hạng mở từ 09:00 đến 22:00 giờ Việt Nam.'};
 }
 const schedule=sourceCompetition(row.nId,serverSeconds);
 if(schedule&&Number.isFinite(serverSeconds)&&schedule.inWindow===false){
  const next=schedule.next?(' Lịch tiếp theo: '+schedule.next.weekday+' '+schedule.next.time+'.'):'';
  return {route:null,detailsRoute:scheduledPanels.has(route)?route:null,message:'Ngoài giờ thi đấu của sự kiện.'+next};
 }
 return {route,message:''};
}
export function activityRoute(row,context){
 return activityAvailability(row,context).route;
}
function activityTime(row){
 if([99036,351,99035,99007,99016,99042,4,6,7,1,2].includes(row.nId))return 'Kỳ thử nghiệm · xem lịch và luật trước khi tham gia';
 const source=sourceCompetition(row.nId);
 if(source)return source.text+' (giờ Việt Nam)';
 if(unpublishedRules[row.nId])return 'Chưa có lịch mở được xác nhận';
 if(alwaysOpen[row.nId])return 'Mở cả ngày';
 if(row.nId===39)return 'Hằng ngày 09:00–22:00 (giờ Việt Nam)';
 if(row.nId===8)return 'Theo lượt · xem giờ mở trong bảng Boss Thế Giới';
 const schedule=String(row.szTimeDesc).replaceAll('每天','Hằng ngày ').replaceAll('每日','Hằng ngày ')
  .replaceAll('周六,周日','Thứ Bảy và Chủ Nhật').replaceAll('每周二、四、六','Thứ Ba, Năm, Bảy')
  .replaceAll('每周一、三、五','Thứ Hai, Tư, Sáu').replaceAll('永久','Thường xuyên')
  .replaceAll('permanent','Thường xuyên').replaceAll('#ENTER#',' · ').replaceAll('：',':').replaceAll('--','–');
 return schedule;
}

export class M834Activities extends M831Events{
 constructor(options){super({...options,mode:'activities',nativeComponent:'ActivityCenterFrame',nativeCatalog:C,stageSize:{width:1000,height:600},apiBase:'/api/netzone-gifts/',storagePrefix:'bb-m834-activities:'});this.onNavigate=options.onNavigate||(()=>{});}
 notice(text,error=false){
  super.notice(text,error);
  if(this.mode==='activities'&&!this.data&&text){const desc=this.q?.('txtQuestDesc');if(desc)desc.textContent=text;}
 }
 initExtra(){
  Object.assign(this.surface.style,{inset:'auto',left:'94px',top:'44px',width:'812px',height:'512px'});
  this.root.classList.add('m834-activities');
  // The source root is not a control; focus remains on its native children.
  this.root.style.outline='none';
  this.root.setAttribute('aria-label','Trung tâm sự kiện');
  for(const id of ['cbSelected','_ActivityCenterFrame_Text3','lblTimeCount'])this.hide(id);
  this.q('btnClose').dataset.testid='activity-close';
  this.activities=C.activities.filter(row=>row.szTimeDesc);
  this.selectedActivity=this.activities[0]||null;
  this.list=this.q('lstAct');
  this.detail=this.q('vboxQuest');
  this.goButton=this.q('btnGoTo');
  this.goButton.dataset.testid='activity-go';
  this.goButton.setAttribute('aria-label','Đến sự kiện');
  this.list._native.flowLayout='rows';
  Object.assign(this.list.style,{display:'flex',flexDirection:'column',overflowY:'auto',overflowX:'hidden',scrollbarWidth:'none'});
  Object.assign(this.detail.style,{display:'flex',flexDirection:'column',overflowY:'auto',overflowX:'hidden'});
  // The Dark client has no visible status strip on this frame. Keep transport
  // feedback available to assistive technology without adding a new UI element.
  Object.assign(this.statusLine.style,{position:'absolute',width:'1px',height:'1px',padding:'0',margin:'-1px',overflow:'hidden',clip:'rect(0,0,0,0)',whiteSpace:'nowrap',border:'0'});
  this.activityScroll=attachActivityScroll(this.root,this.list,this.assets);
  this.activityTimer=setInterval(()=>this.refresh(),1000);
 }
 render(){
  if(!this.data)return;
  const scroll=this.list.scrollTop;
  this.list.replaceChildren(...this.activities.map(activity=>{
   const row=this.native.component('ActivityCenterItemFrame'),name=NAMES[activity.nType]||this.native.translate(activity.szName);
   row.dataset.activity=String(activity.nId);row.dataset.testid=`activity-native-row-${activity.nId}`;row.setAttribute('role','button');row.tabIndex=0;
   this.t('lblActName',name,row);const label=this.q('lblActName',row);
   Object.assign(label._native.description.properties,{width:162,height:30});
   Object.assign(label.style,{fontSize:name.length>14?'14px':'19px',textAlign:'center',textOverflow:'ellipsis',whiteSpace:'nowrap',overflow:'hidden'});label.title=name;
   this.hide('lblTime',row);this.hide('imgState',row);
   const button=this.q('chighlightbutton1',row);button.setAttribute('aria-label',name);
   const select=()=>{this.selectedActivity=activity;this.render();this.list.querySelector(`[data-activity="${activity.nId}"]`)?.focus({preventScroll:true});};
   button.setAttribute('aria-pressed',String(activity===this.selectedActivity));
   row.onclick=select;row.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();select();}};
   if(activity===this.selectedActivity)this.native.applyState(row,'SELECTED',false);
   return row;
  }));
  this.list.scrollTop=scroll;
  this.activityScroll?.sync();
  const row=this.selectedActivity;
  if(!row){
   this.route=null;
   this.goButton.disabled=true;
   return;
  }
  const name=NAMES[row.nType]||this.native.translate(row.szName);
  this.t('lblActName',name);this.t('lblStartLevel','Lv '+(row.nLevel||1));this.t('lblActTime',activityTime(row));
  const desc=this.q('txtQuestDesc');
  Object.assign(desc._native.description.properties,{height:51});
  Object.assign(desc.style,{whiteSpace:'normal',overflowY:'auto',lineHeight:'16px'});
  desc.textContent=this.activityDescription(row);
  const rewards=this.q('vboxReward');rewards.replaceChildren();rewards._native.flowLayout='rows';
  Object.assign(rewards._native.description.properties,{width:390,height:120});
  Object.assign(rewards.style,{display:'flex',flexDirection:'row',gap:'2px',overflowX:'auto',overflowY:'hidden'});
  const garage=this.assets.garage.items;
  const eventRewards=row.nId===8?WORLD_BOSS_REWARDS.map(reward=>({name:reward.name,count:reward.count,art:this.assets.get('zh_CN/icon/item/'+reward.icon)})):
  String(row.szDropItems||'').split('$').map(id=>{const item=garage[id];return {name:ITEM_NAMES[id]||item?.name,count:1,art:item?.icon&&this.assets.get(item.icon)};});
  for(const [index,{name:rewardName,count,art}] of eventRewards.entries()){
   if(!art)continue;
   const tile=this.native.component('mxml.questmission.AwardItemFrame');
   tile.dataset.testid=`activity-native-reward-${row.nId}-${index}`;
   this.t('lblRewardName',this.native.translate(rewardName)+(count>1?' ×'+count:''),tile);this.hide('lblNum',tile);
   const label=this.q('lblRewardName',tile);Object.assign(label._native.description.properties,{width:78,height:28});label._native.description.styles.bottom=28;Object.assign(label.style,{whiteSpace:'normal',lineHeight:'13px',overflow:'hidden'});
   const image=this.q('imgReward',tile);Object.assign(image._native.description.properties,{width:44,height:44});image._native.description.styles.verticalCenter=-26;this.native.setImage(image,art);rewards.append(tile);
  }
  this.native.layout();this.refresh();
 }
 activityDescription(row){
  const translated=this.native.translate(row.szDesc||'');
  // The saved descriptor catalog contains no locale map for the original
  // Chinese activity descriptions. Keep the existing Vietnamese project
  // summary when translation is unavailable; never surface raw glyphs as if
  // they were translated Dark copy.
  const source=/[\u3400-\u9fff]/.test(translated)?'':translated;
  const guide=sourceEventGuide(row),parts=[source||DESCRIPTIONS[row.nType]||'Sự kiện được mở theo lịch máy chủ.'];
  if(unpublishedRules[row.nId])parts.push(unpublishedRules[row.nId]);
  if(guide){
   if(guide.facts?.length)parts.push(...guide.facts);
   if(guide.missing)parts.push(guide.missing);
   const checks=sourceEventChecklist(row,{phase:this.client.state?.play?.phase,level:this.client.state?.meta?.character?.level,
    tanks:this.client.state?.meta?.tanks,serverSeconds:nativeServerSeconds(this)});
   if(checks.length)parts.push(checks.map(check=>({pass:'Đạt',fail:'Chưa đạt',unknown:'Chưa xác minh'}[check.state]+' · '+check.label)).join('\n'));
  }
  if(row.nId===8)parts.push('Cùng đánh vào HP chung của Kẻ Hủy Diệt. Gây sát thương để nhận quà khi lượt đấu kết thúc.');
  const prizes=sourceCompetitionPrizes(row.nType);
  if(prizes){
   const garage=this.assets.garage.items;
   parts.push('Thưởng tham khảo ba trận đầu: '+prizes.map(([silver,exp,items],index)=>{
    const material=items.map(([id,count])=>`${garage[id]?.name||(id===3000001?'Mảnh giáp sắt':'Hoàng ngọc')} ×${count}`).join(' · ');
    return `trận ${index+1}: ${silver.toLocaleString('vi-VN')} Bạc · ${exp} EXP · ${material}`;
   }).join(' | '));
  }
  if(row.nId===351){
   const total=luckyRoulettePreview.reduce((sum,item)=>sum+item.weight,0);
   parts.push('Bảng 12 ô tham khảo (trọng số nguồn): '+luckyRoulettePreview.map(item=>`${item.name} ×${item.quantity} · ${item.weight.toLocaleString('vi-VN')}/${total.toLocaleString('vi-VN')}${item.requiredUses?' · yêu cầu 10 lượt':''}`).join(' | '));
   parts.push('Chưa thể suy ra tỷ lệ trúng thực tế khi chưa xác minh cách áp dụng điều kiện lượt quay.');
  }
  if(row.nType===36)parts.push('Quà quỹ theo ngày: '+financeFundPreview.map(reward=>`ngày ${reward.day} · ${reward.gift} Xu Khóa`).join(' | '),'Tổng 7 ngày: 80 Xu Khóa. Kỳ, thanh toán và ngày bắt đầu nhận thưởng đang dùng cấu hình riêng.');
  return parts.filter(Boolean).join('\n\n');
 }
 refresh(){
  const row=this.selectedActivity;
  if(!row)return;
  const state=this.client.state,seconds=nativeServerSeconds(this);
  const {route,detailsRoute,message}=activityAvailability(row,{
   phase:state?.play?.phase,level:state?.meta?.character?.level||1,hour:seconds===null?null:vnHour(seconds),serverSeconds:seconds,
  });
  this.route=this.data&&(route||detailsRoute);
  this.goButton.disabled=!this.route;
  this.goButton.setAttribute('aria-label',detailsRoute?'Xem sự kiện':route?'Đến sự kiện':message||'Sự kiện chưa mở');
  this.goButton.title=detailsRoute?'Xem sự kiện':route?'Đến sự kiện':message||'Sự kiện chưa mở';
  const competition=sourceCompetition(row.nId,seconds);
  let detail=message;
  if(competition&&state?.play?.phase==='lobby'){
   if((state.meta?.character?.level||1)<competition.level)detail=`Cần cấp ${competition.level} · Chưa mở thi đấu.`;
   else if(competition.inWindow)detail=['team_ladder','team_cup'].includes(route)?'Đang mở đăng ký thi đấu · Xem luật và đội hình.':route==='firepower'?'Đang mở ghép Hỏa lực · Xem luật và tìm trận 5v5.':route==='pvp_drop'?'Đang mở thưởng thử nghiệm · Xem luật và tạo đội ghép ngẫu nhiên.':
    route==='happy'||route==='fireball'?'Đang mở thi đấu · Xem luật và tìm trận.':'Đúng khung giờ nguồn · Máy chủ chưa mở thi đấu.';
   else if(detailsRoute==='team_ladder'||detailsRoute==='team_cup')detail=message+' Có thể đăng ký đội hình và xem bảng xếp hạng.';
   else if(detailsRoute)detail=message+' Có thể xem luật và phần thưởng.';
  }
  if(this.data&&detail&&row){const node=this.q('txtQuestDesc'),described=this.activityDescription(row),text=described.includes(detail)?described:described+'\n\n'+detail;if(node.textContent!==text)node.textContent=text;}
 }
 action(id){if(id==='btnClose')return this.onClose();if(id==='btnGoTo'){this.refresh();if(this.route)this.onNavigate(this.route);}}
 dispose(){clearInterval(this.activityTimer);this.activityScroll?.dispose();super.dispose();}
}
