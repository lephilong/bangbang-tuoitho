import {renderNativePublicProfile} from './m84_profile.js';
import {renderAccountPaging,ACCOUNT_PAGER_GEOMETRY} from './m81_account_paging.js';
import {createNativePanel} from './m81_native_panel.js';
import {panelArt,characterAsset,nativeButton,nativeServerSeconds} from './m84_character.js';
import {characterProgress} from './m83_chrome.js';
import {nativeMilitaryView} from './m8_account_state.js';
import {militaryRankIcon} from './m81_military.js';
/* Public profile/rank presentation. Source: character_info.py and
 * PlayerInfoView / SummerRankFrame. No private inventory or computed scores. */
import {element,assetImage,actionButton,note,nativeText,numberText,textInput,selectInput} from './m8_ui_helpers.js';
export const PROFILE_STATS=[['totalmatchs','Số trận'],['winmatchs','Thắng'],['winpercent','Tỷ lệ thắng'],
 ['escapeprecent','Tỷ lệ rời trận'],['killerkingmatchs','Vua hạ gục'],['assistkingmatchs','Vua hỗ trợ'],['kda_count','KDA'],['destroyer_count','Công phá']];
export function publicProfileTanks(data){return (data?.char_tank||[]).map(t=>({tankId:t.tank_tplt_id,level:t.level,externalId:t.external_id,haloId:t.halo_id,source:t}));}
export function profileStatRows(data,kind='total'){return PROFILE_STATS.map(([key,label])=>[label,data?.char_tech?.[kind]?.[key]??0]);}
export function publicRankRows(data){return Array.isArray(data?.rank)?data.rank:[];}
function at(node,x,y,w,h){Object.assign(node.style,{position:'absolute',left:`${x}px`,top:`${y}px`});if(w!=null)node.style.width=`${w}px`;if(h!=null)node.style.height=`${h}px`;return node;}
function appearance(data){return {name:data.char_name,level:data.char_level,avatarId:data.char_avatar,decorateId:data.char_decorate};}
function metric(label,value){const node=element('div',null,'m81-profile-metric');node.append(element('span',label),element('strong',numberText(value)));return node;}
export function renderPublicProfile(ui,body){return renderNativePublicProfile(ui,body,publicProfileTanks);}
const RANK_ART='zh_CN/gui_summer/controls/rank/';
const DIAMOND_SECTION_SWF_SOURCE='2c9b4a49584e79937a515607500c046a63a6ecb1b48479211d26017d2a7ea2ae';
const DIAMOND_SECTION_SWF_MOVIE='c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6';
const DIAMOND_SECTION_SWF_STREAM='b06947d0e505d44edda34974142a0b94819557318b7182456a90799247d94f21';
export function nativeLevelStrip(ui,effect) {
 const strip=effect?.levelStrip,frames=Number(strip?.frames),fps=Number(strip?.fps),width=Number(strip?.width),height=Number(strip?.height);
 const manager=ui.assets.menuAnimations;
 if(!strip?.url||!Number.isInteger(frames)||frames<1||!Number.isFinite(fps)||fps<=0||width<=0||height<=0||!manager?.registerExternal)return null;
 const host=element('span',null,'dark-bxh-lightning');host.dataset.nativeLevelEffect=String(strip.logical||effect.logical||'');
 Object.assign(host.style,{position:'absolute',left:'0',top:'0',width:'80px',height:'40px',display:'block',overflow:'visible',pointerEvents:'none',mixBlendMode:strip.blend||'normal'});
 const clip=element('span');Object.assign(clip.style,{position:'absolute',left:`${Number(strip.left)||0}px`,top:`${Number(strip.top)||0}px`,width:`${width}px`,height:`${height}px`,overflow:'hidden'});
 const image=new Image();image.alt='';Object.assign(image.style,{display:'block',width:`${width*frames}px`,height:`${height}px`,maxWidth:'none',maxHeight:'none'});image.src=strip.url;clip.append(image);host.append(clip);
 const animation=image.animate([{transform:'translateX(0)'},{transform:`translateX(${-width*frames}px)`}],{duration:frames*1000/fps,easing:`steps(${frames},end)`,iterations:Infinity});
 animation.pause();animation.currentTime=0;
 const unregister=manager.registerExternal(host,{play:()=>animation.play(),pause:()=>animation.pause(),dispose:()=>animation.cancel()});
 host.dispose=()=>unregister();return host;
}
function rankStrip(ui,strip,type) {
 const frames=Number(strip?.frames),fps=Number(strip?.fps),frameWidth=Number(strip?.width),frameHeight=Number(strip?.height);
 if(!strip?.url||!Number.isInteger(frames)||frames<1||!Number.isFinite(fps)||fps<=0||frameWidth<=0||frameHeight<=0)return null;
 const width=(Number(type)===7?34:28),height=Math.round(width*frameHeight/frameWidth),host=element('span',null,'dark-bxh-medal');
 host.dataset.nativeRankStrip=String(strip.logical||'');
 Object.assign(host.style,{display:'block',flex:'none',overflow:'hidden',width:`${width}px`,height:`${height}px`,alignSelf:'center'});
 const image=new Image();image.alt='';Object.assign(image.style,{display:'block',width:`${width}px`,maxWidth:'none',height:`${100*frames}%`});image.src=strip.url;host.append(image);
 if(frames>1){
  const animation=image.animate([{transform:'translateY(0)'},{transform:'translateY(-100%)'}],{duration:1000*frames/fps,easing:`steps(${frames},end)`,iterations:Infinity});
  animation.pause();animation.currentTime=0;
  const unregister=ui.assets.menuAnimations?.registerExternal(host,{play:()=>animation.play(),pause:()=>animation.pause(),dispose:()=>animation.cancel()});
  if(unregister)host.dispose=()=>unregister();else animation.cancel();
 }
 return host;
}
function rankVip(ui,row,{large=false}={}) {
 const data=characterProgress({vipTime:row.char_vip_time,vipPoints:row.char_vippoint,superVipTime:row.char_super_vip_time},
   ui.assets.chrome||{levels:{},vip:{}},nativeServerSeconds(ui));
 if(!data.vip)return null;
 const path=`zh_CN/gui_summer/controls/vip/${data.superVip?large?'super/SVIP':'super/SV':large?'VIP':'V'}${data.vip}.png`,asset=ui.assets.get(path);
 if(!asset)return null;
 const badge=assetImage(asset,`VIP ${data.vip}`,'dark-rank-vip');badge.title=`VIP ${data.vip}`;
 badge.dataset.vipLevel=String(data.vip);badge.dataset.vipLarge=String(large);
 Object.assign(badge.style,{flex:'none',width:(asset.width||23)+'px',height:(asset.height||15)+'px',objectFit:'contain',verticalAlign:'middle'});
 return badge;
}
function rankVipName(name,badge) {
 const level=Number(badge?.dataset.vipLevel);if(!level)return;
 const tier=level%100,color=tier>=13?'#ff3333':tier>=6?'#ffc000':tier>=3?'#ff48ec':tier>0?'#48ff5e':'#ffffff';
 Object.assign(name.style,{color,fontFamily:'Tahoma, Arial, sans-serif',textShadow:[[-1,0],[1,0],[0,1],[0,-1]].map(([x,y])=>`${x}px ${y}px #000`).join(',')});
}
function rankLevel(ui,level,className='') {
 const host=element('span',null,`m8134-rank-level ${className}`),asset=ui.assets.get(`chrome.charLevel${Number(level)||1}`);
 host.setAttribute('aria-label',`Cấp ${Number(level)||1}`);
 if(asset)host.append(panelArt(ui,asset,0,0,80,40));
 else host.textContent=`Lv.${Number(level)||1}`;
 const value=Number(level)||1,effectIndex=value>=11?Math.min(6,1+Math.floor((value-11)/5)):0;
 const effect=effectIndex&&ui.assets.get(`chrome.charLevelEffect${effectIndex}`),overlay=effect?.levelStrip&&nativeLevelStrip(ui,effect);
 if(overlay)host.append(overlay);
 return host;
}
export function renderLeaderboard(ui,body){
 body.classList.add('m81-leaderboard','m813-character-rank','m8134-character-rank');body.dataset.rankKind=ui.rankKind||'stars';
 const data=ui.cache.leaderboard,rows=publicRankRows(data),ranked=ui.rankKind==='ranked',loading=ui.loading.has('leaderboard');
 body.append(panelArt(ui,RANK_ART+'title_rank_t.png',371,1,null,null,{alt:'Bảng anh hùng'}));
 const selected=rows.find(row=>String(row.char_uuid)===ui.rankSelected)||rows[0];
 const frame=createNativePanel({assets:ui.assets.panels.assets,kind:'box4',width:420,height:336});body.append(at(frame.root,423,134));
 const header=at(element('div',null,'m8134-rank-header'),427,114,411,22);
 const labels=ranked?['rank','playername','section','battlescore']:null;
 if(labels){for(const name of labels){const cell=element('span'),art=panelArt(ui,RANK_ART+'word_'+name+'_t.png',0,0);Object.assign(art.style,{position:'relative',left:'auto',top:'auto'});cell.append(art);header.append(cell);}}
 else for(const label of ['Hạng','Nhân vật','Quân hàm','Sao'])header.append(element('span',label));
 header.setAttribute('aria-hidden','true');body.append(header);
 const list=at(element('div',null,'m8134-rank-list'),427,138,411,320);list.setAttribute('role','list');
 list.setAttribute('aria-label',ranked?'Xếp hạng đấu rank':'Xếp hạng quân hàm');
 if(loading)list.append(note('Đang tải bảng xếp hạng…'));
 else if(data?.queryError)list.append(note(data.queryError,'error'));
 else for(const row of rows){
  const active=row===selected,line=ui.button('',()=>{ui.rankSelected=String(row.char_uuid);ui.render();},
    {className:'m8134-rank-row'+(active?' is-selected':''),testId:'rank-row-'+row.char_oid});
  line.setAttribute('aria-pressed',String(active));
  const order=element('span',String(row.char_rank),'m8134-rank-order');
  if(Number(row.char_rank)>=1&&Number(row.char_rank)<=5){order.textContent='';order.setAttribute('aria-label',`Hạng ${row.char_rank}`);
   order.append(panelArt(ui,`zh_CN/gui_summer/level/rank${String(row.char_rank).padStart(3,'0')}.png`,5,6,40,20));}
  const person=element('span',null,'m8134-rank-person'),name=element('span',row.char_name,'m8134-rank-name');
  name.title=row.char_name;person.append(rankLevel(ui,row.char_level));
  const vip=rankVip(ui,row);person.append(name);rankVipName(name,vip);if(vip)person.append(vip);
  if(row.is_bot){const bot=element('small','Bot','m8134-rank-bot');person.append(bot);}
  const military=ranked?null:nativeMilitaryView(Number(row.char_point||0),ui.catalog).current;
  const medalName=ranked?row.rank_name:nativeText(military?.name||row.military_name),medal=element('span',null,'m8134-rank-medal');
  medal.title=medalName||'';
  const icon=ranked?ui.assets.get(ui.assets.flowPresentation?.sectionIcons?.[String(row.rank_type)]):
    ui.assets.get(militaryRankIcon(military?.rankId));
  const strip=ranked?ui.assets.flowPresentation?.rankStrips?.[String(row.rank_type)]:null,stripArt=strip&&rankStrip(ui,strip,row.rank_type);
  if(stripArt)medal.append(stripArt);
  else if(icon){
   // The SWF bitmap includes transparent overhang outside its logical 200px
   // stage. Scale the native stage (RankPlayerRender uses .14), not the sheet.
   if(icon.renderOffset){
    // The exact rank-5 PNG strip is still missing; only the selected row may
    // play this hash-verified original Flash timeline as a distinct fallback.
    const movie=icon.nativeMovie,nativeDiamondFallback=ranked&&active&&Number(row.rank_type)===5&&
      movie?.sourceSha256===DIAMOND_SECTION_SWF_SOURCE&&movie.sha256===DIAMOND_SECTION_SWF_MOVIE&&
      movie.sourceTagStreamSha256===DIAMOND_SECTION_SWF_STREAM&&movie.renderTagStreamSha256===DIAMOND_SECTION_SWF_STREAM&&
      Array.isArray(movie.scriptTagTypes)&&movie.scriptTagTypes.length===0;
    const holder=element('span',null,'m8134-rank-medal-art'),art=ui.assets.menuArt(icon,medalName||'','',{animate:!!nativeDiamondFallback,nativePriority:nativeDiamondFallback?20:0});
    if(nativeDiamondFallback){art.dataset.rankEffectFallback='original-flash-timeline';art.dataset.nativeSourceSha256=DIAMOND_SECTION_SWF_SOURCE;art.dataset.nativeMovieSha256=DIAMOND_SECTION_SWF_MOVIE;}
    const scale=Math.min(26/icon.width,26/icon.height);
    Object.assign(art.style,{position:'absolute',left:`${(32-icon.width*scale)/2}px`,top:`${(27-icon.height*scale)/2}px`,transform:`scale(${scale})`,transformOrigin:'0 0'});
    holder.append(art);medal.append(holder);
   }else medal.append(assetImage(icon,medalName||'','m8134-rank-medal-art'));
  }
  medal.append(element('span',medalName||'—'));
  line.append(order,person,medal,element('span',numberText(row.char_point),'m8134-rank-points'));
  line.setAttribute('aria-label',`Hạng ${row.char_rank}, ${row.char_name}${row.is_bot?', bot':''}, ${medalName}, ${row.char_point} ${ranked?'điểm':'sao'}`);
  list.append(line);
 }
 if(!rows.length&&!loading&&!data?.queryError)list.append(note('Chưa có dữ liệu xếp hạng.'));body.append(list);
 const preview=at(element('div',null,'m8134-rank-preview'),36,120,388,350);
 preview.append(panelArt(ui,RANK_ART+'halloffame.jpg',0,0,388,350));
 if(selected&&!loading&&!data?.queryError){
  const tank={tankId:selected.char_maintank,level:selected.char_maintank_l,externalId:selected.char_maintank_e,haloId:selected.halo_id};
  const portrait=ui.assets.portraitForTank(tank,{size:200,animate:true,haloBehindBody:true});
  portrait.classList.add('m8134-rank-tank');preview.append(at(portrait,70,122,200,200));
  const avatar=characterAsset(ui,selected.char_avatar);
  if(avatar)preview.append(panelArt(ui,avatar,175,59,180,240,{className:'m8134-rank-avatar',alt:selected.char_name}));
  preview.append(at(rankLevel(ui,selected.char_level,'m8134-rank-preview-level'),3,5,80,40));
  const previewVip=rankVip(ui,selected,{large:true});if(previewVip)preview.append(at(previewVip,319,15));
  preview.title=`${selected.char_name} · ${ui.assets.tankName(tank.tankId)}`;
  preview.append(nativeButton(ui,{skin:RANK_ART+'button_viewplayerinfo_t.png',label:selected.is_bot?'Bot trong trận':'Xem hồ sơ',
    x:297,y:303,disabled:!!selected.is_bot,testId:'rank-profile-'+selected.char_oid,
    onClick:()=>{ui.profileIdentity=String(selected.char_oid);ui.fields.profileIdentity=String(selected.char_oid);delete ui.cache.profile;ui.setSection('profile');}}));
 }
 body.append(preview);
 if(data?.amount!=null)ui.rankPages=Math.max(1,Math.ceil(Number(data.amount)/10));
 ui.accountPagerStates ||= {};ui.accountPagerRoots ||= [];
 const pager=renderAccountPaging({host:body,assets:ui.assets.panels.assets,kind:'rank',page:ui.rankPage||0,pages:ui.rankPages||1,state:ui.accountPagerStates.rank||={},onChange:page=>{
  if(ui.loading.has('leaderboard'))return;ui.rankPage=page;delete ui.cache.leaderboard;ui.loadSection();
 }});
 for(const button of pager.querySelectorAll('button')){if(button.dataset.testid==='rank-page-previous')button.dataset.testid='rank-prev';if(button.dataset.testid==='rank-page-next')button.dataset.testid='rank-next';if(loading)button.disabled=true;}
 ui.accountPagerRoots.push(pager);body.append(at(pager,ACCOUNT_PAGER_GEOMETRY.rank.x,ACCOUNT_PAGER_GEOMETRY.rank.y));
 const mine=ui.cache.ownRank,own=at(element('div',null,'m8134-rank-own'),518,481,180,30);
 own.append(element('span','Hạng của tôi:'),element('strong',mine?.total_rank?numberText(mine.total_rank):'—'));body.append(own);
 body.append(at(note(ranked?`Mùa ${data?.season_id||'—'} · 14 ngày · Thắng +150 điểm`:'Quân hàm · Tổng sao tank vĩnh viễn.'),38,487,465,24));
}
