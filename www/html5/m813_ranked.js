/* Local ranked matches: server-owned rating, season, history and map selection. */
import {element,actionButton,numberText} from './m8_ui_helpers.js';
import {battleMapName} from './m810_modes.js';
import {rankQueueSeconds} from './m81337_rooms_ui.js';

export function buildRankedPanel(ui,{button,art}){
  const root=element('section',null,'m813-rank-panel');root.dataset.testid='rank-panel';
  const generation=ui.client.generation,account=ui.state.accountId;
  const current=()=>root.isConnected&&generation===ui.client.generation&&account===ui.state.accountId;
  const title=element('h2','Đấu xếp hạng'),season=element('p','Đang đọc mùa giải…','m813-season');
  const card=element('div',null,'m813-rank-card'),badge=element('div',null,'m813-rank-badge'),summary=element('div');
  const rankName=element('h3',''),rating=element('p',''),record=element('p',''),progress=element('progress');
  const goal=element('p',null,'m813-rank-goal');goal.dataset.testid='rank-next-goal';
  progress.hidden=true;progress.setAttribute('aria-label','Tiến độ hạng');summary.append(rankName,rating,progress,goal,record);card.append(badge,summary);
  const description=element('p','Ghép 2 người ở hai phe · Bot bổ sung đủ 5v5 · Bản đồ ngẫu nhiên','m813-rank-description');
  const rule=element('p',null,'m813-rank-rule');rule.dataset.testid='rank-scoring-rules';
  const rules2=element('p',null,'m813-rank-rule');
  const actions=element('div',null,'m813-rank-actions'),history=element('div',null,'m813-rank-history');history.hidden=true;
  const ranking=actionButton('Bảng xếp hạng',async()=>{
    await ui.navigate('leaderboard');
    if(ui.controller?.section==='leaderboard'){ui.controller.rankKind='ranked';ui.controller.rankPage=0;ui.controller.loadSection();}
  },{testId:'rank-open-leaderboard'});
  const historyButton=actionButton('Lịch sử 20 trận',()=>{history.hidden=!history.hidden;card.hidden=!history.hidden;description.hidden=!history.hidden;rule.hidden=!history.hidden;rules2.hidden=!history.hidden;historyButton.textContent=history.hidden?'Lịch sử 20 trận':'Thông tin mùa';}, {testId:'rank-history-toggle'});
  const refresh=actionButton('Làm mới',()=>load(),{testId:'rank-status-refresh'});actions.append(ranking,historyButton,refresh);
  const notice=element('p','Đang tải thông tin xếp hạng…','m813-rank-notice');notice.setAttribute('role','status');
  const header=element('header',null,'m856-rank-header');
  header.append(title,season,notice);
  const details=element('div',null,'m856-rank-details');
  details.append(card,description,rule,rules2,history);
  root.append(header,details,actions);
  const join=button(ui,'button_red_m','Tìm trận rank',()=>startOrCancelRanked(),546,442,{testId:'rank-play'});
  const joinCaption=element('span','Tìm trận rank','m81337-rank-caption');join.append(joinCaption);
  const hint=element('p','Ghép người thật trước; đủ thời gian sẽ tự bổ sung bot.','m813-rank-join-hint m81337-rank-hint');hint.setAttribute('role','status');
  ui.content.append(root,art(ui,'quickplay_bk_4',534,429),join,hint);
  let data=null,receivedAt=0,loading=false,actionPending=false,stale=false,actionError='';
  async function startOrCancelRanked(){
    const queue=ui.state.multiplayer?.queue;
    if(!current()||actionPending||join.disabled||queue?.status==='reserved')return;
    const cancel=!!queue?.active;
    actionError='';actionPending=true;tick();
    try{
      if(cancel)await ui.client.cancelRanked();
      else await ui.client.startRanked();
    }catch(error){
      if(current())actionError=error?.message||(cancel?'Chưa hủy được tìm trận.':'Không gửi được yêu cầu tìm trận.');
    }
    finally{actionPending=false;if(current())tick();}
  }
  function render(){
    if(!data||data.error)return;
    rankName.textContent=data.challenger?'Thách Đấu':data.section.name;
    rating.textContent=`${data.rating.toLocaleString('vi-VN')} điểm · Hạng ${data.rank||'chưa xếp'}`;
    record.textContent=`${data.played} trận: ${data.wins} thắng · ${data.losses} thua · ${data.draws} hòa`;
    const sections=ui.assets.flowPresentation?.sections;
    const next=sections?.[data.section.id+1];
    const hasGoal=!data.challenger&&data.section.type<6&&sections?.[data.section.id]?.score===data.section.threshold
      &&typeof next?.name==='string'&&Number.isFinite(next.score)&&next.score>data.rating;
    progress.hidden=!hasGoal;
    if(hasGoal){
      progress.max=next.score-data.section.threshold;
      progress.value=Math.max(0,data.rating-data.section.threshold);
      goal.textContent=`Còn ${numberText(next.score-data.rating)} điểm lên ${next.name} (${numberText(next.score)} điểm)`;
    }else goal.textContent='';
    const {win,loss,draw,initial,days}=data.rules||{};
    const delta=value=>value>0?`+${numberText(value)}`:numberText(value);
    rule.textContent=[win,loss,draw,initial].every(Number.isFinite)
      ? `Thắng ${delta(win)} · Thua ${delta(loss)} · Hòa ${delta(draw)} · Khởi đầu ${numberText(initial)} điểm. Rời trận rank được tính là thua.`
      : '';
    rules2.textContent=`Khi thiếu người, máy chủ chọn bot theo hạng.${Number.isFinite(days)&&days>0?` Mỗi mùa kéo dài ${numberText(days)} ngày.`:''}`;
    badge.replaceChildren();const icon=ui.assets.get(ui.assets.flowPresentation?.sectionIcons?.[String(data.section.type)]);
    if(icon){const art=ui.assets.menuArt(icon,rankName.textContent,'m813-rank-emblem',{animate:false});badge.append(art);}
    history.replaceChildren();
    if(!data.history.length)history.append(element('p','Chưa có trận hoàn tất.'));
    for(const row of data.history){
      const line=element('article',null,'m813-history-row');line.dataset.matchUuid=row.match_uuid;
      const outcome={win:'Thắng',loss:'Thua',draw:'Hòa'}[row.outcome]||row.outcome;
      const when=new Date(row.ended_at*1000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
      const text=`${outcome}${row.forfeit?' (rời trận)':''} · ${row.ranked?'Rank':'So tài'} · ${battleMapName(row.map_id)}`;
      const points=row.ranked?(row.expired_season?'Mùa đã lưu trữ hết hạn':`${row.delta>=0?'+':''}${row.delta} điểm`):'';
      line.append(element('strong',text),element('span',`${when}${points?' · '+points:''}`));
      const self=row.roster.find(p=>p.account_id===account);if(self)line.title=`K/D/A: ${self.kills}/${self.deaths}/${self.assists}`;
      history.append(line);
    }
  }
  async function load(){
    if(loading)return;loading=true;refresh.disabled=true;
    season.setAttribute('aria-busy','true');season.textContent='Đang tải mùa giải…';notice.hidden=false;notice.textContent='Đang tải thông tin xếp hạng…';
    try{
      const next=await ui.client.publicQuery('crankstatus.php',{char:ui.state.meta.character.charUuid||String(account)});
      if(!current())return;
      if(next?.error)throw new Error(next.error);
      if(!next?.section||!Array.isArray(next.history)||![next.rating,next.server_time,next.season?.ends_at].every(Number.isFinite))
        throw new Error('Máy chủ chưa trả đủ dữ liệu xếp hạng.');
      data=next;receivedAt=Date.now();stale=false;render();
      notice.hidden=true;notice.textContent='';
    }catch(error){
      if(current()){notice.hidden=false;notice.textContent=error?.message||'Không đọc được dữ liệu xếp hạng.';season.textContent='Chưa tải được mùa giải';}
    }finally{
      loading=false;
      if(current()){refresh.disabled=false;season.removeAttribute('aria-busy');tick();}
    }
  }
  function tick(){
    const blocked=ui.state.phase!=='ready'||ui.state.play.phase!=='lobby'||!!ui.state.play.busy;
    const queue=ui.state.multiplayer?.queue;
    // Once the server reserves a match, this action can no longer cancel the
    // queue. Keep the control from issuing a stale rank_cancel while the
    // client is moving into tank selection.
    const reserved=!!queue?.active&&queue.status==='reserved';
    join.disabled=blocked||actionPending||reserved;
    joinCaption.textContent=reserved?'Đã ghép trận':queue?.active?'Hủy tìm trận':'Tìm trận rank';
    join.setAttribute('aria-label',joinCaption.textContent);join.title=joinCaption.textContent;
    hint.setAttribute('aria-busy',String(actionPending||queue?.status==='reserved'));
    hint.textContent=actionPending?(queue?.active?'Đang hủy tìm trận…':'Đang gửi yêu cầu tìm trận…'):actionError||(queue?.active?(queue.status==='reserved'?'Đã ghép trận. Đang vào chọn tank…':
      `Đang tìm đối thủ · còn ${rankQueueSeconds(ui.state)} giây trước khi ghép bot.`):'Ghép người thật trước; đủ thời gian sẽ tự bổ sung bot.');
    hint.classList.toggle('is-error',!!actionError);
    history.setAttribute('aria-label',`Lịch sử ${data?.history.length||0} trận gần đây`);
    if(!current()||!data?.season||loading||!notice.hidden)return;
    const now=data.server_time+(Date.now()-receivedAt)/1000,seconds=Math.max(0,Math.ceil(data.season.ends_at-now));
    const days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60);
    season.textContent=`Mùa ${data.season.id} · Còn ${days} ngày ${hours} giờ ${minutes} phút`;
    if(!seconds&&!stale){stale=true;load();}
  }
  // Load after the complete native hall is attached. No background interval.
  queueMicrotask(()=>{if(current())load();});return {root,tick,load};
}
