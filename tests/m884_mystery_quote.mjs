import test from 'node:test';
import assert from 'node:assert/strict';
import {M832Meta} from '../www/html5/m832_meta.js';
const previousDocument=globalThis.document;
test.beforeEach(()=>{globalThis.document={createElement:()=>({})};});
test.afterEach(()=>{if(previousDocument)globalThis.document=previousDocument;else delete globalThis.document;});

function fixture(){
  const offer={slot:0,item:2710001,name:'Trứng',count:1,price:10,left:5,bought:false};
  const c=Object.create(M832Meta.prototype),calls=[];
  Object.assign(c,{data:{currency:[100,0,0],mystery:{period:123,slots:[offer]}},busy:false,pending:null,
    current:()=>true,dialog:()=>({append(){}}),image:()=>{},
    button:(label,click)=>{c.click=click;return{};},
    nativeMysteryDialog:(quote,click)=>{c.click=click;},
    perform:payload=>{calls.push(payload);c.busy=true;},
    closeModal:()=>{c.closed=true;},notice:message=>{c.message=message;}});
  return {c,offer,calls};
}
test('mystery confirmation cannot buy a different period after a status refresh',()=>{
  const {c,offer,calls}=fixture();c.confirmMystery(offer);
  c.data={...c.data,mystery:{period:124,slots:[{...offer,item:2710002,price:99}]}};
  c.click();assert.deepEqual(calls,[]);
});
test('mystery confirmation cannot spend against changed price, product, quantity or stock',()=>{
  for(const change of [{price:11},{item:2710002},{count:2},{left:0},{bought:true}]){
    const {c,offer,calls}=fixture();c.confirmMystery(offer);c.data.mystery.slots=[{...offer,...change}];
    c.click();assert.deepEqual(calls,[]);
  }
});
test('an unchanged mystery quote keeps its original period and cannot double-submit while busy',()=>{
  const {c,offer,calls}=fixture();c.confirmMystery(offer);c.click();c.click();
  assert.deepEqual(calls,[{action:'mystery_buy',period:123,slot:0}]);
});
test('an old dialog cannot spend after the session changes or the balance becomes insufficient',()=>{
  for(const change of [c=>c.current=()=>false,c=>c.data.currency[0]=9,c=>c.pending={action:'other'}]){
    const {c,offer,calls}=fixture();c.confirmMystery(offer);change(c);c.click();assert.deepEqual(calls,[]);
  }
});
