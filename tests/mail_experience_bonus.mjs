import test from 'node:test';
import assert from 'node:assert/strict';
import {Writer} from '../www/html5/protocol.js';
import {decodeMailboxPacket} from '../www/html5/m81329_mail_protocol.js';

test('mail EXP remains backward compatible and rejects invalid native quantities',()=>{
 const mail={id:'mail-'+'a'.repeat(32),subject:'Team prize',body:'Atomic EXP',sender:'Bang Bang',created_at:1000,read:true,claimed:false,recipient:{id:1,name:'P1'},rewards:[{kind:'currency',id:'gift',quantity:1,name:'Gift',category:'currency'}],claim_policy:'all_or_nothing'};
 const decode=value=>decodeMailboxPacket({msgId:60001,payload:new Writer().string(JSON.stringify({v:1,ok:true,action:'read',request_id:'exp-test',unread:0,pending:1,mail:value})).finish()});
 assert.ok(decode(mail));
 for(const n of [0,308,0x7fffffff])assert.ok(decode({...mail,experience_bonus:n}));
 for(const n of [-1,1.5,true,'308',0x80000000])assert.throws(()=>decode({...mail,experience_bonus:n}));
});
