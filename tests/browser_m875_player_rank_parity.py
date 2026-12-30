"""Targeted public-player-rank VIP parity test with page-local source fixtures.

The same original assets/catalog are used in both modes. M875_LOCAL_UI=1 serves
workspace HTML5 code only; public-only mode never replaces UI, catalog or assets.
Fixture rows live only in the page controller cache and make no server writes.
"""
import asyncio
import json
import os
import secrets
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE, GUARD

OUT = Path(os.getenv('M875_AUDIT_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m875\player-rank'))
REPO = Path(__file__).resolve().parents[1]
LOCAL_UI = os.getenv('M875_LOCAL_UI') == '1'
EXPECTED_BUILD = os.getenv('M875_EXPECT_BUILD')
SIZES = ((1280, 800), (1024, 768), (800, 600))

async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'build':None,'local_ui':LOCAL_UI,'errors':[],'blocked_posts':[],'viewports':[]}
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=route.request.url.split('?',1)[0].lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):
                await route.abort()
            else: await route.continue_()
        async def local_html(route):
            path=urlsplit(route.request.url).path.lstrip('/')
            local=REPO/'www'/Path(path or 'index.html')
            if path.endswith('html5/') or path=='html5':local=REPO/'www'/'html5'/'index.html'
            if path.startswith('html5/') and local.is_file():
                body=local.read_bytes()
                if path.endswith('/app.js'):body+=b'\nwindow.__bbqa={client,outsideUI};'
                mime='text/javascript' if path.endswith('/app.js') else 'text/html' if path.endswith('.html') or path.endswith('html5/') or path=='html5' else 'application/javascript' if path.endswith('.js') else 'text/css' if path.endswith('.css') else 'application/octet-stream'
                await route.fulfill(status=200,content_type=mime,headers={'Cache-Control':'no-store'},body=body);return
            await route.continue_()
        async def instrument(route):
            response=await route.fetch()
            await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        await context.route('**/*',quiet)
        if LOCAL_UI: await context.route('**/html5/**',local_html)
        else: await context.route('**/app.js?*',instrument)
        async def block(route):
            report['blocked_posts'].append(route.request.url.split('?',1)[0]);await route.abort()
        for pattern in ('**/api/shop/purchase','**/api/normalshop/apply','**/api/vip/claim','**/api/vip/activate',
                        '**/api/quests/claim','**/api/guild/**','**/api/inventory/**','**/api/garage/convert',
                        '**/api/netzone-events/action'):
            await context.route(pattern,block)
        username='qa_m875_rank_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'Disposable QA registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('profile')")
        await page.wait_for_function("()=>{const ui=__bbqa.outsideUI,c=__bbqa.client.state.meta?.character,p=ui.controller?.cache?.profile;return !!c&&!!p&&String(p.char_uuid)===String(c.charUuid)}",timeout=45000)
        profile=await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI.controller,p=ui.cache.profile,t=p?.char_tank?.[0];if(!t)throw Error('Own read-only profile has no tank to render the leaderboard preview');return {tank:{tankId:t.tank_tplt_id,level:t.level,externalId:t.external_id,haloId:t.halo_id},avatarId:p.char_avatar,ownUuid:p.char_uuid}}''')
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('leaderboard')")
        await page.wait_for_function("()=>__bbqa.outsideUI.screen==='leaderboard'&&__bbqa.outsideUI.controller",timeout=30000)
        await page.wait_for_function("()=>{const loading=__bbqa.outsideUI.controller.loading;return !loading.has('leaderboard')&&!loading.has('ownRank')}",timeout=45000)
        report['preFixtureState']=await page.evaluate("()=>{const rows=__bbqa.outsideUI.controller.cache.leaderboard?.rank||[];return {section:__bbqa.outsideUI.controller.section,loading:[...__bbqa.outsideUI.controller.loading],rankRows:rows.length,hasOwnRank:!!__bbqa.outsideUI.controller.cache.ownRank,apiVipRows:rows.slice(0,3).map(r=>({uuid:r.char_uuid,name:r.char_name,keys:['char_vip_time','char_vippoint','char_super_vip_time'].map(k=>[k,Object.hasOwn(r,k),r[k]??null])}))}}")
        fixture=await page.evaluate(r'''({tank,avatarId,ownUuid})=>{const ui=__bbqa.outsideUI.controller,clock=ui.client.lastClock;if(!clock||!Number.isFinite(clock.packet.serverTimeSeconds))throw Error('Native server clock unavailable');const now=clock.packet.serverTimeSeconds,vip=ui.assets.chrome.vip||{},available=Object.keys(vip).map(Number).filter(Number.isFinite),maxVip=Math.max(...available),point=n=>{const row=vip[String(n)];if(!row||!Number.isFinite(Number(row.point)))throw Error(`VIP ${n} source threshold unavailable; available ${available.join(',')}`);return Number(row.point)};if(maxVip<6)throw Error(`Source VIP ladder unexpectedly ends at ${maxVip}`);const rows=[
 {char_oid:9810101,char_uuid:'m875-rank-10',char_name:'QA VIP One',char_rank:1,char_point:100,char_level:10,char_vip_time:now+3600,char_super_vip_time:now-20,char_vippoint:point(1),char_avatar:avatarId,char_maintank:tank.tankId,char_maintank_l:tank.level,char_maintank_e:tank.externalId,halo_id:tank.haloId},
 {char_oid:9810102,char_uuid:'m875-rank-11-expired',char_name:'QA Expired',char_rank:2,char_point:200,char_level:11,char_vip_time:now-20,char_super_vip_time:now-20,char_vippoint:point(maxVip),char_avatar:avatarId,char_maintank:tank.tankId,char_maintank_l:tank.level,char_maintank_e:tank.externalId,halo_id:tank.haloId},
 {char_oid:9810103,char_uuid:'m875-rank-35-super',char_name:'QA Super Six',char_rank:3,char_point:300,char_level:35,char_vip_time:now+3600,char_super_vip_time:now+3600,char_vippoint:point(6),char_avatar:avatarId,char_maintank:tank.tankId,char_maintank_l:tank.level,char_maintank_e:tank.externalId,halo_id:tank.haloId},
 {char_oid:9810104,char_uuid:'m875-rank-36-normal',char_name:'QA Normal Maximum',char_rank:4,char_point:400,char_level:36,char_vip_time:now+3600,char_super_vip_time:now-20,char_vippoint:point(maxVip),char_avatar:avatarId,char_maintank:tank.tankId,char_maintank_l:tank.level,char_maintank_e:tank.externalId,halo_id:tank.haloId},
 {char_oid:9810105,char_uuid:'m875-rank-40-super',char_name:'QA Super Maximum',char_rank:5,char_point:500,char_level:40,char_vip_time:now+3600,char_super_vip_time:now+3600,char_vippoint:point(6),char_avatar:avatarId,char_maintank:tank.tankId,char_maintank_l:tank.level,char_maintank_e:tank.externalId,halo_id:tank.haloId}];const url=key=>ui.assets.get(key)?.url||null, effects=[10,11,35,36,40].map(level=>{const ix=level<11?0:Math.min(6,Math.floor((level-11)/5)+1),asset=ix?ui.assets.get(`chrome.charLevelEffect${ix}`):null,s=asset?.levelStrip;return {level,index:ix,asset:asset?.url||null,levelStrip:s?{url:s.url,width:s.width,height:s.height,frames:s.frames,fps:s.fps,left:s.left,top:s.top,blend:s.blend,sha256:s.sha256}:null}});return {serverNow:now,maxVip,profileTank:tank,rows,expected:{small:{VIP1:url('zh_CN/gui_summer/controls/vip/V1.png'),SV6:url('zh_CN/gui_summer/controls/vip/super/SV6.png'),VIPMax:url(`zh_CN/gui_summer/controls/vip/V${maxVip}.png`),SVIPMax:url(`zh_CN/gui_summer/controls/vip/super/SV${maxVip}.png`)},large:{VIP1:url('zh_CN/gui_summer/controls/vip/VIP1.png'),SVIP6:url('zh_CN/gui_summer/controls/vip/super/SVIP6.png')},levels:Object.fromEntries([10,11,35,36,40].map(n=>[n,url(`chrome.charLevel${n}`)]))},effects}}''',profile)
        report.update({'profileTank':profile['tank'],'sourceServerTime':fixture['serverNow'],'sourceEffectMap':fixture['effects'],'expectedAssets':fixture['expected']})
        report['rankStripCatalog']=await page.evaluate("()=>__bbqa.outsideUI.controller.assets.flowPresentation.rankStrips")
        ranked_rows=await page.evaluate(r'''rows=>rows.slice(0,1).flatMap((base)=>Array.from({length:8},(_,rank_type)=>({...base,char_oid:9820000+rank_type,char_uuid:`m875-ranked-${rank_type}`,char_name:`QA Ranked Type ${rank_type}`,char_rank:rank_type+1,char_level:10+rank_type,char_point:1000+rank_type*10,rank_type,rank_name:`Source Rank ${rank_type}`})))''',fixture['rows'])
        async def apply_rows(selected=None,rank_kind='stars',rows=None):
            await page.evaluate('''arg=>{const ui=__bbqa.outsideUI.controller;ui.rankKind=arg.rankKind;ui.rankPage=0;ui.rankPages=1;ui.rankSelected=arg.selected||null;ui.loading.delete('leaderboard');ui.cache.leaderboard={amount:arg.rows.length,rank:arg.rows};ui.render()}''',{'rows':rows or fixture['rows'],'selected':selected,'rankKind':rank_kind})
            await page.wait_for_function("()=>document.querySelectorAll('.m8134-rank-row').length>0",timeout=15000)
            await page.wait_for_function("()=>[...document.querySelectorAll('.m8134-rank-row img,.m8134-rank-preview img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
        await apply_rows()
        def row_measure_js():
            return r'''()=>{
const rows=[...document.querySelectorAll('.m8134-rank-row')];
const box=e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}};
const url=e=>e?new URL(e.currentSrc||e.src,location.href).pathname:null;
return rows.map(row=>{
 const person=row.querySelector('.m8134-rank-person'),name=person?.querySelector('.m8134-rank-name'),vip=person?.querySelector('.dark-rank-vip'),level=person?.querySelector('.m8134-rank-level');
 const strip=level?.querySelector('.dark-bxh-lightning'),image=strip?.querySelector('img'),animation=image?.getAnimations?.()[0];
 return {name:name?.textContent||'',level:level?{aria:level.getAttribute('aria-label'),src:url(level.querySelector('img')),box:box(level)}:null,
  effect:strip?{logical:strip.dataset.nativeLevelEffect,src:url(image),sheet:{w:image?.naturalWidth,h:image?.naturalHeight},clip:box(strip.firstElementChild),host:box(strip),transform:getComputedStyle(strip).transform,playState:animation?.playState||null,currentTime:animation?.currentTime??null,duration:animation?.effect?.getTiming().duration??null,easing:animation?.effect?.getTiming().easing||null}:null,
  vip:vip?{src:url(vip),level:vip.dataset.vipLevel,large:vip.dataset.vipLarge,box:box(vip)}:null,
  nameStyle:name?{color:getComputedStyle(name).color,fontFamily:name.style.fontFamily,textShadow:name.style.textShadow}:null,
  personOrder:[...(person?.children||[])].map(e=>e.classList.contains('m8134-rank-level')?'level':e.classList.contains('m8134-rank-name')?'name':e.classList.contains('dark-rank-vip')?'vip':'other')};
});}'''
        rank_golden=[]
        for width,height in SIZES:
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(150)
            await page.get_by_test_id('rank-row-9810101').click()
            await page.wait_for_function("()=>document.querySelectorAll('.m8134-rank-row').length===5",timeout=15000)
            await page.wait_for_function("()=>{const r=document.querySelector('.m8134-rank-preview-level')?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0}",timeout=15000)
            rows=await page.evaluate(row_measure_js())
            await page.wait_for_timeout(180)
            await page.wait_for_function("()=>{const i=document.querySelector('.m8134-rank-row:nth-child(2) .dark-bxh-lightning img'),a=i?.getAnimations?.()[0];return Number(a?.currentTime)>0}",timeout=5000)
            advanced=await page.evaluate(row_measure_js())
            await page.emulate_media(reduced_motion='reduce');await page.wait_for_timeout(100)
            reduced=await page.evaluate(row_measure_js())
            await page.emulate_media(reduced_motion='no-preference');await page.wait_for_timeout(100)
            resumed=await page.evaluate(row_measure_js())
            await page.evaluate("()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))}");await page.wait_for_timeout(100)
            hidden=await page.evaluate(row_measure_js())
            await page.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}");await page.wait_for_timeout(100)
            visible=await page.evaluate(row_measure_js())
            preview=await page.locator('.m8134-rank-preview').evaluate(r'''e=>{const vip=e.querySelector('.dark-rank-vip'),level=e.querySelector('.m8134-rank-preview-level');const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},path=n=>n?new URL(n.currentSrc||n.src,location.href).pathname:null;return {vip:vip?{src:path(vip),level:vip.dataset.vipLevel,large:vip.dataset.vipLarge,box:box(vip)}:null,level:level?{aria:level.getAttribute('aria-label'),box:box(level),src:path(level.querySelector('img'))}:null}}''')
            rank_golden.append({'size':[width,height],'rows':rows,'advancedRows':advanced,'reducedRows':reduced,'resumedRows':resumed,'hiddenRows':hidden,'visibleRows':visible,'preview':preview})
            await page.screenshot(path=str(OUT/f'rank-normal-preview-{width}x{height}.png'),full_page=True)
            await page.evaluate("()=>{const i=document.querySelector('.m8134-rank-row:nth-child(2) .dark-bxh-lightning img');window.__m875DetachedAnim=i?.getAnimations?.()[0]||null}")
            await page.get_by_test_id('rank-row-9810102').click()
            await page.wait_for_function("()=>document.querySelectorAll('.m8134-rank-row').length===5",timeout=15000)
            await page.wait_for_timeout(100)
            await page.wait_for_function("()=>{const i=document.querySelector('.m8134-rank-preview-level .dark-bxh-lightning img');return !!i&&i.complete&&i.naturalWidth>0}",timeout=10000)
            expired=await page.locator('.m8134-rank-preview').evaluate(r'''e=>{const p=e.querySelector('.m8134-rank-preview-level'),h=p?.querySelector('.dark-bxh-lightning'),i=h?.querySelector('img'),a=i?.getAnimations?.()[0],r=h?.getBoundingClientRect(),pr=p?.getBoundingClientRect();return {vip:!!e.querySelector('.dark-rank-vip'),level:p?.getAttribute('aria-label')||null,effect:h?{src:new URL(i.currentSrc||i.src,location.href).pathname,box:{w:r.width,h:r.height},parent:{w:pr.width,h:pr.height},style:h.getAttribute('style'),parentStyle:p.getAttribute('style'),imageStyle:i.getAttribute('style'),playState:a?.playState||null,duration:a?.effect?.getTiming().duration??null}:null}}''')
            detached=await page.evaluate("()=>({playState:window.__m875DetachedAnim?.playState||null,currentTime:window.__m875DetachedAnim?.currentTime??null})")
            await page.screenshot(path=str(OUT/f'rank-expired-preview-{width}x{height}.png'),full_page=True)
            await page.get_by_test_id('rank-row-9810105').click()
            await page.wait_for_function("()=>document.querySelectorAll('.m8134-rank-row').length===5",timeout=15000)
            super_preview=await page.locator('.m8134-rank-preview').evaluate(r'''e=>{const n=e.querySelector('.dark-rank-vip'),h=e.querySelector('.m8134-rank-preview-level .dark-bxh-lightning'),i=h?.querySelector('img'),a=i?.getAnimations?.()[0];return {vip:n?{src:new URL(n.currentSrc||n.src,location.href).pathname,level:n.dataset.vipLevel,large:n.dataset.vipLarge}:null,effect:h?{src:new URL(i.currentSrc||i.src,location.href).pathname,playState:a?.playState||null,duration:a?.effect.getTiming().duration}:null}}''')
            await page.screenshot(path=str(OUT/f'rank-super-preview-{width}x{height}.png'),full_page=True)
            rank_golden[-1]['expiredPreview']=expired;rank_golden[-1]['superPreview']=super_preview;rank_golden[-1]['detachedAnimation']=detached
            # A re-render disconnects the previous rank's preview strip. The external
            # animation registry must dispose its WAAPI effect after the observer turn.
            disposed=await page.evaluate(r'''()=>{const manager=__bbqa.outsideUI.controller.assets.menuAnimations;return {externalCount:manager.externals.size,connected:[...manager.externals.keys()].every(x=>x.isConnected)}}''')
            rank_golden[-1]['lifecycleAfterSelection']=disposed
        report['viewports']=rank_golden
        ranked_golden=[]
        for width,height in SIZES:
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(120)
            await apply_rows(rank_kind='ranked',rows=ranked_rows)
            await page.wait_for_function("()=>[...document.querySelectorAll('.dark-bxh-medal img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
            measure=await page.evaluate(r'''()=>{const rows=[...document.querySelectorAll('.m8134-rank-row')],scale=document.querySelector('.m8134-rank-row .m8134-rank-level')?.getBoundingClientRect().width/40||1;return {scale,rows:rows.map(row=>{const medal=row.querySelector('.m8134-rank-medal'),host=medal?.querySelector('.dark-bxh-medal'),img=host?.querySelector('img'),anim=img?.getAnimations?.()[0],r=host?.getBoundingClientRect(),style=img?getComputedStyle(img):null,type=Number(row.getAttribute('aria-label')?.match(/QA Ranked Type (\d+)/)?.[1]);return {type,rankName:row.getAttribute('aria-label'),host:host?{class:host.className,logical:host.dataset.nativeRankStrip,box:{w:r.width,h:r.height}}:null,image:img?{src:new URL(img.currentSrc||img.src,location.href).pathname,natural:{w:img.naturalWidth,h:img.naturalHeight},css:{width:style.width,height:style.height,inlineWidth:img.style.width,inlineHeight:img.style.height}}:null,animation:anim?{playState:anim.playState,time:anim.currentTime??null,duration:anim.effect.getTiming().duration,easing:anim.effect.getTiming().easing,frames:anim.effect.getKeyframes().map(x=>x.transform)}:null,staticArt:!!medal?.querySelector('.m8134-rank-medal-art'),medalText:medal?.textContent?.trim()||''}})}}''')
            await page.evaluate("()=>{const img=document.querySelector('.m8134-rank-row:nth-child(2) .dark-bxh-medal img');window.__m875RankDetachedAnim=img?.getAnimations?.()[0]||null}")
            await page.wait_for_function("()=>Number(window.__m875RankDetachedAnim?.currentTime)>0",timeout=5000)
            progressed=await page.evaluate("()=>window.__m875RankDetachedAnim?.currentTime??null")
            await page.screenshot(path=str(OUT/f'ranked-strips-{width}x{height}.png'),full_page=True)
            await apply_rows(selected='m875-ranked-1',rank_kind='ranked',rows=ranked_rows)
            await page.wait_for_timeout(100)
            disposed=await page.evaluate("()=>({playState:window.__m875RankDetachedAnim?.playState||null,currentTime:window.__m875RankDetachedAnim?.currentTime??null})")
            ranked_golden.append({'size':[width,height],'scale':measure['scale'],'fixtureTypes':list(range(8)),'rows':measure['rows'],'progressedTime':progressed,'detachedAnimation':disposed})
        report['rankedViewports']=ranked_golden
        report['build']=await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
        if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,f'Expected {EXPECTED_BUILD}, got {report["build"]}'
        (OUT/'player-rank-parity.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        assert not report['errors'],report['errors']
        assert not report['blocked_posts'],report['blocked_posts']
        for sample in rank_golden:
            rows=sample['rows'];normal=rows[0]['vip'];expired=rows[1]['vip'];supervip=rows[2]['vip'];preview=sample['preview']['vip']
            stage_scale=rows[0]['level']['box']['w']/40
            assert normal and normal['src']==fixture['expected']['small']['VIP1'] and normal['level']=='1' and normal['large']=='false',sample
            assert expired is None,sample
            assert supervip and supervip['src']==fixture['expected']['small']['SV6'] and supervip['level']=='6',sample
            assert rows[3]['vip'] and rows[3]['vip']['src']==fixture['expected']['small']['VIPMax'] and rows[3]['vip']['level']==str(fixture['maxVip']),sample
            assert rows[4]['vip'] and rows[4]['vip']['src']==fixture['expected']['small']['SV6'] and rows[4]['vip']['level']=='6',sample
            assert rows[0]['personOrder']==['level','name','vip'],sample
            assert rows[0]['nameStyle']['color']=='rgb(72, 255, 94)' and rows[2]['nameStyle']['color']=='rgb(255, 192, 0)' and rows[3]['nameStyle']['color']==('rgb(255, 51, 51)' if fixture['maxVip']>=13 else 'rgb(255, 192, 0)'),sample
            assert rows[0]['nameStyle']['fontFamily']=='Tahoma, Arial, sans-serif' and all(x in rows[0]['nameStyle']['textShadow'] for x in ('-1px 0px','1px 0px','0px 1px','0px -1px')),sample
            assert preview and preview['src']==fixture['expected']['large']['VIP1'] and preview['large']=='true',sample
            assert sample['expiredPreview']['vip'] is False,sample
            assert sample['superPreview'] and sample['superPreview']['vip'] is None,sample
            expected_by_level={row['level']:row['levelStrip'] for row in fixture['effects']}
            for index,level in enumerate((10,11,35,36,40)):
                before=rows[index]['effect'];after=sample['advancedRows'][index]['effect'];expected=expected_by_level[level]
                if expected is None:
                    assert before is None and after is None,sample
                    continue
                src=urlsplit(expected['url']).path
                assert before and after and before['src']==src and after['src']==src,sample
                assert before['sheet']=={'w':expected['width']*expected['frames'],'h':expected['height']},sample
                assert abs(before['clip']['w']-expected['width']*.5*stage_scale)<.05 and abs(before['clip']['h']-expected['height']*.5*stage_scale)<.05,sample
                assert abs(before['host']['w']-40*stage_scale)<.05 and abs(before['host']['h']-20*stage_scale)<.05,sample
                assert before['duration']==expected['frames']*1000/expected['fps'] and before['easing']==f"steps({expected['frames']})",sample
                assert before['transform']=='matrix(0.5, 0, 0, 0.5, 0, 0)',sample
                assert before['playState']=='running' and after['currentTime']>before['currentTime'],sample
                assert sample['reducedRows'][index]['effect']['playState']=='paused' and sample['resumedRows'][index]['effect']['playState']=='running',sample
                assert sample['hiddenRows'][index]['effect']['playState']=='paused' and sample['visibleRows'][index]['effect']['playState']=='running',sample
            assert sample['expiredPreview']['effect'] and sample['expiredPreview']['effect']['playState']=='running' and abs(sample['expiredPreview']['effect']['box']['w']-80*stage_scale)<.05 and abs(sample['expiredPreview']['effect']['box']['h']-40*stage_scale)<.05,sample
            assert sample['superPreview']['effect'] and sample['superPreview']['effect']['playState']=='running' and sample['superPreview']['effect']['duration']==583.3333333333334,sample
            assert sample['detachedAnimation']['playState']=='idle' and sample['detachedAnimation']['currentTime'] is None,sample
        for sample in ranked_golden:
            assert [row['type'] for row in sample['rows']]==list(range(8)),sample
            for row in sample['rows']:
                kind=str(row['type']);source=report['rankStripCatalog'].get(kind)
                if row['type']==5:
                    assert source is None and row['host'] is None and row['animation'] is None and row['staticArt'] and 'Source Rank 5' in row['rankName'] and 'Source Rank 5' in row['medalText'],sample
                    continue
                assert source and row['host'] and row['image'] and row['animation'],sample
                logical_width=34 if row['type']==7 else 28
                logical_height=round(logical_width*source['height']/source['width'])
                stage_scale=sample['scale']
                assert row['image']['src']==urlsplit(source['url']).path,sample
                assert row['image']['natural']=={'w':source['width'],'h':source['height']*source['frames']},sample
                assert row['host']['logical']==source['logical'],sample
                assert abs(row['host']['box']['w']-logical_width*stage_scale)<.05 and abs(row['host']['box']['h']-logical_height*stage_scale)<.05,sample
                assert row['image']['css']['inlineWidth']==f'{logical_width}px' and row['image']['css']['inlineHeight']==f'{100*source["frames"]}%',sample
                assert abs(float(row['image']['css']['height'].removesuffix('px'))-logical_height*source['frames'])<.05,sample
                assert row['animation']['playState']=='running' and row['animation']['duration']==source['frames']*1000/source['fps'],sample
                assert row['animation']['easing']==f"steps({source['frames']})" and row['animation']['frames']==['translateY(0px)','translateY(-100%)'],sample
            assert sample['progressedTime']>0,sample
            assert sample['detachedAnimation']['playState']=='idle' and sample['detachedAnimation']['currentTime'] is None,sample
        await browser.close()
    print(json.dumps({'build':report['build'],'local_ui':LOCAL_UI,'samples':len(rank_golden),'errors':report['errors'],'blocked_posts':report['blocked_posts'],'output':str(OUT)},ensure_ascii=False))

if __name__=='__main__':asyncio.run(main())
