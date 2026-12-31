"""Opt-in loopback-only real transaction test for M881's fixed-pack bag path.

Requires an isolated staging process with the expected BB_LAUNCH_ID. It creates
a disposable stage account, claims that account's current sign-in present, then
uses the real open_pack endpoint. The first committed response is deliberately
aborted in Playwright to test lost-ack recovery; no production URL is accepted.
"""
import asyncio
import atexit
import json
import mimetypes
import os
import secrets
import sys
import time
import traceback
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv('BB_TEST_URL', 'http://127.0.0.1:13380').rstrip('/')
OUT = Path(os.getenv('M881_INVENTORY_STAGE_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m881\inventory\real-stage'))
EXPECTED_INSTANCE = os.getenv('M881_STAGE_INSTANCE_PREFIX', 'm881-stage-b1f766d81e78bb97')
OVERRIDES = ({
    '/html5/m84_inventory.js': ROOT / 'www/html5/m84_inventory.js',
    '/html5/m8_account_ui.js': ROOT / 'www/html5/m8_account_ui.js',
    '/html5/assets_m881_button60.png': ROOT / 'www/html5/assets_m881_button60.png',
} if os.getenv('M881_INVENTORY_CANDIDATE') == '1' else {})
REPORT = None


def persist_report():
    if REPORT is not None:
        (OUT / 'report.json').write_text(json.dumps(REPORT, ensure_ascii=False, indent=2), encoding='utf-8')


atexit.register(persist_report)


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    if os.getenv('M881_INVENTORY_REAL_STAGE') != '1':
        raise SystemExit('Set M881_INVENTORY_REAL_STAGE=1 to enable loopback stage writes.')
    parsed_base = urlsplit(BASE)
    if parsed_base.scheme != 'http' or parsed_base.hostname not in {'127.0.0.1', 'localhost'} or parsed_base.port != 13380:
        raise SystemExit('Refusing transaction test: BB_TEST_URL must be loopback http://127.0.0.1:13380.')
    OUT.mkdir(parents=True, exist_ok=True)
    global REPORT
    report = {'base': BASE, 'expected_stage': EXPECTED_INSTANCE, 'overrides': [], 'signin': None,
              'open_pack_requests': [], 'lost_ack': False, 'pack_item_id': None, 'errors': [], 'blocked_writes': []}
    REPORT = report
    async with async_playwright() as p:
        request_context = await p.request.new_context()
        health_response = await request_context.get(BASE + '/health', timeout=5000)
        assert health_response.ok, 'Stage /health did not answer'
        health = await health_response.json()
        report['health_instance'] = str(health.get('instance', ''))
        if not report['health_instance'].startswith(EXPECTED_INSTANCE):
            raise SystemExit(f"Refusing transaction test: stage instance mismatch ({report['health_instance']!r}).")
        browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        context = await browser.new_context(viewport={'width': 1280, 'height': 800})
        first_open_response = None
        first_committed = asyncio.Event()
        open_request_count = 0
        signin_count = 0

        async def routes(route):
            nonlocal first_open_response, open_request_count, signin_count
            req, parsed = route.request, urlsplit(route.request.url)
            if req.resource_type == 'media' or parsed.path.lower().endswith(('.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.opus', '.mp4', '.webm')):
                await route.abort(); return
            if parsed.path == '/api/netzone-meta/action' and req.method == 'POST':
                payload = json.loads(req.post_data or '{}')
                if payload.get('action') == 'signin':
                    signin_count += 1
                    if signin_count != 1:
                        report['blocked_writes'].append('duplicate-signin')
                        await route.abort(); return
                    await route.continue_(); return
                if payload.get('action') != 'open_pack':
                    report['blocked_writes'].append('unexpected-netzone-meta-action:' + str(payload.get('action')))
                    await route.abort(); return
                open_request_count += 1
                report['open_pack_requests'].append(payload)
                upstream = await route.fetch()
                response_body = await upstream.text()
                if open_request_count == 1:
                    first_open_response = json.loads(response_body)
                    first_committed.set()
                    report['lost_ack'] = True
                    await route.abort()
                    return
                if open_request_count == 2:
                    second = json.loads(response_body)
                    report['retry_response'] = second
                    await route.fulfill(response=upstream, body=response_body)
                    return
                report['blocked_writes'].append('duplicate-open-pack-request-count')
                await route.abort(); return
            # bots/get is the authenticated, read-only setup loader; bots/save
            # remains blocked along with every unrelated gameplay mutation.
            auth_bootstrap=parsed.netloc==parsed_base.netloc and parsed.path in {'/api/register','/api/session','/api/bots/get'}
            if req.method in {'POST', 'PUT', 'PATCH', 'DELETE'} and not auth_bootstrap:
                report['blocked_writes'].append(parsed.path)
                await route.abort(); return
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

        await context.route('**/*', routes)
        username = 'qa881p_' + str(int(time.time())) + secrets.token_hex(3)
        password = secrets.token_urlsafe(20)
        registration = await context.request.post(BASE + '/api/register', data={'username': username, 'password': password, 'confirmPassword': password}, timeout=15000)
        registration_data=await registration.json()
        report['registration']={'http':registration.status,'success':bool(registration_data.get('success')),'message':registration_data.get('message')}
        assert registration.ok and registration_data.get('success'), report['registration']
        page = await context.new_page()
        page.on('pageerror', lambda error: report['errors'].append(str(error)[:350]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=30000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=60000)
        await page.evaluate("async()=>await __bbqa.outsideUI.ready")
        before_signin = await page.evaluate("async()=>{const r=await fetch('/api/netzone-meta/status',{credentials:'same-origin',cache:'no-store'});return {http:r.status,data:await r.json()}}")
        assert before_signin['http'] == 200 and before_signin['data'].get('success'), before_signin
        status = before_signin['data']
        assert status.get('signin', {}).get('canSignIn') is True, status.get('signin')
        profile_id = int(status['profileId'])
        report['profile_id'] = profile_id
        signin_reply = await page.evaluate("async()=>{const operationId=crypto.randomUUID(),r=await fetch('/api/netzone-meta/action',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'signin',operationId})});return {http:r.status,data:await r.json()}}")
        assert signin_reply['http'] == 200 and signin_reply['data'].get('success'), signin_reply
        assert signin_reply['data']['receipt']['profileId'] == profile_id
        report['signin'] = signin_reply['data']['receipt']
        packs = [row for row in signin_reply['data']['status'].get('fixedPacks', []) if row.get('group') == 'signin' and int(row.get('count', 0)) > 0]
        assert packs, signin_reply['data']['status'].get('fixedPacks')
        pack = packs[0]
        assert int(pack['count']) == 1, f"Expected one fresh QA sign-in pack, got {pack['count']}"
        pack_id = int(pack['itemId']); report['pack_item_id'] = pack_id
        await page.reload(wait_until='domcontentloaded', timeout=30000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=60000)
        await page.evaluate("async()=>await __bbqa.outsideUI.ready")
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('inventory')")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='inventory'", timeout=30000)
        await page.wait_for_function("id=>__bbqa.client.snapshot().meta.containers['2'].items.some(x=>x.templateId===id&&x.count===1)", arg=pack_id, timeout=20000)
        wallet_before = await page.evaluate("()=>structuredClone(__bbqa.client.snapshot().meta.character.currency||{})")
        await page.get_by_test_id(f'bag-item-{pack_id}').click()
        use = page.get_by_test_id(f'inventory-fixed-pack-{pack_id}')
        await use.wait_for(state='visible')
        await page.wait_for_function("()=>[...document.querySelectorAll('.dark-bag-actions img[src]')].every(i=>i.complete&&i.naturalWidth>0)", timeout=20000)
        popup = await page.evaluate("()=>{const root=document.querySelector('.dark-bag-actions'),use=root?.querySelector('[data-testid^=inventory-fixed-pack-]'),image=use?.querySelector('img');return {root:root?{x:root.style.left,y:root.style.top,w:root.style.width,h:root.style.height}:null,use:use?{left:use.style.left,top:use.style.top,w:use.style.width,h:use.style.height,image:image?{loaded:image.complete,width:image.naturalWidth,height:image.naturalHeight}:null}:null}}")
        assert popup['root'] and popup['use']['image']['loaded'] and popup['use']['image']['width'] == 62 and popup['use']['image']['height'] == 32, popup
        await use.click()
        await page.get_by_test_id('inventory-fixed-pack-confirm').wait_for(state='visible')
        confirm = await page.evaluate("()=>{const p=document.querySelector('[data-native-panel=box1][data-native-state=CONFIRM]');return p?{w:p.style.width,h:p.style.height}:null}")
        assert confirm == {'w': '354px', 'h': '288px'}, confirm
        report['confirmation_viewports'] = []
        for width,height in ((1280,800),(1024,768),(800,600)):
            await page.set_viewport_size({'width':width,'height':height})
            await page.wait_for_function("()=>[...document.querySelectorAll('.m8-account-modal img[src]')].every(i=>i.complete&&i.naturalWidth>0)", timeout=20000)
            geometry=await page.evaluate("()=>{const root=document.querySelector('[data-native-panel=box1][data-native-state=CONFIRM]'),q=root.querySelector('[data-testid=inventory-fixed-pack-quantity]'),r=root.getBoundingClientRect();return {frame:{x:r.x,y:r.y,w:r.width,h:r.height},quantity:{value:q.value,readOnly:q.readOnly,left:q.style.left,top:q.style.top,width:q.style.width,height:q.style.height},broken:[...root.querySelectorAll('img[src]')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)}}")
            assert geometry['quantity']=={'value':'1','readOnly':True,'left':'128px','top':'146px','width':'96px','height':'32px'},geometry
            rect=geometry['frame'];assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['w']<=width+1 and rect['y']+rect['h']<=height+1,geometry
            assert not geometry['broken'],geometry
            report['confirmation_viewports'].append({'size':[width,height],**geometry})
            await page.screenshot(path=str(OUT / f'realpack-use-confirm-{width}x{height}.png'), full_page=True)
        await page.get_by_test_id('inventory-fixed-pack-confirm').click()
        await page.wait_for_function("()=>__bbqa.outsideUI.controller.fixedPackPending()!==null", timeout=10000)
        await asyncio.wait_for(first_committed.wait(), timeout=15000)
        assert first_open_response and first_open_response.get('success') is True, first_open_response
        first_receipt = first_open_response['receipt']
        assert first_receipt['intent'] == {'action': 'open_pack', 'itemId': pack_id}
        assert first_open_response['status']['profileId'] == profile_id
        first_operation = report['open_pack_requests'][0]['operationId']
        await page.screenshot(path=str(OUT / 'realpack-lost-ack-pending.png'), full_page=True)
        await page.reload(wait_until='domcontentloaded', timeout=30000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=60000)
        await page.evaluate("async()=>await __bbqa.outsideUI.ready")
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('inventory')")
        await page.get_by_test_id('inventory-fixed-pack-confirm').wait_for(state='visible', timeout=30000)
        after_lost_ack = await page.evaluate("id=>({count:__bbqa.client.snapshot().meta.containers['2'].items.filter(x=>x.templateId===id).reduce((n,x)=>n+x.count,0),pending:__bbqa.outsideUI.controller.fixedPackPending()})", pack_id)
        assert after_lost_ack['count'] == 0 and after_lost_ack['pending']['operationId'] == first_operation, after_lost_ack
        await page.screenshot(path=str(OUT / 'realpack-recovery-item-absent.png'), full_page=True)
        await page.get_by_test_id('inventory-fixed-pack-confirm').click()
        await page.wait_for_function("()=>__bbqa.outsideUI.controller.fixedPackPending()===null", timeout=20000)
        assert len(report['open_pack_requests']) == 2, report['open_pack_requests']
        assert report['open_pack_requests'][1]['operationId'] == first_operation, report['open_pack_requests']
        second_receipt = report['retry_response']['receipt']
        assert second_receipt == first_receipt, {'first': first_receipt, 'retry': second_receipt}
        assert report['retry_response']['status']['profileId'] == profile_id
        remaining = next((row for row in report['retry_response']['status']['fixedPacks'] if int(row['itemId']) == pack_id), None)
        assert remaining is not None and int(remaining['count']) == 0, report['retry_response']['status']['fixedPacks']
        await page.reload(wait_until='domcontentloaded', timeout=30000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&__bbqa.outsideUI?.ready&&!__bbqa.client.state.play.busy", timeout=60000)
        wallet_after = await page.evaluate("()=>structuredClone(__bbqa.client.snapshot().meta.character.currency||{})")
        report['wallet_before'] = wallet_before
        report['wallet_after'] = wallet_after
        report['wallet_delta'] = {key: int(wallet_after.get(key, 0) or 0) - int(wallet_before.get(key, 0) or 0) for key in sorted(set(wallet_before) | set(wallet_after))}
        expected_currency_delta = {}
        for reward in first_receipt.get('rewards', []):
            if reward.get('kind') == 'currency':
                key = {'gift': 'silver'}.get(str(reward['id']), str(reward['id']))
                expected_currency_delta[key] = expected_currency_delta.get(key, 0) + int(reward['quantity'])
        observed_currency_delta = {key: value for key, value in report['wallet_delta'].items() if value}
        assert observed_currency_delta == expected_currency_delta, {'receipt': first_receipt.get('rewards'), 'expected': expected_currency_delta, 'observed': observed_currency_delta}
        assert signin_count == 1 and open_request_count == 2, {'signin': signin_count, 'open_pack': open_request_count}
        assert not report['blocked_writes'] and not report['errors'], {'blocked': report['blocked_writes'], 'errors': report['errors']}
        await page.screenshot(path=str(OUT / 'realpack-after-receipt.png'), full_page=True)
        await browser.close()
        await request_context.dispose()
    report.pop('profile_id', None)
    persist_report()
    print(json.dumps({'instance': report['health_instance'], 'packId': report['pack_item_id'], 'openPackAttempts': 2,
                      'sameOperationId': True, 'output': str(OUT)}, ensure_ascii=False))


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except BaseException as exc:
        if REPORT is not None:
            REPORT['failure'] = {'type': type(exc).__name__, 'message': str(exc), 'traceback': traceback.format_exc()[-5000:]}
            persist_report()
        raise
