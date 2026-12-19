import {M836Campaigns} from './m836_campaigns.js';
const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:String(text)});
const rewards=rows=>rows.map(r=>`${r.name} ×${r.quantity}`).join(' · ');
export class M840ArenaEvents extends M836Campaigns{
 constructor(options){super({...options,apiBase:'/api/arena-events/',storagePrefix:'bb-arena-'+options.mode+'-pending:'});}
 request(path,options){return super.request(path==='status'?path+'?mode='+encodeURIComponent(this.mode):path,options);}
 render(){
  if(!this.data)return;const d=this.data;this.body.replaceChildren();this.controls=[];
  this.root.setAttribute('aria-label',d.mode==='happy'?'Giải đấu vui vẻ':'Bóng lửa');
  this.body.append(el('h2',d.mode==='happy'?'GIẢI ĐẤU VUI VẺ · CÁ NHÂN':'BÓNG LỬA · ĐẤU TRƯỜNG THỬ NGHIỆM'),this.paragraph(d.rules));
  for(const [key,title] of [['source','Dữ liệu đã đối chiếu trong source'],['local','Cấu hình riêng và phần chưa xác minh']]){
   const details=el('details');details.dataset.testid='arena-'+key;details.open=key==='local';details.append(el('summary',title),this.paragraph(d[key]));this.body.append(details);
  }
  this.body.append(this.paragraph(d.active?'Đang trong giờ thi đấu (giờ Việt Nam).':'Ngoài giờ thi đấu: có thể xem luật, chưa thể ghép trận.'),this.paragraph(d.eligible?'Đủ điều kiện tham gia.':d.reason));
  const q=this.paragraph(`${d.queued?'Đang tìm trận':'Hàng chờ'}: ${d.queueCount} người · ${d.minimumPlayers}–${d.maximumPlayers} người/trận · Chờ gom người 8 giây, không ghép bot.`);q.dataset.testid='arena-queue';this.body.append(q);
  this.body.append(this.control('Tìm trận','arena-join',()=>this.perform({action:'join',mode:this.mode}),d.active&&d.eligible&&d.connected&&!d.queued),this.control('Hủy tìm trận','arena-cancel',()=>this.perform({action:'cancel',mode:this.mode}),d.queued),this.control('Hòm thư','arena-mailbox',()=>this.onMailbox()));
  if(d.weeklyTanks.length){this.body.append(el('h3','8 tank tuần '+d.week));for(const t of d.weeklyTanks)this.body.append(this.paragraph(`${t.name} · ${t.owned?'Đang sở hữu':'Chưa sở hữu'}`));}
  this.body.append(el('h3',`Còn ${d.dailyRemaining}/3 trận có quà hôm nay`));
  for(const r of d.rankRewards)this.body.append(this.paragraph(`Hạng ${r.rank}${r.rank===4?' trở xuống':''}: ${rewards(r.rewards)} (cấu hình riêng).`));
  d.dailyBonus.forEach((r,i)=>this.body.append(this.paragraph(`Trận đủ điều kiện thứ ${i+1}: ${r.silver} Bạc + ${r.exp} EXP (bảng nguồn).`)));
  if(d.mode==='fireball')this.body.append(this.paragraph('Quà mỗi trận đủ điều kiện: 20 Ruby + 20 Quặng sắt (cấu hình riêng).'));
  this.body.append(el('h3','Lịch sử quà đã chốt'));
  if(!d.history.length)this.body.append(this.paragraph('Chưa có trận đủ điều kiện nhận quà.'));
  for(const r of d.history)this.body.append(this.paragraph(`${r.day} · ${d.mode==='happy'?`${r.rank?'Hạng '+r.rank:'Không hạng'} · ${r.points} điểm · `:''}${rewards(r.rewards)}${r.exp?' + '+r.exp+' EXP':''} · ${r.delivered?'Đã gửi Hòm thư':'Đang giữ quà, sẽ thử gửi lại'}`));
  this.refresh();
 }
 showReceipt(receipt){this.notice(receipt.message);}
 async animate(){}
}
