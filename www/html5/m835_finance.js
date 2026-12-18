import {M831Events} from './m831_events.js';

const el=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
const date=seconds=>new Date(seconds*1000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});

export class M835Finance extends M831Events{
 constructor(options){super({...options,mode:'finance',nativeComponent:'GrowthGiftFrame',stageSize:{width:902,height:592},apiBase:'/api/finance-fund/',storagePrefix:'bb-finance-pending:'});}
 initExtra(){
  this.root.setAttribute('aria-label','Quỹ đầu tư · Kỳ thử nghiệm');
  const close=this.q('btnClose');close.dataset.testid='finance-close';
  this.root.append(close);
  Object.assign(close._native.description.properties,{x:850,y:14,width:24,height:24});
  for(const child of [...this.root.children])if(![close,this.statusLine,this.retry].includes(child))child.hidden=true;
  Object.assign(this.root.style,{background:'#135c87',border:'2px solid #80daff',borderRadius:'18px',boxSizing:'border-box'});
  Object.assign(this.statusLine.style,{left:'45px',top:'526px',width:'810px',height:'30px',whiteSpace:'normal'});
  Object.assign(this.retry.style,{left:'610px',top:'555px',width:'235px',height:'28px'});
  this.body=el('section');this.body.dataset.testid='finance-panel';
  Object.assign(this.body.style,{position:'absolute',left:'42px',top:'30px',width:'816px',height:'488px',overflow:'auto',color:'white',font:'14px/1.45 Arial'});
  this.root.append(this.body);
 }
 render(){
  if(!this.data)return;
  const data=this.data;this.body.replaceChildren();
  const title=el('h2','QUỸ ĐẦU TƯ · KỲ THỬ NGHIỆM');title.style.margin='0 0 8px';
  const rules=el('p',data.localRules);rules.dataset.testid='finance-local-rules';rules.style.margin='4px 0';
  const period=el('p',`Mở mua: ${date(data.purchaseStart)} – ${date(data.purchaseEnd)}. Hạn nhận quà: ${date(data.rewardEnd)} (giờ Việt Nam).`);
  period.style.margin='4px 0';
  const wallet=el('p',`Cấp ${data.level} · Xu Vàng: ${data.currency[0].toLocaleString('vi-VN')} · Xu Khóa: ${data.currency[2].toLocaleString('vi-VN')} · Đã nhận: ${data.claimedGift}/${data.totalGift}`);
  wallet.dataset.testid='finance-wallet';wallet.style.margin='4px 0';
  const buy=this.button(data.boughtAt===null?'Mua quỹ · 100 Xu Vàng':'Đã mua quỹ',()=>this.confirmBuy(),'finance-buy');
  buy.disabled=this.busy||!!this.pending||!data.canBuy;
  buy.title=data.reason;this.buyButton=buy;
  const progress=el('p',data.boughtAt===null?data.reason:`Đã mua: ${date(data.boughtAt)} · Quà tính theo ngày lịch, qua 00:00 là sang ngày tiếp theo.`);
  progress.style.margin='4px 0';
  this.body.append(title,rules,period,wallet,buy,progress);
  this.claimButtons=[];
  for(const reward of data.days){
   const row=el('div');row.dataset.fundDay=reward.day;
   Object.assign(row.style,{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'12px',padding:'5px 12px',margin:'3px 0',background:'rgba(0,22,49,.45)',borderRadius:'6px'});
   const label=el('span',`Ngày ${reward.day} · ${reward.quantity} Xu Khóa`);
   const button=this.button(reward.claimed?'Đã nhận':reward.ready?'Nhận quà':reward.due?'Hết hạn / về sảnh':'Chưa đến ngày',
    ()=>this.perform({action:'fund_claim',campaignId:data.campaignId,day:reward.day}),'finance-claim-'+reward.day);
   button.disabled=this.busy||!!this.pending||!reward.ready;this.claimButtons.push({button,reward});row.append(label,button);this.body.append(row);
  }
  this.refresh();
 }
 confirmBuy(){
  if(this.busy||this.pending||!this.data?.canBuy)return;
  const data=this.data,panel=this.dialog('Xác nhận mua Quỹ đầu tư');
  panel.append(el('p',data.localRules),el('p','Trừ 100 Xu Vàng khi xác nhận. Nhận tổng cộng 80 Xu Khóa qua 7 ngày, không hoàn lại Xu Vàng.'));
  const confirm=this.button('Xác nhận · 100 Xu Vàng',()=>this.perform({action:'fund_buy',campaignId:data.campaignId}),'finance-confirm-buy');
  panel.append(confirm);
 }
 showReceipt(receipt){
  if(receipt.intent?.action!=='fund_buy')return super.showReceipt(receipt);
  const panel=this.dialog('Đã mua Quỹ đầu tư');
  panel.append(el('p',receipt.message),el('p',`Đã trừ ${receipt.paid.quantity} Xu Vàng. Quà ngày 1 đang chờ nhận trong bảng quỹ.`));
 }
 refresh(){
  const blocked=this.busy||!!this.pending||!this.data;
  if(this.buyButton)this.buyButton.disabled=blocked||!this.data.canBuy;
  for(const {button,reward} of this.claimButtons||[])button.disabled=blocked||!reward.ready;
  this.retry.hidden=!this.pending;this.retry.disabled=this.busy;
 }
 action(id){if(id==='btnClose')this.onClose();}
}
