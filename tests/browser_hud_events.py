import asyncio,json,os,secrets,time
from pathlib import Path
from playwright.async_api import async_playwright
BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:3399');OUT=Path(os.getenv('BB_TEST_OUTPUT','test-results/hud-events'));OUT.mkdir(parents=True,exist_ok=True);SUFFIX='domain' if BASE.startswith('https:') else 'staging'
async def main():
 errors=[];failures=[];checks=[];console_errors=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True)
  context=await browser.new_context(viewport={'width':1280,'height':800})
  user='qa_hud_'+str(int(time.time()));password=secrets.token_urlsafe(18)
  r=await context.request.post(BASE+'/api/register',data=dict(username=user,password=password,confirmPassword=password));assert (await r.json())['success']
  page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
  page.on('response',lambda r:failures.append({'status':r.status,'url':r.url.split('?')[0]}) if r.status>=400 else None)
  async def inject(route):
   response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__qa={client,outsideUI};')
  await page.route('**/app.js?*',inject)
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded');await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
  await page.wait_for_function('()=>__qa.client.state.phase==="ready"&&!__qa.client.state.play.busy')
  visual=await page.evaluate("""async()=>{
   const {RoboHud}=await import('/html5/m7_robo_hud.js');const host=document.createElement('div');document.body.append(host);const hud=new RoboHud({host});
   hud.updateVitals({hp:1000,maxHp:10000,mp:50,maxMp:100,lifeCount:0});
   const critical=hud.info.dataset.health,aria=hud.hp.bar.getAttribute('aria-valuenow'),outline=getComputedStyle(hud.hp.bar).outlineWidth;
   hud.updateVitals({hp:2500,maxHp:10000,mp:0,maxMp:0,lifeCount:0});const low=hud.info.dataset.health,noMp=hud.mp.bar.hidden;
   hud.updateVitals({hp:1234567,maxHp:2000000,mp:50,maxMp:100,lifeCount:0});const full=hud.hp.bar.title,compact=hud.hp.label.textContent;hud.destroy();host.remove();
   const {M8UIAssets}=await import('/html5/m8_assets.js');const fx=Object.create(M8UIAssets.prototype);fx.enabled=true;fx.raf=0;fx.menuAnimations={dispose(){}};fx.onPortraitMotion=()=>{};
   let counts=[0,0];const nodes=[0,1].map(i=>{const e=document.createElement('div');e.style.cssText=`position:fixed;z-index:999;top:0;left:${i?-1000:0}px;width:100px;height:100px`;document.body.append(e);return e;});
   fx.animations=new Set(nodes.map((host,i)=>({host,isFxCanvas:true,begun:performance.now(),lastTick:-1,drawFx:()=>counts[i]++})));fx.schedule();await new Promise(r=>setTimeout(r,180));const initial=[...counts];nodes[1].style.left='120px';await new Promise(r=>setTimeout(r,180));const resumed=counts[1];fx.dispose();const stop=[...counts];await new Promise(r=>setTimeout(r,100));const stopped=counts.every((n,i)=>n===stop[i]);nodes.forEach(e=>e.remove());
   const {createPortraitFxRenderer}=await import('/html5/m83_portrait_fx.js');const renders=[];for(const quality of [2,4,5]){const canvas=document.createElement('canvas');canvas.width=canvas.height=200;createPortraitFxRenderer(canvas,{skinQuality:quality,haloId:5500002})(1000);renders.push(canvas.toDataURL());}
   return {critical,aria,outline,low,noMp,full,compact,initial,resumed,stopped,distinctSkinColors:new Set(renders).size};
  }""")
  assert visual['critical']=='critical' and visual['low']=='low' and visual['aria']=='1000' and visual['outline']=='2px',visual
  assert visual['noMp'] and visual['initial'][0]>0 and visual['initial'][1]==0 and visual['resumed']>0 and visual['stopped'] and visual['distinctSkinColors']==3,visual
  checks.append('hud_vitals_and_skin_animation_visibility')
  await page.get_by_test_id('m8-lobby-checkin').click();await page.get_by_test_id('events-tab-quests').click();await page.get_by_test_id('events-quest-starter_gift').wait_for();await page.get_by_test_id('events-quest-starter_gift').click();await page.wait_for_function('()=>document.querySelector("[data-testid=events-quest-starter_gift]")?.textContent==="Đã nhận"')
  checks.append('quests_display_and_claim')
  await page.get_by_test_id('events-tab-wheel').click();assert '3%' in await page.locator('.m8-wheel-prizes').inner_text();assert '20%' in await page.locator('.m8-wheel-prizes').inner_text();checks.append('wheel_actual_probabilities')
  await page.get_by_test_id('events-tab-supplies').click();assert await page.locator('.m8-events-body .m8-social-card').count()==4
  await page.get_by_test_id('events-convert-silver_to_cash').click();await page.get_by_test_id('events-convert-confirm-silver_to_cash').wait_for()
  await page.get_by_text('Hủy',exact=True).click();assert await page.get_by_test_id('events-convert-confirm-silver_to_cash').count()==0;checks.append('conversion_preview_and_cancel')
  before=(await (await context.request.get(BASE+'/api/events/status')).json())['currency']
  committed=asyncio.Event()
  async def lose_ack(route):
   response=await route.fetch();assert response.status==200;committed.set();await route.abort('failed')
  await page.route('**/api/garage/convert',lose_ack,times=1)
  await page.get_by_test_id('events-convert-silver_to_cash').click();await page.get_by_test_id('events-convert-confirm-silver_to_cash').click();await asyncio.wait_for(committed.wait(),30);await page.get_by_test_id('events-convert-retry').wait_for()
  after=(await (await context.request.get(BASE+'/api/events/status')).json())['currency'];assert after['cash']==before['cash']+1000 and after['golden']==before['golden']-2000
  await page.reload(wait_until='domcontentloaded');await page.get_by_test_id('m8-pvp').wait_for(timeout=90000);await page.get_by_test_id('m8-lobby-checkin').click();await page.get_by_test_id('events-tab-supplies').click();await page.get_by_test_id('events-convert-retry').click();await page.wait_for_function('()=>!document.querySelector("[data-testid=events-convert-retry]")')
  final=(await (await context.request.get(BASE+'/api/events/status')).json())['currency'];assert final==after,(before,after,final);checks.append('lost_ack_reload_retry_paid_once')
  await page.screenshot(path=str(OUT/('supplies-'+SUFFIX+'.png')))
  await page.set_viewport_size({'width':844,'height':390});await page.wait_for_timeout(1000);await page.screenshot(path=str(OUT/('supplies-mobile-'+SUFFIX+'.png')))
  clipped=await page.locator('.m8-events-body').evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1}');assert not clipped
  checks.append('landscape_mobile_panel_fits')
  result=dict(base=BASE,qa_username=user,checks=checks,visual=visual,wallets=dict(before=before,after=after,retry=final),errors=errors,http_failures=failures,console_errors=console_errors)
  (OUT/('ui-'+SUFFIX+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(result,ensure_ascii=False),flush=True)
  await browser.close();assert not errors and not failures,(errors,failures)
  assert len(console_errors)==1 and 'net::ERR_FAILED' in console_errors[0],console_errors
if __name__ == '__main__':
 asyncio.run(main())
