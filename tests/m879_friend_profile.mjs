import test from 'node:test';
import assert from 'node:assert/strict';
import {M8UI} from '../www/html5/m8_ui.js';

function view(afterNavigate=()=>{}){
  const requests=[],panel={fields:{},cache:{profile:{account_oid:7}},loadSection(){requests.push(this.profileIdentity);}};
  const ui=Object.assign(Object.create(M8UI.prototype),{
    screen:'friends',screenToken:1,client:{generation:2,state:{accountId:7}},controller:null,
    async navigate(screen){this.screen=screen;this.screenToken++;this.controller=panel;await Promise.resolve();await afterNavigate(this,panel);},
  });
  return {ui,panel,requests};
}

test('native Friends info opens the selected public profile through the existing account panel',async()=>{
  const {ui,panel,requests}=view();
  await ui.openFriendProfile({id:42,name:'Peer'});
  assert.equal(ui.screen,'profile');
  assert.equal(panel.profileIdentity,'42');
  assert.equal(panel.fields.profileIdentity,'42');
  assert.equal(Object.hasOwn(panel.cache,'profile'),false);
  assert.deepEqual(requests,['42']);
});

test('late Friends profile navigation cannot read a target after account or connection changes',async()=>{
  for(const change of [ui=>ui.client.state.accountId=8,ui=>ui.client.generation++,ui=>ui.screen='guild',ui=>ui.screenToken++,(_ui,panel)=>panel.disposed=true]){
    const {ui,requests}=view(change);
    await ui.openFriendProfile({id:42});
    assert.deepEqual(requests,[]);
  }
});

test('invalid Friends profile targets do not navigate or issue public queries',async()=>{
  for(const id of [0,-1,NaN,Infinity,1.5,0x100000000,undefined]){
    const {ui,requests}=view();
    await assert.rejects(()=>ui.openFriendProfile({id}),/Mã người chơi/);
    assert.equal(ui.screen,'friends');assert.deepEqual(requests,[]);
  }
});
