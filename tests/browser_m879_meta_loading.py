"""Delay real Meta status to exercise the buttons a player can click before data arrives."""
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

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.getenv('M879_META_OUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m879\meta-loading-red'))
LOCAL = os.getenv('M879_LOCAL_UI') == '1'
EXPECT = os.getenv('M879_EXPECT_PARITY') == '1'
BUILD = os.getenv('M879_EXPECT_BUILD')
CASES = [('vip', '[data-testid="meta-vip-rules"]'),
         ('vip_privileges', '[data-testid="meta-vip-rules"]'),
         ('bonfire', '[data-native-id="btnRule"]'),
         ('bonfire', '[data-testid="meta-fire-packs"]'),
         ('signin', '[data-testid="meta-signin-packs"]')]


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = dict(local_ui=LOCAL, errors=[], writes=[], cases=[], build=None)
    async with async_playwright() as driver:
        browser = await driver.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport=dict(width=1280, height=800))

        async def quiet(route):
            path = urlsplit(route.request.url).path.lower()
            if route.request.resource_type == 'media' or path.endswith(('.mp3', '.ogg', '.wav', '.m4a', '.mp4', '.webm')):
                await route.abort()
            else:
                await route.continue_()

        async def instrument(route):
            response = await route.fetch()
            await route.fulfill(response=response, body=(await response.text()) + '\nwindow.__bbqa={client,outsideUI};')

        async def local(route):
            path = urlsplit(route.request.url).path.lstrip('/')
            if path.endswith('/'):
                path += 'index.html'
            file = ROOT / 'www' / path
            if file.is_file():
                body = file.read_bytes()
                if path.endswith('/app.js'):
                    body += b'\nwindow.__bbqa={client,outsideUI};'
                mime = 'text/javascript' if file.suffix == '.js' else 'text/css' if file.suffix == '.css' else 'text/html' if file.suffix == '.html' else 'application/octet-stream'
                await route.fulfill(status=200, content_type=mime, body=body)
            else:
                await route.continue_()

        async def block(route):
            report['writes'].append(urlsplit(route.request.url).path)
            await route.abort()

        await context.route('**/*', quiet)
        if LOCAL:
            await context.route('**/html5/**', local)
        else:
            await context.route('**/app.js?*', instrument)
        await context.route('**/api/netzone-meta/action', block)
        username = 'qa_m879_load_' + str(int(time.time())) + secrets.token_hex(2)
        password = secrets.token_urlsafe(20)
        response = await context.request.post(BASE + '/api/register', data=dict(username=username, password=password, confirmPassword=password))
        assert response.status == 200 and (await response.json()).get('success')
        page = await context.new_page()
        page.on('pageerror', lambda e: report['errors'].append(str(e)[:350]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>__bbqa.client.state.phase==='ready'&&!__bbqa.client.state.play.busy", timeout=60000)
        await page.evaluate(GUARD)
        report['build'] = await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')
        if BUILD:
            assert report['build'] == BUILD
        for width, height, mode, selector in [(w, h, mode, selector) for w, h in [(1280, 800), (1024, 768), (800, 600)] for mode, selector in CASES]:
            await page.set_viewport_size(dict(width=width, height=height))
            release = asyncio.Event()

            async def delayed(route):
                response = await route.fetch()
                await release.wait()
                await route.fulfill(response=response)

            await context.route('**/api/netzone-meta/status', delayed)
            try:
                await page.evaluate("async mode=>{__bbqa.outsideUI.eventsTab=mode;await __bbqa.outsideUI.navigate('events',true)}", mode)
                await page.wait_for_function("mode=>__bbqa.outsideUI.controller?.mode===mode&&!__bbqa.outsideUI.controller.data", arg=mode)
                button = page.locator('.m832-native ' + selector).first
                await button.wait_for(state='visible')
                count = len(report['errors'])
                item = dict(mode=mode, selector=selector, width=width, height=height, disabledBefore=await button.is_disabled(),
                            closeEnabledBefore=await page.locator('.m832-native [data-native-id="btnClose"]').is_enabled())
                # DOM click honors disabled controls and reaches the actual registered handler.
                await button.evaluate('(button)=>button.click()')
                await page.wait_for_timeout(80)
                item['newErrors'] = report['errors'][count:]
                item['modalBefore'] = await page.evaluate('()=>!!__bbqa.outsideUI.controller.modal')
                await page.screenshot(path=str(OUT / f'{len(report["cases"]):02d}-{mode}-waiting.png'))
                await page.evaluate('()=>__bbqa.outsideUI.controller.closeModal()')
                release.set()
                await page.wait_for_function("()=>!!__bbqa.outsideUI.controller.data&&!__bbqa.outsideUI.controller.loading", timeout=30000)
                item['disabledAfter'] = await button.is_disabled()
                if not item['disabledAfter']:
                    await button.click()
                    item['modalAfter'] = await page.evaluate('()=>!!__bbqa.outsideUI.controller.modal')
                    await page.evaluate('()=>__bbqa.outsideUI.controller.closeModal()')
                item['pass'] = item['disabledBefore'] and item['closeEnabledBefore'] and not item['newErrors'] and not item['modalBefore']
                report['cases'].append(item)
            finally:
                release.set()
                await context.unroute('**/api/netzone-meta/status', delayed)
        # A failed initial status must retain the guard; a successful retry must
        # restore the original readonly control without enabling unavailable gifts.
        calls = 0

        async def fail_once(route):
            nonlocal calls
            calls += 1
            if calls == 1:
                await route.fulfill(status=503, content_type='application/json', body=json.dumps(dict(success=False, message='QA status unavailable')))
            else:
                await route.continue_()

        await context.route('**/api/netzone-meta/status', fail_once)
        try:
            await page.evaluate("async()=>{__bbqa.outsideUI.eventsTab='vip';await __bbqa.outsideUI.navigate('events',true)}")
            await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c?.mode==='vip'&&!c.loading&&!c.data&&c.statusLine.textContent.includes('QA status unavailable')}")
            rules = page.get_by_test_id('meta-vip-rules')
            item = dict(mode='vip', state='failed-status', disabledBefore=await rules.is_disabled(),
                        closeEnabledBefore=await page.locator('.m832-native [data-native-id="btnClose"]').is_enabled())
            await rules.evaluate('(button)=>button.click()')
            item['modalBefore'] = await page.evaluate('()=>!!__bbqa.outsideUI.controller.modal')
            await page.evaluate('async()=>await __bbqa.outsideUI.controller.load()')
            await page.wait_for_function('()=>!!__bbqa.outsideUI.controller.data&&!__bbqa.outsideUI.controller.loading')
            item['disabledAfter'] = await rules.is_disabled()
            await rules.click()
            item['modalAfter'] = await page.evaluate('()=>!!__bbqa.outsideUI.controller.modal')
            await page.evaluate('()=>__bbqa.outsideUI.controller.closeModal()')
            item['pass'] = item['disabledBefore'] and item['closeEnabledBefore'] and not item['modalBefore'] and not item['disabledAfter'] and item['modalAfter']
            report['cases'].append(item)
        finally:
            await context.unroute('**/api/netzone-meta/status', fail_once)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('lobby')")
        await browser.close()
    (OUT / 'meta-loading.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(dict(build=report['build'], cases=len(report['cases']), passed=sum(x['pass'] for x in report['cases']), errors=report['errors'], writes=report['writes']), ensure_ascii=False))
    if EXPECT:
        assert all(x['pass'] for x in report['cases']) and not report['errors'] and not report['writes']


if __name__ == '__main__':
    asyncio.run(main())
