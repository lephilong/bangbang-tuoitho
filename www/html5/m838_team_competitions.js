import {M836Campaigns} from './m836_campaigns.js';
const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:String(text)});
const phases={offered:'Chờ xác nhận',queued:'Chờ đủ người ở sảnh',active:'Đang chọn xe hoặc thi đấu',completed:'Đã kết thúc',cancelled:'Đã hủy'};
const prizes=rows=>rows.map(r=>r.name+' ×'+Number(r.quantity).toLocaleString('vi-VN')).join(' · ');

export class M838TeamCompetitions extends M836Campaigns{
 constructor(options){super({...options,apiBase:'/api/team-competitions/',storagePrefix:'bb-team-competition-pending:'});}
 initExtra(){super.initExtra();this.root.setAttribute('aria-label','Đấu đội và Siêu giải đấu');}
 render(){
  if(!this.data)return;
  this.body.replaceChildren();this.controls=[];
  const d=this.data,mode=this.mode==='team_cup'?'cup':'ladder',p=d.parties[mode],team=d.team;
  this.body.append(el('h2',mode==='cup'?'SIÊU GIẢI ĐẤU · KỲ THỬ NGHIỆM':'ĐẤU ĐỘI · BXH THÁCH ĐẤU'));
  const tabs=el('div');tabs.append(this.control('Đấu đội','competition-ladder',()=>this.onMode('team_ladder')),this.control('Siêu giải đấu','competition-cup',()=>this.onMode('team_cup')),this.control('Hòm thư','competition-mailbox',()=>this.onMailbox()));this.body.append(tabs);
  const rules=el('details');rules.append(el('summary','Luật nguồn & cấu hình riêng'),this.paragraph(d.rules));rules.dataset.testid='competition-rules';this.body.append(rules);
  this.body.append(this.paragraph(p.open?'Đang trong giờ mở sự kiện.':'Ngoài giờ thi đấu: có thể đăng ký đội hình và xem luật; cần chờ giờ mở để chốt đội.'));
  if(!team)this.body.append(this.paragraph('Bạn cần vào Guild và một đội Guild để đăng ký. Mỗi người tự đăng ký đội hình của mình.'));
  else{
   this.body.append(el('h3',team.name),this.paragraph(`Đội hình ${p.roster.length}/5 · ${p.ready?'Đã chốt hôm nay':'Chưa chốt hôm nay'} · ${team.busy?'Đang khóa trong một lượt đấu':'Chưa có lượt đấu đang khóa'}`));
   const listed=p.roster.some(r=>r.id===d.profileId);
   this.body.append(this.control('Đăng ký vào đội hình','competition-join',()=>this.perform({action:'join',mode}),!listed&&!team.busy&&p.roster.length<5),this.control('Rút đăng ký','competition-leave',()=>this.perform({action:'leave',mode}),listed&&!team.busy),this.control('Chốt đội hình','competition-ready',()=>this.perform({action:'ready',mode}),team.captain&&!team.busy&&p.open&&p.roster.length===5&&(mode!=='cup'||!d.cupToday)));
   this.body.append(this.control('Hủy đội hình','competition-reset',()=>this.perform({action:'reset',mode}),team.captain&&!team.busy));
   for(const r of p.roster)this.body.append(this.paragraph(r.name+' · '+(r.online?'Ở sảnh':'Đang bận/offline')));
  }
  const ownRank=d.board.find(r=>r.teamId===team?.id)?.rank;
  if(mode==='ladder'){
   this.body.append(el('h3','BXH đội · Thách đấu tối đa 10 hạng phía trên'));
   for(const t of d.board){
    const line=el('div');line.append(this.paragraph(`${t.rank}. ${t.name} · ${t.ready?'Đã chốt':'Chưa chốt'}${t.busy?' · Đang đấu':''}`));
    if(team&&t.teamId!==team.id&&ownRank>t.rank&&ownRank-t.rank<=10)line.append(this.control('Thách đấu','competition-challenge-'+t.teamId,()=>this.confirmChallenge(t,mode),p.open&&team.captain&&p.ready&&!team.busy&&t.ready&&!t.busy));
    this.body.append(line);
   }
   this.body.append(el('h3','Thưởng thêm ba trận Đấu đội đầu ngày'));
   d.daily.forEach((a,i)=>this.body.append(this.paragraph(`Trận ${i+1}: ${prizes(a.rewards)} · ${a.exp} EXP nhân vật`)));
   const weekly=el('details');weekly.append(el('summary','Quà BXH tuần · chốt Thứ Hai 00:00 (VN)'));for(const r of d.weekly)weekly.append(this.paragraph(`Hạng ${r.rank}: ${prizes(r.rewards)}`));this.body.append(weekly);
  }else{
   if(d.cupToday)this.body.append(this.paragraph('Giải hôm nay: '+phases[d.cupToday.phase]+' · chỉ mở một nhánh/ngày.'));
   this.body.append(this.paragraph('Cần 4 đội đã chốt từ 4 Guild. Gồm hai bán kết và một chung kết. Máy chủ xếp seed theo BXH đội, ghép 1–4 và 2–3. Hai đội thắng đóng kết quả/về sảnh để vào chung kết. Một giải/ngày cuối tuần.'));
   for(const [rank,rewards] of Object.entries(d.cupPrizes))this.body.append(this.paragraph(`Hạng ${rank}: ${prizes(rewards)} mỗi thành viên đủ điều kiện · cấu hình riêng`));
  }
  this.body.append(el('h3','Lượt đấu và nhánh giải'));
  for(const m of d.matches.filter(m=>m.kind===mode)){
   const name=id=>d.teamNames?.[id]||d.board.find(t=>t.teamId===id)?.name||'Đội '+id;
   this.body.append(this.paragraph(`${name(m.teamA)} ↔ ${name(m.teamB)} · ${m.round===2?'Chung kết':m.kind==='cup'?'Bán kết':'Thách đấu'} · ${phases[m.phase]||m.phase}${m.winner?' · Thắng: '+name(m.winner):''}`));
   if(m.phase==='offered'&&team?.id===m.teamB&&team.captain)this.body.append(this.control('Chấp nhận','competition-accept-'+m.id,()=>this.perform({action:'accept',mode,matchId:m.id}),p.open),this.control('Từ chối','competition-decline-'+m.id,()=>this.perform({action:'decline',mode,matchId:m.id})));
  }
  this.body.append(el('h3','Quà đã chốt của bạn'));
  if(!d.rewards.length)this.body.append(this.paragraph('Chưa có quà đã chốt.'));
  for(const r of d.rewards)this.body.append(this.paragraph(`${r.label} · ${prizes(r.rewards)}${r.exp?' · '+r.exp+' EXP':''} · ${r.delivered?'Đã gửi Hòm thư':'Đang giữ quà, sẽ thử gửi lại'}`));
  this.refresh();
 }
 confirmChallenge(target,mode){
  const panel=this.dialog('Xác nhận thách đấu');panel.append(this.paragraph(`Gửi thách đấu tới ${target.name}. Hai đội hình sẽ khóa trong lúc chờ xác nhận tối đa 60 giây. Không thu phí.`));
  panel.append(this.button('Gửi thách đấu',()=>this.perform({action:'challenge',mode,targetTeam:target.teamId}),'competition-confirm-challenge'));
 }
 showReceipt(receipt){super.showReceipt(receipt);this.notice(receipt.message||'Đã ghi nhận thao tác đội thi đấu.');}
 async animate(){}
}
