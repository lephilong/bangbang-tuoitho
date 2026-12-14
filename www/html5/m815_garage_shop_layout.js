// Presentation only. Catalog contents, prices and transaction rules stay on the server.
export const GARAGE_FRAME=Object.freeze({width:1020,height:656,x:10,y:28});
export function shopPageLayout(rows,tab,page=0){
  const compact=[1,4,5,6].includes(Number(tab)),pageSize=compact?6:3;
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.max(0,Math.min(pages-1,Math.trunc(Number(page)||0)));
  return {compact,pageSize,pages,page,items:rows.slice(page*pageSize,(page+1)*pageSize),
    cells:Array.from({length:pageSize},(_,i)=>({x:i%3*250,y:compact?Math.floor(i/3)*192:0,width:compact?246:250,height:compact?184:380}))};
}
export function garageAttributeRows(base,stats){
  const energy=Number(base?.type)!==1;
  const rows=[['HP','iHp'],['Công',energy?'iEgAtk':'iAttack'],['Xuyên',energy?'iEgCtsis':'iCentesis'],
    ['Giáp VL','iArmor'],['Khiên NL','iEgArmor'],['Di chuyển','iSpeed'],['Tốc độ bắn','fireRate'],['Tầm bắn','nFireRange']];
  return rows.map(([label,key])=>({key,label,value:key==='fireRate'
    ?Number.isFinite(stats?.iFireInterv)&&stats.iFireInterv>0?Math.floor(60000/stats.iFireInterv):null
    :Number.isFinite(stats?.[key])?stats[key]:null}));
}
export function fitShopPortrait(asset,width=228,height=240){
  const scale=Math.min(1,width/Math.max(1,asset?.width||width),height/Math.max(1,asset?.height||height));
  const w=(asset?.width||width)*scale,h=(asset?.height||height)*scale;
  return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}
