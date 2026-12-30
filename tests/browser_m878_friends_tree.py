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
   path=urlsplit(route.request.url).path.lstrip('/')
   if path.endswith('/'):path+='index.html'
   local=REPO/'www'/Path(path or 'index.html')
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
  report['apiBeforeFixture']=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,d=c.data,character=__bbqa.client.state.meta.character;return {section:__bbqa.outsideUI.screen,component:c.root?._native?.description?.component||'FriendsFrame',profileId:d.profileId,keys:Object.keys(d),mentorsPresent:Object.hasOwn(d,'mentors'),mentorCount:Array.isArray(d.mentors)?d.mentors.length:null,friendCount:d.friends?.length,blockedCount:d.blocked?.length,group:c.group,characterName:character.name,characterLevel:character.level,avatarId:character.avatarId,heading:c.q('lblPlayerName')?.textContent||'',levelCanvasHidden:c.q('cvsCharLevel')?.hidden??null}}''')
  report['sourceScrollbarAssets']=await page.evaluate(r'''()=>Object.fromEntries(['up','down','block','bk'].map(kind=>{const a=__bbqa.outsideUI.controller.assets.get(`flow.scrollbar_${kind}`);return [kind,a?{logical:a.logical,url:a.url,sha256:a.sha256,width:a.width,height:a.height,bytes:a.bytes}:null]}))''')
  scrollbar_expected={'up':'f4e7f050514c281938a8e4f2ff5527d5859877e0a37f97222905846891b4648d','down':'cb081a9cacdc1428f3ed0d4d93269214ac77b30e4079959fd6134af845ecef44','block':'b545fb32de9383d51818e25b8b99123440be0cb8d1462093be6864ac40d4a5ef','bk':'a5c848d3bd28ae3f44e9e929aadd098d8e25fd3804eaf29092f7d3262b889b06'}
  import hashlib
  report['scrollbarAssetResponses']={}
  for kind,expected_sha in scrollbar_expected.items():
   asset=report['sourceScrollbarAssets'].get(kind)
   if not asset:report['scrollbarAssetResponses'][kind]={'missing':True};continue
   response=await context.request.get(BASE+asset['url']);body=await response.body()
   report['scrollbarAssetResponses'][kind]={'status':response.status,'bytes':len(body),'sha256':hashlib.sha256(body).hexdigest(),'expectedSha256':expected_sha}
  report['build']=await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
  if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,(EXPECTED_BUILD,report['build'])
  fixture['profileId']=report['apiBeforeFixture']['profileId']
  async def fixture_status(route):await route.fulfill(status=200,content_type='application/json',headers={'Cache-Control':'no-store'},body=json.dumps(fixture))
  await context.route('**/api/netzone-social/status',fixture_status)
  await page.evaluate(r'''data=>{const c=__bbqa.outsideUI.controller;window.__m878Fixture=structuredClone(data);window.__m878Callbacks=[];c.data=structuredClone(data);c.group='friends';c.searchInput.value='';c.renderList();c.native.layout();const original=c.options.bind(c);c.options=p=>window.__m878Callbacks.push({id:p.id,name:p.name,online:p.online});window.__m878OriginalOptions=original}''',fixture)
  await page.wait_for_function("()=>document.querySelector('[data-native-id=treeRelation]')?.children.length>0",timeout=10000)
  measure=r'''()=>{const c=__bbqa.outsideUI.controller,list=c.q('treeRelation'),stage=document.querySelector('.m8-stage'),sr=stage.getBoundingClientRect(),scale=sr.width/(stage.offsetWidth||1000),tree=list.querySelector('.dark-friend-tree'),headers=[...(tree?.querySelectorAll(':scope > .friend-group')||list.querySelectorAll('.m833-relation-header, [data-friend-group-heading]'))],groups=headers.map(h=>{let rows=[];if(h.classList.contains('friend-group')){for(let n=h.nextElementSibling;n&&!n.classList.contains('friend-group');n=n.nextElementSibling)if(n.matches('.friend-entry,[data-friend-row]'))rows.push(n)}else{const next=h.nextElementSibling;rows=[...(next?.querySelectorAll('.m833-relation-entry,[data-friend-row]')||[])]}const r=rows[0]?.getBoundingClientRect(),cs=rows[0]?getComputedStyle(rows[0]):null,hs=getComputedStyle(h),hr=h.getBoundingClientRect();return {text:h.textContent.trim(),ariaExpanded:h.getAttribute('aria-expanded'),expanded:h.getAttribute('aria-expanded')==='true'||(!h.hasAttribute('aria-expanded')&&!!rows.length),rowCount:rows.length,headingStyle:{nativeHeight:hr.height/scale,font:hs.font,color:hs.color,before:{content:getComputedStyle(h,'::before').content,color:getComputedStyle(h,'::before').color,borderLeft:getComputedStyle(h,'::before').borderLeftColor}},firstRow:rows[0]?{text:rows[0].textContent.trim(),rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null,nativeHeight:r?.height/scale,style:cs?{font:cs.font,color:cs.color,background:cs.backgroundColor,minHeight:cs.minHeight,height:cs.height}:null,before:cs?{content:getComputedStyle(rows[0],'::before').content,color:getComputedStyle(rows[0],'::before').color,background:getComputedStyle(rows[0],'::before').background}:null,after:cs?{content:getComputedStyle(rows[0],'::after').content,color:getComputedStyle(rows[0],'::after').color,background:getComputedStyle(rows[0],'::after').background}:null,html:rows[0].outerHTML}:null}});const scrollHost=tree||list.querySelector('.m833-relation-rows')||list,rr=scrollHost.getBoundingClientRect(),title=c.q('lblPlayerName'),canvas=c.q('cvsCharLevel'),headProps=title?._native?.description?.properties||{},levelProps=canvas?._native?.description?.properties||{},avatar=c.q('imgHead'),avatarProps=avatar?._native?.description?.properties||{},track=tree?.parentElement?.querySelector('.dark-scroll-track'),tracks=track?[...track.querySelectorAll('button[data-testid]')].map(b=>({testid:b.dataset.testid,aria:b.getAttribute('aria-label'),hidden:b.hidden,style:{top:b.style.top,bottom:b.style.bottom,height:b.style.height,backgroundImage:b.style.backgroundImage,backgroundColor:getComputedStyle(b).backgroundColor},rect:(()=>{const r=b.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()})):[];return {wrapper:!!tree,treeClass:tree?.className||null,headingOrder:groups.map(g=>g.text),groups,scroll:{class:scrollHost.className,top:scrollHost.scrollTop,height:scrollHost.clientHeight,scrollHeight:scrollHost.scrollHeight,rect:{x:rr.x,y:rr.y,w:rr.width,h:rr.height}},track:track?{class:track.className,backgroundImage:track.style.backgroundImage,rect:(()=>{const r=track.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,nativeW:r.width/scale,nativeH:r.height/scale}})(),buttons:tracks}:null,scale,stage:{width:stage.offsetWidth,height:stage.offsetHeight,rect:{w:sr.width,h:sr.height}},playerHeading:title?.textContent||'',playerHeadingGeometry:{x:headProps.x,y:headProps.y,w:headProps.width,h:headProps.height},playerHeadingStyle:title?{font:getComputedStyle(title).font,color:getComputedStyle(title).color}:null,levelCanvasHidden:canvas?.hidden??null,levelCanvasGeometry:{x:levelProps.x,y:levelProps.y,w:levelProps.width,h:levelProps.height},levelCanvasStyle:canvas?{display:getComputedStyle(canvas).display,visibility:getComputedStyle(canvas).visibility}:null,avatarGeometry:{x:avatarProps.x,y:avatarProps.y,w:avatarProps.width,h:avatarProps.height}}}'''
  for width,height in SIZES:
   await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(180)
   await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.group='friends';c.renderList();c.native.layout()}")
   await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.searchInput.value='';c.lastSearch='';if(c.openGroups)c.openGroups=new Set(['friends']);c.group='friends';c.renderList();c.native.layout()}")
   initial=await page.evaluate(measure)
   await page.screenshot(path=str(OUT/f'friends-initial-{width}x{height}.png'),full_page=True)
   # Toggle blocked while options() is replaced with a capture-only callback.
   blocked_header=page.locator('[data-native-id="treeRelation"] .friend-group').filter(has_text='Sổ đen')
   if await blocked_header.count()==0:blocked_header=page.locator('[data-native-id="treeRelation"] .m833-relation-header').nth(1)
   if await blocked_header.count():await blocked_header.click()
   after_toggle=await page.evaluate(measure)
   await page.screenshot(path=str(OUT/f'friends-blocked-toggle-{width}x{height}.png'),full_page=True)
   if await blocked_header.count():await blocked_header.click()
   after_blocked_collapse=await page.evaluate(measure)
   mentor_header=page.locator('[data-native-id="treeRelation"] .friend-group').filter(has_text='Sư Đồ')
   if await mentor_header.count():await mentor_header.click()
   after_mentor_toggle=await page.evaluate(measure)
   # Hide all groups, then open one again to exercise scroll-thumb hide/show after content rebuild.
   if await mentor_header.count():await mentor_header.click()
   friend_header=page.locator('[data-native-id="treeRelation"] .friend-group').filter(has_text='Bạn bè')
   if await friend_header.count():await friend_header.click()
   empty_groups=await page.evaluate(measure)
   if await friend_header.count():await friend_header.click()
   restored_groups=await page.evaluate(measure)
   # Exercise track arrows, both wheel targets, and the native thumb drag without relation actions.
   scroll_buttons={}
   for testid in ('friends-native-scroll-down','friends-native-scroll-up','friends-native-scroll-block'):
    loc=page.get_by_test_id(testid);scroll_buttons[testid]=await loc.count()
   if scroll_buttons['friends-native-scroll-down']:
    await page.get_by_test_id('friends-native-scroll-down').click();arrow_down=await page.evaluate(measure)
    await page.get_by_test_id('friends-native-scroll-up').click();arrow_up=await page.evaluate(measure)
    await page.locator('.dark-scroll-track').dispatch_event('wheel',{'deltaY':120,'bubbles':True,'cancelable':True});track_wheel=await page.evaluate(measure)
    viewport=page.locator('.dark-friend-tree');viewport_box=await viewport.bounding_box()
    if viewport_box:
     await page.mouse.move(viewport_box['x']+viewport_box['width']/2,viewport_box['y']+viewport_box['height']/2)
     await page.mouse.wheel(0,100);await page.wait_for_timeout(100)
    viewport_wheel=await page.evaluate(measure)
    thumb=page.get_by_test_id('friends-native-scroll-block');bb=await thumb.bounding_box();
    if bb:
     await page.mouse.move(bb['x']+bb['width']/2,bb['y']+5);await page.mouse.down();await page.mouse.move(bb['x']+bb['width']/2,bb['y']+35,steps=4);await page.mouse.up()
    thumb_drag=await page.evaluate(measure)
   else:arrow_down=arrow_up=track_wheel=viewport_wheel=thumb_drag=await page.evaluate(measure)
   # Search remains local; then return to the same query before read-only status refresh.
   search_input=page.get_by_test_id('friends-native-search')
   await search_input.fill('M878 QA Friends 03');await page.wait_for_timeout(50);search_result=await page.evaluate(measure)
   await search_input.fill('');await page.wait_for_timeout(50);search_clear=await page.evaluate(measure)
   # Metadata-only local update exercises the coupled player name/avatar/level binding.
   levels=[]
   for level in (10,11,36):
    await page.evaluate('''level=>{const client=__bbqa.client,controller=__bbqa.outsideUI.controller,host=controller.q('cvsCharLevel'),effect=host.querySelector('[data-native-level-effect]');window.__m878PreviousLevelEffect=effect;window.__m878PreviousLevelAnimation=effect?.querySelector('img')?.getAnimations?.()[0]||null;client.state.meta.character.level=level;controller.update()}''',level)
    await page.wait_for_function('''level=>{const c=__bbqa.outsideUI.controller,h=c.q('cvsCharLevel');return h.dataset.charLevel===String(level)&&!h.hidden}''',arg=level,timeout=10000)
    if level>10:await page.wait_for_function("()=>{const a=document.querySelector('[data-native-level-effect] img')?.getAnimations?.()[0];return !!a&&a.playState==='running'&&Number(a.currentTime)>0}",timeout=10000)
    firstLevel=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,h=c.q('cvsCharLevel'),effect=h.querySelector('[data-native-level-effect]'),img=effect?.querySelector('img'),animation=img?.getAnimations?.()[0],lv=Number(h.dataset.charLevel),ix=lv<11?0:Math.min(6,1+Math.floor((lv-11)/5)),metadata=ix?c.assets.get(`chrome.charLevelEffect${ix}`)?.levelStrip:null,manager=c.assets.menuAnimations;return {level:lv,heading:c.q('lblPlayerName')?.textContent||'',hidden:h.hidden,levelCanvasGeometry:h._native?.description?.properties||{},levelBadge:h.querySelector('[data-native-id="imgRank"] img')?new URL(h.querySelector('[data-native-id="imgRank"] img').currentSrc||h.querySelector('[data-native-id="imgRank"] img').src,location.href).pathname:null,effect:effect?{logical:effect.dataset.nativeLevelEffect,src:img?new URL(img.currentSrc||img.src,location.href).pathname:null,natural:img?{w:img.naturalWidth,h:img.naturalHeight}:null,metadata:metadata?{url:metadata.url,width:metadata.width,height:metadata.height,frames:metadata.frames,fps:metadata.fps,sha256:metadata.sha256}:null,animation:animation?{playState:animation.playState,currentTime:animation.currentTime,duration:animation.effect.getTiming().duration,easing:animation.effect.getTiming().easing}:null}:null,externalCount:manager.externals.size}}''')
    old=await page.evaluate("()=>!!window.__m878PreviousLevelEffect")
    t1=firstLevel['effect']['animation']['currentTime'] if firstLevel['effect'] else None
    if level>10:await page.wait_for_timeout(140)
    t2=await page.evaluate("()=>document.querySelector('[data-native-level-effect] img')?.getAnimations?.()[0]?.currentTime??null")
    if level in (11,):await page.screenshot(path=str(OUT/f'level-effect-{level}-{width}x{height}.png'),full_page=True)
    disposed=await page.evaluate("()=>({connected:!!window.__m878PreviousLevelEffect?.isConnected,playState:window.__m878PreviousLevelAnimation?.playState||null,externalCount:__bbqa.outsideUI.controller.assets.menuAnimations.externals.size})")
    levels.append({'level':level,'state':firstLevel,'wasEffectAttached':old,'animationTimeBefore':t1,'animationTimeAfter':t2,'previousEffectAfterUpdate':disposed})
   await page.emulate_media(reduced_motion='reduce')
   await page.evaluate('''()=>{const cl=__bbqa.client,ui=__bbqa.outsideUI.controller;cl.state.meta.character.level=11;ui.update()}''')
   await page.wait_for_function("()=>__bbqa.outsideUI.controller.q('cvsCharLevel').querySelector('[data-native-level-effect] img')",timeout=10000)
   await page.wait_for_timeout(80)
   paused=await page.evaluate(r'''()=>{const h=__bbqa.outsideUI.controller.q('cvsCharLevel'),e=h.querySelector('[data-native-level-effect]'),i=e?.querySelector('img'),a=i?.getAnimations?.()[0];return {heading:__bbqa.outsideUI.controller.q('lblPlayerName')?.textContent||'',level:Number(h.dataset.charLevel),hidden:h.hidden,effect:e?{logical:e.dataset.nativeLevelEffect,src:new URL(i.currentSrc||i.src,location.href).pathname,animation:a?{playState:a.playState,currentTime:a.currentTime,duration:a.effect.getTiming().duration}:null}:null}}''')
   await page.emulate_media(reduced_motion='no-preference')
   await page.wait_for_function("()=>{const a=document.querySelector('[data-native-level-effect] img')?.getAnimations?.()[0];return a?.playState==='running'&&Number(a.currentTime)>0}",timeout=10000)
   resumed=await page.evaluate(r'''()=>{const h=__bbqa.outsideUI.controller.q('cvsCharLevel'),e=h.querySelector('[data-native-level-effect]'),i=e?.querySelector('img'),a=i?.getAnimations?.()[0];return {heading:__bbqa.outsideUI.controller.q('lblPlayerName')?.textContent||'',level:Number(h.dataset.charLevel),hidden:h.hidden,effect:e?{logical:e.dataset.nativeLevelEffect,src:new URL(i.currentSrc||i.src,location.href).pathname,animation:a?{playState:a.playState,currentTime:a.currentTime,duration:a.effect.getTiming().duration}:null}:null}}''')
   await page.evaluate('''()=>{const cl=__bbqa.client,ui=__bbqa.outsideUI.controller;cl.state.meta.character.level=36;ui.update()}''')
   await page.wait_for_function("()=>__bbqa.outsideUI.controller.q('cvsCharLevel').dataset.charLevel==='36'&&document.querySelector('[data-native-level-effect] img')?.getAnimations?.()[0]?.playState==='running'",timeout=10000)
   final_level=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,h=c.q('cvsCharLevel'),e=h.querySelector('[data-native-level-effect]'),i=e?.querySelector('img'),a=i?.getAnimations?.()[0];return {heading:c.q('lblPlayerName')?.textContent||'',level:Number(h.dataset.charLevel),hidden:h.hidden,effect:e?{logical:e.dataset.nativeLevelEffect,src:new URL(i.currentSrc||i.src,location.href).pathname,animation:a?{playState:a.playState,currentTime:a.currentTime,duration:a.effect.getTiming().duration}:null}:null}}''')
   row=page.locator('[data-native-id="treeRelation"] .friend-entry').first
   if await row.count()==0:row=page.locator('[data-native-id="treeRelation"] .m833-relation-entry').first
   await page.evaluate('()=>window.__m878Callbacks=[]')
   if await row.count():await row.click()
   callback=await page.evaluate('()=>window.__m878Callbacks.slice()')
   # Scroll the native tree host, refresh through an intercepted read-only fixture GET, and measure preservation.
   before_refresh=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,l=c.q('treeRelation'),h=l.querySelector('.dark-friend-tree')||l.querySelector('.m833-relation-rows')||l;h.scrollTop=Math.min(90,Math.max(0,h.scrollHeight-h.clientHeight));return {top:h.scrollTop,host:h.className,scrollHeight:h.scrollHeight,clientHeight:h.clientHeight}}")
   await page.evaluate("()=>__bbqa.outsideUI.controller.load(true)")
   await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading&&__bbqa.outsideUI.controller.data===undefined===false",timeout=15000)
   after_refresh=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,l=c.q('treeRelation'),h=l.querySelector('.dark-friend-tree')||l.querySelector('.m833-relation-rows')||l;return {top:h.scrollTop,host:h.className,scrollHeight:h.scrollHeight,clientHeight:h.clientHeight,group:c.group,headers:[...l.querySelectorAll('.dark-friend-tree > .friend-group,.m833-relation-header,[data-friend-group-heading]')].map(x=>({text:x.textContent.trim(),expanded:x.getAttribute('aria-expanded')}))}}")
   report['viewports'].append({'size':[width,height],'initial':initial,'afterBlockedToggle':after_toggle,'afterBlockedCollapse':after_blocked_collapse,'afterMentorToggle':after_mentor_toggle,'emptyGroups':empty_groups,'restoredGroups':restored_groups,'scrollButtons':scroll_buttons,'afterScrollArrowDown':arrow_down,'afterScrollArrowUp':arrow_up,'afterTrackWheel':track_wheel,'afterViewportWheel':viewport_wheel,'afterThumbDrag':thumb_drag,'searchResult':search_result,'searchCleared':search_clear,'levels':levels,'reducedMotion':{'paused':paused,'resumed':resumed},'finalLevel':final_level,'callback':callback,'beforeRefresh':before_refresh,'afterRefresh':after_refresh})
   await page.screenshot(path=str(OUT/f'friends-after-refresh-{width}x{height}.png'),full_page=True)
  await page.evaluate("async()=>{const ui=__bbqa.outsideUI;window.__m878FinalEffect=ui.controller.q('cvsCharLevel').querySelector('[data-native-level-effect]');window.__m878FinalManager=ui.controller.assets.menuAnimations;await ui.navigate('lobby')}")
  await page.wait_for_function("()=>__bbqa.outsideUI.screen==='lobby'&&!window.__m878FinalEffect?.isConnected",timeout=20000)
  report['teardown']=await page.evaluate("()=>({disconnected:!window.__m878FinalEffect?.isConnected,playState:window.__m878FinalEffect?.querySelector('img')?.getAnimations?.()[0]?.playState||null,externalCount:window.__m878FinalManager?.externals?.size??null})")
  report['guard']=await page.evaluate('()=>__bbqa.shopGuard')
  (OUT/'friends-tree.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  assert not report['errors'] and not report['blockedWrites'],report
  expected=['Sư Đồ','Bạn bè','Sổ đen'];mismatches=[]
  for kind,expected_sha in scrollbar_expected.items():
   check=report['scrollbarAssetResponses'].get(kind,{})
   if check.get('status')!=200 or check.get('sha256')!=expected_sha:mismatches.append({'field':'scrollbarAsset','kind':kind,'check':check})
  for sample in report['viewports']:
   s=sample['initial'];e=sample['afterBlockedToggle']
   if s['headingOrder']!=expected:mismatches.append({'size':sample['size'],'field':'headingOrder','actual':s['headingOrder'],'expected':expected})
   if s['wrapper'] is False:mismatches.append({'size':sample['size'],'field':'wrapper','actual':False,'expected':True})
   if s['levelCanvasHidden'] is True or s['playerHeading']!=report['apiBeforeFixture']['characterName']:mismatches.append({'size':sample['size'],'field':'playerHeader','name':s['playerHeading'],'expected':report['apiBeforeFixture']['characterName'],'levelCanvasHidden':s['levelCanvasHidden']})
   if any(s['playerHeadingGeometry'].get(k)!=v for k,v in {'x':175,'y':80,'w':120}.items()):mismatches.append({'size':sample['size'],'field':'headingGeometry','actual':s['playerHeadingGeometry'],'expected':{'x':175,'y':80,'w':120}})
   if s['levelCanvasHidden'] is True or any(s['levelCanvasGeometry'].get(k)!=v for k,v in {'x':103,'y':80}.items()):mismatches.append({'size':sample['size'],'field':'levelCanvas','geometry':s['levelCanvasGeometry'],'hidden':s['levelCanvasHidden']})
   if s['avatarGeometry']!={'x':30,'y':55,'w':64,'h':64}:mismatches.append({'size':sample['size'],'field':'avatarGeometry','actual':s['avatarGeometry']})
   if len(s['groups'])!=3:mismatches.append({'size':sample['size'],'field':'groupCount','actual':len(s['groups']),'expected':3})
   if s['groups'] and s['groups'][0]['expanded'] is not False:mismatches.append({'size':sample['size'],'field':'mentorInitialState'})
   if s['groups'] and s['groups'][1]['expanded'] is not True:mismatches.append({'size':sample['size'],'field':'friendInitialState'})
   if [g['expanded'] for g in e['groups']]!=[False,True,True]:mismatches.append({'size':sample['size'],'field':'independentExpansion','states':[g['expanded'] for g in e['groups']]})
   if [g['expanded'] for g in sample['afterBlockedCollapse']['groups']]!=[False,True,False]:mismatches.append({'size':sample['size'],'field':'independentCollapse','states':[g['expanded'] for g in sample['afterBlockedCollapse']['groups']]})
   if [g['expanded'] for g in sample['afterMentorToggle']['groups']]!=[True,True,False]:mismatches.append({'size':sample['size'],'field':'independentMentorOpen','states':[g['expanded'] for g in sample['afterMentorToggle']['groups']]})
   if sample['emptyGroups']['track'] and any(b['testid']=='friends-native-scroll-block' and not b['hidden'] for b in sample['emptyGroups']['track']['buttons']):mismatches.append({'size':sample['size'],'field':'scrollThumbShouldHide','track':sample['emptyGroups']['track']})
   if sample['restoredGroups']['track'] and not any(b['testid']=='friends-native-scroll-block' and not b['hidden'] for b in sample['restoredGroups']['track']['buttons']):mismatches.append({'size':sample['size'],'field':'scrollThumbShouldRestore','track':sample['restoredGroups']['track']})
   if [g['expanded'] for g in sample['emptyGroups']['groups']]!=[False,False,False]:mismatches.append({'size':sample['size'],'field':'allCollapsed','states':[g['expanded'] for g in sample['emptyGroups']['groups']]})
   if [g['expanded'] for g in sample['restoredGroups']['groups']]!=[False,True,False]:mismatches.append({'size':sample['size'],'field':'friendReopen','states':[g['expanded'] for g in sample['restoredGroups']['groups']]})
   for g in s['groups']:
    if abs(g['headingStyle']['nativeHeight']-34)>.1 or not g['headingStyle']['font'].startswith(('700 15px Tahoma','bold 15px Tahoma')) or g['headingStyle']['color']!='rgb(11, 53, 65)':mismatches.append({'size':sample['size'],'field':'groupHeadingStyle','actual':g['headingStyle']})
    if g['firstRow'] and (abs(g['firstRow']['nativeHeight']-34)>.1 or not g['firstRow']['style']['font'].startswith(('700 15px Tahoma','bold 15px Tahoma')) or g['firstRow']['style']['color']!='rgb(11, 53, 65)'):
     mismatches.append({'size':sample['size'],'field':'rowStyle','actual':g['firstRow']['style'],'height':g['firstRow']['nativeHeight']})
   track=s['track']
   if not track or abs(track['rect']['nativeW']-18)>.1 or abs(track['rect']['nativeH']-316)>.1:mismatches.append({'size':sample['size'],'field':'scrollTrackGeometry','track':track})
   if track and [b['testid'] for b in track['buttons']]!=['friends-native-scroll-up','friends-native-scroll-down','friends-native-scroll-block']:mismatches.append({'size':sample['size'],'field':'scrollButtons','buttons':track['buttons']})
   if track and (not any(b['testid']=='friends-native-scroll-block' and not b['hidden'] for b in track['buttons']) or report['sourceScrollbarAssets']['bk']['url'] not in track['backgroundImage']):mismatches.append({'size':sample['size'],'field':'scrollTrackArt','track':track})
   if track:
    for kind in ('up','down','block'):
     button=next((b for b in track['buttons'] if b['testid']==f'friends-native-scroll-{kind}'),None)
     if not button or report['sourceScrollbarAssets'][kind]['url'] not in button['style']['backgroundImage']:mismatches.append({'size':sample['size'],'field':'scrollButtonArt','kind':kind,'button':button})
   if sample['afterScrollArrowDown']['scroll']['top']<=sample['afterScrollArrowUp']['scroll']['top']:mismatches.append({'size':sample['size'],'field':'scrollArrowMovement','down':sample['afterScrollArrowDown']['scroll']['top'],'up':sample['afterScrollArrowUp']['scroll']['top']})
   if sample['afterTrackWheel']['scroll']['top']<=sample['afterScrollArrowUp']['scroll']['top']:mismatches.append({'size':sample['size'],'field':'trackWheelMovement'})
   if sample['afterViewportWheel']['scroll']['top']<=sample['afterTrackWheel']['scroll']['top']:mismatches.append({'size':sample['size'],'field':'nativeViewportWheelMovement','trackTop':sample['afterTrackWheel']['scroll']['top'],'viewportTop':sample['afterViewportWheel']['scroll']['top']})
   if sample['afterThumbDrag']['scroll']['top']<=sample['afterViewportWheel']['scroll']['top']:mismatches.append({'size':sample['size'],'field':'thumbDragMovement'})
   if sample['beforeRefresh']['top']!=sample['afterRefresh']['top'] or [h['expanded']=='true' for h in sample['afterRefresh']['headers']]!=[False,True,False]:mismatches.append({'size':sample['size'],'field':'refreshPersistence','before':sample['beforeRefresh'],'after':sample['afterRefresh']})
   fg=sample['searchResult']['groups'][1] if len(sample['searchResult']['groups'])>1 else {}
   if fg.get('rowCount')!=1 or not fg.get('firstRow') or fg['firstRow']['text']!='M878 QA Friends 03':mismatches.append({'size':sample['size'],'field':'localSearch','groups':sample['searchResult']['groups']})
   if sample['callback']!=[{'id':9800001,'name':'M878 QA Friends 01','online':False}]:mismatches.append({'size':sample['size'],'field':'safeRowCallback','callback':sample['callback']})
   if sample['initial']['track'] and any(b['testid']=='friends-native-scroll-block' and not b['hidden'] for b in sample['emptyGroups']['track']['buttons']):mismatches.append({'size':sample['size'],'field':'emptyScrollThumbShouldHide'})
   if sample['initial']['track'] and not any(b['testid']=='friends-native-scroll-block' and not b['hidden'] for b in sample['restoredGroups']['track']['buttons']):mismatches.append({'size':sample['size'],'field':'restoredScrollThumbShouldShow'})
   for rowlevel in sample['levels']:
    lvl=rowlevel['level'];st=rowlevel['state'];expected_effect=lvl in (11,36)
    if st['heading']!=report['apiBeforeFixture']['characterName'] or st['hidden'] or bool(st['effect'])!=expected_effect:mismatches.append({'size':sample['size'],'field':'levelBinding','level':lvl,'state':st})
    if expected_effect:
     meta=st['effect']['metadata'] or {};anim=st['effect']['animation'] or {}
     if meta.get('frames')!=14 or meta.get('fps')!=24 or anim.get('playState')!='running' or abs(anim.get('duration',0)-14*1000/24)>.01 or rowlevel['animationTimeAfter'] is None or rowlevel['animationTimeAfter']<=rowlevel['animationTimeBefore']:mismatches.append({'size':sample['size'],'field':'levelEffectProgress','level':lvl,'effect':st['effect'],'times':[rowlevel['animationTimeBefore'],rowlevel['animationTimeAfter']]})
    if rowlevel['previousEffectAfterUpdate']['connected'] or rowlevel['previousEffectAfterUpdate']['playState'] not in (None,'idle'):mismatches.append({'size':sample['size'],'field':'levelEffectCleanup','level':lvl,'previous':rowlevel['previousEffectAfterUpdate']})
   motion=sample['reducedMotion']
   if motion['paused']['effect'] is None or motion['paused']['effect']['animation']['playState']!='paused' or motion['resumed']['effect'] is None or motion['resumed']['effect']['animation']['playState']!='running':mismatches.append({'size':sample['size'],'field':'levelReducedMotion','motion':motion})
   if sample['finalLevel']['effect'] is None or sample['finalLevel']['effect']['animation']['playState']!='running':mismatches.append({'size':sample['size'],'field':'finalLevelRestore','state':sample['finalLevel']})
  if not report.get('teardown',{}).get('disconnected') or report.get('teardown',{}).get('externalCount')!=0:mismatches.append({'field':'navigationCleanup','teardown':report.get('teardown')})
  report['sourceMismatches']=mismatches;report['sourceMismatchCount']=len(mismatches)
  (OUT/'friends-tree.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
  if EXPECT_PARITY:assert not mismatches,mismatches
  await browser.close()
 print(json.dumps({'build':report['build'],'apiMentorsPresent':report['apiBeforeFixture']['mentorsPresent'],'groupOrders':[s['initial']['headingOrder'] for s in report['viewports']],'rowHeights':[s['initial']['groups'][0]['firstRow']['nativeHeight'] if s['initial']['groups'][0]['firstRow'] else None for s in report['viewports']],'blockedWrites':report['blockedWrites'],'output':str(OUT)},ensure_ascii=False))
if __name__=='__main__':asyncio.run(main())
