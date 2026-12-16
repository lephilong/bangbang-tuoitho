import test from 'node:test';
import assert from 'node:assert/strict';
import {M831Events} from '../www/html5/m831_events.js';

function fixture(){return Object.assign(Object.create(M831Events.prototype),{root:{isConnected:true},generation:1,accountId:1,client:{generation:1,state:{accountId:1,phase:'ready'}},apiBase:'/api/netzone-meta/',requestVersion:0,abort:new AbortController(),busy:false,loading:false,pending:null,
 savePending(value){this.pending=value;},notice(){},render(){},refresh(){},closeModal(){},stopSpin(){},showReceipt(){},onStatusChange(){}});}
const response=data=>({ok:true,status:200,json:async()=>data});
const payload={action:'buy',count:1,payment:'gift',operationId:'transaction-race'};
const ack={success:true,receipt:{operationId:payload.operationId,rewards:[]},status:{success:true,profileId:1,value:'new'}};

test('an older status response cannot replace the acknowledged transaction state',async t=>{
 const view=fixture();let finish;
 t.mock.method(globalThis,'fetch',url=>url.endsWith('/status')?new Promise(resolve=>finish=resolve):Promise.resolve(response(ack)));
 const load=view.load(true);await view.perform(payload);
 finish(response({success:true,profileId:1,value:'old'}));await load;
 assert.equal(view.data.value,'new');assert.equal(view.pending,null);
});

test('confirmed stock rejection refreshes availability without retaining a charge retry',async t=>{
 const view=fixture();let calls=0;
 t.mock.method(globalThis,'fetch',async()=>++calls===1?{ok:false,status:400,json:async()=>({success:false,message:'Hết hàng'})}:response({success:true,profileId:1,left:0}));
 await view.perform(payload);assert.equal(calls,2);assert.equal(view.pending,null);assert.equal(view.data.left,0);
});

test('an acknowledgement from a previous account never replaces the new account view',async t=>{
 const view=fixture();let finish;
 t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>finish=resolve));
 const action=view.perform(payload);view.client.generation=2;view.client.state.accountId=2;
 finish(response(ack));await action;
 assert.equal(view.data,undefined);assert.equal(view.pending.operationId,payload.operationId);
});
