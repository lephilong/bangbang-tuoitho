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
   # Preserve the real document connection/address space for loopback WS.
   if req.resource_type=='document':
    await route.continue_();return
   if not LOCAL and path.endswith('/app.js'):
    response=await route.fetch()
    await route.fulfill(response=response,body=await response.text()+'\nwindow.__bbqa={client,outsideUI};');return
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
  page.on('console',lambda msg:report.setdefault('consoleErrors',[]).append(msg.text[:300]) if msg.type=='error' and len(report.get('consoleErrors',[]))<12 else None)
  page.on('response',lambda res:report.setdefault('failedResponses',[]).append({'status':res.status,'path':urlsplit(res.url).path[:120]}) if res.status>=400 and len(report.get('failedResponses',[]))<20 else None)
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
  await page.wait_for_function("()=>window.__bbqa?.client",timeout=45000)
  try: await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
  except Exception:
   report['bootState']=await page.evaluate("()=>{const c=window.__bbqa?.client;return c?{phase:c.state.phase,playPhase:c.state.play?.phase,busy:c.state.play?.busy,error:c.state.play?.error,accountId:c.state.accountId,loggedIn:!!c.session,loaded:window.__bbqa?.outsideUI?.loaded,screen:window.__bbqa?.outsideUI?.screen}:null}")
   report['bootDetail']=await page.evaluate("()=>({message:__bbqa.client.state.message,stages:__bbqa.client.state.stages,generation:__bbqa.client.generation})")
   (OUT/'boot-state.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
   await browser.close()
   raise
  await page.evaluate('()=>window.__bbqa.outsideUI.ready')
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
   measurement['goButtonChecks']=await page.evaluate(r'''async()=>{
    const c=__bbqa.outsideUI.controller,client=c.client,{activityAvailability}=await import('./m834_activities.js'),{sourceCompetition}=await import('./m834_original_rules.js');
    const old={phase:client.state.play.phase,level:client.state.meta.character.level,clock:client.lastClock,onNavigate:c.onNavigate};
    const calls=[];c.onNavigate=route=>calls.push(String(route));
    const base=Date.UTC(2026,11,14)/1000;
    const findWindow=id=>{for(let sec=base;sec<base+9*86400;sec+=60)if(sourceCompetition(id,sec)?.inWindow)return sec;return null};
    const check=(row,phase='lobby',level=99,seconds=base,clockAvailable=true)=>{
      client.state.play.phase=phase;client.state.meta.character.level=level;
      client.lastClock=clockAvailable?{packet:{serverTimeSeconds:seconds},receivedAt:performance.now()}:null;
      c.selectedActivity=row;c.render();c.refresh();calls.length=0;
      const sec=clockAvailable?seconds:null,hour=sec===null?null:Math.floor(sec/3600+7)%24;
      const available=activityAvailability(row,{phase,level,hour,serverSeconds:sec});
      const expected=available.route||available.detailsRoute||null,disabled=!!c.goButton.disabled;
      c.goButton.click();return{id:Number(row.nId),expected,actual:c.route||null,disabled,calls:[...calls],message:available.message||'',detailsRoute:available.detailsRoute||null,
        pass:(expected===null?disabled&&calls.length===0:!disabled&&calls.length===1&&calls[0]===expected&&c.route===expected)};
    };
    const all=[];
    for(const row of c.activities){const sec=sourceCompetition(row.nId)?findWindow(row.nId):row.nId===39?5*3600:base;
      all.push(check(row,'lobby',99,sec??base,true));}
    const special=[];special.push({case:'scene_disabled',...check(c.activities.find(x=>x.nId===4),'scene',99,findWindow(4),true)});
    special.push({case:'low_level_disabled',...check(c.activities.find(x=>x.nId===3),'lobby',2,findWindow(3),true)});
    special.push({case:'rank_clock_unsynced_disabled',...check(c.activities.find(x=>x.nId===39),'lobby',99,base,false)});
    special.push({case:'scheduled_event_details_route',...check(c.activities.find(x=>x.nId===4),'lobby',99,base,true)});
    client.state.play.phase=old.phase;client.state.meta.character.level=old.level;client.lastClock=old.clock;c.onNavigate=old.onNavigate;c.refresh();
    return{all,special,pass:all.length===23&&all.every(x=>x.pass)&&special.every(x=>x.pass)};
   }''')
   measurement['pass']=measurement['pass'] and measurement['goButtonChecks']['pass']
   report['screens'].append(measurement)
  report['blockedWrites']=await page.evaluate("()=>Object.entries(__bbqa.shopGuard||{}).filter(([key,value])=>['applyShop','transactionApply','nativePurchase','purchaseCosmetic','useCosmetic','requestApply'].includes(key)&&value>0).map(([action,count])=>({action,count}))")
  (OUT/'activity-center.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  await browser.close()
 print(json.dumps({'local':report['local'],'build':report['build'],'viewports':len(report['screens']),'counts':[s['activityCount'] for s in report['screens']],'custom':[s['customPanel'] for s in report['screens']],'geometryMaxDelta':[[g['maxDelta'] for g in s['sourceGeometry']] for s in report['screens']],'selection':[s['selectionStatePass'] for s in report['screens']],'localization':[s['localizationPass'] for s in report['screens']],'goCallbacks':[s['goButtonChecks']['pass'] for s in report['screens']],'untranslated':[s['untranslatedDetails'] for s in report['screens']],'pass':[s['pass'] for s in report['screens']],'errors':report['errors'],'blockedWrites':report['blockedWrites'],'output':str(OUT)},ensure_ascii=False))
 if len(report['screens'])!=3 or not all(s['pass'] for s in report['screens']) or report['errors'] or report['blockedWrites']:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
