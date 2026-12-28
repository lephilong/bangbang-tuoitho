"""M870 wheel action-menu check: the three custom actions (Mua vé / Túi sự kiện /
Thể lệ) must live in a labelled dropdown inside the right-panel header, never
across the game bottom nav. Captures before (the pinned pre-fix revision) and after
(worktree m831 files) at three viewports from the same harness.

Game mutations are blocked — netzone-events/action and convert routes are
aborted, and no confirm/spin/claim control is clicked. Menus/dialogs are opened
then closed. Registers an isolated QA account; never prints credentials.
"""
import asyncio
import json
import os
import secrets
import subprocess
import tempfile
import time
from pathlib import Path

from playwright.async_api import async_playwright

BASE = os.getenv('BB_TEST_URL', 'https://bangbang.goltong.io.vn')
BASELINE_REF = os.getenv('BB_WHEEL_BASELINE_REF', '68e7695')
OUT = Path(os.getenv('BB_TEST_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m870\wheel-ui'))
SRC = Path(__file__).resolve().parents[1] / 'www' / 'html5'
MUTATING = ('**/api/netzone-events/action', '**/api/garage/convert')
BUNDLE_START = '/* m831_events.css */'
BUNDLE_END = '/* m832_meta.css */'

MEASURE = """()=>{
 const c=__bbqa.outsideUI.controller;
 const vis=e=>Boolean(e)&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;
 const rect=e=>{if(!vis(e))return null;const r=e.getBoundingClientRect();
  return {left:r.left,top:r.top,right:r.right,bottom:r.bottom};};
 const nav=document.querySelector('[data-component="MenuButtonFrame"]');
 const box={nav:rect(nav),root:rect(c.root),toggle:rect(document.querySelector('[data-testid="event-tools-toggle"]')),
  label2:rect(c.q('_VNLuckSoltFrame_Label2')),paging:rect(c.q('numPaging')),
  close:rect(document.querySelector('[data-testid="event-close"]')),
  menu:c.tools&&!c.tools.hidden?rect(c.tools):null,menuHidden:c.tools?c.tools.hidden:null,
  expanded:document.querySelector('[data-testid="event-tools-toggle"]')?.getAttribute('aria-expanded'),
  items:['event-buy','event-bag','event-rules'].map(t=>rect(document.querySelector(`[data-testid="${t}"]`))),
  rows:[...c.root.querySelectorAll('[data-native-id^="frmConvert"]')].map(rect),
  focus:document.activeElement?.dataset?.testid||document.activeElement?.tagName};
 const hits=(r,n)=>r&&n&&r.left<n.right-.5&&n.left<r.right-.5&&r.top<n.bottom-.5&&n.top<r.bottom-.5;
 const inside=(r,o)=>r&&o&&r.left>=o.left-.5&&r.top>=o.top-.5&&r.right<=o.right+.5&&r.bottom<=o.bottom+.5;
 const buttons=[...c.root.querySelectorAll('button')].filter(vis).map(rect).filter(Boolean);
 const belowFrame=buttons.some(r=>box.paging&&r.top>=box.paging.bottom-2);
 return {...box,
  actionButtonsInNav:buttons.some(r=>hits(r,box.nav)),
  actionsBelowFrame:belowFrame,
  actionButtonsOutsideRoot:buttons.some(r=>!inside(r,box.root)),
  toggleInHeaderBand:Boolean(box.toggle&&box.label2&&box.toggle.top>=box.label2.top-8&&box.toggle.bottom<=box.label2.bottom+10&&box.toggle.left>=box.label2.left&&box.toggle.right<=box.label2.right+2),
  menuInPanel:Boolean(box.menu&&box.root&&box.label2&&box.paging&&inside(box.menu,box.root)&&box.menu.left>=box.label2.left-1&&box.menu.bottom<box.paging.top),
  itemsClearOfNav:box.items.every(r=>!hits(r,box.nav)),
  focused:box.focus};
}"""


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    errors, failures, checks, harness = [], [], [], []
    before_dir = Path(tempfile.mkdtemp(prefix='m831-before-'))
    state = {'src': None}
    for name in ('m831_events.js', 'm831_events.css'):
        rev = subprocess.run(['git', 'show', BASELINE_REF + ':www/html5/' + name], capture_output=True, cwd=SRC.parent.parent, check=True)
        (before_dir / name).write_bytes(rev.stdout)
    state['src'] = before_dir
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        try:
            context = await browser.new_context(viewport={'width': 1280, 'height': 800})

            async def guard(route):
                path = route.request.url.split('?', 1)[0]
                if route.request.resource_type == 'media' or path.rsplit('.', 1)[-1] in ('mp3', 'ogg', 'wav', 'mp4', 'webm'):
                    await route.abort()
                else:
                    await route.continue_()

            async def local_m831(route):
                name = route.request.url.split('?', 1)[0].rsplit('/', 1)[-1]
                body = (state['src'] / name).read_bytes()
                await route.fulfill(status=200, content_type='application/javascript' if name.endswith('.js') else 'text/css',
                                    headers={'Cache-Control': 'no-store'}, body=body)

            async def local_bundle(route):
                # The fixed phase exercises the exact rebuilt runtime artifact.
                if state['src'] == SRC:
                    await route.fulfill(status=200, content_type='text/css', headers={'Cache-Control': 'no-store'}, body=(SRC / 'm852_boot_styles.css').read_text(encoding='utf-8'))
                    return
                # Recreate the old defect at its actual cascade slot for the baseline.
                original = await route.fetch()
                text = await original.text()
                css = (state['src'] / 'm831_events.css').read_text(encoding='utf-8')
                if text.count(BUNDLE_START) != 1 or text.count(BUNDLE_END) != 1 or text.index(BUNDLE_START) > text.index(BUNDLE_END):
                    harness.append({'bundle_markers_missing': route.request.url.split('?', 1)[0]})
                    await route.abort()
                    return
                body = text[:text.index(BUNDLE_START) + len(BUNDLE_START)] + '\n' + css.rstrip('\n') + '\n\n' + text[text.index(BUNDLE_END):]
                await route.fulfill(status=200, content_type='text/css', headers={'Cache-Control': 'no-store'}, body=body)

            async def instrument(route):
                original = await route.fetch()
                await route.fulfill(response=original, body=(await original.text()) + '\nwindow.__bbqa={client,outsideUI};\n')

            async def block_mutation(route):
                failures.append({'blocked_mutation': route.request.url.split('?', 1)[0]})
                await route.abort()

            await context.route('**/*', guard)
            await context.route('**/app.js?*', instrument)
            await context.route('**/m831_events.js*', local_m831)
            await context.route('**/m852_boot_styles.css*', local_bundle)
            for pattern in MUTATING:
                await context.route(pattern, block_mutation)
            username = 'qa_wheel_' + str(int(time.time()))
            password = secrets.token_urlsafe(20)
            response = await context.request.post(BASE + '/api/register', data={'username': username, 'password': password, 'confirmPassword': password})
            assert response.status == 200 and (await response.json()).get('success'), 'QA registration rejected'
            page = await context.new_page()
            page.on('pageerror', lambda exc: errors.append(str(exc)[:300]))
            await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45000)
            await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
            await page.wait_for_function('()=>window.__bbqa?.client?.state.phase==="ready"&&!__bbqa.client.state.play.busy', timeout=60000)
            await page.evaluate("()=>{__bbqa.outsideUI.eventsTab='wheel';__bbqa.outsideUI.navigate('events');}")
            await page.wait_for_function('()=>Boolean(__bbqa.outsideUI.controller?.data)', timeout=45000)
            await page.wait_for_timeout(700)
            report = {'base': BASE, 'viewports': []}
            for phase in ('before', 'after'):
                state['src'] = before_dir if phase == 'before' else SRC
                if phase == 'after':
                    await page.reload(wait_until='domcontentloaded')
                    await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
                    await page.wait_for_function('()=>window.__bbqa?.client?.state.phase==="ready"&&!__bbqa.client.state.play.busy', timeout=60000)
                    await page.evaluate("()=>{__bbqa.outsideUI.eventsTab='wheel';__bbqa.outsideUI.navigate('events');}")
                    await page.wait_for_function('()=>Boolean(__bbqa.outsideUI.controller?.data)', timeout=45000)
                    await page.wait_for_timeout(700)
                for width, height in ((1280, 800), (1024, 768), (800, 600)):
                    await page.set_viewport_size({'width': width, 'height': height})
                    await page.wait_for_timeout(400)
                    closed = await page.evaluate(MEASURE)
                    await page.screenshot(path=str(OUT / f'wheel-{phase}-{width}x{height}.png'))
                    entry = {'phase': phase, 'width': width, 'height': height, 'closed': closed}
                    if phase == 'after':
                        assert closed['toggle'] and closed['toggleInHeaderBand'], closed
                        assert not closed['items'][0] and not closed['items'][1] and not closed['items'][2], closed
                        assert not closed['actionButtonsInNav'] and not closed['actionsBelowFrame'] and not closed['actionButtonsOutsideRoot'], closed
                        assert len([r for r in closed['rows'] if r]) == 4 and closed['close'] and closed['paging'], closed
                        await page.get_by_test_id('event-tools-toggle').click()
                        await page.wait_for_timeout(250)
                        opened = await page.evaluate(MEASURE)
                        entry['open'] = opened
                        assert opened['menu'] and opened['menuInPanel'] and opened['expanded'] == 'true', opened
                        assert all(opened['items']) and opened['itemsClearOfNav'], opened
                        assert opened['focus'] in ('event-buy', 'event-bag', 'event-rules'), opened
                        await page.screenshot(path=str(OUT / f'wheel-{phase}-open-{width}x{height}.png'))
                        await page.keyboard.press('ArrowDown')
                        assert (await page.evaluate(MEASURE))['focus'] == 'event-bag'
                        await page.keyboard.press('Escape')
                        await page.wait_for_timeout(200)
                        esc = await page.evaluate(MEASURE)
                        assert esc['menuHidden'] and esc['focus'] == 'event-tools-toggle' and esc['expanded'] == 'false', esc
                        checks.append(f'wheel_actions_menu_{width}x{height}')
                        await page.get_by_test_id('event-tools-toggle').click()
                        await page.wait_for_timeout(200)
                        box = await page.evaluate("()=>{const r=__bbqa.outsideUI.controller.q('_VNLuckSoltFrame_Label2').getBoundingClientRect();return {x:r.left+40,y:r.top+8};}")
                        await page.mouse.click(box['x'], box['y'])
                        await page.wait_for_timeout(200)
                        assert (await page.evaluate(MEASURE))['menuHidden'], 'outside click must close menu'
                        checks.append(f'wheel_menu_keyboard_and_outside_close_{width}x{height}')
                    else:
                        assert closed['actionButtonsInNav'] or closed['actionsBelowFrame'], 'baseline must reproduce the frame/nav overlap defect'
                        checks.append('baseline_defect_reproduced')
                    report['viewports'].append(entry)
                if phase == 'after':
                    await page.get_by_test_id('event-close').click()
                    await page.wait_for_timeout(400)
                    assert await page.evaluate('()=>!document.querySelector(".m831-event-surface")'), 'close button must dismiss wheel'
                    checks.append('wheel_close_button_intact')
        except Exception as exc:
            report['blocked'] = type(exc).__name__ + ': ' + str(exc)[:400]
        finally:
            await browser.close()
            (OUT / 'wheel-actions.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    summary = {'checks': checks, 'errors': errors, 'mutation_blocks': failures, 'harness_issues': harness, 'blocked': report.get('blocked')}
    summary['baseline_nav_hits'] = [(v['closed']['actionButtonsInNav'], v['closed']['actionsBelowFrame']) for v in report['viewports'] if v['phase'] == 'before']
    summary['after_nav_hits'] = [(v['closed']['actionButtonsInNav'], v['closed']['actionsBelowFrame']) for v in report['viewports'] if v['phase'] == 'after']
    summary['after_menu_rects'] = [(v['width'], v['open']['menu']['right'] - v['open']['menu']['left'], v['open']['menu']['bottom'] - v['open']['menu']['top']) for v in report['viewports'] if v['phase'] == 'after']
    print(json.dumps(summary, ensure_ascii=False))
    assert not errors and not failures and not harness and not report.get('blocked'), summary


if __name__ == '__main__':
    asyncio.run(main())
