import {M831Events,eventQuantity,receiptText} from './m831_events.js';

const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:String(text)});
const when=seconds=>new Date(seconds*1000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
const fmt=n=>Number(n).toLocaleString('vi-VN');
export const campaignQuantity=(text,remaining)=>eventQuantity(text,Math.min(20,remaining));
const rewardText=rows=>rows.map(r=>r.name+' ×'+fmt(r.quantity)).join(' · ');

export class M836Campaigns extends M831Events{
 constructor(options){super({...options,mode:options.mode||'roulette14',nativeComponent:'GrowthGiftFrame',stageSize:{width:902,height:592},apiBase:options.apiBase||'/api/source-campaigns/',storagePrefix:options.storagePrefix||'bb-source-campaign-pending:'});this.onMode=options.onMode||(()=>{});this.onMailbox=options.onMailbox||(()=>{});this.onPvp=options.onPvp||(()=>{});this.toolId=Number(options.initialToolId)||8000245;this.toolVip=false;}
 initExtra(){
  this.root.setAttribute('aria-label',this.mode==='pvp_drop'?'Tăng rơi PvP':['returning','online_peak','online_rewards','pvp_drop'].includes(this.mode)?'Quà online và người chơi quay lại':this.mode==='event_tools'?'Dùng đạo cụ vòng quay':this.mode==='cloud'?'Mua chung · Kỳ thử nghiệm':'Vòng quay may mắn · Kỳ thử nghiệm');
  const close=this.q('btnClose');this.root.append(close);close.dataset.testid='campaign-close';
  Object.assign(close._native.description.properties,{x:850,y:14,width:24,height:24});
  for(const child of [...this.root.children])if(![close,this.statusLine,this.retry].includes(child))child.hidden=true;
  Object.assign(this.root.style,{background:'#135c87',border:'2px solid #80daff',borderRadius:'18px',boxSizing:'border-box'});
  Object.assign(this.statusLine.style,{left:'45px',top:'526px',width:'800px',height:'30px',whiteSpace:'normal'});
  Object.assign(this.retry.style,{left:'610px',top:'555px',width:'235px',height:'28px'});
  this.body=el('section');this.body.dataset.testid='campaign-panel';
  Object.assign(this.body.style,{position:'absolute',left:'42px',top:'30px',width:'816px',height:'486px',overflow:'auto',color:'white',font:'14px/1.4 Arial'});
  this.root.append(this.body);this.controls=[];
 }
 control(text,id,action,enabled=true){
  const b=this.button(text,action,id);b.style.margin='2px 5px 2px 0';this.controls.push({b,enabled});return b;
 }
 paragraph(text){const p=el('p',text);p.style.margin='5px 0';return p;}
 disclosure(id,title){
  const section=el('details');section.dataset.testid=id;section.append(el('summary',title));return section;
 }
 render(){
  if(!this.data)return;
  const scroll=this.body.scrollTop,active=document.activeElement;
  const focused=this.body.contains(active)?active.dataset.testid:null;
  const focusedSummary=active?.tagName==='SUMMARY'&&this.body.contains(active)?active.parentElement.dataset.testid:null;
  const expanded=new Map([...this.body.querySelectorAll('details[data-testid]')].map(node=>[node.dataset.testid,node.open]));
  this.body.replaceChildren();this.controls=[];
  this.renderContent();
  for(const node of this.body.querySelectorAll('details[data-testid]')){
   if(expanded.has(node.dataset.testid))node.open=expanded.get(node.dataset.testid);
  }
  this.refresh();
  const focusKey=focused||focusedSummary;
  if(focusKey){
   const node=this.body.querySelector(`[data-testid="${CSS.escape(focusKey)}"]`);
   (focusedSummary?node?.querySelector('summary'):node)?.focus({preventScroll:true});
  }
  this.body.scrollTop=scroll;
 }
 renderContent(){
  const data=this.data;
  const title=el('h2',this.mode==='pvp_drop'?'TĂNG RƠI PVP · KỲ THỬ NGHIỆM':['returning','online_peak','online_rewards','pvp_drop'].includes(this.mode)?'QUÀ ONLINE / NGƯỜI CHƠI QUAY LẠI':this.mode==='event_tools'?'DÙNG VÉ SIÊU QUAY / QUẢ CẦU THẦN BÍ':this.mode==='cloud'?'MUA CHUNG · KỲ THỬ NGHIỆM':'VÒNG QUAY MAY MẮN · KỲ THỬ NGHIỆM');title.style.margin='0 0 5px';this.body.append(title);
  const tabs=el('div');tabs.append(this.control('Vòng quay','campaign-tab-roulette',()=>this.onMode('roulette14')),this.control('Mua chung','campaign-tab-cloud',()=>this.onMode('cloud')),
   this.control('Dùng đạo cụ','campaign-tab-tools',()=>this.onMode('event_tools')),this.control('Quà online / Quay lại','campaign-tab-welfare',()=>this.onMode('online_rewards')),this.control('PvP tăng rơi','campaign-tab-pvp',()=>this.onMode('pvp_drop')),this.control('Hòm thư','campaign-mailbox',()=>this.onMailbox()));this.body.append(tabs);
  const period=['returning','online_peak','online_rewards','pvp_drop'].includes(this.mode)?'Theo lịch riêng của từng sự kiện':this.mode==='event_tools'?'Đạo cụ sử dụng từ túi của nhân vật':`Hết kỳ: ${when(data.endsAt)} (VN)`;
  const money=this.paragraph(`Xu Vàng: ${fmt(data.currency[0])} · Bạc: ${fmt(data.currency[1])} · Xu Khóa: ${fmt(data.currency[2])} · ${period}`);
  money.dataset.testid='campaign-wallet';this.body.append(money);
  const rules=this.disclosure('campaign-rules','Luật nguồn & cấu hình riêng của kỳ thử nghiệm');
  rules.append(this.paragraph(this.mode==='pvp_drop'?'Lịch và đường vào ghép PvP có trong source. Gói vật liệu, hạn mức và điều kiện thời lượng là cấu hình riêng vì thiếu bảng rơi PK.':['returning','online_peak','online_rewards','pvp_drop'].includes(this.mode)?'Các mục này dùng lịch, điều kiện và phần thưởng cấu hình riêng vì source hiện có thiếu bảng máy chủ. Xem thể lệ cụ thể bên dưới.':this.mode==='event_tools'?'Xem bảng thưởng, cấp yêu cầu và cấu hình riêng của từng đạo cụ bên dưới. Đạo cụ còn trong túi vẫn dùng được khi kỳ thử nghiệm đã kết thúc.':this.mode==='cloud'?data.cloud.rules:data.roulette.rules));this.body.append(rules);
  if(!((this.mode==='event_tools'||['returning','online_peak','online_rewards','pvp_drop'].includes(this.mode))?data.toolsOpen:data.open))this.body.append(this.paragraph('Ngoài thời gian mở kỳ hoặc cần về sảnh để sử dụng.'));
  if(this.mode==='pvp_drop')this.renderPvpDrop();else if(['returning','online_peak','online_rewards'].includes(this.mode))this.renderWelfare();else if(this.mode==='event_tools')this.renderTools();else if(this.mode==='cloud')this.renderCloud();else this.renderRoulette();
 }
 renderRoulette(){
  const data=this.data,r=data.roulette;
  const summary=this.paragraph(`Vé kỳ này: ${r.tickets} · Đã quay: ${r.uses} lượt · Mua vé: ${fmt(r.ticketPrice)} Xu Vàng/vé (còn ${r.dailyBuyRemaining} vé hôm nay). Vé hết hạn cuối kỳ.`);
  summary.dataset.testid='roulette-tickets';this.body.append(summary);
  this.body.append(this.paragraph('Ô Thủy Tinh chỉ tham gia từ lượt thứ 10 tích lũy, không bảo đảm trúng. Đây là cách áp dụng riêng của kỳ thử nghiệm.'));
  const controls=el('div');controls.append(
   this.control(r.loginClaimed?'Đã nhận vé hôm nay':'Nhận 1 vé đăng nhập','roulette-login',()=>this.perform({action:'roulette_login',campaignId:data.campaignId}),r.canLogin),
   this.control('Mua vé','roulette-buy',()=>this.buyTickets(),data.open&&r.dailyBuyRemaining>0),
   this.control('Quay 1 vé','roulette-spin-1',()=>this.perform({action:'roulette_spin',campaignId:data.campaignId,count:1}),data.open&&r.tickets>=1),
   this.control('Quay 10 vé','roulette-spin-10',()=>this.perform({action:'roulette_spin',campaignId:data.campaignId,count:10}),data.open&&r.tickets>=10),
   this.control('Mở trứng thưởng','roulette-eggs',()=>this.showEggs(),data.open),this.control('Thưởng BXH','roulette-rank-rewards',()=>this.showRank()));
  this.body.append(controls);
  const grid=el('div');Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'5px',margin:'7px 0'});
  this.cards=r.prizes.map(prize=>{
   const cell=el('div');cell.dataset.rouletteSlot=prize.slot;
   Object.assign(cell.style,{padding:'7px',minHeight:'48px',background:'#0a3757',border:'2px solid #4291ba',borderRadius:'6px'});
   const chance=(prize.probability*100).toLocaleString('vi-VN',{maximumFractionDigits:6});
   cell.append(el('strong',prize.name+' ×'+prize.quantity),el('div',chance+'% ở lượt kế tiếp'));
   grid.append(cell);return cell;
  });this.body.append(grid);
  const history=this.disclosure('roulette-history','Lịch sử nhận thưởng của bạn');
  for(const h of r.history)history.append(this.paragraph(when(h.createdAt)+' · '+h.awards.map(a=>rewardText(a.rewards)).join(' / ')));
  if(!r.history.length)history.append(this.paragraph('Chưa có lượt quay trong kỳ.'));this.body.append(history);
  const ranks=this.disclosure('roulette-ranks',`BXH ngày ${data.rank.day} · chốt 00:00 giờ Việt Nam`);
  data.rank.leaders.forEach(p=>ranks.append(this.paragraph(`${p.rank}. ${p.name} · ${p.uses} lượt`)));this.body.append(ranks);
 }
 showRank(){
  const r=this.data.rank,panel=this.dialog('Thưởng BXH vòng quay theo ngày');panel.dataset.testid='rank-reward-dialog';
  panel.append(this.paragraph(r.rules),this.paragraph(`Ngày ${r.day} · Bạn có ${r.score} lượt, hạng ${r.rank??'—'} · Chốt: ${when(r.closesAt)} (VN).`));
  for(const tier of r.tiers)panel.append(this.paragraph(`Hạng ${tier.min===tier.max?tier.min:tier.min+'–'+tier.max}: ${rewardText(tier.rewards)}`));
  panel.append(el('h3','Kết quả đã chốt của bạn'));
  if(!r.awards.length)panel.append(this.paragraph('Chưa có giải đã chốt. Kết quả hôm nay được xét sau 00:00 giờ Việt Nam.'));
  for(const a of r.awards)panel.append(this.paragraph(`${a.day} · Hạng ${a.rank} · ${a.score} lượt · ${rewardText(a.rewards)} · ${a.delivered?'Đã gửi Hòm thư':'Đang giữ giải, sẽ gửi lại khi hòm thư có chỗ'}`));
  const c=r.campaign;panel.append(el('h3','BXH tổng kỳ'),this.paragraph(c.rules),this.paragraph(`Từ ${when(c.startsAt)} đến ${when(c.closesAt)} (VN) · ${c.closed?'Đã chốt':'Đang tính điểm'} · Bạn có ${c.score} lượt, hạng ${c.rank??'—'}.`));
  for(const tier of c.tiers)panel.append(this.paragraph(`Hạng ${tier.min===tier.max?tier.min:tier.min+'–'+tier.max}: ${rewardText(tier.rewards)}`));
  for(const p of c.leaders)panel.append(this.paragraph(`${p.rank}. ${p.name} · ${p.uses} lượt`));
  if(c.award)panel.append(this.paragraph(`Giải tổng kỳ: ${rewardText(c.award.rewards)} · ${c.award.delivered?'Đã gửi Hòm thư':'Đang giữ giải để gửi lại'}`));
  panel.append(this.button('Mở Hòm thư',()=>this.onMailbox(),'rank-mailbox'));
 }
 renderPvpDrop(){
  const p=this.data.pvpDrop;this.body.append(el('h3','Thưởng trận ghép ngẫu nhiên'),this.paragraph(p.rules));
  const status=this.paragraph(`${p.active?'Đang trong giờ sự kiện':'Đợt kế tiếp: '+when(p.nextAt)+' (VN)'} · Còn ${p.dailyRemaining}/3 trận đủ điều kiện hôm nay.`);status.dataset.testid='pvp-drop-status';this.body.append(status,this.paragraph('Quà mỗi trận đủ điều kiện: '+rewardText(p.rewards)));
  this.body.append(this.control('Tạo đội ghép ngẫu nhiên','pvp-drop-enter',()=>this.onPvp(),this.data.toolsOpen&&p.active&&p.dailyRemaining>0));
  this.body.append(this.paragraph('Sau khi tạo đội, chờ mọi thành viên sẵn sàng rồi bấm Vào game để ghép đội đối thủ cùng số người. Cần người chơi thật ở cả hai phe. Quà gửi Hòm thư sau khi máy chủ quyết toán.'));
  this.body.append(el('h3','Các trận đã giữ quà của bạn'));
  if(!p.history.length)this.body.append(this.paragraph('Chưa có trận đủ điều kiện.'));
  for(const h of p.history)this.body.append(this.paragraph(`${when(h.createdAt)} · ${rewardText(h.rewards)} · ${h.delivered?'Đã gửi Hòm thư':'Đã giữ quà, đang chờ gửi Hòm thư'}`));
 }
 renderWelfare(){
  const w=this.data.welfare,selected={returning:99007,online_peak:99016,online_rewards:99042}[this.mode];
  this.body.append(el('h3',`QUÀ ONLINE / QUAY LẠI · Ngày ${w.day}`),this.paragraph(`Đã online hôm nay: ${Math.floor(w.onlineSeconds/60)} phút ${w.onlineSeconds%60} giây. Máy chủ kiểm tra kết nối khoảng 15 giây/lần.`));
  const modes={99007:'returning',99016:'online_peak',99042:'online_rewards'};
  for(const e of w.events)this.body.append(this.control(e.name,'welfare-tab-'+e.id,()=>this.onMode(modes[e.id])));
  const event=w.events.find(e=>e.id===selected);this.body.append(el('h3',event.name),this.paragraph(event.rules));
  if(selected===99007)this.body.append(this.paragraph(w.returnEndsAt&&w.returnEndsAt>this.data.serverNow?`Đợt quay lại kết thúc ${when(w.returnEndsAt)} (VN).`:'Chưa có đợt quay lại đang mở. Không nhận miễn phí chỉ vì tài khoản được tạo trước bản cập nhật.'));
  if(selected===99007)for(const [key,label] of [['welcome','Chào mừng'],['login','Đăng nhập mỗi ngày'],['win','Thắng xếp hạng mỗi ngày']])this.body.append(this.paragraph(label+': '+rewardText(w.returnPrizes[key])));
  if(selected===99042)for(const m of w.onlineMilestones)this.body.append(this.paragraph(`${m.seconds/60} phút: ${rewardText(m.rewards)}`));
  if(!event.rewards.length)this.body.append(this.paragraph('Chưa có quà đủ điều kiện. Tiến độ được máy chủ ghi nhận khi đang kết nối game.'));
  for(const r of event.rewards){this.body.append(this.paragraph(r.label+' · '+rewardText(r.rewards)),this.control(r.claimed?'Đã nhận':'Nhận quà','welfare-claim-'+r.id,()=>this.perform({action:'welfare_claim',campaignId:this.data.campaignId,eventId:event.id,rewardId:r.id}),!r.claimed&&this.data.toolsOpen));}
  this.body.append(this.control('Cập nhật tiến độ','welfare-refresh',()=>this.load()));
 }
 renderTools(){
  const data=this.data,select=el('select');select.dataset.testid='native-tool-select';select.setAttribute('aria-label','Chọn đạo cụ vòng quay');
  for(const tool of data.tools){const option=el('option',tool.name);option.value=tool.id;select.append(option);}
  if(!data.tools.some(t=>t.id===this.toolId))this.toolId=data.tools[0].id;
  select.value=this.toolId;select.onchange=()=>{this.toolId=Number(select.value);this.render();};this.body.append(select);
  let tool=data.tools.find(t=>t.id===this.toolId);
  if(tool.vip){
   const modes=el('select');modes.dataset.testid='native-tool-mode';modes.setAttribute('aria-label','Chế độ Quả cầu');
   for(const [id,label] of [['normal','Thường · 1 quả/lượt'],['vip','VIP · 10 quả/lượt']]){const option=el('option',label);option.value=id;modes.append(option);}
   modes.value=this.toolVip?'vip':'normal';modes.onchange=()=>{this.toolVip=modes.value==='vip';this.render();};this.body.append(modes);
   if(this.toolVip)tool=tool.vip;
  }
  if(tool.entitlement)this.body.append(this.paragraph(`VIP thực tế: ${tool.entitlement.level} · Cần VIP 3 còn hạn · Hạn: ${when(tool.entitlement.expiresAt)} (VN)`));
  const count=this.paragraph(`${tool.name}: ${tool.count} dùng được · Cần cấp ${tool.minimumLevel} · Cấp hiện tại: ${data.level}`);count.dataset.testid='native-tool-count';this.body.append(count);
  this.body.append(this.paragraph(tool.rules));
  const actions=el('div');
  for(const n of [1,10])actions.append(this.control(tool.mode==='vip'?`Quay ${n} lượt VIP · ${n*tool.costPerSpin} Quả cầu`:`Dùng ${n} ${tool.name} · ${n} lượt`,'native-tool-use-'+n,()=>this.confirmTool(tool,n),data.toolsOpen&&tool.levelReady&&tool.count>=n*tool.costPerSpin&&(!tool.entitlement||tool.entitlement.ready)));
  this.body.append(actions);this.toolCards=[];
  for(const [ring,pool] of Object.entries(tool.rings)){
   if(!pool.length)continue;
   this.body.append(el('h3',ring==='inner'?'Vòng trong':'Bảng thưởng vòng ngoài'));
   const grid=el('div');Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'5px'});
   for(const p of pool){
    const cell=el('div');cell.dataset.sourceRow=p.sourceRow;
    Object.assign(cell.style,{padding:'6px',background:'#0a3757',border:'2px solid #4291ba',borderRadius:'5px'});
    cell.append(el('strong',p.name+' ×'+p.quantity),el('div',(p.probability*100).toLocaleString('vi-VN',{maximumFractionDigits:6})+'%'));
    grid.append(cell);this.toolCards.push(cell);
   }this.body.append(grid);
  }
  const history=this.disclosure('native-tool-history','Lịch sử dùng đạo cụ của bạn');
  for(const h of tool.history)history.append(this.paragraph(when(h.createdAt)+' · '+h.awards.map(a=>rewardText(a.rewards)).join(' / ')));
  this.body.append(history);
 }
 confirmTool(tool,count){
  if(this.busy||this.pending||!this.data.toolsOpen||!tool.levelReady||tool.count<count*tool.costPerSpin||(tool.entitlement&&!tool.entitlement.ready))return;
  const campaignId=this.data.campaignId,panel=this.dialog('Xác nhận dùng '+tool.name);
  panel.append(this.paragraph(tool.rules),this.paragraph(`Sẽ trừ ${count*tool.costPerSpin} ${tool.name} trong túi để thực hiện ${count} lượt.`));
  panel.append(this.button('Xác nhận dùng đạo cụ',()=>this.perform({action:tool.mode==='vip'?'tool_vip_spin':'tool_spin',campaignId,itemId:tool.id,count}),'native-tool-confirm'));
 }
 buyTickets(){
  if(!this.data||this.busy||this.pending)return;
  const data=this.data,r=data.roulette;
  const panel=this.dialog('Mua vé quay kỳ thử nghiệm');panel.append(this.paragraph(r.rules));
  const input=el('input');input.type='number';input.min='1';input.max=String(r.dailyBuyRemaining);input.value='1';input.setAttribute('aria-label','Số vé mua');input.dataset.testid='roulette-ticket-quantity';
  const total=this.paragraph(''),confirm=this.button('Xác nhận mua',()=>{
   const count=campaignQuantity(input.value,r.dailyBuyRemaining);
   if(count)this.perform({action:'roulette_buy',campaignId:data.campaignId,count});
  },'roulette-confirm-buy');
  const update=()=>{const count=campaignQuantity(input.value,r.dailyBuyRemaining);const cost=(count||0)*r.ticketPrice;total.textContent=`Tổng: ${fmt(cost)} Xu Vàng · Vé hết hạn ${when(data.endsAt)}.`;confirm.disabled=!count||data.currency[0]<cost;};
  input.oninput=update;panel.append(input,total,confirm);update();input.focus();
 }
 showEggs(){
  const data=this.data,panel=this.dialog('Mở trứng thưởng');panel.append(this.paragraph(data.eggRules));
  for(const egg of data.roulette.eggs){
   panel.append(this.paragraph(`${egg.name}: ${egg.count}`));
   const button=this.button('Mở 1 '+egg.name,()=>this.perform({action:'event_egg',campaignId:data.campaignId,itemId:egg.itemId}),'campaign-egg-'+egg.itemId);
   button.disabled=this.busy||!!this.pending||!data.open||egg.count<1;panel.append(button);
  }
 }
 renderCloud(){
  const data=this.data,c=data.cloud;
  this.body.append(this.paragraph(`Đợt #${c.roundId??'—'} · Đã bán ${c.sold}/${c.capacity} suất · Bạn có ${c.mine} suất (${fmt(c.mine/c.capacity*100)}% trúng đợt này) · Còn ${c.dailyRemaining} suất/ngày.`));
  this.body.append(this.paragraph(`Hạn đợt: ${c.endsAt?when(c.endsAt):'Chưa mở'} (VN). Giá ${fmt(c.price)} Xu Vàng/suất. Giải chính kỳ thử nghiệm: ${rewardText(c.mainRewards)}.`));
  this.body.append(this.paragraph('Đủ suất mở ngay; hết giờ khi chưa đủ vẫn có thể không ai trúng. Không hoàn Xu Vàng. Dùng Vé Siêu Quay từ cấp 20 và Quả cầu thần bí tại tab Dùng đạo cụ.'));
  const form=el('div'),select=el('select');select.dataset.testid='cloud-box';select.setAttribute('aria-label','Bộ quà bảo đảm');
  for(const box of c.boxes){const option=el('option',box.name+' · '+box.rewards[0]?.name);option.value=box.id;select.append(option);}
  if(c.boxes.some(b=>b.id===this.cloudBox))select.value=this.cloudBox;
  const remaining=Math.min(c.capacity-c.sold,c.dailyRemaining),input=el('input');input.type='number';input.min='1';input.max=remaining;input.value=this.cloudQuantityDraft??'1';input.style.width='70px';input.dataset.testid='cloud-quantity';input.setAttribute('aria-label','Số suất mua chung');
  const preview=this.paragraph('');preview.dataset.testid='cloud-guaranteed-preview';
  const buy=this.control('Mua suất', 'cloud-buy',()=>{
   const count=campaignQuantity(input.value,remaining);if(!count)return;
   this.confirmCloud(c,Number(select.value),count);
  },()=>{const count=campaignQuantity(input.value,remaining);return data.open&&!!c.roundId&&!!count&&data.currency[0]>=count*c.price;});
  const update=()=>{
   this.cloudBox=Number(select.value);this.cloudQuantityDraft=input.value;
   const count=campaignQuantity(input.value,remaining),box=c.boxes.find(b=>b.id===this.cloudBox);
   const total=count?`Tổng trả ${fmt(count*c.price)} Xu Vàng.`:remaining>0?`Nhập từ 1 đến ${remaining} suất.`:'Đã hết suất có thể mua.';
   preview.textContent=`Quà bảo đảm mỗi suất: ${rewardText(box.rewards)}. ${total}`;
   this.refresh();
  };
  input.oninput=update;select.onchange=update;form.append(select,input,buy);this.body.append(form,preview);update();
  const results=el('div');results.dataset.testid='cloud-results';results.append(el('h3','Các đợt vừa kết thúc'));
  for(const h of c.history)results.append(this.paragraph(`Đợt #${h.id} (${h.sold}/${h.capacity}) · ${h.winner?'Trúng: '+h.winner:'Không có người trúng'} · Vị trí ${h.position}${h.mine?(h.delivered?' · Quà đã gửi Hòm thư':' · Quà đang giữ, sẽ gửi lại khi hòm thư còn chỗ'):''}`));
  if(!c.history.length)results.append(this.paragraph('Chưa có đợt mở thưởng.'));this.body.append(results);
 }
 confirmCloud(cloud,boxId,count){
  if(this.busy||this.pending)return;
  const campaignId=this.data.campaignId,panel=this.dialog('Xác nhận Mua chung');
  panel.append(this.paragraph(cloud.rules),this.paragraph(`Đợt #${cloud.roundId} · ${count} suất · Trả ${fmt(count*cloud.price)} Xu Vàng.`),
   this.paragraph('Quà bảo đảm mỗi suất: '+rewardText(cloud.boxes.find(b=>b.id===boxId).rewards)));
  panel.append(this.button('Xác nhận mua suất',()=>this.perform({action:'cloud_buy',campaignId,roundId:cloud.roundId,boxId,count}),'cloud-confirm-buy'));
 }
 showReceipt(receipt){
  const panel=this.dialog('Giao dịch đã hoàn tất');
  if(receipt.message)panel.append(this.paragraph(receipt.message));
  if(receipt.paid)panel.append(this.paragraph(`Đã trả ${fmt(receipt.paid.quantity)} Xu Vàng.`));
  if(receipt.rewards?.length)panel.append(this.paragraph('Đã nhận: '+receiptText(receipt)));
  if(receipt.roundId)panel.append(this.paragraph(`Đợt #${receipt.roundId} · Vị trí suất ${receipt.firstPosition}–${receipt.lastPosition}.`));
 }
 async perform(payload){
  const task=super.perform(payload);
  const rolling=payload?.action==='roulette_spin'?this.cards:['tool_spin','tool_vip_spin'].includes(payload?.action)?this.toolCards:null;
  if(rolling?.length&&this.busy&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const tick=time=>{if(!this.current()||!this.busy)return;rolling.forEach((c,i)=>c.style.borderColor=i===Math.floor(time/75)%rolling.length?'#ffe34c':'#4291ba');this.rollFrame=requestAnimationFrame(tick);};
   this.rollFrame=requestAnimationFrame(tick);
  }
  await task;cancelAnimationFrame(this.rollFrame);
  if(['tool_spin','tool_vip_spin'].includes(payload.action)){
   const rings=(payload.action==='tool_vip_spin'?this.data?.tools.find(t=>t.id===payload.itemId)?.vip:this.data?.tools.find(t=>t.id===payload.itemId))?.history[0]?.awards.at(-1)?.rings||[];
   this.toolCards?.forEach(c=>c.style.borderColor=rings.some(r=>r.sourceRow===Number(c.dataset.sourceRow))?'#ffe34c':'#4291ba');
  }else{
   const slot=this.data?.roulette?.history[0]?.awards.at(-1)?.slot;
   this.cards?.forEach((c,i)=>c.style.borderColor=i===slot?'#ffe34c':'#4291ba');
  }
 }
 refresh(){
  const blocked=this.busy||!!this.pending||!this.data;
  for(const {b,enabled} of this.controls||[])b.disabled=blocked||!(typeof enabled==='function'?enabled():enabled);
  this.retry.hidden=!this.pending;this.retry.disabled=this.busy;
 }
 action(id){if(id==='btnClose')this.onClose();}
 dispose(){cancelAnimationFrame(this.rollFrame);super.dispose();}
}
