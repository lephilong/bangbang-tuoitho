import asyncio,json,os,secrets,time
from pathlib import Path
from playwright.async_api import async_playwright
BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:3399')
OUT=Path(os.getenv('BB_TEST_OUTPUT','test-results/default-fx'));OUT.mkdir(parents=True,exist_ok=True)
async def main():
 errors=[];failures=[];console_errors=[];pending={}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-features=CalculateNativeWinOcclusion'])
  context=await browser.new_context(viewport={'width':1280,'height':800},reduced_motion='no-preference')
  for attempt in range(40):
   try:
    if (await context.request.get(BASE+'/health',timeout=3000)).ok:break
   except Exception:pass
   await asyncio.sleep(.5)
  else:raise AssertionError('Server not ready')
  username='qa_battle_'+str(int(time.time()))[-8:];password=secrets.token_urlsafe(18)
  print('health-ready',flush=True)
  result=await context.request.post(BASE+'/api/register',data=dict(username=username,password=password,confirmPassword=password))
  assert (await result.json())['success']
  page=await context.new_page()
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:pending.__setitem__(r.url,time.monotonic()))
  page.on('requestfinished',lambda r:pending.pop(r.url,None))
  page.on('requestfailed',lambda r:pending.pop(r.url,None))
  page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
  page.on('response',lambda r:failures.append({'status':r.status,'url':r.url.split('?')[0]}) if r.status>=400 else None)
  async def inject(route):
   response=await route.fetch()
   await route.fulfill(response=response,body=(await response.text())+'\nwindow.__qa={client,outsideUI,getBattleView:()=>battleView};')
  await page.route('**/app.js?*',inject,times=1)
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded')
  await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
  await page.bring_to_front()
  print('lobby-visible',flush=True)
  await page.wait_for_function('()=>__qa.client.state.phase==="ready"&&!__qa.client.state.play.busy',timeout=60000)
  preview=await page.evaluate("""async()=>{
   const a=__qa.outsideUI.assets,host=document.createElement('section');host.id='qa-default-preview';host.style.cssText='position:fixed;z-index:9999;left:20px;top:100px;display:flex;background:#082637eF;color:white;padding:18px;gap:20px';document.body.append(host);
   const portraits=[];
   for(const level of [1,5]){const box=document.createElement('div');box.append(document.createTextNode(`Falcon cấp ${level} · hiệu ứng mặc định`));const p=a.portraitForTank({tankId:10000104,level,externalId:0,haloId:0},{size:180,animate:true});box.append(p);host.append(box);portraits.push(p);}
   const urls=[...new Set([...host.querySelectorAll('.m8-portrait-layer')].map(e=>e.style.backgroundImage).filter(u=>u.startsWith('url(')).map(u=>u.slice(4,-1).replace(/^"|"$/g,'')))];
   await Promise.all(urls.map(url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=resolve;image.onerror=()=>reject(Error('Missing portrait atlas'));image.src=url;})));
   await new Promise(r=>setTimeout(r,350));
   const signature=p=>JSON.stringify([...p.querySelectorAll('.m83-halo-bottom .m8-portrait-layer,.m83-halo-surface .m8-portrait-layer')].map(e=>[e.style.backgroundPosition,e.style.transform,e.hidden]));
   const samples=portraits.map(p=>new Set([signature(p)]));
   for(let k=0;k<8;k++){await new Promise(r=>setTimeout(r,150));portraits.forEach((p,i)=>samples[i].add(signature(p)));}
   const result=portraits.map((p,i)=>({level:[1,5][i],haloId:p.dataset.nativeHaloId,defaultFx:p.dataset.defaultFx,animated:samples[i].size>1,frameSamples:samples[i].size,enabled:a.enabled,hidden:document.hidden,reducedMotion:a.menuAnimations.motion?.matches}));
   window.__qa.previewCleanup=()=>{portraits.forEach(p=>p.dispose?.());host.remove();};return result;
  }""")
  assert all(p['defaultFx']=='true' and p['haloId']=='7003002' and p['animated'] for p in preview),preview
  name='domain' if BASE.startswith('https:') else 'staging'
  await page.screenshot(path=str(OUT/('default-preview-'+name+'.png')))
  await page.set_viewport_size({'width':844,'height':390});await page.screenshot(path=str(OUT/('default-preview-mobile-'+name+'.png')));await page.set_viewport_size({'width':1280,'height':800})
  await page.evaluate('()=>__qa.previewCleanup()')
  report=dict(base=BASE,preview=preview,errors=errors,http_failures=failures,console_errors=console_errors)
  (OUT/('portraits-'+name+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
  print(json.dumps(report,ensure_ascii=False),flush=True)
  await browser.close()
  assert not errors and not failures and not console_errors,report
if __name__ == '__main__':
 asyncio.run(main())
