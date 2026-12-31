import {SELECTION_LAYOUT as SELECT,LOADING_FRAME,selectionRosterSlots,selectionRosterTank} from './m818_pvp_presentation.js';
import {buildNativeHall,updateNativeHall,buildNativeRoom,updateNativeRoom,createNativeFlowChat,disposeRoomCards} from './m84_flow.js';
import {createSelectionTankInfo} from './m81_selection_info.js';
import {createNativePanel} from './m81_native_panel.js';
import {selectionTanks,SELECTION_CATEGORIES} from './m81_flow_layout.js';
import {M86LoadingView,preloadLoadingRoster} from './m86_loading.js';
import {M8UIAssets} from './m8_assets.js';
import {element,actionButton,assetImage,field,selectInput,textInput,note,numberText,setText} from './m8_ui_helpers.js';
import {selectedPrimaryTank} from './m8_meta_state.js';
import {selectionSecondsLeft} from './m8_flow_state.js';
import {M81Settings} from './m81_settings.js';
import {createSettingsSurface} from './m85_settings_host.js';
import {M82MenuAudio} from './m82_menu_audio.js';
import {createSelectionExtras} from './m82_selection_extras.js';
import {flashOutsideLayout,outsideModalScreen} from './m83_flash_layout.js';
import {FLASH_CURRENCIES,createFlashCharacterChrome,createNativeCurrency,nativeMenuFilters} from './m83_chrome.js';
import {BATTLE_MAPS as PK_MAPS,isBattleMode as isPKMode,battleMapName as pkMapName} from './m810_modes.js';
import {M81314Pve} from './m81314_pve.js';
import {M81330WorldBoss} from './m81330_worldboss_ui.js';
import {isWorldBossScene} from './m81330_protocol.js';
import {BOT_AI_OPTIONS,createRoomInvitationBanner} from './m81337_rooms_ui.js';
import {GARAGE_FRAME} from './m815_garage_shop_layout.js';
import {M824Lobby,loadM824LobbyCatalog} from './m824_lobby.js';
import {createNetzoneRoomForm} from './m826_room_ui.js';
import {SELECTION_LOADING_ART} from './m827_art.js';
import {nativeGarageSkinState} from './m83_tank_presentation.js';

const mapName=pkMapName;
const busyPhases=new Set(['web','auth','gate','sync','reconnecting']);
const screenNames={lobby:'Sảnh',hall:'Đấu trường',garage:'Tank',crystals:'Ngọc',inventory:'Túi đồ',
  shop:'Cửa hàng',profile:'Hồ sơ',military:'Quân hàm',leaderboard:'Xếp hạng',guild:'Guild',guildwar:'Lãnh Thổ Chiến',companions:'Trợ thủ',mailbox:'Hòm thư',worldboss:'Boss Thế Giới',quests:'Nhiệm vụ',friends:'Bạn bè',events:'Phúc lợi',pve:'PvE đơn',room:'Phòng',selecting:'Chọn tank',loading:'Đang vào trận'};
export function outsideStageSize(screen){return screen==='garage'?GARAGE_FRAME:screen==='loading'?LOADING_FRAME:screen==='shop'?{width:1020,height:620}:['guild','hall','room'].includes(screen)?{width:1018,height:618}:{width:1000,height:600};}
function place(node,x,y,width,height) {
  Object.assign(node.style,{position:'absolute',left:`${x}px`,top:`${y}px`});
  if(width!=null)node.style.width=`${width}px`;if(height!=null)node.style.height=`${height}px`;return node;
}
function lobbyIcon(name){
  const ns='http://www.w3.org/2000/svg',art=document.createElementNS(ns,'svg');
  art.setAttribute('viewBox','0 0 64 52');art.setAttribute('aria-hidden','true');
  const use=document.createElementNS(ns,'use');use.setAttribute('href',`./m814_lobby_icons.svg#${name}`);art.append(use);return art;
}

export class M8UI {
  constructor({host,client,run,getBattleView=()=>null,prepareBattleData=()=>{}}) {
    Object.assign(this,{host,client,run,getBattleView,prepareBattleData});this.assets=new M8UIAssets();
    this.state=null;this.screen='boot';this.screenToken=0;this.controller=null;this.lastKey='';
    host.className='m8-shell';host.dataset.screen='boot';this.menuAudio=new M82MenuAudio({host});
    this.viewport=element('div',null,'m8-viewport');this.stage=element('main',null,'m8-stage');
    this.worldBackground=element('div',null,'m83-world-background');
    this.underlay=element('div',null,'m83-underlay');this.underlay.hidden=true;this.underlay.inert=true;
    this.modalShade=element('div',null,'m83-outside-shade');this.modalShade.hidden=true;
    this.content=element('div',null,'m8-content');this.header=element('header',null,'m8-header');
    this.footer=element('nav',null,'m8-footer');this.footer.setAttribute('aria-label','Menu sảnh');
    this.status=element('div',null,'m8-status');this.status.setAttribute('role','status');
    this.error=element('div',null,'m8-error');this.error.setAttribute('role','alert');this.error.hidden=true;
    this.back=actionButton('Về sảnh',()=>this.navigate('lobby'),{className:'m8-back',testId:'m8-back'});
    this.stage.append(nativeMenuFilters(),this.worldBackground,this.underlay,this.content,this.header,this.footer,this.modalShade,this.back,this.status,this.error);
    this.roomInvitations=createRoomInvitationBanner(this);this.stage.append(this.roomInvitations.root);
    this.stageBounds=element('div',null,'m856-stage-bounds');
    this.stageBounds.append(this.stage);
    this.viewport.append(this.stageBounds);
    this.zoomControl=actionButton('Phóng to',()=>{
      this.menuZoom=!this.menuZoom;
      this.resize();
      if(this.menuZoom){
        this.viewport.scrollLeft=(this.viewport.scrollWidth-this.viewport.clientWidth)/2;
        this.viewport.scrollTop=(this.viewport.scrollHeight-this.viewport.clientHeight)/2;
      }
    },{className:'m856-zoom-control',testId:'ui-zoom'});
    host.replaceChildren(this.viewport,this.zoomControl);
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.resize();
    this.content.append(element('h1','BANG BANG','m8-boot-title'),note('Đang tải giao diện…','m8-boot-note'));
    this.ready=this.assets.load().then(async()=>{
      this.m824Catalog=await loadM824LobbyCatalog();
      this.loaded=true;this.buildChrome();this.navigate(this.state?.phase==='ready'?'lobby':'login');this.update(this.state);
      if(window.bbBoot)window.bbBoot.complete();else document.getElementById('m8-boot-splash')?.remove();
    }).catch(error=>{
      this.loaded=false;this.status.textContent=error.message;
      this.content.append(actionButton('Tải lại',()=>location.reload()));
      if(window.bbBoot)window.bbBoot.fail(error);else document.getElementById('m8-boot-splash')?.remove();
    });
    this.clock=setInterval(()=>this.updateCountdown(),200);
  }
  resize() {
    const width=this.host.clientWidth||innerWidth,height=this.host.clientHeight||innerHeight;
    const native=this.dialogStage||outsideStageSize(this.screen);
    const maxScale=(['garage','shop','hall','room','selecting','events'].includes(this.screen))?1.125:1;
    const fit=flashOutsideLayout(width,height,native,maxScale);
    const canZoom=fit.scale<0.72&&!['boot','login','loading','battle','scene'].includes(this.screen);
    const zoom=canZoom&&this.menuZoom;
    const scaledWidth=zoom?Math.max(width,Math.ceil(Math.max(1000,native.width)*0.72)):width;
    const scaledHeight=zoom?Math.max(height,Math.ceil(Math.max(600,native.height)*0.72)):height;
    const layout=zoom?flashOutsideLayout(scaledWidth,scaledHeight,native,maxScale):fit;
    this.stageBounds.style.width=scaledWidth+'px';
    this.stageBounds.style.height=scaledHeight+'px';
    this.viewport.classList.toggle('m856-pan',!!zoom);
    if(!zoom){this.viewport.scrollLeft=0;this.viewport.scrollTop=0;}
    this.zoomControl.hidden=!canZoom;
    this.zoomControl.textContent=zoom?'Vừa màn hình':'Phóng to';
    this.zoomControl.setAttribute('aria-pressed',String(!!zoom));
    this.layout=layout;this.stage.style.width=`${layout.width}px`;this.stage.style.height=`${layout.height}px`;
    this.viewport.style.width=`${width}px`;this.viewport.style.height=`${height}px`;
    this.stage.style.transform=`scale(${layout.scale})`;
    this.stage.style.left=`${layout.x}px`;this.stage.style.top=`${layout.y}px`;
    this.stage.style.setProperty('--lobby-chat-input-width',`${Math.min(464,Math.max(210,layout.width-790))}px`);
    if(this.lobbyNotice){
      const compact=layout.height<780;
      place(this.lobbyNotice,compact?280:188,compact?66:13,compact?300:624,compact?26:36);
      this.lobbyNotice.classList.toggle('is-compact',compact);
    }
    place(this.content,layout.panel.x,layout.panel.y,layout.panel.width,layout.panel.height);
    const under=this.underlayStage||{width:1000,height:600};
    place(this.underlay,(layout.width-under.width)/2,(layout.height-under.height)/2,under.width,under.height);
    const chromeScreen=outsideModalScreen(this.screen)?this.underlayScreen:this.screen;
    const teamFinder=chromeScreen==='pve'&&!!(this.controller?.teamInfoOpen||this.pvePageController?.teamInfoOpen);
    const nativeDock=['hall','room'].includes(chromeScreen)||teamFinder;
    if(this.footer){
      if(nativeDock)place(this.footer,(layout.width-1018)/2+251,(layout.height-618)/2+561,760,46);
      else place(this.footer,layout.menu.x,layout.menu.y,layout.menu.width,layout.menu.height);
    }
    if(this.bottomBar){
      this.bottomBar.hidden=this.footer.hidden||!['lobby','pve'].includes(chromeScreen)||nativeDock;
      this.bottomBar.style.width=`${layout.width}px`;
      this.bottomBarMiddle.style.width=`${Math.max(0,layout.width-77)}px`;
      this.bottomBarRight.style.left=`${layout.width-39}px`;
    }
    if(this.back){this.back.style.right=`${layout.panel.x+20}px`;this.back.style.top=`${Math.max(4,layout.panel.y+13)}px`;}
  }
  art(key,x,y,{width,height,className=''}={}) {
    const asset=this.assets.get(key)||this.assets.ui.assets[key];
    return place(this.assets.menuArt(asset,'',`m8-art ${className}`),x,y,width??asset?.width,height??asset?.height);
  }
  imageButton(key,label,callback,x,y,options={}) {
    const asset=this.assets.ui.assets[key]||this.assets.get(key);
    const button=actionButton('',callback,{className:'m8-image-button '+(options.className||''),title:label,testId:options.testId||''});
    button.setAttribute('aria-label',label);button.append(assetImage(asset,''));
    place(button,x,y,options.width??asset?.width,options.height??asset?.height);
    if(options.caption)button.append(element('span',label,'m8-image-caption'));
    return button;
  }
  buildChrome() {
    this.worldBackground.style.backgroundImage=`url("${this.assets.get('lobby.background').url}")`;
    this.characterChrome=createFlashCharacterChrome(this.assets,{onProfile:()=>this.navigate('profile'),onBuyExp:()=>this.navigate('quests'),onBuyThew:()=>this.openLobbyThewDialog()});
    this.wallet=element('div',null,'m8-wallet');this.currencyViews=[];
    for(const row of FLASH_CURRENCIES) {
      this.wallet.append(this.art('currency.background',row.left,0),this.art(row.icon,row.left+4,3,{width:26,height:26}));
      const plus=this.imageButton('currency.plus',`Nhận tiếp tế ${row.label}`,()=>this.navigate('quests'),row.plus,1,{testId:`m8-plus-${row.key}`});
      const view=createNativeCurrency(this.assets,row);this.currencyViews.push({key:row.key,...view});
      this.wallet.append(view.host,plus);
    }
    const payment=this.imageButton('currency.payment','Nhiệm vụ & Tiếp tế hàng ngày',()=>this.navigate('quests'),0,(31-this.assets.ui.assets['currency.payment'].height)/2,{testId:'m8-header-quests'});this.wallet.append(payment);
    this.settings=actionButton('Cài đặt',()=>this.showSettings(),{testId:'m8-settings'});
    this.exit=this.imageButton('public.returnSmall','Đăng xuất',()=>{
      if(this.pveRoomController?.interactionLocked)return;
      if(this.state?.play.phase==='room')return this.run(()=>this.client.leaveRoom());
      if(['hall','pve'].includes(this.screen))return this.navigate('lobby');
      return this.run(()=>this.client.logout());
    },719,7,{width:32,height:32,testId:'m8-logout'});
    this.exit.append(place(assetImage(this.assets.get('public.return'),''),-1,-1,34,34));
    this.header.append(this.characterChrome.host,this.wallet);
    this.mailboxButton=actionButton('Hòm thư',()=>this.navigate('mailbox'),{className:'m81329-mail-nav',testId:'m29-nav-mailbox',title:'Mở hòm thư và nhận quà'});
    this.header.append(place(this.mailboxButton,273,8,118,29));
    this.footer.append(this.art('navigation.backgroundLarge',341,0),this.art('navigation.backgroundXL',-15,1),this.art('navigation.background',512,0));
    for(const x of [610,643,680])this.footer.append(this.art('chrome.settingBackground',x,3, {width:38,height:39}));
    this.footer.append(this.art('public.returnBackground',713,1));
    for(const [screen,label,key,icon,x,y,w,h] of [
      ['shop','Cửa hàng','navigation.shop','navigation.shopLabel',-9,3,96,40],
      ['military','Quân hàm','navigation.militaryRank',null,177,0,104,46],
      ['crystals','Tinh thể','navigation.crystal',null,281,5,90,38],
      ['garage','Tank','navigation.blue','navigation.tankLabel',347,6,91,34],
      ['inventory','Túi đồ','navigation.blue','navigation.bagLabel',518,6,91,34]]) {
      const button=this.imageButton(key,label,()=>this.navigate(screen),x,y,{width:w,height:h,testId:'m8-nav-'+screen});button.dataset.screen=screen;
      if(icon){const asset=this.assets.get(icon);button.append(place(assetImage(asset,''),(w-asset.width)/2,(h-asset.height)/2,asset.width,asset.height));}
      this.footer.append(button);
    }
    this.footer.append(this.imageButton('chrome.helper','Trợ thủ',()=>this.navigate('companions'),432,6,
      {width:80,height:34,testId:'m81314-nav-companions'}));
    for(const [key,label,x,y,w,h] of [['chrome.friend','Bạn bè',87,4,92,38]]) {
      const button=this.imageButton(key,label,()=>this.navigate('friends'),x,y,{width:w,height:h,testId:'m8-nav-friends'});button.dataset.screen='friends';this.footer.append(button);
    }
    for(const [key,label,x,targetScreen,tid] of [['chrome.socialIcon','Bảng xếp hạng',615,'leaderboard','m8-nav-social'],['chrome.questIcon','Nhiệm vụ & Tiếp tế',649,'quests','m8-nav-quests']]) {
      const button=this.imageButton('public.settings',label,()=>this.navigate(targetScreen),x,10,{width:26,height:26,testId:tid}),icon=this.assets.get(key);
      button.append(place(assetImage(icon,''),(26-icon.width)/2,(26-icon.height)/2,icon.width,icon.height));this.footer.append(button);
    }
    this.settings.textContent='';this.settings.className='m8-button m8-image-button';this.settings.setAttribute('aria-label','Cài đặt');
    this.settings.append(assetImage(this.assets.get('public.settings'),''),place(assetImage(this.assets.get('public.settingsIcon'),''),-2,-2,30,30));
    this.footer.append(place(this.settings,686,10,26,26),this.exit);
    this.bottomBar=element('div',null,'m81-bottom-bar');
    this.bottomBarMiddle=this.art('chrome.bar_02',38,0,{width:923,height:64});this.bottomBarRight=this.art('chrome.bar_03',961,0);
    this.bottomBar.append(this.art('chrome.bar_01',0,0),this.bottomBarMiddle,this.bottomBarRight);this.stage.insertBefore(this.bottomBar,this.footer);
    this.nativeLobby=new M824Lobby(this,this.m824Catalog);this.resize();
  }

  async openFriendProfile(peer) {
    const id=Number(peer?.accountId??peer?.id);
    if(!Number.isInteger(id)||id<1||id>0xffffffff)throw new Error('Mã người chơi không hợp lệ.');
    const generation=this.client.generation,accountId=this.client.state.accountId;
    const navigation=this.navigate('profile'),token=this.screenToken;
    await navigation;
    const panel=this.controller;
    if(this.screen!=='profile'||this.screenToken!==token||!panel||panel.disposed||this.client.generation!==generation||this.client.state.accountId!==accountId)return;
    panel.profileIdentity=String(id);panel.fields.profileIdentity=String(id);delete panel.cache.profile;
    panel.loadSection();
  }

  async navigate(screen, refresh=false) {
    if(!this.loaded)return;
    if(this.state?.play.phase==='room'&&this.pveRoomController?.interactionLocked
        &&screen!=='room'&&this.state?.phase==='ready')return;
    if(screen==='lobby'&&outsideModalScreen(this.screen)&&['hall','pve'].includes(this.underlayScreen)&&this.state?.play.phase==='lobby')screen=this.underlayScreen;
    if(screen==='lobby'&&this.state?.play.phase==='room')screen='room';
    if(this.state?.phase==='ready'&&['room','selecting','loading','scene'].includes(this.state.play.phase)
      &&!['room','selecting','loading'].includes(screen)) {
      if(this.state.play.phase==='room'&&['garage','crystals','inventory','shop','profile','military','leaderboard','guild','companions','pve','mailbox','quests','friends','events'].includes(screen)) {}
      else return;
    }
    if(this.screen===screen&&!refresh)return;
    this.disposeRoomAccess?.(false);
    this.closeTankLibrary?.();this.closeTankLibrary=null;
    const previousScreen=this.screen,modal=outsideModalScreen(screen);
    if(screen!==this.screen)this.legacyQuests=false;
    if(!modal&&screen!=='room'&&(previousScreen==='room'||this.underlayScreen==='room'))disposeRoomCards(this);
    if(this.pveRoomController&&!modal&&screen!=='room'){
      this.pveRoomController.dispose();this.pveRoomController=null;
    }
    if(this.pvePageController&&!modal&&screen!=='pve'){
      this.pvePageController.dispose();this.pvePageController=null;
    }
    // Keep both display containers in place. Moving a live custom SWF element
    // invokes disconnectedCallback even during a synchronous DOM reparent.
    // Swapping the containers' roles preserves the movie and its playback.
    const restoreUnderlay=!modal&&this.underlayScreen===screen&&this.underlay.childNodes.length>0
      &&(screen!=='hall'||this.hallViewKind===this.hallKind);
    // Preserve the live chapter controller together with its DOM. Rebuilding
    // it on every companion/shop close would lose the selected chapter and
    // leave stale buttons attached to an already-disposed controller.
    if(modal&&previousScreen==='pve'){
      this.pvePageController=this.controller;this.controller=null;
    }
    this.controller?.dispose();this.controller=null;this.loadingView?.dispose();this.loadingView=null;this.selectionInfo?.dispose();this.selectionInfo=null;this.selectionExtras?.dispose();this.selectionExtras=null;for(const cleanup of this.selectionTileCleanups||[])cleanup();this.selectionTileCleanups=[];for(const portrait of this.selectionWindow?.querySelectorAll('.m8-portrait')||[])portrait.dispose?.();this.selectionWindow=null;for(const card of this.selectionRosterCards?.values()||[])card.preview?.dispose?.();this.selectionRosterCards=null;this.selectionChat?.disposeChat?.();this.selectionChat=null;this.createNativeFrame?.dispose();this.createNativeFrame=null;this.createShade=null;this.createConfirm=null;this.findShade=null;
    if(modal&&['lobby','hall','room','pve'].includes(previousScreen)){
      this.modalReturnFocus=document.activeElement;
      this.underlayStage=outsideStageSize(previousScreen);this.underlayScreen=previousScreen;
      [this.content,this.underlay]=[this.underlay,this.content];
    }else if(!modal){
      if(restoreUnderlay){
        this.content.replaceChildren();
        [this.content,this.underlay]=[this.underlay,this.content];
      }else this.underlay.replaceChildren();
      this.underlayStage=null;this.underlayScreen=null;
    }
    this.content.className='m8-content';this.content.hidden=false;this.content.inert=false;
    this.underlay.className='m83-underlay';this.underlay.inert=true;
    this.underlay.hidden=!modal||!this.underlayScreen;this.modalShade.hidden=!modal;
    this.host.dataset.modalOutside=String(modal);
    this.screen=screen;this.menuAudio.setScreen(screen,this.state?.play?.phase);this.dialogStage=null;this.resize();this.lastKey='';const token=++this.screenToken;
    this.host.dataset.screen=screen;if(!restoreUnderlay)this.content.replaceChildren();
    this.updateChrome(screen);
    if(screen==='login')this.buildLogin();
    if(screen==='lobby'&&!restoreUnderlay)this.buildLobby();
    if(screen==='hall'&&!restoreUnderlay)this.buildHall();
    if(['hall','room','selecting'].includes(screen))this.prepareBattleData();
    if(screen==='room'&&!restoreUnderlay)this.buildRoom();
    if(screen==='selecting')this.buildSelection();
    if(screen==='loading')this.buildLoading();
    try {
      if(screen==='garage'||screen==='crystals') {
        const module=await import(screen==='garage'?'./m8_garage.js':'./m8_crystals.js');
        if(this.screenToken!==token)return;
        const Constructor=screen==='garage'?module.M8Garage:module.M8Crystals;
        this.controller=new Constructor({host:this.content,client:this.client,
          catalog:screen==='garage'?this.assets.garage:this.assets.crystals,assets:this.assets,run:this.run,onClose:()=>this.navigate('lobby'),onMilitary:()=>this.navigate('military'),onLevelUp:()=>this.menuAudio.effect('levelUp'),onStageSize:size=>{this.dialogStage=size;this.resize();}});
      } else if(screen==='companions'||screen==='pve'){
        const Constructor=screen==='pve'?M81314Pve:(await import('./m81314_companions.js')).M81314Companions;
        if(this.screenToken!==token)return;
        if(screen==='pve'&&restoreUnderlay&&this.pvePageController){
          this.controller=this.pvePageController;this.pvePageController=null;
        }else this.controller=new Constructor({host:this.content,client:this.client,assets:this.assets,
          catalog:this.assets.pve,run:this.run,onClose:()=>this.navigate('lobby'),onNavigate:route=>this.navigate(route),
          onStageSize:size=>{if(this.screen==='pve'&&(this.dialogStage?.width!==size.width||this.dialogStage?.height!==size.height)){this.dialogStage=size;this.resize();}},
          onInteractionLock:()=>{if(this.screen==='pve')this.footer.inert=!!this.controller?.interactionLocked;}});
      } else if(screen==='mailbox'){
        const {M834Mailbox}=await import('./m834_mailbox.js');if(this.screenToken!==token)return;
        this.controller=new M834Mailbox({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();}});
      } else if(screen==='events'){
        if(this.eventsTab==='activities'){
          const {M834Activities}=await import('./m834_activities.js');if(this.screenToken!==token)return;
          this.controller=new M834Activities({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onNavigate:route=>{
            if(route==='ranked'){this.hallKind='ranked';return this.navigate('hall');}
            if(route==='worldboss')return this.navigate('worldboss');
            this.eventsTab=route;return this.navigate('events',true);
          }});
        }else if(['happy','fireball'].includes(this.eventsTab)){
            const {M840ArenaEvents}=await import('./m840_arena_events.js');if(this.screenToken!==token)return;
            this.controller=new M840ArenaEvents({host:this.content,client:this.client,assets:this.assets,mode:this.eventsTab,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMailbox:()=>this.navigate('mailbox')});
        }else if(this.eventsTab==='firepower'){
            const {M839Firepower}=await import('./m839_firepower.js');if(this.screenToken!==token)return;
            this.controller=new M839Firepower({host:this.content,client:this.client,assets:this.assets,mode:'firepower',onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMailbox:()=>this.navigate('mailbox')});
        }else if(['team_ladder','team_cup'].includes(this.eventsTab)){
            const {M838TeamCompetitions}=await import('./m838_team_competitions.js');if(this.screenToken!==token)return;
            this.controller=new M838TeamCompetitions({host:this.content,client:this.client,assets:this.assets,mode:this.eventsTab,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMode:mode=>{this.eventsTab=mode;this.navigate('events',true);},onMailbox:()=>this.navigate('mailbox')});
        }else if(['roulette14','cloud','event_tools','returning','online_peak','online_rewards','pvp_drop'].includes(this.eventsTab)){
          const {M836Campaigns}=await import('./m836_campaigns.js');if(this.screenToken!==token)return;
          this.controller=new M836Campaigns({host:this.content,client:this.client,assets:this.assets,mode:this.eventsTab,initialToolId:this.selectedEventTool,onPvp:()=>this.run(()=>this.client.createRoom({kind:'random',password:''})),onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMode:mode=>{this.eventsTab=mode;this.navigate('events',true);},onMailbox:()=>this.navigate('mailbox')});
        }else if(this.eventsTab==='finance'){
          const {M835Finance}=await import('./m835_finance.js');if(this.screenToken!==token)return;
          this.controller=new M835Finance({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();}});
        }else if(this.eventsTab==='giftcode'){
          const {M834Gifts}=await import('./m834_gifts.js');if(this.screenToken!==token)return;
          this.controller=new M834Gifts({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMailbox:()=>this.navigate('mailbox')});
        }else if(['bonfire','mystery','signin','conversions','vip','vip_privileges'].includes(this.eventsTab)){
          const {M832Meta}=await import('./m832_meta.js');if(this.screenToken!==token)return;
          this.controller=new M832Meta({host:this.content,client:this.client,assets:this.assets,mode:this.eventsTab,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onMode:mode=>{this.eventsTab=mode;this.navigate('events',true);},onStatusChange:data=>this.nativeLobby?.syncMetaEvents?.(data)});
        }else if(['wheel','growth'].includes(this.eventsTab)){
          const {M831Events}=await import('./m831_events.js');if(this.screenToken!==token)return;
          this.controller=new M831Events({host:this.content,client:this.client,assets:this.assets,mode:this.eventsTab,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onStatusChange:data=>this.nativeLobby?.syncNativeEvents(data)});
        }else{
          const {M8EventsUI}=await import('./m8_events_ui.js');if(this.screenToken!==token)return;
          this.controller=new M8EventsUI({host:this.content,client:this.client,assets:this.assets,initialTab:this.eventsTab==='vip_welfare'?'vip':this.eventsTab||'giftcode',onClose:()=>this.navigate('lobby'),onStatusChange:data=>this.syncLobbyEventsBadge(data),onNativeEvent:tab=>{this.eventsTab=tab;this.navigate('events',true);}});
        }
      } else if(screen==='quests'&&!this.legacyQuests){
        const {M833Quests}=await import('./m833_quests.js');if(this.screenToken!==token)return;
        this.controller=new M833Quests({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onLegacy:()=>{this.legacyQuests=true;this.navigate('quests',true);},onNavigate:async(target,mapId)=>{
            if(target==='ranked'){this.hallKind='ranked';return this.navigate('hall');}
            await this.navigate(['pve','garage','companions','profile'].includes(target)?target:'lobby');
            if(target==='pve')this.controller?.focusQuest?.(mapId);
          }});
      } else if(screen==='friends'){
        const {M833Friends}=await import('./m833_friends.js');if(this.screenToken!==token)return;
        this.controller=new M833Friends({host:this.content,client:this.client,assets:this.assets,onClose:()=>this.navigate('lobby'),onStageSize:size=>{this.dialogStage=size;this.resize();},onWhisper:async peer=>{await this.navigate('lobby');this.nativeLobby?.choosePeer(peer);},onProfile:peer=>this.openFriendProfile(peer),onInvite:async id=>{await this.run(()=>this.client.inviteRoomPlayer(id,1));}});
      } else if(screen==='quests'){
        const {M8SocialUI}=await import('./m8_social_ui.js');if(this.screenToken!==token)return;
        this.controller=new M8SocialUI({host:this.content,client:this.client,assets:this.assets,mode:screen,onClose:()=>this.navigate('lobby'),onInvite:async id=>{await this.run(()=>this.client.inviteRoomPlayer(id,1));this.navigate('lobby');}});
      } else if(screen==='guildwar'){
        const {GuildWarUI}=await import('./guild_war_ui.js');if(this.screenToken!==token)return;
        this.controller=new GuildWarUI({host:this.content,client:this.client,assets:this.assets,
          closeLabel:previousScreen==='hall'?'Về đấu trường':'Về sảnh',
          onClose:()=>this.navigate(previousScreen==='hall'?'hall':'lobby'),onGuild:()=>this.navigate('guild')});
      } else if(screen==='worldboss'){
        this.controller=new M81330WorldBoss({host:this.content,client:this.client,assets:this.assets,run:this.run,
          onClose:()=>this.navigate('lobby'),onInventory:()=>this.navigate('inventory')});
      } else if(['inventory','shop','profile','military','leaderboard','guild'].includes(screen)) {
        const {M8AccountUI}=await import('./m8_account_ui.js');if(this.screenToken!==token)return;
        const accountReturn=previousScreen==='worldboss'?'worldboss':'lobby';
        this.controller=new M8AccountUI({host:this.content,client:this.client,catalog:this.assets.account,
          assets:this.assets,run:this.run,section:screen,onSettings:()=>this.showSettings(),onNavigate:next=>this.navigate(next),onClose:()=>this.navigate(accountReturn),onEvent:(mode,toolId)=>{this.eventsTab=mode||'wheel';this.selectedEventTool=toolId;this.navigate('events');},onSection:section=>{this.screen=section;this.menuAudio.setScreen(section,this.state?.play?.phase);this.host.dataset.screen=section;this.resize();this.updateChrome(section);}});
      }
    } catch(error){if(token===this.screenToken)this.content.append(note(error.message,'error'));}
    if(this.state)this.renderCurrent();
    if(restoreUnderlay&&this.modalReturnFocus?.isConnected)this.modalReturnFocus.focus();
    if(!modal)this.modalReturnFocus=null;
  }
  updateChrome(screen){
    const modal=outsideModalScreen(screen),chromeScreen=modal?this.underlayScreen:screen;
    this.nativeLobby?.setVisible(chromeScreen==='lobby',modal);
    this.stage.classList.toggle('m824-lobby-stage',chromeScreen==='lobby');
    this.header.hidden=chromeScreen!=='lobby';this.header.inert=modal;
    // RoomFrame.PVE uses the same native bottom toolbar coordinates as PK.
    // Only the chapter/lobby view retains the wide outside bottom dock.
    this.footer.hidden=!['lobby','hall','room','pve'].includes(chromeScreen);this.footer.inert=modal||!!this.pveRoomController?.interactionLocked;
    if(this.exit){const label=chromeScreen==='room'?'Rời phòng':['hall','pve'].includes(chromeScreen)?'Về sảnh':'Đăng xuất';this.exit.setAttribute('aria-label',label);this.exit.title=label;}
    if(this.bottomBar)this.bottomBar.hidden=this.footer.hidden||!['lobby','pve'].includes(chromeScreen);
    if(this.lobbyChat){this.lobbyChat.hidden=chromeScreen!=='lobby';this.lobbyChat.inert=modal;}
    if(this.lobbySides){this.lobbySides.hidden=chromeScreen!=='lobby';this.lobbySides.inert=modal;}
    this.back.hidden=['hall','garage','inventory','military','crystals','guild','shop','profile','leaderboard'].includes(screen)||!['garage','crystals','inventory','shop','profile','military','leaderboard','guild','hall'].includes(screen);
    for(const node of this.footer.children)node.classList.toggle('selected',node.dataset.screen===screen);
  }
  update(state) {
    if(!state)return;const previous=this.state;this.state=state;
    this.validateRoomAccess?.();
    if(this.settingsScope&&(this.settingsScope.generation!==this.client.generation
        ||this.settingsScope.accountId!==state.accountId||state.phase!=='ready'
        ||this.settingsScope.phase!==state.play.phase))this.closeSettings?.(false);
    this.settingsController?.update(state);
    this.roomInvitations.update();
    if(!this.loaded)return;
    const phase=state.play.phase;
    const inBattle=phase==='scene'&&state.phase==='ready';
    this.host.hidden=inBattle;this.assets.setEnabled(!inBattle);this.menuAudio.setActive(!inBattle);
    document.body.dataset.m8Battle=inBattle?'true':'false';
    if(state.phase==='ready') {
      if(['room','selecting','loading'].includes(phase)&&phase!==previous?.play.phase)this.navigate(phase);
      else if(['login','boot'].includes(this.screen))this.navigate(phase==='lobby'?'lobby':phase);
      else if(phase==='lobby'&&previous?.play.phase!=='lobby')this.navigate(isWorldBossScene(previous?.play.scene)?'worldboss':'lobby');
    } else if(['idle','error','disconnected'].includes(state.phase)&&!state.stages.web)this.navigate('login');
    const clock=this.client.lastClock,nativeSeconds=clock?clock.packet.serverTimeSeconds+Math.max(0,performance.now()-clock.receivedAt)/1000:null;
    this.characterChrome.update(state.meta.character,nativeSeconds);
    for(const view of this.currencyViews)view.update(state.meta.character.currency?.[view.key]||0);
    if(this.mailboxButton){const unread=Number(state.mailbox?.unread)||0;setText(this.mailboxButton,unread?`Hòm thư (${unread>99?'99+':unread})`:'Hòm thư');this.mailboxButton.disabled=state.phase!=='ready'||!!state.play.busy;}
    const loginBusy=this.screen==='login';
    if(this.loginConnPill){
      const textEl=this.loginConnPill.querySelector('.bb4-conn-text');
      const err=state.phase==='error'||Boolean(state.play.error);
      this.loginConnPill.classList.toggle('is-error',err);
      this.loginConnPill.classList.toggle('is-busy',['web','auth','gate','sync'].includes(state.phase));
      if(textEl)textEl.textContent=state.phase==='idle'?'Sẵn sàng kết nối':(state.message||'Đang kết nối…');
    }
    if(this.loginFormNotice&&loginBusy){
      const msg=state.phase==='error'?(state.message||state.play.error||''):'';
      this.loginFormNotice.textContent=msg;
      this.loginFormNotice.hidden=!msg;
    }
    setText(this.status,state.phase==='ready'?(state.play.busy?'Đang chờ server…':''):(loginBusy?'':(state.message||'')));
    this.status.hidden=!this.status.textContent;
    setText(this.error,state.play.error||'');this.error.hidden=!this.error.textContent;
    this.exit.disabled=busyPhases.has(state.phase);
    this.renderCurrent();
  }
  renderCurrent() {
    const s=this.state;if(!s)return;
    this.controller?.update(s);
    if(this.underlayScreen==='pve')this.pvePageController?.update(s);
    if(this.underlayScreen==='lobby')this.updateLobby();
    if(this.underlayScreen==='room')this.updateRoom();
    if(this.screen==='login') {
      this.loginButton.disabled=busyPhases.has(s.phase);this.loginUser.disabled=this.loginButton.disabled;
      this.loginPassword.disabled=this.loginButton.disabled;return;
    }
    if(this.screen==='lobby')this.updateLobby();
    if(this.screen==='hall')this.updateHall();
    if(this.screen==='room')this.updateRoom();
    if(this.screen==='selecting')this.updateSelection();
    if(this.screen==='loading')this.updateLoading();
    this.syncPveRoomLock();
  }
  syncPveRoomLock(){
    const locked=!!this.pveRoomController?.interactionLocked;
    if(this.footer)this.footer.inert=outsideModalScreen(this.screen)||!!this.createShade||!!this.findShade||locked;
    if(this.exit)this.exit.disabled=busyPhases.has(this.state?.phase)||locked;
  }
  buildLogin() {
    this.loginMode ||= 'login';
    this.loginShowPass = false;

    // Centered top Bang Bang emblem + connection status pill (fits cleanly above centered card)
    const headerTop=place(element('div',null,'bb4-brand-col bb4-brand-center'),240,12,520,68);
    const logoWrap=element('div',null,'bb4-logo-wrap');
    logoWrap.innerHTML=`<div class="bb4-logo-inline">BANG BANG <span>DARK · HTML5</span></div>`;
    this.loginConnPill=element('div',null,'bb4-conn-pill is-ready');
    this.loginConnPill.innerHTML='<span class="bb4-conn-dot"></span><span class="bb4-conn-text">Sẵn sàng kết nối</span>';
    headerTop.append(logoWrap,this.loginConnPill);
    this.content.append(headerTop);

    // Bottom centered warm amber quick-info pills (wide container so no pill clips)
    const topPills=place(element('div',null,'bb4-top-pills'),90,548,820,40);
    let portalShade=null;
    const closePortal=()=>{portalShade?.remove();portalShade=null;};
    const openPortalModal=(title,renderFn)=>{
      closePortal();
      portalShade=element('div',null,'bb4-modal-shade');
      const card=element('section',null,'bb4-card bb4-portal-card');
      const top=element('div',null,'bb4-portal-top');
      top.append(element('h3',title,'bb4-portal-title'),actionButton('×',closePortal,{className:'bb4-portal-x',title:'Đóng'}));
      const inner=element('div',null,'bb4-portal-body');
      renderFn(inner);
      card.append(top,inner);
      portalShade.append(card);
      portalShade.addEventListener('click',e=>{if(e.target===portalShade)closePortal();});
      this.content.append(portalShade);
    };
    const pillData=[
      ['Tính năng · Sự kiện','Giftcode · VIP · Vòng quay','is-blue',()=>openPortalModal('TÍNH NĂNG ĐẤU TRƯỜNG BANG BANG',box=>{
        for(const [h,d] of [
          ['PK 5v5 & Đấu Rank 60FPS','Đồ họa gốc Flash mượt mà, hỗ trợ bot thông minh & ghép trận tức thì.'],
          ['Full Tank Lv.5-6 · 260+ Skin & Vòng Sáng','Skin S/SS/SSS tự phát hào quang + Khung Cam/Tím; mở khóa 5 Vòng Sáng bằng Xu Bạc.'],
          ['Phụ Bản PvE & Boss Thế Giới','Vượt ải đơn nhận tinh thể, cày Boss Thế Giới săn quà mỗi ngày.'],
          ['Phúc Lợi Toàn Diện','Giftcode Tân Thủ, Điểm Danh 7 Ngày, Vòng Quay May Mắn & Quà VIP Hàng Ngày.'],
        ]){
          const row=element('div',null,'bb4-info-row');row.append(element('strong',h),element('p',d));box.append(row);
        }
      })],
      ['Giftcode Tân Thủ','Nhập mã nhận ngay quà lớn','is-royal',()=>openPortalModal('GIFTCODE TÂN THỦ ĐANG MỞ',box=>{
        box.append(note('Sau khi vào sảnh, bấm nút "Giftcode" ở góc dưới trái để nhập các mã sau:'));
        for(const [c,rw] of [
          ['TANTHU2026','+5.000 Xu · +10.000 Xu khóa · +5.000 Xu Bạc · +150 Thể lực'],
          ['BANGBANG4VN','+3.000 Xu · +5.000 Xu khóa · +5.000 Xu Bạc · +100 Thể lực'],
          ['SIEUCAPSKIN','+2.000 Xu · +3.000 Xu khóa · +10.000 Xu Bạc (Mở full Vòng Sáng)'],
          ['CHIENBINHVIP','+5.000 Xu · +5.000 Xu khóa · +4.000 Xu Bạc · +100 Thể lực'],
        ]){
          const row=element('div',null,'bb4-info-row');row.append(element('strong',c),element('p',rw));box.append(row);
        }
      })],
      ['Thư viện tank','Xem tank và trang phục','is-purple',event=>this.run(async()=>{
        const token=this.screenToken,trigger=event.currentTarget;
        const {openTankLibrary}=await import('./m8_tank_library.js');
        if(this.screenToken!==token||this.screen!=='login')return;
        this.closeTankLibrary?.();
        this.closeTankLibrary=openTankLibrary(this.host,this.assets,trigger);
      })],
    ];
    for(const [title,sub,cls,handler] of pillData){
      const p=element('button',null,`bb4-top-pill ${cls}`);p.type='button';
      p.innerHTML=`<span class="bb4-tp-title">${title}</span><span class="bb4-tp-sub">${sub}</span>`;
      p.addEventListener('click',handler);
      topPills.append(p);
    }
    this.content.append(topPills);

    // Centered Bang Bang Dark Frosted Mahogany-Crimson Glass Card
    const card=place(element('section',null,'bb4-card bb4-auth-card'),313,94,374,432);

    const form=element('form',null,'m8-login bb4-form');
    this.loginFormNotice=element('div',null,'bb4-form-notice');
    this.loginFormNotice.hidden=true;

    const renderAuth=()=>{
      form.replaceChildren();
      const isReg=this.loginMode==='register';
      card.classList.toggle('is-register',isReg);
      const savedUser=localStorage.getItem('bb_last_username')||'';
      this.loginShowPass=false;

      form.append(
        element('div','BANG BANG DARK · HTML5','bb4-welcome'),
        element('h2',isReg?'Tạo tài khoản mới':'Chào mừng trở lại','bb4-heading'),
      );
      if(!isReg)form.append(element('p','Đăng nhập để tiếp tục vào đấu trường Bang Bang.','bb4-subtext'));
      form.append(this.loginFormNotice);

      this.loginUser=textInput(isReg?'':savedUser,{placeholder:isReg?'Từ 3 đến 32 ký tự':'Nhập tên tài khoản',maxLength:32});
      this.loginUser.autocomplete='username';this.loginUser.required=true;this.loginUser.dataset.testid='m8-username';

      this.loginPassword=textInput('',{placeholder:isReg?'Tối thiểu 6 ký tự':'Nhập mật khẩu',type:'password'});
      this.loginPassword.autocomplete=isReg?'new-password':'current-password';
      this.loginPassword.required=true;this.loginPassword.dataset.testid='m8-password';

      const passWrap=element('div',null,'bb4-pass-wrap');
      const eyeBtn=element('button','Hiện','bb4-eye-btn');eyeBtn.type='button';
      eyeBtn.addEventListener('click',()=>{
        this.loginShowPass=!this.loginShowPass;
        this.loginPassword.type=this.loginShowPass?'text':'password';
        if(this.loginConfirm)this.loginConfirm.type=this.loginShowPass?'text':'password';
        eyeBtn.textContent=this.loginShowPass?'Ẩn':'Hiện';
      });
      passWrap.append(this.loginPassword,eyeBtn);

      form.append(
        field('Tên tài khoản',this.loginUser),
        field('Mật khẩu',passWrap),
      );

      if(isReg){
        this.loginConfirm=textInput('',{placeholder:'Nhập lại mật khẩu vừa chọn',type:'password'});
        this.loginConfirm.autocomplete='new-password';this.loginConfirm.required=true;
        this.loginConfirm.dataset.testid='m8-register-confirm';
        this.loginPhone=textInput('',{placeholder:'0912345678',maxLength:32});
        this.loginEmail=textInput('',{placeholder:'ban@gmail.com',maxLength:80});
        const twoCol=element('div',null,'bb4-two-col');
        twoCol.append(field('Số điện thoại',this.loginPhone),field('Email',this.loginEmail));
        form.append(field('Nhập lại mật khẩu',this.loginConfirm),twoCol,
          element('div','Chỉ cần số điện thoại hoặc email (không bắt buộc).','bb4-mini-note'));
        this.loginButton=actionButton('Tạo tài khoản',null,{className:'bb4-btn-primary',testId:'m8-register-submit'});
        this.loginButton.type='submit';
        const div=element('div',null,'bb4-divider');div.innerHTML='<span>Đã có tài khoản?</span>';
        const sw=actionButton('Đăng nhập',()=>{this.loginMode='login';this.loginFormNotice.hidden=true;renderAuth();},{className:'bb4-btn-secondary',testId:'m8-switch-login'});
        form.append(this.loginButton,div,sw);
      }else{
        this.loginConfirm=null;
        const remRow=element('label',null,'bb4-remember');
        const remChk=element('input');remChk.type='checkbox';remChk.checked=localStorage.getItem('bb_remember_user')!=='0';
        remRow.append(remChk,element('span','Ghi nhớ tên tài khoản'));
        this.loginRemember=remChk;
        this.loginButton=actionButton('Đăng nhập',null,{className:'bb4-btn-primary',testId:'m8-login'});
        this.loginButton.type='submit';
        const div=element('div',null,'bb4-divider');div.innerHTML='<span>Chưa có tài khoản?</span>';
        const sw=actionButton('Đăng ký',()=>{this.loginMode='register';this.loginFormNotice.hidden=true;renderAuth();},{className:'bb4-btn-secondary',testId:'m8-switch-register'});
        form.append(remRow,this.loginButton,div,sw);
      }

      form.onsubmit=event=>{
        event.preventDefault();
        const username=this.loginUser.value.trim(),password=this.loginPassword.value;
        this.loginFormNotice.hidden=true;
        if(isReg){
          const confirm=this.loginConfirm.value;
          const contact=[this.loginPhone?.value.trim(),this.loginEmail?.value.trim()].filter(Boolean).join(' / ');
          if(password!==confirm){
            this.loginFormNotice.textContent='Mật khẩu nhập lại không khớp.';
            this.loginFormNotice.hidden=false;
            return;
          }
          try{localStorage.setItem('bb_last_username',username);}catch(_e){}
          this.loginPassword.value='';this.loginConfirm.value='';
          this.run(()=>this.client.register(username,password,confirm,contact));
        }else{
          try{
            if(this.loginRemember?.checked)localStorage.setItem('bb_last_username',username);
            else localStorage.removeItem('bb_last_username');
          }catch(_e){}
          this.loginPassword.value='';
          this.run(()=>this.client.login(username,password));
        }
      };
    };
    renderAuth();
    card.append(form);
    this.content.append(card);
  }
  buildLobby() {
    if(this.nativeLobby){this.lobbyChat?.disposeChat?.();this.lobbyChat?.remove();this.lobbySides?.remove();this.nativeLobby.setVisible(true);this.nativeLobby.update(this.state);this.refreshLobbyEventsBadge();return;}
    this.lobbyKey='';
    this.lobbyChat?.disposeChat?.();this.lobbyChat?.remove();
    this.lobbyChat=createNativeFlowChat(this,false,{lobby:true});this.stage.append(this.lobbyChat);
    this.lobbySides?.remove();this.lobbySides=element('div',null,'m814-lobby-sides');this.stage.append(this.lobbySides);
    this.lobbyEvents?.remove();
    const ambient=element('div',null,'m83-lobby-ambient');
    for(let i=0;i<14;i++){
      const mote=element('span',null,'m83-lobby-mote');
      mote.style.left=`${(i*73+40)%960}px`;
      mote.style.top=`${(i*47+80)%470}px`;
      mote.style.animationDelay=`${-(i*0.65).toFixed(2)}s`;
      mote.style.animationDuration=`${(3.4+(i%4)*0.85).toFixed(2)}s`;
      ambient.append(mote);
    }
    this.content.append(this.art('lobby.platform',0,0),ambient);
    const worldBoss=actionButton('',()=>this.navigate('worldboss'),{className:'m81330-worldboss-nav',testId:'m30-nav-worldboss',title:'Boss Thế Giới'});
    const bossIcon=this.assets.get('zh_CN/gui_summer/controls/main/worldBoss.png');
    if(bossIcon)worldBoss.append(assetImage(bossIcon,''));
    worldBoss.append(element('span','Boss Thế Giới'));worldBoss.classList.add('m814-boss-nav');this.lobbySides.append(worldBoss);
    this.lobbyPortrait=place(actionButton('',()=>this.navigate('garage'),{className:'m83-lobby-avatar',testId:'m83-lobby-avatar',title:'Đổi tank'}),182,153,200,200);this.lobbyPortrait.setAttribute('aria-label','Đổi tank');this.content.append(this.lobbyPortrait);
    this.content.append(this.art('lobby.tankNameBackground',158,96));
    this.lobbyTankName=place(element('h2',null,'m8-lobby-tank-name'),203,97,133,29);this.content.append(this.lobbyTankName);
    this.lobbyTankLevel=place(element('span',null,'m83-lobby-tank-level'),165,100);this.content.append(this.lobbyTankLevel);
    this.content.append(this.imageButton('lobby.switchTank','Đổi tank',()=>this.navigate('garage'),342,96,{testId:'m8-switch-tank'}),
      this.imageButton('lobby.pvp','Đấu trường PK',()=>{this.hallKind='normal';return this.navigate('hall');},452,100,{testId:'m8-pvp'}));
    this.lobbySides.append(this.imageButton('lobby.league','Đấu xếp hạng · Ghép người chơi hoặc bot',()=>{this.hallKind='ranked';return this.navigate('hall');},6,225,{width:88,height:53,testId:'m813-lobby-ranked'}));
    // Literal Game360MainFrame coordinates from the pinned Main2edFactory.
    // Solo PvE is implemented: use Flash's active button, not the grey locked
    // artwork.
    this.content.append(this.imageButton('lobby.pve','PvE đơn',()=>this.navigate('pve'),668,100,
      {testId:'m81314-nav-pve'}));
    this.content.append(this.imageButton('lobby.guildWar','Lãnh Thổ Chiến · Việt Dã 5v5',
      ()=>this.navigate('guildwar'),704,237,{testId:'guild-war-open'}));
    this.content.append(this.imageButton('lobby.shop','Cửa hàng',()=>this.navigate('shop'),747,397),
      this.imageButton('lobby.rank','Bảng xếp hạng',()=>this.navigate('leaderboard'),527,397,{testId:'m81-leaderboard'}),
      this.imageButton('lobby.guild','Guild',()=>this.navigate('guild'),637,397,{testId:'m8-nav-guild'}));
    if(this.assets.get('lobby.shopCover'))this.content.append(this.art('lobby.shopCover',801,418));
    const welfareBar=element('nav',null,'m814-lobby-events');this.lobbyEvents=welfareBar;
    welfareBar.setAttribute('aria-label','Phúc lợi và Sự kiện');
    this.welfareButtons={};
    for(const [tab,label,icon,tid] of [
      ['quests','Quà trưởng thành','growth','m814-lobby-quests'],
      ['giftcode','Quà tân thủ','gift','m8-lobby-giftcode'],
      ['wheel','Vòng Quay','wheel','m8-lobby-wheel'],
      ['supplies','Tiếp tế','supplies','m814-lobby-supplies'],
      ['checkin','Điểm Danh','daily','m8-lobby-checkin'],
      ['vip','VIP Phúc Lợi','vip','m8-lobby-vip'],
    ]){
      const btn=actionButton('',()=>{this.eventsTab=tab;this.navigate('events',true);},{className:'m814-event-button',testId:tid,title:label});
      btn.setAttribute('aria-label',label);
      btn.append(lobbyIcon(icon),element('span',label,'m814-event-label'));
      const dot=element('span',null,'bb4-welfare-dot');dot.hidden=true;btn.append(dot);
      this.welfareButtons[tab]={btn,dot};
      welfareBar.append(btn);
    }
    this.header.append(welfareBar);
    const vip=place(actionButton('',()=>{this.eventsTab='vip';this.navigate('events');},{className:'m8-image-button m814-vip-nav',testId:'m814-lobby-vip-side',title:'Phúc lợi VIP'}),10,165,42,40);
    vip.setAttribute('aria-label','Phúc lợi VIP');vip.append(lobbyIcon('diamond'),element('span','VIP'));this.lobbySides.append(vip);
    const notice=place(element('div',null,'m814-lobby-notice'),188,13,624,36);
    this.lobbyNotice=notice;
    notice.setAttribute('aria-label','Thông báo sảnh');notice.append(element('span','Chào mừng đến Bang Bang — chúc bạn chơi vui!'));this.content.append(notice);
    const warning=element('p',null,'m814-lobby-warning');
    warning.append(element('strong','⚠ CẢNH BÁO: '),document.createTextNode('Không chia sẻ mật khẩu hoặc truy cập link nhận tank, xu và giftcode không rõ nguồn gốc.'));this.lobbySides.append(warning);
    this.resize();
    this.refreshLobbyEventsBadge();
  }
  async refreshLobbyEventsBadge(){
    const generation=this.client.generation,account=this.state.accountId;
    try{
      const [r,nativeResponse,metaResponse]=await Promise.all([fetch('/api/events/status',{credentials:'same-origin',cache:'no-store'}),fetch('/api/netzone-events/status',{credentials:'same-origin',cache:'no-store'}),fetch('/api/netzone-meta/status',{credentials:'same-origin',cache:'no-store'})]);
      if(nativeResponse.ok){const nativeData=await nativeResponse.json();if(nativeData.success&&generation===this.client.generation&&account===this.state.accountId)this.nativeLobby?.syncNativeEvents(nativeData);}
      if(!r.ok)return;
      const data=await r.json();
      if(data?.success&&generation===this.client.generation&&account===this.state.accountId)this.syncLobbyEventsBadge(data);
      if(metaResponse.ok){const metaData=await metaResponse.json();if(metaData.success&&generation===this.client.generation&&account===this.state.accountId)this.nativeLobby?.syncMetaEvents(metaData);}
    }catch(_e){}
  }
  syncLobbyEventsBadge(data){
    this.nativeLobby?.syncEvents(data);
    if(!this.welfareButtons||!data)return;
    const hasGift=(data.giftcodes||[]).some(g=>!g.claimed);
    const hasCk=Boolean(data.checkin?.canClaimToday);
    const hasWheel=(data.wheel?.freeLeft||0)>0;
    const hasVip=Boolean(data.vip?.canClaimToday||(data.vip?.level||0)===0);
    if(this.welfareButtons.giftcode)this.welfareButtons.giftcode.dot.hidden=!hasGift;
    if(this.welfareButtons.checkin)this.welfareButtons.checkin.dot.hidden=!hasCk;
    if(this.welfareButtons.wheel)this.welfareButtons.wheel.dot.hidden=!hasWheel;
    if(this.welfareButtons.vip)this.welfareButtons.vip.dot.hidden=!hasVip;
  }
  updateLobby() {
    if(this.nativeLobby){this.nativeLobby.update(this.state);return;}
    const tank=selectedPrimaryTank(this.state.meta),key=JSON.stringify(tank);
    if(this.lobbyKey===key)return;this.lobbyKey=key;
    this.lobbyPortrait.replaceChildren(this.assets.portraitForTank(tank,{size:200,animate:true}));
    setText(this.lobbyTankName,this.assets.tankName(tank?.tankId));
    const level=this.assets.get(`chrome.tankLevel${Math.min(11,tank?.level||1)}`);
    this.lobbyTankLevel.replaceChildren(...(level?[assetImage(level,`LV.${tank?.level||1}`)]:[]));
  }
  buildHall() {return buildNativeHall(this);}
  showCreateRoom() {
    if(this.createShade||this.state?.play.busy||this.state?.multiplayer?.queue.active)return;
    const shade=place(element('div',null,'m81-create-shade'),0,0,1018,618);this.createShade=shade;
    for(const child of this.content.children)child.inert=true;this.footer.inert=true;
    const close=()=>{if(this.state?.play.busy)return;this.createNativeFrame?.dispose();this.createNativeFrame=null;shade.remove();this.createShade=null;for(const child of this.content.children)child.inert=false;this.footer.inert=false;this.createButton.focus({preventScroll:true});};
    const panel=createNetzoneRoomForm(close,this.assets);this.createNativeFrame=panel.native;
    place(panel.root,273,65,472,488);panel.root.classList.add('m816-create-panel');shade.append(panel.root);shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label','Tạo đội');
    const setup=this.state.play.setup;
    this.pkMapSelect=selectInput(PK_MAPS.map(map=>({value:map.mode,label:`${map.group} · ${map.name}`})),isPKMode(setup?.mode)?setup.mode:'pk_robo');
    this.pkMapSelect.dataset.testid='m89-pk-map';
    this.allies=selectInput(Array.from({length:5},(_,i)=>({value:i,label:String(i)})),setup?.allies?.length??4);
    this.enemies=selectInput(Array.from({length:6},(_,i)=>({value:i,label:String(i)})),setup?.enemies?.length??5);
    this.botLevel=selectInput(Array.from({length:6},(_,i)=>({value:i+1,label:String(i+1)})),setup?.enemies?.[0]||5);
    this.allies.dataset.testid='m8-allies';this.enemies.dataset.testid='m8-enemies';this.botLevel.dataset.testid='m8-bot-level';
    this.botGuild=selectInput([{value:'0',label:'Không'},{value:'1',label:'Có · cấp tối đa'}],setup?.bot_guild?'1':'0');
    this.botGuild.title='1 kỹ năng chủ động và 4 kỹ năng bị động cấp tối đa, chọn theo vai trò tank.';
    this.botMilitary=selectInput([{value:'0',label:'Không'},{value:'1',label:'Có · cấp tối đa'}],setup?.bot_military?'1':'0');
    this.botMilitary.dataset.testid='m81340-bot-military';
    this.botCrystals=selectInput([{value:'0',label:'Không'},{value:'1',label:'Có · đủ 30 ngọc Lv5'}],setup?.bot_crystals?'1':'0');
    this.botAI=selectInput(BOT_AI_OPTIONS,setup?.bot_ai_allies||setup?.bot_ai||'legacy');
    this.botAIEnemies=selectInput(BOT_AI_OPTIONS,setup?.bot_ai_enemies||setup?.bot_ai||'legacy');
    this.botAI.dataset.testid='m81324-bot-ai';
    this.botAIEnemies.dataset.testid='m81337-bot-ai-enemies';
    this.botGuild.dataset.testid='m811-bot-guild';this.botCrystals.dataset.testid='m811-bot-crystals';
    const roomName=panel.query('txtRomeName');roomName.readOnly=true;roomName.title='Tên phòng được đặt tự động theo chế độ và bản đồ';roomName.setAttribute('aria-label','Tên phòng');
    const mapField=field('Bản đồ',this.pkMapSelect);mapField.classList.add('m817-map-field');
    const password=panel.query('txtPassword');password.type='password';password.maxLength=16;password.placeholder='1–16 ký tự';password.autocomplete='new-password';password.setAttribute('aria-label','Mật khẩu phòng');password.dataset.testid='room-create-password';
    const enablePassword=element('input');enablePassword.type='checkbox';enablePassword.className='m826-password-check';enablePassword.setAttribute('aria-label','Đặt mật khẩu phòng');panel.content.append(place(enablePassword,40,125,20,20));panel.query('cbSelected').tabIndex=-1;panel.query('cbSelected').setAttribute('aria-hidden','true');panel.query('cbSelected').style.pointerEvents='none';
    let roomKind='random';
    const form=place(element('div',null,'m816-create-description'),174,166,278,252);
    const advanced=element('details',null,'m816-create-advanced');advanced.dataset.testid='room-advanced';
    advanced.append(element('summary','Tùy chỉnh bot'));
    const botForm=element('div',null,'m816-bot-form');advanced.append(botForm);
    const modes=[];let normalMap=this.pkMapSelect.value==='test_desert'?'pk_robo':this.pkMapSelect.value;
    for(const [i,title] of ['Ngẫu nhiên','Đấu tự do','Luyện tập'].entries()){
      const choose=()=>{roomKind=['random','free','practice'][i];this.pkMapSelect.value=i===2?'test_desert':normalMap;syncMode();};
      const b=i<2?panel.query(['btnRandom','btnFree'][i]):place(actionButton(title,choose,{className:'m816-create-mode'}),29,271,140,40);
      b.onclick=choose;b.dataset.testid=['room-mode-random','room-mode-free','room-mode-practice'][i];b.setAttribute('aria-label',title);if(i===2)panel.content.append(b);modes.push(b);
    }
    const modeNote=note('');modeNote.setAttribute('role','status');
    const normalBots={allies:this.allies.value,enemies:this.enemies.value,level:this.botLevel.value};
    let training=false;
    const syncMode=()=>{
      const next=roomKind!=='random'&&this.pkMapSelect.value==='test_desert';
      if(next&&!training){normalBots.allies=this.allies.value;normalBots.enemies=this.enemies.value;normalBots.level=this.botLevel.value;}
      if(next){this.allies.value='0';this.enemies.value='5';this.botLevel.value='6';}
      else if(training){this.allies.value=normalBots.allies;this.enemies.value=normalBots.enemies;this.botLevel.value=normalBots.level;}
      training=next;if(!training)normalMap=this.pkMapSelect.value;
      if(roomKind!=='random')roomKind=training?'practice':'free';
      mapField.hidden=roomKind==='random';advanced.hidden=roomKind==='random';
      enablePassword.disabled=training;password.disabled=training||!enablePassword.checked;
      panel.native.setSelected(panel.query('cbSelected'),!training&&enablePassword.checked);
      roomName.value=roomKind==='random'?'Phòng của '+(this.state.meta.character?.name||'bạn'):training?'Phòng test tank - Việt Dã':'Tự động theo bản đồ';
      modes.forEach((b,i)=>{const selected=i===['random','free','practice'].indexOf(roomKind);b.setAttribute('aria-pressed',String(selected));if(i<2)panel.native.setSelected(b,selected);});
      for(const select of [this.allies,this.enemies,this.botLevel,this.botAI,this.botAIEnemies])select.disabled=training;
      setText(modeNote,roomKind==='random'?'Tạo đội tối đa 5 người, ghép đội đối thủ cùng số người. Máy chủ chọn bản đồ ngẫu nhiên. Chờ đủ thành viên sẵn sàng rồi bấm Vào game.':training?'5 tank Lv6 đứng yên, hồi sinh sau 5 giây. Không giới hạn giờ. Quân hàm, Guild và ngọc chọn riêng.'
        :'Tạo room tối đa 10 người, tự do chọn hai phe xanh đỏ. Mời bạn bè hoặc thêm bot để cùng đối chiến.');
    };
    this.pkMapSelect.addEventListener('change',syncMode);enablePassword.addEventListener('change',()=>{syncMode();if(!password.disabled)password.focus({preventScroll:true});});syncMode();
    const counts=element('div',null,'m81337-create-pair'),policies=element('div',null,'m81337-create-pair');
    counts.append(field('Số bot cùng đội',this.allies),field('Số bot đối thủ',this.enemies));
    policies.append(field('Loại bot cùng đội',this.botAI),field('Loại bot đối thủ',this.botAIEnemies));
    const levels=element('div',null,'m81337-create-pair'),equipment=element('div',null,'m81337-create-pair');
    levels.append(field('Cấp tank của bot',this.botLevel),field('Quân hàm của bot',this.botMilitary));
    equipment.append(field('Guild: 1 chủ động, 4 bị động',this.botGuild),field('Ngọc đề cử của bot',this.botCrystals));
    this.pkMapSelect.setAttribute('aria-label','Chế độ và bản đồ');
    botForm.append(counts,policies,levels,equipment);form.append(mapField,modeNote,advanced);
    this.createConfirm=panel.query('btnConfirm');this.createConfirm.dataset.testid='m8-create-room';this.createConfirm.setAttribute('aria-label','Tạo phòng');this.createConfirm.onclick=()=>this.run(async()=>{
      const generation=this.client.generation,accountId=this.state.accountId,token=this.screenToken;
      const access=enablePassword.checked&&!training?password.value:'';
      if(enablePassword.checked&&!training&&!access){setText(modeNote,'Nhập mật khẩu phòng hoặc bỏ chọn Mật mã.');password.focus({preventScroll:true});return;}
      if(roomKind==='random'){await this.client.createRoom({kind:'random',password:access});password.value='';return;}
      const saved=await this.client.saveBotSetup({mode:this.pkMapSelect.value,allies:Array(Number(this.allies.value)).fill(Number(this.botLevel.value)),
        enemies:Array(Number(this.enemies.value)).fill(Number(this.botLevel.value)),quanvu_execute_hint:!!this.state.play.setup?.quanvu_execute_hint,
        bot_guild:this.botGuild.value==='1',bot_crystals:this.botCrystals.value==='1',bot_military:this.botMilitary.value==='1',bot_ai:training?'legacy':this.botAI.value,
        bot_ai_allies:training?'legacy':this.botAI.value,bot_ai_enemies:training?'legacy':this.botAIEnemies.value});
      if(saved===null||generation!==this.client.generation||accountId!==this.state.accountId||token!==this.screenToken||this.createShade!==shade||this.state.phase!=='ready'||this.state.play.phase!=='lobby')return;
      await this.client.createRoom({kind:'free',password:access});password.value='';
    });
    panel.content.append(form);
    shade.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.stopPropagation();close();}
      if(event.key==='Tab'){
        const controls=[...shade.querySelectorAll('button,select,input,summary')].filter(el=>!el.disabled&&el.getClientRects().length);
        const first=controls[0],last=controls.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus({preventScroll:true});}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus({preventScroll:true});}
      }
    });this.content.append(shade);modes[0].focus({preventScroll:true});
  }
  updateHall() {return updateNativeHall(this);}
  buildRoom() {
    if(this.state?.play.room?.roomType===4){
      this.pveRoomController?.dispose();
      this.pveRoomController=new M81314Pve({host:this.content,client:this.client,assets:this.assets,
        catalog:this.assets.pve,run:this.run,onCompanions:()=>this.navigate('companions'),
        onVip:()=>{this.eventsTab='vip_welfare';this.navigate('events');},
        onNavigate:screen=>this.navigate(screen),
        onInteractionLock:()=>this.syncPveRoomLock(),
        onClose:()=>this.run(()=>this.client.leaveRoom())});
      return;
    }
    return buildNativeRoom(this);
  }
  updateRoom() {return this.state?.play.room?.roomType===4?this.pveRoomController?.update(this.state):updateNativeRoom(this);}
  buildSelection() {
    this.selectionRosterCards=new Map();
    this.content.append(this.art('selection.background',-8,-8));
    this.selectionLeft=place(element('div',null,'m8-selection-roster'),2,36,178,490);
    this.selectionRight=place(element('div',null,'m8-selection-roster'),820,36,178,490);
    this.selectionClock=place(element('strong','60','m8-selection-clock'),257,23,142,30);
    this.selectionEnemyClock=place(element('strong','60','m8-selection-clock'),604,22,142,30);
    this.content.append(place(element('strong','Chọn tank xuất chiến','m818-selection-title'),352,17,300,32));
    this.content.append(this.art('selection.allyArrow',213,24),this.art('selection.enemyArrow',737,24),this.selectionEnemyClock,
      place(element('strong','Ta','m81-selection-team-label'),0,1,204,26),place(element('strong','Địch','m81-selection-team-label'),796,1,204,26));
    this.selectionCategory=4;this.selectionCategories=[];
    for(const [i,category] of SELECTION_CATEGORIES.entries()){
      const button=this.imageButton('selection.'+category.key+(category.id===4?'Active':''),category.label,()=>{this.selectionCategory=category.id;this.selectionGridKey='';this.selectionGrid.scrollTop=0;this.updateSelection();},234+i*93,59,{testId:'m81-selection-category-'+category.id});
      this.selectionCategories.push({button,category});this.content.append(button);
    }
    this.selectionSearch=place(textInput('',{placeholder:'Tìm tank…',maxLength:40}),610,61,154,27);
    this.selectionSearch.dataset.testid='m8-selection-search';this.selectionSearch.setAttribute('aria-label','Tìm tank theo tên hoặc mã');this.selectionSearch.oninput=()=>{this.selectionGridKey='';this.updateSelection();};
    this.selectionGrid=place(element('div',null,'m8-selection-grid'),...SELECT.grid);
    this.selectionWindow=element('div',null,'m8-selection-window');this.selectionGrid.append(this.selectionWindow);
    this.selectionGrid.onscroll=()=>this.renderSelectionTiles();
    this.selectionGrid.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)||event.target.disabled)return;
      const index=this.selectionItems?.findIndex(t=>String(t.tankId)===event.target.dataset.tankId);if(index==null||index<0)return;
      event.preventDefault();const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5},next=event.key==='Home'?0:event.key==='End'?this.selectionItems.length-1:Math.max(0,Math.min(this.selectionItems.length-1,index+delta[event.key]));
      const top=Math.floor(next/5)*100;if(top<this.selectionGrid.scrollTop)this.selectionGrid.scrollTop=top;else if(top+96>this.selectionGrid.scrollTop+296)this.selectionGrid.scrollTop=top+96-296;
      this.renderSelectionTiles();this.selectionWindow.querySelector(`[data-tank-id="${this.selectionItems[next]?.tankId}"]`)?.focus({preventScroll:true});
    };
    this.selectionMap=place(assetImage(this.assets.m3.maps[String(this.state?.flow?.mapId)]?.preview,mapName(this.state?.flow?.mapId)),...SELECT.map);
    this.content.append(this.selectionMap,this.art('selection.mapCover',...SELECT.mapCover),this.art('selection.battleAttributes',...SELECT.attributes));
    this.selectionDetail=place(element('div',null,'m827-selection-summary'),230,406,548,26);this.selectionDetail.setAttribute('role','status');
    this.confirm=this.imageButton('selection.confirm','Xuất chiến',()=>this.run(()=>this.client.confirmTank()),...SELECT.confirm,
      {testId:'m8-confirm'});
    this.confirmLabel=place(assetImage(this.assets.ui.assets['selection.confirmed'],''),15,8,106,36);this.confirm.append(this.confirmLabel);
    this.cancel=place(actionButton('Về sảnh',()=>this.run(()=>this.client.leaveRoom()),{testId:'m8-cancel-selection',className:'m818-selection-leave'}),...SELECT.leave);
    this.content.append(this.selectionLeft,this.selectionRight,this.selectionClock,this.selectionSearch,this.selectionGrid,this.selectionDetail,this.confirm,this.cancel);
    this.selectionChat=createNativeFlowChat(this,true,{selection:true});this.content.append(this.selectionChat);
    this.selectionInfo=createSelectionTankInfo({host:this.content,assets:this.assets});this.selectionTileCleanups=[];
    this.selectionExtras=createSelectionExtras({host:this.content,client:this.client,assets:this.assets,run:this.run});
    this.selectionGridKey='';
  }
  updateSelection() {
    const s=this.state,selection=s.play.selection;if(!selection)return;
    const preview=this.assets.m3.maps[String(s.flow.mapId)]?.preview;
    if(preview&&this.selectionMap.getAttribute('src')!==preview.url)this.selectionMap.src=preview.url;
    this.selectionMap.alt=mapName(s.flow.mapId);
    const loadingRosterKey=JSON.stringify(s.flow.roster);
    if(this.loadingPreloadKey!==loadingRosterKey){this.loadingPreloadKey=loadingRosterKey;preloadLoadingRoster(this.assets,s);}
    this.selectionExtras?.update(s);
    const locked=s.flow.lockedAccountIds.includes(s.accountId),disabled=!!s.play.busy||locked;
    const query=this.selectionSearch.value.toLocaleLowerCase('vi');
    // Busy/locked toggles only affect input. Do not tear down 25 portraits
    // and start their downloads again while the server confirms a selection.
    const gridKey=JSON.stringify([s.meta.tanks,selection.selectedTankId,query,this.selectionCategory]);
    if(this.selectionTilesDisabled!==disabled){
      this.selectionTilesDisabled=disabled;
      for(const tile of this.selectionWindow.querySelectorAll('.m8-select-tank'))tile.disabled=disabled;
    }
    if(gridKey!==this.selectionGridKey) {
      this.selectionGridKey=gridKey;
      this.selectionItems=selectionTanks(s.meta.tanks,this.assets.garage,this.selectionCategory,query);
      this.selectionWindow.style.height=`${Math.ceil(this.selectionItems.length/5)*100}px`;
      if(this.selectionQuery!==query){this.selectionQuery=query;this.selectionGrid.scrollTop=0;}
      this.selectionTileKey='';this.renderSelectionTiles();
    }
    const selected=s.meta.tanks.find(t=>t.tankId===selection.selectedTankId);
    const detail=`${this.assets.tankName(selection.selectedTankId)} · Lv.${selected?.level||1}${locked?' · Đã xuất chiến':''} · ${this.selectionItems.length} tank`;
    if(this.selectionDetail.textContent!==detail)this.selectionDetail.textContent=detail;
    const rosterKey=JSON.stringify([s.flow.roster,s.flow.lockedAccountIds]);
    if(rosterKey!==this.lastKey) {
      this.lastKey=rosterKey;
      const lockedIds=new Set(s.flow.lockedAccountIds);
      const groups=selectionRosterSlots(s.flow.roster,s.accountId);
      for(const [side,host] of [[0,this.selectionLeft],[1,this.selectionRight]])for(const row of groups[side]){
        const c=row.person,key=side+':'+row.slot;
        const appearance=JSON.stringify([row.opponent,c?.accountId,c?.name,c?.tankId,c?.tankLevel,c?.externalId,c?.haloId]);
        let card=this.selectionRosterCards.get(key);
        if(!card||card.appearance!==appearance){
          const root=element('article',null,'m8-selection-player');
          root.dataset.side=side?'opponent':'ally';root.dataset.accountId=c?String(c.accountId):'';
          root.setAttribute('aria-label',!c?'Vị trí trống':row.opponent?'Đối thủ · Tank chưa công bố':c.name);
          root.style.backgroundImage=`url("${this.assets.ui.assets[c?.accountId===s.accountId?'selection.selfPlayer':side?'selection.redPlayer':'selection.bluePlayer'].url}")`;
          let preview=null;
          if(c&&!row.opponent){
            const appearanceTank=selectionRosterTank(c);
            preview=this.assets.selectionHeadForTank(appearanceTank,{animate:true});
            if(preview){preview.classList.add('m81-selection-head');root.append(place(preview,0,0));}
            else {preview=this.assets.portraitForTank(appearanceTank,{size:74});root.append(place(preview,52,0,74,74));}
          }else if(row.opponent)root.append(place(assetImage(SELECTION_LOADING_ART.unknown,'Tank đối thủ chưa công bố','m827-selection-unknown'),56,6,67,67));
          root.append(place(element('strong',row.opponent?'???':!c?'':c.name),2,74,174,22));
          const cover=this.art('selection.gridCover',0,0);root.append(cover);
          const next={root,preview,cover,appearance};
          if(card){card.preview?.dispose?.();card.root.replaceWith(root);}else host.append(root);
          this.selectionRosterCards.set(key,next);card=next;
        }
        card.cover.hidden=row.opponent||!c||!lockedIds.has(c.accountId);
        card.root.dataset.locked=String(!!c&&lockedIds.has(c.accountId));
      }
    }
    for(const {button,category} of this.selectionCategories){button.firstChild.src=this.assets.ui.assets['selection.'+category.key+(category.id===this.selectionCategory?'Active':'')].url;button.setAttribute('aria-pressed',String(category.id===this.selectionCategory));}
    const confirmAsset=this.assets.ui.assets[locked?'selection.alreadyOn':'selection.confirmed'];this.confirmLabel.src=confirmAsset.url;Object.assign(this.confirmLabel.style,{left:(136-confirmAsset.width)/2+'px',top:(58-confirmAsset.height)/2-3+'px',width:confirmAsset.width+'px',height:confirmAsset.height+'px'});
    this.confirm.setAttribute('aria-label',locked?'Đã xuất chiến':'Xuất chiến');this.confirm.disabled=disabled;this.cancel.disabled=!!s.play.busy;this.updateCountdown();
  }
  renderSelectionTiles() {
    if(this.screen!=='selecting'||!this.selectionItems)return;
    const s=this.state,selectedId=s.play.selection?.selectedTankId;
    const disabled=!!s.play.busy||s.flow.lockedAccountIds.includes(s.accountId);
    const firstRow=Math.max(0,Math.floor(this.selectionGrid.scrollTop/100)-1);
    const start=firstRow*5,end=Math.min(this.selectionItems.length,(firstRow+5)*5);
    const key=`${this.selectionGridKey}|${start}:${end}`;if(key===this.selectionTileKey)return;this.selectionTileKey=key;
    for(const cleanup of this.selectionTileCleanups||[])cleanup();this.selectionTileCleanups=[];
    for(const portrait of this.selectionWindow.querySelectorAll('.m8-portrait'))portrait.dispose?.();
    this.selectionWindow.replaceChildren(...this.selectionItems.slice(start,end).map((tank,offset)=>{
      const index=start+offset,selected=tank.tankId===selectedId;
      const button=actionButton('',()=>this.run(()=>this.client.selectTank(tank.tankId)),
        {disabled,className:'m8-select-tank'+(selected?' selected':''),title:this.assets.tankName(tank.tankId),testId:'m8-select-'+tank.tankId});
      button.dataset.tankId=String(tank.tankId);button.setAttribute('aria-pressed',String(selected));
      place(button,index%5*100,Math.floor(index/5)*100,96,96);
      button.style.backgroundImage=`url("${this.assets.ui.assets[selected?'selection.tileSelected':'selection.tileUnselected'].url}")`;
      const level=Math.max(1,Math.min(11,Math.trunc(Number(tank.level)||1)));
      button.setAttribute('aria-label',`${this.assets.tankName(tank.tankId)} · Lv.${level}`);
      button.append(this.assets.portraitForTank(tank,{size:96,animate:true,className:'m8-select-tile'}));
      const skin=nativeGarageSkinState(this.assets.presentation,this.assets.garage,tank,s.meta,null),frame=tank.skinFrameType||(skin.activeQualities.size>=3&&skin.activeQualities.has(5)?2:skin.activeQualities.size>=2?1:0);
      if(frame===1||frame===2)button.append(place(assetImage(SELECTION_LOADING_ART[frame===2?'orange':'purple'],'','m827-selection-skin-frame'),0,0,96,96));
      // TileTankRenderer: TkLvSimImg, horizontalCenter=0, y=2, above AvatarView.
      const levelArt=this.assets.get(`chrome.tankLevel${level}`);
      if(levelArt)button.append(place(assetImage(levelArt,`Lv.${level}`,'m8135-selection-level'),(96-levelArt.width)/2,2,levelArt.width,levelArt.height));
      this.selectionTileCleanups.push(this.selectionInfo.bind(button,{...tank,externalId:this.assets.tankExternal(tank)}));return button;
    }));
  }
  updateCountdown() {
    this.roomInvitations?.update();
    if(this.screen==='hall'&&this.hallKind==='ranked')this.rankedView?.tick();
    if(this.screen==='selecting'&&this.state&&this.selectionClock)
      {const remaining=selectionSecondsLeft(this.state.flow,Date.now())??'—';setText(this.selectionClock,remaining);if(this.selectionEnemyClock)setText(this.selectionEnemyClock,remaining);}
  }
  buildLoading() {this.loadingView=new M86LoadingView(this);}
  updateLoading() {this.loadingView?.update(this.state);}
  openLobbyThewDialog() {
    if(!this.loaded||this.state?.phase!=='ready'||this.thewDialogShade)return;
    const c=this.state?.meta?.character||{};
    const shade=element('div',null,'m8-modal-shade');
    const close=()=>{shade.remove();this.thewDialogShade=null;};
    const panelAssets={...(this.assets?.panels?.assets||{}),...(this.assets?.ui?.assets||{})};
    const thew=Number(c.thew||0), cash=Number(c.currency?.cash||0);
    let container,buy;
    if(panelAssets['box.bk_lt']&&panelAssets['public.close']){
      const panel=createNativePanel({assets:panelAssets,width:460,height:270,kind:'box1',state:'CONFIRM',
        close:{asset:'public.close',x:416,y:14,label:'Đóng'},onClose:close});
      panel.root.classList.add('m8-thew-native');
      panel.root.setAttribute('role','dialog');panel.root.setAttribute('aria-modal','true');
      const inner=createNativePanel({assets:panelAssets,width:416,height:150,kind:'box3',state:'DARK_BG'});
      Object.assign(inner.root.style,{position:'absolute',left:'22px',top:'54px'});
      panel.content.append(inner.root,place(element('div','MUA THỂ LỰC','m8-social-native-heading m8-thew-heading'),40,14,380,30));
      const body=place(element('div',null,'m8-thew-native-body'),36,68,388,186);
      buy=actionButton('Mua 100 thể lực (1 Xu)',()=>this.run(async()=>{await this.client.buyPveStamina();close();}),{className:'primary',disabled:cash<1||thew>32667,testId:'m8-lobby-buy-thew-confirm'});
      const cancel=actionButton('Đóng',close,{testId:'m8-lobby-buy-thew-cancel'});
      const row=element('div',null,'m8-social-actions m8-thew-actions');row.append(buy,cancel);
      body.append(note(`Thể lực hiện tại: ${thew}\nXu vàng hiện có: ${numberText(cash)}\n\nMua thêm 100 thể lực với giá 1 Xu vàng?`),row);
      panel.content.append(body);container=panel.root;
    }else{
      container=element('section',null,'m8-panel m8-thew-dialog');
      container.setAttribute('role','dialog');container.setAttribute('aria-modal','true');
      buy=actionButton('Mua 100 thể lực (1 Xu)',()=>this.run(async()=>{await this.client.buyPveStamina();close();}),{className:'primary',disabled:cash<1||thew>32667,testId:'m8-lobby-buy-thew-confirm'});
      const row=element('div',null,'m8-social-actions');row.append(buy,actionButton('Đóng',close,{testId:'m8-lobby-buy-thew-cancel'}));
      container.append(element('h2','MUA THỂ LỰC'),note(`Thể lực hiện tại: ${thew}\nXu vàng hiện có: ${numberText(cash)}\n\nMua thêm 100 thể lực với giá 1 Xu vàng?`),row);
    }
    shade.append(container);
    shade.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
    this.thewDialogShade=shade;this.stage.append(shade);
    buy.focus?.();
  }
  showSettings() {
    if(this.settingsDialog||!this.loaded||this.state?.phase!=='ready'||this.pveRoomController?.interactionLocked)return;
    const view=this.getBattleView(),inBattle=this.state.play.phase==='scene',focus=document.activeElement;
    if(inBattle)view?.input.releaseAll('settings');
    const surface=createSettingsSurface();
    this.settingsDialog=surface.root;
    this.settingsScope={generation:this.client.generation,accountId:this.state.accountId,phase:this.state.play.phase};
    const close=(restoreFocus=true)=>{
      const current=this.settingsScope;this.settingsScope=null;
      this.settingsController?.dispose();this.settingsController=null;
      surface.dispose();this.settingsDialog=null;this.closeSettings=null;
      if(restoreFocus&&current?.generation===this.client.generation&&this.state?.phase==='ready'){
        if(inBattle&&this.state.play.phase==='scene')view?.input.activate();
        else if(focus?.isConnected)focus.focus({preventScroll:true});
      }
    };
    this.closeSettings=close;
    try{
      this.settingsController=new M81Settings({host:surface.stage,client:this.client,assets:{...this.assets.panels.assets,...this.assets.ui.assets},run:this.run,getBattleView:this.getBattleView,menuAudio:this.menuAudio,onClose:close,onFullscreen:()=>view?.toggleFullscreen()});
      this.settingsController.update(this.state);surface.resize();
      surface.stage.querySelector('button:not(:disabled),input:not(:disabled)')?.focus({preventScroll:true});
    }catch(error){close(false);throw error;}
  }
  snapshot(){return {screen:this.screen,loaded:!!this.loaded,portraitAnimations:this.assets.animations.size,audio:this.menuAudio.snapshot()};}
  dispose(){this.disposeRoomAccess?.(false);this.closeTankLibrary?.();disposeRoomCards(this);this.createNativeFrame?.dispose();this.nativeLobby?.dispose();this.closeSettings?.(false);this.lobbyChat?.disposeChat?.();this.lobbyChat?.remove();this.menuAudio.dispose();this.selectionExtras?.dispose();this.selectionInfo?.dispose();clearInterval(this.clock);this.resizeObserver.disconnect();this.controller?.dispose();this.pvePageController?.dispose();this.pveRoomController?.dispose();this.loadingView?.dispose();this.assets.dispose();}
}
