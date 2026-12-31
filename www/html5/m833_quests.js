import {M831Events} from './m831_events.js';
import {SOCIAL_NATIVE_CATALOG as C} from './m833_social_catalog.js';

const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});
const fmt=n=>Number(n).toLocaleString('vi-VN');

export class M833Quests extends M831Events{
 constructor(options){super({...options,mode:'quests',nativeComponent:'MainQuestesFrame',nativeCatalog:C,stageSize:{width:1000,height:600},apiBase:'/api/netzone-quests/',storagePrefix:'bb-m833-quests:'});this.onNavigate=options.onNavigate||(()=>{});this.onLegacy=options.onLegacy||(()=>{});}
 initExtra(){
  Object.assign(this.surface.style,{inset:'auto',left:'94px',top:'44px',width:'812px',height:'512px'});
  this.root.classList.add('m833-quests');this.root.setAttribute('aria-label','Nhiệm vụ');this.q('btnClose').dataset.testid='quest-close';
  Object.assign(this.statusLine.style,{left:'280px',top:'52px',width:'470px',height:'20px'});
  Object.assign(this.retry.style,{left:'575px',top:'484px',width:'210px',height:'24px'});
  this.section=0;this.selected=null;
  for(const id of ['swfGotoFx','cvsChooseReward','frmQuestDiffer'])this.hide(id);
  const extra=el('button','Tiếp tế máy chủ','m833-legacy');extra.type='button';extra.onclick=()=>this.onLegacy();extra.dataset.testid='quest-legacy';this.supplyButton=extra;
 }
 render(){if(!this.data)return;
  const titles=['Nhiệm vụ chính','Nhiệm vụ phụ','Nhiệm vụ hoạt động'];
  const groups=titles.map((_,i)=>this.data.quests.filter(q=>q.group===i));
  const list=this.q('accQuestTitle'),scroll=list.querySelector('.m833-quest-rows')?.scrollTop||0;list.replaceChildren();list.classList.add('m833-quest-groups');
  const rows=groups[this.section];if(!rows.some(q=>q.id===this.selected))this.selected=rows[0]?.id;
  groups.forEach((quests,index)=>{const active=index===this.section,b=el('button',titles[index]+(quests.some(q=>q.ready)?' (Được nhận)':''),'m833-quest-header');b.type='button';b.setAttribute('aria-expanded',String(active));b.onclick=()=>{this.section=index;this.selected=null;this.render();};list.append(b);if(!active)return;
   const area=el('div',null,'m833-quest-rows');list.append(area);for(const q of quests){const button=el('button',q.name,'m833-quest-entry'+(q.ready?' is-ready':'')+(q.claimed?' is-claimed':''));button.type='button';button.title=q.name;button.setAttribute('aria-pressed',String(q.id===this.selected));button.dataset.questId=q.id;if(q.provenance)button.dataset.questProvenance=q.provenance;button.onclick=()=>{this.selected=q.id;this.render();};area.append(button);}if(!quests.length)area.append(el('p','Hiện chưa có nhiệm vụ.'));
  });
  list.append(this.supplyButton);
  this.details();this.native.layout();this.refresh();
  list.querySelector('.m833-quest-rows').scrollTop=scroll;
 }
 details(){const q=this.data.quests.find(q=>q.id===this.selected),content=this.q('vboxQuest');content.hidden=!q;this.q('lblNoQuest').hidden=!!q;
  if(!q){for(const id of ['btnGetReward','btnAlreadyGetReward','btnGoTo'])this.hide(id);this.t('lblNoQuest','Hiện chưa có nhiệm vụ trong nhóm này.');return;}
  content.dataset.questProvenance=q.provenance||'';
  this.t('lblName',q.name);this.q('lblName')._native.description.properties.width=440;
  this.t('txtQuestDesc',q.description+(q.daily?'\nLàm mới lúc 00:00 giờ Việt Nam.':''));this.q('txtQuestDesc')._native.description.properties.height=q.daily?44:36;
  this.t('lblCheckDesc',q.checkDescription);Object.assign(this.q('lblCheckDesc')._native.description.properties,{width:255,height:35});this.t('lblPlan',fmt(Math.min(q.progress,q.need))+'/'+fmt(q.need));
  this.q('imgComplete').hidden=!q.ready;this.q('imgComplete').parentElement.style.overflow='visible';
  this.q('btnAlreadyGetReward').hidden=!q.claimed;const claim=this.q('btnGetReward');claim.hidden=q.claimed;claim.disabled=this.busy||!!this.pending||!q.ready;claim.dataset.testid='quest-claim-native';claim.setAttribute('aria-label',q.claimed?'Đã nhận thưởng':'Nhận thưởng nhiệm vụ');
  const go=this.q('btnGoTo');go.hidden=q.claimed||q.ready;go.disabled=this.busy||!!this.pending||!q.active;go.dataset.testid='quest-go-native';go.setAttribute('aria-label','Đi đến '+({pve:'Phụ bản',ranked:'Xếp hạng',garage:'Tank',companions:'Trợ thủ',profile:'Nhân vật'}[q.target]||'Sảnh'));go.style.transform='translateX(110px)';
  this.hide('txtQuestRewardDesc');const rewards=this.q('vboxReward');rewards.replaceChildren();rewards._native.flowLayout='rows';rewards._native.description.properties.width=455;rewards._native.description.properties.height=Math.ceil(q.rewards.length/5)*110;this.q('cvsStaticReward')._native.description.properties.height=22+Math.ceil(q.rewards.length/5)*110;rewards.classList.add('m833-quest-rewards');
  for(const r of q.rewards){const card=el('div',null,'m833-quest-reward'),image=el('img');image.src=this.rewardArt(r).url;image.alt='';card.title=r.name+' ×'+fmt(r.quantity);card.append(image,el('span',r.name),el('strong',fmt(r.quantity)));rewards.append(card);}
 }
 refresh(){this.retry.hidden=!this.pending;this.retry.disabled=this.busy;const q=this.data?.quests.find(q=>q.id===this.selected);this.q('btnGetReward').disabled=this.busy||!!this.pending||!q?.ready;this.q('btnGoTo').disabled=this.busy||!!this.pending||!q?.active;}
 rewardArt(r){if(r.kind==='stamina')return C.art.thew;if(r.kind==='experience')return this.assets.get('chrome.expLabel')||C.art.thew;if(r.kind==='item')return C.art['item:'+r.id]||this.itemArt(r.id);return this.assets.get({cash:'currency.money',golden:'currency.diamond',gift:'currency.coupon'}[r.id])||this.itemArt(r.id);}
 showReceipt(receipt){const panel=this.dialog('Nhận quà thành công');panel.append(el('p',receipt.rewards.map(r=>r.name+' ×'+fmt(r.quantity)).join(' · '),'m831-receipt-text'));const items=el('div',null,'m831-receipt-items');for(const r of receipt.rewards){const item=el('div'),image=el('img');image.src=this.rewardArt(r).url;image.alt='';item.append(image,el('span',r.name+' ×'+fmt(r.quantity)));items.append(item);}panel.append(items);}

 action(id){if(id==='btnClose')return this.onClose();if(this.busy||this.pending)return;const q=this.data?.quests.find(q=>q.id===this.selected);if(!q)return;if(id==='btnGetReward'&&q.ready)return this.perform({action:'quest_claim',questId:q.id});if(id==='btnGoTo'&&q.active)return this.onNavigate(q.target,q.mapId);}
}
