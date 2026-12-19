import {M824NativeUI} from './m824_native_ui.js';
import {RESULT_NATIVE_CATALOG} from './m828_result_catalog.js';
import {createNativeFlowChat} from './m84_flow.js';
import {element,assetImage,nativeText} from './m8_ui_helpers.js';
import {characterProgress} from './m83_chrome.js';
import {resultPortraitFit} from './m819_pvp_result_layout.js';
import {nativePortraitViewport} from './m83_tank_presentation.js';

const props=(node,values)=>Object.assign(node._native.description.properties,values);
const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
const number=value=>Number(value)||0;
const format=value=>number(value).toLocaleString('vi-VN');
export function resultRosterMedals(result,accountId){
 const fields=[['imgKiller','kill','Kẻ tàn sát',result.killerId],['imgAss','assist','Trợ công',result.assisterId],
  ['imgKda','allRound','MVP',[result.victoryMvpId,result.defeatMvpId].includes(accountId)?accountId:0],
  ['imgDestoryer','demolish','Công phá',[12,14,50,169].includes(result.mapId)?result.destroyerId:0]];
 return fields.map(([id,state,label,winner])=>({id,state,label,visible:!!winner&&winner===accountId}));
}
export function resultRewardPage(items,page=0){
 const pages=Math.max(1,Math.ceil(items.length/5)),index=Math.max(0,Math.min(pages-1,Math.trunc(number(page))));
 return {page:index,pages,items:Array.from({length:5},(_,i)=>items[index*5+i]||null)};
}
function updateNumber(node,value){
 node.textContent=String(value);node.title=node.textContent;
 const width=Number(node._native.description.properties.width)||100;
 node.style.fontSize=Math.min(Number(node._native.description.styles.fontSize)||12,width/(Math.max(1,node.textContent.length)*.62))+'px';
}

/** Original ResultPvpBroadFrame and child descriptors. Only the presentation
 * is imported: authoritative stats, rewards, chat and C613 remain local. */
export function renderNetzonePvpResult(view){
 const model=view.flow.model,host=at(element('div',null,'m828-result-native'),0,0,977,618);
 view.stage.append(host);
 const native=new M824NativeUI(host,RESULT_NATIVE_CATALOG,()=>{},{component:'ResultPvpBroadFrame',fixed:true});
 native.root.classList.add('m824-native','m828-result-frame');
 const q=(id,root=native.root)=>root.querySelector(`[data-native-id="${id}"]`),hide=(id,root=native.root)=>{const e=q(id,root);if(e)e.hidden=true;};
 native.applyState(native.root,'normal',false);
 hide('cvsBackTip');hide('cvsChat');
 q('imgWinSelf').hidden=!model.result.winCamp||model.result.winCamp!==model.selfCamp;
 q('imgWinEnemy').hidden=!model.result.winCamp||model.result.winCamp===model.selfCamp;
 const table=q('lstSelfCompClan').parentElement;table.setAttribute('role','table');table.setAttribute('aria-label','Thống kê hai đội');table.classList.add('m819-result-roster');
 const ranked=number(model.result.roomType)===9;
 q('cimagechecklocal1').hidden=!ranked;
 for(const [id,players,enemy] of [['lstSelfCompClan',model.teams.own,false],['lstOtherCompClan',model.teams.enemy,true]]){
  const list=q(id);list.replaceChildren();list.setAttribute('role','rowgroup');list.style.overflowY=players.length>5?'auto':'hidden';list.style.overflowX='hidden';
  list.setAttribute('aria-label',enemy?'Đội địch':'Đội bạn');
  players.forEach((player,index)=>{
   const row=native.component('ResultPvpAllPlayerRender');props(row,{x:0,y:index*36});row.classList.add('m86-result-player');
   row.dataset.accountId=String(player.accountId);row.dataset.camp=String(player.camp);row.setAttribute('role','row');
   if(player.escaped){native.applyState(row,'leave',false);row.classList.add('is-escaped');}else if(enemy)native.applyState(row,'enemy',false);
   if(player.accountId===model.selfAccountId)row.classList.add('is-self');
   row.setAttribute('aria-label',`${player.name} · ${enemy?'Đội địch':'Đội bạn'} · ${player.kills}/${player.deaths}/${player.assists}${player.escaped?' · Đã rời trận':''}`);
   const name=q('lblPlayerName',row);name.textContent=player.name;name.title=`${player.name} · ${player.tankName}${player.escaped?' · Đã rời trận':''}`;props(name,{width:96,height:21});
   q('lblBattleData',row).textContent=model.happy?`${player.eventPoints} điểm · #${player.eventRank??'—'}`:`${player.kills}/${player.deaths}/${player.assists}`;
   q('lblBattleData',row).classList.add('m828-result-kda');
   hide('cvsLevel',row);hide('btnAddFriend',row);hide('btnReport',row);
   const avatar=q('avatar',row);props(avatar,{width:200,height:200});avatar.replaceChildren(view.portrait(player.tank,0,0,200));
   for(const medal of resultRosterMedals(model.result,player.accountId)){
    const node=q(medal.id,row);node.hidden=!medal.visible;
    if(medal.visible){native.applyState(node,medal.state,false);node.setAttribute('role','img');node.setAttribute('aria-label',medal.label);}
   }
   for(const [id,value] of [['lblVirtue',player.elo],['lblEloChange',`${player.eloDelta>=0?'+':''}${player.eloDelta}`]]){
    const node=q(id,row);node.hidden=!ranked;updateNumber(node,value);
   }
   q('lblEloChange',row).style.color=player.eloDelta>=0?'#44ff00':'#ff8060';
   list.append(row);
  });
 }
 renderReward(view,native,q,hide);
 renderFeatured(view,native,q,hide);
 const chatUI=Object.create(view.ui);Object.defineProperty(chatUI,'state',{get:()=>view.client.state});
 view.resultChat=createNativeFlowChat(chatUI,true,{postmatch:true});view.stage.append(view.resultChat);
 const form=view.resultChat.querySelector('form'),input=form.querySelector('input'),send=form.querySelector('[type=submit]'),channel=form.querySelector('.m84-chat-channel');
 const inputSkin=native.component('SummerCharInputFrame');inputSkin.classList.add('m824-native');props(inputSkin,{width:464,height:38});
 for(const id of ['btnChannel','lblChannelName','txtInput','btnFriend','btnQuick'])hide(id,inputSkin);
 const sendSkin=native.image(q('btnSendChat',inputSkin)._native.description.styles.skin);hide('btnSendChat',inputSkin);
 native.mountDetached(inputSkin,form,{width:464,height:38});
 at(input,121,7,210,26);at(send,344,7,30,25);at(channel,33,10,52,19);send.replaceChildren(assetImage(sendSkin,'Gửi'));send.setAttribute('aria-label','Gửi');
 form.append(channel,input,send);input.setAttribute('aria-label','Chat tổng kết trận');form.style.width='464px';
 for(const [id,testId,label] of [['btnBack','postmatch-return-room','Về phòng'],['btnExit','postmatch-exit','Thoát về sảnh']]){
  const button=q(id);button.dataset.testid=testId;button.title=label;button.setAttribute('aria-label',label);button.onclick=()=>view.returnToLobby(id==='btnBack');
 }
 const time=number(model.result.battleTime),summary=element('div',`${model.outcomeText} · ${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}${model.happy?` · ${model.self?.eventPoints??0} điểm · Hạng ${model.self?.eventRank??'—'} · Quà đủ điều kiện gửi qua Hòm thư`:''}`,'m828-result-summary');
 summary.setAttribute('role','status');view.stage.append(at(summary,510,548,450,14));
 const background=view.ui?.nativeLobby?.root.querySelector('img')?.getAttribute('src')||Object.entries(view.ui?.m824Catalog?.bitmaps||{}).find(([key])=>key.includes('main_sea'))?.[1]?.url||view.ui?.assets?.get?.('lobby.background')?.url;
 if(background)view.root.style.setProperty('--pvp-result-background',`url("${background}")`);
 native.layout();return native;
}
function renderReward(view,native,q,hide){
 const model=view.flow.model,reward=model.rewards,frame=q('frmResult');frame.classList.add('m86-result-reward');frame.setAttribute('aria-label','Phần thưởng từ máy chủ');
 for(const [id,value] of [['lblCoin',reward.coins],['lblExp',reward.exp],['lblMerit',reward.teamMerit]])updateNumber(q(id,frame),format(value));
 for(const id of ['imgTankExp','frmTankExpProgress','lblTankExp','lblExpFullTip','lblCharExpFullTip'])hide(id,frame);
 const exp=q('frmExpTitle',frame),character=view.client.state.meta?.character,chrome=view.ui?.assets?.chrome;
 if(character&&chrome){
  const progress=characterProgress(character,chrome),max=progress.need<0;
  q('lblExpRate',exp).hidden=max;q('lblAtk0',exp).hidden=max;q('lblAtk2',exp).hidden=max;q('lblNextExp',exp).hidden=max;q('frmNextLevel',exp).hidden=max;
  updateNumber(q('lblExpRate',exp),progress.need>0?(progress.exp*100/progress.need).toFixed(2):'100.00');
  updateNumber(q('lblCurrentExp',exp),max?'MAX':progress.exp);updateNumber(q('lblNextExp',exp),max?'MAX':progress.need);
  for(const [id,level] of [['frmCurrentLevel',progress.level],['frmNextLevel',progress.level+1]]){
   const node=q(id,exp),asset=view.ui.assets.get(`chrome.charLevel${level}`);props(node,{width:80,height:40});node.replaceChildren(...(asset?[assetImage(asset,'Cấp '+level)]:[]));
  }
 }
 const names={base:'Base',event:'Act',double:'Double',avatar:'Avatar',decoration:'Ornament',daily:'Daily',vip:'Vip'};
 for(const [id,total,segments,label] of [['frmCoinProgress',reward.coins,reward.coinSegments,'Bạc'],['frmExpPercent',reward.exp,reward.expSegments,'EXP']]){
  const bar=q(id,frame);bar.setAttribute('role','img');const description=`${label}: ${format(total)}. `+segments.map(s=>`${s.label||'Cơ bản'}: ${format(s.value)}`).join('; ');bar.setAttribute('aria-label',description);bar.title=description;
  for(const key of Object.values(names)){hide('img'+key,bar);hide('lbl'+key,bar);}
  let x=3;
  for(const segment of segments){const name=names[segment.kind],image=q('img'+name,bar),text=q('lbl'+name,bar),width=410*segment.fraction;if(!image||!text)continue;
   image.hidden=text.hidden=false;props(image,{x,scaleX:segment.fraction});props(text,{x,y:4,width});updateNumber(text,`${segment.label||'Cơ bản'}+${format(segment.value)}`);text.style.fontSize=Math.max(10,parseFloat(text.style.fontSize))+'px';x+=width;
  }
 }
 const items=q('cvsItem',frame);items.classList.add('m86-reward-items');items.replaceChildren();let page=0,previous,next,pager;
 const render=()=>{
  items.replaceChildren();const current=resultRewardPage(reward.items,page);page=current.page;items.dataset.page=String(page+1);
  current.items.forEach((item,index)=>{
   const box=native.component('rewardGoodsBox');props(box,{x:index*87.6+1,y:0,scaleX:.9,scaleY:.9});box.classList.add('m86-reward-item');
   if(!item){native.applyState(box,'lose',false);props(q('imgItem',box),{width:42,height:42});box.setAttribute('aria-label','Không có vật phẩm');}
   else{
    const def=view.ui?.assets?.garage?.items?.[String(item.templateId)]||{},icon=view.ui?.assets?.get?.(def.icon),name=nativeText(def.name)||`Vật phẩm ${item.templateId}`;
    if(icon)native.setImage(q('imgItem',box),icon);else{const label=element('span',name,'m828-item-fallback');box.append(at(label,12,12,68,38));}
    updateNumber(q('lblItemCount',box),'×'+format(item.count));hide('imgSettleType',box);box.title=`${name} ×${format(item.count)}`;box.setAttribute('aria-label',box.title);box.dataset.templateId=String(item.templateId);
   }
   box.setAttribute('role','img');items.append(box);
  });
  if(pager){pager.textContent=`${page+1}/${current.pages}`;previous.disabled=page===0;next.disabled=page===current.pages-1;}
  native.layout();
 };
 if(reward.items.length>5){
  previous=at(element('button','‹','m86-reward-page'),337,57,25,25);next=at(element('button','›','m86-reward-page'),420,57,25,25);pager=at(element('span',null,'m86-reward-page-number'),363,61,54,20);pager.setAttribute('aria-live','polite');
  for(const [button,label,step] of [[previous,'Trang vật phẩm trước',-1],[next,'Trang vật phẩm sau',1]]){button.type='button';button.setAttribute('aria-label',label);button.onclick=()=>{page+=step;render();};}
  frame.append(previous,pager,next);
 }
 render();
}
function renderFeatured(view,native,q,hide){
 const model=view.flow.model,player=model.featured||model.self,frame=q('cvsResultTank');frame.classList.add('m86-result-featured');frame.setAttribute('aria-label','Tank nổi bật');hide('btnBuy',frame);hide('btnOppose',frame);
 const honors=q('lstHonor',frame);honors.replaceChildren();
 if(!player){hide('viewTank',frame);q('lblTankName',frame).textContent='';q('lblCharName',frame).textContent='Không có người chơi nổi bật';return;}
 const name=q('lblTankName',frame);name.textContent=player.tankName;name.title=player.tankName;
 q('lblCharName',frame).textContent=player.name;q('lblCharName',frame).title=player.name;
 const avatar=q('viewTank',frame),portrait=view.portrait(player.tank,0,0,200),bounds=nativePortraitViewport(view.portraits.presentation?.portraits?.[String(view.portraits.tankExternal(player.tank))]),fit=resultPortraitFit(bounds,200,140);
 props(avatar,{x:31,y:70,width:200,height:140});avatar.style.overflow='hidden';Object.assign(portrait.style,{left:fit.x+'px',top:fit.y+'px',transformOrigin:'0 0',transform:`scale(${fit.scale})`});avatar.replaceChildren(portrait);
 let index=0;
 for(const [field,state,label] of [['killerId','Killer','Kẻ tàn sát'],['assisterId','Assist','Trợ công'],['kdaId','Kda','MVP']])if(model.result[field]===player.accountId){const item=native.component('HonnorItem');props(item,{x:index++*67,y:0});native.applyState(item,state,false);item.setAttribute('role','img');item.setAttribute('aria-label',label);honors.append(item);}
}
