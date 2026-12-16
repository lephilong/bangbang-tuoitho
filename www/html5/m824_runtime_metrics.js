/** Counts completed render callbacks in a recent monotonic-time window. */
export class RenderFrameRate{
  constructor(){this.reset();}
  reset(){this.times=[];this.value=null;}
  sample(now){
    if(!Number.isFinite(now))return this.value;
    const last=this.times.at(-1);
    if(last!=null&&(now<last||now-last>1000))this.reset();
    if(this.times.at(-1)===now)return this.value;
    this.times.push(now);while(this.times.length>2&&this.times[1]<=now-1000)this.times.shift();
    const span=now-this.times[0];this.value=span>=250?Math.round((this.times.length-1)*1000/span):null;
    return this.value;
  }
}
