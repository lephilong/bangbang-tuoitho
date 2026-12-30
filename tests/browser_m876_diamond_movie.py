"""Selected Diamond rank native SWF playback/cleanup parity check.

Rows and VIP/level data are page-local fixtures. The SWF is fetched from its
verified original public URL; no gameplay action or server mutation is made.
"""
import asyncio, hashlib, json, os, secrets, sys, time
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageChops
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE, GUARD

OUT=Path(os.getenv('M876_DIAMOND_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m876\diamond-movie'))
REPO=Path(__file__).resolve().parents[1]
LOCAL_UI=os.getenv('M876_LOCAL_UI')=='1'
EXPECTED_BUILD=os.getenv('M876_EXPECT_BUILD')
EXPECTED=int(os.getenv('M876_EXPECT_DIAMOND','1'))
SIZES=((1280,800),(1024,768),(800,600))
SOURCE='2c9b4a49584e79937a515607500c046a63a6ecb1b48479211d26017d2a7ea2ae'
MOVIE='c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6'
LOGICAL='zh_CN/gui_summer/controls/ladder/section_icon_diamon.swf'

async def main():
    sys.stdout.reconfigure(encoding='utf-8'); OUT.mkdir(parents=True,exist_ok=True)
    report={'local_ui':LOCAL_UI,'expected_build':EXPECTED_BUILD,'expected_diamond':EXPECTED,'build':None,'errors':[],'blockedWrites':[],'viewports':[]}
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=urlsplit(route.request.url).path.lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')): await route.abort()
            else: await route.continue_()
        async def local_html(route):
            path=urlsplit(route.request.url).path.lstrip('/'); local=REPO/'www'/Path(path or 'index.html')
            if path in ('html5','html5/'): local=REPO/'www'/'html5'/'index.html'
            if path.startswith('html5/') and local.is_file():
                body=local.read_bytes()
                if path.endswith('/app.js'): body+=b'\nwindow.__bbqa={client,outsideUI};'
                mime='text/javascript' if path.endswith('/app.js') else 'text/html' if path.endswith('.html') or path in ('html5','html5/') else 'application/javascript' if path.endswith('.js') else 'text/css' if path.endswith('.css') else 'application/octet-stream'
                await route.fulfill(status=200,content_type=mime,headers={'Cache-Control':'no-store'},body=body); return
            await route.continue_()
        async def instrument(route):
            response=await route.fetch(); await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block(route):
            if route.request.method.upper() in {'POST','PUT','PATCH','DELETE'}:
                report['blockedWrites'].append(route.request.url.split('?',1)[0]); await route.abort()
            else: await route.continue_()
        await context.route('**/*',quiet)
        if LOCAL_UI: await context.route('**/html5/**',local_html)
        else: await context.route('**/app.js?*',instrument)
        for pattern in ('**/api/inventory/**','**/api/shop/purchase','**/api/normalshop/apply','**/api/vip/claim','**/api/vip/activate','**/api/guild/**','**/api/garage/convert','**/api/netzone-events/action'):
            await context.route(pattern,block)
        username='qa_m876_diamond_'+str(int(time.time()))+secrets.token_hex(2); password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'Disposable QA registration failed'
        page=await context.new_page(); page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.emulate_media(reduced_motion='no-preference')
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('profile')")
        await page.wait_for_function("()=>{const p=__bbqa.outsideUI.controller?.cache?.profile,c=__bbqa.client.state.meta?.character;return !!p&&!!c&&String(p.char_uuid)===String(c.charUuid)}",timeout=45000)
        profile=await page.evaluate("()=>{const p=__bbqa.outsideUI.controller.cache.profile,t=p.char_tank?.[0];if(!t)throw Error('No own profile tank for rank preview');return {tank:{tankId:t.tank_tplt_id,level:t.level,externalId:t.external_id,haloId:t.halo_id},avatarId:p.char_avatar}}")
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('leaderboard')")
        await page.wait_for_function("()=>__bbqa.outsideUI.screen==='leaderboard'&&__bbqa.outsideUI.controller",timeout=30000)
        await page.wait_for_function("()=>{const l=__bbqa.outsideUI.controller.loading;return !l.has('leaderboard')&&!l.has('ownRank')}",timeout=45000)
        report['realBeforeFixture']=await page.evaluate("()=>({rows:(__bbqa.outsideUI.controller.cache.leaderboard?.rank||[]).slice(0,3).map(r=>({uuid:r.char_uuid,vipKeys:['char_vip_time','char_vippoint','char_super_vip_time'].map(k=>[k,Object.hasOwn(r,k),r[k]??null])})),build:document.querySelector('meta[name=bb-runtime-build]')?.content||null})")
        await page.evaluate(r'''({profile})=>{const ui=__bbqa.outsideUI.controller,now=ui.client.lastClock.packet.serverTimeSeconds,t=profile.tank;const rows=Array.from({length:8},(_,rank_type)=>({char_oid:9860000+rank_type,char_uuid:`m876-ranked-${rank_type}`,char_name:`M876 QA Rank ${rank_type}`,char_rank:rank_type+1,char_point:9000+rank_type,rank_type,rank_name:`Source Rank ${rank_type}`,char_level:10,char_avatar:profile.avatarId,char_maintank:t.tankId,char_maintank_l:t.level,char_maintank_e:t.externalId,halo_id:t.haloId,char_vip_time:now-30,char_super_vip_time:now-30,char_vippoint:0}));ui.rankKind='ranked';ui.rankPage=0;ui.rankPages=1;ui.rankSelected='m876-ranked-5';ui.loading.delete('leaderboard');ui.cache.leaderboard={amount:rows.length,rank:rows};ui.render();window.__m876Rows=rows}''',{'profile':profile})
        report['afterFixture']=await page.evaluate("()=>({screen:__bbqa.outsideUI.screen,section:__bbqa.outsideUI.controller.section,loading:[...__bbqa.outsideUI.controller.loading],cacheRows:__bbqa.outsideUI.controller.cache.leaderboard?.rank?.length,domRows:document.querySelectorAll('.m8134-rank-row').length,errors:__bbqa.outsideUI.controller.errors||null})")
        (OUT/'diamond-movie.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        async def measure():
            return await page.evaluate(r'''()=>{const rows=[...document.querySelectorAll('.m8134-rank-row')],manager=__bbqa.outsideUI.controller.assets.menuAnimations,items=[...manager.items.values()].map(x=>({logical:x.asset?.logical||null,state:x.state||null,priority:x.nativePriority,active:!!x.movie?.active,player:!!x.movie?.player,connected:x.host.isConnected}));return {rows:rows.map(r=>{const h=r.querySelector('[data-rank-effect-fallback="original-flash-timeline"]'),native=h?.querySelector('[data-native-menu-animation]'),it=native?manager.items.get(native):null;return {label:r.getAttribute('aria-label'),type:Number(r.getAttribute('aria-label')?.match(/M876 QA Rank (\d+)/)?.[1]),diamond:h?{source:h.dataset.nativeSourceSha256,movie:h.dataset.nativeMovieSha256,mode:native?.dataset.animationMode||null,playing:native?.dataset.animationPlaying||null,host:{x:h.getBoundingClientRect().x,y:h.getBoundingClientRect().y,w:h.getBoundingClientRect().width,h:h.getBoundingClientRect().height},logical:native?.dataset.nativeMenuAnimation||null,state:it?.state||null,priority:it?.nativePriority??null,active:!!it?.movie?.active,player:!!it?.movie?.player,playerElement:!!it?.movie?.player?.isConnected}:null,staticArt:!!r.querySelector('.m8134-rank-medal-art')}}),items,managerCount:manager.nativeCount?.()??null,selected:__bbqa.outsideUI.controller.rankSelected}}''')
        await page.wait_for_function("()=>document.querySelectorAll('.m8134-rank-row').length===8",timeout=15000)
        for width,height in SIZES:
            await page.set_viewport_size({'width':width,'height':height}); await page.wait_for_timeout(180)
            if EXPECTED:
                await page.wait_for_function("()=>{const h=document.querySelector('[data-rank-effect-fallback] [data-native-menu-animation]');return h?.dataset.animationMode==='native-swf'&&h.dataset.animationPlaying==='true'}",timeout=30000)
            s=await measure(); report['viewports'].append({'size':[width,height],**s})
            await page.screenshot(path=str(OUT/f'diamond-{width}x{height}.png'),full_page=True)
        report['build']=report['realBeforeFixture']['build']
        # Capture the actual public SWF bytes independently of the renderer.
        movie_url=BASE+'/html5/assets_m84/panels/movies/'+MOVIE+'.swf'
        movie_response=await context.request.get(movie_url); movie_bytes=await movie_response.body()
        report['movieResponse']={'status':movie_response.status,'bytes':len(movie_bytes),'sha256':hashlib.sha256(movie_bytes).hexdigest(),'url':urlsplit(movie_url).path}
        if report['viewports'][0]['rows'][5]['diamond']:
            await page.emulate_media(reduced_motion='reduce'); await page.wait_for_timeout(120)
            await page.wait_for_function("()=>document.querySelector('[data-rank-effect-fallback] [data-native-menu-animation]')?.dataset.animationMode==='still'",timeout=10000)
            report['reducedMotion']=await measure()
            await page.emulate_media(reduced_motion='no-preference'); await page.wait_for_timeout(300)
            await page.wait_for_function("()=>{const h=document.querySelector('.m8134-rank-row:nth-child(6) [data-rank-effect-fallback=original-flash-timeline] [data-native-menu-animation]');return h?.dataset.animationMode==='native-swf'&&h.dataset.animationPlaying==='true'}",timeout=20000)
            first=await page.locator('.m8134-rank-row:nth-child(6) [data-rank-effect-fallback="original-flash-timeline"]').screenshot()
            await page.wait_for_timeout(350)
            second=await page.locator('.m8134-rank-row:nth-child(6) [data-rank-effect-fallback="original-flash-timeline"]').screenshot()
            (OUT/'diamond-motion-a.png').write_bytes(first)
            (OUT/'diamond-motion-b.png').write_bytes(second)
            pixels_a=Image.open(BytesIO(first)).convert('RGBA')
            pixels_b=Image.open(BytesIO(second)).convert('RGBA')
            report['motionProof']={'pixelHashA':hashlib.sha256(pixels_a.tobytes()).hexdigest(),'pixelHashB':hashlib.sha256(pixels_b.tobytes()).hexdigest(),'changedPixels':sum(pixels_a.tobytes()[i:i+4]!=pixels_b.tobytes()[i:i+4] for i in range(0,len(pixels_a.tobytes()),4)),'differenceBox':ImageChops.difference(pixels_a,pixels_b).convert('RGB').getbbox(),'capture1':hashlib.sha256(first).hexdigest(),'capture2':hashlib.sha256(second).hexdigest(),'different':pixels_a.tobytes()!=pixels_b.tobytes(),'playing':(await measure())['rows'][5]['diamond']}
            old=await page.locator('.m8134-rank-row:nth-child(6) [data-rank-effect-fallback="original-flash-timeline"]').evaluate("e=>{window.__m876Old=e;return e}")
            await page.get_by_test_id('rank-row-9860004').click()
            await page.wait_for_function("()=>!document.querySelector('[data-rank-effect-fallback=original-flash-timeline]')",timeout=10000)
            await page.wait_for_function("()=>[...__bbqa.outsideUI.controller.assets.menuAnimations.items.values()].every(i=>i.asset?.logical!=='zh_CN/gui_summer/controls/ladder/section_icon_diamon.swf')",timeout=10000)
            report['afterDeselect']=await page.evaluate("()=>({connected:window.__m876Old.isConnected,managerCount:__bbqa.outsideUI.controller.assets.menuAnimations.nativeCount?.()??null,items:[...__bbqa.outsideUI.controller.assets.menuAnimations.items.values()].filter(x=>x.asset?.logical===\"zh_CN/gui_summer/controls/ladder/section_icon_diamon.swf\").map(x=>({state:x.state,active:!!x.movie?.active,player:!!x.movie?.player}))})")
            await page.evaluate("async()=>await __bbqa.outsideUI.navigate('profile')")
            await page.wait_for_function("()=>__bbqa.outsideUI.screen==='profile'",timeout=30000)
            await page.wait_for_timeout(120)
            report['afterNavigate']=await page.evaluate("()=>({diamondHosts:document.querySelectorAll('[data-rank-effect-fallback=original-flash-timeline]').length,managerCount:__bbqa.outsideUI.controller.assets.menuAnimations.nativeCount?.()??null,oldConnected:window.__m876Old.isConnected})")
        (OUT/'diamond-movie.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        assert report['build'] is None or not EXPECTED_BUILD or report['build']==EXPECTED_BUILD,report['build']
        assert report['movieResponse']=={'status':200,'bytes':256668,'sha256':MOVIE,'url':f'/html5/assets_m84/panels/movies/{MOVIE}.swf'},report['movieResponse']
        assert not report['errors'] and not report['blockedWrites'],report
        for sample in report['viewports']:
            rows=sample['rows']; assert [r['type'] for r in rows]==list(range(8)),sample
            assert all(r['diamond'] is None for i,r in enumerate(rows) if i!=5),sample
            if EXPECTED:
                d=rows[5]['diamond']; assert d and d['source']==SOURCE and d['movie']==MOVIE and d['mode']=='native-swf' and d['playing']=='true',sample
                assert d['logical']==LOGICAL and d['active'] and d['player'] and d['playerElement'],sample
                assert sum(i['logical']==LOGICAL and i['active'] and i['player'] for i in sample['items'])==1,sample
        if EXPECTED:
            if report['viewports'][0]['rows'][5]['diamond']:
                assert report['motionProof']['different'],report['motionProof']
                reduced=report['reducedMotion']['rows'][5]['diamond']; assert reduced and reduced['mode']=='still' and not reduced['active'] and not reduced['player'],report['reducedMotion']
                assert report['afterDeselect']['connected'] is False and not report['afterDeselect']['items'] and report['afterNavigate']['diamondHosts']==0,report
        (OUT/'diamond-movie.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        await browser.close()
    print(json.dumps({'build':report['build'],'local_ui':LOCAL_UI,'diamond':report['viewports'][0]['rows'][5]['diamond'],'movie':report['movieResponse'],'motion':report.get('motionProof'),'output':str(OUT)},ensure_ascii=False))
if __name__=='__main__': asyncio.run(main())
