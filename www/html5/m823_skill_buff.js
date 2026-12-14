// CTank.addBuffSwf/removeBuffSwf share one AutoCenterLoader per template.
// Additional instances retain that loader; removing the last reference releases
// it. A later ADD creates a new movie even if both packets precede one draw.
// Consume the existing presentation journal without changing combat state.
export function nativeBuffVisualStart(actor,buff,previous=null){
  const history=actor.buffPresentation?.nativeHistory||[];
  const latest=actor.buffPresentation?.nativeSequence??history.at(-1)?.sequence??0;
  const sequence=previous?.nativeSequence??0;
  const first={...previous,at:previous?.at??buff.receivedAt??actor.lastSnapshotAt??0,restarted:false};
  if(previous&&latest===sequence)return first;
  const events=history.filter(event=>event.sequence>sequence&&event.templateId===buff.templateId);
  if(events.length){
    let count=previous?.displayCount;
    const gap=history[0]?.sequence>sequence+1;
    if(count==null||gap){
      // A complete journal starts before any ADD. A bounded/pruned journal
      // carries the received vector at each event: ADD is recorded after its
      // insertion, REMOVE before deletion. Seed only the known prefix count.
      if(!gap&&!previous)count=0;
      else{
        const event=events[0],vector=event.nativeOrderSnapshot;
        count=Array.isArray(vector)?vector.filter(row=>row.templateId===buff.templateId).length
          -(event.operation==='add'?1:0):1;
        count=Math.max(0,count);
      }
    }
    for(const event of events){
      if(event.operation==='remove')count=Math.max(0,count-1);
      else if(event.operation==='add'){
        if(count===0){
          first.at=event.receivedAt;first.generation=event.sequence;
          first.startNormalTick=null;first.restarted=true;
        }
        count++;
      }
    }
    first.displayCount=count;
  }
  first.nativeSequence=latest;
  return first;
}
