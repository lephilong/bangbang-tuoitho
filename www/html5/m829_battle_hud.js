import {M824NativeUI} from './m824_native_ui.js';
import {HUD_NATIVE_CATALOG} from './m829_hud_catalog.js';
import {nativeEventKey,nativeInputOptions} from './m81_input_options.js';

export const TEAM_SIGNALS=Object.freeze({atk:'Tấn công',bak:'Rút lui',mst:'Tập hợp'});
export function hudBoundAction(event,mapping=nativeInputOptions().mapping){
 const key=nativeEventKey(event);if(key==null)return null;
 const matches=Object.entries(mapping).filter(([,value])=>value===key);
 return matches.length===1?Number(matches[0][0]):null;
}
export function hudHeaderWidth(width,scoreWidth=300){return Math.max(0,Math.min(405,Number(width)/2-Number(scoreWidth)/2-116));}
export function liveScoreTeams(state){
 const self=state?.actors?.[String(state.selfObjectId)],teams=[[],[]],seen=new Set();if(!self)return teams;
 const briefs=new Map((state.characters||[]).map(row=>[row.accountId,row]));
 for(const actor of Object.values(state.actors||{})){
  if(actor.removed||!Number.isInteger(actor.accountId)||actor.accountId<=0||![1,2].includes(actor.camp)||seen.has(actor.accountId))continue;
  seen.add(actor.accountId);const stats=state.stats?.[String(actor.accountId)]?.stats,brief=briefs.get(actor.accountId);
  const read=index=>Array.isArray(stats)&&Number.isFinite(stats[index])?stats[index]:null;
  const level=actor.battleLevel??state.stats?.[String(actor.accountId)]?.battleLevel;
  teams[Number(actor.camp!==self.camp)].push({accountId:actor.accountId,self:actor.objectId===self.objectId,name:actor.name||brief?.name||brief?.player?.name||`Người chơi ${actor.accountId}`,battleLevel:Number.isInteger(level)&&level>0?level:null,total:read(2),kills:read(1),deaths:read(0),assists:read(3)});
 }
 for(const team of teams)team.sort((a,b)=>(b.total??-1)-(a.total??-1)||(b.kills??-1)-(a.kills??-1)||(a.deaths??Infinity)-(b.deaths??Infinity)||a.accountId-b.accountId);
 return teams;
}
const editable=event=>event.target?.isContentEditable||event.target?.closest?.('[role=textbox]')||/^(INPUT|TEXTAREA|SELECT|A)$/.test(event.target?.tagName||'');
const text=(node,value)=>{const next=String(value??'');if(node.textContent!==next)node.textContent=next;};

/** Netzone's native score frame, chat skin and remappable HUD actions.
 * The projection consumes accepted S1561 values. Local total-kill counts are
 * deliberately not divided by 1000 as the other server's point model does. */
export class NetzoneBattleHud{
 constructor(hud){
  this.hud=hud;this.skinChat();
  this.panel=hud.make('section','m829-scores');this.panel.hidden=true;this.panel.dataset.testid='battle-scores';this.panel.setAttribute('aria-label','Thành tích hai đội');
  this.native=new M824NativeUI(this.panel,HUD_NATIVE_CATALOG,()=>{},{component:'GamePlayerScoreFrame',fixed:true});this.native.root.classList.add('m824-native');
  this.q=id=>this.native.root.querySelector(`[data-native-id="${id}"]`);
  const background=this.native.root.firstElementChild;if(background)background.style.borderRadius='15px';
  for(const camp of ['Red','Blue'])for(const [i,label] of ['Nhân vật','Tổng hạ','Hạ tank','Chết','Hỗ trợ',''].entries())text(this.q(`lbl${camp}_${i+1}`),label);
  text(this.q('lblTitleA'),'Đội ta');text(this.q('lblTitleB'),'Đội địch');this.q('lblTitleA').style.color='#55c8ff';this.q('lblTitleB').style.color='#ff7983';
  for(const id of ['gridRedScore','gridBlueScore']){const grid=this.q(id);grid.setAttribute('role','table');grid.setAttribute('aria-label',id==='gridRedScore'?'Đội ta':'Đội địch');grid.style.overflowY='auto';}
  this.toggle=hud.button('m829-scores-toggle','Mở thành tích hai đội',hud.root,()=>{this.pinned=!this.pinned;this.refresh();});this.toggle.dataset.testid='battle-scores-toggle';
  this.close=hud.button('m829-scores-close','Đóng thành tích',this.panel,()=>this.hide());text(this.close,'×');
  hud.listen(hud.document.defaultView,'keydown',event=>this.keyDown(event));hud.listen(hud.document.defaultView,'keyup',event=>this.keyUp(event));
  hud.listen(hud.document.defaultView,'pointerdown',event=>this.keyDown(event));hud.listen(hud.document.defaultView,'pointerup',event=>this.keyUp(event));
  hud.listen(hud.document.defaultView,'blur',()=>this.hide());hud.listen(hud.document,'visibilitychange',()=>{if(hud.document.hidden)this.hide();});
  hud.listen(hud.chatInput,'focus',()=>this.hide());
 }
 skinChat(){
  const h=this.hud;h.chatForm.classList.add('m829-match-bar');
  const skin=h.make('span','m829-chat-skin',h.chatForm);skin.setAttribute('aria-hidden','true');
  const part=(name,x,y,w,height)=>{const asset=HUD_NATIVE_CATALOG.logicalImagePaths[`zh_cn/gui_summer/controls/chat/chatbgs/${name}.png`];if(!asset)return;
   const image=h.make('img','',skin);image.alt='';image.src=asset.url;Object.assign(image.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:height+'px'});};
  for(const [kind,x,w] of [['head',0,110],['mid',110,322],['tail',432,24]])part('chatbg'+kind,x,0,w,43);
  for(const [kind,x,w] of [['head',112,19],['mid',131,226],['tail',357,19]])part('iptbg'+kind,x,7,w,30);
  const arrow=Object.entries(HUD_NATIVE_CATALOG.bitmaps).find(([key])=>key.includes('chat_enter'))?.[1];
  if(arrow){h.chatSend.replaceChildren();h.chatSend.style.backgroundImage=`url("${arrow.url}")`;}
  for(const option of h.chatChannel.options)text(option,option.value==='team'?'Phe ta':'Chiến trường');
  h.chatForm.append(h.chatChannel,h.chatInput,h.chatSend,h.chatError);
 }
 allowed(){const h=this.hud;return !h.root.hidden&&h.root.dataset.pve!=='true'&&!!h.last?.connected&&!!h.last?.state&&!h.last.state.result&&h.last.state.selfObjectId!=null;}
 keyDown(event){
  const h=this.hud;
  if(event.key==='Escape'){this.hide();return;}
  if(!this.allowed()||event.isComposing||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||editable(event)||!h.chatForm.hidden||!h.settingsMenu.hidden||h.document.querySelector('.m85-settings-surface'))return;
  const action=hudBoundAction(event,h.last?.keyBindings);
  if(action===71){event.preventDefault();this.heldKey=nativeEventKey(event);this.held=true;this.refresh();}
  else if(!event.repeat&&[90,88,67].includes(action)){event.preventDefault();h.sendSignal({90:'atk',88:'bak',67:'mst'}[action]);}
 }
 keyUp(event){if(this.held&&nativeEventKey(event)===this.heldKey){this.held=false;this.refresh();}}
 hide(){this.held=this.pinned=false;this.heldKey=null;this.panel.hidden=true;this.toggle.setAttribute('aria-expanded','false');}
 sync(){
  const h=this.hud,mapping=h.last?.keyBindings??nativeInputOptions().mapping,key=mapping[71],unique=key!=null&&Object.values(mapping).filter(value=>value===key).length===1,label=!unique?'':key>=48&&key<=90?String.fromCharCode(key):key===32?'Space':key>=96&&key<=105?'Num '+(key-96):key===1000?'Chuột trái':key===1001?'Chuột phải':'';
  if(this.sceneId!==h.last?.state?.sceneId){this.hide();this.sceneId=h.last?.state?.sceneId;this.identity=null;}
  text(this.toggle,`Thành tích${label?' ['+label+']':''}`);this.toggle.hidden=h.root.dataset.pve==='true';this.toggle.disabled=!this.allowed();
  const scoreWidth={home:293,occupy:346}[h.score.dataset.mode]||300,width=hudHeaderWidth(h.width||1000,scoreWidth);
  if(width!==this.headerWidth){this.headerWidth=width;h.objective.style.width=width+'px';h.objective.style.maxWidth='none';}
  if(!this.allowed()||!h.chatForm.hidden||!h.settingsMenu.hidden||h.document.querySelector('.m85-settings-surface'))this.hide();
  else if(this.held||this.pinned)this.refresh();
 }
 refresh(){
  if(!this.allowed()||!(this.held||this.pinned)){this.hide();return;}
  const h=this.hud,teams=liveScoreTeams(h.last.state),room=h.last.roomId,hasLevel=[12,14,50,169].includes(Number(h.last.state.mapId)),identity=`${h.last.state.sceneId}:${room}:${hasLevel}:${JSON.stringify(teams)}`;
  this.panel.hidden=false;this.toggle.setAttribute('aria-expanded','true');
  if(this.identity!==identity){
   this.identity=identity;text(this.q('lblRoomId'),room?`Mã phòng ${room}`:'Thành tích trong trận');
   for(const camp of ['Red','Blue'])for(const [i,label] of (hasLevel?['Nhân vật','LV','Tổng hạ','Hạ tank','Chết','Hỗ trợ']:['Nhân vật','Tổng hạ','Hạ tank','Chết','Hỗ trợ','']).entries())text(this.q(`lbl${camp}_${i+1}`),label);
   teams.forEach((team,index)=>{const grid=this.q(index?'gridBlueScore':'gridRedScore');grid.replaceChildren();
    team.forEach(player=>{const row=h.make('div','m829-score-row'+(player.self?' is-self':''),grid);row.setAttribute('role','row');row.dataset.accountId=String(player.accountId);
     for(const value of (hasLevel?[player.name,player.battleLevel,player.total,player.kills,player.deaths,player.assists]:[player.name,player.total,player.kills,player.deaths,player.assists,''])){const cell=h.make('span','',row);cell.setAttribute('role','cell');text(cell,value==null?'—':value);cell.title=cell.textContent;}
    });
   });this.native.layout();
  }
 }
 dispose(){this.hide();this.native.dispose();this.panel.remove();}
}
