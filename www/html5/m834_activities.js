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
const DESCRIPTIONS={1:'Cùng đồng đội tham gia giải đấu theo lịch sự kiện.',2:'Giải đấu theo lịch mở của máy chủ.',3:'Tham gia các trận đấu sự kiện để nhận vật phẩm.',4:'Trận đấu sự kiện với phần thưởng vật liệu và ngọc.',5:'Đối đầu Kẻ Hủy Diệt theo lịch sự kiện.',14:'Tham gia xếp hạng từ 09:00 đến 22:00 hằng ngày.',28:'Chế độ Hỏa lực theo lịch sự kiện.',32:'Chế độ Bóng lửa theo lịch sự kiện.',107:'Hàng hóa chung toàn máy chủ. Số lượng và kỳ làm mới được cập nhật trực tiếp.',137:'Dùng Vé Vòng Quay để quay thưởng; đổi Vé VP lấy trứng Tank.',135:'Vòng quay sự kiện riêng, mở theo lịch máy chủ.',7:'Quà tri ân dành cho người chơi quay trở lại.',16:'Phần thưởng online trong khung giờ cao điểm.',35:'Mua chung vật phẩm trong thời gian sự kiện.',36:'Gói đầu tư và quà theo mốc sự kiện.',42:'Phần thưởng trao theo giờ máy chủ.',124:'Quà theo cấp nhân vật, Tank và trợ thủ.',40:'Cùng tiếp lửa để mở các mốc thưởng toàn máy chủ.'};
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});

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
 initExtra(){
  Object.assign(this.surface.style,{inset:'auto',left:'94px',top:'44px',width:'812px',height:'512px'});
  this.root.classList.add('m834-activities');
  this.root.setAttribute('aria-label','Trung tâm sự kiện');
  for(const id of ['lstAct','vboxQuest','btnGoTo','cbSelected','_ActivityCenterFrame_Text3','lblTimeCount'])this.hide(id);
  this.q('btnClose').dataset.testid='activity-close';
  this.selectedActivity=C.activities[0];
  const panel=el('div',null,'m856-activity-panel');
  const sidebar=el('aside',null,'m856-activity-sidebar');
  this.eventFilter=el('select');
  this.eventFilter.dataset.testid='activity-filter';
  this.eventFilter.setAttribute('aria-label','Lọc sự kiện');
  for(const [value,label] of [['all','Tất cả sự kiện'],['available','Sự kiện có sẵn'],['locked','Sự kiện chưa mở']]){
   const option=el('option',label+' ('+filterActivities(C.activities,value).length+')');
   option.value=value;
   this.eventFilter.append(option);
  }
  this.eventFilter.onchange=()=>{
   const rows=filterActivities(C.activities,this.eventFilter.value);
   if(!rows.includes(this.selectedActivity))this.selectedActivity=rows[0];
   this.list.scrollTop=0;
   this.render();
  };
  this.list=el('div',null,'m834-activity-list');
  sidebar.append(this.eventFilter,this.list);
  const main=el('section',null,'m856-activity-main');
  this.activityDetails=el('div',null,'m856-activity-details');
  const footer=el('footer',null,'m856-activity-footer');
  this.statusLine.removeAttribute('style');
  const actions=el('div',null,'m856-activity-actions');
  this.rulesButton=this.button('Luật & điều kiện',()=>this.showSourceGuide(),'activity-source-guide');
  this.rulesButton.hidden=true;
  this.goButton=this.button('Đến sự kiện',()=>this.action('btnGoTo'),'activity-go');
  this.goButton.disabled=true;
  actions.append(this.rulesButton,this.goButton);
  footer.append(this.statusLine,actions);
  main.append(this.activityDetails,footer);
  panel.append(sidebar,main);
  this.root.append(panel);
  this.activityTimer=setInterval(()=>this.refresh(),1000);
 }
 showSourceGuide(){
  const row=this.selectedActivity,guide=sourceEventGuide(row);
  if(!guide||!this.data)return;
  const panel=this.dialog(NAMES[row.nType]||row.szName);
  panel.dataset.testid='activity-guide-dialog';
  const trial=activityImplemented(row);
  panel.append(el('p',trial?'Đã mở kỳ thử nghiệm chơi thật. Các luật chưa xác minh có cấu hình riêng được công bố trong bảng sự kiện trước khi dùng vé hoặc tiền.':'Chưa mở để chơi hoặc nhận thưởng. Các điều kiện và bảng quà bên dưới đang được đối chiếu.','m831-total'));
  panel.append(el('h3','Luật sự kiện'));
  const list=el('ul');
  for(const fact of guide.facts)list.append(el('li',fact));
  panel.append(list);
  panel.append(el('h3','Điều kiện tham gia'));
  const checks=el('ul');checks.dataset.testid='activity-conditions';panel.append(checks);
  this.updateGuideConditions();
  if(row.nId===351){
   panel.append(el('h3','Bảng 12 ô tham khảo'));
   const total=luckyRoulettePreview.reduce((sum,item)=>sum+item.weight,0);
   const table=el('table'),head=el('tr');
   for(const title of ['Vật phẩm','Số lượng','Trọng số bảng'])head.append(el('th',title));
   table.append(head);
   for(const item of luckyRoulettePreview){
    const tr=el('tr');
    tr.append(el('td',item.name+(item.requiredUses?' *':'')),el('td',item.quantity),
     el('td',item.weight.toLocaleString('vi-VN')+' / '+total.toLocaleString('vi-VN')));
    table.append(tr);
   }
   panel.append(table,el('p','* Ô Thủy Tinh có trường yêu cầu 10 lượt. Chưa thể suy ra tỷ lệ trúng thực tế khi chưa xác minh cách áp dụng điều kiện này.'),
    el('p','Nhiệm vụ đăng nhập trong bảng nguồn: 1 vé/ngày, cấp 1–99. Kỳ thử nghiệm đã mở vé lưu riêng và quay thưởng thật; xem cấu hình riêng trong bảng Vòng quay trước khi dùng vé.'));
  }
  if(row.nType===36){
   panel.append(el('h3','Quà theo ngày đã đối chiếu'));
   const table=el('table'),head=el('tr');head.append(el('th','Ngày'),el('th','Xu Khóa'));table.append(head);
   for(const reward of financeFundPreview){const tr=el('tr');tr.append(el('td',reward.day),el('td',reward.gift));table.append(tr);}
   panel.append(table,el('p','Tổng 7 ngày: 80 Xu Khóa. Bấm Đi đến sự kiện để xem kỳ thử nghiệm, mua quỹ và nhận quà thật.'));
  }
  panel.append(el('h3','Phần chưa xác minh'),el('p',guide.missing));
  if(!trial)panel.append(el('p','Sự kiện chưa mở để chơi hoặc nhận thưởng. Đủ cấp hay đúng khung giờ vẫn cần máy chủ hỗ trợ đầy đủ luật.'));
 }
 updateGuideConditions(){
  const list=this.modalPanel?.querySelector('[data-testid="activity-conditions"]');
  if(!list)return;
  const state=this.client.state;
  const checks=sourceEventChecklist(this.selectedActivity,{phase:state?.play?.phase,level:state?.meta?.character?.level,
   tanks:state?.meta?.tanks,serverSeconds:nativeServerSeconds(this)});
  const signature=JSON.stringify(checks);
  if(list.dataset.conditions===signature)return;
  list.dataset.conditions=signature;
  list.replaceChildren(...checks.map(check=>{
   const label={pass:'Đạt',fail:'Chưa đạt',unknown:'Chưa xác minh'}[check.state];
   const item=el('li',label+' · '+check.label);item.dataset.condition=check.id;item.dataset.state=check.state;return item;
  }));
 }
 closeModal(){
  const sourceGuide=this.modalPanel?.dataset.testid==='activity-guide-dialog';
  super.closeModal();
  if(sourceGuide&&this.rulesButton?.isConnected)this.rulesButton.focus({preventScroll:true});
 }
 render(){
  if(!this.data)return;
  const viewKey=JSON.stringify([this.eventFilter.value,this.selectedActivity?.nId]);
  if(viewKey===this.viewKey){this.refresh();return;}
  this.viewKey=viewKey;
  const scroll=this.list.scrollTop;
  const activities=filterActivities(C.activities,this.eventFilter.value);
  const repeated=new Set(activities.filter((activity,index)=>activities.slice(0,index).some(other=>other.nType===activity.nType)).map(row=>row.nType));
  this.list.replaceChildren(...activities.map(activity=>{
   const row=el('div');
   row.dataset.activity=activity.nId;
   const name=NAMES[activity.nType]||activity.szName;
   const button=el('button',null,'m856-activity-entry');
   button.type='button';
   button.setAttribute('aria-pressed',String(activity===this.selectedActivity));
   button.append(el('strong',name));
   if(repeated.has(activity.nType)){
    const schedule=sourceCompetition(activity.nId)?.text;
    if(schedule)button.append(el('span',schedule));
   }
   button.onclick=()=>{
    this.selectedActivity=activity;
    this.render();
    this.list.querySelector('[data-activity="'+activity.nId+'"] button')?.focus({preventScroll:true});
   };
   row.append(button);
   return row;
  }));
  this.list.scrollTop=scroll;
  const row=this.selectedActivity;
  this.activityDetails.replaceChildren();
  this.rulesButton.hidden=!row||!sourceEventGuide(row);
  if(!row){
   this.route=null;
   this.goButton.disabled=true;
   this.activityDetails.append(el('h2','Không có sự kiện phù hợp'),el('p','Chọn bộ lọc khác để xem các sự kiện.'));
   this.notice('');
   return;
  }
  const name=NAMES[row.nType]||row.szName;
  const prizes=sourceCompetitionPrizes(row.nType);
  const description=row.nId===8?'Cùng đánh vào HP chung của Kẻ Hủy Diệt. Gây sát thương để nhận quà khi lượt đấu kết thúc.'
   :unpublishedRules[row.nId]||(prizes?'Ba trận đầu ngày có thưởng thêm theo bảng gốc.':DESCRIPTIONS[row.nType])
   ||'Sự kiện được mở theo lịch máy chủ.';
  this.activityDetails.scrollTop=0;
  const meta=el('dl',null,'m856-activity-meta');
  meta.append(el('dt','Cấp yêu cầu'),el('dd',sourceEventMinimumLevel(row)),el('dt','Thời gian'),el('dd',activityTime(row)));
  const rewards=el('div',null,'m856-activity-rewards');
  this.activityDetails.append(el('h2',name),meta,el('h3','Quy tắc'),el('p',description),el('h3','Phần thưởng'),rewards);
  const garage=this.assets.garage.items;
  if(prizes){
   for(const [index,[silver,exp,items]] of prizes.entries()){
    const materials=items.map(([id,count])=>{
     const name=garage[id]?.name||(id===3000001?'Mảnh giáp sắt':'Hoàng ngọc');
     return name+' ×'+count;
    }).join(' · ');
    const line=el('p',`Trận ${index+1} · ${silver.toLocaleString('vi-VN')} Bạc · ${exp} EXP · ${materials}`);
    rewards.append(line);
   }
  }else if(row.nId===99036){
   const line=el('p','Ngày 1: 20 Xu Khóa · Ngày 2–7: 10 Xu Khóa/ngày.');
   rewards.append(line);
  }else if(!unpublishedRules[row.nId]){
   const eventRewards=row.nId===8?WORLD_BOSS_REWARDS.map(reward=>({
    name:reward.name+(reward.count>1?' ×'+reward.count:''),art:this.assets.get('zh_CN/icon/item/'+reward.icon),
   })):String(row.szDropItems||'').split('$').map(id=>garage[id]).filter(Boolean).map(item=>({
    name:item.name,art:this.assets.get(item.icon),
   }));
   for(const {name,art} of eventRewards){
    if(!art)continue;
    const tile=el('div',null,'m834-activity-reward'),image=el('img');
    image.src=art.url;image.alt='';
    tile.append(image,el('span',name));tile.title=name;rewards.append(tile);
   }
  }
  if(!rewards.childElementCount)rewards.append(el('p',sourceEventGuide(row)?'Xem bảng luật và điều kiện để biết quà của sự kiện.':'Xem quà hiện có trong bảng sự kiện.'));
  this.refresh();
 }
 refresh(){
  this.updateGuideConditions();
  const row=this.selectedActivity;
  if(!row)return;
  const state=this.client.state,seconds=nativeServerSeconds(this);
  const {route,detailsRoute,message}=activityAvailability(row,{
   phase:state?.play?.phase,level:state?.meta?.character?.level||1,hour:seconds===null?null:vnHour(seconds),serverSeconds:seconds,
  });
  this.route=this.data&&(route||detailsRoute);
  this.goButton.disabled=!this.route;
  this.goButton.textContent=detailsRoute?'Xem sự kiện':'Đến sự kiện';
  const competition=sourceCompetition(row.nId,seconds);
  let detail=message;
  if(competition&&state?.play?.phase==='lobby'){
   if((state.meta?.character?.level||1)<competition.level)detail=`Cần cấp ${competition.level} · Chưa mở thi đấu.`;
   else if(competition.inWindow)detail=['team_ladder','team_cup'].includes(route)?'Đang mở đăng ký thi đấu · Xem luật và đội hình.':route==='firepower'?'Đang mở ghép Hỏa lực · Xem luật và tìm trận 5v5.':route==='pvp_drop'?'Đang mở thưởng thử nghiệm · Xem luật và tạo đội ghép ngẫu nhiên.':
    route==='happy'||route==='fireball'?'Đang mở thi đấu · Xem luật và tìm trận.':'Đúng khung giờ nguồn · Máy chủ chưa mở thi đấu.';
   else if(detailsRoute==='team_ladder'||detailsRoute==='team_cup')detail=message+' Có thể đăng ký đội hình và xem bảng xếp hạng.';
   else if(detailsRoute)detail=message+' Có thể xem luật và phần thưởng.';
  }
  if(this.data&&this.statusLine.textContent!==detail)this.notice(detail);
 }
 action(id){if(id==='btnClose')return this.onClose();if(id==='btnGoTo'){this.refresh();if(this.route)this.onNavigate(this.route);}}
 dispose(){clearInterval(this.activityTimer);super.dispose();}
}
