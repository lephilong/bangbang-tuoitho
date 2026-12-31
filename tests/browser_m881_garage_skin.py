"""Public gara/skin rendering, plus isolated non-persistent ownership fixtures."""
import asyncio, hashlib, json, mimetypes, os, secrets, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

ROOT=Path(os.getenv('M881_LOCAL_ROOT',str(Path(__file__).resolve().parents[1])))
BASE=os.getenv('BB_TEST_URL','https://bangbang.goltong.io.vn').rstrip('/')
OUT=Path(os.getenv('M881_GARAGE_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m881\garage'))
SIZES=((1280,800),(1024,768),(800,600))
PUBLIC_ONLY=os.getenv('M881_PUBLIC_ONLY')=='1'

async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 report={'target':('public production; unchanged deployed garage module' if PUBLIC_ONLY else 'public production; local candidate garage module'),'screens':[],
         'blockedWrites':[],'blockedTelemetry':0,'allowedAuthPosts':[],'errors':[],'candidateModule':None,'build':None,'accountCreated':False}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def route(r):
   req=r.request;path=urlsplit(req.url).path.lower()
   if req.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):
    await r.abort();return
   if path=='/cdn-cgi/rum':
    report['blockedTelemetry']+=1;await r.abort();return
   if req.method.upper() in {'POST','PUT','PATCH','DELETE'} and path in {'/api/session','/api/bots/get'}:
    # The app's read-only session bootstrap is required after the disposable
    # QA account registration; it does not alter game state.
    report['allowedAuthPosts'].append(path);await r.continue_();return
   if req.method.upper() in {'POST','PUT','PATCH','DELETE'}:
    report['blockedWrites'].append({'method':req.method,'path':path[:120]});await r.abort();return
   if path.endswith('/html5/m8_garage.js'):
    expected=(ROOT/'www/html5/m8_garage.js').read_bytes()
    if PUBLIC_ONLY:
     response=await r.fetch();raw=await response.body();assert raw==expected,'Published garage module differs from the accepted candidate'
     report['candidateModule']={'url':req.url,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'source':'unchanged network body'}
     await r.fulfill(response=response,body=raw);return
    report['candidateModule']={'url':req.url,'sha256':hashlib.sha256(expected).hexdigest(),'bytes':len(expected),'source':'local candidate'}
    await r.fulfill(status=200,content_type='text/javascript',headers={'Cache-Control':'no-store'},body=expected);return
   if path.endswith('/html5/app.js'):
    response=await r.fetch();raw=await response.body()
    report['appModule']={'url':req.url,'status':response.status,'sha256':hashlib.sha256(raw).hexdigest()}
    await r.fulfill(response=response,body=raw+b'\nwindow.__bbqa={client,outsideUI};');return
   await r.continue_()
  await context.route('**/*',route)
  username='qa_m881_garage_'+str(int(time.time()))+secrets.token_hex(3);password=secrets.token_urlsafe(20)
  registration=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
  assert registration.status==200 and (await registration.json()).get('success'),'Disposable public QA account registration failed'
  report['accountCreated']=True
  page=await context.new_page()
  page.on('pageerror',lambda err:report['errors'].append(str(err)[:350]))
  try:
   await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
   await page.wait_for_function('()=>window.__bbqa?.client&&window.__bbqa?.outsideUI',timeout=120000)
   await page.wait_for_function("()=>__bbqa.client.state.phase==='ready'&&!__bbqa.client.state.play.busy&&__bbqa.outsideUI.ready",timeout=120000)
   report['build']=await page.locator('meta[name=bb-runtime-build]').get_attribute('content')
   await page.evaluate("async()=>{await __bbqa.outsideUI.navigate('garage',true)}")
   await page.wait_for_function("()=>__bbqa.outsideUI.screen==='garage'&&__bbqa.outsideUI.controller?.constructor?.name==='M8Garage'&&!!__bbqa.outsideUI.controller.snapshot?.meta",timeout=45000)
   for width,height in SIZES:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(250)
    if not await page.locator('[data-testid=garage-skins-dialog]').count():
     await page.locator('[data-testid=garage-skins-open]').click()
    await page.locator('[data-testid=garage-skins-dialog]').wait_for(timeout=12000)
    await page.wait_for_function("()=>[...document.querySelectorAll('[data-testid=garage-skins-dialog] img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
    actual=await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI,c=ui.controller,d=document.querySelector('[data-testid="garage-skins-dialog"]'),count=d.querySelector('[data-testid="garage-skin-owned-count"]'),r=d.getBoundingClientRect(),imgs=[...d.querySelectorAll('img')],owned=new Set((c.snapshot.meta.containers?.['6']?.items||[]).filter(x=>x.count>0).map(x=>Number(x.templateId))),expected=new Set((c.catalog.skins||[]).filter(s=>s.tankId===c.snapshot.meta.tanks.find(t=>t.uuid===c.selectedUuid)?.tankId&&owned.has(Number(s.itemId))).map(s=>Number(s.itemId))).size;return{frame:{x:r.x,y:r.y,w:r.width,h:r.height},insideViewport:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,brokenImages:imgs.filter(i=>!i.naturalWidth).length,imageCount:imgs.length,renderedCount:Number(count?.dataset.skinCount),countText:count?.textContent?.trim()||'',expectedCount:expected,activeCardCount:d.querySelectorAll('.m85-skin-card img[alt="Đang dùng"]').length,cardCount:d.querySelectorAll('.m85-skin-card').length,routeScreen:ui.screen}}''')
    await page.screenshot(path=str(OUT/f'garage-skin-real-{width}x{height}.png'),full_page=True)
    actual['realStatePass']=actual['renderedCount']==actual['expectedCount'] and actual['insideViewport'] and actual['brokenImages']==0
    # Build a non-persistent, page-local fixture from existing catalog skins and
    # original art. It is never submitted to the server. Native snapshots keep
    # arriving while images decode; isolate update() only for this synthetic view
    # so a real account refresh cannot overwrite the two-skin fixture.
    # The previous real-state assertions run with the original update method.
    fixture=await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI,c=ui.controller,meta=c.snapshot.meta,definitions=c.catalog.skins||[],candidates=c.assets.presentation?.skinCandidates||{};let chosen=null;for(const [tankId,rows] of Object.entries(candidates)){const ready=rows.filter(x=>definitions.some(s=>Number(s.tankId)===Number(tankId)&&Number(s.itemId)===Number(x.itemId)&&s.ready)&&c.catalog.items?.[String(x.itemId)]);const groups=new Map();for(const row of ready){const a=groups.get(Number(row.quality))||[];if(!a.some(x=>Number(x.itemId)===Number(row.itemId)))a.push(row);groups.set(Number(row.quality),a)}const pair=[...groups].find(([,a])=>a.length>=2);if(pair){chosen={tankId:Number(tankId),quality:pair[0],rows:pair[1].slice(0,2)};break}}if(!chosen)throw Error('No source-ready same-quality catalog pair for the synthetic view');let tank=meta.tanks.find(x=>Number(x.tankId)===chosen.tankId);let syntheticTank=false;if(!tank){tank={uuid:'m881-fixture-tank',tankId:chosen.tankId,level:1,strengthenLevel:0,containerType:0,selected:false,externalId:Number(chosen.rows[0].externalId)};syntheticTank=true}const first=chosen.rows[0],second=chosen.rows[1],orig=c.snapshot,originalUuid=c.selectedUuid;const tanks=meta.tanks.filter(x=>x.uuid!==tank.uuid).map(x=>({...x}));if(syntheticTank)tanks.push(tank);else tanks.push({...tank,externalId:Number(first.externalId)});const containers={...(meta.containers||{})};const old=containers['6']||{};containers['6']={...old,items:[{uuid:'m881-fixture-a1',templateId:Number(first.itemId),count:1,lifeTime:0},{uuid:'m881-fixture-a2',templateId:Number(first.itemId),count:1,lifeTime:0},{uuid:'m881-fixture-b',templateId:Number(second.itemId),count:1,lifeTime:0}]};const nextMeta={...meta,revision:Number(meta.revision||0)+700001,containers,tanks};c.__m881FixtureUpdate=c.update;c.update=()=>{};c.snapshot={...orig,meta:nextMeta};c.selectedUuid=tank.uuid;c.dialog='skins';c.skinQuality=chosen.quality;c.skinScroll=0;c.status='';c.render();return{restoreSnapshot:orig,restoreUuid:originalUuid,quality:chosen.quality,itemA:Number(first.itemId),itemB:Number(second.itemId),externalA:Number(first.externalId),fixtureTank:syntheticTank}}''')
    await page.wait_for_function("()=>[...document.querySelectorAll('[data-testid=garage-skins-dialog] img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
    synthetic=await page.evaluate(r'''f=>{const c=__bbqa.outsideUI.controller,d=document.querySelector('[data-testid="garage-skins-dialog"]'),count=d.querySelector('[data-testid="garage-skin-owned-count"]'),cards=[...d.querySelectorAll('.m85-skin-card')],a=cards.filter(x=>Number(x.dataset.skinItemId)===f.itemA),b=cards.filter(x=>Number(x.dataset.skinItemId)===f.itemB),unowned=cards.filter(x=>Number(x.dataset.skinItemId)>0&&!new Set([f.itemA,f.itemB]).has(Number(x.dataset.skinItemId))),active=a.some(x=>!!x.querySelector('img[alt="Đang dùng"]')),unownedSafe=unowned.every(x=>!x.querySelector('button[data-testid^="garage-skin-"]')&&(x.textContent.includes('Chưa sở hữu')||/\d+\s*\/\s*\d+/.test(x.textContent)));const r=d.getBoundingClientRect(),imgs=[...d.querySelectorAll('img')];return{renderedCount:Number(count?.dataset.skinCount),countText:count?.textContent?.trim()||'',distinctCardA:a.length,distinctCardB:b.length,activeOwnedSkin:active,unownedCount:unowned.length,unownedHasNoEquip:unownedSafe,frame:{x:r.x,y:r.y,w:r.width,h:r.height},insideViewport:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,brokenImages:imgs.filter(i=>!i.naturalWidth).length,imageCount:imgs.length,fixtureQuality:f.quality,fixtureUsesExistingCatalogArt:true,fixtureOnlyNativeUpdatesPaused:true}}''',fixture)
    await page.screenshot(path=str(OUT/f'garage-skin-fixture-{width}x{height}.png'),full_page=True)
    synthetic['pass']=synthetic['renderedCount']==2 and synthetic['distinctCardA']==1 and synthetic['distinctCardB']==1 and synthetic['activeOwnedSkin'] and synthetic['unownedHasNoEquip'] and synthetic['insideViewport'] and synthetic['brokenImages']==0
    await page.evaluate('f=>{const c=__bbqa.outsideUI.controller;c.update=c.__m881FixtureUpdate;delete c.__m881FixtureUpdate;c.snapshot=f.restoreSnapshot;c.selectedUuid=f.restoreUuid;c.dialog=null;c.skinQuality=0;c.render()}',fixture)
    report['screens'].append({'viewport':[width,height],'real':actual,'fixture':synthetic,'pass':actual['realStatePass'] and synthetic['pass']})
   if report['candidateModule'] is None:raise AssertionError('Candidate m8_garage.js was not requested/served')
   if report['blockedWrites']:raise AssertionError(f"Write attempts were blocked: {report['blockedWrites']}")
   if report['errors']:raise AssertionError(f"Browser errors: {report['errors']}")
   if not all(row['pass'] for row in report['screens']):raise AssertionError('One or more rendered gara/skin assertions failed')
  except Exception as error:
   report['failure']=f'{type(error).__name__}: {str(error)[:500]}'
  finally:
   (OUT/'garage-skin-public.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
   await browser.close()
 print(json.dumps({'build':report['build'],'candidate':report['candidateModule'],'screens':len(report['screens']),'pass':[x.get('pass') for x in report['screens']],'blockedWrites':len(report['blockedWrites']),'errors':report['errors'],'failure':report.get('failure'),'output':str(OUT)},ensure_ascii=False))
 if report.get('failure'):raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
