// Script-free original buff movies audited in M844. Atlas pixels retain their
// authored masks, filters and color transforms; only playback cadence changes.
// Calls come from CTank/AINpcObject/NpcObject AutoCenterLoader, not EffectLayer.
import {nativeHaloSample} from './m83_battle_halo.js';
import {NATIVE_EFFECT_TICK_MS} from './m83_effect_timeline.js';

const ROOT_MOVIES=new Map([
  ['47c06f1774b4e90ffd1803eb67a178d2f6e964825f270a8c56787524fd1e2d8a',25], // buff_addblood.swf
  ['c4ead59099093ab6613daa1c9b7c493258317c8f3f8d983da9ce3c1d04ded308',170], // repair_cooldown.swf
  ['ce97c86ca665bfd68f70ad76679586b3a9249e7ff0ff0c93764cfb4fb168bfbd',11], // up_firespeed.swf
  ['ec7614714366642c71d703cfcf3f03d58dc42d62e6bbc9e05a2255d97e066afe',36], // slow01.swf
  ['3de73ee713d7776f0396512bd9ca0648ed9427994c813c514bb822faf3c1c2ab',24], // buff_gangtie02.swf
  ['1316143795f2f7c86b7a6bb753b46c3c3707765ef3c4d8273dc4e1257ec9f6b8',10], // buff_gangtie03.swf
  ['863cf34641756e051898181ce35032fc77369e6531061489fc8a40d42171f08a',15], // slow.swf
  ['9756dd89911f516dc5526919dd10fcd3f06bf4293a6358a3454be1ffedb7e49f',24], // buff_gangtie01.swf
  ['93ecb0fa15442b8728da1b5ebef85b95239ade845f54bf48389e423239b508bb',19], // xianxing.swf
  ['9c6a28b0f97b75ef5a19d933a0401b7645856fdebe41212dcd97ac1578bd50fb',1], // buff_shuren_k05.swf
  ['a504687bc6778b3118d3d482e8999d58bbb0b46237e14e5e166c9441535342f5',12], // buff_speed.swf
  ['f16bdb3e1cc07df7da0e34f6890e726627b014a5cbed305a29cbd1b34efb5ebd',25], // buff_chenmo.swf
  ['680020f4009c7ba9e2f6caeb74e3cf65a9480d9b3b4645ea7c064def34bb705c',24], // buff_shuren_k01.swf
  ['6bf93229f5375749b8d61bcea7f376316b7a6514128282baf983a6063be62342',24], // buff_shuren_k02.swf
  ['c06299aebff19d22e9e8547b288e7dacc1fc587dcc7cab9fc41e9c2441cc56c5',24], // buff_shuren_k03.swf
  ['5c42f08dc0121c3e955491aee7cc91cff4a7b02b5b4b192d8d6c299b87a13346',24], // buff_shuren_r.swf
  ['ae41f524c82c39cee7fbc027d6401eeee212630fc4700bf94fcfc883ce0cf80e',15], // shuren_pojia01.swf
  ['6702210bc6c0262e89414e2b3b892e0f2fb349f9fdee9d58264fe252d4f8916e',16], // protect_time.swf
  ['601eddaab124c69e0a684c7dafe5b3217840a8f730d4e5e41d0ad818c6c79094',4], // buff_xielunyan.swf
  ['cff2733835c5176dfb839c645857ac5aef5fc99e138833c6855cb420c09b75c6',15], // buff_tishenshu.swf
  ['27d8b914dfc0b2e07ff9accb9cb3275dbe04686ade21e1e453610ec561381b25',7], // buff_leiqie.swf

]);

// These identical-root cannon/buff resources have one continuously playing
// 16-frame child. The root has only identity placement and frame2/frame10
// gotoAndPlay(1); it must not truncate or restart the child at root frame10.
const CHILD_MOVIES=new Set([
  '2efa9589a6818b68294f5ccd899ffae15927b548958f9dee8029b03cdeca9ab0',
  'f8791690047235847243b39193b036f151638019abd418ab27c27f3d622a4906',
]);

function auditedCycle(sequence) {
  const d=sequence?.derived,sha=sequence?.source?.sha256,count=sequence?.frames?.length;
  if (!sha || d?.sourceSha256!==sha || !(count>0)) return null;
  if (d.mode==='root-timeline' && ROOT_MOVIES.get(sha)===count && d.rootFrameCount===count)
    return {count,timeline:'root'};
  if (d.mode!=='cannon-nested' || !CHILD_MOVIES.has(sha) || count!==16 || d.rootFrameCount!==10)
    return null;
  const layer=d.layers?.[0],transforms=d.rootFireTransforms;
  if (d.layers?.length!==1 || layer.name!=='cannon' || layer.sourceFrameCount!==16
      || layer.frames?.length!==16 || transforms?.length!==10) return null;
  const identity=m=>m && m.a===1 && m.b===0 && m.c===0 && m.d===1 && m.x===0 && m.y===0;
  if (!identity(layer.placement) || !transforms.every(identity)) return null;
  if (!layer.frames.every((f,i)=>['sx','sy','w','h','offsetX','offsetY','url','sourceFrame','empty']
      .every(key=>f[key]===sequence.frames[i][key]))) return null;
  return {count,timeline:'independent-child'};
}

/** AutoCenterLoader includes the final frame and loops. Share the stage clock
 * between top/bottom passes, and preserve nativeBuffVisualStart's reference
 * lifecycle. Unknown SWFs retain the previous renderer pending source audit. */
export function nativeBuffMovieSample(sequence,first,normalTick) {
  const halo=nativeHaloSample(sequence,first,normalTick);
  if (halo) return halo;
  const cycle=auditedCycle(sequence);
  if (!cycle || !Number.isFinite(normalTick)) return null;
  first.startNormalTick ??= normalTick;
  const ticks=Math.max(0,normalTick-first.startNormalTick);
  return {index:ticks%cycle.count,normalTicks:ticks,cycleFrames:cycle.count,
    cycleMs:cycle.count*NATIVE_EFFECT_TICK_MS,complete:false,timeline:cycle.timeline};
}
