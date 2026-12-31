"""Public-page VIP parity checks with candidate VIP modules and read-only fixtures."""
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

from browser_dark_shop_native import BASE

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.getenv('M881_VIP_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m881\vip'))
SIZES = ((1280, 800), (1024, 768), (800, 600))
PUBLIC_ONLY = os.getenv('M881_PUBLIC_ONLY') == '1'
LOCAL_MODULES = ({
    '/html5/m832_meta.js': ROOT / 'www/html5/m832_meta.js',
    '/html5/m881_native_scroll.js': ROOT / 'www/html5/m881_native_scroll.js',
} if not PUBLIC_ONLY else {})


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'base': BASE, 'overrides': [], 'viewports': [], 'fixtures': [],
              'errors': [], 'blocked_writes': [], 'other_writes': []}
    async with async_playwright() as driver:
        browser = await driver.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport={'width': 1280, 'height': 800})

        async def routes(route):
            request = route.request
            parsed = urlsplit(request.url)
            ext = Path(parsed.path).suffix.lower()
            if request.resource_type == 'media' or ext in {'.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.opus', '.mp4', '.webm'}:
                await route.abort()
                return
            local = LOCAL_MODULES.get(parsed.path)
            if local is not None and local.is_file():
                report['overrides'].append(parsed.path)
                await route.fulfill(status=200,
                                    content_type=mimetypes.guess_type(local.name)[0] or 'application/javascript',
                                    headers={'Cache-Control': 'no-store'}, body=local.read_bytes())
                return
            if parsed.path.endswith('/app.js') and request.method == 'GET':
                original = await route.fetch()
                await route.fulfill(response=original,
                                    body=(await original.text()) + '\nwindow.__bbqa={client,outsideUI};')
                return
            if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'}:
                if any(key in parsed.path.lower() for key in ('action', 'purchase', 'claim', 'activate', 'upgrade', 'spin', 'pay', 'payment', 'shop/buy')):
                    report['blocked_writes'].append(parsed.path)
                    await route.abort()
                    return
                report['other_writes'].append(parsed.path)
            await route.continue_()

        await context.route('**/*', routes)
        username = 'qa_m881_vip_' + str(int(time.time())) + secrets.token_hex(2)
        password = secrets.token_urlsafe(20)
        registration = await context.request.post(
            BASE + '/api/register',
            data={'username': username, 'password': password, 'confirmPassword': password})
        assert registration.status == 200 and (await registration.json()).get('success'), 'QA registration failed'

        page = await context.new_page()
        page.on('pageerror', lambda error: report['errors'].append(str(error)[:350]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
        await page.wait_for_function('()=>window.__bbqa?.client?.state?.phase===\'ready\'&&!window.__bbqa.client.state.play.busy', timeout=120000)
        report['build'] = await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')

        await page.evaluate("async()=>{__bbqa.outsideUI.eventsTab='vip';await __bbqa.outsideUI.navigate('events',true)}")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.mode==='vip'&&!!__bbqa.outsideUI.controller.data", timeout=45000)
        await page.wait_for_function("()=>[...document.querySelectorAll('.m832-native img')].filter(x=>x.getBoundingClientRect().width>0).every(x=>x.complete&&x.naturalWidth>0)", timeout=45000)

        for width, height in SIZES:
            await page.set_viewport_size({'width': width, 'height': height})
            await page.wait_for_timeout(180)
            geometry = await page.evaluate(r'''()=>{
              const root=document.querySelector('.m832-native'),surface=root?.parentElement;
              const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
              const frame=root?.matches('[data-native-class="mxml.vip.VipViewFrame"]')?root:root?.querySelector('[data-native-class="mxml.vip.VipViewFrame"]');
              const buy=root?.querySelector('[data-native-id="btnBuyVip"]');
              const privileges=root?.querySelector('[data-native-id="btnVipPrivilege"]');
              return {label:root?.getAttribute('aria-label'),root:root&&rect(root),surface:surface&&rect(surface),frame:frame&&rect(frame),frameClass:frame?.dataset.nativeClass,
                buy:buy&&{visible:!buy.hidden&&getComputedStyle(buy).display!=='none',disabled:buy.disabled,title:buy.title,rect:rect(buy)},
                privilege:privileges&&{visible:!privileges.hidden,rect:rect(privileges)},
                added:!!root?.querySelector('[data-testid="meta-vip-welfare"],[data-testid="meta-vip-rules"]')};
            }''')
            report['viewports'].append({'width': width, 'height': height, **geometry})
            await page.screenshot(path=str(OUT / f'vip-main-{width}x{height}.png'), full_page=True)
            assert geometry['label'] == 'VIP', geometry
            assert geometry['frameClass'] == 'mxml.vip.VipViewFrame', geometry
            assert geometry['buy']['visible'] and geometry['buy']['disabled'] and geometry['buy']['title'] == 'Chưa mở nạp VIP', geometry
            assert geometry['privilege']['visible'], geometry
            assert not geometry['added'], geometry

        async def set_fixture(points, expires):
            return await page.evaluate('''({points,expires})=>{
              const controller=__bbqa.outsideUI.controller,character=__bbqa.client.state.meta.character;
              character.vipPoints=points;character.vipTime=expires;controller.render();
              const text=id=>controller.q(id)?.textContent?.trim()||'';
              const state=id=>{const e=controller.q(id);return e?{hidden:e.hidden,text:e.textContent.trim(),title:e.title}:null};
              return {points,expires,
                progress:text('lblVipProcessInfo'),nextLabel:text('lblGetAwardDesc'),thew:text('lblExtraThew'),
                barStyle:controller.q('imgVipProcess')?.style.clipPath||'',
                currentBadge:state('imgCurVip'),nextBadge:state('imgNextVip'),gift:state('vipLvAward0')};
            }''', {'points': points, 'expires': expires})

        server_now = await page.evaluate('()=>Number(__bbqa.outsideUI.controller.data.serverNow)')
        fixtures = [
            ('zero', 0, server_now + 3600, '0 / 10', '20'),
            ('expired', 840, server_now - 1, '840 / 1.000', '25'),
            ('vip1_to_vip2', 840, server_now + 3600, '840 / 1.000', '25'),
            ('max', 10000000, server_now + 3600, '10.000.000 / MAX', '100'),
        ]
        for name, points, expires, progress, thew in fixtures:
            item = await set_fixture(points, expires)
            item['name'] = name
            report['fixtures'].append(item)
            assert item['progress'] == progress and item['thew'] == thew, item
            if name == 'expired':
                assert item['currentBadge']['hidden'] and not item['nextBadge']['hidden'], item
            if name == 'vip1_to_vip2':
                assert not item['currentBadge']['hidden'] and not item['nextBadge']['hidden'], item
            if name == 'max':
                assert item['nextBadge']['hidden'] and item['gift']['hidden'], item
                assert ' 0% ' in item['barStyle'], item
            await page.screenshot(path=str(OUT / f'vip-{name}-1280x800.png'), full_page=True)

        await set_fixture(840, server_now + 3600)
        await page.locator('.m832-native [data-native-id="btnVipPrivilege"]').click()
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.mode==='vip_privileges'&&!!__bbqa.outsideUI.controller.data&&!__bbqa.outsideUI.controller.loading", timeout=45000)
        page_points = [await page.locator('.m832-native [data-native-id="lblVipPoint"]').inner_text()]
        await page.screenshot(path=str(OUT / 'vip-privilege-current-1280x800.png'), full_page=True)
        right = page.locator('.m832-native [data-native-id="btnRight"]')
        assert await page.locator('.m832-native [data-native-id="btnLeft"]').is_disabled(), 'First privilege page should disable previous'
        await right.click()
        page_points.append(await page.locator('.m832-native [data-native-id="lblVipPoint"]').inner_text())
        await page.screenshot(path=str(OUT / 'vip-privilege-next-1280x800.png'), full_page=True)
        while not await right.is_disabled():
            await right.click()
        page_points.append(await page.locator('.m832-native [data-native-id="lblVipPoint"]').inner_text())
        await page.screenshot(path=str(OUT / 'vip-privilege-last-1280x800.png'), full_page=True)
        assert page_points == ['10', '1.000', '10.000.000'], page_points
        report['privilegePages'] = page_points

        await page.evaluate("async()=>{__bbqa.outsideUI.eventsTab='vip_welfare';await __bbqa.outsideUI.navigate('events',true)}")
        await page.wait_for_function("()=>__bbqa.outsideUI.eventsTab==='vip_welfare'&&__bbqa.outsideUI.controller?.constructor?.name==='M8EventsUI'", timeout=45000)
        report['welfareRoute'] = {'opened': True, 'tab': await page.evaluate('()=>__bbqa.outsideUI.eventsTab'),
                                  'controller': await page.evaluate('()=>__bbqa.outsideUI.controller.constructor.name')}
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('lobby')")
        report['pass'] = not report['errors'] and not report['blocked_writes']
        await browser.close()

    (OUT / 'vip-native.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'build': report['build'], 'overrides': report['overrides'],
                      'viewports': len(report['viewports']), 'fixtures': len(report['fixtures']),
                      'privilegePages': report.get('privilegePages'), 'welfareRoute': report.get('welfareRoute'),
                      'errors': report['errors'], 'blockedWrites': report['blocked_writes'],
                      'otherWrites': report['other_writes'], 'pass': report.get('pass')}, ensure_ascii=False))
    assert len(report['overrides']) == (0 if PUBLIC_ONLY else 2) and len(report['viewports']) == len(SIZES)
    assert report.get('welfareRoute', {}).get('opened') and report['pass']


if __name__ == '__main__':
    asyncio.run(main())
