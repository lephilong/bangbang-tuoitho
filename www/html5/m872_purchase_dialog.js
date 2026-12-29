import {M824NativeUI} from './m824_native_ui.js';
import {element,nativeText,numberText} from './m8_ui_helpers.js';

const CATALOG_SHA256='8ef30c66525d636ec3148e60f9f9333162615f2c6bc22da564207645aca8e64b';
const FRAME='mxml.main.shop.ItemBuyAskFrame';
let catalogPromise;

export function loadPurchaseDialogCatalog(){
  if(catalogPromise)return catalogPromise;
  catalogPromise=(async()=>{
    const response=await fetch('./m872_purchase_ui_catalog.json?v='+CATALOG_SHA256,{cache:'default'});
    if(!response.ok)throw new Error('Không tải được khung mua hàng gốc.');
    const bytes=await response.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==CATALOG_SHA256)throw new Error('Khung mua hàng Dark chưa đồng bộ. Hãy tải lại trang.');
    const catalog=JSON.parse(new TextDecoder().decode(bytes));
    if(!catalog.components?.[FRAME]||catalog.components[FRAME].sha256!=='13159df422fd69a5d300b4c5f023ca3c2c358ff43f7a136f93e16a1875bea608')
      throw new Error('Khung mua hàng gốc chưa đầy đủ.');
    for(const [key,image] of Object.entries(catalog.bitmaps||{}))if(!image?.url)delete catalog.bitmaps[key];
    for(const [key,image] of Object.entries(catalog.logicalImagePaths||{}))if(!image?.url)delete catalog.logicalImagePaths[key];
    catalog.logicalImages=(catalog.logicalImages||[]).filter(key=>catalog.logicalImagePaths[key]?.url);
    return catalog;
  })().catch(error=>{catalogPromise=null;throw error;});
  return catalogPromise;
}

const byId=(root,id)=>root.querySelector('[data-native-id="'+id+'"]');
function setText(node,text){if(!node)return;node.textContent=String(text??'');node._native.description.properties.text=String(text??'');}
function currencyName(type){return ({1:'Xu',2:'Xu Bạc',3:'Xu Khóa'})[type]||'Tiền';}
function currencyRow(index){return [
  {container:'canvas2',name:'label2',cost:'lblCostCash'},
  {container:'canvas1',name:'label1',cost:'lblGift'},
  {container:'canvas0',name:'label0',cost:'lblCostSecondCoin'},
][index];}
function rewardLine(quote){
  const rewards=quote?.rewards||[];
  return rewards.map(reward=>`${nativeText(reward.name)} ×${numberText(reward.quantity)}`).join(' · ');
}
function sourceStatusLabel(root){
  let label=byId(root,'m872PurchaseStatus');
  if(label)return label;
  label=element('div');label.dataset.nativeId='m872PurchaseStatus';label.dataset.testid='normal-shop-dialog-status';
  label.setAttribute('role','status');label.setAttribute('aria-live','polite');
  Object.assign(label.style,{position:'absolute',left:'15px',top:'376px',width:'368px',maxHeight:'57px',textAlign:'center',color:'white',font:'bold 13px/19px Tahoma',overflow:'hidden',whiteSpace:'normal'});
  root.append(label);return label;
}

export function renderPurchaseDialog(ui,value,{cancel,run,canUse,maxQuantity,blocker}){
  const overlay=element('div',null,'m8-account-modal m81345-shop-overlay');overlay.dataset.testid='normal-shop-dialog';
  overlay.style.background='#0004';
  const host=element('div',null,'m872-native-purchase-host');
  // The enclosing 1020×620 account stage already applies Dark's responsive
  // stage scale; the detached source dialog inherits that scale exactly once.
  Object.assign(host.style,{position:'relative',width:'398px',height:'498px',flex:'0 0 398px'});
  const catalog=ui.shopPurchaseNativeCatalog;
  const renderer=new M824NativeUI(host,catalog,(id,node)=>{
    if(!current())return;
    if(id==='btnClose'){if(!value.busy)cancel();return;}
    if(value.busy||value.stage==='done'&&!ui.snapshot.normalShop?.pending)return;
    if(id==='btnAddNum'||id==='btnReduceNum'){
      if(!canUse())return;
      const input=byId(renderer.root,'txtBuyNum'),direction=id==='btnAddNum'?1:-1;
      const next=Math.max(1,Math.min(maximum(),(Number(value.quantity)||1)+direction));
      if(next!==value.quantity){value.quantity=next;value.preview=null;value.stage='choose';value.notice='';update();}
      return;
    }
    if(id==='rbtnCostCash'||id==='rbtnCostGold'){
      const index=id==='rbtnCostCash'?0:1,payment=paymentSlots()[index];
      if(canUse()&&payment&&payment.key!==value.payment){value.payment=payment.key;value.preview=null;value.stage='choose';value.notice='';update();}
      return;
    }
    if(id==='btnConfirm'){
      const action=ui.snapshot.normalShop?.pending?'status':value.stage==='confirm'?'apply':'preview';
      const detail=value.confirmActivationDetail||0,key=value.confirmActivationKey||'';
      value.confirmActivationDetail=0;value.confirmActivationKey='';
      if(action==='apply'&&(performance.now()<(value.confirmApplyAfter||Infinity)||!(detail===1||key))){
        status.textContent='Xem lại báo giá rồi xác nhận bằng thao tác mới.';status.title=status.textContent;return;
      }
      run(action);
    }
  },{component:FRAME,fixed:true,controlSkins:{CloseButton:ui.assets?.ui?.assets?.['public.close']}});
  ui.shopPurchaseRenderer=renderer;
  (ui.shopVisualCleanups||=[]).push(()=>{if(ui.shopPurchaseRenderer===renderer){ui.shopPurchaseRenderer=null;renderer.dispose();}});
  const root=renderer.root;root.classList.add('m824-native');root.dataset.testid='normal-shop-native-frame';
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Mua '+nativeText(value.goods.name));
  const get=id=>byId(root,id),maximum=()=>maxQuantity();
  for(const id of ['btnPresent','imgPresent','chkPresent','cvsFriend','comPresentTips','cvsLevelLimit','imgCurCash','imgCurGift','imgCurGolden','imgCurToken','lblTokenName','lblCostSecondCoin','cimagechecklocal2']){
    const node=get(id);if(node)node.hidden=true;
  }
  const current=()=>!ui.disposed&&ui.confirmation===value&&ui.epoch===value.epoch&&ui.identity===value.identity&&ui.client.generation===value.generation;
  const quantity=get('txtBuyNum'),status=sourceStatusLabel(root),payment=()=>value.goods.payments.find(p=>p.key===value.payment)||value.goods.payments[0];
  function paymentSlots(){
    const primary=value.goods.payments.find(p=>p.key==='primary'),alternate=value.goods.payments.find(p=>p.key==='alternate');
    return [primary||(!alternate?value.goods.payments[0]:null),alternate||(!primary&&value.goods.payments.length>1?value.goods.payments[1]:null)];
  }
  const cancelEvent=()=>{if(current()&&!value.busy)cancel();};
  const update=()=>{
    const usable=canUse(),pending=ui.snapshot.normalShop?.pending,chosen=payment(),qty=Number(value.quantity),valid=Number.isSafeInteger(qty)&&qty>=1&&qty<=maximum();
    const affordable=valid&&Number(chosen.price)*qty<=Number(ui.snapshot.meta?.character?.currency?.[{1:'cash',2:'golden',3:'silver'}[chosen.coinType]]||0);
    const quote=value.preview?.quote,items=quote?rewardLine(quote):'';
    const product=nativeText(value.goods.name);
    const summary=quote?`${numberText(quote.total_price)} ${currencyName(quote.coin_type)}${items?' · Nhận: '+items:''}`:'';
    const stateText=value.busy?value.notice:value.notice||summary||(!usable?blocker():!valid?'Chọn số lượng hợp lệ.':!affordable?'Chưa đủ tiền.':'');
    setText(get('lblGoodsName'),product);
    get('lblGoodsName')?.setAttribute('aria-label',product+(summary?' · '+summary:''));
    quantity.value=String(value.quantity);quantity.min='1';quantity.max=String(maximum());quantity.step='1';
    quantity.dataset.testid='normal-shop-quantity';quantity.dataset.accountField='normal-shop-quantity';quantity.setAttribute('aria-label','Số lượng mua');
    quantity.disabled=value.busy||!usable||value.stage==='done'||!!pending;
    for(const [index,id] of ['rbtnCostCash','rbtnCostGold'].entries()){
      const radio=get(id),row=currencyRow(index),p=paymentSlots()[index],data=radio?._native.description.properties;
      if(!radio||!row)continue;
      const visible=!!p;radio.hidden=!visible;
      const cost=get(row.cost),name=get(row.name),container=get(row.container);
      if(container)container.hidden=!visible;
      if(visible){
        if(data){data.y=1+30*index;data.x=4;}
        radio.disabled=value.busy||!usable||value.stage==='done'||!!pending;renderer.setSelected(radio,p.key===value.payment);
        radio.dataset.testid='normal-shop-payment';radio.dataset.accountField='normal-shop-payment';radio.dataset.paymentKey=p.key;
        radio.setAttribute('aria-label',currencyName(p.coinType));
        setText(name,currencyName(p.coinType));setText(cost,numberText(p.price*qty));
        cost.title=`${numberText(p.price*qty)} ${currencyName(p.coinType)}`;
      }
    }
    const third=currencyRow(2);if(get(third.container))get(third.container).hidden=true;
    const image=get('imgIcon');if(image&&!image.dataset.shopIcon){
      renderer.setImage(image,value.goods.icon);image.dataset.shopIcon='true';
      const frame=value.goods.icon?.frame,decor=image.querySelector(':scope>img.native-decor');
      if(frame&&decor){const props=image._native.description.properties,width=Number(props.width)||100,height=Number(props.height)||100,
          scale=Math.min(width/frame.w,height/frame.h);
        image.style.overflow='hidden';Object.assign(decor.style,{position:'absolute',maxWidth:'none',maxHeight:'none',width:(value.goods.icon.width*scale)+'px',height:(value.goods.icon.height*scale)+'px',
          left:((width-frame.w*scale)/2-frame.x*scale)+'px',top:((height-frame.h*scale)/2-frame.y*scale)+'px'});}
    }
    const confirm=get('btnConfirm'),canAction=usable&&valid&&affordable&&!!chosen,
      canReconcile=!ui.disposed&&!ui.pending&&ui.snapshot?.phase==='ready'&&!ui.snapshot?.play?.busy;
    if(confirm){confirm.disabled=value.busy||pending?!!(value.busy||pending.invalid||!canReconcile):value.stage==='done'||!canAction;
      confirm.dataset.testid=pending?'normal-shop-reconcile':value.stage==='confirm'?'normal-shop-confirm':'normal-shop-preview';
      confirm.setAttribute('aria-label',pending?'Kiểm tra kết quả':value.stage==='confirm'?'Xác nhận mua':'Xem trước giao dịch');
      confirm.title=pending?'Đồng bộ kết quả giao dịch đang chờ':value.stage==='confirm'?'Xác nhận mua theo báo giá máy chủ':'Xem trước giá và phần thưởng';}
    const close=get('btnClose');if(close){close.disabled=value.busy;close.dataset.testid='normal-shop-cancel';close.setAttribute('aria-label',value.stage==='done'?'Đóng':'Hủy');}
    status.textContent=stateText;status.title=summary||stateText;status.setAttribute('aria-live','polite');
  };
  const captureClick=event=>{
    const button=event.target?.closest?.('button');if(button===get('btnConfirm'))value.confirmActivationDetail=Number(event.detail)||0;
  };
  root.addEventListener('click',captureClick,true);
  const releaseKey=event=>{if(event.key==='Enter'||event.key===' '){value.confirmKeyHeld=false;setTimeout(()=>{if(!value.confirmKeyHeld)value.confirmActivationKey='';},0);}};
  document.addEventListener('keyup',releaseKey,true);
  (ui.shopVisualCleanups||=[]).push(()=>{document.removeEventListener('keyup',releaseKey,true);root.removeEventListener('click',captureClick,true);});
  quantity.addEventListener('input',()=>{if(!current()||value.busy||!canUse()||value.stage==='done'||ui.snapshot.normalShop?.pending)return;const n=Number(quantity.value);if(n!==value.quantity){value.quantity=n;value.preview=null;value.stage='choose';value.notice='';}update();});
  root.addEventListener('keydown',event=>{
    event.stopPropagation();
    if((event.key==='Enter'||event.key===' ')&&(event.target===get('btnConfirm')||event.target===quantity)){
      if(event.repeat){event.preventDefault();return;}
      value.confirmActivationKey=event.key;value.confirmKeyHeld=true;
    }
    if(event.key==='Escape'){event.preventDefault();cancelEvent();}
    if(event.key==='Enter'&&event.target===quantity){event.preventDefault();const button=get('btnConfirm');if(button&&!button.disabled)button.click();}
    if(event.key==='Tab'){
      const nodes=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled)')]
        .filter(node=>!node.hidden&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden'&&getComputedStyle(node).display!=='none');
      if(!nodes.length)return;event.preventDefault();const index=nodes.indexOf(document.activeElement);nodes[(index+(event.shiftKey?-1:1)+nodes.length)%nodes.length].focus();
    }
  });
  update();overlay.append(host);overlay.initialFocus=get('txtBuyNum');return overlay;
}
