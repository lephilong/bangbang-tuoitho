import {M824NativeUI} from './m824_native_ui.js';
import {element,nativeText,numberText} from './m8_ui_helpers.js';
import {loadPurchaseDialogCatalog} from './m872_purchase_dialog.js';

const FRAME='mxml.main.shop.ItemBuyAskFrame';
const COIN={1:'Xu',2:'Xu Bạc',3:'Xu Khóa'};
const byId=(root,id)=>root.querySelector('[data-native-id="'+id+'"]');
const setText=(node,text)=>{if(node){node.textContent=String(text??'');node._native.description.properties.text=String(text??'');}};
function statusLabel(root){
  const node=element('div');node.dataset.nativeId='m872PurchaseStatus';node.setAttribute('role','status');node.setAttribute('aria-live','polite');
  Object.assign(node.style,{position:'absolute',left:'15px',top:'376px',width:'368px',maxHeight:'57px',textAlign:'center',color:'white',font:'bold 13px/19px Tahoma',overflow:'hidden',whiteSpace:'normal'});
  root.append(node);return node;
}

export function openCosmeticPurchase(ui,goods,image,purchaseState,currencyName){
  const initial=purchaseState();
  if(ui.disposed||ui.section!=='shop'||ui.confirmation||ui.shopPurchaseNativeCatalogPromise||!ui.canMutate()
    ||!initial||initial.owned||!initial.affordable||ui.cosmeticPurchaseCatalogPromise)return;
  ui.shopPurchaseOpenToken=(ui.shopPurchaseOpenToken||0)+1;
  const token=ui.shopPurchaseOpenToken,epoch=ui.epoch,generation=ui.client.generation,identity=ui.identity,
    section=ui.section,type=ui.shopType,page=ui.page,query=ui.query,sub=ui.shopSub;
  const current=()=>!ui.disposed&&ui.shopPurchaseOpenToken===token&&ui.epoch===epoch&&ui.client.generation===generation
    &&ui.identity===identity&&ui.section===section&&ui.shopType===type&&ui.page===page&&ui.query===query&&ui.shopSub===sub
    &&!ui.confirmation&&!ui.pending&&ui.canMutate();
  const open=()=>{
    if(!current())return;
    const state=purchaseState();if(!state||state.owned||!state.affordable)return;
    const label=currencyName(goods.coinType),detail=`Sở hữu vĩnh viễn · ${numberText(goods.price)} ${label}. Số dư hiện tại: ${numberText(state.balance)} ${label}.`;
    ui.confirm('Mua '+nativeText(goods.name),detail,()=>ui.client.purchaseCosmetic({...goods,kind:1,count:1}),{
      kind:'shop',goods,image,purchaseState,currencyName,button:'Mua',success:'Đã mua. Vật phẩm đã có trong kho.'});
  };
  if(ui.shopPurchaseNativeCatalog){open();return;}
  ui.cosmeticPurchaseCatalogPromise=loadPurchaseDialogCatalog().then(catalog=>{ui.shopPurchaseNativeCatalog=catalog;open();})
    .catch(error=>{if(current()){ui.message=error?.message||'Không tải được khung mua gốc.';ui.messageError=true;ui.render();}})
    .finally(()=>{ui.cosmeticPurchaseCatalogPromise=null;});
}

export function renderNativeCosmeticPurchaseConfirmation(ui,value){
  const epoch=ui.epoch,identity=ui.identity,generation=ui.client?.generation,goods=value.goods,coin=Number(goods?.coinType),price=Number(goods?.price);
  const current=()=>!ui.disposed&&ui.epoch===epoch&&ui.identity===identity&&ui.client?.generation===generation&&ui.confirmation===value;
  let submitted=false;
  const cancel=()=>{if(current()&&!submitted&&!ui.pending){ui.confirmation=null;ui.render();}};
  const overlay=element('div',null,'m8-account-modal');overlay.style.background='#0004';
  const host=element('div',null,'m872-native-cosmetic-host');Object.assign(host.style,{position:'relative',width:'398px',height:'498px',flex:'0 0 398px'});
  const renderer=new M824NativeUI(host,ui.shopPurchaseNativeCatalog,(id,node)=>{
    if(!current())return;
    if(id==='btnClose'){cancel();return;}
    if(id!=='btnConfirm'||submitted||!eligible())return;
    submitted=true;const confirm=byId(renderer.root,'btnConfirm'),close=byId(renderer.root,'btnClose');
    if(confirm)confirm.disabled=true;if(close)close.disabled=true;
    ui.perform(value.task,value.success);
  },{component:FRAME,fixed:true,controlSkins:{CloseButton:ui.assets?.ui?.assets?.['public.close']}});
  (ui.shopVisualCleanups||=[]).push(()=>renderer.dispose());
  const root=renderer.root;root.classList.add('m824-native');root.dataset.testid='native-cosmetic-purchase-dialog';
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',nativeText(value.title));
  const get=id=>byId(root,id),status=statusLabel(root);
  for(const id of ['btnPresent','imgPresent','chkPresent','cvsFriend','comPresentTips','cvsLevelLimit','imgCurCash','imgCurGift','imgCurGolden','imgCurToken','lblTokenName','lblCostSecondCoin','cimagechecklocal2']){
    const node=get(id);if(node)node.hidden=true;
  }
  const state=()=>value.purchaseState?.();
  function eligible(){const latest=state();return current()&&!submitted&&!ui.pending&&ui.canMutate()
    &&[4,7].includes(goods?.containerType)&&Number.isFinite(price)&&price>=0&&goods.price===price&&goods.coinType===coin
    &&!!latest&&!latest.owned&&latest.affordable;}
  setText(get('lblGoodsName'),nativeText(goods.name));
  const name=get('lblGoodsName');if(name)name.title=nativeText(goods.name);
  const icon=get('imgIcon');if(icon&&value.image){renderer.setImage(icon,value.image);
    const frame=value.image.frame,decor=icon.querySelector(':scope>img.native-decor');
    if(frame&&decor){const props=icon._native.description.properties,width=Number(props.width)||100,height=Number(props.height)||100,scale=Math.min(width/frame.w,height/frame.h);
      icon.style.overflow='hidden';Object.assign(decor.style,{position:'absolute',maxWidth:'none',maxHeight:'none',width:(value.image.width*scale)+'px',height:(value.image.height*scale)+'px',
        left:((width-frame.w*scale)/2-frame.x*scale)+'px',top:((height-frame.h*scale)/2-frame.y*scale)+'px'});}
  }else if(icon)icon.dataset.nativeIconMissing='original-item-icon-unavailable';
  const quantity=get('txtBuyNum');if(quantity){quantity.value='1';quantity.min='1';quantity.max='1';quantity.disabled=true;quantity.setAttribute('aria-label','Số lượng mua: 1');}
  for(const id of ['btnAddNum','btnReduceNum']){const node=get(id);if(node)node.disabled=true;}
  const paymentRows=[['canvas2','label2','lblCostCash','rbtnCostCash'],['canvas1','label1','lblGift','rbtnCostGold'],['canvas0','label0','lblCostSecondCoin',null]];
  for(const [index,[container,label,cost,radioId]] of paymentRows.entries()){
    const visible=index===0,row=get(container),radio=radioId&&get(radioId);if(row)row.hidden=!visible;
    if(radio){radio.hidden=!visible;radio.disabled=true;if(visible)renderer.setSelected(radio,true);}
    if(visible){setText(get(label),COIN[coin]||value.currencyName(coin));setText(get(cost),numberText(price));}
  }
  const button=get('btnConfirm'),close=get('btnClose');
  if(button){button.disabled=!eligible();button.dataset.testid='account-confirm';button.setAttribute('aria-label',value.button||'Mua');}
  if(close){close.dataset.testid='account-confirm-cancel';close.setAttribute('aria-label','Hủy');}
  const latest=state(),label=COIN[coin]||value.currencyName(coin);
  const summary=latest?`Sở hữu vĩnh viễn · ${numberText(price)} ${label}. Số dư hiện tại: ${numberText(latest.balance)} ${label}.`:value.detail||'';
  status.textContent=(value.image?'':'Thiếu biểu tượng gốc. ')+summary;status.title=status.textContent;
  root.addEventListener('keydown',event=>{
    event.stopPropagation();if(event.key==='Escape'){event.preventDefault();cancel();}
    if(event.key==='Tab'){const nodes=[close,button].filter(node=>node&&!node.disabled);if(!nodes.length)return;event.preventDefault();const index=nodes.indexOf(document.activeElement);nodes[(index+(event.shiftKey?-1:1)+nodes.length)%nodes.length].focus();}
  });
  overlay.append(host);overlay.initialFocus=close;return overlay;
}
