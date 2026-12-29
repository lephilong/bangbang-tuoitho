import {element,assetImage,nativeText,numberText,selectInput,note} from './m8_ui_helpers.js';
import {at,panelArt,nativeButton,nativeLabel} from './m84_character.js';
import {createNativePanel} from './m81_native_panel.js';
import {M824NativeUI} from './m824_native_ui.js';
import {canonicalShopIntent,shopItemReference} from './m81345_shop_protocol.js';
import {shopPageLayout} from './m815_garage_shop_layout.js';
import {searchText,shopOfferPayment,shopOfferOwned,shopOfferTank} from './m825_menu_model.js';
import {appendShopTank,openShopTankPreview} from './m825_shop_preview.js';
import {loadPurchaseDialogCatalog,renderPurchaseDialog} from './m872_purchase_dialog.js';

const P='zh_CN/gui_summer/controls/';
const DARK_SHOP_CATALOG_SHA256='e63ca44bb519e4b013fa8d8ed34047ebdf77ba0c97de818a84e12d060d7701f5';
let darkShopCatalogPromise;
export async function loadDarkShopCatalog(){
  if(darkShopCatalogPromise)return darkShopCatalogPromise;
  darkShopCatalogPromise=(async()=>{
    const response=await fetch('./m871_shop_native_ui_catalog.json?v='+DARK_SHOP_CATALOG_SHA256,{cache:'default'});
    if(!response.ok)throw new Error('Không tải được thành phần cửa hàng Bang Bang Dark.');
    const bytes=await response.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==DARK_SHOP_CATALOG_SHA256)throw new Error('Bộ giao diện cửa hàng Dark chưa đồng bộ. Hãy tải lại trang.');
    const catalog=JSON.parse(new TextDecoder().decode(bytes));
    for(const name of ['mxml.shop.ItemGoodsFrame','mxml.shop.TankGoodsFrame','mxml.shop.TankSkinGoodsFrame','mxml.shop.CharAvatarGoodsFrame'])
      if(!catalog.components?.[name])throw new Error('Thiếu thành phần gốc '+name+'.');
    return catalog;
  })().catch(error=>{darkShopCatalogPromise=null;throw error;});
  return darkShopCatalogPromise;
}
export function disposeNormalShopNative(ui){
  ui.shopNativeRenderer?.dispose?.();ui.shopNativeRenderer=null;
  for(const cleanup of ui.shopVisualCleanups||[])cleanup();ui.shopVisualCleanups=[];
}
export const NORMAL_SHOP_TABS=Object.freeze([1,2,4,5,6,7]);
export const normalShopType=value=>typeof value==='string'&&/^normal:(1|2|4|5|6|7)$/.test(value);
export const shopCurrencyName=type=>({1:'Xu',2:'Bạc',3:'Xu Khóa'})[type]||'Tiền';
const shopCurrencyIcon=type=>({1:'money',2:'diamond',3:'coupon'})[type]||'money';
export function normalShopCurrencyAsset(ui,renderer,type){
  const logical=P+'shop/'+shopCurrencyIcon(type)+'.png';
  return ui.assets?.get?.(logical)||renderer.image('rez/'+logical);
}
export function normalShopCardPayment(ui,offer){
  return purchasablePayment(ui,offer)||shopOfferPayment(offer,ui.shopSub);
}
const currencyField=type=>({1:'cash',2:'golden',3:'silver'})[type];
const shopBalance=(ui,payment)=>Number(ui.snapshot.meta?.character?.currency?.[currencyField(payment.coinType)]||0);
function purchasablePayment(ui,offer){
  const preferred=shopOfferPayment(offer,ui.shopSub);
  if(ui.shopSub==='gift')return preferred.coinType===3&&shopBalance(ui,preferred)>=preferred.price?preferred:null;
  return offer.payments.find(payment=>shopBalance(ui,payment)>=payment.price)||null;
}
const whole=(value,min=0,max=0x7fffffff)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const label=value=>typeof value==='string'&&value.length<=10000;
export function validShopIcon(value){
  if(!object(value)||typeof value.url!=='string'||!/^\/(?:html5|rez)\/[A-Za-z0-9_./-]+\.(?:png|webp|jpg|jpeg|gif)$/.test(value.url)
    ||value.url.includes('..')||!whole(value.width,1,16384)||!whole(value.height,1,16384)
    ||typeof value.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(value.sha256))return false;
  const f=value.frame;
  return f===undefined||object(f)&&whole(f.x)&&whole(f.y)&&whole(f.w,1)&&whole(f.h,1)&&f.x+f.w<=value.width&&f.y+f.h<=value.height;
}
export function validateNormalShopCatalog(value){
  if(!object(value)||value.v!==1||!(/^[a-f0-9]{64}$/).test(value.revision)||!Array.isArray(value.tabs)
    ||!Array.isArray(value.offers)||value.offers.length>1000||!object(value.boxes))throw new Error('Danh mục cửa hàng chưa hợp lệ. Hãy làm mới danh mục.');
  const seen=new Set();
  for(const offer of value.offers){
    if(!object(offer)||!whole(offer.goodsId,1,0xffffffff)||seen.has(offer.goodsId)||!whole(offer.itemId,1,0xffffffff)
      ||!NORMAL_SHOP_TABS.includes(offer.tab)||offer.available!==true||!label(offer.name)||!label(offer.description||'')
      ||!validShopIcon(offer.icon)||!Array.isArray(offer.payments)||!offer.payments.length||offer.payments.length>2
      ||offer.payments.some(p=>!object(p)||!['primary','alternate'].includes(p.key)||![1,2,3].includes(p.coinType)
        ||!whole(p.price)||!whole(p.quantity,1))||new Set(offer.payments.map(p=>p.key)).size!==offer.payments.length)
      throw new Error('Có mặt hàng chưa đủ dữ liệu hoặc hình ảnh. Chưa mở giao dịch; hãy làm mới danh mục.');
    seen.add(offer.goodsId);
  }
  for(const [key,box] of Object.entries(value.boxes)){
    if(!object(box)||String(box.itemId)!==key||!label(box.name)||!['random','fixed'].includes(box.mode)
      ||box.mode==='random'&&(box.main_percent!==10||box.material_percent!==90||!Array.isArray(box.main_rewards)||!box.main_rewards.length
        ||!Array.isArray(box.material_rewards)||!box.material_rewards.length)
      ||box.mode==='fixed'&&(!Array.isArray(box.fixed_rewards)||!box.fixed_rewards.length))
      throw new Error('Thông tin hộp quà chưa đầy đủ. Hãy làm mới danh mục.');
  }
  return value;
}
export function normalShopBox(ui,itemId){return ui.cache?.normalShop?.boxes?.[String(itemId)]||null;}
export function normalShopOffer(ui,itemId){return ui.cache?.normalShop?.offers?.find(offer=>offer.itemId===itemId)||null;}
export function canUseNormalShop(ui){
  return !ui.disposed&&!ui.pending&&!ui.snapshot?.normalShop?.pending&&!ui.snapshot?.economy?.pending
    &&ui.snapshot?.phase==='ready'&&ui.snapshot?.play?.phase==='lobby'&&!ui.snapshot?.play?.busy;
}
function canRecover(ui){return !ui.disposed&&!ui.pending&&ui.snapshot?.phase==='ready'&&!ui.snapshot?.play?.busy;}
function blocker(ui){
  if(ui.snapshot?.normalShop?.pending)return 'Giao dịch trước đang chờ kiểm tra kết quả.';
  if(ui.snapshot?.economy?.pending)return 'Kiểm tra giao dịch kho đang chờ trước.';
  return ui.snapshot?.play?.phase!=='lobby'?'Về sảnh để mua hoặc mở vật phẩm.':'Đang chờ máy chủ xác nhận.';
}
export function normalShopIcon(icon,name='',className='',width=160,height=140){
  if(!validShopIcon(icon))return null;
  const box=element('span',null,'m81345-shop-icon '+className),image=assetImage(icon,name);
  Object.assign(box.style,{display:'inline-block',position:'relative',overflow:'hidden',width:`${width}px`,height:`${height}px`,flexShrink:'0'});
  if(icon.frame){
    const f=icon.frame,scale=Math.min(width/f.w,height/f.h);
    Object.assign(image.style,{position:'absolute',maxWidth:'none',maxHeight:'none',width:`${icon.width*scale}px`,height:`${icon.height*scale}px`,
      left:`${(width-f.w*scale)/2-f.x*scale}px`,top:`${(height-f.h*scale)/2-f.y*scale}px`});
    box.dataset.nativeFrame=[f.x,f.y,f.w,f.h].join(',');
  }else Object.assign(image.style,{position:'absolute',left:'0',top:'0',width:'100%',height:'100%',objectFit:'contain'});
  box.append(image);return box;
}
const rewardText=reward=>`${nativeText(reward.name)} ×${numberText(reward.quantity)}`;
export function shopReceiptText(receipt){
  if(!receipt)return 'Đã đồng bộ giao dịch theo máy chủ.';
  const prefix=receipt.outcome==='purchase'?'Đã mua':receipt.outcome==='main'?'Đã mở, nhận phần thưởng chính':receipt.outcome==='material'?'Đã mở, nhận nguyên liệu':'Đã nhận quà';
  return `${prefix}: ${(receipt.rewards||[]).map(rewardText).join(', ')}.`;
}
function rulesText(box){return box?.mode==='random'?`Mỗi lần mở: ${numberText(box.main_percent)}% quà chính · ${numberText(box.material_percent)}% nguyên liệu.`:box?.mode==='fixed'?'Gói quà cố định.':'';}
function maxQuantity(offer){return whole(offer?.maxCount,1,99)?offer.maxCount:1;}
export function shopQuantityState(quantity,payment,balance,canUse=true,maximum=99){
  const valid=whole(quantity,1,maximum),total=valid?payment.price*quantity:0,affordable=valid&&total<=balance;
  return {valid,total,received:valid?payment.quantity*quantity:null,affordable,enabled:!!canUse&&affordable,shortfall:valid?Math.max(0,total-balance):0};
}
function openDialog(ui,values){
  if(ui.disposed)return;
  ui.confirmation={kind:'normal-shop',epoch:ui.epoch,generation:ui.client.generation,identity:ui.identity,
    stage:'choose',busy:false,notice:'',preview:null,returnFocus:document.activeElement?.dataset?.testid,...values};ui.render();
}
export function openNormalShopPurchase(ui,offer){
  if(!canUseNormalShop(ui)||!offer?.available||shopOfferOwned(ui.snapshot.meta,offer)||ui.confirmation||ui.shopPurchaseNativeCatalogPromise)return;
  const payment=purchasablePayment(ui,offer);
  if(!payment)return;
  const token=ui.shopPurchaseOpenToken=(ui.shopPurchaseOpenToken||0)+1,
    epoch=ui.epoch,generation=ui.client.generation,identity=ui.identity,section=ui.section,
    type=ui.shopType,page=ui.page,query=ui.query,sub=ui.shopSub;
  const stillCurrent=()=>!ui.disposed&&ui.shopPurchaseOpenToken===token&&ui.epoch===epoch&&ui.client.generation===generation
    &&ui.identity===identity&&ui.section===section&&section==='shop'&&ui.shopType===type&&ui.page===page&&ui.query===query&&ui.shopSub===sub
    &&!ui.confirmation&&canUseNormalShop(ui);
  const open=()=>{if(stillCurrent())openDialog(ui,{mode:'buy',goods:structuredClone(offer),payment:payment.key,quantity:1});};
  if(ui.shopPurchaseNativeCatalog){open();return;}
  if(ui.shopPurchaseNativeCatalogPromise)return;
  ui.shopPurchaseNativeCatalogPromise=loadPurchaseDialogCatalog().then(catalog=>{
    ui.shopPurchaseNativeCatalog=catalog;ui.shopPurchaseLoadError=null;open();
  }).catch(error=>{
    if(stillCurrent()){ui.shopPurchaseLoadError=error.message;ui.message=error.message;ui.messageError=true;ui.render();}
  }).finally(()=>{ui.shopPurchaseNativeCatalogPromise=null;});
}
export function openNormalShopBox(ui,item,container){
  if(!canUseNormalShop(ui)||!normalShopBox(ui,item.templateId))return;
  openDialog(ui,{mode:'open_box',item:structuredClone(item),container,quantity:1});
}
export function openNormalShopRecovery(ui){
  if(!canRecover(ui))return;
  ui.client.restoreShopPending?.();ui.snapshot=ui.client.snapshot?.()||ui.snapshot;
  openDialog(ui,{mode:'recover'});
}
export function renderNormalShopRecovery(ui,parent,{shop=false}={}){
  if(!ui.snapshot?.normalShop?.pending)return;
  const row=element('div',null,'m81345-shop-recovery');
  row.append(element('span','Giao dịch cửa hàng chưa rõ kết quả.'),ui.button('Kiểm tra kết quả',()=>openNormalShopRecovery(ui),
    {testId:'shop-reconcile-open',disabled:!canRecover(ui)}));
  if(shop)at(row,239,571,746,34);parent.append(row);
}
export function renderNormalShopGoods(ui,body){
  const catalog=ui.cache.normalShop,tab=Number(ui.shopType.split(':')[1]),query=searchText(ui.query);
  const rows=(catalog?.offers||[]).filter(offer=>offer.tab===tab&&searchText(nativeText(offer.name)).includes(query)
    &&(ui.shopSub!=='gift'||offer.payments.some(payment=>payment.coinType===3)));
  const layout=shopPageLayout(rows,tab,ui.page),{pages,compact}=layout;ui.page=layout.page;
  disposeNormalShopNative(ui);
  if(!ui.shopNativeCatalog){
    body.append(at(note(ui.shopNativeLoadError||'Đang tải giao diện gốc cửa hàng Dark…',ui.shopNativeLoadError?'error':''),255,174,700,70));
    if(!ui.shopNativeCatalogPromise){
      ui.shopNativeCatalogPromise=loadDarkShopCatalog().then(value=>{
        if(ui.disposed)return;ui.shopNativeCatalog=value;ui.shopNativeLoadError=null;if(ui.section==='shop')ui.render();
      }).catch(error=>{if(ui.disposed)return;ui.shopNativeLoadError=error.message;if(ui.section==='shop')ui.render();})
        .finally(()=>{ui.shopNativeCatalogPromise=null;});
    }
    body.append(ui.nativePager('shop',pages,body));return;
  }
  const cards=at(element('div',null,'m81345-shop-native-cards'),235,139,750,380);
  cards.dataset.layout=compact?'compact':'portrait';
  const offersById=new Map(layout.items.map(offer=>[String(offer.goodsId),offer]));
  const renderer=new M824NativeUI(cards,ui.shopNativeCatalog,(id,node)=>{
    const offer=offersById.get(String(node.closest('[data-goods-id]')?.dataset.goodsId));if(!offer)return;
    if(id==='btnBuy')openNormalShopPurchase(ui,offer);
    else if(id==='btnTankPreview'||id==='btnTry')openShopTankPreview(ui,offer);
  },{component:'Canvas',fixed:true});
  ui.shopNativeRenderer=renderer;renderer.root.classList.add('m824-native');
  (ui.shopVisualCleanups||= []).push(()=>{if(ui.shopNativeRenderer===renderer){ui.shopNativeRenderer=null;renderer.dispose();}});
  const nativeNode=(frame,id)=>frame.querySelector('[data-native-id="'+id+'"]');
  const bindText=(frame,id,value)=>{const node=nativeNode(frame,id);if(node){node.textContent=String(value??'');node._native.description.properties.text=String(value??'');}return node;};
  const setCurrency=(frame,id,type)=>{const node=nativeNode(frame,id),source=normalShopCurrencyAsset(ui,renderer,type);if(node&&source)renderer.setImage(node,source);return node;};
  const applyOfferIcon=(frame,node,icon)=>{
    if(!node||!validShopIcon(icon))return;
    renderer.setImage(node,icon);
    if(!icon.frame)return;
    const f=icon.frame,w=Number(node._native.description.properties.width)||100,h=Number(node._native.description.properties.height)||100,scale=Math.min(w/f.w,h/f.h);
    node.style.overflow='hidden';
    const image=node.querySelector(':scope>img.native-decor');
    if(image)Object.assign(image.style,{position:'absolute',maxWidth:'none',maxHeight:'none',width:(icon.width*scale)+'px',height:(icon.height*scale)+'px',
      left:((w-f.w*scale)/2-f.x*scale)+'px',top:((h-f.h*scale)/2-f.y*scale)+'px'});
  };
  for(const [index,offer] of layout.items.entries()){
    const cell=layout.cells[index],availablePayment=purchasablePayment(ui,offer),displayPayment=normalShopCardPayment(ui,offer),name=nativeText(offer.name);
    const component=({2:'mxml.shop.TankGoodsFrame',3:'mxml.shop.CharAvatarGoodsFrame',7:'mxml.shop.TankSkinGoodsFrame',9:'mxml.shop.CharAvatarGoodsFrame'})[tab]||'mxml.shop.ItemGoodsFrame';
    const frame=renderer.component(component);frame.dataset.goodsId=String(offer.goodsId);frame.dataset.itemId=String(offer.itemId);
    Object.assign(frame._native.description.properties,{x:cell.x,y:cell.y});frame.style.overflow='hidden';renderer.root.append(frame);
    bindText(frame,'lblItemName',name);bindText(frame,'lblName',name);bindText(frame,'txtDesc',nativeText(offer.description||''));
    // The original Dark Shop renderer hides the second payment pair for every
    // GoodsFrame. Show only the payment the existing purchase action will use.
    bindText(frame,'lblPrice',numberText(displayPayment.price));setCurrency(frame,'imgCoinType',displayPayment.coinType);
    const priceNode=nativeNode(frame,'lblPrice');if(priceNode){priceNode.title=numberText(displayPayment.price)+' '+shopCurrencyName(displayPayment.coinType);priceNode.setAttribute('aria-label',priceNode.title);}
    for(const id of ['lblLeft','lblLimit','btnPresent','btnRepay','imgGoodStateDown','lblAlreadyHave','btnMoreInfo','cvsLevelLimit','cdlbl','cvsArgo','lblCount','btnRent','lblDesc','csvVipLimit','lblPrice3']){
      const node=nativeNode(frame,id);if(node)node.hidden=true;
    }
    for(const id of ['imgCoinType2','lblPrice2']){const node=nativeNode(frame,id);if(node)node.hidden=true;}
    const ribbon=nativeNode(frame,'imgGoodStateUp'),isNew=Number(offer.is_new)===1||offer.isNew===true;
    if(ribbon){ribbon.hidden=!isNew;if(isNew){const source=renderer.image('rez/zh_CN/gui_summer/controls/shop/sign_new_t.png');if(source)renderer.setImage(ribbon,source);}}
    applyOfferIcon(frame,nativeNode(frame,'imgItem')||nativeNode(frame,'imgCharAvatar'),offer.icon);
    const description=nativeNode(frame,'txtDesc');if(description){description.style.whiteSpace='normal';description.style.overflow='hidden';}
    const price=nativeNode(frame,'lblPrice');if(price){price._native.description.properties.height=24;price.style.lineHeight='24px';}
    const tank=shopOfferTank(ui.assets.garage,offer);
    if(tank&&(tab===2||tab===7))appendShopTank(ui,frame,offer,{x:25,y:42,size:200,skills:tab===2,tooltipStage:body});
    const preview=nativeNode(frame,'btnTankPreview')||nativeNode(frame,'btnTry');
    if(preview&&tank){preview.dataset.testid='shop-preview-'+offer.goodsId;preview.setAttribute('aria-label','Xem trước '+name);preview.title='Xem trước '+name;}
    else if(preview)preview.hidden=true;
    const buy=nativeNode(frame,'btnBuy'),owned=shopOfferOwned(ui.snapshot.meta,offer),affordable=!!availablePayment;
    if(buy){buy.dataset.testid='normal-shop-buy-'+offer.goodsId;buy.dataset.sourceTestid='dark-shop-buy-'+offer.goodsId;buy.setAttribute('aria-label','Mua '+name);
      buy.disabled=owned||!canUseNormalShop(ui)||!affordable;buy.title=owned?'Đã sở hữu':!canUseNormalShop(ui)?blocker(ui):affordable?'Mua '+name:'Chưa đủ tiền.';}
    const descriptionNode=nativeNode(frame,'txtDesc');if(descriptionNode)descriptionNode.title=descriptionNode.textContent;
  }
  renderer.layoutNow();
  body.append(cards,ui.nativePager('shop',pages,body));
  if(!rows.length){
    const status=catalog?.queryError||(ui.loading.has('normalShop')?'Đang tải danh mục cửa hàng…':'Chưa có mặt hàng phù hợp trong tab này.');
    body.append(at(note(status,catalog?.queryError?'error':''),255,174,700,70));
  }
  body.append(nativeButton(ui,{skin:P+'public/button_window_blue.png',text:'Làm mới',label:'Làm mới cửa hàng',x:878,y:101,width:100,height:28,
    testId:'normal-shop-refresh',disabled:ui.loading.has('normalShop'),onClick:()=>ui.queryServer('normalShop','capi/normalshopquery.php',{},true)}));
  if(ui.snapshot.play?.phase!=='lobby'&&!ui.snapshot.normalShop?.pending)body.append(at(note('Về sảnh để mua hoặc mở vật phẩm.'),240,575,740,26));
  renderNormalShopRecovery(ui,body,{shop:true});
}
export function appendNormalShopBoxAction(ui,detail,item,container){
  const box=normalShopBox(ui,item.templateId);if(!box)return;
  detail.append(note(rulesText(box)));
  const protectedItem=item.lifeTime!==0||!Number.isInteger(item.extFlag)||(item.extFlag&~17)!==0;
  detail.append(ui.button('Mở 1 '+(box.mode==='random'?'hộp':'gói quà'),()=>openNormalShopBox(ui,item,container),{
    testId:'inventory-open-box',disabled:!canUseNormalShop(ui)||protectedItem,
    title:protectedItem?'Vật phẩm đang khóa, có thời hạn hoặc đang sử dụng.':canUseNormalShop(ui)?'Xem trước phần thưởng rồi xác nhận mở.':blocker(ui)}));
}
function dialogIntent(value){
  return canonicalShopIntent(value.mode==='buy'?{kind:'buy',goods_id:value.goods.goodsId,payment:value.payment,quantity:value.quantity}
    :{kind:'open_box',item:shopItemReference(value.item,value.container)});
}
function currentDialog(ui,value){return !ui.disposed&&ui.confirmation===value&&ui.epoch===value.epoch&&ui.identity===value.identity&&ui.client.generation===value.generation;}
async function runDialog(ui,value,action){
  if(!currentDialog(ui,value)||value.busy||!(action==='status'?canRecover(ui):canUseNormalShop(ui)))return;
  if(action==='preview'&&value.mode==='buy'&&(!whole(value.quantity,1,maxQuantity(value.goods))||!value.goods.payments.some(p=>p.key===value.payment))){
    value.notice='Nhập số lượt mua nguyên từ 1 đến '+numberText(maxQuantity(value.goods))+'.';ui.render();return;
  }
  if(action==='apply'&&!value.preview)return;
  value.busy=true;value.notice=action==='preview'?'Đang kiểm tra giá, số lượng và phần thưởng…':action==='apply'?'Đang chờ máy chủ xác nhận…':'Đang kiểm tra biên nhận đã lưu…';ui.render();
  try{
    const result=action==='preview'?await ui.client.prepareShop(dialogIntent(value)):action==='apply'?await ui.client.applyShop(value.preview):await ui.client.reconcileShop();
    if(!currentDialog(ui,value))return;
    if(!result)throw new Error('Phiên giao dịch đã thay đổi. Hãy mở lại cửa hàng.');
    ui.snapshot=ui.client.snapshot?.()||ui.snapshot;
    if(action==='preview'&&result.status!=='committed'){
      value.preview=result;value.stage='confirm';value.notice='';
      // The original frame has one confirm button for both steps. Require a fresh
      // activation after the quote has been visible long enough to prevent a
      // fast preview double-click or held Enter from crossing into apply.
      value.confirmApplyAfter=performance.now()+500;
    }
    else{
      value.preview=null;value.stage='done';value.notice=result.status==='committed'?shopReceiptText(result.receipt)
        :result.status==='none'?'Không có giao dịch đang chờ.':'Máy chủ xác nhận giao dịch trước chưa thực hiện. Bạn có thể đóng và chọn lại.';
      if(result.pendingClearFailed)value.notice+=' Chưa xóa được mã chờ trên trình duyệt; hãy kiểm tra kết quả trước khi mua tiếp.';
      ui.message=value.notice;ui.messageError=false;
    }
  }catch(error){if(currentDialog(ui,value)){value.preview=null;value.stage='choose';value.notice=error?.message||'Chưa xác nhận được giao dịch.';}}
  finally{if(currentDialog(ui,value)){value.busy=false;ui.snapshot=ui.client.snapshot?.()||ui.snapshot;ui.render();}}
}
function rewardList(rewards,title){
  const section=element('section',null,'m81345-shop-rewards');if(title)section.append(element('strong',title));
  const list=element('ul');for(const reward of rewards||[])list.append(element('li',rewardText(reward)));section.append(list);return section;
}
function boxDetails(parent,box){
  if(!box)return;
  parent.append(note(rulesText(box)));
  if(box.mode==='random'){
    parent.append(rewardList(box.main_rewards,`Phần thưởng chính · ${numberText(box.main_percent)}%`),
      rewardList(box.material_rewards,`Nguyên liệu ngẫu nhiên · ${numberText(box.material_percent)}%`),
      note('Nếu đã sở hữu phần thưởng chính duy nhất, máy chủ sẽ giữ nguyên hộp và báo trước khi mở.'));
  }else parent.append(rewardList(box.fixed_rewards,'Nội dung gói'));
}
export function renderNormalShopConfirmation(ui,value){
  const overlay=element('div',null,'m8-account-modal m81345-shop-overlay');overlay.dataset.testid='normal-shop-dialog';
  const current=()=>currentDialog(ui,value),cancel=()=>{if(!current()||value.busy)return;ui.shopPurchaseOpenToken=(ui.shopPurchaseOpenToken||0)+1;ui.confirmation=null;ui.render();};
  if(value.mode==='buy')return renderPurchaseDialog(ui,value,{cancel,run:action=>runDialog(ui,value,action),
    canUse:()=>canUseNormalShop(ui),maxQuantity:()=>maxQuantity(value.goods),blocker:()=>blocker(ui)});
  const {root,content}=createNativePanel({assets:ui.assets.panels.assets,width:650,height:530,kind:'box1',state:'CONFIRM'});
  root.classList.add('m81345-shop-confirm');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Giao dịch cửa hàng');
  const body=at(element('div',null,'m81345-shop-dialog-body'),28,48,594,412),pending=ui.snapshot.normalShop?.pending;
  const title=value.mode==='buy'?'Mua '+nativeText(value.goods.name):value.mode==='open_box'?'Mở '+nativeText(normalShopBox(ui,value.item.templateId)?.name||'hộp quà'):'Kiểm tra giao dịch';
  body.append(element('h2',title));
  const footer=at(element('div',null,'m81345-shop-dialog-footer'),28,478,594,34);
  const button=(text,handler,id,disabled=false)=>nativeButton(ui,{skin:P+'public/button_window_blue.png',text,label:text,width:170,height:32,
    onClick:()=>{if(current()&&!value.busy)return handler();},testId:id,disabled:disabled||value.busy});
  let primary=null;
  if(pending){
    body.append(note('Giao dịch đã có mã đối soát. Kiểm tra kết quả để đồng bộ với máy chủ.'));
    if(pending.invalid)body.append(note('Không đọc được bản ghi cục bộ. Giữ nguyên dữ liệu trình duyệt để kiểm tra.','error'));
    primary=button('Kiểm tra kết quả',()=>runDialog(ui,value,'status'),'normal-shop-reconcile',!!pending.invalid||!canRecover(ui));
  }else if(value.stage!=='done'&&value.mode!=='recover'){
    const canPreview=canUseNormalShop(ui);
    let refreshQuantity=null,previewButton=null;
    const icon=value.mode==='buy'?value.goods.icon:normalShopOffer(ui,value.item.templateId)?.icon,hero=element('div',null,'m81345-shop-hero');
    if(icon){const image=normalShopIcon(icon,'','',82,82);if(image)hero.append(image);}
    const info=element('div');
    if(value.mode==='buy')info.append(note(nativeText(value.goods.description||'')));
    else info.append(note(`Mở đúng 1 hộp. Hiện có ${numberText(value.item.count)}.`));
    hero.append(info);body.append(hero);
    if(value.mode==='buy'){
      const choices=element('div',null,'m81345-shop-choices'),payment=value.goods.payments.find(p=>p.key===value.payment)||value.goods.payments[0];
      const quantity=element('input');quantity.type='number';quantity.min='1';quantity.max=String(maxQuantity(value.goods));quantity.step='1';quantity.value=String(value.quantity);
      quantity.dataset.accountField='normal-shop-quantity';quantity.dataset.testid='normal-shop-quantity';quantity.setAttribute('aria-label','Số lượt mua');quantity.disabled=value.busy||value.stage==='confirm';
      // Keep the live input mounted; update the summary and preview button in
      // place so multi-digit entry and a click immediately after typing work.
      const balance=shopBalance(ui,payment),coin=shopCurrencyName(payment.coinType);
      const totalNode=element('dd'),balanceNode=element('dd',numberText(balance)+' '+coin),receivedNode=element('dd');
      const summary=element('dl',null,'m81345-shop-summary');
      for(const [caption,node] of [['Tổng thanh toán',totalNode],['Số dư',balanceNode],['Nhận được',receivedNode]]){
        const item=element('div');item.append(element('dt',caption),node);summary.append(item);
      }
      const affordability=note('','error');affordability.hidden=true;
      refreshQuantity=()=>{
        const state=shopQuantityState(value.quantity,payment,balance,canUseNormalShop(ui),maxQuantity(value.goods));
        totalNode.textContent=state.valid?`${numberText(state.total)} ${coin}`:'Nhập số lượt hợp lệ';
        receivedNode.textContent=state.valid?numberText(state.received):'—';
        affordability.hidden=!state.shortfall;affordability.textContent=state.shortfall?`Cần thêm ${numberText(state.shortfall)} ${coin}. Hãy giảm số lượt hoặc đổi cách thanh toán.`:'';
        if(previewButton)previewButton.disabled=value.busy||!state.enabled;
      };
      quantity.addEventListener('input',()=>{if(!current()||value.busy||value.stage==='confirm')return;value.quantity=Number(quantity.value);value.preview=null;refreshQuantity();});
      const quantityLabel=element('label','Số lượt mua ');quantityLabel.append(quantity);
      const paymentSelect=selectInput(value.goods.payments.map(p=>({value:p.key,label:`${numberText(p.price)} ${shopCurrencyName(p.coinType)} / ${numberText(p.quantity)} vật phẩm`})),value.payment,'Cách thanh toán');
      paymentSelect.dataset.testid='normal-shop-payment';paymentSelect.dataset.accountField='normal-shop-payment';paymentSelect.disabled=value.busy||value.stage==='confirm';
      paymentSelect.addEventListener('change',()=>{if(!current()||value.busy||value.stage==='confirm')return;value.payment=paymentSelect.value;value.preview=null;ui.render();});
      choices.append(quantityLabel,paymentSelect);body.append(choices);
      body.append(summary,affordability);
    }
    const details=element('div',null,'m81345-shop-dialog-details'),quote=value.preview?.quote;
    if(quote?.kind==='buy'){
      details.append(note(`Máy chủ xác nhận: ${numberText(quote.total_price)} ${shopCurrencyName(quote.coin_type)}.`),rewardList(quote.rewards,'Nhận sau khi mua'));
      boxDetails(details,normalShopBox(ui,value.goods.boxId||value.goods.itemId));
    }else if(quote?.kind==='open_box')boxDetails(details,quote.box);
    else boxDetails(details,normalShopBox(ui,value.mode==='buy'?value.goods.boxId||value.goods.itemId:value.item.templateId));
    if(value.mode==='buy'&&normalShopBox(ui,value.goods.boxId||value.goods.itemId))details.append(note(value.goods.autoUse?'Nội dung gói được nhận ngay khi mua.':'Sau khi mua, vào Kho để chọn mở.'));
    body.append(details);
    if(value.stage==='confirm'){
      primary=button(value.mode==='buy'?'Xác nhận mua':'Xác nhận mở 1',()=>runDialog(ui,value,'apply'),'normal-shop-confirm',!canUseNormalShop(ui));
      footer.append(button('Chọn lại',()=>{value.stage='choose';value.preview=null;value.notice='';ui.render();},'normal-shop-back'));
    }else{
      primary=button('Xem trước',()=>runDialog(ui,value,'preview'),'normal-shop-preview',!canPreview);
      previewButton=primary;
    }
    refreshQuantity?.();
    if(!canUseNormalShop(ui)&&!value.busy)body.append(note(blocker(ui),'error'));
  }else if(value.mode==='recover'&&value.stage!=='done')body.append(note('Không có giao dịch đang chờ.'));
  if(value.notice){const status=note(value.notice);status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.classList.add('m81345-shop-dialog-status');body.append(status);}
  const close=button(value.stage==='done'?'Đóng':'Hủy',cancel,'normal-shop-cancel');if(primary)footer.append(primary);footer.append(close);
  content.append(body,footer);overlay.append(root);overlay.initialFocus=close;
  overlay.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();cancel();}
    if(event.key==='Enter'&&!event.isComposing&&event.target.dataset.testid==='normal-shop-quantity'&&value.stage==='choose'){
      event.preventDefault();if(!primary?.disabled)primary?.click();
    }
    if(event.key==='Tab'){const nodes=[...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')];
      if(!nodes.length)return;event.preventDefault();const index=nodes.indexOf(document.activeElement);nodes[(index+(event.shiftKey?-1:1)+nodes.length)%nodes.length].focus();}});
  return overlay;
}
