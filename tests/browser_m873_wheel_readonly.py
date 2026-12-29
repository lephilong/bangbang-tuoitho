"""Read-only M831 wheel utilities and focus/cancel QA; never buys, claims or spins."""
import asyncio,json,mimetypes,os,secrets,sys,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import AFTER,BASE,GUARD,HTML5,changed_paths

OUT=Path(os.getenv('M873_WHEEL_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m873\wheel-readonly'))
PUBLIC_ONLY=os.getenv('M873_WHEEL_PUBLIC_ONLY')=='1'

async def main():
    sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
    paths=[] if PUBLIC_ONLY else changed_paths()
    if not PUBLIC_ONLY and not paths:raise RuntimeError('No M873 local override files found.')
    report={'build':None,'public_only':PUBLIC_ONLY,'overrides':paths,'sizes':[],'menu':[],'rules_dialog':[],'errors':[],'blocked':[],'guard':None}
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=route.request.url.split('?',1)[0].lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):await route.abort()
            else:await route.continue_()
        async def instrument(route):
            response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def local_html(route):
            urlpath=urlsplit(route.request.url).path.lstrip('/')
            if route.request.resource_type=='media' or urlpath.rsplit('.',1)[-1].lower() in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}:
                await route.abort();return
            rel='www/'+urlpath
            if urlpath.startswith('html5/') and rel in paths:
                local=AFTER/Path(rel)
                if local.is_file():await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=local.read_bytes());return
            await route.continue_()
        async def block(route):report['blocked'].append(route.request.url.split('?',1)[0]);await route.abort()
        await context.route('**/*',quiet)
        if not PUBLIC_ONLY:await context.route('**/html5/**',local_html)
        await context.route('**/app.js?*',instrument)
        await context.route('**/api/netzone-events/action',block)
        username='qa_m873_wheel_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>{__bbqa.outsideUI.eventsTab='wheel';await __bbqa.outsideUI.navigate('events',true)}")
        await page.wait_for_function("()=>__bbqa.outsideUI.screen==='events'&&__bbqa.outsideUI.controller?.mode==='wheel'",timeout=30000)
        await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return !c.loading&&!!c.data&&c.wheelStatus?.hidden}",timeout=30000)
        report['build']=await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')
        if os.getenv('M873_EXPECT_BUILD'):assert report['build']==os.getenv('M873_EXPECT_BUILD'),report
        for width,height in ((1280,800),(1024,768),(800,600)):
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(250)
            report['sizes'].append(await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,els=[...document.querySelectorAll('button,select,input,[role=button]')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0),box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},images=[...document.querySelectorAll('.m831-native img[src]')].map(i=>({src:i.currentSrc,loaded:i.complete&&i.naturalWidth>0}));return {width:innerWidth,height:innerHeight,data:!!c.data,tickets:c.data?.tickets,prizes:c.data?.prizes?.length,mode:c.mode,toolsHidden:c.tools?.hidden,toolsButton:box(c.toolsToggle),visibleControls:els.map(e=>({id:e.dataset.testid||e.dataset.nativeId||null,label:e.getAttribute('aria-label')||e.innerText?.trim()||'',disabled:e.disabled,rect:box(e)})),images:images.length,brokenImages:images.filter(i=>!i.loaded)}}'''))
            await page.screenshot(path=str(OUT/f'wheel-{width}x{height}.png'),full_page=True)
            toggle=page.get_by_test_id('event-tools-toggle');menu=page.locator('.m831-tools')
            await toggle.click();await menu.wait_for(state='visible',timeout=5000)
            state={'size':f'{width}x{height}','menuLabels':await menu.locator('[role=menuitem]').all_text_contents(),'menuButton':await toggle.evaluate("e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,disabled:e.disabled,aria:e.getAttribute('aria-expanded')}}"),'focusOnOpen':await page.evaluate("()=>document.activeElement?.dataset?.testid||null")}
            assert state['menuLabels']==['Mua vé','Túi sự kiện','Thể lệ'],state
            focus=lambda:page.evaluate("()=>{const e=document.activeElement,r=e?.getBoundingClientRect(),s=e&&getComputedStyle(e);return {id:e?.dataset?.testid||e?.dataset?.nativeId||e?.tagName||null,tag:e?.tagName||null,disabled:!!e?.disabled,visible:!!r&&r.width>0&&r.height>0&&s.visibility!=='hidden',rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null}}")
            await page.keyboard.press('Tab');await menu.wait_for(state='hidden',timeout=5000);state['afterTab']=await focus()
            await toggle.click();await menu.wait_for(state='visible',timeout=5000);await page.keyboard.press('Shift+Tab');await menu.wait_for(state='hidden',timeout=5000);state['afterShiftTab']=await focus()
            await toggle.click();await menu.wait_for(state='visible',timeout=5000);await page.keyboard.press('Escape');await menu.wait_for(state='hidden',timeout=5000)
            state['afterEscape']={'expanded':await toggle.get_attribute('aria-expanded'),'focus':await page.evaluate("()=>document.activeElement?.dataset?.testid||null")}
            await toggle.click();await menu.wait_for(state='visible',timeout=5000);await page.get_by_test_id('event-rules').click()
            dialog=page.locator('.m831-dialog[role=dialog]');await dialog.wait_for(state='visible',timeout=5000)
            rules={'size':f'{width}x{height}','title':await dialog.locator('h2').text_content(),'text':(await dialog.inner_text())[:1000],'closeFocus':await page.evaluate("()=>document.activeElement?.dataset?.testid||null"),'buttons':await dialog.locator('button').all_text_contents()}
            await page.keyboard.press('Escape');await dialog.wait_for(state='detached',timeout=5000);rules['closedByEscape']=await dialog.count()==0
            report['menu'].append(state);report['rules_dialog'].append(rules)
        report['guard']=await page.evaluate('()=>__bbqa.shopGuard')
        if os.getenv('M873_EXPECT_WHEEL_FOCUS')=='1':
            assert all(x['afterTab']['visible'] and not x['afterTab']['disabled'] and x['afterShiftTab']['visible'] and not x['afterShiftTab']['disabled'] for x in report['menu']),report['menu']
        assert not report['errors'] and not report['blocked'] and not any(report['guard'][k] for k in ('applyShop','nativePurchase','purchaseCosmetic','useCosmetic','requestApply')),report
        (OUT/'wheel-readonly.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'build':report['build'],'sizes':[(x['width'],x['height'],x['prizes'],x['brokenImages']) for x in report['sizes']],'menu':report['menu'],'rules':[(x['size'],x['closedByEscape']) for x in report['rules_dialog']],'errors':report['errors'],'blocked':report['blocked'],'guard':report['guard']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__':asyncio.run(main())
