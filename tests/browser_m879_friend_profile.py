"""Follow the native Friends info button to the real public profile without relation mutations."""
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
OUT = Path(os.getenv('M879_PROFILE_OUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m879\friend-profile-local'))
LOCAL = os.getenv('M879_LOCAL_UI') == '1'
EXPECT = os.getenv('M879_EXPECT_PARITY') == '1'
BUILD = os.getenv('M879_EXPECT_BUILD')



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
        username = 'qa_m879_profile_' + str(int(time.time())) + secrets.token_hex(2)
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
        await context.route('**/api/netzone-social/action', block)
        peers_response = await context.request.get(BASE + '/api/friends/search?q=qa_m879_')
        peers = (await peers_response.json()).get('players', [])
        owner = await page.evaluate('()=>__bbqa.client.state.accountId')
        target = next((row for row in peers if row['id'] != owner), None)
        assert target, 'Need an existing disposable QA public profile, not a real relation'
        report['targetId'] = target['id']
        report['fixtureOnly'] = True
        for width, height in [(1280, 800), (1024, 768), (800, 600)]:
            await page.set_viewport_size(dict(width=width, height=height))
            await page.evaluate("async()=>await __bbqa.outsideUI.navigate('friends')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.mode==='friends'&&!!__bbqa.outsideUI.controller.data&&!__bbqa.outsideUI.controller.loading")
            await page.evaluate("peer=>{const c=__bbqa.outsideUI.controller;c.data={success:true,profileId:c.accountId,guildMemberIds:[],friends:[{...peer,isFriend:true,blocked:false}],blocked:[]};c.render()}", target)
            await page.locator('.dark-friend-tree .friend-entry').first.click()
            info = page.get_by_test_id('friends-native-option-profile')
            assert await info.is_enabled()
            await info.click()
            await page.wait_for_function("id=>__bbqa.outsideUI.screen==='profile'&&Number(__bbqa.outsideUI.controller?.cache?.profile?.account_oid)===id", arg=target['id'], timeout=45000)
            item = await page.evaluate("()=>({screen:__bbqa.outsideUI.screen,profileIdentity:__bbqa.outsideUI.controller.profileIdentity,accountOid:__bbqa.outsideUI.controller.cache.profile.account_oid,menus:document.querySelectorAll('.dark-player-options-layer').length})")
            item.update(width=width, height=height, **{'pass': int(item['accountOid']) == target['id'] and item['menus'] == 0})
            await page.screenshot(path=str(OUT / f'public-profile-{width}x{height}.png'))
            report['cases'].append(item)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('lobby')")
        await browser.close()
    (OUT / 'friend-profile.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(dict(build=report['build'], cases=len(report['cases']), passed=sum(x['pass'] for x in report['cases']), errors=report['errors'], writes=report['writes']), ensure_ascii=False))
    if EXPECT:
        assert all(x['pass'] for x in report['cases']) and not report['errors'] and not report['writes']


if __name__ == '__main__':
    asyncio.run(main())
