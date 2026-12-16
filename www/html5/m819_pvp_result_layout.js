/* PvpBroadFrame: native list above the chat; rewards and featured tank right. */
export const PVP_RESULT_LAYOUT=Object.freeze({
  width:977,height:618,roster:[16,35,490,360],chat:[25,402,464,150],
  reward:[506,11,460,319],featured:[507,330,460,216],
  exit:[585,563,70,47],back:[715,562,116,47],
});

export function resultTeamRows(own,enemy){
  const rows=[...own.map(player=>({player,own:true})),...enemy.map(player=>({player,own:false}))];
  const height=Math.min(36,360/Math.max(1,rows.length));
  return rows.map((row,index)=>({...row,y:index*height,height}));
}

export function postmatchLayout(width,height,kind='results'){
  const pve=kind==='pve',results=kind==='results';
  const frame={width:pve?1000:results?977:550,height:pve?600:results?618:400};
  const safeWidth=pve?1000:results?977:850,safeHeight=pve?600:results?618:560;
  return {...frame,scale:Math.min(results?1.125:1,Math.max(0,(width-12)/safeWidth),Math.max(0,(height-12)/safeHeight))};
}

export function resultPortraitFit(bounds,width=200,height=164){
  const valid=bounds&&[bounds.left,bounds.top,bounds.width,bounds.height].every(Number.isFinite)&&bounds.width>0&&bounds.height>0;
  const left=valid?Math.min(0,bounds.left):0,top=valid?Math.min(0,bounds.top):0;
  const right=valid?Math.max(200,bounds.left+bounds.width):200,bottom=valid?Math.max(200,bounds.top+bounds.height):200;
  const w=right-left,h=bottom-top,scale=Math.min(1,width/w,height/h);
  return {x:(width-w*scale)/2-left*scale,y:(height-h*scale)/2-top*scale,scale};
}
