import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {INVENTORY_FIXED_PACK_CONFIRM,inventoryFixedPackGroup,inventoryFixedPackIntent,
  inventoryFixedPackCurrentItem,inventoryFixedPackReceiptMatches,inventoryFixedPackStorageKey,
  readInventoryFixedPackPending,performInventoryFixedPack,INVENTORY_BUTTON60_ASSET,inventoryFixedPackActionGeometry} from '../www/html5/m84_inventory.js';

function memoryStorage(){const values=new Map();return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
const signin={uuid:'pack-a',slotNo:4,templateId:2000603,count:4};
const receipt=(payload,profileId=71)=>({success:true,receipt:{profileId,operationId:payload.operationId,intent:{action:'open_pack',itemId:payload.itemId}},status:{profileId}});

test('only reviewed fixed sign-in and bonfire pack ids use the inventory adapter',()=>{
  for(const id of [2000601,2000602,2000603,2000604,2000605,2000606,2000607,2000650,2000651,2000652])assert.equal(inventoryFixedPackGroup(id),'signin');
  for(const id of [2001513,2001515,2001517,2001519])assert.equal(inventoryFixedPackGroup(id),'bonfire');
  for(const id of [2000608,2001514,3205525,2003001])assert.equal(inventoryFixedPackGroup(id),'');
  assert.deepEqual(INVENTORY_FIXED_PACK_CONFIRM,{width:354,height:288,quantity:1});
  assert.deepEqual(inventoryFixedPackActionGeometry(0),{x:303,y:59,width:68,height:70,actions:[{x:2,y:1,width:60,height:32},{x:2,y:33,width:60,height:32}]});
  assert.deepEqual(inventoryFixedPackActionGeometry(17),{x:759,y:116,width:68,height:70,actions:[{x:2,y:1,width:60,height:32},{x:2,y:33,width:60,height:32}]});
  const png=fs.readFileSync(new URL('../www/html5/assets_m881_button60.png',import.meta.url));
  assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(createHash('sha256').update(png).digest('hex'),INVENTORY_BUTTON60_ASSET.sha256);
  assert.deepEqual([INVENTORY_BUTTON60_ASSET.width,INVENTORY_BUTTON60_ASSET.height],[62,32]);
});

test('fixed pack action requires owned positive stack and creates one-item intent',()=>{
  assert.deepEqual(inventoryFixedPackIntent(signin,71,'op-1'),{action:'open_pack',itemId:2000603,operationId:'op-1'});
  assert.equal(inventoryFixedPackCurrentItem([signin],signin),signin);
  assert.equal(inventoryFixedPackCurrentItem([{...signin,count:0}],signin),null);
  assert.equal(inventoryFixedPackCurrentItem([{...signin,uuid:'replaced'}],signin),null);
  assert.equal(inventoryFixedPackCurrentItem([{...signin,slotNo:5}],signin),null);
  assert.throws(()=>inventoryFixedPackIntent({...signin,count:0},71,'op-1'));
  assert.throws(()=>inventoryFixedPackIntent({...signin,templateId:3205525},71,'op-1'));
});

test('same-origin open_pack recovers an absent consumed stack with the same operation id',async()=>{
  const storage=memoryStorage(),calls=[];let first=true;
  const fetcher=async(_url,options)=>{const payload=JSON.parse(options.body);calls.push(payload);
    if(first){first=false;throw new TypeError('connection reset');}
    return {ok:true,json:async()=>receipt(payload)};
  };
  await assert.rejects(performInventoryFixedPack({item:signin,profileId:71,operationId:'op-stable',storage,fetcher}),/connection reset/);
  assert.equal(readInventoryFixedPackPending(storage,71).operationId,'op-stable');
  const result=await performInventoryFixedPack({item:null,profileId:71,operationId:'op-unused',storage,fetcher});
  assert.deepEqual(calls.map(x=>x.operationId),['op-stable','op-stable']);
  assert.equal(calls[0].itemId,2000603);assert.equal('quantity' in calls[0],false);
  assert.equal(result.payload.operationId,'op-stable');assert.equal(readInventoryFixedPackPending(storage,71),null);
  assert.equal(inventoryFixedPackReceiptMatches(receipt({itemId:2000603,operationId:'op-stable'}),{itemId:2000603,operationId:'op-stable'},71),true);
  assert.equal(inventoryFixedPackReceiptMatches(receipt({itemId:2000603,operationId:'wrong'}),{itemId:2000603,operationId:'op-stable'},71),false);
  assert.equal(inventoryFixedPackReceiptMatches(receipt({itemId:2000603,operationId:'op-stable'},72),{itemId:2000603,operationId:'op-stable'},71),false);
});

test('cannot send a new open_pack unless its operation id is durable in session storage',async()=>{
  let calls=0;const storage={setItem(){throw new Error('denied');},getItem(){return null;},removeItem(){}};
  await assert.rejects(performInventoryFixedPack({item:signin,profileId:71,operationId:'unsaved',storage,fetcher:async()=>{calls++;}}),/chưa được gửi/);
  assert.equal(calls,0);
});

test('pending pack from another item is blocked and a confirmed 400 clears its failed intent',async()=>{
  const storage=memoryStorage();storage.setItem(inventoryFixedPackStorageKey(71),JSON.stringify({profileId:71,itemId:2001513,operationId:'pending'}));
  let calls=0;const fetcher=async()=>{calls++;return {ok:false,status:400,json:async()=>({success:false,message:'pack_unsupported'})};};
  await assert.rejects(performInventoryFixedPack({item:signin,profileId:71,operationId:'new',storage,fetcher}),/giao dịch mở gói/);
  assert.equal(calls,0);
  await assert.rejects(performInventoryFixedPack({item:{...signin,templateId:2001513},profileId:71,storage,fetcher}),/pack_unsupported/);
  assert.equal(calls,1);assert.equal(readInventoryFixedPackPending(storage,71),null);
});
