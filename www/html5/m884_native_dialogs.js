import {M824NativeUI} from './m824_native_ui.js';
import {M884_DIALOG_CATALOG} from './m884_dialog_catalog.js';
import {element} from './m8_ui_helpers.js';

export function nativeDialogText(node,value){
  const text=String(value??'');
  if(node.matches('input,textarea'))node.value=text;else node.textContent=text;
  node._native.description.properties.text=text;
}
export function originalDialog(component,width,height,label,assets,onClose){
  const overlay=element('div',null,'m8-account-modal m884-original-dialog');
  Object.assign(overlay.style,{position:'absolute',inset:'0',display:'flex',alignItems:'center',justifyContent:'center',zIndex:'60',background:'#0007'});
  const host=element('div');Object.assign(host.style,{position:'relative',width:width+'px',height:height+'px',flex:`0 0 ${width}px`});overlay.append(host);
  const native=new M824NativeUI(host,M884_DIALOG_CATALOG,()=>{},{fixed:true,component});
  const root=native.root;root.classList.add('m824-native');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',label);
  const q=(id,parent=root)=>parent.querySelector(`[data-native-id="${id}"]`);
  const close=q('btnCancel')||q('btnClose');
  Object.assign(close._native.description.properties,{width:24,height:24});
  native.setImage(close,assets.get('public.close'));close._native.fixedArt=true;
  close.setAttribute('aria-label','Hủy');close.onclick=()=>{if(!close.disabled)onClose();};
  const keydown=event=>{
    event.stopPropagation();
    if(event.key==='Escape'){event.preventDefault();if(!close.disabled)onClose();}
    if(event.key==='Tab'){
      const controls=[...root.querySelectorAll('button,input,select,textarea')].filter(node=>{
        for(let n=node;n&&n!==overlay;n=n.parentElement)if(n.hidden)return false;
        return !node.disabled&&node.getClientRects().length>0;
      });
      if(!controls.length)return;
      const index=controls.indexOf(document.activeElement);event.preventDefault();
      controls[(index+(event.shiftKey?-1:1)+controls.length)%controls.length].focus();
    }
  };
  overlay.addEventListener('keydown',keydown);
  return{overlay,host,root,native,q,close,
    status(y){const node=element('div');Object.assign(node.style,{position:'absolute',left:'25px',top:y+'px',width:(width-50)+'px',height:'25px',font:'11px/12px Tahoma,Arial,sans-serif',color:'#fff0ac',textAlign:'center',overflow:'hidden'});node.setAttribute('role','status');node.setAttribute('aria-live','polite');root.append(node);return node;},
    currency(node,kind){const asset=M884_DIALOG_CATALOG.logicalImagePaths[`zh_cn/gui_summer/controls/shop/${kind==='cash'?'money':'diamond'}.png`];if(asset&&node)native.setImage(node,asset);},
    dispose(){overlay.removeEventListener('keydown',keydown);native.dispose();overlay.remove();}};
}
