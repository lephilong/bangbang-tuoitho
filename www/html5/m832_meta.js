import {M831Events,eventQuantity} from './m831_events.js';
import {META_NATIVE_CATALOG as C} from './m832_meta_catalog.js';
import {EVENT_ITEMS} from './m831_event_items.js';
import {attachNativeScroll} from './m881_native_scroll.js';
import {nativeServerSeconds} from './m84_character.js';
import {originalDialog,nativeDialogText} from './m884_native_dialogs.js';

const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});
const at=(n,x,y,w,h)=>{Object.assign(n.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return n;};
const fmt=n=>Number(n).toLocaleString('vi-VN');
const PANEL={bonfire:['BonfireActFrame',824,526],mystery:['MysteriousStoreFrame',816,551],signin:['SigninAwardFrame',690,600],conversions:['ConvertFrame',882,532],vip:['VipViewFrame',682,610],vip_privileges:['VipPrivilegeFrame',860,591]};
const CONVERT_TABS={btnAct:4,btnMeterial:2,btnJewel:3,btnAssist:5,btnTankItem:6,btnMasterExclusive:23};
const COINS=['Xu Vàng','Bạc','Xu Khóa'];

export function vipPresentation(character,serverNow,levels=C.rules.vipPrivileges){
 const ordered=[...levels].sort((a,b)=>Number(a.nId)-Number(b.nId));
 const points=Math.max(0,Number(character?.vipPoints)||0),active=Number(character?.vipTime)>Number(serverNow);
 const level=active?(ordered.filter(row=>points>=Number(row.nPoint)).at(-1)?.nId||0):0;
 const next=ordered.find(row=>Number(row.nPoint)>points)||null,preview=next||ordered.at(-1)||null;
 const progress=next?Math.max(0,Math.min(1,points/Number(next.nPoint)||0)):preview?1:0;
 return{points,level,next,preview,progress};
}

export class M832Meta extends M831Events{
 constructor(options){const mode=options.mode,config=PANEL[mode];if(!config)throw new Error('Màn hình sự kiện không tồn tại.');super({...options,nativeComponent:config[0],nativeCatalog:C,stageSize:{width:1000,height:['vip','vip_privileges'].includes(mode)?620:600},apiBase:'/api/netzone-meta/',storagePrefix:'bb-m832-pending:'});this.onMode=options.onMode||(()=>{});}
 initExtra(){
  const [component,w,h]=PANEL[this.mode],height=['vip','vip_privileges'].includes(this.mode)?620:600;
  Object.assign(this.surface.style,{inset:'auto',left:(1000-w)/2+'px',top:(height-h)/2+'px',width:w+'px',height:h+'px'});
  this.root.classList.add('m832-'+this.mode);this.root.setAttribute('aria-label',{bonfire:'Tiệc Lửa trại',mystery:'Cửa hàng thần bí',signin:'Điểm danh tháng',conversions:'Đổi vật phẩm',vip:'VIP',vip_privileges:'Đặc quyền VIP'}[this.mode]);
  const close=this.q('btnClose');close.dataset.testid='meta-close';
  at(this.statusLine,24,35,w-110,24);this.statusLine.classList.add('m832-notice');at(this.retry,w-195,h-24,170,22);this.retry.dataset.testid='meta-retry';
  this.extraMovies=[];this.nativeCards=[];
  if(this.mode==='bonfire')this.initBonfire();
  else if(this.mode==='mystery'){this.hide('btnUnlockBuy');this.hide('effectUnlockBuy');this.q('btnRefeshGoodsList').setAttribute('aria-label','Làm mới cửa hàng');this.countdownTimer=setInterval(()=>this.countdown(),1000);}
  else if(this.mode==='signin'){for(const id of ['btnDoubleSignin','btnBecomeVip','swfSignin'])this.hide(id);this.q('btnSignin').dataset.testid='meta-signin';}
  else if(this.mode==='conversions'){this.convertTab='btnMeterial';this.convertPage=0;}
  else if(this.mode==='vip'){
   this.native.applyState(this.root,'first',false);
   for(const id of ['lblLeftVipDay','lblVipTodayPoint','csvVipAdd','csvNextVip','btnMoreVip','swfGetVipLvReward'])this.hide(id);
   const buy=this.q('btnBuyVip');buy.disabled=true;buy.title='Chưa mở nạp VIP';
   this.q('btnVipPrivilege').dataset.testid='meta-vip-privileges';
  }
  else if(this.mode==='vip_privileges'){for(const id of ['btnMoreVip','lblVipLevelAwardDesc'])this.hide(id);this.q('btnLeft').title='Cấp trước';this.q('btnRight').title='Cấp sau';}
  this.refresh();
 }
 initialReady(ready){
  if(ready){if(this.initialControls){for(const [control,disabled]of this.initialControls)control.disabled=disabled;this.initialControls=null;}return;}
  this.initialControls??=new Map();for(const control of this.root.querySelectorAll('button,input,select,textarea')){if(control===this.q('btnClose')||control===this.retry||control===this.q('btnRefeshGoodsList'))continue;if(!this.initialControls.has(control))this.initialControls.set(control,control.disabled);control.disabled=true;}
 }
 update(){
  super.update();if(this.disposed||!this.data||!['vip','vip_privileges'].includes(this.mode))return;
  const c=this.client.state?.meta?.character||{},now=nativeServerSeconds(this)??this.data.serverNow;
  const {level}=vipPresentation(c,now),key=JSON.stringify([c.name,c.avatarId,c.vipTime,c.vipPoints,level,this.vipIndex]);
  if(key===this.vipSnapshotKey)return;this.vipSnapshotKey=key;
  this.renderVip();this.native.layout();
 }
 image(parent,id,count=1,size=50,{frame=false,quality=null}={}){
  const box=el('div',null,'m832-item'),img=el('img'),art=this.itemArt(id),item=EVENT_ITEMS.items[id];
  box.style.width=size+'px';box.style.height=size+'px';img.src=art.url;img.alt=item?.name||'';box.title=(item?.name||'Vật phẩm '+id)+' ×'+fmt(count);
  const quantity=el('span',fmt(count));box.append(img,quantity);
  if(frame){const color=['white','white','green','blue','purple','orange'][Math.max(0,Math.min(5,quality??item?.quality??1))],border=this.assets.get('m85.tank.bg2_'+color);
   if(border){box.classList.add('m881-framed-item');Object.assign(box.style,{background:`url("${border.url}") center/100% 100% no-repeat`,boxSizing:'border-box',padding:'3px'});}
   Object.assign(quantity.style,{font:'bold 13px Tahoma',bottom:'0',right:'0',textShadow:'1px 1px 2px black'});
  }
  parent.append(box);return box;
 }
 nativeImage(id,art,root=this.root){if(art)this.native.setImage(this.q(id,root),art);}
 initBonfire(){
  this.native.applyState(this.root,'VN',false);const background=this.root.firstElementChild;background.replaceChildren();background.classList.add('m832-bonfire-border');Object.assign(background.style,{display:'grid',gridTemplateColumns:'30px 1fr 30px',gridTemplateRows:'5px 1fr 5px',backgroundImage:`url("${C.art.grid9_middle_center.url}")`});
  for(const row of ['top','middle','bottom'])for(const column of ['left','center','right']){const tile=el('span');if(row==='middle'&&column!=='center')Object.assign(tile.style,{width:'5px',justifySelf:column==='left'?'start':'end'});tile.style.background=`url("${C.art['grid9_'+row+'_'+column].url}") center/100% 100%`;background.append(tile);}
  const title=el('img',null,'m832-bonfire-title');title.src=C.art.grid9_title_big.url;title.alt='Tiệc Lửa trại';background.append(title);this.nativeImage('btnClose',C.art['bonfire:close']);
  const rule=this.q('btnRule');rule.hidden=false;Object.assign(rule._native.description.properties,{visible:true,width:22,height:22});rule.style.background=`url("${C.art['bonfire:help'].url}") center/contain no-repeat`;rule.style.filter='hue-rotate(-110deg)';rule.title='Mở cả ngày. Đổi 5 Mảnh Củi lấy 1 Củi. Tiếp lửa nhận 1 trứng ngẫu nhiên. Nhận thưởng theo Điểm Củi tích lũy của bạn: 50 / 200 / 500 / 1000.';
  this.t('_BonfireActFrame_Label4','Điểm Củi');this.t('_BonfireActFrame_Text3','Xem\nQuà');this.t('label1','Thưởng Giai Đoạn');this.t('label2','Quy Tắc');Object.assign(this.q('label2')._native.description.styles,{horizontalCenter:260,fontSize:15});
  this.t('txtRule','Đổi 5 Mảnh Củi lấy 1 Củi. Mỗi lượt tiếp lửa cộng 1 Điểm Củi và nhận 1 Trứng Tank. Nhận thưởng khi Điểm Củi đạt 50 / 200 / 500 / 1000, mỗi mốc nhận một lần.');
  this.hide('cpWinningInfo');this.fire=this.q('imgBonfire');this.fire._native.description.properties.width=247;this.fire._native.description.properties.height=355;
  this.fireRewards=this.q('boxReward');this.fireRewards.classList.add('m832-fire-rewards');this.fireRewards._native.description.properties.height=54;this.fireRewards._native.description.styles.verticalCenter=199;
  this.bonfireList=this.q('lstQuest');this.bonfireList._native.description.properties.width=328;this.bonfireList.classList.add('m832-bonfire-list');this.bonfireList.replaceChildren();
  this.bonfireScroll=attachNativeScroll(this.root,this.bonfireList,this.assets,{x:775,y:120,length:174,step:65,testId:'bonfire-quest-scroll'});
  this.rewardScroll=attachNativeScroll(this.root,this.fireRewards,this.assets,{x:87,y:491,length:326,step:55,horizontal:true,testId:'bonfire-reward-scroll'});
  this.q('btnAddFire').dataset.testid='meta-bonfire-feed';this.q('btnAddFire').setAttribute('aria-label','Tiếp lửa bằng 1 Củi');
 }
 movie(parent,name,w,h){const frame=el('iframe',null,'m832-bonfire-movie');frame.src='./assets_m832/bonfire-'+name+'.html';frame.title='Hiệu ứng Lửa trại';frame.width=String(w);frame.height=String(h);frame.tabIndex=-1;frame.setAttribute('sandbox','allow-scripts');frame.onload=()=>frame.contentWindow?.postMessage({type:'bbdark:visibility',visible:!document.hidden},'*');parent.replaceChildren(frame);this.extraMovies.push(frame);return frame;}
 render(){if(!this.data)return;this.initialReady(true);this.retry.hidden=!this.pending;
  if(this.mode==='bonfire')this.renderBonfire();else if(this.mode==='mystery')this.renderMystery();else if(this.mode==='signin')this.renderSignin();else if(this.mode==='conversions')this.renderConversions();else this.renderVip();this.native.layout();this.refresh();
 }
 refresh(){const blocked=this.busy||!!this.pending||!this.data;if(!this.data)this.initialReady(false);this.root.setAttribute('aria-busy',String(!this.data||this.busy));this.retry.hidden=!this.pending;this.retry.disabled=this.busy;
  for(const b of this.root.querySelectorAll('[data-meta-mutate]')){b.disabled=blocked||b.dataset.unavailable==='true';this.native.buttonSkin(b);}
 }
 mutate(button,unavailable,action,testId){button.dataset.metaMutate='true';button.dataset.unavailable=String(!!unavailable);button.disabled=this.busy||!!this.pending||!!unavailable;button.onclick=action;this.native.buttonSkin(button);if(testId)button.dataset.testid=testId;}
 renderBonfire(){const fire=this.data.bonfire;this.t('txtRule','Đổi 5 Mảnh Củi lấy 1 Củi. Mỗi lượt tiếp lửa cộng 1 Điểm Củi và nhận 1 Trứng Tank. Nhận thưởng khi Điểm Củi đạt 50 / 200 / 500 / 1000, mỗi mốc nhận một lần.');this.t('lblFireVal',fmt(fire.score));const feed=this.q('btnAddFire');feed.title='Củi ×'+fmt(fire.wood);this.mutate(feed,fire.wood<1,()=>this.perform({action:'bonfire_feed'}),'meta-bonfire-feed');
  const stage=Math.max(1,Math.min(2,fire.stages.filter(q=>fire.score>=q.need).length));if(this.fire.dataset.movie!==String(stage)){this.fire.dataset.movie=String(stage);this.movie(this.fire,'fire_'+stage,247,355);}
  this.fireRewards.replaceChildren();for(const egg of fire.eggs)this.image(this.fireRewards,egg.itemId,1,50,{frame:true});
  this.bonfireList.replaceChildren();this.nativeCards=[];for(const [index,q]of fire.stages.entries()){const row=this.native.component('BonfireQuestRender',{y:index*65,width:330});this.t('lblCheckCount',fmt(fire.score)+'/'+fmt(q.need),row);this.q('cvsBar',row).style.clipPath=`inset(0 ${100-100*Math.min(1,fire.score/q.need)}% 0 0)`;const reward=this.q('boxReward',row);Object.assign(reward._native.description.properties,{width:51,height:51});reward.replaceChildren();this.image(reward,q.itemId,1,51,{frame:true});const b=this.q('btnAward',row);b.hidden=q.claimed;this.q('imgHasAward',row).hidden=!q.claimed;this.mutate(b,!q.active||fire.score<q.need,()=>this.perform({action:'bonfire_claim',questId:q.id}),'meta-bonfire-claim-'+q.id);b.setAttribute('aria-label','Nhận mốc '+q.need+' Điểm Củi');this.bonfireList.append(row);this.nativeCards.push(row);}
  for(const [index,count]of [5,50].entries()){const row=this.q('frmConvert'+(index+1));row.hidden=false;Object.assign(row._native.description.properties,{width:365,height:100});Object.assign(this.q('image1',row)._native.description.properties,{width:365,height:100});for(const n of row.querySelectorAll(':scope>[data-native-id]'))n.hidden=!['image1','item0','frmConvertItem','btnConvert'].includes(n.dataset.nativeId);const input=this.q('item0',row),output=this.q('frmConvertItem',row);Object.assign(input._native.description.properties,{x:14,y:17,width:57,height:57});Object.assign(output._native.description.properties,{x:284,y:5,width:76,height:76});input.replaceChildren();output.replaceChildren();input.style.overflow=output.style.overflow='visible';const cost=this.image(input,3205526,count,57,{frame:true,quality:5});cost.lastChild.textContent=fmt(fire.shards)+'/'+count;Object.assign(cost.lastChild.style,{bottom:'-19px',left:'-12px',right:'-12px',textAlign:'center'});const wood=this.image(output,3205525,count/5,76,{frame:true,quality:5});wood.lastChild.hidden=count===5;const label=el('b','Củi Lửa Trại');Object.assign(label.style,{position:'absolute',top:'77px',width:'98px',left:'-11px',font:'bold 12px Arial',color:'white',textAlign:'center',textShadow:'1px 1px 2px black'});output.append(label);this.q('btnConvert',row)._native.description.styles.verticalCenter=-7;this.mutate(this.q('btnConvert',row),fire.shards<count,()=>this.perform({action:'bonfire_convert',recipeId:index?990042:990041}),'meta-bonfire-convert-'+count);}
 }
 renderMystery(){this.mysteryReceived=performance.now();const shop=this.data.mystery;for(const offer of shop.slots){const card=this.q('frmGoods'+(offer.slot+1));this.t('lblItemName',offer.name+' ×'+fmt(offer.count),card);this.t('lblLimit',offer.bought?'Đã mua':'Còn '+offer.left,card);this.hide('cvsArgo',card);this.t('comPrice',fmt(offer.price)+' Xu Vàng',card);const image=this.q('imgItem',card);image.replaceChildren();this.image(image,offer.item,offer.count,100);const b=this.q('btnBuy',card);this.mutate(b,offer.bought||offer.left<1,()=>this.confirmMystery(offer),'meta-mystery-buy-'+offer.slot);b.setAttribute('aria-label','Mua '+offer.name);}
  this.countdown();
 }
 countdown(){if(!this.data?.mystery||this.disposed)return;const s=this.data.mystery,seconds=Math.max(0,s.next-s.now-Math.floor((performance.now()-this.mysteryReceived)/1000));this.t('lblTip',`Làm mới sau ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} · Hạn mua chung toàn server`);if(!seconds&&!this.loading&&!this.busy&&performance.now()>=(this.nextRefreshAttempt||0)){this.nextRefreshAttempt=performance.now()+5000;this.load(true);}}
 confirmMystery(offer){
  if(this.pending||this.busy||!this.current())return;
  const quote=Object.freeze({period:this.data.mystery.period,slot:offer.slot,item:offer.item,count:offer.count,price:offer.price,name:offer.name});
  this.nativeMysteryDialog(quote,()=>{
   if(!this.current()||this.busy||this.pending)return;
   const current=this.data?.mystery,slot=current?.slots.find(row=>row.slot===quote.slot);
   if(current?.period!==quote.period||!slot||slot.item!==quote.item||slot.count!==quote.count||slot.price!==quote.price||slot.bought||slot.left<1){
    this.closeModal();this.notice('Cửa hàng đã thay đổi. Mở lại món hàng để xem giá và số lượng mới.',true);return;
   }
   if(this.data.currency[0]<quote.price){this.notice('Không đủ Xu Vàng để mua món hàng này.',true);return;}
   return this.perform({action:'mystery_buy',period:quote.period,slot:quote.slot});
  });
 }
 nativeMysteryDialog(quote,onConfirm){
  this.closeModal();this.closeTools();
  const dialog=originalDialog('StoreItemBuyAskFrame',398,400,'Mua tại Cửa hàng thần bí',this.assets,()=>this.closeModal());
  this.modalNativeDialog=dialog;this.modal=dialog.overlay;this.modalPanel=dialog.root;
  const {native,q}=dialog;dialog.overlay.dataset.testid='meta-mystery-confirm-native';dialog.close.dataset.testid='event-dialog-close';
  const name=q('lblGoodsName');nativeDialogText(name,`${quote.name} ×${fmt(quote.count)}`);name.title=name.textContent;
  Object.assign(name._native.description.properties,{width:330});Object.assign(name.style,{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});
  this.image(q('imgIcon'),quote.item,quote.count,100);
  const quantity=q('txtBuyNum');quantity.value='1';quantity.readOnly=true;quantity.setAttribute('aria-label','Một gói hàng mỗi ô mỗi kỳ');quantity.dataset.testid='meta-mystery-quantity';
  for(const id of ['btnAddNum','btnReduceNum']){q(id).disabled=true;q(id).title='Mỗi tài khoản mua một gói tại mỗi ô trong một kỳ, theo cấu hình local.';}
  const price=q('comPriceLabel');native.applyState(price,'CASH',false);nativeDialogText(q('lblCount',price),fmt(quote.price));dialog.currency(q('imgCurrency',price),'cash');
  const confirm=q('btnConfirm');confirm.dataset.testid='meta-confirm';confirm.setAttribute('aria-label','Xác nhận mua');confirm.onclick=onConfirm;confirm.disabled=this.data.currency[0]<quote.price;
  const status=dialog.status(321);status.textContent=confirm.disabled?'Không đủ Xu Vàng.':'Một gói/ô/kỳ · Máy chủ xác nhận giá và tồn kho.';
  this.root.append(dialog.overlay);native.layout();confirm.focus({preventScroll:true});
 }
 renderSignin(){const sign=this.data.signin;this.t('lblSigninTitle','Tháng '+sign.month);this.q('lblSigninTitle').style.color='#ffe16a';this.t('lblSignInDays',sign.count);const first=new Date(Date.UTC(sign.year,sign.month-1,1)).getUTCDay();for(let i=1;i<=42;i++){const cell=this.q('frmSign'+i),day=i-first;cell.hidden=day<1||day>sign.daysInMonth;if(cell.hidden)continue;this.t('lblDay',day,cell);this.q('imgSigned',cell).hidden=!sign.signed.includes(day);this.hide('imgDouble',cell);const marker=this.q('cimagechecklocal1',cell);const missed=day<sign.day&&!sign.signed.includes(day);marker.hidden=!missed&&day!==sign.day;if(!marker.hidden)this.native.setImage(marker,C.art['signin:'+(day===sign.day?'img_today':'img_pass_day')]);const image=this.q('imgItem',cell);image.replaceChildren();const gift=sign.calendar.find(r=>r.day===day);if(gift?.available)this.image(image,gift.itemId,1,44);this.q('imgWeeken',cell).hidden=![0,6].includes((i-1)%7);cell.title='Ngày '+day+(sign.signed.includes(day)?' · Đã điểm danh':'')+' · '+(gift?.contents||[]).map(r=>r.name+' ×'+fmt(r.quantity)).join(' · ');cell.dataset.itemId=String(gift?.itemId||'');for(const id of ['imgWeeken','imgItem'])this.q(id,cell).style.filter=missed?'grayscale(1) brightness(.8)':'';cell.setAttribute('aria-label',cell.title);cell.style.pointerEvents='auto';cell.style.cursor=day===sign.day&&sign.canSignIn?'pointer':'';cell.onclick=()=>{if(day===sign.day&&sign.canSignIn&&!this.busy&&!this.pending)this.perform({action:'signin'});};}
  const button=this.q('btnSignin');this.mutate(button,!sign.canSignIn,()=>this.perform({action:'signin'}),'meta-signin');button.setAttribute('aria-label',sign.signed.includes(sign.day)?'Đã điểm danh hôm nay':sign.canSignIn?'Điểm danh hôm nay':'Bảng gốc chưa có quà cho ngày này');
  const next=[5,12,21].find(n=>!sign.stages.includes(n));for(const target of [5,12,21]){const frame=this.q('frmCount'+target+'Day');const reward=sign.stageRewards[String(target)];const img=this.q('imgItem',frame);this.native.setImage(img,this.rewardArt(reward.rewards.find(r=>r.kind==='item')||reward.rewards[0]));frame.title=reward.contents.map(r=>r.name+' ×'+fmt(r.quantity)).join(' · ');frame.style.filter=sign.stages.includes(target)?'grayscale(1)':'';frame.style.pointerEvents='auto';frame.style.cursor=target===next&&sign.count>=target?'pointer':'default';frame.dataset.testid='meta-signin-stage-'+target;frame.setAttribute('role','button');frame.setAttribute('aria-label','Nhận mốc '+target+' ngày');frame.tabIndex=0;frame.onclick=()=>{if(target===next&&sign.count>=target&&!this.busy&&!this.pending)this.perform({action:'signin_stage',target});};frame.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();frame.click();}};const label=this.q('img'+target+'Day');label.hidden=false;this.native.setImage(label,{...C.art['signin:t1_signin_'+target+'_t'],width:94,height:17});}
  const progress=this.q('imgSignInProgress');progress.hidden=!sign.count;const count=sign.count,x=count<=5?count/5*42:count<=12?99+(count-5)/7*75:231+(count-12)/9*72;progress._native.description.properties.scaleX=Math.min(303,Math.max(0,Math.trunc(x)))/303;
  const vip=this.q('comVipGift'),gift=sign.vipGift;
  vip.dataset.testid='signin-vip-gift';vip.dataset.vipLevel=String(gift?.level||0);vip.dataset.giftItemId=String(gift?.itemId||0);
  for(let index=0;index<6;index++){
   const slot=this.q('comItem'+index,vip),reward=gift?.contents?.[index];
   slot.replaceChildren();slot.hidden=!reward;if(!reward)continue;
   Object.assign(slot._native.description.properties,{width:50,height:50});
   slot.classList.add('m881-signin-vip');slot.title=reward.name+' ×'+fmt(reward.quantity);
   slot.setAttribute('aria-label',slot.title);slot.dataset.rewardId=String(reward.id);
   const frame=C.logicalImagePaths['zh_cn/gui_summer/controls/shop/convertitembox_50x50.png'];
   if(frame)slot.style.background=`url("${frame.url}") center/contain no-repeat`;
   const image=el('img');image.src=this.rewardArt(reward).url;image.alt=reward.name;
   slot.append(image,el('span',String(reward.quantity)));
  }
  this.native.buttonSkin(button);
 }
 rewardArt(reward){if(reward?.kind==='item')return this.itemArt(reward.id);return C.art[reward?.id==='cash'?'xu':reward?.id==='golden'?'coin':'crystal']||C.art.ticket;}
 renderConversions(){const recipes=this.data.conversions,tabs=Object.entries(CONVERT_TABS).filter(([,type])=>recipes.some(r=>(r.type===28?4:r.type)===type));if(!tabs.some(([id])=>id===this.convertTab))this.convertTab=tabs[0]?.[0];for(const[id,type]of Object.entries(CONVERT_TABS)){const b=this.q(id);b.hidden=!tabs.some(([k])=>k===id);this.native.setSelected(b,id===this.convertTab);}
  const rows=recipes.filter(r=>(r.type===28?4:r.type)===CONVERT_TABS[this.convertTab]);const pages=Math.max(1,Math.ceil(rows.length/6));this.convertPage=Math.max(0,Math.min(pages-1,this.convertPage));this.q('btnLast').disabled=this.convertPage===0;this.q('btnNext').disabled=this.convertPage+1>=pages;this.q('btnLast').setAttribute('aria-label','Trang trước');this.q('btnNext').setAttribute('aria-label','Trang sau');const selected=this.q('imgSelected');selected._native.description.properties.x=32+this.convertPage*28;
  for(const id of ['frmPageNumList','cvsBtnList'])this.q(id)._native.description.properties.width=56+28*Math.min(20,pages);
  for(let i=0;i<20;i++){const label=this.q('lblIndex'+i);this.q('imgIndex'+i).hidden=i>=pages;label.hidden=i>=pages;label.textContent=String(i+1);label.style.color=i===this.convertPage?'yellow':'white';label.style.pointerEvents='auto';label.onclick=()=>{this.convertPage=i;this.renderConversions();this.native.layout();};}
  for(let i=0;i<6;i++){const card=this.q('cvsConvert'+(i+1)),recipe=rows[this.convertPage*6+i];for(const portrait of card.querySelectorAll('.m8-portrait'))portrait.dispose?.();card.hidden=!recipe;if(!recipe)continue;for(const n of card.querySelectorAll(':scope>[data-native-id]'))n.hidden=!['image1','item0','item1','item2','item3','frmConvertItem','btnConvert','lblLimitInfo'].includes(n.dataset.nativeId);for(let j=0;j<4;j++){const item=this.q('item'+j,card),cost=recipe.costs[j];item.hidden=!cost;item.replaceChildren();if(cost){const image=this.image(item,cost.itemId,cost.quantity,55);image.lastChild.textContent=fmt(cost.owned)+'/'+fmt(cost.quantity);}}
   const output=this.q('frmConvertItem',card);output.replaceChildren();const result=recipe.rewards[0];if(result){if(result.kind==='item')this.image(output,result.id,result.quantity,70);else{const tank=this.assets.garage.tanks?.[result.id];const image=this.assets.portraitForTank?.({tankId:result.id,level:recipe.tankLevel||1,externalId:0},{size:70,animate:false});if(image)output.append(image);else output.append(el('span',result.name));output.title=result.name+' · LV'+recipe.tankLevel;}}
   this.t('lblLimitInfo',recipe.payment?fmt(recipe.payment.amount)+' '+COINS[recipe.payment.index]:'',card);const b=this.q('btnConvert',card);this.mutate(b,!recipe.supported||recipe.maxQuantity<1,()=>this.confirmConversion(recipe),'meta-convert-'+recipe.id);b.setAttribute('aria-label','Đổi '+(result?.name||'vật phẩm'));b.title=recipe.alreadyOwned?'Đã sở hữu Tank này':result?.name||'Công thức chưa có consumer';}
 }
 confirmConversion(recipe){if(this.busy||this.pending)return;const result=recipe.rewards[0],v=this.quantityDialog({title:'Đổi '+result.name,max:recipe.maxQuantity,detail:recipe.costs.map(c=>`${fmt(c.quantity)} ${c.name}`).join(' + ')+(recipe.payment?' + '+fmt(recipe.payment.amount)+' '+COINS[recipe.payment.index]:'')+' / lượt'+(recipe.tankLevel?' · Tank LV'+recipe.tankLevel:''),onConfirm:quantity=>this.perform({action:'convert',recipeId:recipe.id,quantity})});v.confirm.dataset.testid='meta-confirm';}
 renderVip(){const c=this.client.state?.meta?.character||{},levels=C.rules.vipPrivileges,{points,level,next,preview,progress}=vipPresentation(c,nativeServerSeconds(this)??this.data.serverNow,levels);if(!preview)return;
  if(this.mode==='vip_privileges'){const index=Math.max(0,Math.min(levels.length-1,this.vipIndex??Math.max(0,levels.findIndex(row=>Number(row.nId)===level)))),row=levels[index];this.vipIndex=index;this.t('lblVipProcessInfo',fmt(points)+' / '+(next?fmt(next.nPoint):'MAX'));for(const[id,n]of [['imgCurVip',level],['imgNextVip',next?.nId],['imgCurPageVip',Number(row.nId)]]){const node=this.q(id);node.hidden=!n;if(n)this.native.setImage(node,C.art['vip:'+n]||this.assets.get('chrome.vip'+n));}this.t('lblPrivilegeName1','Điểm VIP');this.t('lblVipPoint',fmt(row.nPoint));this.q('lblVipPoint')._native.description.properties.width=110;const list=this.q('vPrivilegeDesc');list.replaceChildren();const items=[row.nAddExp&&`EXP +${row.nAddExp}%`,row.nAddCoin&&`Xu Bạc +${row.nAddCoin}%`,`Thưởng vật phẩm đủ điều kiện +${row.nAddPveDrop}%`,`Số lượt hồi sinh thêm +${row.nExtraLife}`,`Lượt quét thường +${row.nNormalSweepExtra||0}`,`Lượt quét khó +${row.nHardSweepExtra||0}`].filter(Boolean);for(const line of items){const entry=el('div',line);Object.assign(entry.style,{color:'#fff',textShadow:'0 1px 2px #00345c',font:'bold 15px/28px Arial',whiteSpace:'nowrap'});list.append(entry);}this.q('btnLeft').disabled=index===0;this.q('btnRight').disabled=index===levels.length-1;const gift=2001120+Number(row.nId);for(const id of ['vipLvAward0','vipLvAward1']){const frame=this.q(id);frame.replaceChildren();frame.title=this.assets.garage.items[gift]?'Quà VIP '+row.nId:'Chưa có dữ liệu quà VIP '+row.nId;const art=this.assets.garage.items[gift]?.icon&&this.assets.get(this.assets.garage.items[gift].icon);if(art){const image=el('img');image.src=art.url;image.alt=frame.title;Object.assign(image.style,{width:'75px',height:'75px',objectFit:'contain'});frame.append(image);}}this.t('_VipPrivilegeFrame_Label2',this.assets.garage.items[gift]?'Quà VIP '+row.nId:'');this.native.layout();return;}
  this.t('lblCharName',c.name||'');this.t('lblVipProcessInfo',fmt(points)+' / '+(next?fmt(next.nPoint):'MAX'));this.q('imgVipProcess').style.clipPath=`inset(0 ${100*(1-progress)}% 0 0)`;this.t('lblGetAwardDesc',next?'Tăng thành VIP'+preview.nId+' được nhận 1 quà VIP'+preview.nId:'Đã đạt cấp VIP tối đa');for(const[id,n]of [['imgVipLevel',level],['imgCurVip',level],['imgNextVip',next?.nId]]){const node=this.q(id);node.hidden=!n;if(n)this.native.setImage(node,C.art['vip:'+n]||this.assets.get('chrome.vip'+n));}
  const labels={3:'NẠP VIP KÍCH HOẠT ĐẶC QUYỀN',11:'TG Hồi Sinh',13:'Lượt Hồi Sinh',15:'Lượt thuê miễn phí',17:'Xu, Bạc, EXP',19:'Vật Liệu PB',21:'Thể lực thêm mới',22:'Khiên Chiến',23:'Càn quét',24:'Vòng Quay VIP'};for(const[k,text]of Object.entries(labels))this.t('_VipViewFrame_Label'+k,text);for(const[k,value]of Object.entries({Relive:'-'+preview.nRdReliveTime+' giây',LifeAdd:'+'+preview.nExtraLife,Golden:'+'+preview.nAddExp+'%',PveDrop:'+'+preview.nAddPveDrop+'%',ExtraThew:preview.nExtraThew,FreeRent:preview.nFreeRent||0}))this.t('lbl'+k,value);for(const[k,unlocked]of Object.entries({FreeRent:preview.nFreeRent,Challenge:preview.bChallenge,Sweep:preview.nNormalSweepExtra>=10,Gambling:preview.bGambling})){this.q('imgLock'+k).hidden=!!unlocked;this.q('imgTick'+k).hidden=!unlocked;}
  const avatar=this.assets.get(this.assets.chrome?.avatars?.[String(c.avatarId)]);if(avatar)this.nativeImage('imgHead',{...avatar,width:56,height:56});const gift=2001120+Number(preview.nId),item=this.assets.garage.items[gift],frame=this.q('vipLvAward0');frame.replaceChildren();frame.hidden=!next||!item;frame.title=next&&item?'Quà VIP '+preview.nId:next?'Chưa có dữ liệu quà VIP '+preview.nId:'Đã đạt cấp VIP tối đa';if(next&&item?.icon){const art=this.assets.get(item.icon);if(art){const image=el('img');image.src=art.url;image.alt=frame.title;Object.assign(image.style,{width:'75px',height:'75px',objectFit:'contain'});frame.append(image);}}
 }
 showReceipt(receipt){const panel=this.dialog('Nhận quà thành công');panel.append(el('p',receipt.rewards.map(r=>r.name+' ×'+fmt(r.quantity)).join(' · '),'m831-receipt-text'));const items=el('div',null,'m831-receipt-items');for(const r of receipt.rewards){const item=el('div'),img=el('img');img.src=this.rewardArt(r).url;img.alt='';item.append(img,el('span',r.name+' ×'+fmt(r.quantity)));items.append(item);}panel.append(items);}
 action(id){if(id==='btnClose')return this.onClose();if(this.busy)return;if(id==='btnRefeshGoodsList')return this.load();if(!this.data)return;
  if(id==='btnRule'||id==='btnSigninDetail'){const panel=this.dialog(this.mode==='signin'?'Quà điểm danh tháng':'Quy tắc Lửa trại');panel.append(el('p',this.mode==='signin'?'Điểm danh một lần/ngày theo giờ Việt Nam. Quà từng ngày và mốc 5 / 12 / 21 lấy từ bảng gốc theo tháng. Hộp quà vào Kho; chọn hộp rồi bấm Xài để mở một gói. Ngày đã qua không điểm danh bù.':'Mở cả ngày. 5 Mảnh Củi đổi 1 Củi; mỗi lượt nhận ngẫu nhiên 1 Trứng Tank trong danh sách xem quà. Mỗi lượt tiếp lửa cộng 1 Điểm Củi; nhận thưởng ở các mốc '+this.data.bonfire.stages.map(q=>fmt(q.need)).join(' / ')+' Điểm Củi, mỗi mốc nhận một lần, không đặt lại. Hoàn tất 10 trận xếp hạng/ngày nhận 10 Mảnh Củi tại Nhiệm vụ hoạt động.'));return;}
  if(id==='btnSignin')return this.perform({action:'signin'});
  if(this.mode==='conversions'){if(CONVERT_TABS[id]){this.convertTab=id;this.convertPage=0;}else if(id==='btnLast')this.convertPage--;else if(id==='btnNext')this.convertPage++;else return;this.render();}
  if(id==='btnVipPrivilege')return this.onMode('vip_privileges');
  if(this.mode==='vip_privileges'&&['btnLeft','btnRight'].includes(id)){this.vipIndex+=id==='btnLeft'?-1:1;this.render();}
 }
 dispose(){clearInterval(this.countdownTimer);this.bonfireScroll?.dispose();this.rewardScroll?.dispose();for(const card of this.nativeCards||[])for(const portrait of card.querySelectorAll('.m8-portrait'))portrait.dispose?.();for(const movie of this.extraMovies||[])movie.contentWindow?.postMessage({type:'bbdark:visibility',visible:false},'*');super.dispose();}
}
