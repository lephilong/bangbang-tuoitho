// CorpsDonateFrame (398×326) + CorpsMemberDonateView. UI displays contribution;
// native GBT_GUILD_COIN purchase count is contribution/10. Server remains authority.
import {numberText} from './m8_ui_helpers.js';
import {originalDialog,nativeDialogText} from './m884_native_dialogs.js';
export function donationState(item,snapshot,coinType,value) {
 const coin=Number(coinType),amount=Number(value),char=snapshot?.meta?.character||{},account=snapshot?.account||{};
 // Native daily counters and the quantity box are contribution points. The
 // requested silver budget is 500M coins = 50M points; cash stays unchanged
 // because 500M cash would exceed the native int32 merit/fund fields.
 const cap=coin===2?50000000:10000;
 const used=Number(account.limits?.[coin===2?12:220]??0),count=amount/10;
 const price=Number(coin===2?item?.silverPrice:item?.cashPrice),balance=Number(char.currency?.[coin===2?'golden':'cash']||0);
 let error='';
 if(!account.guild)error='Bạn chưa tham gia Guild.';
 else if(![1,2].includes(coin)||!Number.isSafeInteger(amount)||amount<10||amount>999999990||amount%10)error='Cống hiến phải là bội số của 10.';
 else if(!Number.isSafeInteger(used)||used<0||amount+used>cap)error='Vượt giới hạn đóng góp hôm nay.';
 else if(!Number.isSafeInteger(price)||price<=0)error='Chưa nhận được giá đóng góp.';
 else if(count*price>balance)error='Chưa đủ '+(coin===2?'Bạc':'Xu')+'.';
 return {coinType:coin,amount,count,price,cost:count*price,cap,used,balance,
  paidToday:used/10*price,coinCap:cap/10*price,error,valid:!error};
}
export function renderGuildDonation(ui,value) {
 const epoch=ui.epoch,item=value.item,generation=ui.client.generation,identity=ui.identity;
 const current=()=>!ui.disposed&&ui.epoch===epoch&&ui.confirmation===value&&ui.client.generation===generation&&ui.identity===identity;
 const close=()=>{if(current()&&!ui.pending){ui.confirmation=null;ui.render();}};
 const dialog=originalDialog('CorpsDonateFrame',398,326,'Cống hiến Team',ui.assets,close);
 const {overlay,native,q}=dialog;
 overlay.dataset.testid='guild-donation-native';dialog.close.dataset.testid='account-confirm-cancel';dialog.close.disabled=!!ui.pending;
 const currency=q('frmCurrency');native.applyState(currency,'cashGold',false);
 dialog.currency(q('imgCurCash',currency),'cash');dialog.currency(q('imgCurGolden',currency),'golden');
 nativeDialogText(q('label2',currency),'Xu');nativeDialogText(q('label0',currency),'Bạc');
 const amount=q('txtBuyNum');amount.value=ui.fields.donationValue??'10';amount.inputMode='numeric';amount.dataset.accountField='donationValue';amount.setAttribute('aria-label','Số điểm cống hiến');
 amount.title='Điểm cống hiến, theo bội số 10. Giá và giới hạn do máy chủ kiểm tra.';
 for(const [id,type]of [['txtDonateValue',1],['txtDonateCoinValue',2]]){
  const node=q(id),state=donationState(item,ui.snapshot,type,10);
  nativeDialogText(node,`${numberText(state.paidToday)} / ${numberText(state.coinCap)}`);node.readOnly=true;
  node.setAttribute('aria-label',type===1?'Xu đã cống hiến hôm nay / hạn mức':'Bạc đã cống hiến hôm nay / hạn mức');
  node.title=type===1?'Giữ giới hạn Xu hiện có; điểm cống hiến phải nằm trong giới hạn giao thức.':'Hạn mức local: 500.000.000 Bạc/ngày. Chưa xác minh tương đương backend Dark.';
 }
 let coin=Number(ui.fields.donationCoin||2);const message=dialog.status(216),submit=q('btnConfirm');
 const radios=[[q('rbtnCostCash',currency),1,'Xu'],[q('rbtnCostGold',currency),2,'Bạc']];
 for(const [radio,type,label]of radios){radio.setAttribute('aria-label',label);radio.dataset.accountField='donationCoin'+type;radio.onclick=()=>{if(current()&&!radio.disabled){coin=type;ui.fields.donationCoin=String(type);refresh();}};}
 function step(delta){if(!current()||!ui.canMutate())return;const n=Number(amount.value),state=donationState(item,ui.snapshot,coin,10),remaining=Math.max(0,state.cap-state.used);amount.value=String(Math.min(remaining,Math.max(10,(Math.floor((Number.isFinite(n)?n:10)/10)+delta)*10)));ui.fields.donationValue=amount.value;refresh();}
 for(const [id,delta]of [['btnReduceNum',-1],['btnAddNum',1]]){const button=q(id);button.dataset.testid=delta<0?'guild-donation-minus':'guild-donation-plus';button.setAttribute('aria-label',delta<0?'Giảm 10':'Tăng 10');button.onclick=()=>step(delta);}
 submit.dataset.testid='account-confirm';submit.setAttribute('aria-label','Xác nhận cống hiến');
 submit.onclick=()=>{if(!current()||!ui.canMutate())return;const state=donationState(item,ui.snapshot,coin,amount.value);if(!state.valid){refresh();return;}ui.fields.donationValue=amount.value;ui.perform(()=>ui.client.guildPurchase(item,{coinType:state.coinType,count:state.count}),'Đã đóng góp cho Guild và Team.');};
 function refresh(){
  const state=donationState(item,ui.snapshot,coin,amount.value),blocked=!ui.canMutate()||!current();
  amount.style.fontSize=amount.value.length>6?'12px':amount.value.length>4?'15px':'20px';amount.disabled=blocked;
  message.textContent=state.error;submit.disabled=blocked||!state.valid;native.buttonSkin(submit);
  for(const [radio,type]of radios){native.setSelected(radio,coin===type);radio.disabled=blocked;}
  for(const [id,type]of [['lblCostCash',1],['lblCostSecondCoin',2]])nativeDialogText(q(id,currency),numberText(donationState(item,ui.snapshot,type,amount.value).cost));
  for(const id of ['btnReduceNum','btnAddNum'])q(id).disabled=blocked;
 }
 amount.addEventListener('input',()=>{if(current()){ui.fields.donationValue=amount.value;refresh();}});
 for(const id of ['cimagechecklocal2','imgCashDonateTip'])q(id).title='Giá và hạn mức theo dữ liệu máy chủ local; không suy ra luật trả thưởng ẩn của Dark.';
 refresh();native.layout();overlay.initialFocus=amount;(ui.shopVisuals||(ui.shopVisuals=[])).push({dispose:()=>dialog.dispose()});return overlay;
}
