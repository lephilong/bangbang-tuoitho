import {element,nativeText,numberText,textInput,note} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';
import {at,panelArt,panelAsset,nativeLabel,nativeButton,createCharacterAppearance,characterAsset,decorationAsset,nativeCharacterBonus} from './m84_character.js';
import {normalShopType,renderNormalShopGoods,renderNormalShopRecovery} from './m81345_shop_ui.js';
import {searchText} from './m825_menu_model.js';
import {M824NativeUI} from './m824_native_ui.js';
import {loadDarkShopCatalog} from './m81345_shop_ui.js';
import {openCosmeticPurchase} from './m872_cosmetic_shop_ui.js';

const P='zh_CN/gui_summer/controls/';
export const SHOP_NATIVE_GEOMETRY=Object.freeze({size:[1020,620],avatar:[16,49,210,302],inside:[225,85,776,446],
  cards:[235,139,250,380],wallet:[21,356,204,29],pager:[301,539,616,28]});
const comma=value=>Math.max(0,Number(value)||0).toLocaleString('en-US');

function requestCosmeticShopCatalog(ui){
  if(ui.shopNativeCatalog||ui.shopNativeCatalogPromise||ui.shopNativeLoadError)return;
  const epoch=ui.epoch,generation=ui.client.generation,identity=ui.identity;
  ui.shopNativeCatalogPromise=loadDarkShopCatalog().then(catalog=>{
    if(ui.disposed||ui.epoch!==epoch||ui.client.generation!==generation||ui.identity!==identity)return;
    ui.shopNativeCatalog=catalog;ui.shopNativeLoadError=null;if(ui.section==='shop')ui.render();
  }).catch(error=>{
    if(ui.disposed||ui.epoch!==epoch||ui.client.generation!==generation||ui.identity!==identity)return;
    ui.shopNativeLoadError=error.message;ui.message=error.message||'Chưa tải được danh mục cửa hàng.';ui.messageError=true;if(ui.section==='shop')ui.render();
  })
    .finally(()=>{ui.shopNativeCatalogPromise=null;});
}

function renderCosmeticShopGoods(ui,body,{purchaseState,currencyName}){
  const query=searchText(ui.query),rows=(ui.catalog.cosmetics||[]).filter(row=>row.containerType===ui.shopType
    &&searchText(nativeText(row.name)).includes(query));
  const pages=Math.max(1,Math.ceil(rows.length/3));ui.page=Math.max(0,Math.min(Number(ui.page)||0,pages-1));
  const cards=at(element('div',null,'m84-shop-cards'),235,139,750,380);
  if(!ui.shopNativeCatalog){requestCosmeticShopCatalog(ui);body.append(cards,ui.nativePager('shop',pages,body));renderNormalShopRecovery(ui,body,{shop:true});return;}
  disposeCosmeticCards(ui);
  const visible=rows.slice(ui.page*3,ui.page*3+3),byGoodsId=new Map(visible.map(goods=>[String(goods.goodsId),goods]));
  const renderer=new M824NativeUI(cards,ui.shopNativeCatalog,(id,node)=>{
    const goods=byGoodsId.get(String(node.closest('[data-goods-id]')?.dataset.goodsId));if(!goods)return;
    if(id==='btnTry'){
      ui.shopPreview={...ui.shopPreview,[goods.containerType===4?'avatarId':'decorateId']:goods.itemId};ui.render();return;
    }
    if(id==='btnBuy'){
      const iconName=ui.assets.garage?.items?.[goods.itemId]?.icon,icon=iconName&&ui.assets.get(iconName);
      if(!icon){ui.message='Không tải được biểu tượng gốc của vật phẩm.';ui.messageError=true;ui.render();return;}
      openCosmeticPurchase(ui,goods,icon,()=>purchaseState(ui.snapshot.meta,goods),currencyName);
    }
  },{component:'Canvas',fixed:true});
  ui.shopNativeRenderer=renderer;renderer.root.classList.add('m824-native');
  (ui.shopVisualCleanups||=[]).push(()=>{if(ui.shopNativeRenderer===renderer){ui.shopNativeRenderer=null;renderer.dispose();}});
  for(const [index,goods] of visible.entries()){
    const state=purchaseState(ui.snapshot.meta,goods),name=nativeText(goods.name),asset=goods.containerType===4
      ?characterAsset(ui,goods.itemId):decorationAsset(ui,goods.itemId,'icon');
    const frame=renderer.component('mxml.shop.CharAvatarGoodsFrame',{x:index*250,y:0});
    frame.dataset.goodsId=String(goods.goodsId);frame.dataset.itemId=String(goods.itemId);frame.style.overflow='hidden';renderer.root.append(frame);
    const set=(id,text)=>{const node=frame.querySelector('[data-native-id="'+id+'"]');if(node){node.textContent=String(text??'');node._native.description.properties.text=String(text??'');}return node;};
    set('lblName',name);
    const bonus=nativeCharacterBonus(ui.assets.accountPresentation,{[goods.containerType===4?'avatarId':'decorateId']:goods.itemId},goods.containerType===4?'avatar':'decoration');
    set('lblDesc',bonus||nativeText(goods.description||''));
    const image=frame.querySelector('[data-native-id="imgCharAvatar"]');if(image&&asset){renderer.setImage(image,asset);
      const crop=asset.frame,decor=image.querySelector(':scope>img.native-decor');
      if(crop&&decor){const props=image._native.description.properties,width=Number(props.width)||100,height=Number(props.height)||100,scale=Math.min(width/crop.w,height/crop.h);
        image.style.overflow='hidden';Object.assign(decor.style,{position:'absolute',maxWidth:'none',maxHeight:'none',width:(asset.width*scale)+'px',height:(asset.height*scale)+'px',
          left:((width-crop.w*scale)/2-crop.x*scale)+'px',top:((height-crop.h*scale)/2-crop.y*scale)+'px'});}
    }
    const tryButton=frame.querySelector('[data-native-id="btnTry"]');if(tryButton){tryButton.dataset.testid='shop-try-'+goods.itemId;tryButton.setAttribute('aria-label','Thử '+name);tryButton.disabled=!ui.canMutate();}
    const buy=frame.querySelector('[data-native-id="btnBuy"]');if(buy){buy.dataset.testid=`shop-buy-${goods.itemId}`;buy.setAttribute('aria-label','Mua '+name);
      buy.disabled=state.owned||!state.affordable||!ui.canMutate();buy.title=state.owned?'Đã sở hữu':state.affordable?'Mua '+name:'Chưa đủ '+currencyName(goods.coinType)+'.';}
    for(const id of ['btnPresent','btnRepay','lblPrice3','imgCoinType2','lblPrice2','csvVipLimit']){const node=frame.querySelector('[data-native-id="'+id+'"]');if(node)node.hidden=true;}
    const coin=frame.querySelector('[data-native-id="imgCoinType"]'),price=frame.querySelector('[data-native-id="lblPrice"]');
    if(state.owned){if(coin)coin.hidden=true;set('lblPrice','Đã sở hữu');if(buy)buy.hidden=true;
      if(image){image.dataset.testid=`shop-equip-${goods.itemId}`;
        image.setAttribute('aria-label',state.equipped?'Đang dùng '+name:'Sử dụng '+name);image.title=state.equipped?'Đang dùng':'Sử dụng '+name;
        if(!state.equipped&&ui.canMutate()){
          image.setAttribute('role','button');image.tabIndex=0;
          const equip=()=>ui.perform(()=>ui.client.useCosmetic(goods.containerType,state.item.slotNo),'Đã thay đổi diện mạo.');
          image.addEventListener('click',equip);image.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();equip();}});
        }else {image.tabIndex=-1;image.setAttribute('aria-disabled','true');}
      }
    }else {
      const source=panelAsset(ui,P+`shop/${goods.coinType===1?'money':goods.coinType===3?'coupon':'diamond'}.png`);
      if(coin&&source)renderer.setImage(coin,source);
      set('lblPrice',comma(goods.price));if(price)price.title=`${numberText(goods.price)} ${currencyName(goods.coinType)}`;
    }
    const ribbon=frame.querySelector('[data-native-id="imgGoodStateUp"]');if(ribbon)ribbon.hidden=!(Number(goods.is_new)===1||goods.isNew===true);
    const sale=frame.querySelector('[data-native-id="imgGoodStateDown"]');if(sale)sale.hidden=true;
  }
  renderer.layout();
  body.append(cards,ui.nativePager('shop',pages,body));
  if(!rows.length)body.append(at(note('Không tìm thấy vật phẩm.'),250,160,700,28));
  renderNormalShopRecovery(ui,body,{shop:true});
}

function disposeCosmeticCards(ui){
  if(ui.shopNativeRenderer){ui.shopNativeRenderer.dispose();ui.shopNativeRenderer=null;}
}

export function renderNativeShop(ui,body,{purchaseState,previewAppearance,currencyName}) {
  body.classList.add('m84-shop');body.dataset.nativeFrame='ShopFrame';body.tabIndex=-1;
  const inside=createNativePanel({assets:ui.assets.panels.assets,kind:'box3',state:'DARK_BG',width:776,height:446});
  body.append(at(inside.root,225,85));
  const appearance=previewAppearance(ui.snapshot.meta?.character||{},ui.shopPreview);
  body.append(at(createCharacterAppearance(ui,appearance,{mode:'shop'}),16,49,210,302));
  const mainTabs=[
    ['normal:1','Đề cử','title/nav_recommend_t.png',15],['normal:2','Tank','title/nav_tank_t.png',113],
    ['normal:7','Skin','title/nav_tankskin_t.png',208],[4,'Thời trang','title/nav_clothe_t.png',303],
    [7,'Trang trí','title/nav_individual_t.png',396],['normal:4','Vật phẩm','title/nav_meterial_t.png',490],
    ['normal:5','Nguyên liệu','title/nav_item_t.png',581],['normal:6','Trợ thủ','shop/title_helper_t.png',672],
  ];
  for(const [id,label,word,x] of mainTabs){
    const selected=id===ui.shopType;
    const button=nativeButton(ui,{skin:P+'shop/shop_navItem'+(selected?'Selected':'')+'.png',icon:P+word,
      label,x:224+x,y:55,width:101,height:33,testId:id?`shop-type-${id}`:`shop-native-${x}`,
      disabled:id==null,title:id==null?`${label}: chưa có mặt hàng được mở trên máy chủ`:label,
      className:id==null?'m84-native-unavailable':'',module:'ShopModuleFactory',
      onClick:()=>{ui.shopType=id;ui.page=0;ui.query='';ui.shopSub='all';ui.shopSearchOpen=false;ui.render();ui.loadSection();}});
    button.setAttribute('aria-pressed',String(selected));body.append(button);
  }
  const sub=ui.shopSub||'all';
  for(const [key,label,x,shape,available] of [['all','Toàn bộ',0,'left',true],['sale','SALE',88,'center',false],['gift','Xu Khóa',176,'center',normalShopType(ui.shopType)]]){
    const button=nativeButton(ui,{skin:P+`shop/shop_subnavItem${sub===key?'Selected':''}_${shape}.png`,text:label,
      label,x:240+x,y:101,width:90,height:28,disabled:!available,className:!available?'m84-native-unavailable':'',
      title:key==='all'?'Toàn bộ (nhấn / khi ở Shop để tìm tên)':`${label}: chưa có mặt hàng thuộc nhóm này được mở`,
      testId:`shop-filter-${key}`,module:'ShopModuleFactory',onClick:()=>{ui.shopSub=key;ui.page=0;ui.query='';ui.render();}});
    button.setAttribute('aria-pressed',String(key===sub));if(key==='all')button.setAttribute('aria-keyshortcuts','/');body.append(button);
  }
  const currency=ui.snapshot.meta?.character?.currency||{};
  for(const [index,[key,label,icon]] of [['cash','Xu','money'],['silver','Xu Khóa','coupon'],['golden','Xu Bạc','diamond']].entries()){
    const y=356+index*30;
    body.append(panelArt(ui,P+'public/label200x28.png',21,y),panelArt(ui,P+`shop/${icon}.png`,29,y+2),
      nativeLabel(label,54,y+4,60,24,{align:'center'}),nativeLabel(comma(currency[key]),95,y+4,120,24,{align:'right'}));
  }
  body.append(nativeButton(ui,{skin:P+'public/button_2_orange.png',text:'Nhận Tiếp Tế',label:'Nhận tiếp tế / Nạp',x:44,y:486,width:154,height:36,
    title:'Mở Nhiệm vụ & Tiếp tế hàng ngày để nhận Xu và Xu Bạc',
    onClick:()=>ui.onNavigate?.('quests'),testId:'shop-recharge'}));
  body.append(panelArt(ui,P+'public/window_button_blue_bk.png',57,535),nativeButton(ui,{
    skin:P+'public/button_window_blue.png',icon:P+'shop/word_mypack_t.png',label:'Kho',x:61,y:539,
    testId:'shop-inventory',onClick:()=>ui.setSection('inventory')}));
  if(normalShopType(ui.shopType))renderNormalShopGoods(ui,body);
  else renderCosmeticShopGoods(ui,body,{purchaseState,currencyName});
  const showSearch=()=>ui.host.querySelector('[data-account-field="shop-search"]')?.focus();
  body.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(event.target.tagName)){event.preventDefault();showSearch();}});
  const searchButton=ui.button('Tìm tên vật phẩm',showSearch,{testId:'shop-search-open',className:'m84-screen-reader-action'});
  searchButton.setAttribute('aria-keyshortcuts','/');body.append(searchButton);
  {
    const box=at(element('div',null,'m84-shop-search m825-shop-search'),542,101,328,28);box.setAttribute('role','search');
    const input=textInput(ui.query,{placeholder:'Tìm vật phẩm…',maxLength:80});input.dataset.accountField='shop-search';input.setAttribute('aria-label','Tìm vật phẩm');
    input.addEventListener('input',()=>{ui.query=input.value;ui.page=0;ui.render();});
    const close=()=>{ui.query='';ui.page=0;ui.render();ui.host.querySelector('[data-account-field="shop-search"]')?.focus();};
    box.append(input,ui.button('×',close,{testId:'shop-search-close',title:'Xóa tìm kiếm'}));box.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();event.preventDefault();close();}});body.append(box);
  }
}
