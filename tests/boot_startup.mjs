import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../www/html5/m822_boot.js',import.meta.url),'utf8');
class Node {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.attrs={};this.style={};this.listeners={};}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,fn){this.listeners[k]=fn;}
 querySelector(selector){return this.children.flatMap(n=>[n,...n.descendants()]).find(n=>selector[0]==='.'?n.className===selector.slice(1):selector==='[data-bb-boot-error]'?'data-bb-boot-error' in n.attrs:false)||null;}
 descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
}
function fixture(){
 const body=new Node('body'),splash=new Node();splash.id='m8-boot-splash';body.append(splash);
 for(const name of ['m8-boot-pill','m8-boot-bar-wrap']){const n=new Node();n.className=name;splash.append(n);}
 const doc={body,createElement:tag=>new Node(tag),getElementById:id=>body.descendants().find(n=>n.id===id)||null};
 const handlers={},timers=[],cleared=[];let reloads=0;
 const window={addEventListener:(key,fn)=>handlers[key]=fn,setTimeout:(fn,ms)=>(timers.push({fn,ms}),timers.length),clearTimeout:id=>cleared.push(id),location:{reload:()=>reloads++}};
 vm.runInNewContext(source,{window,document:doc});
 return {body,splash,doc,handlers,timers,cleared,window,get reloads(){return reloads},errors:()=>body.descendants().filter(n=>'data-bb-boot-error' in n.attrs)};
}
test('failed entry module has visible recovery controls instead of the loading bar',()=>{
 const f=fixture();f.handlers.error({target:{id:'bb-app-script'}});assert.equal(f.errors().length,1);assert.equal(f.splash.querySelector('.m8-boot-bar-wrap'),null);
 const b=f.errors()[0].children.find(n=>n.tagName==='button');assert.equal(b.textContent,'Tải lại game');b.listeners.click();assert.equal(f.reloads,1);
});
test('startup exceptions and rejected boot promises expose the actual error safely as text',()=>{
 for(const type of ['error','unhandledrejection']){const f=fixture(),message='<img src=x onerror=alert(1)>';f.handlers[type](type==='error'?{error:new Error(message)}:{reason:new Error(message)});const reason=f.errors()[0].children.at(-1).children.at(-1);assert.equal(reason.textContent,message);assert.equal(reason.children.length,0);}
});
test('optional bitmap failures do not replace a healthy boot with an error',()=>{const f=fixture();f.handlers.error({target:{id:'optional-image',tagName:'IMG'}});assert.equal(f.errors().length,0);});
test('a stalled startup gets a recovery button after the bounded watchdog',()=>{const f=fixture();assert.equal(f.timers[0].ms,60000);f.timers[0].fn();assert.equal(f.errors().length,1);});
test('successful completion removes the splash and late background errors stay outside boot',()=>{
 const f=fixture();f.window.bbBoot.complete();f.handlers.unhandledrejection({reason:new Error('late')});f.timers[0].fn();assert.equal(f.doc.getElementById('m8-boot-splash'),null);assert.equal(f.errors().length,0);assert.ok(f.cleared.length);
});
test('a slow successful boot can complete after the watchdog and repeated failures stay single',()=>{
 const f=fixture();f.timers[0].fn();f.window.bbBoot.fail(new Error('second'));assert.equal(f.errors().length,1);f.window.bbBoot.complete();assert.equal(f.doc.getElementById('m8-boot-splash'),null);
});
