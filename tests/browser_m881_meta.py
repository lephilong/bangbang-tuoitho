"""Read-only native sign-in/bonfire acceptance using an isolated QA account."""
import asyncio
import json
import mimetypes
import os
from pathlib import Path
import secrets
import sys
import time
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

BASE = os.getenv('BB_TEST_URL', 'https://bangbang.goltong.io.vn').rstrip('/')
ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.getenv('M881_META_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m881\meta'))
LOCAL = os.getenv('M881_LOCAL_UI') == '1'
EXPECTED_BUILD = os.getenv('M881_EXPECT_BUILD')
SIZES = ((1280, 800), (1024, 768), (800, 600))

MEASURE = r'''()=>{
const c=__bbqa.outsideUI.controller,root=c.root,rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}},base=rect(root),scale=base.w/Number(root._native.description.properties.width),relative=e=>{const b=rect(e);return{x:(b.x-base.x)/scale,y:(b.y-base.y)/scale,w:b.w/scale,h:b.h/scale}},visible=e=>{for(let n=e;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);if(n.hidden||s.display==='none'||s.visibility==='hidden')return false}const b=rect(e);return b.w>0&&b.h>0};
return{mode:c.mode,frame:base,scale,viewport:{w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth},sourceGift:c.data.signin?.vipGift||null,vipSlots:[...root.querySelectorAll('.m881-signin-vip')].filter(visible).map(e=>({rect:relative(e),label:e.getAttribute('aria-label'),reward:e.dataset.rewardId,text:e.innerText})),customPreview:!!root.querySelector('.m832-signin-preview'),customFooter:root.querySelectorAll('[data-testid="meta-signin-packs"],[data-testid="meta-fire-packs"],[data-testid="meta-wood-quest"]').length,outline:getComputedStyle(root).outlineStyle,pips:root.querySelectorAll('.m832-fire-pips').length,borderTiles:root.querySelector('.m832-bonfire-border')?.querySelectorAll(':scope>span').length||0,framedItems:[...root.querySelectorAll('.m881-framed-item')].map(e=>({background:e.style.background,padding:e.style.padding})),list:c.bonfireList?{rect:relative(c.bonfireList),scrollTop:c.bonfireList.scrollTop,scrollHeight:c.bonfireList.scrollHeight}:null,tracks:[...root.querySelectorAll('.dark-scroll-track')].map(e=>({testid:e.dataset.testid,rect:relative(e)})),broken:[...root.querySelectorAll('img[src]')].filter(visible).filter(e=>!e.complete||!e.naturalWidth).map(e=>e.getAttribute('src')),dataReady:!!c.data,canSignIn:c.data.signin?.canSignIn,buttonSkin:c.q('btnSignin')?.querySelector('img')?.getAttribute('src')||null}
}'''


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'base': BASE, 'localCandidate': LOCAL, 'screens': [], 'errors': [], 'blockedWrites': []}
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
            context = await browser.new_context(viewport={'width': 1280, 'height': 800})

            async def route_asset(route):
                req = route.request
                path = urlsplit(req.url).path
                if req.resource_type == 'media' or path.lower().endswith(('.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.opus', '.mp4', '.webm')):
                    await route.abort()
                    return
                # Preserve the actual network document and browser protections.
                if path.endswith('/app.js'):
                    response = await route.fetch()
                    await route.fulfill(response=response, body=(await response.text()) + '\nwindow.__bbqa={client,outsideUI};')
                    return
                local = ROOT / 'www' / path.lstrip('/')
                if LOCAL and path.startswith('/html5/') and local.is_file() and local.suffix in ('.js', '.css', '.json'):
                    await route.fulfill(status=200, content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream', body=local.read_bytes())
                    return
                await route.continue_()

            async def block_write(route):
                if route.request.method not in ('GET', 'HEAD'):
                    report['blockedWrites'].append(urlsplit(route.request.url).path)
                    await route.abort()
                else:
                    await route.continue_()

            await context.route('**/*', route_asset)
            for pattern in ('**/api/netzone-meta/action', '**/api/netzone-events/action', '**/api/vip/**', '**/api/inventory/**', '**/api/normalshop/apply', '**/api/shop/purchase'):
                await context.route(pattern, block_write)
            username = 'qa_m881_meta_' + str(int(time.time())) + secrets.token_hex(2)
            password = secrets.token_urlsafe(20)
            reply = await context.request.post(BASE + '/api/register', data={'username': username, 'password': password, 'confirmPassword': password})
            assert reply.status == 200 and (await reply.json()).get('success'), 'QA registration failed'
            page = await context.new_page()
            page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
            await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
            await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=120000)
            await page.evaluate("async()=>await __bbqa.outsideUI.ready")
            report['build'] = await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')
            if EXPECTED_BUILD:
                assert report['build'] == EXPECTED_BUILD, report['build']
            for mode in ('signin', 'bonfire', 'mystery', 'conversions'):
                await page.evaluate("async mode=>{const ui=__bbqa.outsideUI;ui.eventsTab=mode;await ui.navigate('events',true)}", mode)
                await page.wait_for_function("mode=>{const c=__bbqa.outsideUI.controller;return c?.mode===mode&&!!c.data&&!c.loading}", arg=mode, timeout=30000)
                for width, height in SIZES:
                    await page.set_viewport_size({'width': width, 'height': height})
                    await page.wait_for_function("()=>[...__bbqa.outsideUI.controller.root.querySelectorAll('img[src]')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).every(e=>e.complete&&e.naturalWidth>0)", timeout=30000)
                    await page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
                    # Capture settled public UI, including the connection banner,
                    # rather than a transient bootstrap hall refresh.
                    await page.wait_for_function("()=>{const q=__bbqa;return q.client.state.phase==='ready'&&!q.client.state.play.busy&&!q.client.state.play.error&&q.outsideUI.status.hidden}", timeout=45000)
                    measurement = await page.evaluate(MEASURE)
                    measurement['connection'] = await page.evaluate("()=>({phase:__bbqa.client.state.phase,busy:__bbqa.client.state.play.busy,error:__bbqa.client.state.play.error,bannerHidden:__bbqa.outsideUI.status.hidden})")
                    report['screens'].append({'size': [width, height], **measurement})
                    await page.screenshot(path=str(OUT / f'{mode}-{width}x{height}.png'), full_page=True)
                    frame = measurement['frame']
                    assert not measurement['broken'], measurement['broken']
                    assert measurement['customFooter'] == 0 and measurement['outline'] == 'none', measurement
                    assert frame['x'] >= -1 and frame['y'] >= -20, measurement
                    assert frame['x'] + frame['w'] <= width + 1 and frame['y'] + frame['h'] <= height + 1, measurement
                    assert measurement['viewport']['scrollW'] <= width + 1, measurement
                    if mode == 'signin':
                        gift = measurement['sourceGift']
                        assert gift and gift['contents'], 'Server must supply the current owner VIP-gift preview'
                        assert not measurement['customPreview'], measurement
                        slots = measurement['vipSlots']
                        assert len(slots) == min(6, len(gift['contents'])), measurement
                        for index, slot in enumerate(slots):
                            expected = (566, 120 + 60 * index, 50, 50)
                            actual = tuple(slot['rect'][key] for key in ('x', 'y', 'w', 'h'))
                            assert all(abs(a-b) < 1 for a, b in zip(actual, expected)), (slot, expected)
                            assert slot['reward'] == str(gift['contents'][index]['id']), slot
                    elif mode == 'bonfire':
                        assert measurement['pips'] == 0 and measurement['borderTiles'] == 9, measurement
                        assert len(measurement['framedItems']) > 10, measurement
                        assert all('url(' in f['background'] and f['padding'] == '3px' for f in measurement['framedItems']), measurement
                        assert abs(measurement['list']['rect']['w'] - 328) < 1, measurement
                        tracks = {t['testid']: t['rect'] for t in measurement['tracks']}
                        for name, expected in {'bonfire-quest-scroll': (775, 120, 18, 174), 'bonfire-reward-scroll': (87, 491, 326, 18)}.items():
                            assert name in tracks, measurement
                            actual = tuple(tracks[name][k] for k in ('x', 'y', 'w', 'h'))
                            assert all(abs(a-b) < 1 for a, b in zip(actual, expected)), (name, actual, expected)
                if mode == 'bonfire':
                    await page.get_by_test_id('bonfire-quest-scroll-down').click()
                    await page.wait_for_function("()=>__bbqa.outsideUI.controller.bonfireList.scrollTop>0")
                    await page.get_by_test_id('bonfire-reward-scroll-down').click()
                    await page.wait_for_function("()=>__bbqa.outsideUI.controller.fireRewards.scrollLeft>0")
                    report['scrollActions'] = await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;return {vertical:c.bonfireList.scrollTop,horizontal:c.fireRewards.scrollLeft}}")
            # The local wood objective remains usable through the original
            # MainQuestesFrame controls after removing the Bonfire footer.
            await page.evaluate("async()=>await __bbqa.outsideUI.navigate('quests')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.data?.quests?.some(q=>q.id===9907999)", timeout=30000)
            await page.locator('.m833-quest-header').nth(2).click()
            await page.locator('[data-quest-id="9907999"]').click()
            report['woodQuest'] = await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,q=c.data.quests.find(q=>q.id===9907999);return {quest:q,selected:c.selected,claimDisabled:c.q('btnGetReward').disabled,description:c.q('txtQuestDesc').innerText}}")
            assert report['woodQuest']['selected'] == 9907999 and report['woodQuest']['claimDisabled'], report['woodQuest']
            assert report['woodQuest']['quest']['provenance'] == 'local adapter: netzone_meta.wood_quest', report['woodQuest']
            await page.set_viewport_size({'width': 1280, 'height': 800})
            await page.screenshot(path=str(OUT / 'wood-quest-native-1280x800.png'), full_page=True)
            assert not report['errors'], report['errors']
            assert not report['blockedWrites'], report['blockedWrites']
            await browser.close()
    finally:
        (OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'build': report['build'], 'screens': len(report['screens']), 'scrollActions': report['scrollActions'], 'errors': report['errors'], 'output': str(OUT)}, ensure_ascii=False))


if __name__ == '__main__':
    asyncio.run(main())
