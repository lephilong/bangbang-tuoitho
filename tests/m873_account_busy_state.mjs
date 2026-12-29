import test from 'node:test';
import assert from 'node:assert/strict';
import {M8AccountUI} from '../www/html5/m8_account_ui.js';
import {canUseNormalShop} from '../www/html5/m81345_shop_ui.js';

function snapshot(busy){
  return {phase:'ready',accountId:7,
    meta:{revision:1,character:{accountId:7}},account:{revision:1},companions:{revision:1},
    economy:{revision:1,pending:null},normalShop:{revision:1,pending:null},
    play:{phase:'lobby',busy}};
}

function accountView(){
  const rendered=[];
  const view=Object.assign(Object.create(M8AccountUI.prototype),{
    disposed:false,epoch:1,identity:'7',connectionGeneration:1,client:{generation:1},
    snapshot:snapshot(false),pending:false,shopPreview:{},
    render(){rendered.push(canUseNormalShop(this));},loadSection(){},
  });
  return {view,rendered};
}

test('account view refreshes real Shop eligibility when lobby busy clears without revision changes',()=>{
  const {view,rendered}=accountView();
  view.update(snapshot('Loading catalog'));
  assert.deepEqual(rendered,[false]);
  view.update(snapshot(''));
  assert.equal(canUseNormalShop(view),true);
  assert.deepEqual(rendered,[false,true], 'The rendered Buy control must become usable when the real pending operation ends.');
  view.update(snapshot('Loading another panel'));
  assert.deepEqual(rendered,[false,true,false], 'A newly busy lobby must also refresh enabled controls.');
});

test('changing only a busy label does not rebuild the account panel',()=>{
  const {view,rendered}=accountView();
  view.update(snapshot('Loading first resource'));
  view.update(snapshot('Loading next resource'));
  assert.deepEqual(rendered,[false]);
});
