import test from 'node:test';
import assert from 'node:assert/strict';
import {tankLibraryEntries,tankLibraryPage} from '../www/html5/m8_tank_library.js';

test('tank library uses the local catalog and displays only ready skins with verified portrait bindings',()=>{
  const garage={
    tanks:{1:{tankId:1,name:'Đội Trưởng'},2:{tankId:2,name:'Chưa mở',deferred:true}},
    items:{12:{name:'Người giữ lửa'},13:{name:'Thiếu ảnh'}},
    skins:[
      {tankId:1,itemId:12,externalId:50,ready:true},
      {tankId:1,itemId:12,externalId:50,ready:true},
      {tankId:1,itemId:13,externalId:51,ready:true},
      {tankId:1,itemId:14,externalId:52,ready:false},
    ],
  };
  const entries=tankLibraryEntries(garage,{skinCandidates:{1:[{externalId:50,quality:5}]}},{50:{},52:{}});
  assert.deepEqual(entries.map(row=>row.id),[1]);
  assert.deepEqual(entries[0].skins,[{externalId:50,name:'Người giữ lửa',quality:5}]);
  assert.equal(tankLibraryPage(entries,'doi truong',true).total,1);
  assert.equal(tankLibraryPage(entries,'nguoi giu lua').total,1);
  assert.equal(tankLibraryPage(entries,'thieu anh').total,0);
});

test('the last page and empty search results have bounded page indexes',()=>{
  const rows=Array.from({length:25},(_,n)=>({id:n,name:'Tank '+n,skins:[]}));
  assert.deepEqual(tankLibraryPage(rows,'',false,20),{page:2,pages:3,total:25,entries:[rows[24]]});
  assert.deepEqual(tankLibraryPage(rows,'?',false,20),{page:0,pages:1,total:0,entries:[]});
});
