"""Targeted public-only read pass for Guild, inventory, profile and VIP panels.

Uses a disposable account, instruments only the app boundary, and aborts every
non-registration POST. It records ready-state evidence at the three parity sizes;
it does not synthesize account membership or replace UI/assets/catalog data.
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

OUT = Path(os.getenv('M874_AUDIT_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m874\guild-vip-readiness'))
REPO = Path(__file__).resolve().parents[1]
LOCAL_UI = os.getenv('M874_LOCAL_UI') == '1'
EXPECTED_BUILD = os.getenv('M874_EXPECT_BUILD')
SIZES = ((1280, 800), (1024, 768), (800, 600))

async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'build': None, 'screens': [], 'errors': [], 'blocked_posts': [], 'local_ui':LOCAL_UI}
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport={'width': 1280, 'height': 800})
        async def quiet(route):
            path = route.request.url.split('?', 1)[0].lower()
            if route.request.resource_type == 'media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):
                await route.abort()
            else:
                await route.continue_()
        async def local_html(route):
            path = urlsplit(route.request.url).path.lstrip('/')
            local = REPO / 'www' / Path(path or 'index.html')
            if path.endswith('html5/') or path == 'html5':
                local = REPO / 'www' / 'html5' / 'index.html'
            if path.startswith('html5/') and local.is_file():
                body = local.read_bytes()
                if path.endswith('/app.js'):
                    body += b'\nwindow.__bbqa={client,outsideUI};'
                await route.fulfill(status=200, content_type='text/javascript' if path.endswith('/app.js') else ('text/html' if path.endswith('.html') or path.endswith('html5/') or path=='html5' else 'application/javascript' if path.endswith('.js') else 'text/css' if path.endswith('.css') else 'application/octet-stream'), headers={'Cache-Control':'no-store'}, body=body)
                return
            await route.continue_()
        async def instrument(route):
            response = await route.fetch()
            await route.fulfill(response=response, body=(await response.text()) + '\nwindow.__bbqa={client,outsideUI};')
        await context.route('**/*', quiet)
        if LOCAL_UI:
            await context.route('**/html5/**', local_html)
        else:
            await context.route('**/app.js?*', instrument)
        async def block_write(route):
            report['blocked_posts'].append({'url':route.request.url.split('?',1)[0]})
            await route.abort()
        for pattern in ('**/api/shop/purchase','**/api/normalshop/apply','**/api/vip/claim','**/api/vip/activate','**/api/quests/claim','**/api/guild/**','**/api/inventory/**'):
            await context.route(pattern, block_write)
        username = 'qa_m874_panels_' + str(int(time.time())) + secrets.token_hex(2)
        password = secrets.token_urlsafe(20)
        response = await context.request.post(BASE + '/api/register', data={'username':username,'password':password,'confirmPassword':password})
        assert response.status == 200 and (await response.json()).get('success'), 'Disposable QA registration failed'
        page = await context.new_page()
        page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy", timeout=60000)
        await page.evaluate(GUARD)
        routes = [('guild', None), ('inventory', None), ('profile', None), ('events', 'vip'), ('events', 'vip_privileges')]
        for screen, tab in routes:
            if tab:
                await page.evaluate(f"async()=>{{__bbqa.outsideUI.eventsTab='{tab}';await __bbqa.outsideUI.navigate('events',true)}}")
            else:
                await page.evaluate(f"async()=>await __bbqa.outsideUI.navigate('{screen}')")
            await page.wait_for_function(f"()=>__bbqa.outsideUI.screen==='{screen}'", timeout=30000)
            if tab:
                await page.wait_for_function(f"()=>__bbqa.outsideUI.eventsTab==='{tab}'", timeout=15000)
            if screen=='profile' and EXPECTED_BUILD:
                await page.wait_for_function("()=>{const ui=__bbqa.outsideUI,c=__bbqa.client.state.meta?.character,p=ui.controller?.cache?.profile;return !!p&&!!c&&String(p.char_uuid)===String(c.charUuid)}", timeout=45000)
            await page.wait_for_timeout(5000 if tab else 900)
            data = await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI,root=document.querySelector('.m8-content:not([hidden])')||document.querySelector('[data-screen]')||document.body,vis=e=>{if(!e||e.hidden)return false;for(let n=e;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);if(n.hidden||s.display==='none'||s.visibility==='hidden')return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}},texts=[...root.querySelectorAll('h1,h2,h3,strong,p,span,label,button,[role=tab]')].filter(vis).map(e=>e.innerText?.trim()).filter(Boolean),c=__bbqa.client.state.meta?.character||{},p=ui.controller?.cache?.profile||null,own=!!p&&String(p.char_uuid)===String(c.charUuid),n=v=>Number.isFinite(Number(v))?Number(v):null,s1016={vipTime:n(c.vipTime),vipPoints:n(c.vipPoints),superVipTime:n(c.superVipTime)},observechar=own?{vipTime:n(p.char_vip_time),vipPoints:n(p.char_vippoint),superVipTime:n(p.char_super_vip_time)}:null;return {screen:ui.screen,tab:ui.eventsTab||null,controller:ui.controller?.constructor?.name||null,loading:[...(ui.controller?.loading||[])],host:r(root),visibleText:texts.slice(0,120),visibleControls:[...root.querySelectorAll('button,input,select,textarea,[role=button]')].filter(vis).map(e=>({testid:e.dataset.testid||null,nativeId:e.dataset.nativeId||null,label:e.getAttribute('aria-label')||e.innerText?.trim().slice(0,80)||'',disabled:e.disabled,rect:r(e)})),vipData:ui.controller?.data?.vip||ui.controller?.cache?.vip||null,ownVipCrossCheck:{sameCharacter:own,s1016,observechar,match:!!observechar&&Object.keys(s1016).every(k=>s1016[k]!==null&&observechar[k]===s1016[k])},accountGuild:!!ui.snapshot?.account?.guild}}''')
            item = {'screen':screen,'tab':tab,'readyMeasurement':data,'viewports':[]}
            for width, height in SIZES:
                await page.set_viewport_size({'width':width,'height':height})
                await page.wait_for_timeout(180)
                shot = await page.evaluate(r'''()=>{const root=document.querySelector('.m8-content:not([hidden])')||document.querySelector('[data-screen]')||document.body;const r=root.getBoundingClientRect();return {frame:{x:r.x,y:r.y,w:r.width,h:r.height},body:{w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight},visibleImages:[...root.querySelectorAll('img[src]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'}).map(e=>({src:e.currentSrc||e.src,loaded:e.complete&&e.naturalWidth>0,w:e.naturalWidth,h:e.naturalHeight})),visibleControls:[...root.querySelectorAll('button,input,select,textarea,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&!e.hidden&&getComputedStyle(e).display!=='none'}).length}}''')
                item['viewports'].append({'width':width,'height':height,**shot})
                await page.screenshot(path=str(OUT / f'{screen}-{tab or "main"}-{width}x{height}.png'), full_page=True)
            report['screens'].append(item)
        report['build'] = await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
        if EXPECTED_BUILD:
            assert report['build']==EXPECTED_BUILD, f'Expected build {EXPECTED_BUILD}, got {report["build"]}'
        report['serverState'] = await page.evaluate("()=>({accountGuild:!!__bbqa.client.state.account?.guild,accountId:__bbqa.client.state.account?.accountId||null,phase:__bbqa.client.state.phase})")
        # The source group-rank client binds VIP timestamps/points into the leader
        # cell. Inject rows only in this page's transient UI cache: no account,
        # catalog, assets or server data is changed and no write route is called.
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('leaderboard')")
        await page.wait_for_function("()=>__bbqa.outsideUI.screen==='leaderboard'&&__bbqa.outsideUI.controller", timeout=30000)
        fixture = await page.evaluate(r'''()=>{const ui=__bbqa.outsideUI.controller,clock=ui.client.lastClock;if(!clock||!Number.isFinite(clock.packet.serverTimeSeconds))throw Error('Native server clock unavailable');const now=clock.packet.serverTimeSeconds,points=Math.max(1,...Object.values(ui.assets.chrome.vip||{}).map(x=>Number(x.point)||0))+1,vipLevel=Math.max(0,...Object.entries(ui.assets.chrome.vip||{}).filter(([,v])=>points>=Number(v.point)).map(([k])=>Number(k))),normal=ui.assets.get(`zh_CN/gui_summer/controls/vip/V${vipLevel}.png`),superVip=ui.assets.get(`zh_CN/gui_summer/controls/vip/super/SV${vipLevel}.png`),rankAssets=Object.fromEntries([1,2,3,4,5].map(n=>{const a=ui.assets.get(`zh_CN/gui_summer/controls/clan/rank_${n}.png`);return[n,a?{src:a.url,w:a.width,h:a.height}:null]})),viewAsset=ui.assets.get('zh_CN/gui_summer/controls/clan/button_view.png'),rows=[
 {rank:1,guild_id:910001,guild_name:'QA Guild Normal',guild_leader:'QA Normal',guild_number:4,guild_level:12,guild_teamlevel:40,guild_leader_level:36,guild_leader_vip:now+3600,guild_leader_super_vip:now-20,guild_leader_vippoint:points},
 {rank:2,guild_id:910002,guild_name:'QA Guild Expired',guild_leader:'QA Expired',guild_number:3,guild_level:8,guild_teamlevel:20,guild_leader_level:28,guild_leader_vip:now-20,guild_leader_super_vip:now-20,guild_leader_vippoint:points},
 {rank:3,guild_id:910003,guild_name:'QA Guild Super',guild_leader:'QA Super',guild_number:5,guild_level:15,guild_teamlevel:51,guild_leader_level:36,guild_leader_vip:now+3600,guild_leader_super_vip:now+3600,guild_leader_vippoint:points},
 {rank:4,guild_id:910004,guild_name:'QA Guild Four',guild_leader:'QA Four',guild_number:6,guild_level:14,guild_teamlevel:45,guild_leader_level:32,guild_leader_vip:now+3600,guild_leader_super_vip:now-20,guild_leader_vippoint:points},
 {rank:5,guild_id:910005,guild_name:'QA Guild Five',guild_leader:'QA Five',guild_number:7,guild_level:13,guild_teamlevel:43,guild_leader_level:30,guild_leader_vip:now-20,guild_leader_super_vip:now-20,guild_leader_vippoint:points},
 {rank:1,team_id:920001,team_name:'QA Team Normal',team_level:10,team_leader:'QA Normal',guild_name:'QA Guild',team_leader_vip:now+3600,team_leader_super_vip:now-20,team_leader_vippoint:points},
 {rank:2,team_id:920002,team_name:'QA Team Expired',team_level:7,team_leader:'QA Expired',guild_name:'QA Guild',team_leader_vip:now-20,team_leader_super_vip:now-20,team_leader_vippoint:points},
 {rank:3,team_id:920003,team_name:'QA Team Super',team_level:14,team_leader:'QA Super',guild_name:'QA Guild',team_leader_vip:now+3600,team_leader_super_vip:now+3600,team_leader_vippoint:points}];return {now,points,vipLevel,expected:{normal:{src:normal?.url||null,w:normal?.width||null,h:normal?.height||null},super:{src:superVip?.url||null,w:superVip?.width||null,h:superVip?.height||null},ranks:rankAssets,view:viewAsset?{src:viewAsset.url,w:viewAsset.width,h:viewAsset.height}:null},rows}}''')
        rank_result = {'sourceServerTime':fixture['now'],'vipPoints':fixture['points'],'vipLevel':fixture['vipLevel'],'expectedAssets':fixture['expected'],'kinds':[]}
        for kind in ('guild','team'):
            await page.evaluate('''arg=>{const ui=__bbqa.outsideUI.controller;ui.rankKind=arg.kind;ui.rankPage=0;ui.rankPages=1;ui.loading.delete('leaderboard');const datas=arg.rows.filter(r=>arg.kind==='guild'?r.guild_id:r.team_id);ui.cache.leaderboard={amount:datas.length,datas};ui.render()}''', {'kind':kind,'rows':fixture['rows']})
            await page.wait_for_function("()=>{const rows=[...document.querySelectorAll('.m82-rank-entry')];return rows.length>0&&rows.every(r=>[...r.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0))}", timeout=30000)
            for width,height in SIZES:
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(180)
                measure=await page.locator('.m82-rank-entry').evaluate_all(r'''(rows,kind)=>rows.map(row=>{const cells=[...row.querySelectorAll('[role=cell]')],name=cells[kind==='guild'?2:3],vip=name?.querySelector('.dark-rank-vip,[data-vip-level]'),level=name?.querySelector('.guild-rank-level'),rank=cells[0]?.querySelector('img'),view=row.querySelector('button[data-testid^="rank-"] img'),button=row.querySelector('button[data-testid^="rank-"]');const box=e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}};return {text:name?.innerText||'',vip:vip?{level:vip.dataset.vipLevel||null,src:new URL(vip.currentSrc||vip.src,location.href).pathname,alt:vip.alt,title:vip.title,box:box(vip)}:null,guildLevel:level?{src:new URL(level.currentSrc||level.src,location.href).pathname,alt:level.alt,box:box(level)}:null,rankArt:rank?{src:new URL(rank.currentSrc||rank.src,location.href).pathname,alt:rank.alt,box:box(rank)}:null,view:{label:button?.getAttribute('aria-label')||'',art:view?{src:new URL(view.currentSrc||view.src,location.href).pathname,box:box(view)}:null},order:[...name?.childNodes||[]].map(n=>n.nodeType===Node.TEXT_NODE?'text':n.classList?.contains('guild-rank-level')?'level':n.classList?.contains('dark-rank-vip')?'vip':n.tagName?.toLowerCase()).filter(Boolean)}})''',kind)
                rank_result['kinds'].append({'kind':kind,'width':width,'height':height,'rows':measure})
                await page.screenshot(path=str(OUT / f'rank-fixture-{kind}-{width}x{height}.png'),full_page=True)
        report['rankVipFixture']=rank_result
        report['s1016OwnProfileCrossCheck']=next((s['readyMeasurement']['ownVipCrossCheck'] for s in report['screens'] if s['screen']=='profile'),None)
        (OUT / 'guild-vip-readiness.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        assert not report['errors'], report['errors']
        assert not report['blocked_posts'], f'Unexpected attempted POST writes: {report["blocked_posts"]}'
        if EXPECTED_BUILD:
            assert report['s1016OwnProfileCrossCheck'] and report['s1016OwnProfileCrossCheck']['match'], report['s1016OwnProfileCrossCheck']
        for view in rank_result['kinds']:
            rows=view['rows']
            assert len(rows)==(5 if view['kind']=='guild' else 3), view
            assert rows[0]['vip'] and rows[0]['vip']['src']==rank_result['expectedAssets']['normal']['src'], view
            assert rows[1]['vip'] is None, view
            assert rows[2]['vip'] and rows[2]['vip']['src']==rank_result['expectedAssets']['super']['src'], view
            scale=rows[0]['vip']['box']['w']/rank_result['expectedAssets']['normal']['w']
            for row,asset in ((rows[0],rank_result['expectedAssets']['normal']),(rows[2],rank_result['expectedAssets']['super'])):
                assert abs(row['vip']['box']['w']/asset['w']-scale)<0.02 and abs(row['vip']['box']['h']/asset['h']-scale)<0.02, view
            if view['kind']=='guild':
                assert all(row['guildLevel'] for row in rows), view
                assert rows[0]['order']==['level','span','vip'] and rows[2]['order']==['level','span','vip'], view
                assert all(row['rankArt'] and row['rankArt']['src']==rank_result['expectedAssets']['ranks'][str(index+1)]['src'] and row['rankArt']['alt']==str(index+1) for index,row in enumerate(rows)), view
                assert all(row['view']['art'] and row['view']['art']['src']==rank_result['expectedAssets']['view']['src'] and row['view']['label'].startswith('Xem Guild') for row in rows), view
                scale=rows[0]['vip']['box']['w']/rank_result['expectedAssets']['normal']['w']
                for index,row in enumerate(rows):
                    asset=rank_result['expectedAssets']['ranks'][str(index+1)]
                    assert abs(row['rankArt']['box']['w']/asset['w']-scale)<0.02 and abs(row['rankArt']['box']['h']/asset['h']-scale)<0.02, view
                    asset=rank_result['expectedAssets']['view']
                    assert abs(row['view']['art']['box']['w']/asset['w']-scale)<0.02 and abs(row['view']['art']['box']['h']/asset['h']-scale)<0.02, view
                    assert abs(row['guildLevel']['box']['w']/43-scale)<0.02 and abs(row['guildLevel']['box']['h']/21.5-scale)<0.02, view
            else:
                assert rows[0]['order']==['vip','span'] and rows[2]['order']==['vip','span'], view
                assert all(row['rankArt'] is None and row['view']['label'].startswith('Xem đội') for row in rows), view
        await browser.close()
    print(json.dumps({'build':report['build'],'screens':[(s['screen'],s['tab']) for s in report['screens']],'errors':report['errors'],'blocked_posts':report['blocked_posts'],'output':str(OUT)}, ensure_ascii=False))

if __name__ == '__main__':
    asyncio.run(main())
