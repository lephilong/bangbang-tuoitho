"""Actual public HTML/modules/assets; no room, match or economy mutation."""
import asyncio, json, os, secrets, time
from pathlib import Path
from playwright.async_api import async_playwright

BASE='https://bangbang.goltong.io.vn'
OUT=Path(os.getenv('M880_PUBLIC_ROOM_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m880\room-public-final'))

async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 report={'target':BASE,'localUiOverrides':False,'screens':[],'errors':[],'blockedRoomWrites':[]}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def no_media(route):
   if route.request.resource_type=='media' or route.request.url.split('?',1)[0].lower().endswith(('.mp3','.ogg','.wav','.mp4','.webm')):await route.abort()
   else:await route.continue_()
  await context.route('**/*',no_media)
  username='qa_m880_public_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
  response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
  assert response.status==200 and (await response.json()).get('success')
  page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:200]))
  async def expose(route):
   res=await route.fetch()
   await route.fulfill(response=res,body=await res.text()+'\nwindow.__bbqa={client,outsideUI};')
  await page.route('**/app.js?*',expose)
  try:
   await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
   await page.wait_for_function("()=>window.__bbqa?.client.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=120000)
   await page.evaluate('()=>__bbqa.client.ensureRoomSupport()')
   await page.evaluate('()=>__bbqa.outsideUI.ready')
   await page.bring_to_front()
   report['build']=await page.locator('meta[name=bb-runtime-build]').get_attribute('content')
   assert report['build']=='bb-dark-activities-rooms-m880-20261230'
   await page.evaluate('''()=>{const c=__bbqa.client,old=c.roomCommand.bind(c);window.__bbqa.roomWrites=[];c.roomCommand=(action,...args)=>{if(!['status','list','subscribe'].includes(action)){__bbqa.roomWrites.push(action);throw Error('QA blocked room mutation')}return old(action,...args)}}''')
   await page.evaluate("()=>__bbqa.outsideUI.navigate('hall',true)")
   for width,height in ((1280,800),(1024,768),(800,600)):
    await page.set_viewport_size({'width':width,'height':height})
    await page.locator('[data-testid="m84-find-room"]').click()
    await page.wait_for_function('''()=>{const r=document.querySelector('[data-testid="room-access-native-frame"]'),b=r?.querySelector('[data-native-id="btnConfirm"]')?.getBoundingClientRect();return r&&b?.width>0&&[...r.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)}''',polling=100,timeout=30000)
    await page.locator('[data-testid="m84-find-room-id"]').fill('123')
    await page.locator('[data-testid="m84-find-room-confirm"]').click()
    measured=await page.evaluate('''()=>{const root=document.querySelector('[data-testid="room-access-native-frame"]'),r=root.getBoundingClientRect(),scale=r.width/358,expected={txtRoomId:[74,82,210,35],txtPassword:[74,148,210,35],btnConfirm:[119,206,120,35],btnCancel:[319,15,24,24]},nodes=Object.entries(expected).map(([id,want])=>{const n=root.querySelector(`[data-native-id="${id}"]`),b=n.getBoundingClientRect(),got=[(b.x-r.x)/scale,(b.y-r.y)/scale,b.width/scale,b.height/scale];return{id,maxDelta:Math.max(...got.map((v,i)=>Math.abs(v-want[i])))*scale}});return{viewport:[innerWidth,innerHeight],rect:{x:r.x,y:r.y,w:r.width,h:r.height},nodes,imageCount:root.querySelectorAll('img').length,noClip:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,roomWrites:__bbqa.roomWrites.length}}''')
    measured['pass']=measured['noClip'] and max(n['maxDelta'] for n in measured['nodes'])<=1 and measured['roomWrites']==0
    await page.screenshot(path=str(OUT/f'find-room-{width}x{height}.png'))
    await page.keyboard.press('Escape')
    assert await page.evaluate('()=>!__bbqa.outsideUI.findShade')
    report['screens'].append(measured)
   report['blockedRoomWrites']=await page.evaluate('()=>__bbqa.roomWrites')
  except Exception as e:
   report['failure']=str(e)[:500]
   report['boot']=await page.evaluate('()=>window.__bbqa?{phase:__bbqa.client.state.phase,message:__bbqa.client.state.message,screen:__bbqa.outsideUI.screen}:null')
  finally:await browser.close()
 report['pass']=len(report['screens'])==3 and all(s['pass'] for s in report['screens']) and not report['errors'] and not report['blockedRoomWrites'] and not report.get('failure')
 (OUT/'public-room.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps(report,ensure_ascii=False))
 if not report['pass']:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
