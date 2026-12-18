import {M831Events,eventQuantity,receiptText} from './m831_events.js';

const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:String(text)});
const when=seconds=>new Date(seconds*1000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
const fmt=n=>Number(n).toLocaleString('vi-VN');
export const campaignQuantity=(text,remaining)=>eventQuantity(text,Math.min(20,remaining));
const rewardText=rows=>rows.map(r=>r.name+' ×'+fmt(r.quantity)).join(' · ');

export class M836Campaigns extends M831Events{
 constructor(options){super({...options,mode:options.mode||'roulette14',nativeComponent:'GrowthGiftFrame',stageSize:{width:902,height:592},apiBase:'/api/source-campaigns/',storagePrefix:'bb-source-campaign-pending:'});this.onMode=options.onMode||(()=>{});this.onMailbox=options.onMailbox||(()=>{});}
 initExtra(){
  this.root.setAttribute('aria-label',this.mode==='cloud'?'Mua chung · Kỳ thử nghiệm':'Vòng quay may mắn · Kỳ thử nghiệm');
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
 render(){
  if(!this.data)return;
  this.body.replaceChildren();this.controls=[];const data=this.data;
  const title=el('h2',this.mode==='cloud'?'MUA CHUNG · KỲ THỬ NGHIỆM':'VÒNG QUAY MAY MẮN · KỲ THỬ NGHIỆM');title.style.margin='0 0 5px';this.body.append(title);
  const tabs=el('div');tabs.append(this.control('Vòng quay','campaign-tab-roulette',()=>this.onMode('roulette14')),this.control('Mua chung','campaign-tab-cloud',()=>this.onMode('cloud')),
   this.control('Hòm thư','campaign-mailbox',()=>this.onMailbox()));this.body.append(tabs);
  const money=this.paragraph(`Xu Vàng: ${fmt(data.currency[0])} · Bạc: ${fmt(data.currency[1])} · Xu Khóa: ${fmt(data.currency[2])} · Hết kỳ: ${when(data.endsAt)} (VN)`);
  money.dataset.testid='campaign-wallet';this.body.append(money);
  const rules=el('details');rules.append(el('summary','Luật nguồn & cấu hình riêng của kỳ thử nghiệm'));
  rules.append(this.paragraph(this.mode==='cloud'?data.cloud.rules:data.roulette.rules));rules.dataset.testid='campaign-rules';this.body.append(rules);
  if(!data.open)this.body.append(this.paragraph('Ngoài thời gian mở kỳ hoặc cần về sảnh để sử dụng.'));
  if(this.mode==='cloud')this.renderCloud();else this.renderRoulette();
  this.refresh();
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
   this.control('Mở trứng thưởng','roulette-eggs',()=>this.showEggs(),data.open));
  this.body.append(controls);
  const grid=el('div');Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'5px',margin:'7px 0'});
  this.cards=r.prizes.map(prize=>{
   const cell=el('div');cell.dataset.rouletteSlot=prize.slot;
   Object.assign(cell.style,{padding:'7px',minHeight:'48px',background:'#0a3757',border:'2px solid #4291ba',borderRadius:'6px'});
   const chance=(prize.probability*100).toLocaleString('vi-VN',{maximumFractionDigits:6});
   cell.append(el('strong',prize.name+' ×'+prize.quantity),el('div',chance+'% ở lượt kế tiếp'));
   grid.append(cell);return cell;
  });this.body.append(grid);
  const history=el('details');history.append(el('summary','Lịch sử nhận thưởng của bạn'));
  for(const h of r.history)history.append(this.paragraph(when(h.createdAt)+' · '+h.awards.map(a=>rewardText(a.rewards)).join(' / ')));
  if(!r.history.length)history.append(this.paragraph('Chưa có lượt quay trong kỳ.'));this.body.append(history);
  const ranks=el('details');ranks.append(el('summary','BXH lượt quay · chưa có thưởng hạng'));
  r.leaders.forEach((p,i)=>ranks.append(this.paragraph(`${i+1}. ${p.name} · ${p.uses} lượt`)));this.body.append(ranks);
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
  this.body.append(this.paragraph('Đủ suất mở ngay; hết giờ khi chưa đủ vẫn có thể không ai trúng. Không hoàn Xu Vàng. Vé Siêu Quay và Quả cầu thần bí nhận được hiện chỉ lưu trong túi, chưa mở tính năng sử dụng.'));
  const form=el('div'),select=el('select');select.dataset.testid='cloud-box';select.setAttribute('aria-label','Bộ quà bảo đảm');
  for(const box of c.boxes){const option=el('option',box.name+' · '+box.rewards[0]?.name);option.value=box.id;select.append(option);}
  if(c.boxes.some(b=>b.id===this.cloudBox))select.value=this.cloudBox;
  const remaining=Math.min(c.capacity-c.sold,c.dailyRemaining),input=el('input');input.type='number';input.min='1';input.max=remaining;input.value=String(Math.max(1,Math.min(this.cloudCount||1,remaining)));input.style.width='70px';input.dataset.testid='cloud-quantity';input.setAttribute('aria-label','Số suất mua chung');
  const preview=this.paragraph('');preview.dataset.testid='cloud-guaranteed-preview';
  const buy=this.control('Mua suất', 'cloud-buy',()=>{
   const count=campaignQuantity(input.value,remaining);if(!count)return;
   this.confirmCloud(c,Number(select.value),count);
  },()=>{const count=campaignQuantity(input.value,remaining);return data.open&&!!c.roundId&&!!count&&data.currency[0]>=count*c.price;});
  const update=()=>{this.cloudBox=Number(select.value);this.cloudCount=Number(input.value);const count=campaignQuantity(input.value,remaining),box=c.boxes.find(b=>b.id===this.cloudBox);preview.textContent=`Quà bảo đảm mỗi suất: ${rewardText(box.rewards)}. Tổng trả: ${fmt((count||0)*c.price)} Xu Vàng.`;buy.disabled=this.busy||!!this.pending||!data.open||!count||data.currency[0]<count*c.price;};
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
  if(payload?.action==='roulette_spin'&&this.busy&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const tick=time=>{if(!this.current()||!this.busy)return;this.cards?.forEach((c,i)=>c.style.borderColor=i===Math.floor(time/75)%12?'#ffe34c':'#4291ba');this.rollFrame=requestAnimationFrame(tick);};
   this.rollFrame=requestAnimationFrame(tick);
  }
  await task;cancelAnimationFrame(this.rollFrame);
  const slot=this.data?.roulette.history[0]?.awards.at(-1)?.slot;
  this.cards?.forEach((c,i)=>c.style.borderColor=i===slot?'#ffe34c':'#4291ba');
 }
 refresh(){
  const blocked=this.busy||!!this.pending||!this.data;
  for(const {b,enabled} of this.controls||[])b.disabled=blocked||!(typeof enabled==='function'?enabled():enabled);
  this.retry.hidden=!this.pending;this.retry.disabled=this.busy;
 }
 action(id){if(id==='btnClose')this.onClose();}
 dispose(){cancelAnimationFrame(this.rollFrame);super.dispose();}
}
