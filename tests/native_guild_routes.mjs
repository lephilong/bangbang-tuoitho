import test from 'node:test';
import assert from 'node:assert/strict';
import {M824Lobby} from '../www/html5/m824_lobby.js';
import {M836NativeChat} from '../www/html5/m836_native_chat.js';
import {guildFrameRights} from '../www/html5/m836_guild.js';
import {GUILD_NATIVE_CATALOG as catalog} from '../www/html5/m836_guild_catalog.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('the social mail icon reaches the mailbox from the lobby',()=>{
 const routes=[],lobby=Object.assign(Object.create(M824Lobby.prototype),{ui:{navigate:route=>routes.push(route)}});
 for(const id of ['btnSocial','btnMail','btnCorps'])lobby.action(id);
 assert.deepEqual(routes,['mailbox','mailbox','guild']);
});
test('Guild frame distinguishes officers, captains, members and absent membership',()=>{
 const account={guild:{leaderUuid:'a',viceLeaderUuid:'b'},teams:[{teamId:1,leaderUuid:'c'}],members:{1:[{charUuid:'a',teamId:1},{charUuid:'b',teamId:1},{charUuid:'c',teamId:1},{charUuid:'d',teamId:1}]}};
 assert.equal(guildFrameRights(account,'a').officer,true);assert.equal(guildFrameRights(account,'b').officer,true);
 const captain=guildFrameRights(account,'c');assert.equal(captain.officer,false);assert.equal(captain.permissions.inviteTeam(1),true);
 assert.equal(guildFrameRights(account,'d').permissions.inviteTeam(1),false);
 assert.equal(guildFrameRights(account,'outsider').member,undefined);assert.equal(guildFrameRights({},'a').officer,false);
});
test('disposal of a Guild chat rejects an outstanding read from its old frame',async t=>{
 let resolve;const pending=new Promise(done=>resolve=done),received=[];
 const chat=Object.assign(new M836NativeChat(),{host:{hidden:false,inert:false},ui:{state:{phase:'ready',play:{phase:'lobby'}}},channel:'world',since:0,chatGeneration:1,appendChat:m=>received.push(m)});
 t.mock.method(globalThis,'fetch',()=>pending);const read=chat.pollChat();chat.disposeChat();
 resolve({ok:true,json:async()=>({messages:[{id:1,text:'stale'}],lastId:1})});await read;assert.deepEqual(received,[]);
});
test('all published Guild bitmap and logical bindings resolve to their local verified resources',()=>{
 const resources=[...Object.values(catalog.bitmaps),...Object.values(catalog.logicalImagePaths)];
 assert.ok(resources.length>100);
 for(const resource of resources){
  assert.ok(resource.url.startsWith('/html5/'));assert.ok(!resource.url.includes('..'));
  const body=readFileSync(new URL('../www'+resource.url,import.meta.url));
  assert.equal(createHash('sha256').update(body).digest('hex'),resource.sha256,resource.url);
 }
});
