import {M824NativeUI} from './m824_native_ui.js';
import {selectedPrimaryTank} from './m8_meta_state.js';
import {assetImage} from './m8_ui_helpers.js';
import {M836NativeChat} from './m836_native_chat.js';
import {WELFARE_ROUTES} from './m830_welfare.js';

export const M824_CATALOG_SHA256='7a564abdb2d0ed51a42a37c4f96cb5d6b1f7ff86df3ef87cda3a984b2fd2e6b0';
export async function loadM824LobbyCatalog(){
  const response=await fetch('./m824_native_ui_catalog.json?v='+M824_CATALOG_SHA256,{cache:'default'});
  if(!response.ok)throw new Error('Không tải được giao diện sảnh.');
  const bytes=await response.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==M824_CATALOG_SHA256)throw new Error('Tài nguyên sảnh chưa đồng bộ. Hãy tải lại trang.');
  return JSON.parse(new TextDecoder().decode(bytes));
}
const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
export class M824Lobby extends M836NativeChat{
  constructor(ui,catalog){
    super();
    this.ui=ui;this.host=document.createElement('div');this.host.className='m824-lobby';this.host.hidden=true;
    ui.stageBounds.prepend(this.host);this.native=new M824NativeUI(this.host,catalog,(id,node)=>this.action(id,node));
    this.root=this.native.root;this.root.classList.add('m824-native');
    this.query=(id,root=this.root)=>root.querySelector(`[data-native-id="${id}"]`);
    for(const selector of ['[data-component="SystemSetBar"]','[data-component="CommunityMenuFrame"]','[data-component="NumTipFrame"]','[data-native-id="cvsInviteQQFriend"]','[data-native-id="subLine"]','[data-native-id="btnCmInput"]','[data-native-id="cvsAcc"]','[data-component="MainQQFrame"]','[data-native-id="cvsReactiveQQFriend"]','[data-native-id="btnLevelUpTank"]','[data-component="NewYearGiftItem"]','[data-native-id="frmLevelGift"]'])
      for(const node of this.root.querySelectorAll(selector))node.hidden=true;
    this.platform=document.createElement('iframe');this.platform.src='./assets_m824/platform.html?v=bb-reference-ui-20261216n';this.platform.title='Sân khấu Bang Bang';
    this.platform.tabIndex=-1;this.platform.setAttribute('sandbox','allow-scripts');this.platform.className='m824-platform';this.root.insertBefore(this.platform,this.root.children[1]);
    this.movies=[this.platform];this.platform.onload=()=>this.syncMovies();
    const profile=this.root.querySelector('[data-component="CharInfo360Frame"]');profile.replaceChildren(ui.characterChrome.host);
    const coin=this.root.querySelector('[data-component="CoinFrame"]');for(const currency of ui.currencyViews)coin.append(currency.host);
    const silver=coin.querySelector('[data-native-id="cimagechecklocal1"] img');if(silver)silver.src=ui.assets.get('currency.diamond').url;
    this.center=this.root.querySelector('[data-component="CenterTankFrame"]');
    this.portrait=at(document.createElement('div'),47,108,200,200);this.portrait.className='m824-tank-portrait';this.center.append(this.portrait);
    const badge=this.query('imgTankLevel',this.center);Object.assign(badge._native.description.properties,{width:45,height:18});
    this.initEntrances();this.initChat();this.native.afterLayout=()=>this.layout();
    this.onVisibility=()=>this.syncMovies();document.addEventListener('visibilitychange',this.onVisibility);
    this.timer=setInterval(()=>{this.pollChat();this.pollPrivateBadge();},2000);
  }
  initEntrances(){
    this.eventRow=this.root.querySelector('[data-component="DynamicActFrame"]');
    const ids=['cvsBonfire','cvsDailyRewardBtn','cvsVnLuck','cvsMysteriousStore','cvsGrowthGift','cvsWorldBoss'];
    const nodes=ids.map(id=>this.query(id,this.eventRow)).filter(Boolean);
    for(const node of nodes){node.hidden=false;Object.assign(node._native.description.properties,{width:50,height:50});
      for(const tip of node.querySelectorAll('[data-native-id*="Tip"]'))tip.hidden=true;
    }
    this.eventRow.replaceChildren(...nodes);this.eventRow._native.flowLayout='row';Object.assign(this.eventRow.style,{display:'flex',gap:'16px'});
    const right=this.root.querySelector('[data-component="MainRightFrame"]');for(const child of right.children)child.hidden=!['cvsConvert','cvsActPrize','cvsActCenter','cvsHandBook'].includes(child.dataset.nativeId);
    // The original dock's Guild button is hidden in the published descriptor.
    // Keep its original art in a reachable side shortcut without covering chat.
    const originalGuild=this.query('btnCorps',this.root.querySelector('[data-component="MenuButtonFrame"]'));
    if(originalGuild){const holder=this.native.node({type:'Canvas',properties:{width:50,height:50},styles:{},children:[]});
      const description=structuredClone(originalGuild._native.description);description.id='btnCorpsShortcut';Object.assign(description.properties,{x:0,y:0,width:50,height:30,visible:true});
      const button=this.native.node(description),label=document.createElement('span');label.textContent='Guild';Object.assign(label.style,{position:'absolute',left:'0',top:'31px',width:'50px',textAlign:'center',font:'bold 12px Arial',color:'#fff',textShadow:'0 1px 2px #000'});holder.append(button,label);right.append(holder);button.dataset.testid='m8-nav-guild';button.setAttribute('aria-label','Guild');button.onclick=()=>this.ui.navigate('guild');}
    right._native.description.styles.verticalGap=14;right.style.gap='14px';
    const left=this.root.querySelector('[data-component="MainLeftFrame"]');for(const child of left.children)child.hidden=child.dataset.nativeId==='cvsRandQuest';
    for(const node of this.root.querySelectorAll('[data-native-id="cvsOverTimeTip"]'))node.hidden=true;
    for(const[id,name]of [['btnQuest','quest'],['btnGambling','gambling']]){const button=this.query(id);if(!button)continue;const movie=document.createElement('iframe');movie.src=`./assets_m824/${name}.html?v=bb-reference-ui-20261216n`;movie.title=name==='quest'?'Nhiệm vụ':'Vòng quay';movie.setAttribute('sandbox','allow-scripts');movie.tabIndex=-1;Object.assign(movie.style,{width:'50px',height:'50px',border:'0',pointerEvents:'none'});movie.onload=()=>this.syncMovies();button.replaceChildren(movie);Object.assign(button._native.description.properties,{width:50,height:50});this.movies.push(movie);}
    // These reference events have no matching server rules yet.
    for(const[id,label]of [['btnCharge','Nạp tiền']]){const button=this.query(id);if(button){button.disabled=true;button.title=label+' — Chưa mở';button.setAttribute('aria-label',button.title);}}
    const convert=this.query('btnConvertItem');if(convert){convert.disabled=false;convert.dataset.testid='m830-open-supplies';convert.title='Đổi vật phẩm và mảnh Tank';convert.setAttribute('aria-label',convert.title);}
    const tests={btnPvp:'m8-pvp',btnPvE:'m81314-nav-pve',btnSwitch:'m8-switch-tank',btnTank:'m8-nav-garage',btnShop:'m8-nav-shop',btnPackage:'m8-nav-inventory',btnCrystal:'m8-nav-crystals',btnHelper:'m81314-nav-companions',btnWorldBoss:'m30-nav-worldboss',btnSystemSet:'m8-settings',btnBack:'m8-logout'};
    const labels={btnPvp:'Đấu trường PvP',btnPvE:'Phụ bản PvE',btnSwitch:'Đổi tank',btnTank:'Tank',btnShop:'Cửa hàng',btnPackage:'Túi đồ',btnCrystal:'Tinh thể',btnHelper:'Trợ thủ',btnWorldBoss:'Boss Thế Giới',btnSystemSet:'Cài đặt',btnBack:'Đăng xuất',btnAddCash:'Nhận tiếp tế',btnAddGift:'Nhận tiếp tế',btnAddGold:'Nhận tiếp tế'};
    for(const node of this.root.querySelectorAll('button[data-native-id]')){const id=node.dataset.nativeId;if(tests[id])node.dataset.testid=tests[id];if(labels[id]){node.title=labels[id];node.setAttribute('aria-label',labels[id]);}}
  }
  layout(){
    const width=this.host.clientWidth/this.native.scale;
    const bar=this.root.querySelector('[data-component="BottomBar"]');if(bar){bar.style.width=width+'px';const middle=this.query('_BottomBar_CImageCheckLocal2',bar);
      if(middle){middle.style.width=Math.max(0,width-77)+'px';const image=middle.querySelector('img');if(image)Object.assign(image.style,{width:'100%',height:'100%'});}
      const right=bar.lastElementChild;if(right?._native)right.style.left=(width-right.offsetWidth)+'px';}
    Object.assign(this.eventRow.style,{left:(width-110-(this.eventRow.children.length*66-16))+'px',top:'35px',width:(this.eventRow.children.length*66-16)+'px',height:'50px'});
    this.layoutChat(width);
  }
  syncEvents(data){
    if(!data)return;
    const entries={imgDailyReward:!!data.checkin?.canClaimToday};
    for(const[id,visible]of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  syncNativeEvents(data){
    if(!data)return;
    const entries={imgVnLuck:data.tickets>0||data.missions?.some(q=>!q.claimed&&q.progress>=q.need),imgGrowthGift:data.growth?.some(q=>!q.claimed&&q.progress>=q.need)};
    for(const [id,visible] of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  syncMetaEvents(data){
    if(!data?.signin||!data?.bonfire)return;
    const entries={imgDailyReward:!data.signin.signed.includes(data.signin.day),imgBonfireTip:data.bonfire.stages.some(q=>!q.claimed&&data.bonfire.total>=q.need)};
    for(const[id,visible]of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  action(id,node){
    const ui=this.ui;
    if(WELFARE_ROUTES[id]){ui.eventsTab=WELFARE_ROUTES[id];return ui.navigate('events');}
    const routes={btnSwitch:'garage',btnTank:'garage',btnPvp:'hall',btnPvE:'pve',btnShop:'shop',btnRank:'leaderboard',btnSocial:'mailbox',btnMail:'mailbox',btnCorps:'guild',btnCorpsWar:'guildwar',btnWorldBoss:'worldboss',btnQuest:'quests',btnDailyQuest:'quests',btnHandBook:'quests',btnHelper:'companions',btnCrystal:'crystals',btnPackage:'inventory',btnFriend:'friends',btnMilitaryRank:'military'};
    if(routes[id]){if(id==='btnPvp')ui.hallKind='normal';return ui.navigate(routes[id]);}
    if(id==='btnLeague'){ui.hallKind='ranked';return ui.navigate('hall');}
    if(id==='btnSystemSet')return ui.showSettings();
    if(id==='btnBack')return ui.run(()=>ui.client.logout());
  }
  update(state){
    const accountKey=`${state.accountId}:${this.ui.client.generation??0}`;if(this.accountKey&&this.accountKey!==accountKey){this.resetChat();this.peer=null;this.privateSelfId=null;this.privateReadId=0;this.privateBadge.hidden=true;this.peerPicker?.remove();}this.accountKey=accountKey;
    const tank=selectedPrimaryTank(state.meta),key=JSON.stringify(tank);if(key!==this.tankKey){this.tankKey=key;this.portrait.querySelector('.m8-portrait')?.dispose?.();this.portrait.replaceChildren(this.ui.assets.portraitForTank(tank,{size:200,animate:true}));
      const title=this.query('lblTankName',this.center);if(title){title.textContent=this.ui.assets.tankName(tank?.tankId);Object.assign(title._native.description.properties,{x:55,y:51,width:140,height:28});}
      const badge=this.query('imgTankLevel',this.center),art=this.ui.assets.get(`chrome.tankLevel${Math.min(11,tank?.level||1)}`);badge.replaceChildren(...(art?[assetImage(art,'Cấp '+tank.level)]:[]));this.native.layout();}
  }
  syncMovies(){for(const movie of this.movies)movie.contentWindow?.postMessage({type:'bbdark:visibility',visible:!this.host.hidden&&!this.host.inert&&!document.hidden},'*');}
  setVisible(visible,inert=false){const opening=this.host.hidden&&visible;if(!visible&&!this.host.hidden)this.resetChat();this.host.hidden=!visible;this.host.inert=inert;this.syncMovies();if(visible){this.native.layout();if(opening)this.pollChat();}}
  dispose(){clearInterval(this.timer);this.chatGeneration++;document.removeEventListener('visibilitychange',this.onVisibility);this.native.resizeObserver.disconnect();cancelAnimationFrame(this.native.layoutFrame);this.portrait.querySelector('.m8-portrait')?.dispose?.();this.host.remove();}
}
