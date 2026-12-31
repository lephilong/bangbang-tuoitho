import {element,nativeText} from './m8_ui_helpers.js';
import {at,panelArt,panelAsset,nativeButton,nativeLabel,characterAsset,decorationAsset,nativeCharacterBonus,nativeServerSeconds} from './m84_character.js';

const P='zh_CN/gui_summer/controls/';
export const INVENTORY_FIXED_PACK_ART=Object.freeze({"useTitle":{"url":"/html5/assets_m881_pack_useTitle_ce3a2972e8bf.png","width":74,"height":26,"sha256":"ce3a2972e8bf68c51aa1c1def18f3c67b13cf49165d07aa3929e1b6c6b21c902","sourceFile":"E:\\WEMAKE\\BangBang\\official_rez\\zh_CN\\gui_summer\\controls\\tankbarn\\img_item_use_ask_t.png","logical":"zh_CN/gui_summer/controls/tankbarn/img_item_use_ask_t.png"},"input":{"url":"/html5/assets_m881_pack_input_d2096e913cb2.png","width":94,"height":32,"sha256":"d2096e913cb2417de711b1a2088f5b63b28f33644309dc15e91cbc343e825d10","sourceFile":"E:\\WEMAKE\\BangBang\\official_rez\\zh_CN\\gui_summer\\controls\\public\\lbinput_s_bk.png","logical":"zh_CN/gui_summer/controls/public/lbinput_s_bk.png"},"minus":{"url":"/html5/assets_m881_pack_minus_4a8df5e9cbac.png","width":25,"height":25,"sha256":"4a8df5e9cbacb685d7d96b481f5bd9b669749b9bd59e7daa03905052cc70da7c","sourceFile":"E:\\WEMAKE\\BangBang\\official_rez\\zh_CN\\gui_summer\\controls\\public\\button_num_minus.png","logical":"zh_CN/gui_summer/controls/public/button_num_minus.png"},"plus":{"url":"/html5/assets_m881_pack_plus_0bf1568db5ff.png","width":25,"height":25,"sha256":"0bf1568db5ff678026cda5a7e28139741cb53d88fc9f68310d998ff65ab8d856","sourceFile":"E:\\WEMAKE\\BangBang\\official_rez\\zh_CN\\gui_summer\\controls\\public\\button_num_plus.png","logical":"zh_CN/gui_summer/controls/public/button_num_plus.png"},"max":{"url":"/html5/assets_m881_pack_max_583097854dba.png","width":58,"height":26,"sha256":"583097854dba2c6abc3e43f8e4b8bf2960779e9722976ac4ac75647644da6de8","sourceFile":"E:\\WEMAKE\\BangBang\\official_rez\\zh_CN\\gui_summer\\controls\\public\\btn_max_t.png","logical":"zh_CN/gui_summer/controls/public/btn_max_t.png"}});
// Local adapter for the server's reviewed fixed-present consumer. This is a
// deliberately closed set: generic type-20 items must not become usable just
// because the server can display their definition.
const FIXED_PACK_GROUPS=Object.freeze({
  signin:Object.freeze([2000601,2000602,2000603,2000604,2000605,2000606,2000607,2000650,2000651,2000652]),
  bonfire:Object.freeze([2001513,2001515,2001517,2001519]),
});
export const INVENTORY_BUTTON60_ASSET=Object.freeze({url:'/html5/assets_m881_button60.png',width:62,height:32,
  sha256:'8455e521b362f0c28b583fbf7803308c108dbd60f282e39a7fa6729783ffb4b0'});
export function inventoryFixedPackUseButton(ui,{x=0,y=0,width=60,height=32,onClick,disabled=false,label='Xài',title='Xài một gói quà',testId='inventory-fixed-pack-use'}={}) {
  const button=ui.button('',onClick,{disabled,title,testId,className:'m8-native-button m84-native-button m84-art-hit'});
  button.dataset.nativeSkin='true';button.setAttribute('aria-label',title);
  at(button,x,y,width,height);
  button.append(panelArt(ui,INVENTORY_BUTTON60_ASSET,0,0,width,height));
  button.append(nativeLabel(label,0,0,width,height,{size:16,align:'center'}));
  return button;
}
export function inventoryFixedPackActionGeometry(slotIndex,actionCount=2) {
  if(!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>=45||!Number.isInteger(actionCount)||actionCount<1||actionCount>2)
    throw new RangeError('Invalid native bag action slot.');
  const height=actionCount*32+6;
  return {x:285+(slotIndex%9)*57+18,y:113+Math.floor(slotIndex/9)*57-height+16,width:68,height,
    actions:Array.from({length:actionCount},(_,index)=>({x:2,y:1+index*32,width:60,height:32}))};
}
export function inventoryFixedPackGroup(templateId) {
  const id=Number(templateId);
  for(const [group,ids] of Object.entries(FIXED_PACK_GROUPS))if(ids.includes(id))return group;
  return '';
}
export function inventoryFixedPackCurrentItem(items,item) {
  return (items||[]).find(row=>row?.uuid===item?.uuid&&row.slotNo===item?.slotNo&&row.templateId===item?.templateId&&
    Number(row.count)>0&&!!inventoryFixedPackGroup(row.templateId))||null;
}
export function inventoryFixedPackIntent(item,profileId,operationId) {
  if(!item||!inventoryFixedPackGroup(item.templateId)||!Number.isInteger(Number(item.count))||Number(item.count)<1||
     typeof item.uuid!=='string'||!item.uuid||!Number.isInteger(Number(profileId))||Number(profileId)<1||
     typeof operationId!=='string'||!operationId)throw new Error('Gói quà hoặc ô túi đã thay đổi. Hãy chọn lại.');
  return {action:'open_pack',itemId:Number(item.templateId),operationId};
}
export function inventoryFixedPackReceiptMatches(data,payload,profileId) {
  const receipt=data?.receipt,status=data?.status;
  return Number(receipt?.profileId)===Number(profileId)&&receipt?.operationId===payload?.operationId&&
    receipt?.intent?.action==='open_pack'&&Number(receipt?.intent?.itemId)===Number(payload?.itemId)&&
    Number(status?.profileId)===Number(profileId);
}
export const INVENTORY_FIXED_PACK_CONFIRM=Object.freeze({width:354,height:288,quantity:1});
export function inventoryFixedPackStorageKey(profileId) {return `bb-m881-fixed-pack:${Number(profileId)||0}`;}
export function readInventoryFixedPackPending(storage,profileId) {
  try {const value=JSON.parse(storage?.getItem(inventoryFixedPackStorageKey(profileId))||'null');
    return value&&value.profileId===Number(profileId)&&typeof value.operationId==='string'&&inventoryFixedPackGroup(value.itemId)?value:null;
  } catch {return null;}
}
export async function performInventoryFixedPack({item,profileId,fetcher=globalThis.fetch,storage,operationId=globalThis.crypto?.randomUUID?.()}={}) {
  if(storage===undefined)try{storage=globalThis.sessionStorage;}catch{throw new Error('Không truy cập được vùng lưu giao dịch. Cho phép lưu dữ liệu phiên rồi thử lại; yêu cầu chưa được gửi.');}
  const storageKey=inventoryFixedPackStorageKey(profileId),pending=readInventoryFixedPackPending(storage,profileId);
  if(!Number.isInteger(Number(profileId))||Number(profileId)<1)throw new Error('Phiên tài khoản không hợp lệ.');
  if(pending&&item&&Number(pending.itemId)!==Number(item.templateId))throw new Error('Có giao dịch mở gói chưa xác minh. Hãy kiểm tra lại đúng gói.');
  const payload=pending?{action:'open_pack',itemId:Number(pending.itemId),operationId:pending.operationId}
    :inventoryFixedPackIntent(item,profileId,operationId);
  if(typeof fetcher!=='function')throw new Error('Kết nối mở gói chưa sẵn sàng.');
  if(!pending){
    const record=JSON.stringify({profileId:Number(profileId),itemId:payload.itemId,operationId:payload.operationId});
    try{storage?.setItem(storageKey,record);if(storage?.getItem(storageKey)!==record)throw new Error();}
    catch{throw new Error('Không lưu được mã giao dịch an toàn. Cho phép lưu dữ liệu phiên rồi thử lại; yêu cầu chưa được gửi.');}
  }
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(new DOMException('Yêu cầu hết thời gian chờ.','TimeoutError')),15000);
  try {
    const response=await fetcher('/api/netzone-meta/action',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
    let data;try{data=await response.json();}catch{throw new Error('Máy chủ chưa xác nhận kết quả. Hãy bấm Xài lại để kiểm tra đúng giao dịch.');}
    if(!response.ok||data?.success===false){if(response.status===400&&data?.success===false)try{storage?.removeItem(storageKey);}catch{}throw new Error(data?.message||'Máy chủ chưa mở được gói quà.');}
    if(!inventoryFixedPackReceiptMatches(data,payload,profileId))throw new Error('Biên nhận mở gói chưa khớp. Hãy bấm Xài lại để kiểm tra đúng giao dịch.');
    try{storage?.removeItem(storageKey);}catch{}
    return {data,payload};
  } finally {clearTimeout(timeout);}
}
export const COSMETIC_BAG_GEOMETRY=Object.freeze({cards:[279,111,178,166,326],image:[14,45,180,240,.8],pager:[390,441,300,29]});
const timeStarted=item=>(Number(item.extFlag)&4)!==0;
export function nativeCosmeticExpired(item,nowSeconds){return timeStarted(item)&&nowSeconds!=null&&Number(item.lifeTime)<=nowSeconds;}
export function cosmeticBagPage(items,page=0,nowSeconds=null){
  const rows=items.filter(item=>Number(item.count)>0).slice().sort((a,b)=>{
    const expiredA=nativeCosmeticExpired(a,nowSeconds),expiredB=nativeCosmeticExpired(b,nowSeconds);
    if(!((expiredA&&expiredB)||(!expiredA&&!expiredB&&a.lifeTime===0&&b.lifeTime===0))){
      if(a.lifeTime===0)return -1;if(b.lifeTime===0)return 1;
      if(!expiredA)return -1;if(!expiredB)return 1;
    }
    return a.slotNo-b.slotNo;
  });
  const pages=Math.max(1,Math.ceil(rows.length/3));page=Math.max(0,Math.min(Number.isInteger(page)?page:0,pages-1));
  return {page,pages,items:rows.slice(page*3,page*3+3)};
}
export function cosmeticLifetimeText(item,native,nowSeconds){
  if(nativeCosmeticExpired(item,nowSeconds))return native.TIP_9||'';
  if(Number(item.lifeTime)===0)return native.CONTROL_TEXT104||'';
  const days=timeStarted(item)?(nowSeconds==null?null:Math.max(0,Math.ceil((Number(item.lifeTime)-nowSeconds)/86400))):Number(item.lifeTime);
  if(days==null)return '';
  const time=(native.TIME_TEXT10||'@day@').replace('@day@',String(days));
  const result=(native.CONTROL_TEXT30||'@time@').replace('@time@',time);
  return !timeStarted(item)?`${result} ${native.CONTROL_TEXT27||''}`.trim():result;
}

export function renderCosmeticInventory(ui,body,items){
  const now=nativeServerSeconds(ui),view=cosmeticBagPage(items,ui.page,now),containerType=ui.bag,decor=containerType===7;
  const context={epoch:ui.epoch,generation:ui.client.generation};
  ui.page=view.page;const catalog=ui.assets.accountPresentation,native=catalog?.nativeText||{};
  const equippedId=Number(decor?ui.snapshot.meta?.character?.decorateId:ui.snapshot.meta?.character?.avatarId);
  body.dataset.nativeBagPresentation=decor?'CharIndividualProxy':'PlayerVisualizeProxy';
  for(let index=0;index<3;index++){
    const item=view.items[index],card=at(element('article',null,'m84-cosmetic-card'),279+178*index,111,166,326);
    card.append(panelArt(ui,P+'tankbarn/fash_sBK.png'),panelArt(ui,P+'tankbarn/fash_sBK_texture.png',0,20),panelArt(ui,P+'tankbarn/fash_name.png',5,7));
    if(item){
      const row=(decor?catalog?.decorations:catalog?.characters)?.[String(item.templateId)],fallback=ui.cosmetic?.(item.templateId);
      const title=nativeText(row?.name||fallback?.name||ui.itemDefinition(item)?.name||'');
      card.title=title;
      card.append(nativeLabel(title,27,11,113,23,{size:14,align:'center',className:'m84-cosmetic-name'}));
      const asset=decor?decorationAsset(ui,item.templateId,'icon'):characterAsset(ui,item.templateId);
      const equipped=equippedId===Number(item.templateId),expired=nativeCosmeticExpired(item,now);
      const timed=Number(item.lifeTime)!==0,supported=!!fallback;
      const disabled=equipped||expired||timed||!supported||!ui.canMutate();
      const reason=equipped?'Đang dùng':expired?'Đã hết hạn':timed?'Vật phẩm có thời hạn chưa hỗ trợ sử dụng':!supported?'Chưa đủ tài nguyên để sử dụng':`Sử dụng ${title}`;
      const use=()=>ui.useCosmeticItem(containerType,item,context);
      const button=at(ui.button('',use,
        {disabled,testId:`bag-item-${item.templateId}`,className:'m84-art-hit',title:reason}),14,45,180,240);
      button.style.transform='scale(.8)';button.style.transformOrigin='0 0';button.dataset.slotNo=String(item.slotNo);
      button.dataset.nativeAction='inventory-equip';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(equipped));
      if(asset)button.append(panelArt(ui,asset,0,0,180,240,{alt:title}));card.append(button);
      if(equipped)card.append(panelArt(ui,P+'public/tip_fighting.png',122,6));
      const bonus=nativeCharacterBonus(catalog,decor?{decorateId:item.templateId}:{avatarId:item.templateId},decor?'decoration':'avatar');
      if(bonus)card.append(nativeLabel(bonus,0,237,166,24,{size:11,align:'center',color:'#ffb795',className:'m84-character-bonus'}));
      card.append(nativeLabel(cosmeticLifetimeText(item,native,now),0,260,166,40,{size:13,align:'center',className:'m84-cosmetic-time'}));
      if(item.lifeTime!==0||timeStarted(item))card.append(nativeButton(ui,{skin:P+'public/button_4_red.png',icon:P+'tankbarn/title_overtimefee_t.png',label:'Phí duy trì',x:40,y:287,width:81,height:28,disabled:true,title:'Phí duy trì: thao tác này chưa mở trong HTML5'}));
    }
    body.append(card);
  }
  if(!items.some(item=>Number(item.count)>0)){
    const empty=nativeLabel(decor?'Chưa có trang trí trong túi.':'Chưa có thời trang trong túi.',293,208,488,28,{size:16,align:'center'});
    empty.dataset.testid='inventory-cosmetic-empty';body.append(empty);
    body.append(nativeButton(ui,{skin:P+'public/button_3_green.png',text:'Vào Shop',label:decor?'Chọn trang trí trong Shop':'Chọn thời trang trong Shop',
      x:490,y:252,width:100,height:33,testId:'inventory-cosmetic-shop',onClick:()=>{ui.shopType=containerType;ui.setSection('shop');}}));
  }
  const pager=at(element('nav',null,'m84-cosmetic-pager'),390,decor?441:453,300,29);pager.setAttribute('aria-label','Trang vật phẩm');
  pager.append(panelArt(ui,P+'public/pager_bk.png',107,-2,86,33),nativeLabel(`${view.page+1}/${view.pages}`,121.5,3,57,24,{size:15,align:'center'}));
  for(const [key,center,target] of [['first',-100,0],['previous',-60,view.page-1],['next',60,view.page+1],['last',100,view.pages-1]]){
    const logical=P+`public/btn_s2_${key==='previous'?'prev':key}.png`,asset=panelAsset(ui,logical),width=asset?.width||(key==='first'||key==='last'?46:33),height=asset?.height||29;
    pager.append(nativeButton(ui,{skin:logical,label:{first:'Trang đầu',previous:'Trang trước',next:'Trang sau',last:'Trang cuối'}[key],
      x:150+center-width/2,y:(29-height)/2,width,height,disabled:target<0||target>=view.pages||target===view.page,
      testId:`bag-page-${key}`,onClick:()=>{ui.page=target;ui.render();}}));
  }
  body.append(pager);
  if(decor)body.append(nativeButton(ui,{skin:P+'public/button_3_blue.png',icon:P+'title/title_roolback_t.png',label:'Bỏ phông nền',
    x:490,y:476,width:100,height:33,testId:'inventory-unequip-background',disabled:!equippedId||!ui.canMutate(),
    onClick:()=>ui.perform(()=>ui.client.useCosmetic(7,-1),'Đã bỏ phông nền.')}));
}
