import {element,nativeText} from './m8_ui_helpers.js';
import {at,panelArt,nativeButton,nativeLabel} from './m84_character.js';
import {createNativePanel} from './m81_native_panel.js';
import {garageSkillDisplay,tankDisplayStats} from './m8_garage.js';
import {garageAttributeRows} from './m815_garage_shop_layout.js';
import {bindNativeSkillTooltip} from './m85_tank_ui.js';
import {shopOfferTank,shopOfferOwned} from './m825_menu_model.js';
const P='zh_CN/gui_summer/controls/';
export function clearShopVisuals(ui){for(const cleanup of ui.shopVisualCleanups||[])cleanup();ui.shopVisualCleanups=[];}
export function appendShopTank(ui,parent,offer,{x=25,y=42,size=200,skills=true,tooltipStage=parent}={}){
  const tank=shopOfferTank(ui.assets.garage,offer);if(!tank)return false;
  const portrait=ui.assets.portraitForTank(tank,{size,animate:true});at(portrait,x,y,size,size);portrait.classList.add('m825-shop-tank');parent.append(portrait);ui.shopVisualCleanups.push(()=>portrait.dispose?.());
  if(skills)garageSkillDisplay(ui.assets.garage,tank).forEach((skill,index)=>{if(!skill)return;const icon=panelArt(ui,skill.icon,44+index*56,248,50,50);icon.tabIndex=0;icon.title=nativeText(skill.name);icon.classList.add('m825-shop-skill');icon.dataset.testid='shop-skill-'+index;parent.append(icon);ui.shopVisualCleanups.push(bindNativeSkillTooltip(icon,tooltipStage,skill,ui.assets.tankPresentation?.texts,()=>({width:1020,height:620})));});
  return true;
}
export function openShopTankPreview(ui,offer){ui.shopTankPreview={offer,returnFocus:document.activeElement?.dataset?.testid};ui.render();}
export function renderShopTankPreview(ui,onBuy){
  const value=ui.shopTankPreview,offer=value.offer,tank=shopOfferTank(ui.assets.garage,offer);
  if(!tank){ui.shopTankPreview=null;return null;}
  const overlay=element('div',null,'m8-account-modal m825-preview-overlay');overlay.dataset.testid='shop-tank-preview';
  const close=()=>{ui.shopTankPreview=null;ui.render();ui.host.querySelector(`[data-testid="${value.returnFocus}"]`)?.focus({preventScroll:true});};
  const {root,content}=createNativePanel({assets:ui.assets.panels.assets,kind:'box1',state:'CONFIRM',width:650,height:530});root.classList.add('m825-preview');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Xem trước '+nativeText(offer.name));
  content.append(nativeLabel(nativeText(offer.name),30,50,590,28,{align:'center',size:19}));
  appendShopTank(ui,content,offer,{x:45,y:96,size:240,skills:false});
  const stats=at(element('section',null,'m825-preview-stats'),325,102,278,266);stats.setAttribute('aria-label','Thuộc tính tank cấp 1');
  stats.append(element('strong','Thuộc tính cơ bản · Cấp 1'));
  for(const row of garageAttributeRows(ui.assets.garage.tanks[tank.tankId],tankDisplayStats(ui.assets.garage,tank))){const line=element('div');line.append(element('span',row.label),element('b',row.value===null?'—':String(row.value)));stats.append(line);}content.append(stats);
  const skills=at(element('div',null,'m825-preview-skills'),55,350,230,60);content.append(skills);
  garageSkillDisplay(ui.assets.garage,tank).forEach((skill,index)=>{if(!skill)return;const icon=panelArt(ui,skill.icon,index*70,0,50,50);icon.tabIndex=0;icon.title=nativeText(skill.name);skills.append(icon);ui.shopVisualCleanups.push(bindNativeSkillTooltip(icon,root,skill,ui.assets.tankPresentation?.texts,()=>({width:650,height:530})));});
  const note=at(element('p','Xem trước diện mạo và kỹ năng. Chỉ số cấp 1; thao tác này không mua hoặc thay tank.','m825-preview-note'),35,414,580,44);content.append(note);
  const button=nativeButton(ui,{skin:P+'public/button_window_blue.png',text:'Đóng',x:443,y:477,width:160,height:32,testId:'shop-preview-close',onClick:close});content.append(button);
  if(!shopOfferOwned(ui.snapshot.meta,offer))content.append(nativeButton(ui,{skin:P+'public/button_window_blue.png',text:'Xem giao dịch',x:268,y:477,width:160,height:32,testId:'shop-preview-buy',disabled:!ui.canMutate()||ui.snapshot.play?.phase!=='lobby'||!!ui.snapshot.normalShop?.pending||!!ui.snapshot.play?.busy,onClick:()=>{ui.shopTankPreview=null;onBuy(offer);if(ui.confirmation)ui.confirmation.returnFocus=value.returnFocus;else ui.render();}}));
  overlay.append(root);overlay.initialFocus=button;
  overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}else if(event.key==='Tab'){const nodes=[...root.querySelectorAll('button:not(:disabled),[tabindex="0"]')];if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}});return overlay;
}
