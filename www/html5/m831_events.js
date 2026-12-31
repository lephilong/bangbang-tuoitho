import {M824NativeUI} from './m824_native_ui.js';
import {EVENT_NATIVE_CATALOG as CATALOG} from './m831_event_catalog.js';
import {EVENT_ITEMS} from './m831_event_items.js';
import {welfareSessionCurrent} from './m830_welfare.js';

const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});
const fmt=n=>Number(n).toLocaleString('vi-VN');
const EVENT_REQUEST_TIMEOUT=12000;
export function eventPage(page,total=23){return Math.max(0,Math.min(Math.ceil(total/4)-1,Math.trunc(Number(page)||0)));}
export function eventQuantity(text,max){return /^\d+$/.test(String(text))&&Number.isSafeInteger(Number(text))&&Number(text)>=1&&Number(text)<=max?Number(text):null;}
export function receiptText(receipt){return (receipt?.rewards||[]).map(r=>`${r.name} ×${fmt(r.quantity)}`).join(' · ');}
const TRACKS={'slot-glow':{count:155,cols:13,width:100,height:100,fps:120},'slot-start':{count:12,cols:4,width:256,height:256,fps:24},'slot-win':{count:47,cols:7,width:256,height:256,fps:24}};

/** Published animation atlases. No polling, requests or reward decisions here. */
class EventMovies{
 constructor(){this.tracks=[];this.motion=matchMedia('(prefers-reduced-motion: reduce)');this.tick=time=>{
  for(const track of this.tracks){const {canvas,image,meta}=track;if(document.hidden||canvas.hidden||!image.complete||!image.naturalWidth)continue;
   const index=this.motion.matches?0:Math.floor((time-track.start)*meta.fps/1000)%meta.count;if(track.index===index)continue;track.index=index;
   const ctx=canvas.getContext('2d');ctx.clearRect(0,0,meta.width,meta.height);ctx.drawImage(image,index%meta.cols*meta.width,Math.floor(index/meta.cols)*meta.height,meta.width,meta.height,0,0,meta.width,meta.height);
  }this.frame=requestAnimationFrame(this.tick);
 };this.frame=requestAnimationFrame(this.tick);}
 add(parent,name,x,y){const meta=TRACKS[name],canvas=at(el('canvas',null,'m831-movie'),x,y,meta.width,meta.height),image=new Image();canvas.width=meta.width;canvas.height=meta.height;image.src=CATALOG.art[name].url;canvas.setAttribute('aria-hidden','true');parent.append(canvas);this.tracks.push({canvas,image,meta,index:-1,start:performance.now()});return canvas;}
 dispose(){cancelAnimationFrame(this.frame);this.tracks=[];}
}

export class M831Events{
 constructor({host,client,assets,mode='wheel',onClose=()=>{},onStageSize=()=>{},onStatusChange=()=>{},nativeComponent=null,nativeCatalog=CATALOG,stageSize=null,apiBase='/api/netzone-events/',storagePrefix='bb-m831-pending:'}){
  Object.assign(this,{host,client,assets,mode,onClose,onStatusChange});this.accountId=client.state?.accountId;this.generation=client.generation;this.disposed=false;this.busy=false;this.count=1;this.page=0;this.group=0;this.tasks=false;this.filter='character';this.bagFilter='eggs';this.abort=new AbortController();
  this.apiBase=apiBase;this.requestVersion=0;this.storageKey=storagePrefix+this.accountId;this.pending=this.readPending();
  const size=stageSize||(mode==='growth'?{width:902,height:592}:{width:1000,height:640});onStageSize(size);
  this.surface=el('div',null,'m831-event-surface');if(mode==='wheel')Object.assign(this.surface.style,{inset:'auto',left:'63px',top:'0',width:'874px',height:'640px'});this.host.replaceChildren(this.surface);
  this.native=new M824NativeUI(this.surface,nativeCatalog,(id,node)=>this.action(id,node),{fixed:true,component:nativeComponent||(mode==='growth'?'GrowthGiftFrame':'VNLuckSoltFrame')});
  this.root=this.native.root;this.root.classList.add('m824-native','m831-native',mode==='growth'?'m831-growth':mode==='wheel'?'m831-lucky':'m832-native');Object.assign(this.root._native.description.styles,{horizontalCenter:0,verticalCenter:0});
  this.root.setAttribute('role','dialog');this.root.setAttribute('aria-label',mode==='growth'?'Quà trưởng thành':'Vòng quay 23 trứng');this.root.tabIndex=-1;
  this.q=(id,root=this.root)=>root.querySelector(`[data-native-id="${id}"]`);
  this.t=(id,text,root=this.root)=>{const n=this.q(id,root);if(n)n.textContent=String(text??'');};
  this.hide=(id,root=this.root)=>{const n=this.q(id,root);if(n)n.hidden=true;};
  const close=this.q('btnClose');Object.assign(close._native.description.properties,{width:24,height:24});this.native.setImage(close,assets.get('public.close'));close._native.fixedArt=true;close.setAttribute('aria-label','Đóng sự kiện');
  this.statusLine=at(el('div',null,'m831-notice'),mode==='growth'?153:480,mode==='growth'?106:78,mode==='growth'?675:310,24);this.statusLine.setAttribute('role','status');this.statusLine.setAttribute('aria-live','polite');this.root.append(this.statusLine);
  this.retry=at(this.button('Kiểm tra giao dịch',()=>this.perform(this.pending), 'event-retry'),mode==='growth'?666:680,mode==='growth'?108:174,165,28);this.root.append(this.retry);this.retry.hidden=!this.pending;
  this.root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(this.tools&&!this.tools.hidden)this.closeTools();else if(this.modal)this.closeModal();else this.onClose();}});
  if(mode==='growth')this.initGrowth();else if(mode==='wheel')this.initWheel();else this.initExtra();this.native.layout();
  if(mode==='wheel')this.initWheelStatus();else this.root.focus({preventScroll:true});
  this.load();this.timer=setInterval(()=>{if(!this.busy&&!this.modal&&!document.hidden)this.load(true);},15000);
 }
 current(){return welfareSessionCurrent(this);}
 readPending(){try{const value=JSON.parse(sessionStorage.getItem(this.storageKey));return value&&value.profileId===this.accountId&&typeof value.payload?.operationId==='string'?value.payload:null;}catch{return null;}}
 savePending(value){this.pending=value;try{if(value)sessionStorage.setItem(this.storageKey,JSON.stringify({profileId:this.accountId,payload:value}));else sessionStorage.removeItem(this.storageKey);}catch{}}
 button(text,action,testId){const b=el('button',text,'m831-button');b.type='button';b.onclick=action;if(testId)b.dataset.testid=testId;return b;}
 notice(text,error=false){this.statusLine.textContent=text||'';this.statusLine.classList.toggle('is-error',error);this.statusLine.title=text||'';}
 async request(path,options={}){
  const signal=AbortSignal.any([this.abort.signal,AbortSignal.timeout(EVENT_REQUEST_TIMEOUT)]);
  const response=await fetch(this.apiBase+path,{credentials:'same-origin',cache:'no-store',headers:options.body?{'Content-Type':'application/json'}:undefined,...options,signal});
  let data;try{data=await response.json();}catch(error){if(signal.aborted)throw signal.reason;throw new Error(path==='status'?'Máy chủ trả về dữ liệu không hợp lệ.':'Chưa đọc được phản hồi. Hãy kiểm tra lại giao dịch.');}
  if(!response.ok||data.success===false){
   const error=new Error(data.message||'Không thực hiện được giao dịch.');
   // A login or gateway failure does not settle an earlier request with this ID.
   error.confirmed=response.status===400&&data.success===false;
   throw error;
  }
  const profile=data.status?.profileId??data.profileId;if(profile!==this.accountId)throw new Error('Phiên tài khoản đã đổi. Hãy mở lại sự kiện.');return data;
 }
 async load(quiet=false){
  if(!this.current()||this.busy||this.loading)return;
  this.loading=true;
  const version=this.requestVersion,initial=!this.data;
  if(!quiet)this.notice('Đang tải dữ liệu…');
  if(initial&&this.wheelStatus){
   this.wheelStatusText.textContent='Đang tải phần thưởng và số vé…';
   this.wheelReload.disabled=true;
  }
  try{
   const data=await this.request('status');
   if(!this.current()||version!==this.requestVersion||this.busy)return;
   if(this.mode==='wheel'&&(!Array.isArray(data.prizes)||data.prizes.length!==this.cells.length||
      !Array.isArray(data.history)||!Array.isArray(data.eggs)||!Array.isArray(data.missions))){
    throw new Error('Máy chủ chưa trả về đủ dữ liệu vòng quay.');
   }
   this.data=data;
   this.onStatusChange(data);
   if(initial||!quiet)this.notice(this.pending?'Có giao dịch chưa nhận phản hồi. Bấm “Kiểm tra giao dịch” để nhận lại biên nhận.':'');
   this.render();
   if(initial&&this.wheelStatus){
    const focused=this.wheelStatus.contains(document.activeElement)||document.activeElement===document.body;
    this.wheelStatus.hidden=true;
    this.root.hidden=false;
    if(focused)this.q('btnClose').focus({preventScroll:true});
   }
  }catch(error){
   if(!this.current()||version!==this.requestVersion)return;
   const message=error.name==='TimeoutError'?'Máy chủ phản hồi chậm. Vui lòng thử lại.':error.message;
   if(!quiet||initial)this.notice(message,true);
   if(initial&&this.wheelStatus)this.wheelStatusText.textContent=message;
  }finally{
   this.loading=false;
   if(this.wheelReload)this.wheelReload.disabled=false;
  }
 }
 async perform(payload){
  if(!this.current()||this.busy||!payload)return;
  if(this.pending&&JSON.stringify(this.pending)!==JSON.stringify(payload)){this.notice('Kiểm tra giao dịch đang chờ trước khi thực hiện tiếp.',true);return;}
  if(!payload.operationId)payload={...payload,operationId:crypto.randomUUID()};
  this.savePending(payload);this.requestVersion++;this.busy=true;this.closeModal();this.notice('Đang chờ máy chủ xác nhận…');this.refresh();if(payload.action==='spin')this.animateSpin();
  try{
   const result=await this.request('action',{method:'POST',body:JSON.stringify(payload)});
   if(!this.current())return;
   if(result.receipt?.operationId!==payload.operationId)throw new Error('Biên nhận chưa khớp. Hãy kiểm tra lại giao dịch.');
   if(payload.action==='spin'){this.notice('Đang mở quà…');await this.settleSpin(result.receipt.awards);if(!this.current())return;}
   this.savePending(null);this.data=result.status;this.onStatusChange(this.data);this.stopSpin(result.receipt.awards);this.notice('Đã nhận: '+receiptText(result.receipt));this.render();this.showReceipt(result.receipt);
  }catch(error){
   if(!this.current())return;
   if(error.confirmed){this.savePending(null);this.needsRefresh=true;}
   this.stopSpin();
   const message=error.name==='TimeoutError'?'Máy chủ phản hồi chậm.':error.message;
   this.notice(message+(this.pending?' Bấm “Kiểm tra giao dịch” để lấy lại kết quả.':''),true);
  }
  finally{this.busy=false;if(this.current()){this.refresh();if(this.needsRefresh){this.needsRefresh=false;await this.load(true);}}}
 }
 initWheelStatus(){
  this.root.hidden=true;
  this.wheelStatus=el('section',null,'m856-wheel-status');
  this.wheelStatus.setAttribute('role','dialog');
  this.wheelStatus.setAttribute('aria-label','Vòng quay 23 trứng');
  this.wheelStatusText=el('p');
  this.wheelStatusText.setAttribute('role','status');
  const actions=el('div',null,'m856-wheel-status-actions');
  this.wheelReload=this.button('Tải lại',()=>this.load(),'event-load-retry');
  const close=this.button('Đóng',()=>this.onClose(),'event-load-close');
  actions.append(this.wheelReload,close);
  this.wheelStatus.append(el('h2','Vòng quay 23 trứng'),this.wheelStatusText,actions);
  this.wheelStatus.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.stopPropagation();this.onClose();}
  });
  this.surface.append(this.wheelStatus);
  close.focus({preventScroll:true});
 }
 initWheel(){
  const roulette=this.q('frmRoulette');this.native.applyState(roulette,'itemuse',false);for(const id of ['lstRank','imgStart','imgStop'])this.hide(id);this.hide('cimagechecklocal2',roulette);this.root.children[1].hidden=true;
  this.t('_VNLuckSoltFrame_Label2','Đổi Quà');this.t('lblActTime','');this.history=this.q('cpWinningInfo');this.history.classList.add('m831-history');this.history.setAttribute('role','log');
  this.movies=new EventMovies();this.startFx=this.movies.add(roulette,'slot-start',73,35);
  this.cells=Array.from({length:12},(_,i)=>{const tile=this.q('frmReward'+i);this.hide('lblNum',tile);const border=el('img',null,'m831-prize-border');border.src=CATALOG.art['border:'+((i===3||i===11)?'purple':'orange')].url;border.alt='';tile.prepend(border);const select=this.q('cvsSelect',tile);select.hidden=true;
   if([0,3,9,11].includes(i)){const fx=this.movies.add(tile,'slot-glow',-6,-6);tile.prepend(fx);}return {tile,select};
  });this.win=this.movies.add(this.cells[0].tile,'slot-win',-84,-84);this.win.hidden=true;
  this.rows=Array.from({length:4},(_,i)=>{const row=this.q('frmConvert'+(i+1)),btn=this.q('btnConvert',row);btn.onclick=()=>this.tasks?this.perform({action:'mission',missionId:this.data.missions[i].id}):this.exchange(i);this.hide('lblNum',this.q('frmNewItem',row));this.native.setImage(this.q('imgItem',row),CATALOG.art.vp);return {row,btn};});
  this.pages=this.q('numPaging');this.pages._native.description.properties.width=236;
  this.pageButtons=Array.from({length:16},(_,i)=>{const node=this.q('btnPage'+i,this.pages);node.hidden=i>=5;this.q('btnBack',node).onclick=()=>{this.page=this.group+i;this.renderPage();};return node;});
  for(const [id,count] of [['rbtOne',1],['rbtTen',10]]){const button=this.q(id);button.append(el('span',count+'L'));button.setAttribute('aria-label','Quay '+count+' lần');button.dataset.testid='event-spin-'+count;}
  this.q('btnStart').dataset.testid='event-spin';this.q('btnStart').setAttribute('aria-label','Rút thưởng');this.q('btnClose').dataset.testid='event-close';
  this.tasksButton=at(this.button('Nhiệm vụ',()=>this.showWheelTasks(!this.tasks),'event-tasks'),714,205,120,24);this.tasksButton.classList.add('m831-tasks');this.root.append(this.tasksButton);
  this.rules=at(el('div','Mỗi lượt quay dùng 1 Vé Vòng Quay và cộng 50 Xu Khóa vào quỹ toàn máy chủ. Trúng ô Thưởng Xu Khóa sẽ nhận toàn bộ quỹ.','m831-rules'),222,536,207,72);this.root.append(this.rules);
  this.initWheelTools();
 }
 initWheelTools(){
  const toggle=this.button('Tiện ích',()=>this.toggleTools(),'event-tools-toggle');
  toggle.classList.add('m831-tools-toggle');toggle.setAttribute('aria-haspopup','menu');toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Tiện ích sự kiện: Mua vé, Túi sự kiện, Thể lệ');toggle.title=toggle.getAttribute('aria-label');
  at(toggle,740,174,90,26);this.root.append(toggle);this.toolsToggle=toggle;
  const menu=at(el('div',null,'m831-tools'),676,202,154,0);menu.style.height='auto';menu.hidden=true;
  menu.setAttribute('role','menu');menu.setAttribute('aria-label','Tác vụ sự kiện');
  for(const [text,action,testId] of [['Mua vé',()=>this.buyTickets(),'event-buy'],['Túi sự kiện',()=>this.showBag(),'event-bag'],['Thể lệ',()=>this.showRules(),'event-rules']]){
   const item=this.button(text,()=>{this.closeTools();action();},testId);item.setAttribute('role','menuitem');menu.append(item);
  }
  this.root.append(menu);this.tools=menu;
  menu.addEventListener('keydown',e=>{
   const items=[...menu.querySelectorAll('button')],index=items.indexOf(document.activeElement);
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeTools();return;}
   if(e.key==='Tab'){e.preventDefault();e.stopPropagation();this.closeTools();return;}
   if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(index+1)%items.length:(index-1+items.length)%items.length;items[next].focus();}
  });
  this.onToolsOutside=event=>{if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))this.closeTools();};
  document.addEventListener('pointerdown',this.onToolsOutside,true);
 }
 toggleTools(){this.tools.hidden?this.openTools():this.closeTools();}
 openTools(){this.tools.hidden=false;this.toolsToggle.setAttribute('aria-expanded','true');this.tools.querySelector('button').focus({preventScroll:true});}
 closeTools(refocus=true){if(!this.tools||this.tools.hidden)return;this.tools.hidden=true;this.toolsToggle.setAttribute('aria-expanded','false');if(refocus&&this.tools.contains(document.activeElement))this.toolsToggle.focus({preventScroll:true});}
 render(){if(!this.data)return;this.retry.hidden=!this.pending;if(this.mode==='growth')this.renderGrowth();else this.renderWheel();}
 renderWheel(){
  this.data.prizes.forEach((p,i)=>{const tile=this.cells[i].tile;this.t('lblItemName',i===11?'Thưởng Xu Khóa':p.name,tile);this.t('lblItemCountOnly',p.quantity>1?'×'+p.quantity:'',tile);this.q('lblItemCountOnly',tile).hidden=p.quantity<=1;this.native.setImage(this.q('imgItem',tile),{...this.prizeArt(p),width:60,height:60});tile.title=p.name+' · '+(p.quantity?fmt(p.quantity):'Toàn bộ quỹ')+' · '+Number((p.probability*100).toFixed(6)).toLocaleString('vi-VN')+'%';});
  this.history.replaceChildren(...this.data.history.map(h=>{const time=new Date(h.created_at*1000).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'});const line=el('div',`${time} chúc mừng ${h.name} nhận ${this.data.prizes[h.slot]?.name||''} ×${fmt(h.amount)}`);line.title=line.textContent;return line;}));
  if(!this.data.history.length)this.history.append(el('div','Chưa có lượt quay. Kết quả thật sẽ hiện tại đây.'));
  this.t('lblGiftNum',fmt(this.data.fund));this.t('lblItemCnt','Vé VP × '+fmt(this.data.vp));this.renderPage();
 }
 itemArt(id){return this.assets.get(EVENT_ITEMS.items[id]?.icon)||CATALOG.art['item:'+id]||CATALOG.art.ticket;}
 prizeArt(p){return CATALOG.art[['xu','coin','crystal','jackpot'].includes(p.kind)?p.kind:'item:'+p.itemId]||CATALOG.art.ticket;}
 showWheelTasks(visible){
  if(!this.data)return;
  this.tasks=visible;
  this.renderPage();
 }
 renderPage(){
  if(!this.data)return;this.page=eventPage(this.page,this.data.eggs.length);this.group=Math.max(0,Math.min(this.page-2,Math.ceil(this.data.eggs.length/4)-5));this.pages.hidden=this.tasks;
  this.pageButtons.slice(0,5).forEach((node,i)=>{node.hidden=this.group+i>=Math.ceil(this.data.eggs.length/4);this.t('lblNum',this.group+i+1,node);this.native.setSelected(this.q('btnBack',node),this.page===this.group+i);this.q('btnBack',node).setAttribute('aria-label','Trang trứng '+(this.group+i+1));});
  this.q('btnPrePage').hidden=this.tasks||this.page===0;this.q('btnNextPage').hidden=this.tasks||this.page>=Math.ceil(this.data.eggs.length/4)-1;
  const claimable=this.data.missions.reduce((total,mission)=>total+(!mission.claimed&&mission.progress>=mission.need?mission.reward:0),0);
  this.tasksButton.textContent=this.tasks?'Đổi Quà':claimable?`Nhiệm vụ · ${fmt(claimable)} vé`:'Nhiệm vụ';
  this.tasksButton.setAttribute('aria-label',this.tasks?'Xem trứng đổi thưởng':claimable?`Nhiệm vụ vé, có ${fmt(claimable)} vé chờ nhận`:'Nhiệm vụ vé');
  this.t('_VNLuckSoltFrame_Label2',this.tasks?'Nhiệm vụ':'Đổi Quà');
  this.rows.forEach(({row,btn},i)=>{const egg=this.data.eggs[this.page*4+i],mission=this.data.missions[i];row.hidden=this.tasks?!mission:!egg;if(row.hidden)return;const item=this.q('frmNewItem',row),ident=this.tasks?3205528:egg.itemId;
   row.dataset.egg=String(ident);row.classList.toggle('m831-mission',this.tasks);this.native.setImage(this.q('imgItem',item),{...this.itemArt(ident),width:60,height:60});this.hide('cimagechecklocal1',item);this.q('imgItem',row).hidden=this.tasks;
   this.native.setImage(this.q('imgQuality',item),{...CATALOG.art['quality:'+Math.min(5,Math.max(2,EVENT_ITEMS.items[ident]?.quality||5))],width:56,height:56});
   this.t('lblItemName',this.tasks?mission.name:egg.name,row);row.title=this.tasks?mission.name:egg.name;this.t('lblItemCnt',this.tasks?mission.progress+'/'+mission.need:this.data.exchangePrice,row);this.t('lblNum',this.tasks?mission.reward:1,item);this.q('lblNum',item).hidden=false;
   this.native.setImage(btn,CATALOG.art[this.tasks?'act/plant/vn/btn_get_t':'act/randstep/btn_convert_t']);btn._native.fixedArt=true;btn.setAttribute('aria-label',(this.tasks?'Nhận vé ':'Đổi ')+(this.tasks?mission.name:egg.name));btn.dataset.testid=this.tasks?'event-mission-'+mission.id:'event-exchange-'+egg.itemId;
   btn.title=this.tasks&&mission.claimed?'Đã nhận hôm nay':this.tasks?'Nhận '+mission.reward+' vé':'Đổi '+this.data.exchangePrice+' Vé VP';
  });this.native.layout();this.refresh();
 }
 refresh(){
  const blocked=this.busy||!!this.pending||!this.data;
  this.retry.hidden=!this.pending;this.retry.disabled=this.busy;
  if(this.mode==='growth'){for(const b of this.root.querySelectorAll('[data-growth-id]')){const q=this.data?.growth.find(q=>q.id===Number(b.dataset.growthId));b.disabled=blocked||!q||q.active===false||q.claimed||q.progress<q.need;}return;}
  for(const id of ['rbtOne','rbtTen','btnStart'])this.q(id).disabled=blocked;
  this.native.setSelected(this.q('rbtOne'),this.count===1);this.native.setSelected(this.q('rbtTen'),this.count===10);
  this.t('lblItemCount',this.data?'Vé quay '+this.data.tickets+'/'+this.count:'Đang tải…');
  this.rows?.forEach(({row,btn},i)=>{if(!this.data){btn.disabled=true;return;}const m=this.data.missions[i];btn.disabled=blocked||(this.tasks?!m||m.claimed||m.progress<m.need:this.data.vp<this.data.exchangePrice);});
 }
 action(id){
  if(id==='btnClose')return this.onClose();
  if(this.busy)return;
  if(id==='btnConsumeBack'){this.filter='character';this.renderGrowth();return;}
  if(this.mode==='growth')return;
  if(id==='rbtOne'||id==='rbtTen'){this.count=id==='rbtOne'?1:10;return this.refresh();}
  if(id==='btnNextPage'||id==='btnPrePage'){this.page+=id==='btnNextPage'?1:-1;return this.renderPage();}
  if(id==='btnStart'){if(this.data?.tickets<this.count)return this.buyTickets(Math.max(1,this.count-this.data.tickets));return this.perform({action:'spin',count:this.count});}
 }
 animateSpin(){this.spinStarted=performance.now();this.win.hidden=true;const tick=time=>{if(!this.current()||!this.busy)return;const n=Math.floor((time-this.spinStarted)/65)%12;this.spinIndex=n;this.cells.forEach((c,i)=>c.select.hidden=i!==n);this.spinFrame=requestAnimationFrame(tick);};this.spinFrame=requestAnimationFrame(tick);}
 settleSpin(awards){cancelAnimationFrame(this.spinFrame);if(!awards?.length||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();const from=this.spinIndex||0,steps=24+(awards.at(-1).slot-from+12)%12,start=performance.now();return new Promise(resolve=>{this.finishSpin=resolve;const tick=time=>{const progress=Math.min(1,(time-start)/1800),slot=(from+Math.floor(steps*(1-(1-progress)**3)))%12;this.cells.forEach((c,i)=>c.select.hidden=i!==slot);if(progress>=1||!this.current()){this.finishSpin=null;resolve();}else this.spinFrame=requestAnimationFrame(tick);};this.spinFrame=requestAnimationFrame(tick);});}
 stopSpin(awards=[]){cancelAnimationFrame(this.spinFrame);if(!this.cells)return;this.cells.forEach((c,i)=>c.select.hidden=!awards.some(a=>a.slot===i));if(awards.length){this.cells[awards.at(-1).slot].tile.append(this.win);this.win.hidden=false;}}
 dialog(title){this.closeModal();this.closeTools();const shade=el('div',null,'m831-shade'),panel=el('section',null,'m831-dialog');panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);panel.append(el('h2',title));const close=this.button('Đóng',()=>this.closeModal(),'event-dialog-close');close.classList.add('m831-dialog-close');panel.append(close);shade.append(panel);this.root.append(shade);this.modal=shade;this.modalPanel=panel;close.focus();return panel;}
 closeModal(){this.modalNativeDialog?.dispose();this.modalNativeDialog=null;this.modal?.remove();this.modal=null;this.modalPanel=null;}
 quantityDialog({title,max,detail,onConfirm,initial=1}){
  const panel=this.dialog(title);panel.append(el('p',detail));const label=el('label','Số lượng '),input=el('input');input.type='number';input.min='1';input.max=String(max);input.value=String(Math.min(max,initial));input.inputMode='numeric';input.setAttribute('aria-label','Số lượng');label.append(input);panel.append(label);
  const total=el('p',null,'m831-total'),confirm=this.button('Xác nhận',()=>{const count=eventQuantity(input.value,max);if(count)onConfirm(count);},'event-confirm');const update=()=>{const count=eventQuantity(input.value,max);confirm.disabled=!count||this.busy||!!this.pending;total.textContent=count?'Số lượng: '+fmt(count):'Nhập số nguyên từ 1 đến '+fmt(max)+'.';};input.oninput=update;panel.append(total,confirm);update();input.focus();return {panel,input,total,confirm,update};
 }
 buyTickets(initial=1){
  if(!this.data||this.busy||this.pending)return;
  const remaining=this.data.ticketLimit-this.data.bought;if(remaining<1){this.notice('Đã mua đủ 100 vé hôm nay.',true);return;}
  let payment='gift';const value=this.quantityDialog({title:'Mua Vé Vòng Quay',max:remaining,initial,detail:`Giá ${fmt(this.data.ticketPrice)} Xu Vàng hoặc Xu Khóa/vé · Còn ${remaining}/${this.data.ticketLimit} vé hôm nay.`,onConfirm:count=>this.perform({action:'buy',count,payment})});
  const select=el('select');select.setAttribute('aria-label','Loại tiền');for(const [k,name,index] of [['gift','Xu Khóa',2],['cash','Xu Vàng',0]]){const option=el('option',name+' · Có '+fmt(this.data.currency[index]));option.value=k;select.append(option);}select.onchange=()=>{payment=select.value;update();};value.panel.insertBefore(select,value.total);
  const update=()=>{value.update();const q=eventQuantity(value.input.value,remaining),cost=(q||0)*this.data.ticketPrice;value.total.textContent='Tổng giá: '+fmt(cost)+' '+(payment==='gift'?'Xu Khóa':'Xu Vàng');value.confirm.disabled||=this.data.currency[payment==='gift'?2:0]<cost;};value.input.oninput=update;update();
 }
 exchange(index){const egg=this.data?.eggs[this.page*4+index];if(!egg||this.busy||this.pending)return;const max=Math.min(255,Math.floor(this.data.vp/this.data.exchangePrice));if(max<1)return;
  const v=this.quantityDialog({title:'Đổi '+egg.name,max,detail:`${this.data.exchangePrice} Vé VP/trứng · Có ${this.data.vp} Vé VP. Trứng vào túi; mở tại Túi sự kiện.`,onConfirm:count=>this.perform({action:'exchange',itemId:egg.itemId,count})});const update=()=>{v.update();v.total.textContent='Cần '+fmt((eventQuantity(v.input.value,max)||0)*this.data.exchangePrice)+' Vé VP';};v.input.oninput=update;update();
 }
 growthRewardArt(reward){if(reward.kind==='experience')return this.assets.get('chrome.expLabel');if(reward.kind==='stamina')return this.assets.get('chrome.staminaLabel');return reward.kind==='item'?this.itemArt(reward.id):CATALOG.art[reward.id==='cash'?'xu':reward.id==='golden'?'coin':'crystal'];}
 showReceipt(receipt){const panel=this.dialog('Nhận quà thành công');panel.append(el('p',receiptText(receipt),'m831-receipt-text'));const items=el('div',null,'m831-receipt-items');for(const reward of receipt.rewards){const item=el('div'),image=el('img');const art=this.growthRewardArt(reward);if(art){image.src=art.url;image.alt='';item.append(image);}item.append(el('span',reward.name+' ×'+fmt(reward.quantity)));items.append(item);}panel.append(items);if(this.mode!=='growth')panel.append(this.button('Mở Túi sự kiện',()=>this.showBag(),'event-receipt-bag'));}
 showRules(){
  if(!this.data)return;
  const {ticketPrice,ticketLimit,bought,exchangePrice,eggs,missions,rules,prizes}=this.data;
  const panel=this.dialog('Thể lệ vòng quay');
  panel.append(el('p',`Đổi ${fmt(eggs.length)} loại trứng, mỗi trứng cần ${fmt(exchangePrice)} Vé VP.`),
   el('p',`Giá vé ${fmt(ticketPrice)} Xu Vàng hoặc Xu Khóa. Hôm nay đã mua ${fmt(bought)}/${fmt(ticketLimit)} vé, tính chung hai loại xu. Vé từ nhiệm vụ nằm ngoài hạn mức mua.`),
   el('h3','Vé miễn phí mỗi ngày'));
  const missionList=el('ul');missionList.dataset.testid='event-ticket-mission-guide';
  for(const mission of missions){
   const state=mission.claimed?'Đã nhận':mission.progress>=mission.need?'Có thể nhận':`${fmt(mission.progress)}/${fmt(mission.need)}`;
   missionList.append(el('li',`${mission.name} · ${fmt(mission.reward)} vé · ${state}`));
  }
  panel.append(missionList,el('p','Nhiệm vụ và hạn mức mua vé đặt lại lúc 00:00 giờ Việt Nam. Chỉ chat kênh Tổng được tính. Rời trận xếp hạng giữa chừng sẽ không được tính.'),
   this.button('Mở Nhiệm vụ vé',()=>{this.closeModal();this.showWheelTasks(true);this.tasksButton.focus({preventScroll:true});},'event-guide-open-tasks'),
   el('h3','Thưởng và tỷ lệ theo máy chủ'),
   el('p',rules.wheel),el('p',rules.egg),el('p',rules.craft),el('p','Hãy chừa đủ chỗ trong Túi sự kiện trước khi quay.'));
  const list=el('ul');
  for(const prize of prizes)list.append(el('li',`${prize.name}${prize.quantity?' ×'+fmt(prize.quantity):''}: ${Number((prize.probability*100).toFixed(6)).toLocaleString('vi-VN')}%`));
  panel.append(list);
 }
 showBag(){
  if(!this.data)return;const panel=this.dialog('Túi sự kiện'),tabs=el('div',null,'m831-bag-tabs');for(const [key,text]of [['eggs','Trứng'],['fragments','Mảnh Tank']]){const b=this.button(text,()=>{this.bagFilter=key;this.showBag();});b.setAttribute('aria-pressed',String(this.bagFilter===key));tabs.append(b);}panel.append(tabs,el('p',this.data.rules.egg));
  const list=el('div',null,'m831-event-bag');let found=false;
  for(const entry of this.data.bag){const info=EVENT_ITEMS.eggInfo[entry.itemId],helper=[2005023,2005024,2010007].includes(entry.itemId);if(this.bagFilter==='eggs'&&(!info&&!helper||entry.count<1))continue;if(this.bagFilter==='fragments'&&!Object.values(EVENT_ITEMS.eggInfo).some(e=>e.fragmentId===entry.itemId))continue;
   if(this.bagFilter==='fragments'&&entry.count<1)continue;found=true;const row=el('div',null,'m831-bag-row'),img=el('img');img.src=this.itemArt(entry.itemId).url;img.alt='';row.append(img,el('span',entry.name+' ×'+fmt(entry.count)));
   if(this.bagFilter==='eggs'){const b=this.button('Mở 1 trứng',()=>this.confirmOpen(entry),'event-open-'+entry.itemId);b.disabled=this.busy||!!this.pending;row.append(b);}
   else{const pair=Object.entries(EVENT_ITEMS.eggInfo).find(([,i])=>i.fragmentId===entry.itemId);const owned=this.data.ownedTanks.includes(pair[1].tankId),b=this.button(owned?'Đã có Tank':'Đổi 100 mảnh',()=>this.confirmCraft(Number(pair[0]),entry),'event-craft-'+entry.itemId);b.disabled=owned||entry.count<100||this.busy||!!this.pending;row.append(b);}list.append(row);
  }if(!found)list.append(el('p',this.bagFilter==='eggs'?`Chưa có trứng. Quay thưởng hoặc đổi ${this.data.exchangePrice} Vé VP lấy 1 trứng.`:'Chưa có mảnh Tank. Mở trứng để thu thập mảnh.'));panel.append(list);
 }
 confirmOpen(entry){const panel=this.dialog('Mở '+entry.name);panel.append(el('p',[2005023,2005024,2010007].includes(entry.itemId)?'Mở 1 trứng: 10% phần thưởng chính · 90% nguyên liệu. Quà được lưu vào túi.':this.data.rules.egg),this.button('Xác nhận mở 1 trứng',()=>this.perform({action:'open',itemId:entry.itemId}),'event-confirm'));}
 confirmCraft(itemId,entry){const panel=this.dialog('Đổi Tank vĩnh viễn');panel.append(el('p','Dùng 100 '+entry.name+' đổi Tank LV1. '+this.data.rules.craft),this.button('Xác nhận đổi Tank',()=>this.perform({action:'craft',itemId}),'event-confirm'));}
 initGrowth(){
  this.q('btnClose').dataset.testid='event-close';this.hide('btnDailyBack');this.q('btnConsumeBack').setAttribute('aria-label','Quà trưởng thành');
  this.growthList=this.q('lstQuest');this.growthList.replaceChildren();this.growthList.classList.add('m831-growth-list');this.growthList._native.flowLayout='rows';
  const tabs=at(el('div',null,'m831-growth-tabs'),32,225,116,230);for(const[key,label]of [['character','Cấp nhân vật'],['tank','Cấp Tank'],['pet_level','Cấp trợ thủ'],['pet_power','Lực chiến trợ thủ']]){const button=this.button(label,()=>{this.filter=key;this.renderGrowth();},'growth-filter-'+key);button.dataset.filter=key;tabs.append(button);}this.root.append(tabs);
  this.growthSummary=at(el('div',null,'m831-growth-summary'),154,140,660,16);this.root.append(this.growthSummary);
 }
 renderGrowth(){
  if(!this.data)return;for(const b of this.root.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===this.filter));
  this.growthSummary.textContent='Đã nhận '+this.data.growth.filter(q=>q.claimed).length+'/'+this.data.growth.length+' mốc · Mỗi mốc nhận một lần · Tiến trình từ máy chủ';
  const rows=this.data.growth.filter(q=>q.kind===this.filter),scroll=this.growthList.scrollTop;this.growthList.replaceChildren();
  for(const q of rows){const card=this.native.component('GrowthGiftQuestItemRender');card.dataset.questId=String(q.id);this.t('llbDesc',q.name+' · '+fmt(q.progress)+'/'+fmt(q.need),card);const desc=this.q('llbDesc',card);Object.assign(desc._native.description.properties,{width:450});desc.title=q.description;
   this.q('imgGetedAward',card).hidden=!q.claimed;this.hide('btnActiveQuest',card);const button=this.q('btnGetAward',card);button.hidden=q.claimed;button.dataset.growthId=String(q.id);button.dataset.testid='event-growth-'+q.id;button.setAttribute('aria-label','Nhận '+q.name);button.onclick=()=>this.perform({action:'growth',questId:q.id});
   const rewardHost=at(el('div',null,'m831-growth-rewards'),58,43,455,88);for(const reward of q.rewards){const item=el('div'),img=el('img');const art=this.growthRewardArt(reward);if(art){img.src=art.url;img.alt='';item.append(img);}item.title=reward.name+' ×'+fmt(reward.quantity);item.append(el('span',fmt(reward.quantity)),el('small',reward.name));rewardHost.append(item);}card.append(rewardHost);this.hide('vboxReward',card);this.growthList.append(card);
  }this.native.layout();this.growthList.scrollTop=scroll;this.refresh();
 }
 update(){if(!this.current()&&!this.disposed)this.dispose();}
 dispose(){this.disposed=true;this.abort.abort();clearInterval(this.timer);cancelAnimationFrame(this.spinFrame);this.finishSpin?.();this.movies?.dispose();if(this.onToolsOutside)document.removeEventListener('pointerdown',this.onToolsOutside,true);this.closeModal();this.native.dispose();this.surface.remove();}
}
