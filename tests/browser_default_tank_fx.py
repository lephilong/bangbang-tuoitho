import asyncio,json,os,secrets,time
from pathlib import Path
from playwright.async_api import async_playwright
BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:3399')
OUT=Path(os.getenv('BB_TEST_OUTPUT','test-results/default-fx'));OUT.mkdir(parents=True,exist_ok=True)
async def main():
 errors=[];failures=[];console_errors=[]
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
  page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
  page.on('response',lambda r:failures.append({'status':r.status,'url':r.url.split('?')[0]}) if r.status>=400 else None)
  async def inject(route):
   response=await route.fetch()
   await route.fulfill(response=response,body=(await response.text())+'\nwindow.__qa={client,outsideUI,getBattleView:()=>battleView};')
  await page.route('**/app.js?*',inject,times=1)
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded')
  await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
  print('lobby-visible',flush=True)
  await page.wait_for_function('()=>__qa.client.state.phase==="ready"&&!__qa.client.state.play.busy',timeout=60000)
  await page.evaluate("""async()=>{
   await __qa.client.saveBotSetup({mode:'pk_robo',allies:[1,1,1,1],enemies:[1,1,1,1,1],bot_ai:'legacy',bot_ai_allies:'legacy',bot_ai_enemies:'legacy',bot_guild:false,bot_military:false,bot_crystals:false});
   await __qa.client.createRoom();
   try{await __qa.client.startMatch();}catch(error){
    if(!error.message.includes('bước chọn tank'))throw error;
    const end=performance.now()+60000;
    while(__qa.client.state.play.phase!=='selecting'&&performance.now()<end)await new Promise(r=>setTimeout(r,250));
    if(__qa.client.state.play.phase!=='selecting')throw error;
   }
   await __qa.client.selectTank(10000104);await __qa.client.confirmTank();
  }""")
  print('match-requested',flush=True)
  await page.wait_for_function('()=>__qa.client.state.play.phase==="scene"&&__qa.client.canControl()',timeout=360000)
  print(json.dumps(dict(step='pk_5v5_entered')),flush=True)
  await page.wait_for_function('()=>[...__qa.getBattleView().drawnResources.values()].some(r=>r.kind==="buff"&&r.templateId===15001&&r.objectId===__qa.client.combat.selfObjectId)',timeout=30000)
  actualFx=await page.evaluate('()=>({build:document.querySelector("meta[name=bb-runtime-build]").content,halo:[...__qa.getBattleView().drawnResources.values()].filter(r=>r.templateId===15001&&r.objectId===__qa.client.combat.selfObjectId).map(r=>({source:r.presentationSource,consumer:r.timelineConsumer})),ready:__qa.getBattleView().prepared.m83BattleHalo.readyBuffIds})')
  print(json.dumps({'actualFx':actualFx}),flush=True)
  canvas=page.locator('#battle-canvas')
  await canvas.click(position={'x':600,'y':400})
  await page.wait_for_timeout(5000)
  before=await page.evaluate('()=>__qa.client.combat.actors[String(__qa.client.combat.selfObjectId)]')
  await page.keyboard.down('w');await page.wait_for_timeout(2000);await page.keyboard.up('w')
  await page.keyboard.down('d');await page.wait_for_timeout(2000);await page.keyboard.up('d')
  await page.wait_for_timeout(15000)
  await page.evaluate('()=>{const v=__qa.getBattleView();v.frameTimes=[];v.drawTimes=[];}')
  await page.wait_for_timeout(30000)
  stats=await page.evaluate('()=>{const s=bbM8.snapshot();return {phase:s.phase,play:s.play.phase,pingMs:__qa.client.state.latencyMs,view:s.view,input:__qa.client.inputStats}}')
  assert stats['input']['sentMove']>0,stats['input']
  # Reconnect through the normal client; the shared room must retain scene identity.
  scene=await page.evaluate('()=>__qa.client.state.play.scene.sceneId')
  await asyncio.wait_for(page.evaluate('()=>__qa.client.disconnect()'),45)
  await page.wait_for_timeout(500)
  offline=await page.evaluate('()=>({visible:!__qa.getBattleView().roboHud.connection.hidden,text:__qa.getBattleView().roboHud.connection.textContent})')
  assert offline['visible'] and 'Đang kết nối lại' in offline['text'],offline
  await asyncio.wait_for(page.evaluate('()=>__qa.client.connect()'),120)
  await page.wait_for_function('()=>__qa.client.state.play.phase==="scene"&&__qa.client.canControl()',timeout=360000)
  assert await page.evaluate('()=>__qa.client.state.play.scene.sceneId')==scene
  print(json.dumps(dict(step='reconnect_same_scene')),flush=True)
  await page.screenshot(path=str(OUT/('hud-'+('domain' if BASE.startswith('https:') else 'staging')+'.png')))
  assert await page.evaluate('()=>__qa.getBattleView().roboHud.connection.hidden')
  await page.evaluate('()=>__qa.client.leaveRoom()')
  await page.get_by_test_id('m8-pvp').wait_for(timeout=30000)
  result=dict(base=BASE,qa_username=username,actualFx=actualFx,stats=stats,errors=errors,http_failures=failures,console_errors=console_errors)
  name='domain' if BASE.startswith('https:') else 'staging'
  (OUT/('battle-'+name+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
  print(json.dumps(dict(step='finished',frameIntervalMs=stats['view']['frameIntervalMs'],drawMs=stats['view']['drawMs'],pingMs=stats['pingMs'],input=stats['input'],errors=errors,http_failures=failures)),flush=True)
  await browser.close()
  assert not errors,errors
  assert not console_errors,console_errors
  assert not failures,failures
if __name__ == '__main__':
 asyncio.run(main())
