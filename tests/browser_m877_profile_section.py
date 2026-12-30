"""Read-only profile-history section-name binding baseline for M877."""
import asyncio,json,os,secrets,sys,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE,GUARD

OUT=Path(os.getenv('M877_AUDIT_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m877\profile-section-red'))
REPO=Path(__file__).resolve().parents[1]
LOCAL_UI=os.getenv('M877_LOCAL_UI')=='1'
EXPECTED_BUILD=os.getenv('M877_EXPECT_BUILD')
EXPECT_PARITY=os.getenv('M877_EXPECT_PARITY')=='1'
SIZES=((1280,800),(1024,768),(800,600))

async def main():
 sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
 report={'build':None,'local_ui':LOCAL_UI,'errors':[],'blockedWrites':[],'cases':[],'sizes':SIZES}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def quiet(route):
   path=route.request.url.split('?',1)[0].lower()
   if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):await route.abort()
   else:await route.continue_()
  async def instrument(route):
   response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
  async def local_html(route):
   path=urlsplit(route.request.url).path.lstrip('/');local=REPO/'www'/Path(path or 'index.html')
   if path.startswith('html5/') and local.is_file():
    body=local.read_bytes()
    if path.endswith('/app.js'):body+=b'\nwindow.__bbqa={client,outsideUI};'
    mime='text/javascript' if path.endswith('/app.js') else 'text/html' if path.endswith('.html') else 'application/javascript' if path.endswith('.js') else 'text/css' if path.endswith('.css') else 'application/octet-stream'
    await route.fulfill(status=200,content_type=mime,headers={'Cache-Control':'no-store'},body=body);return
   await route.continue_()
  async def block(route):report['blockedWrites'].append(route.request.url.split('?',1)[0]);await route.abort()
  await context.route('**/*',quiet)
  if LOCAL_UI:await context.route('**/html5/**',local_html)
  else:await context.route('**/app.js?*',instrument)
  for pattern in ('**/api/inventory/**','**/api/shop/purchase','**/api/normalshop/apply','**/api/vip/claim','**/api/vip/activate','**/api/guild/**','**/api/garage/convert','**/api/netzone-events/action'):await context.route(pattern,block)
  username='qa_m877_section_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
  res=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
  assert res.status==200 and (await res.json()).get('success'),'Disposable read-only QA registration failed'
  page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000);await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
  await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000);await page.evaluate(GUARD)
  await page.evaluate("async()=>await __bbqa.outsideUI.navigate('profile')")
  await page.wait_for_function("()=>{const c=__bbqa.client.state.meta?.character,p=__bbqa.outsideUI.controller?.cache?.profile;return !!c&&!!p&&String(p.char_uuid)===String(c.charUuid)}",timeout=45000)
  report['realProfile']=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,p=c.cache.profile;return {uuid:p.char_uuid,state:p.state,elo_section_id:p.elo_section_id,own:String(p.char_uuid)===String(c.client.state.meta?.character?.charUuid),build:document.querySelector('meta[name=bb-runtime-build]')?.content||null}}")
  report['build']=report['realProfile']['build']
  if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,(EXPECTED_BUILD,report['build'])
  report['sectionOracle']=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,sections=c.assets.flowPresentation?.sections||{};return {section18:sections['18']||null,section2:sections['2']||null,unranked:'Chưa xếp hạng',unknown:'Chưa xếp hạng',catalogSectionIds:Object.keys(sections)}}''')
  await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,p=c.cache.profile;window.__m877ProfileOriginal=p;window.__m877Apply=id=>{c.cache.profile={...window.__m877ProfileOriginal,elo_section_id:id};c.render()};window.__m877Apply(18)}''')
  await page.screenshot(path=str(OUT/'profile-section-debug.png'),full_page=True)
  report['debugState']=await page.evaluate("()=>({section:__bbqa.outsideUI.controller.section,screen:__bbqa.outsideUI.screen,profile:!!__bbqa.outsideUI.controller.cache.profile,bodyFrame:document.body.dataset.nativeFrame,classes:[...document.querySelectorAll('[class*=profile]')].slice(0,12).map(x=>x.className),errors:window.__bbqa.outsideUI.controller.errors||[]})")
  report['sourceDom']=await page.evaluate(r'''()=>{const h=document.querySelector('.m84-public-profile .m84-profile-history'),entries=performance.getEntriesByType('resource').map(x=>x.name).filter(x=>/m84_profile|profile/i.test(x));return {historyOuterHTML:h?.outerHTML?.slice(0,5000)||null,values:[...(h?.querySelectorAll('.m84-native-value')||[])].map(x=>({text:x.textContent.trim(),style:x.getAttribute('style'),box:(()=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()})),labels:[...(h?.querySelectorAll('.m84-native-label')||[])].map(x=>({text:x.textContent.trim(),style:x.getAttribute('style')})),moduleResources:entries.slice(-30)}}''')
  (OUT/'profile-section-debug.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  await page.wait_for_function("()=>document.querySelector('.m84-public-profile .m84-profile-history .m84-native-value')",timeout=15000)
  measure=r'''()=>{const h=document.querySelector('.m84-public-profile .m84-profile-history'),b=h?.querySelector('.m84-native-value'),head=h?.querySelector('.m84-native-label'),r=b?.getBoundingClientRect(),hr=h?.getBoundingClientRect(),ar=head?.getBoundingClientRect();return {text:b?.textContent?.trim()||'',heading:head?{text:head.textContent.trim(),x:ar.x-hr.x,y:ar.y-hr.y,w:ar.width,h:ar.height,fontSize:getComputedStyle(head).fontSize,align:getComputedStyle(head).textAlign}:null,value:{x:r?.x-hr.x,y:r?.y-hr.y,w:r?.width,h:r?.height,left:b?.style.left,top:b?.style.top},history:{x:hr?.x,y:hr?.y,w:hr?.width,h:hr?.height,left:h?.style.left,top:h?.style.top}}}'''
  for case in ((18,'Thách Đấu','qw special-case'),(2,report['sectionOracle']['section2']['name'],'flow section catalog'),(0,report['sectionOracle']['unranked'],'source unranked fallback'),(999999,report['sectionOracle']['unknown'],'unknown fallback')):
   per=[]
   for width,height in SIZES:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(120)
    await page.evaluate('id=>window.__m877Apply(id)',case[0]);await page.wait_for_timeout(150)
    m=await page.evaluate(measure);per.append({'size':[width,height],**m})
    await page.screenshot(path=str(OUT/f'profile-section-{case[0]}-{width}x{height}.png'),full_page=True)
   report['cases'].append({'id':case[0],'sourceExpected':case[1],'proof':case[2],'viewports':per})
  (OUT/'profile-section.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  assert not report['errors'] and not report['blockedWrites'],report
  expected_mismatch=[]
  for c in report['cases']:
   for v in c['viewports']:
    should_have_heading=True
    if v['text']!=c['sourceExpected'] or not v['heading'] or v['heading']['text']!=c['sourceExpected']:expected_mismatch.append({'id':c['id'],'size':v['size'],'text':v['text'],'expected':c['sourceExpected'],'heading':v['heading']})
    if v['heading']:
     scale=v['history']['w']/570
     if any(abs(v['heading'][key]-base*scale)>.15 for key,base in (('x',86),('y',0),('w',160),('h',22))) or v['heading']['fontSize']!='14px' or v['heading']['align']!='left':expected_mismatch.append({'id':c['id'],'size':v['size'],'headingGeometry':v['heading'],'scale':scale})
  report['sourceMismatchCount']=len(expected_mismatch);report['sourceMismatches']=expected_mismatch
  (OUT/'profile-section.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  if EXPECT_PARITY:assert not expected_mismatch,expected_mismatch
  await browser.close()
 print(json.dumps({'build':report['build'],'caseTexts':{c['id']:c['viewports'][0]['text'] for c in report['cases']},'output':str(OUT)},ensure_ascii=False))
if __name__=='__main__':asyncio.run(main())
