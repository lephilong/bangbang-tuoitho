import {M836Campaigns} from './m836_campaigns.js';
const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:String(text)});

export class M839Firepower extends M836Campaigns{
 constructor(options){super({...options,apiBase:'/api/firepower/',storagePrefix:'bb-firepower-pending:'});}
 initExtra(){super.initExtra();this.root.setAttribute('aria-label','Hỏa lực 5v5');}
 render(){
  if(!this.data)return;
  this.body.replaceChildren();this.controls=[];
  const d=this.data;
  this.body.append(el('h2','HỎA LỰC · 5v5'),this.paragraph(d.rules));
  const source=el('details');source.dataset.testid='firepower-source';source.append(el('summary','Dữ liệu nguồn và mâu thuẫn đã tìm thấy'),this.paragraph(d.source));
  const local=el('details');local.dataset.testid='firepower-local';local.open=true;local.append(el('summary','Cấu hình riêng của kỳ thử nghiệm'),this.paragraph(d.local));
  this.body.append(source,local,this.paragraph(d.active?'Đang trong giờ thi đấu.':'Ngoài giờ thi đấu: xem luật và lịch, chưa thể ghép trận.'));
  this.body.append(this.paragraph(d.eligible?`Đủ điều kiện · ${d.permanentTanks} tank vĩnh viễn.`:d.reason));
  const waiting=this.paragraph(d.queued?`Đang tìm trận · ${d.queueCount}/${d.required} người. Hết hạn lúc ${new Date(d.expiresAt*1000).toLocaleTimeString('vi-VN')}.`:`Hàng chờ: ${d.queueCount}/${d.required} người. Không ghép bot.`);
  waiting.dataset.testid='firepower-queue';this.body.append(waiting);
  this.body.append(this.control('Tìm trận Hỏa lực','firepower-join',()=>this.perform({action:'join'}),d.active&&d.eligible&&d.connected&&!d.queued),this.control('Hủy tìm trận','firepower-cancel',()=>this.perform({action:'cancel'}),d.queued),this.control('Hòm thư','firepower-mailbox',()=>this.onMailbox()));
  this.body.append(this.paragraph(`Còn ${d.dailyRemaining}/3 trận có quà hôm nay. Khi đủ người, game tự chuyển sang chọn tank. Đồng đội không được chọn trùng tank.`));
  this.body.append(el('h3','Quà cố định mỗi trận đủ điều kiện · cấu hình riêng'),this.paragraph(d.rewards.map(r=>`${r.name} ×${r.quantity}`).join(' · ')));
  this.body.append(el('h3','Lịch sử quà đã chốt'));
  if(!d.history.length)this.body.append(this.paragraph('Chưa có trận Hỏa lực đủ điều kiện.'));
  for(const r of d.history)this.body.append(this.paragraph(`${r.day} · ${r.rewards.map(x=>`${x.name} ×${x.quantity}`).join(' · ')} · ${r.delivered?'Đã gửi Hòm thư':'Đang giữ quà, sẽ thử gửi lại'}`));
  this.refresh();
 }
 showReceipt(receipt){this.notice(receipt.message);}
 async animate(){}
}
