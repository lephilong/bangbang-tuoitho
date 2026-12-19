import test from 'node:test';
import assert from 'node:assert/strict';
import {M824Lobby} from '../www/html5/m824_lobby.js';
import {M836NativeChat} from '../www/html5/m836_native_chat.js';
import {guildFrameRights} from '../www/html5/m836_guild.js';
import {M8AccountUI} from '../www/html5/m8_account_ui.js';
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
test('Guild search applies results only to the exact current trimmed query',()=>{
 class Node {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.listeners={};this.attributes={};this._text='';this.disabled=false;}
  set textContent(value){this._text=String(value);this.children=[];}
  get textContent(){return this._text+this.children.map(child=>child.textContent).join('');}
  append(...nodes){this.children.push(...nodes);}
  addEventListener(type,fn){this.listeners[type]=fn;}
  setAttribute(name,value){this.attributes[name]=String(value);}
  querySelector(selector){const match=selector.match(/^\[data-testid="([^"]+)"\]$/);if(!match)return null;return this.children.find(node=>node.dataset?.testid===match[1])||this.children.map(node=>node.querySelector?.(selector)).find(Boolean)||null;}
 }
 const previousDocument=globalThis.document;
 globalThis.document={createElement:tag=>new Node(tag)};
 try {
 const ui=Object.assign(Object.create(M8AccountUI.prototype),{
  cache:{guildSearchResult:{nGuildId:7,szGuildName:'Old Guild'}},
  fields:{guildSearch:'New Guild'},queryTickets:{guildSearchResult:{query:JSON.stringify(['cGuildInfo.php',{gn:'Old Guild'}])}},
  loading:new Set(),snapshot:{phase:'ready',play:{phase:'lobby'},meta:{character:{currency:{golden:0},level:36}}},catalog:{},
  guildPage:0,guildJoinable:false,canMutate:()=>true,
  input:(name,value)=>{const input=document.createElement('input');input.value=value;return input;},
  button:(label,_callback,options={})=>{const button=document.createElement('button');button.textContent=label;button.disabled=!!options.disabled;if(options.testId)button.dataset.testid=options.testId;return button;},
 });
 const body=document.createElement('div');ui.renderGuildJoin(body);
 assert.equal(body.querySelector('[data-testid="guild-search-apply"]'),null);
 assert.equal(body.textContent.includes('Old Guild'),false);
 assert.equal(body.querySelector('[data-testid="guild-search"]').disabled,false);

 ui.queryTickets.guildSearchResult.query=JSON.stringify(['cGuildInfo.php',{gn:'New Guild'}]);
 ui.cache.guildSearchResult={nGuildId:8,szGuildName:'New Guild',nGuildLv:3,nGuildNumMember:4,szGuildLeader:'Leader'};
 ui.renderGuildJoin(body);
 assert.equal(body.querySelector('[data-testid="guild-search-apply"]').disabled,false);
 } finally {if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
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
test('Guild invite dialog can choose a recipient from the authenticated friend list',()=>{
 const source=readFileSync(new URL('../www/html5/m81_guild_invite.js',import.meta.url),'utf8');
 assert.match(source,/fetch\('\/api\/friends'/);
 assert.match(source,/data\.friends/);
 assert.match(source,/guild-invite-friend-\$\{peer\.id\}/);
 assert.doesNotMatch(source,/Danh sách bạn bè chưa được hỗ trợ/);
});
