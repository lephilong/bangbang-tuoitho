"""Exercise the deployed staging FindRoom UI against real private room commands."""
import asyncio, json, os, secrets, time
from pathlib import Path
from playwright.async_api import async_playwright

BASE='http://127.0.0.1:13380'
OUT=Path(os.getenv('M880_FIND_STAGING_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m880\native-find-staging'))

async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 report={'target':'isolated staging','steps':[],'errors':[],'cleanup':[],'assetResponses':[],'assetFailures':[],'consoleErrors':[]}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  pages=[]
  try:
   for i in range(2):
    ctx=await browser.new_context(viewport={'width':1280,'height':800})
    async def no_media(route):
     if route.request.resource_type=='media' or route.request.url.split('?',1)[0].lower().endswith(('.mp3','.ogg','.wav','.mp4','.webm')):await route.abort()
     else:await route.continue_()
    await ctx.route('**/*',no_media)
    username=f'qa_m880_find_{int(time.time())}_{i}_{secrets.token_hex(2)}';password=secrets.token_urlsafe(20)
    res=await ctx.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
    assert res.status==200 and (await res.json()).get('success')
    page=await ctx.new_page();pages.append(page)
    page.on('pageerror',lambda e:report['errors'].append(str(e)[:250]))
    page.on('response',lambda r:report['assetResponses'].append({'url':r.url,'status':r.status}) if any(k in r.url for k in ('326de4a0706','9e2536aade3','assets_m880_room')) else None)
    page.on('requestfailed',lambda r:report['assetFailures'].append({'url':r.url,'error':r.failure}) if any(k in r.url for k in ('326de4a0706','9e2536aade3','assets_m880_room')) else None)
    page.on('console',lambda m:report['consoleErrors'].append(m.text[:250]) if m.type=='error' and len(report['consoleErrors'])<15 else None)
    async def expose(route):
     res=await route.fetch()
     await route.fulfill(response=res,body=await res.text()+'\nwindow.__bbqa={client,outsideUI};')
    await page.route('**/app.js?*',expose)
    await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
    await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=120000)
    await page.evaluate('()=>__bbqa.client.ensureRoomSupport()')
    await page.wait_for_function('()=>__bbqa.client.state.multiplayer.received&&!__bbqa.client.state.play.busy')
    await page.evaluate('()=>__bbqa.outsideUI.ready')
    await page.wait_for_function("()=>__bbqa.outsideUI.loaded&&__bbqa.outsideUI.screen==='lobby'")
   owner,guest=pages
   report['build']=await guest.locator('meta[name=bb-runtime-build]').get_attribute('content')
   assert report['build']=='bb-dark-activities-rooms-m880-20261230'
   await owner.evaluate('()=>__bbqa.client.createRoom({kind:"free",password:"M880JoinA"})')
   await owner.wait_for_function("()=>__bbqa.client.state.play.phase==='room'")
   room=await owner.evaluate('()=>__bbqa.client.state.multiplayer.room')
   await guest.bring_to_front()
   await guest.evaluate("()=>__bbqa.outsideUI.navigate('hall',true)")
   await guest.locator('[data-testid="m81337-hall-refresh"]').click()
   await guest.locator(f'[data-testid="m8-join-{room["room_id"]}"]').click()
   frame=guest.locator('[data-testid="room-access-native-frame"]')
   await frame.wait_for()
   await guest.wait_for_function('''()=>{const r=document.querySelector('[data-testid="room-access-native-frame"]');return r&&[...r.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)}''',polling=100,timeout=30000)
   await guest.wait_for_function('''()=>{const r=document.querySelector('[data-testid="m84-find-room-confirm"]')?.getBoundingClientRect();return r&&r.width>0&&r.height>0}''',polling=100,timeout=30000)
   assert await guest.locator('[data-testid="m84-find-room-id"]').input_value()==room['code']
   assert await guest.locator('[data-testid="m84-find-room-id"]').get_attribute('readonly') is not None
   report['steps'].append('locked hall row opens native password form from authenticated requirement')
   await guest.locator('[data-testid="m84-find-room-password"]').fill('WrongM880')
   await guest.screenshot(path=str(OUT/'find-room-before-confirm.png'))
   report['frame']=await frame.evaluate('''root=>[...root.querySelectorAll('[data-native-id="btnConfirm"],input')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {id:n.dataset.nativeId,rect:{x:r.x,y:r.y,w:r.width,h:r.height},hidden:n.hidden,display:s.display,visibility:s.visibility,background:s.backgroundImage,native:n._native?.description,imageSize:n._native?.imageSize,images:[...n.querySelectorAll('img')].map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight}))}})''')
   await guest.locator('[data-testid="m84-find-room-confirm"]').click(timeout=8000)
   await guest.wait_for_function("()=>!__bbqa.client.state.play.busy&&!!__bbqa.client.state.play.error")
   assert await frame.count()==1 and await guest.evaluate("()=>__bbqa.client.state.play.phase==='lobby'")
   report['steps'].append('native form rejects wrong password and stays open')
   await guest.screenshot(path=str(OUT/'find-room-staging-1280x800.png'))
   await guest.locator('[data-testid="m84-find-room-password"]').fill('M880JoinA')
   await guest.locator('[data-testid="m84-find-room-confirm"]').click()
   await guest.wait_for_function("()=>__bbqa.client.state.play.phase==='room'&&!__bbqa.client.state.play.busy",timeout=30000)
   assert await guest.evaluate('(id)=>__bbqa.client.state.multiplayer.room.room_id===id',room['room_id'])
   assert await frame.count()==0 and await guest.evaluate('()=>!__bbqa.outsideUI.findShade')
   report['steps'].append('native form joins real locked room and disposes on navigation')
   for password in ('M880Changed',''):
    await owner.bring_to_front()
    await owner.locator('[data-testid="room-password"]').click()
    await owner.locator('[data-testid="room-access-password"]').fill(password)
    await owner.locator('[data-testid="room-password-save"]').click()
    await owner.wait_for_function('()=>!__bbqa.outsideUI.findShade&&!__bbqa.client.state.play.busy')
    assert await owner.evaluate('(locked)=>__bbqa.client.state.multiplayer.room.locked===locked',bool(password))
    report['steps'].append('legacy edit saves password' if password else 'legacy edit clears password')
   assert await guest.evaluate('()=>__bbqa.client.state.play.phase')=='room'
  except Exception as e:
   report['failure']=str(e)[:700]
   if len(pages)>1:
    await pages[1].screenshot(path=str(OUT/'find-room-after-failure.png'))
    report['postImages']=await pages[1].evaluate('''()=>[...document.querySelectorAll('[data-testid="room-access-native-frame"] img')].map(i=>({src:i.currentSrc||i.src,complete:i.complete,w:i.naturalWidth,h:i.naturalHeight,loading:i.loading}))''')
    report['postScope']=await pages[1].evaluate('''()=>{const u=__bbqa.outsideUI,c=__bbqa.client;return{phase:c.state.phase,play:c.state.play.phase,busy:c.state.play.busy,screen:u.screen,token:u.screenToken,shade:!!u.findShade,connected:u.findShade?.isConnected,frames:document.querySelectorAll('[data-testid="room-access-native-frame"]').length,contentConnected:u.content.isConnected,error:c.state.play.error}}''')
  finally:
   for i,page in reversed(list(enumerate(pages))):
    try:
     if await page.evaluate("()=>__bbqa?.client.state.play.phase==='room'"):
      await page.evaluate('()=>__bbqa.client.leaveRoom()')
     report['cleanup'].append({'accountIndex':i,'phase':await page.evaluate('()=>__bbqa.client.state.play.phase')})
    except Exception as e:report['errors'].append('cleanup: '+str(e)[:180])
   await browser.close()
 report['pass']=not report.get('failure') and not report['errors'] and len(report['steps'])==5
 (OUT/'native-find-staging.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps(report,ensure_ascii=False))
 if not report['pass']:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
