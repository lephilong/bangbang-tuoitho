"""Headless candidate UI fixture for the M881 native inventory fixed-pack adapter.

The one open_pack API call is intercepted in the page and receives a simulated
lost acknowledgement followed by a matching idempotent receipt. No real pack
consumer or game write is reachable from this test.
"""
import asyncio
import json
import mimetypes
import os
import secrets
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv('BB_TEST_URL', 'https://bangbang.goltong.io.vn').rstrip('/')
OUT = Path(os.getenv('M881_INVENTORY_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m881\inventory'))
OVERRIDES = {
    '/html5/m84_inventory.js': ROOT / 'www/html5/m84_inventory.js',
    '/html5/m8_account_ui.js': ROOT / 'www/html5/m8_account_ui.js',
    '/html5/assets_m881_button60.png': ROOT / 'www/html5/assets_m881_button60.png',
}
SIZES = ((1280, 800), (1024, 768), (800, 600))


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'base': BASE, 'overrides': [], 'screens': [], 'mock_requests': [], 'errors': [], 'blocked_real_writes': []}
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport={'width': 1280, 'height': 800})
        async def route_all(route):
            request = route.request
            parsed = urlsplit(request.url)
            if parsed.path.endswith('/api/netzone-meta/action'):
                payload = json.loads(request.post_data or '{}')
                report['mock_requests'].append(payload)
                # The first action commits in the fixture but loses its response.
                if len(report['mock_requests']) == 1:
                    await route.fulfill(status=504, content_type='application/json', body='{"success":false,"message":"fixture lost acknowledgement"}')
                    return
                assert payload['operationId'] == report['mock_requests'][0]['operationId'], report['mock_requests']
                profile_id = report['profile_id']
                await route.fulfill(status=200, content_type='application/json', body=json.dumps({
                    'success': True,
                    'receipt': {'profileId': profile_id, 'operationId': payload['operationId'],
                                'intent': {'action': 'open_pack', 'itemId': payload['itemId']}, 'rewards': []},
                    'status': {'profileId': profile_id, 'fixedPacks': []},
                }))
                return
            if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'}:
                report['blocked_real_writes'].append(parsed.path)
                await route.abort()
                return
            local = OVERRIDES.get(parsed.path)
            if local and local.is_file():
                report['overrides'].append(parsed.path)
                mime = 'image/png' if local.suffix.lower() == '.png' else mimetypes.guess_type(local.name)[0] or 'application/javascript'
                await route.fulfill(status=200, content_type=mime, headers={'Cache-Control': 'no-store'}, body=local.read_bytes())
                return
            if parsed.path.endswith('/app.js'):
                upstream = await route.fetch()
                await route.fulfill(response=upstream, body=(await upstream.text()) + '\nwindow.__bbqa={client,outsideUI};')
                return
            await route.continue_()
        await context.route('**/*', route_all)
        username = 'qa_m881_pack_' + str(int(time.time())) + secrets.token_hex(2)
        password = secrets.token_urlsafe(20)
        response = await context.request.post(BASE + '/api/register', data={'username': username, 'password': password, 'confirmPassword': password})
        assert response.status == 200 and (await response.json()).get('success'), 'Disposable QA registration failed'
        page = await context.new_page()
        page.on('pageerror', lambda error: report['errors'].append(str(error)[:350]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=120000)
        await page.evaluate("async()=>await __bbqa.outsideUI.ready")
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('inventory')")
        await page.wait_for_function("()=>__bbqa.outsideUI.screen==='inventory'&&__bbqa.outsideUI.controller?.section==='inventory'", timeout=30000)
        report['build'] = await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')
        report['profile_id'] = await page.evaluate("()=>Number(__bbqa.outsideUI.controller.identity)")
        async def fixture(with_pack=True):
            await page.evaluate(r'''({withPack})=>{
              const ui=__bbqa.outsideUI.controller,s=structuredClone(__bbqa.client.snapshot()),id='m881-pack-fixture';
              s.meta.containers['2']={items:withPack?[
                {uuid:id,slotNo:4,templateId:2000603,count:2,lifeTime:0,extFlag:0},
                {uuid:'m881-unowned-fixture',slotNo:5,templateId:2000608,count:1,lifeTime:0,extFlag:0}]:[]};
              ui.snapshot=s;ui.bag=2;ui.page=0;ui.selectedUuid=null;
              ui.inventoryDetails=false;ui.inventoryPackActions=false;ui.packRecoveryDismissed=null;ui.confirmation=null;ui.render();
            }''', {'withPack': with_pack})
        for index, (width, height) in enumerate(SIZES):
            await page.set_viewport_size({'width': width, 'height': height})
            if index == 0:
                await fixture(True)
            else:
                await fixture(True)
            await page.get_by_test_id('bag-item-2000603').click()
            action = page.get_by_test_id('inventory-fixed-pack-2000603')
            await action.wait_for(state='visible')
            measurements = await page.evaluate("()=>{const b=document.querySelector('[data-testid=inventory-fixed-pack-2000603]'),im=b?.querySelector('img'),r=b?.getBoundingClientRect(),root=document.querySelector('.dark-bag-actions'),modal=document.querySelector('[data-native-panel=box1][data-native-state=CONFIRM]');return {button:b?{w:r.width,h:r.height,left:b.style.left,top:b.style.top,disabled:b.disabled,image:im?{complete:im.complete,naturalWidth:im.naturalWidth,naturalHeight:im.naturalHeight,src:new URL(im.src).pathname}:null}:null,popover:root?{left:root.style.left,top:root.style.top,width:root.style.width,height:root.style.height,actions:[...root.querySelectorAll('button')].map(a=>({left:a.style.left,top:a.style.top,width:a.style.width,height:a.style.height,disabled:a.disabled,label:a.textContent.trim()}))}:null,confirm:modal?{width:modal.style.width,height:modal.style.height}:null,viewport:{w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth}}}")
            report['screens'].append({'size': [width, height], **measurements})
            assert measurements['button']['image']['complete'] and measurements['button']['image']['naturalWidth'] == 62 and measurements['button']['image']['naturalHeight'] == 32, measurements
            assert measurements['popover']=={'left':'531px','top':'59px','width':'68px','height':'70px','actions':[{'left':'2px','top':'1px','width':'60px','height':'32px','disabled':False,'label':'Xài'},{'left':'2px','top':'33px','width':'60px','height':'32px','disabled':True,'label':'Xóa'}]},measurements
            assert measurements['button']['w'] > 0 and measurements['button']['h'] > 0 and measurements['viewport']['scrollW'] <= width + 1, measurements
            await page.screenshot(path=str(OUT / f'pack-use-{width}x{height}.png'), full_page=True)
            await action.click()
            await page.get_by_test_id('inventory-fixed-pack-confirm').wait_for(state='visible')
            dialog = await page.evaluate("()=>{const p=document.querySelector('[data-native-panel=box1][data-native-state=CONFIRM]'),r=p?.getBoundingClientRect();return {width:p?.style.width,height:p?.style.height,rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null,button:p?.querySelector('[data-testid=inventory-fixed-pack-confirm]')?.getAttribute('aria-label')}}")
            report['screens'][-1]['confirm'] = dialog
            assert dialog['width'] == '354px' and dialog['height'] == '288px', dialog
            await page.screenshot(path=str(OUT / f'pack-confirm-{width}x{height}.png'), full_page=True)
            if index == 0:
                await page.get_by_test_id('inventory-fixed-pack-confirm').click()
                await page.wait_for_function("()=>document.querySelector('[data-testid=inventory-fixed-pack-confirm]')", timeout=15000)
                await fixture(False)  # Simulate the socket packet removing the last pack after lost HTTP acknowledgement.
                await page.wait_for_function("()=>document.querySelector('[data-testid=inventory-fixed-pack-confirm]')", timeout=15000)
                await page.get_by_test_id('inventory-fixed-pack-confirm').click()
                await page.wait_for_function("()=>__bbqa.outsideUI.controller.fixedPackPending()===null", timeout=15000)
            else:
                await page.locator('[data-native-panel=box1][data-native-state=CONFIRM] .m81-native-panel-close').click()
        # The unapproved ID is rendered in a second row but never receives Xài.
        await fixture(True)
        await page.get_by_test_id('bag-item-2000608').click()
        assert await page.get_by_test_id('inventory-fixed-pack-2000608').count() == 0
        assert len(report['mock_requests']) == 2, report['mock_requests']
        assert report['mock_requests'][0]['operationId'] == report['mock_requests'][1]['operationId']
        assert report['mock_requests'][0]['itemId'] == 2000603 and 'quantity' not in report['mock_requests'][0]
        assert not report['blocked_real_writes'], report['blocked_real_writes']
        assert not report['errors'], report['errors']
        await page.screenshot(path=str(OUT / 'unsupported-item-no-use.png'), full_page=True)
        await browser.close()
    report.pop('profile_id', None)
    (OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'build': report['build'], 'viewports': [row['size'] for row in report['screens']],
                      'mock_retries': len(report['mock_requests']), 'overrides': report['overrides'], 'output': str(OUT)}, ensure_ascii=False))


if __name__ == '__main__':
    asyncio.run(main())
