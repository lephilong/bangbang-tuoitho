import test from "node:test";
import assert from "node:assert/strict";
import {buildRankedPanel} from "../www/html5/m813_ranked.js";

class FakeElement{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.style={};this.className="";this.disabled=false;this.hidden=false;this.value=0;this.max=1;this.isConnected=true;this.handlers={};this.classList={add:()=>{},remove:()=>{},toggle:()=>{}};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[...nodes];}
  setAttribute(name,value){this.attributes[name]=String(value);}
  removeAttribute(name){delete this.attributes[name];}
  getAttribute(name){return this.attributes[name]??null;}
  addEventListener(name,fn){this.handlers[name]=fn;}
  async click(){if(this.disabled)return;return this.handlers.click?.();}
  focus(){}
  get textContent(){return this._text??this.children.map(c=>c.textContent??"").join("");}
  set textContent(value){this._text=String(value);this.children=[];}
}
const nextTurn=()=>new Promise(resolve=>setImmediate(resolve));

function setup({query,join,cancel}={}){
  const prior=globalThis.document;
  globalThis.document={createElement:tag=>new FakeElement(tag),activeElement:null};
  const host=new FakeElement("main");
  const ui={state:{accountId:9,phase:"ready",play:{phase:"lobby"},meta:{character:{charUuid:"char-9"}},
    multiplayer:{queue:{active:false,status:"idle"}}},
    client:{generation:1,publicQuery:query || (async()=>({season:{id:3,ends_at:2_000_000_000},server_time:1_900_000_000,
      rating:1200,section:{name:"Bạc I",type:2,threshold:1200},rank:4,played:0,wins:0,losses:0,draws:0,history:[]})),
      startRanked:join || (async()=>({})),cancelRanked:cancel || (async()=>({}))},
    content:host,run:async fn=>fn(),assets:{get:()=>null,menuArt:()=>new FakeElement("span")},navigate:async()=>{},controller:null};
  const button=(_ui,_skin,label,callback,_x,_y,options)=>{
    const node=new FakeElement("button");node.textContent=label;node.dataset.testid=options.testId;
    if(options.disabled)node.disabled=true;
    node.addEventListener("click",callback);return node;
  };
  const art=()=>new FakeElement("div");
  const view=buildRankedPanel(ui,{button,art});
  const find=selector=>host.children.flatMap(function flatten(node){return [node,...node.children.flatMap(flatten)];})
    .find(node=>selector.startsWith("[data-testid=")?node.dataset.testid===selector.match(/'([^']+)'/)[1]:
      node.className.split(/\s+/).includes(selector.slice(1)));
  return {ui,host,view,find,restore(){if(prior===undefined)delete globalThis.document;else globalThis.document=prior;}};
}

test("rank status reports pending, resolved season and empty match history",async()=>{
  const app=setup();try{
    const notice=app.find(".m813-rank-notice");assert.equal(notice.hidden,false);
    await nextTurn();await nextTurn();
    assert.match(app.find(".m813-season").textContent,/Mùa 3/);
    assert.match(app.find(".m813-rank-history").textContent,/Chưa có trận hoàn tất/);
    assert.equal(notice.hidden,true);
  }finally{app.restore();}
});

test("rank status returns an accessible useful error when the request fails",async()=>{
  const app=setup({query:async()=>{throw Error("Máy chủ rank chưa phản hồi");}});try{
    await nextTurn();await nextTurn();
    assert.match(app.find(".m813-rank-notice").textContent,/Máy chủ rank chưa phản hồi/);
    assert.equal(app.find(".m813-season").textContent,"Chưa tải được mùa giải");
    assert.equal(app.find(".m813-rank-notice").getAttribute("role"),"status");
  }finally{app.restore();}
});

test("rank card shows actual server scoring and the next verified threshold",async()=>{
  const app=setup({query:async()=>({season:{id:3,ends_at:2_000_000_000},server_time:1_900_000_000,
    rating:1035,section:{id:1,name:"Đồng I",type:1,threshold:1000},rank:4,played:1,wins:1,losses:0,draws:0,
    history:[],rules:{win:100,loss:-20,draw:0,initial:1000,days:7}})});
  try{
    app.ui.assets.flowPresentation={sections:{1:{score:1000},2:{score:1050,name:"Đồng II"}}};
    await nextTurn();await nextTurn();
    assert.equal(app.find("[data-testid='rank-next-goal']").textContent,"Còn 15 điểm lên Đồng II (1.050 điểm)");
    assert.match(app.find("[data-testid='rank-scoring-rules']").textContent,/Thắng \+100 · Thua -20/);
    const progress=app.find(".m813-rank-card").children[1].children.find(node=>node.tagName==="PROGRESS");
    assert.equal(progress.max,50);assert.equal(progress.value,35);
  }finally{app.restore();}
});

test("rank queue suppresses duplicate action while pending then permits retry after an error",async()=>{
  let rejectJoin;
  const app=setup({join:()=>new Promise((_resolve,reject)=>{rejectJoin=reject;})});try{
    await nextTurn();await nextTurn();
    const join=app.find("[data-testid='rank-play']");
    const first=join.click();await nextTurn();
    assert.equal(join.disabled,true);
    assert.match(app.find(".m813-rank-join-hint").textContent,/Đang gửi yêu cầu/);
    await join.click();
    assert.ok(rejectJoin);
    rejectJoin(Error("Đang có yêu cầu ghép trận"));
    await first;await nextTurn();
    assert.equal(join.disabled,false);
    assert.match(app.find(".m813-rank-join-hint").textContent,/Đang có yêu cầu ghép trận/);
    let retried=0;app.ui.client.startRanked=async()=>{retried++;};
    await join.click();
    assert.equal(retried,1);
    assert.equal(join.disabled,false);
  }finally{app.restore();}
});

test("rank cancellation disables repeat action and reports acknowledged idle state",async()=>{
  let cancelCalls=0,resolveCancel;
  const app=setup({cancel:()=>{cancelCalls++;return new Promise(resolve=>{resolveCancel=resolve;});}});try{
    app.ui.state.multiplayer.queue.active=true;app.ui.state.multiplayer.queue.status="searching";
    await nextTurn();const join=app.find("[data-testid='rank-play']");
    assert.equal(join.disabled,false);
    const action=join.click();await nextTurn();
    assert.equal(join.disabled,true);
    assert.match(app.find(".m813-rank-join-hint").textContent,/Đang hủy/);
    app.ui.state.multiplayer.queue.active=false;app.ui.state.multiplayer.queue.status="idle";
    resolveCancel({});
    await action;
    assert.equal(cancelCalls,1);assert.equal(join.disabled,false);
  }finally{app.restore();}
});

test("a reserved ranked match cannot be canceled as if it were still searching",async()=>{
  let cancelCalls=0;
  const app=setup({cancel:async()=>{cancelCalls++;}});
  try{
    app.ui.state.multiplayer.queue.active=true;
    app.ui.state.multiplayer.queue.status="reserved";
    app.view.tick();
    const join=app.find("[data-testid='rank-play']");
    assert.equal(join.disabled,true);
    assert.equal(app.find(".m81337-rank-caption").textContent,"Đã ghép trận");
    assert.match(app.find(".m813-rank-join-hint").textContent,/Đã ghép trận/);
    await join.click();
    assert.equal(cancelCalls,0);
  }finally{app.restore();}
});

test("rank season summary and previous-20 match list remain available on refresh",async()=>{
  const app=setup({query:async()=>({season:{id:8,ends_at:2_000_000_000},server_time:1_900_000_000,
    rating:1510,section:{name:"Vàng I",type:3,threshold:1500},rank:2,played:4,wins:2,losses:2,draws:0,
    history:[{match_uuid:"a",ended_at:1_900_000_000,outcome:"win",ranked:true,delta:150,map_id:19,roster:[]}]})});try{
    await nextTurn();await nextTurn();
    assert.match(app.find(".m813-season").textContent,/Mùa 8/);
    assert.match(app.find(".m813-rank-card").textContent,/1\.510 điểm/);
    assert.match(app.find(".m813-rank-history").textContent,/\+150 điểm/);
  }finally{app.restore();}
});


test("a rejected cancellation stays visible while the player is still queued",async()=>{
  const app=setup({cancel:async()=>{throw Error("Chưa hủy được lượt tìm trận");}});
  try{
    app.ui.state.multiplayer.queue.active=true;app.ui.state.multiplayer.queue.status="searching";
    await nextTurn();
    const button=app.find("[data-testid='rank-play']");
    await button.click();app.view.tick();
    assert.equal(button.disabled,false);
    assert.match(app.find(".m813-rank-join-hint").textContent,/Chưa hủy được/);
  }finally{app.restore();}
});
