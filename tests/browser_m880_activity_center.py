"""M880 ActivityCenter source-shape and side-effect-free route smoke."""
import asyncio, json, mimetypes, os, secrets, time
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE, GUARD

OUT=Path(os.getenv('M880_QA_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-baseline'))
LOCAL=os.getenv('M880_LOCAL_UI','1')=='1'
ROOT=Path(os.getenv('M880_LOCAL_ROOT',str(Path(__file__).resolve().parents[1])))
SIZES=((1280,800),(1024,768),(800,600))
SOURCE_GEOMETRY={'lstAct':(47,83,204,392),'vboxQuest':(283,76,476,406),'btnGoTo':(462,450,100,33)}

async def main():
 OUT.mkdir(parents=True,exist_ok=True);report={'local':LOCAL,'screens':[],'errors':[],'blockedWrites':[],'build':None}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def route(route):
   req=route.request;path=urlsplit(req.url).path.lower()
   if req.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.mp4','.webm')):
    await route.abort();return
   if LOCAL and path.startswith('/html5/'):
    rel=path.lstrip('/')
    if rel=='html5/':rel='html5/index.html'
    local=ROOT/'www'/Path(rel)
    if local.is_file():
     body=local.read_bytes()
     if rel.endswith('/app.js'):body+=b'\nwindow.__bbqa={client,outsideUI};'
     await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=body);return
   await route.continue_()
  await context.route('**/*',route)
  username='qa_m880_activity_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
  response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
  assert response.status==200 and (await response.json()).get('success'),'Disposable QA account registration failed'
  page=await context.new_page();page.on('pageerror',lambda err:report['errors'].append(str(err)[:300]))
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
  await page.wait_for_function("()=>window.__bbqa?.client",timeout=45000)
  await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
  await page.evaluate(GUARD)
  await page.evaluate(GUARD)
  report['build']=await page.locator('meta[name=bb-runtime-build]').get_attribute('content')
  await page.evaluate("async()=>{const ui=__bbqa.outsideUI;ui.eventsTab='activities';await ui.navigate('events',true)}")
  await page.wait_for_function("()=>__bbqa.outsideUI.screen==='events'&&__bbqa.outsideUI.eventsTab==='activities'&&__bbqa.outsideUI.controller?.data&&!__bbqa.outsideUI.controller.loading",timeout=45000)
  await page.wait_for_timeout(300)
  for width,height in SIZES:
   await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(250)
   await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.viewKey=null;c.render()}")
   measurement=await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI,c=ui.controller,root=c.root,vis=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden',box=e=>{const r=e?.getBoundingClientRect();return r?{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}:null},rows=[...root.querySelectorAll('[data-activity]')].map(row=>({id:row.dataset.activity,label:row.innerText.trim(),selected:row.querySelector('button')?.getAttribute('aria-pressed')})),nativeIds=['lstAct','vboxQuest','btnGoTo','cbSelected','_ActivityCenterFrame_Text3','lblTimeCount'].map(id=>{const n=c.q?.(id);return {id,found:!!n,visible:vis(n),rect:box(n)}}),images=[...root.querySelectorAll('img')],name=c.q?.('lblActName')?.textContent||root.querySelector('.m856-activity-details h2')?.textContent||'';return {screen:ui.screen,controller:c.constructor?.name,component:root.dataset.component||null,nativeClass:root.dataset.nativeClass||root.dataset.className||null,root:box(root),customPanel:!!root.querySelector('.m856-activity-panel'),customList:!!root.querySelector('.m834-activity-list'),activityCount:rows.length,rows,nativeIds,filterVisible:vis(root.querySelector('[data-testid="activity-filter"]')),selectedId:String(c.selectedActivity?.nId||''),selectedName:name,route:c.route||null,goDisabled:!!c.goButton?.disabled,details:c.detail?.innerText||root.querySelector('.m856-activity-details')?.innerText||'',imageCount:images.length,brokenImages:images.filter(i=>i.complete&&!i.naturalWidth).length,scrollables:[...root.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+3&&getComputedStyle(e).overflowY!=='visible').slice(0,8).map(e=>({class:e.className,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,scrollTop:e.scrollTop,rect:box(e)}))}}''')
   scale=measurement['root']['w']/812
   geometry=[]
   by_id={entry['id']:entry for entry in measurement['nativeIds']}
   for native_id,source_rect in SOURCE_GEOMETRY.items():
    actual=by_id[native_id]['rect'];expected=[round(value*scale) for value in source_rect]
    relative=[actual['x']-measurement['root']['x'],actual['y']-measurement['root']['y'],actual['w'],actual['h']]
    geometry.append({'id':native_id,'sourceScaled':expected,'actualRelative':relative,'maxDelta':max(abs(a-b) for a,b in zip(expected,relative))})
   measurement['sourceGeometry']=geometry
   measurement['nativeVisibility']={entry['id']:entry['visible'] for entry in measurement['nativeIds']}
   measurement['nativeShapePass']=measurement['component']=='ActivityCenterFrame' and not measurement['customPanel'] and not measurement['customList'] and measurement['activityCount']==23 and all(by_id[i]['visible'] for i in ('lstAct','vboxQuest','btnGoTo')) and all(not by_id[i]['visible'] for i in ('cbSelected','_ActivityCenterFrame_Text3','lblTimeCount')) and all(item['maxDelta']<=2 for item in geometry)
   await page.screenshot(path=str(OUT/f'activity-{width}x{height}.png'),full_page=True)
   routeChecks=[]
   rows=page.locator('[data-activity] button')
   n=await rows.count()
   for i in range(n):
    button=rows.nth(i);await button.click();await page.wait_for_timeout(20)
    routeChecks.append(await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller;return {id:Number(c.selectedActivity?.nId)||null,type:Number(c.selectedActivity?.nType)||null,name:c.q?.('lblActName')?.textContent||c.activityDetails?.querySelector('h2')?.textContent||'',requiredLevel:c.q?.('lblStartLevel')?.textContent||'',time:c.q?.('lblActTime')?.textContent||'',route:c.route||null,goDisabled:!!c.goButton?.disabled,hasRules:c.rulesButton?!c.rulesButton.hidden:false,details:c.detail?.innerText?.slice(0,250)||c.activityDetails?.innerText?.slice(0,250)||''}}'''))
   measurement['routeChecks']=routeChecks;measurement['allRowsSelectable']=len(routeChecks)==measurement['activityCount'] and all(x['name'] for x in routeChecks)
   measurement['untranslatedDetails']=[{'id':x['id'],'name':x['name'],'text':re.findall(r'[\u3400-\u9fff]+',x['details'])} for x in routeChecks if re.search(r'[\u3400-\u9fff]',x['details'])]
   measurement['localizationPass']=not measurement['untranslatedDetails']
   selected=await page.locator('[data-activity] button[aria-pressed="true"]').count()
   measurement['selectionStatePass']=selected==1 and measurement['allRowsSelectable']
   measurement['pass']=measurement['nativeShapePass'] and measurement['selectionStatePass'] and measurement['localizationPass'] and measurement['brokenImages']==0
   report['screens'].append(measurement)
  (OUT/'activity-center.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  await browser.close()
 print(json.dumps({'local':report['local'],'build':report['build'],'viewports':len(report['screens']),'counts':[s['activityCount'] for s in report['screens']],'custom':[s['customPanel'] for s in report['screens']],'geometryMaxDelta':[[g['maxDelta'] for g in s['sourceGeometry']] for s in report['screens']],'selection':[s['selectionStatePass'] for s in report['screens']],'localization':[s['localizationPass'] for s in report['screens']],'untranslated':[s['untranslatedDetails'] for s in report['screens']],'pass':[s['pass'] for s in report['screens']],'errors':report['errors'],'blockedWrites':report['blockedWrites'],'output':str(OUT)},ensure_ascii=False))

if __name__=='__main__':asyncio.run(main())
