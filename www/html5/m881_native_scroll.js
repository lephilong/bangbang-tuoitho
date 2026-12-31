// Bang Bang Dark public client Ve() adapter: source coordinates and original art.
// The controller owns listeners/observers; it does not change native geometry.
export function attachNativeScroll(container, viewport, assets, {x,y,length,step,horizontal=false,testId='native-scroll'}) {
 const urls=Object.fromEntries(['up','down','block','bk'].map(kind=>[kind,assets.get(`flow.scrollbar_${kind}`)?.url]));
 if(Object.values(urls).some(url=>!url))throw new Error('Thiếu ảnh thanh cuộn gốc.');
 const track=document.createElement('div');track.className='dark-scroll-track';track.dataset.testid=testId;
 Object.assign(track.style,{position:'absolute',left:x+'px',top:y+'px',width:'18px',height:length+'px',zIndex:'3',transformOrigin:'0 0',pointerEvents:'auto',background:`#04537f url("${urls.bk}") center/100% 100%`});
 if(horizontal)track.style.transform='rotate(-90deg) translateX(-100%)';
 const property=horizontal?'scrollLeft':'scrollTop',coordinate=horizontal?'clientX':'clientY';
 const client=()=>horizontal?viewport.clientWidth:viewport.clientHeight;
 const maximum=()=>Math.max(0,(horizontal?viewport.scrollWidth:viewport.scrollHeight)-client());
 const abort=new AbortController(),signal=abort.signal;
 const button=(kind,label)=>{const node=document.createElement('button');node.type='button';node.title=label;node.setAttribute('aria-label',label);node.dataset.testid=testId+'-'+kind;Object.assign(node.style,{position:'absolute',left:'0',width:'18px',height:'18px',padding:'0',border:'0',background:`#08abd9 url("${urls[kind]}") center/100% 100% no-repeat`,touchAction:'none'});track.append(node);return node;};
 const previous=button('up',horizontal?'Qua trái':'Lên'),next=button('down',horizontal?'Qua phải':'Xuống'),thumb=button('block','Kéo để cuộn');
 thumb.style.backgroundColor='#00aaf6';
 next.style.bottom='0';
 let range=1,disposed=false;
 const sync=()=>{if(disposed)return;const max=maximum(),travel=length-36,size=Math.max(18,Math.round(travel*client()/Math.max(1,client()+max)));range=Math.max(1,travel-size);thumb.style.height=size+'px';thumb.hidden=!max;thumb.style.top=18+(max?range*viewport[property]/max:0)+'px';};
 previous.addEventListener('click',()=>{viewport[property]-=step;sync();},{signal});
 next.addEventListener('click',()=>{viewport[property]+=step;sync();},{signal});
 const scale=()=>length/Math.max(1,track.getBoundingClientRect()[horizontal?'width':'height']);
 thumb.addEventListener('pointerdown',event=>{event.preventDefault();thumb.setPointerCapture(event.pointerId);const start=event[coordinate],scroll=viewport[property],factor=scale()*maximum()/range;const move=e=>{viewport[property]=scroll+(e[coordinate]-start)*factor;};const end=()=>{thumb.removeEventListener('pointermove',move);thumb.removeEventListener('lostpointercapture',end);};thumb.addEventListener('pointermove',move,{signal});thumb.addEventListener('lostpointercapture',end,{once:true,signal});},{signal});
 track.addEventListener('click',event=>{event.stopPropagation();if(event.target!==track)return;const local=event[coordinate]-track.getBoundingClientRect()[horizontal?'left':'top'];viewport[property]+=client()*(local*scale()>thumb.offsetTop?1:-1);sync();},{signal});
 const wheel=event=>{if(event.ctrlKey)return;event.preventDefault();viewport[property]+=step*Math.sign(event.deltaY);sync();};
 track.addEventListener('wheel',wheel,{passive:false,signal});
 if(horizontal)viewport.addEventListener('wheel',event=>{if(event.deltaY&&!event.deltaX)wheel(event);},{passive:false,signal});
 viewport.classList.add('dark-scroll-content');viewport.style.scrollbarWidth='none';
 viewport.addEventListener('scroll',sync,{passive:true,signal});
 container.append(track);const observer=new ResizeObserver(sync);observer.observe(viewport);const frame=requestAnimationFrame(sync);
 return {track,sync,dispose(){disposed=true;cancelAnimationFrame(frame);abort.abort();observer.disconnect();track.remove();}};
}
