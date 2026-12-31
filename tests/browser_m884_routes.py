"""Read-only navigation/preview acceptance across five feature families."""
import asyncio,json,os,secrets,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:13380').rstrip('/')
OUT=Path(os.getenv('M884_ROUTES_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m884\routes-stage'))
BUILD='bb-dark-native-commerce-m884-20261231'
QUIET="()=>window.__bbqa?.client.state.phase==='ready'&&!__bbqa.client.state.play.busy&&__bbqa.outsideUI.loaded"
IMAGES="""()=>[...__bbqa.outsideUI.content.querySelectorAll('img[src]')].filter(e=>{for(let n=e;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none'||getComputedStyle(n).visibility==='hidden')return false;}return e.getBoundingClientRect().width>0;}).every(e=>e.complete&&e.naturalWidth>0)"""

async def main():
    OUT.mkdir(parents=True,exist_ok=True)
    report={'base':BASE,'build':None,'screens':[],'errors':[],'blockedWrites':[],'roomWrites':[],'uiOverrides':[]}
    async with async_playwright() as driver:
        browser=await driver.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def route(r):
            req=r.request;path=urlsplit(req.url).path.lower()
            if req.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.opus','.mp4','.webm')) or path=='/cdn-cgi/rum':await r.abort();return
            if req.method in ['POST','PUT','DELETE','PATCH'] and path not in ['/api/session','/api/bots/get','/api/normalshop/prepare']:
                report['blockedWrites'].append(path);await r.abort();return
            if path.endswith('/app.js'):
                response=await r.fetch();await r.fulfill(response=response,body=await response.text()+'\nwindow.__bbqa={client,outsideUI};');return
            await r.continue_()
        await context.route('**/*',route)
        username='q882routes_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        registration=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert registration.status==200 and (await registration.json()).get('success')
        page=await context.new_page();page.on('pageerror',lambda error:report['errors'].append(str(error)[:400]))
        async def capture(name):
            for w,h in [(1280,800),(1024,768),(800,600)]:
                await page.set_viewport_size({'width':w,'height':h})
                await page.wait_for_function(QUIET,timeout=45000)
                await page.wait_for_function(IMAGES,timeout=30000)
                await page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                value=await page.evaluate("""()=>{const ui=__bbqa.outsideUI,r=ui.content.getBoundingClientRect(),visible=e=>{for(let n=e;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none'||getComputedStyle(n).visibility==='hidden')return false;}return e.getBoundingClientRect().width>0;},nodes=[...ui.content.querySelectorAll('[data-native-class]')].filter(visible),imgs=[...ui.content.querySelectorAll('img[src]')].filter(visible);return {screen:ui.screen,component:ui.controller?.constructor.name,frame:{x:r.x,y:r.y,w:r.width,h:r.height},inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,width:innerWidth,visibleNativeClasses:[...new Set(nodes.map(n=>n.dataset.nativeClass))].slice(0,20),brokenImages:imgs.filter(i=>!i.naturalWidth).length};}""")
                if name=='pve-finder':
                    value['rewardStatusClear']=await page.evaluate("()=>{const f=__bbqa.outsideUI.controller.teamFinder,r=f.status.getBoundingClientRect();return [...f.root.querySelectorAll('[data-native-id^=frmReward]')].filter(e=>!e.hidden).every(e=>e.querySelector('[data-native-id=lblNum]').getBoundingClientRect().bottom<=r.top+1);}")
                    assert value['rewardStatusClear'],value
                await page.screenshot(path=str(OUT/f'{name}-{w}x{h}.png'),full_page=True)
                report['screens'].append({'name':name,'size':[w,h],**value})
                assert value['inside'] and value['scrollWidth']<=w+1 and not value['brokenImages'],(name,value)
            print(json.dumps({'checked':name,'screens':3}),flush=True)
        try:
            await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
            await page.wait_for_function(QUIET,timeout=120000)
            await page.evaluate('()=>__bbqa.client.ensureRoomSupport()')
            await page.wait_for_function(QUIET,timeout=30000)
            report['build']=await page.locator('meta[name=bb-runtime-build]').get_attribute('content');assert report['build']==BUILD
            await page.evaluate("""()=>{const c=__bbqa.client,send=c.roomCommand.bind(c);window.__m882RoomWrites=[];c.roomCommand=(action,...args)=>{if(!['status','list','directory','subscribe'].includes(action)){__m882RoomWrites.push(action);throw Error('Unexpected room mutation in read-only acceptance');}return send(action,...args);};}""")
            await page.evaluate("()=>__bbqa.outsideUI.navigate('hall')")
            await page.get_by_test_id('m84-find-room').wait_for(timeout=30000)
            await capture('pvp-hall')
            await page.get_by_test_id('m84-find-room').click()
            await page.get_by_test_id('room-access-native-frame').wait_for()
            await page.get_by_test_id('m84-find-room-id').fill('123')
            await page.get_by_test_id('m84-find-room-confirm').click()
            assert await page.get_by_test_id('room-access-native-frame').count()==1
            await page.get_by_test_id('m84-find-room-close').click()
            report['pvpInvalidCodeNoWrite']=True
            await page.evaluate("()=>__bbqa.outsideUI.navigate('pve')")
            await page.get_by_test_id('pve-team-info-open').click()
            await page.get_by_test_id('pve-finder').wait_for(timeout=30000)
            await page.wait_for_function("()=>!!__bbqa.outsideUI.controller.teamFinder?.personal&&!__bbqa.outsideUI.controller.teamFinder.loading",timeout=30000)
            await capture('pve-finder')
            report['pvePersonal']=await page.evaluate("()=>{const f=__bbqa.outsideUI.controller.teamFinder,p=f.personal;return {hiddenMapAnimationStopped:!__bbqa.outsideUI.controller.motionRequest&&!__bbqa.outsideUI.controller.startGameMarker,ownerMatches:p.accountId===f.account,remaining:p.remaining,clears:p.clears,nextClear:p.nextAward?.clearIndex,displayedRewards:[...f.root.querySelectorAll('[data-native-id^=frmReward]')].filter(e=>!e.hidden).map(e=>e.title),footerInside:(()=>{const a=f.root.getBoundingClientRect(),b=__bbqa.outsideUI.footer.getBoundingClientRect();return b.x>=a.x-1&&b.y>=a.y-1&&b.right<=a.right+1&&b.bottom<=a.bottom+1;})()};}")
            assert report['pvePersonal']['hiddenMapAnimationStopped'] and report['pvePersonal']['ownerMatches'] and report['pvePersonal']['footerInside'] and len(report['pvePersonal']['displayedRewards'])==3
            # Exercise the real modal return callback, without replacing UI state.
            await page.evaluate("()=>__bbqa.outsideUI.navigate('inventory')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='inventory'",timeout=30000)
            await page.evaluate('()=>__bbqa.outsideUI.controller.onClose()')
            await page.get_by_test_id('pve-finder').wait_for(timeout=30000)
            await page.wait_for_function("()=>__bbqa.outsideUI.dialogStage?.width===1018",timeout=10000)
            report['pveFinderRestoredFromInventory']=True
            await page.evaluate('()=>__bbqa.outsideUI.controller.requestClose()')
            await page.get_by_test_id('pve-team-info-open').wait_for()
            await page.evaluate("()=>__bbqa.outsideUI.navigate('guild')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='guild'&&!__bbqa.outsideUI.controller.loading.has('guildList')",timeout=30000)
            await capture('guild')
            assert await page.locator('.m856-guild-quick-label').count()==0
            report['guildUsesOriginalQuickJoinCaptionOnly']=True
            await page.evaluate("()=>__bbqa.outsideUI.navigate('shop')")
            await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c?.section==='shop'&&c.cache.normalShop&&!c.loading.has('normalShop')&&c.canMutate()}",timeout=45000)
            await capture('shop')
            buy=page.locator('[data-native-class$="GoodsFrame"] [data-native-id=btnBuy]:enabled:visible').first
            if await buy.count():
                await buy.click();await page.get_by_test_id('normal-shop-dialog').wait_for(timeout=15000)
                report['shopNativeDialog']=await page.get_by_test_id('normal-shop-native-frame').get_attribute('data-native-class')
                await page.get_by_test_id('normal-shop-dialog').locator('[data-native-id=btnClose]').click()
            await page.evaluate("()=>{const ui=__bbqa.outsideUI;ui.eventsTab='activities';return ui.navigate('events',true)}")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.data&&!__bbqa.outsideUI.controller.loading",timeout=30000)
            await capture('activities')
            report['activityRows']=await page.locator('[data-activity]').count();assert report['activityRows']>=23
            report['roomWrites']=await page.evaluate('()=>__m882RoomWrites')
            await page.evaluate("()=>{const ui=__bbqa.outsideUI;ui.eventsTab='mystery';return ui.navigate('events',true)}")
            await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c?.mode==='mystery'&&!!c.data?.mystery&&!c.loading&&!c.busy&&!c.pending}",timeout=30000)
            await page.locator('[data-testid^=meta-mystery-buy-]:enabled').first.click()
            await page.get_by_test_id('meta-mystery-confirm-native').wait_for(timeout=15000)
            for w,h in [(1280,800),(1024,768),(800,600)]:
                await page.set_viewport_size({'width':w,'height':h})
                await page.wait_for_function("()=>[...document.querySelectorAll('.m884-original-dialog img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
                measure=await page.locator('.m884-original-dialog [role=dialog]').evaluate("e=>{const r=e.getBoundingClientRect();return{nativeClass:e.dataset.nativeClass,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth}}")
                assert measure['nativeClass']=='mxml.store.StoreItemBuyAskFrame' and measure['inside'] and measure['scrollWidth']<=w+1,measure
                report['screens'].append({'name':'mystery-confirm','size':[w,h],**measure})
                await page.screenshot(path=str(OUT/f'mystery-confirm-{w}x{h}.png'),full_page=True)
            await page.get_by_test_id('event-dialog-close').click()
            assert await page.get_by_test_id('meta-mystery-confirm-native').count()==0
            report['mysteryClosedWithoutPurchase']=True
            assert not report['errors'] and not report['blockedWrites'] and not report['roomWrites']
        except Exception as error:
            report['failure']=str(error)[:1200];await page.screenshot(path=str(OUT/'failure.png'),full_page=True)
        finally:
            await context.close();await browser.close();(OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'build':report['build'],'screens':len(report['screens']),'errors':report['errors'],'blockedWrites':report['blockedWrites'],'failure':report.get('failure'),'output':str(OUT)},ensure_ascii=False))
    if report.get('failure'):raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
