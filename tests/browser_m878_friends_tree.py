"""FriendsFrame source-parity baseline/fixture check with read-only relation data."""
import asyncio,json,os,secrets,sys,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE,GUARD

OUT=Path(os.getenv('M878_AUDIT_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m878\friends-red'))
REPO=Path(__file__).resolve().parents[1]
LOCAL_UI=os.getenv('M878_LOCAL_UI')=='1'
EXPECTED_BUILD=os.getenv('M878_EXPECT_BUILD')
EXPECT_PARITY=os.getenv('M878_EXPECT_PARITY')=='1'
SIZES=((1280,800),(1024,768),(800,600))

def peer(i,group):return {'id':9800000+i,'name':f'M878 QA {group.title()} {i:02d}','level':10+i,'online':i%2==0,'isFriend':group=='friends','blocked':group=='blocked'}

async def main():
 sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
 report={'build':None,'local_ui':LOCAL_UI,'errors':[],'blockedWrites':[],'viewports':[],'callback':None}
 fixture={'success':True,'profileId':None,'guildMemberIds':[],'mentors':[peer(i,'mentor') for i in range(1,13)],'friends':[peer(i,'friends') for i in range(1,13)],'blocked':[peer(i,'blocked') for i in range(1,13)]}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def quiet(route):
   path=urlsplit(route.request.url).path.lower()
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
  async def block(route):
   if route.request.method.upper() in {'POST','PUT','PATCH','DELETE'}:
    report['blockedWrites'].append(route.request.url.split('?',1)[0]);await route.abort()
   else:await route.continue_()
  await context.route('**/*',quiet)
  if LOCAL_UI:await context.route('**/html5/**',local_html)
  else:await context.route('**/app.js?*',instrument)
  await context.route('**/api/netzone-social/action',block)
  await context.route('**/api/friends/search*',block)
  username='qa_m878_friends_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
  reg=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
  assert reg.status==200 and (await reg.json()).get('success'),'Disposable read-only QA account registration failed'
  page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
  await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
  await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
  await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
  await page.evaluate(GUARD)
  await page.evaluate("async()=>await __bbqa.outsideUI.navigate('friends')")
  await page.wait_for_function("()=>__bbqa.outsideUI.screen==='friends'&&__bbqa.outsideUI.controller?.data&&!__bbqa.outsideUI.controller.loading",timeout=45000)
  report['apiBeforeFixture']=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,d=c.data;return {section:__bbqa.outsideUI.screen,component:c.root?._native?.description?.component||'FriendsFrame',profileId:d.profileId,keys:Object.keys(d),mentorsPresent:Object.hasOwn(d,'mentors'),mentorCount:Array.isArray(d.mentors)?d.mentors.length:null,friendCount:d.friends?.length,blockedCount:d.blocked?.length,group:c.group,heading:c.q('lblPlayerName')?.textContent||'',levelCanvasHidden:c.q('cvsCharLevel')?.hidden??null}}''')
  report['build']=await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
  if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,(EXPECTED_BUILD,report['build'])
  fixture['profileId']=report['apiBeforeFixture']['profileId']
  await context.route('**/api/netzone-social/status',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps(fixture)))
  await page.evaluate(r'''data=>{const c=__bbqa.outsideUI.controller;window.__m878Fixture=structuredClone(data);window.__m878Callbacks=[];c.data=structuredClone(data);c.group='friends';c.searchInput.value='';c.renderList();c.native.layout();const original=c.options.bind(c);c.options=p=>window.__m878Callbacks.push({id:p.id,name:p.name,online:p.online});window.__m878OriginalOptions=original}''',fixture)
  await page.wait_for_function("()=>document.querySelector('[data-native-id=treeRelation]')?.children.length>0",timeout=10000)
  measure=r'''()=>{const c=__bbqa.outsideUI.controller,list=c.q('treeRelation'),stage=document.querySelector('.m8-stage'),sr=stage.getBoundingClientRect(),scale=sr.width/(stage.offsetWidth||1000),headers=[...list.querySelectorAll('.m833-relation-header, [data-friend-group-heading]')],tree=list.querySelector('.dark-friend-tree'),groups=headers.map((h,i)=>{const next=h.nextElementSibling,rows=[...(next?.querySelectorAll('.m833-relation-entry,[data-friend-row]')||[])],r=rows[0]?.getBoundingClientRect(),cs=rows[0]?getComputedStyle(rows[0]):null;return {text:h.textContent.trim(),ariaExpanded:h.getAttribute('aria-expanded'),expanded:h.getAttribute('aria-expanded')==='true'||!!(next&&rows.length),rowCount:rows.length,firstRow:rows[0]?{text:rows[0].textContent.trim(),rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null,nativeHeight:r?.height/scale,style:cs?{font:cs.font,color:cs.color,background:cs.backgroundColor,minHeight:cs.minHeight,height:cs.height}:null,html:rows[0].outerHTML}:null}});const scrollHost=tree||list,rr=scrollHost.getBoundingClientRect(),title=c.q('lblPlayerName'),canvas=c.q('cvsCharLevel'),headProps=title?._native?.description?.properties||{},levelProps=canvas?._native?.description?.properties||{},avatar=c.q('imgHead'),avatarProps=avatar?._native?.description?.properties||{};return {wrapper:!!tree,treeClass:tree?.className||null,headingOrder:groups.map(g=>g.text),groups,scroll:{class:scrollHost.className,top:scrollHost.scrollTop,height:scrollHost.clientHeight,scrollHeight:scrollHost.scrollHeight,rect:{x:rr.x,y:rr.y,w:rr.width,h:rr.height}},scale,stage:{width:stage.offsetWidth,height:stage.offsetHeight,rect:{w:sr.width,h:sr.height}},playerHeading:title?.textContent||'',playerHeadingGeometry:{x:headProps.x,y:headProps.y,w:headProps.width,h:headProps.height},playerHeadingStyle:title?{font:getComputedStyle(title).font,color:getComputedStyle(title).color}:null,levelCanvasHidden:canvas?.hidden??null,levelCanvasGeometry:{x:levelProps.x,y:levelProps.y,w:levelProps.width,h:levelProps.height},levelCanvasStyle:canvas?{display:getComputedStyle(canvas).display,visibility:getComputedStyle(canvas).visibility}:null,avatarGeometry:{x:avatarProps.x,y:avatarProps.y,w:avatarProps.width,h:avatarProps.height}}}'''
  for width,height in SIZES:
   await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(180)
   await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.group='friends';c.renderList();c.native.layout()}")
   initial=await page.evaluate(measure)
   await page.screenshot(path=str(OUT/f'friends-initial-{width}x{height}.png'),full_page=True)
   # Toggle blocked while options() is replaced with a capture-only callback.
   blocked_header=page.locator('[data-native-id="treeRelation"] .m833-relation-header').nth(1)
   if await blocked_header.count():await blocked_header.click()
   after_toggle=await page.evaluate(measure)
   await page.screenshot(path=str(OUT/f'friends-blocked-toggle-{width}x{height}.png'),full_page=True)
   row=page.locator('[data-native-id="treeRelation"] .m833-relation-entry').first
   if await row.count():await row.click()
   callback=await page.evaluate('()=>window.__m878Callbacks.slice()')
   # Scroll the native tree host, refresh through an intercepted read-only fixture GET, and measure preservation.
   before_refresh=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,l=c.q('treeRelation'),h=l.querySelector('.dark-friend-tree')||l;h.scrollTop=Math.min(90,Math.max(0,h.scrollHeight-h.clientHeight));return {top:h.scrollTop,host:h.className,scrollHeight:h.scrollHeight,clientHeight:h.clientHeight}}")
   await page.evaluate("()=>__bbqa.outsideUI.controller.load(true)")
   await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading&&__bbqa.outsideUI.controller.data===undefined===false",timeout=15000)
   after_refresh=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,l=c.q('treeRelation'),h=l.querySelector('.dark-friend-tree')||l;return {top:h.scrollTop,host:h.className,scrollHeight:h.scrollHeight,clientHeight:h.clientHeight,group:c.group,headers:[...l.querySelectorAll('.m833-relation-header,[data-friend-group-heading]')].map(x=>({text:x.textContent.trim(),expanded:x.getAttribute('aria-expanded')}))}}")
   report['viewports'].append({'size':[width,height],'initial':initial,'afterBlockedToggle':after_toggle,'callback':callback,'beforeRefresh':before_refresh,'afterRefresh':after_refresh})
   await page.screenshot(path=str(OUT/f'friends-after-refresh-{width}x{height}.png'),full_page=True)
  report['guard']=await page.evaluate('()=>__bbqa.shopGuard')
  (OUT/'friends-tree.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  assert not report['errors'] and not report['blockedWrites'],report
  expected=['Sư Đồ','Bạn bè','Sổ đen'];mismatches=[]
  for sample in report['viewports']:
   s=sample['initial'];e=sample['afterBlockedToggle']
   if s['headingOrder']!=expected:mismatches.append({'size':sample['size'],'field':'headingOrder','actual':s['headingOrder'],'expected':expected})
   if s['wrapper'] is False:mismatches.append({'size':sample['size'],'field':'wrapper','actual':False,'expected':True})
   if s['levelCanvasHidden'] is True or ' · LV' in s['playerHeading']:mismatches.append({'size':sample['size'],'field':'playerHeader','name':s['playerHeading'],'levelCanvasHidden':s['levelCanvasHidden']})
   if s['playerHeadingGeometry']!={'x':175,'y':80,'w':120,'h':22}:mismatches.append({'size':sample['size'],'field':'headingGeometry','actual':s['playerHeadingGeometry'],'expected':{'x':175,'y':80,'w':120,'h':22}})
   if s['levelCanvasHidden'] is True:mismatches.append({'size':sample['size'],'field':'levelCanvas','expectedVisible':True})
   if s['avatarGeometry']!={'x':30,'y':55,'w':64,'h':64}:mismatches.append({'size':sample['size'],'field':'avatarGeometry','actual':s['avatarGeometry']})
   if len(s['groups'])!=3:mismatches.append({'size':sample['size'],'field':'groupCount','actual':len(s['groups']),'expected':3})
   if s['groups'] and s['groups'][0]['expanded'] is not False:mismatches.append({'size':sample['size'],'field':'mentorInitialState'})
   if s['groups'] and s['groups'][1]['expanded'] is not True:mismatches.append({'size':sample['size'],'field':'friendInitialState'})
   if len(e['groups'])>=2 and not (e['groups'][0]['expanded'] is False and e['groups'][1]['expanded'] is True):mismatches.append({'size':sample['size'],'field':'independentExpansion','states':[g['expanded'] for g in e['groups']]})
   for g in s['groups']:
    if g['firstRow'] and (g['firstRow']['nativeHeight']!=34 or 'bold 15px Tahoma' not in g['firstRow']['style']['font'] or g['firstRow']['style']['color']!='rgb(11, 53, 65)'):
     mismatches.append({'size':sample['size'],'field':'rowStyle','actual':g['firstRow']['style'],'height':g['firstRow']['nativeHeight']})
  report['sourceMismatches']=mismatches;report['sourceMismatchCount']=len(mismatches)
  (OUT/'friends-tree.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  if EXPECT_PARITY:assert not mismatches,mismatches
  await browser.close()
 print(json.dumps({'build':report['build'],'apiMentorsPresent':report['apiBeforeFixture']['mentorsPresent'],'groupOrders':[s['initial']['headingOrder'] for s in report['viewports']],'rowHeights':[s['initial']['groups'][0]['firstRow']['nativeHeight'] if s['initial']['groups'][0]['firstRow'] else None for s in report['viewports']],'blockedWrites':report['blockedWrites'],'output':str(OUT)},ensure_ascii=False))
if __name__=='__main__':asyncio.run(main())
