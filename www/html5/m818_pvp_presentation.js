/* Native 1000x600 selection coordinates. Loading reserves the original card
 * borders outside its middle canvas when a narrow viewport scales the stage. */
export const SELECTION_LAYOUT=Object.freeze({
  grid:[238,104,526,296],map:[230,438,152,68],mapCover:[222,430],attributes:[392,432],
  confirm:[641,442],leave:[650,501,118,18],chat:[223,521,557,79],
});
export const LOADING_FRAME=Object.freeze({width:1060,height:660,x:30,y:20});
export const chatRoomId=state=>state?.multiplayer?.room?.room_id||state?.play?.room?.roomId||null;
export const selectionRosterTank=person=>({...person,level:person.tankLevel||1});

/** Fit a fixed native movie viewport, never its changing animation frames. */
export function loadingPortraitRect(bounds){
  const valid=bounds&&[bounds.left,bounds.top,bounds.width,bounds.height].every(Number.isFinite)&&bounds.width>0&&bounds.height>0;
  const left=valid?Math.min(0,bounds.left):0,top=valid?Math.min(0,bounds.top):0;
  const right=valid?Math.max(200,bounds.left+bounds.width):200,bottom=valid?Math.max(200,bounds.top+bounds.height):200;
  const width=right-left,height=bottom-top,scale=Math.min(1,200/width,136/height);
  return {x:(200-width*scale)/2-left*scale,y:(136-height*scale)/2-top*scale,scale};
}

export function selectionRosterSlots(roster,accountId){
  const ownCamp=roster.find(person=>person.accountId===accountId)?.camp||1;
  return [ownCamp,3-ownCamp].map(camp=>Array.from({length:5},(_,slot)=>({
    person:roster.filter(person=>person.camp===camp)[slot]||null,
    camp,slot,opponent:camp!==ownCamp,
  })));
}

export function playerLoadingDisplay(flow,accountId){
  const row=flow?.nativeLoads?.[accountId],pct=row?.loaded;
  const value=typeof pct==='number'&&Number.isFinite(pct)&&pct>=0&&pct<=100?pct:null;
  return {value,label:value==null?'…':`${Math.round(value)}%`,width:value==null?0:Math.round(130*value/100)};
}

export function resourceLoadingPercent(load){
  if(['ready','waiting-server'].includes(load?.stage))return 100;
  if(!Number.isFinite(load?.completed)||!Number.isFinite(load?.total)||load.total<=0||load.completed<0)return null;
  return Math.round(Math.max(0,Math.min(1,load.completed/load.total))*100);
}
