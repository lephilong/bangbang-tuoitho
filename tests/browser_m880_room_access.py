"""Source-based local QA for the original FindRoom frame and legacy edit dialog."""
import asyncio,json,mimetypes,os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE

ROOT=Path(os.getenv('M880_LOCAL_ROOT',str(Path(__file__).resolve().parents[1])))
OUT=Path(os.getenv('M880_ROOM_QA_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m880\room-access'))
SIZES=((1280,800),(1024,768),(800,600))

async def main():
 parsed=urlsplit(BASE)
 if parsed.scheme!='http' or parsed.hostname!='127.0.0.1' or parsed.port!=13380:raise SystemExit('Use only isolated test page host 127.0.0.1:13380')
 OUT.mkdir(parents=True,exist_ok=True);report={'screens':[],'errors':[],'blockedWrites':[]}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  context=await browser.new_context(viewport={'width':1280,'height':800})
  async def route(reqroute):
   req=reqroute.request;path=urlsplit(req.url).path.lower()
   if req.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.mp4','.webm')):
    await reqroute.abort();return
   if req.method in ('POST','PUT','PATCH','DELETE'):
    report['blockedWrites'].append({'method':req.method,'path':path});await reqroute.abort();return
   if path.startswith('/html5/') or path=='/tests/lobby_hud_scene.html':
    rel=path.lstrip('/')
    if rel=='html5/':rel='html5/index.html'
    local=(ROOT/'www'/Path(rel)) if rel.startswith('html5/') else ROOT/Path(rel)
    if local.is_file():
     body=local.read_bytes()
     if rel.endswith('/app.js'):body+=b'\nwindow.__bbqa={client,outsideUI,battleAssets};'
     await reqroute.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=body);return
   await reqroute.continue_()
  await context.route('**/*',route)
  page=await context.new_page();page.on('pageerror',lambda error:report['errors'].append(str(error)[:300]))
  try:
   await page.goto(BASE+'/tests/lobby_hud_scene.html?mode=access',wait_until='domcontentloaded',timeout=60000)
   await page.wait_for_function("()=>window.__fixtureUI?.screen==='hall'&&window.__fixtureUI?.findShade?.querySelector('[data-testid=room-access-native-frame]')",timeout=120000)
   initial=await page.evaluate(r'''()=>{const ui=window.__fixtureUI,f=ui.findShade,r=f.querySelector('[data-testid="room-access-native-frame"]'),rect=n=>{const q=n.getBoundingClientRect();return{x:q.x,y:q.y,w:q.width,h:q.height}},ids=['txtRoomId','txtPassword','btnConfirm','btnCancel'].map(id=>{const n=r.querySelector(`[data-native-id="${id}"]`);return{id,found:!!n,rect:rect(n),disabled:!!n.disabled,maxLength:n.maxLength,readOnly:n.readOnly,visible:getComputedStyle(n).display!=='none'&&!n.hidden,children:[...n.querySelectorAll('*')].map(c=>({tag:c.tagName,rect:rect(c),pointer:getComputedStyle(c).pointerEvents}))}}),imgs=[...r.querySelectorAll('img')];return{component:r.dataset.component,nativeClass:r.dataset.nativeClass,rect:rect(r),host:rect(f.querySelector('.m817-native-find-room-host')),ids,imageCount:imgs.length,brokenImages:imgs.filter(i=>i.complete&&!i.naturalWidth).length,codeValue:f.querySelector('[data-testid="m84-find-room-id"]').value,codeReadOnly:f.querySelector('[data-testid="m84-find-room-id"]').readOnly,passwordMax:f.querySelector('[data-testid="m84-find-room-password"]').maxLength}}''')
   for width,height in SIZES:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(200)
    await page.evaluate(r'''async()=>{const ui=window.__fixtureUI;await ui.resize();if(!ui.findShade){const {showRoomAccess}=await import('/html5/m817_room_access_ui.js');showRoomAccess(ui,{code:'123456'});}}''')
    await page.screenshot(path=str(OUT/f'find-room-{width}x{height}.png'),full_page=True)
    measure=await page.evaluate(r'''()=>{const ui=window.__fixtureUI,f=ui.findShade,r=f.querySelector('[data-testid="room-access-native-frame"]'),host=f.querySelector('.m817-native-find-room-host'),rect=n=>{const q=n.getBoundingClientRect();return{x:q.x,y:q.y,w:q.width,h:q.height}},imgs=[...r.querySelectorAll('img')],scale=rect(r).w/358,geometry=[['txtRoomId',74,82,210,35],['txtPassword',74,148,210,35],['btnConfirm',119,206,120,35],['btnCancel',319,15,24,24]].map(([id,x,y,w,h])=>{const q=rect(r.querySelector(`[data-native-id="${id}"]`)),actual=[(q.x-rect(r).x)/scale,(q.y-rect(r).y)/scale,q.w/scale,q.h/scale],expected=[x,y,w,h];return{id,actual:actual.map(Math.round),expected,maxDelta:Math.max(...actual.map((v,i)=>Math.abs(v-expected[i])))}});return{viewport:[innerWidth,innerHeight],component:r.dataset.component,nativeClass:r.dataset.nativeClass,root:rect(r),host:rect(host),rootRelative:{x:rect(r).x-rect(host).x,y:rect(r).y-rect(host).y,w:rect(r).w,h:rect(r).h},sourceScale:scale,imageCount:imgs.length,brokenImages:imgs.filter(i=>i.complete&&!i.naturalWidth).length,sourceGeometry:geometry,fieldState:{codeMax:f.querySelector('[data-testid="m84-find-room-id"]').maxLength,codeReadOnly:f.querySelector('[data-testid="m84-find-room-id"]').readOnly,passwordMax:f.querySelector('[data-testid="m84-find-room-password"]').maxLength},noViewportClip:rect(r).x>=0&&rect(r).y>=0&&rect(r).x+rect(r).w<=innerWidth&&rect(r).y+rect(r).h<=innerHeight}}''')
    if width==1280:
     await page.evaluate(r'''()=>{const ui=window.__fixtureUI,shade=ui.findShade,id=shade.querySelector('[data-testid="m84-find-room-id"]'),pass=shade.querySelector('[data-testid="m84-find-room-password"]');window.__roomQa={calls:[],resolve:null,originalJoin:ui.client.joinRoomCode};ui.client.joinRoomCode=(...args)=>{window.__roomQa.calls.push(args);return new Promise(resolve=>window.__roomQa.resolve=resolve)};id.readOnly=false;id.value='12a-345678';id.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:'12a-345678'}));window.__roomQa.filtered=id.value;pass.focus();window.__roomQa.passwordNode=pass;document.activeElement.value='';document.activeElement.dispatchEvent(new Event('input',{bubbles:true}));}''')
     await page.locator('[data-testid="m84-find-room-password"]').focus();await page.keyboard.type('abcdefghijklmnopqrst',delay=5)
     await page.evaluate(r'''()=>{const ui=window.__fixtureUI,shade=ui.findShade,id=shade.querySelector('[data-testid="m84-find-room-id"]'),pass=shade.querySelector('[data-testid="m84-find-room-password"]');window.__roomQa.passwordLength=pass.value.length;id.value='12345';id.dispatchEvent(new Event('input',{bubbles:true}));const r=shade.querySelector('[data-testid="room-access-native-frame"]').getBoundingClientRect(),s=r.width/358;window.__roomQa.point={x:r.x+179*s,y:r.y+(258-17-17.5)*s};}''')
     await page.mouse.click((await page.evaluate('()=>window.__roomQa.point.x')),(await page.evaluate('()=>window.__roomQa.point.y')));await page.wait_for_timeout(50)
     await page.evaluate("()=>window.__roomQa.invalidCodeNoCall=window.__roomQa.calls.length===0")
     await page.evaluate(r'''()=>{const shade=window.__fixtureUI.findShade,id=shade.querySelector('[data-testid="m84-find-room-id"]'),pass=shade.querySelector('[data-testid="m84-find-room-password"]');id.value='123456';id.dispatchEvent(new Event('input',{bubbles:true}));pass.value='1234567890123456';window.__roomQa.passwordNode=pass;}''')
     await page.mouse.click((await page.evaluate('()=>window.__roomQa.point.x')),(await page.evaluate('()=>window.__roomQa.point.y')));await page.wait_for_timeout(50)
     await page.evaluate(r'''()=>{const ui=window.__fixtureUI,shade=ui.findShade,confirm=shade.querySelector('[data-testid="m84-find-room-confirm"]');window.__roomQa.pending={calls:window.__roomQa.calls.length,disabled:confirm.disabled,open:!!ui.findShade};}''')
     await page.mouse.click((await page.evaluate('()=>window.__roomQa.point.x')),(await page.evaluate('()=>window.__roomQa.point.y')));await page.keyboard.press('Escape')
     await page.evaluate("()=>window.__roomQa.duplicateSuppressed=window.__roomQa.calls.length===1&&!!window.__fixtureUI.findShade")
     await page.evaluate("()=>{window.__roomQa.pendingEscapeKeepsOpen=!!window.__fixtureUI.findShade;if(window.__roomQa.resolve)window.__roomQa.resolve({ok:true});}")
     await page.wait_for_function("()=>!window.__fixtureUI.findShade",timeout=10000)
     measure['interactions']=await page.evaluate(r'''()=>{const q=window.__roomQa,ui=window.__fixtureUI;ui.client.joinRoomCode=q.originalJoin;return{filteredCode:q.filtered,passwordLength:q.passwordLength,invalidCodeNoCall:q.invalidCodeNoCall,pending:q.pending,duplicateSuppressed:q.duplicateSuppressed,pendingEscapeKeepsOpen:q.pendingEscapeKeepsOpen,submitted:q.calls[0]||null,closedAfterSuccess:!ui.findShade,passwordCleared:q.passwordNode.value==='',passwordLimitPass:q.passwordLength===16}}''')
     # Reopen empty-code flow to verify Enter and focus/Tab/Escape boundaries.
     await page.evaluate(r'''async()=>{const ui=window.__fixtureUI,{showRoomAccess}=await import('/html5/m817_room_access_ui.js');showRoomAccess(ui);const f=ui.findShade,code=f.querySelector('[data-testid="m84-find-room-id"]'),pass=f.querySelector('[data-testid="m84-find-room-password"]');window.__roomQa.tab={codeReadOnly:code.readOnly,maxCode:code.maxLength,maxPassword:pass.maxLength,sequence:[document.activeElement.dataset.testid]};}''')
     for key in ('Tab','Tab','Tab','Shift+Tab'):
      await page.keyboard.press(key);measure_focus=await page.evaluate("()=>document.activeElement.dataset.testid||document.activeElement.dataset.nativeId||document.activeElement.tagName");await page.evaluate('(v)=>window.__roomQa.tab.sequence.push(v)',measure_focus)
     await page.evaluate(r'''()=>{const ui=window.__fixtureUI,f=ui.findShade,cancel=f.querySelector('[data-testid="m84-find-room-close"]'),confirm=f.querySelector('[data-testid="m84-find-room-confirm"]');window.__roomQa.tab.forwardWrap=window.__roomQa.tab.sequence[3]==='m84-find-room-close';window.__roomQa.tab.reverseWrap=window.__roomQa.tab.sequence[4]==='m84-find-room-confirm';cancel.click();window.__roomQa.focusRestored=document.activeElement===ui.findButton;window.__roomQa.cancelClosed=!ui.findShade;}''')
     measure['interactions']|=await page.evaluate('()=>({tab:window.__roomQa.tab,focusRestored:window.__roomQa.focusRestored,cancelClosed:window.__roomQa.cancelClosed})')
     # Stale screen token disposes the open dialog without a room join callback.
     await page.evaluate(r'''async()=>{const ui=window.__fixtureUI,{showRoomAccess}=await import('/html5/m817_room_access_ui.js');window.__roomQa.stale={};for(const [name,change,restore] of [['screen',()=>ui.screenToken++,()=>ui.screenToken--],['account',()=>ui.state.accountId++,()=>ui.state.accountId--],['generation',()=>ui.client.generation++,()=>ui.client.generation--],['phase',()=>ui.state.play.phase='scene',()=>ui.state.play.phase='lobby']]){showRoomAccess(ui,{code:'123456'});change();window.__roomQa.stale[name]=ui.validateRoomAccess()===false&&!ui.findShade;restore();}}''')
     measure['interactions']|=await page.evaluate('()=>({stale:window.__roomQa.stale})')
     # Legacy edit form is intentionally a functional local fallback.
     await page.evaluate(r'''async()=>{const ui=window.__fixtureUI;ui.state.play.phase='room';ui.state.multiplayer.room={room_id:123456,owner_id:ui.state.accountId};ui.roomPassword=document.createElement('button');ui.content.append(ui.roomPassword);ui.client.setRoomPassword=async value=>{window.__roomQa.passwordWrites=(window.__roomQa.passwordWrites||[]).concat(value)};const {showRoomAccess}=await import('/html5/m817_room_access_ui.js');showRoomAccess(ui,{edit:true});const f=ui.findShade;window.__roomQa.edit={fallback:!f.querySelector('[data-native-class="mxml.gameroom.EditRoomPasswordFrame"]'),max:f.querySelector('[data-testid="room-access-password"]').maxLength,id:f.querySelector('[data-testid="m84-edit-room-id"]').value};f.querySelector('[data-testid="room-access-password"]').value='';f.querySelector('[data-testid="room-password-save"]').click();}''')
     await page.wait_for_function("()=>!window.__fixtureUI.findShade",timeout=10000)
     measure['interactions']|=await page.evaluate('()=>({edit:window.__roomQa.edit,clearCaptured:window.__roomQa.passwordWrites?.length===1&&window.__roomQa.passwordWrites[0]===""})')
    measure['pass']=measure['component']=='FindRoomFrame' and 'FindRoomFrame' in (measure['nativeClass'] or '') and abs(measure['rootRelative']['w']/measure['sourceScale']-358)<=1 and abs(measure['rootRelative']['h']/measure['sourceScale']-258)<=1 and all(item['maxDelta']<=1 for item in measure['sourceGeometry']) and measure['brokenImages']==0 and measure['imageCount']>=20 and measure['noViewportClip']
    if width==1280:measure['pass']=measure['pass'] and measure['interactions']['invalidCodeNoCall'] and measure['interactions']['duplicateSuppressed'] and measure['interactions']['pendingEscapeKeepsOpen'] and measure['interactions']['closedAfterSuccess'] and measure['interactions']['passwordCleared'] and measure['interactions']['passwordLimitPass'] and measure['interactions']['cancelClosed'] and measure['interactions']['focusRestored'] and all(measure['interactions']['stale'].values()) and measure['interactions']['clearCaptured'] and measure['interactions']['tab']['forwardWrap'] and measure['interactions']['tab']['reverseWrap'] and len(set(measure['interactions']['tab']['sequence'][:4]))==4
    report['screens'].append(measure)
   (OUT/'room-access.json').write_text(json.dumps({'initial':initial,'screens':report['screens'],'errors':report['errors'],'blockedWrites':report['blockedWrites']},ensure_ascii=False,indent=2),encoding='utf-8')
  except Exception as error:
   report['errors'].append(str(error)[:500])
  finally:await browser.close()
 report['pass']=len(report['screens'])==3 and all(s.get('pass') for s in report['screens']) and not report['errors'] and not report['blockedWrites']
 (OUT/'room-access-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'screens':len(report['screens']),'pass':[s.get('pass') for s in report['screens']],'errors':report['errors'],'blockedWrites':report['blockedWrites'],'output':str(OUT)},ensure_ascii=False))
 if not report['pass']:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
