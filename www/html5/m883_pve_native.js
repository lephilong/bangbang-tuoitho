// Unchanged source component trees/art; only account data and local actions are
// supplied here. See docs/M883_PVE_ROOM_SOURCE.md for revision/consumer limits.
import {M824NativeUI} from './m824_native_ui.js';
import {PVE_ROOM_NATIVE_CATALOG} from './m883_pve_room_catalog.js';
import {element,assetImage,nativeText} from './m8_ui_helpers.js';

export const PVE_GUILD_NATIVE_SLOTS=Object.freeze([1,5,6,7,8]);
const q=(native,id)=>native.root.querySelector(`[data-native-id="${id}"]`);
const plainButton=button=>Object.assign(button.style,{position:'absolute',inset:'0',width:'100%',height:'100%',margin:'0',padding:'0',border:'0',borderRadius:'0',background:'transparent',boxShadow:'none'});

export class NativePveTips {
  constructor(host,onVip,{testId='pve-room-vip'}={}){
    this.native=new M824NativeUI(host,PVE_ROOM_NATIVE_CATALOG,()=>{},{component:'RoomTipsFrame',fixed:true});
    this.native.root.classList.add('m824-native');
    // RoomTipsFrame state 1 pairs tip1 with btnBuyVip. The other three source
    // branches are NOT simultaneously visible and do not imply local payments.
    this.native.applyState(this.native.root,'1');
    this.button=q(this.native,'btnBuyVip');this.button.dataset.testid=testId;
    this.button.setAttribute('aria-label','Mở phúc lợi VIP');
    this.button.title='Phúc lợi VIP · chỉ hiển thị quyền lợi và quà đã được máy chủ mở';
    this.button.onclick=()=>{if(!this.button.disabled)onVip?.();};
    this.button.disabled=!onVip;
  }
  setDisabled(disabled){this.button.disabled=disabled;}
  dispose(){this.native.dispose();}
}

/** Icons require ownership, learned/researched levels and an opened native
 * slot. The caller supplies the same eligibility function as its server flow. */
export class NativePveGuildSkills {
  constructor(host,onSelect,{testPrefix='pve-room-guild-'}={}){
    this.host=host;this.onSelect=onSelect;this.testPrefix=testPrefix;this.key='';this.controls=[];
    host.setAttribute('aria-label','Kỹ năng Guild đang trang bị');
    host.dataset.frameGeometry='original-CorpsSkillShortCutFrame';
  }
  update(snapshot,catalog,optionsForSlot,{disabled=false}={}){
    const own=snapshot?.meta?.character?.accountId===snapshot?.accountId;
    const account=own?snapshot.account||{}:{};
    const options=PVE_GUILD_NATIVE_SLOTS.map(slot=>own?optionsForSlot(snapshot,catalog,slot):[]);
    const key=JSON.stringify([snapshot?.accountId,own,account.guild,account.slots,account.slotFlags,
      options.map(rows=>rows.map(row=>[row.nGuildSkillId,row.nLevel,row.icon?.url]))]);
    if(key!==this.key){
      this.key=key;this.native?.dispose();this.controls=[];
      this.native=new M824NativeUI(this.host,PVE_ROOM_NATIVE_CATALOG,()=>{},{component:'CorpsSkillShortCutFrame',fixed:true});
      this.native.root.classList.add('m824-native');
      this.native.applyState(this.native.root,account.guild?'HAS_CORPS':'NO_CORPS',false);
      if(account.guild)for(const[index,slot]of PVE_GUILD_NATIVE_SLOTS.entries()){
        const grid=q(this.native,index===0?'gridMain':`gridDeputy${index-1}`);
        const opened=!!(account.slotFlags&(1<<slot)),saved=account.slots?.[slot];
        const skill=opened&&options[index].find(row=>row.nGuildSkillId===saved?.skillId&&row.nLevel===saved?.level);
        const button=element('button');button.type='button';plainButton(button);
        const title=skill?`${nativeText(skill.name)} · Cấp ${skill.nLevel}`:!opened?'Ô kỹ năng Guild chưa mở':options[index].length?'Chọn kỹ năng Guild đã học':'Chưa có kỹ năng Guild phù hợp đã học';
        button.title=title;button.setAttribute('aria-label',title);button.dataset.testid=this.testPrefix+slot;
        if(skill?.icon){const icon=assetImage(skill.icon,'');Object.assign(icon.style,{width:'50px',height:'50px',pointerEvents:'none'});button.append(icon);}
        const available=opened&&!!options[index].length;
        button.onclick=()=>{if(!button.disabled&&available)this.onSelect?.(slot);};
        this.controls.push({button,available});grid.append(button);
      }
      this.native.layout();
    }
    for(const{button,available}of this.controls)button.disabled=disabled||!available;
  }
  dispose(){this.native?.dispose();this.controls=[];}
}
