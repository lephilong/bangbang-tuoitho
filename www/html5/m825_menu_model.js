export const searchText=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLocaleLowerCase('vi').trim();
export function garageTankList(tanks,catalog,{group='all',query='',sort='native',name=t=>catalog.tanks?.[t.tankId]?.name||''}={}){
  const groups={1:'attack',2:'panzer',3:'assist',4:'panzer',5:'attack',6:'attack'},needle=searchText(query);
  return tanks.filter(t=>{const base=catalog.tanks?.[t.tankId];return (group==='all'||group==='rental'&&t.containerType!==0||groups[base?.classification]===group)&&(!needle||searchText(name(t)+' '+base?.name+' '+t.tankId).includes(needle));})
    .sort((a,b)=>(sort==='level'?Number(b.level||0)-Number(a.level||0)||Number(b.strengthenLevel||0)-Number(a.strengthenLevel||0):0)||(catalog.tanks?.[a.tankId]?.sortValue??0)-(catalog.tanks?.[b.tankId]?.sortValue??0)||a.tankId-b.tankId||String(a.uuid).localeCompare(String(b.uuid)));
}
export function shopOfferPayment(offer,sub){return sub==='gift'?offer.payments.find(p=>p.coinType===3)||offer.payments[0]:offer.payments[0];}
export function shopOfferTank(catalog,offer){
  if(offer.grantKind==='tank')return catalog.tanks?.[offer.itemId]&&!catalog.tanks[offer.itemId].deferred?{tankId:offer.itemId,level:1,containerType:0}:null;
  if(offer.grantKind==='skin'){const skin=catalog.skins?.find(s=>s.itemId===offer.itemId&&s.ready);return skin?{tankId:skin.tankId,externalId:skin.externalId,level:1,containerType:0}:null;}
  return null;
}
export function shopOfferOwned(meta,offer){
  if(offer.grantKind==='tank')return (meta.tanks||[]).some(t=>t.tankId===offer.itemId&&t.containerType===0);
  if(offer.grantKind==='skin')return (meta.containers?.['6']?.items||[]).some(i=>i.templateId===offer.itemId&&i.count>0&&!i.lifeTime);
  return false;
}
