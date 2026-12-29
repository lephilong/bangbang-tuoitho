"""Stable-state normal Shop check with selectable payments and guarded preview only."""
import asyncio,json,mimetypes,os,secrets,sys,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import AFTER,BASE,GUARD,HTML5,changed_paths

OUT=Path(os.getenv('M873_NORMAL_SHOP_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m873\normal-shop-stable'))
PUBLIC_ONLY=os.getenv('M873_PUBLIC_ONLY')=='1'
EXPECTED_BUILD=os.getenv('M873_EXPECT_BUILD')

MEASURE=r'''()=>{const c=__bbqa.outsideUI.controller,offers=c.cache.normalShop?.offers||[],root=document.querySelector('[data-section="shop"]'),rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},cards=[...document.querySelectorAll('[data-native-class$="GoodsFrame"]')];return {screen:__bbqa.outsideUI.screen,section:c.section,shopType:c.shopType,shopSub:c.shopSub,canMutate:c.canMutate(),pending:c.pending,busy:!!c.snapshot?.play?.busy,loading:[...(c.loading||[])],root:rect(root),cards:cards.map(card=>{const offer=offers.find(o=>String(o.goodsId)===card.dataset.goodsId),buy=card.querySelector('[data-native-id="btnBuy"]');return {goodsId:card.dataset.goodsId,itemId:card.dataset.itemId,name:card.querySelector('[data-native-id="lblItemName"]')?.textContent?.trim()||card.querySelector('[data-native-id="lblName"]')?.textContent?.trim()||'',buy:{disabled:!!buy?.disabled,hidden:!!buy?.hidden,title:buy?.title||'',rect:rect(buy)},payments:(offer?.payments||[]).map(p=>({coinType:p.coinType,price:p.price,quantity:p.quantity})),images:[...card.querySelectorAll('img[src]')].map(i=>({src:i.currentSrc,loaded:i.complete&&i.naturalWidth>0}))}})}}'''

async def main():
    sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
    paths=[] if PUBLIC_ONLY else changed_paths();report={'build':None,'expected_build':EXPECTED_BUILD,'public_only':PUBLIC_ONLY,'override_paths':paths,'filters':[],'dialog':{},'errors':[],'blocked_http':[],'guard':None}
    if not PUBLIC_ONLY and not paths:raise RuntimeError('No M873 local UI files/assets found.')
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=urlsplit(route.request.url).path.lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):await route.abort()
            else:await route.continue_()
        async def local_html(route):
            urlpath=urlsplit(route.request.url).path.lstrip('/')
            if route.request.resource_type=='media' or urlpath.rsplit('.',1)[-1].lower() in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}:await route.abort();return
            rel='www/'+urlpath
            if urlpath.startswith('html5/') and rel in paths:
                local=AFTER/Path(rel)
                if local.is_file():await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=local.read_bytes());return
            await route.continue_()
        async def instrument(route):
            response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block(route):report['blocked_http'].append({'method':route.request.method,'url':urlsplit(route.request.url)._replace(query='').geturl()});await route.abort()
        await context.route('**/*',quiet)
        if not PUBLIC_ONLY:await context.route('**/html5/**',local_html)
        await context.route('**/app.js?*',instrument)
        for pattern in ('**/api/shop/purchase','**/api/normalshop/apply','**/api/garage/convert'):await context.route(pattern,block)
        username='qa_m873_normal_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('shop')")
        await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c?.section==='shop'&&c.loading instanceof Set&&!c.loading.has('normalShop')&&c.canMutate()&&!c.pending&&!c.snapshot?.play?.busy}",timeout=60000)
        report['build']=await page.locator('meta[name="bb-runtime-build"]').get_attribute('content')
        if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,report
        for sub in ('all','gift'):
            if sub=='gift':await page.locator('[data-testid="shop-filter-gift"]').click()
            else:await page.locator('[data-testid="shop-filter-all"]').click()
            await page.wait_for_function(f"()=>{{const c=__bbqa.outsideUI.controller;return c.section==='shop'&&c.shopSub==='{sub}'&&!c.pending&&!c.snapshot?.play?.busy&&c.canMutate()}}",timeout=30000)
            await page.wait_for_timeout(250)
            data={'sub':sub,'viewports':[]}
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(100)
                # Capture one ready-state measurement atomically; unrelated
                # native replies may toggle busy between separate browser calls.
                ready=await page.wait_for_function('()=>{const m=('+MEASURE+')();return m.canMutate&&!m.pending&&!m.busy?m:false}',timeout=30000)
                m=await ready.json_value();await ready.dispose()
                data['viewports'].append({'width':width,'height':height,'measure':m})
                await page.screenshot(path=str(OUT/f'normal-{sub}-{width}x{height}.png'),full_page=True)
            assert all(v['measure']['canMutate'] and not v['measure']['pending'] and not v['measure']['busy'] for v in data['viewports']),data
            report['filters'].append(data)
        await page.locator('[data-testid="shop-filter-all"]').click()
        await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c.shopSub==='all'&&c.canMutate()&&!c.pending&&!c.snapshot?.play?.busy}",timeout=30000)
        inventory=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,offers=c.cache.normalShop?.offers||[],cards=[...document.querySelectorAll('[data-native-class$="GoodsFrame"]')];return cards.map(e=>{const o=offers.find(x=>String(x.goodsId)===e.dataset.goodsId),b=e.querySelector('[data-native-id="btnBuy"]');return {goodsId:e.dataset.goodsId,enabled:!!b&&!b.disabled&&!b.hidden,disabledTitle:b?.title||'',payments:o?.payments||[]}})}''')
        eligibleDual=next((x for x in inventory if x['enabled'] and len(x['payments'])>1),None)
        target=eligibleDual or next((x for x in inventory if x['enabled']),None)
        report['offers']={'visible':inventory,'eligibleDual':eligibleDual,'selected':target}
        if target:
            button=page.locator(f'[data-native-class$="GoodsFrame"][data-goods-id="{target["goodsId"]}"] [data-native-id="btnBuy"]')
            # Locator click waits for the real button to become actionable;
            # do not force an enabled state during a transient busy update.
            await button.click();dialog=page.locator('[data-testid="normal-shop-dialog"]');await dialog.wait_for(state='visible',timeout=15000)
            await page.wait_for_function('count=>{const root=document.querySelector("[data-testid=normal-shop-native-frame]"),rows=[...(root?.querySelectorAll("[data-native-id^=rbtnCost]")||[])].filter(e=>!e.hidden);return rows.length===count&&rows.every(e=>{const r=e.getBoundingClientRect();return !e.disabled&&r.width>0&&r.height>0})}',arg=len(target['payments']),timeout=15000)
            actual=await page.evaluate('()=>String(__bbqa.outsideUI.controller.confirmation?.goods?.goodsId)')
            assert actual==str(target['goodsId']),{'expected':target['goodsId'],'actual':actual}
            report['dialog']={'goodsId':target['goodsId'],'nativeClass':await dialog.get_attribute('data-native-class'),'visiblePayments':await dialog.locator('[data-native-id^="rbtnCost"]').evaluate_all("xs=>xs.filter(x=>!x.hidden&&getComputedStyle(x).display!=='none'&&x.getBoundingClientRect().width>0).map(x=>({id:x.dataset.nativeId,disabled:x.disabled,key:x.dataset.paymentKey,selected:x.getAttribute('aria-pressed')==='true'||x.classList.contains('is-selected')}))"),'quantity':await dialog.locator('[data-native-id="txtBuyNum"]').input_value(),'confirmDisabled':await dialog.locator('[data-native-id="btnConfirm"]').is_disabled()}
            if len(report['dialog']['visiblePayments'])>1:
                enabled=[x for x in report['dialog']['visiblePayments'] if not x['disabled']]
                if len(enabled)>1:
                    await dialog.locator(f'[data-native-id="{enabled[-1]["id"]}"]').click();report['dialog']['afterAlt']=await page.evaluate("()=>({payment:__bbqa.outsideUI.controller.confirmation?.payment,stage:__bbqa.outsideUI.controller.confirmation?.stage})")
                    if enabled[0]['key']:
                        await dialog.locator(f'[data-native-id="{enabled[0]["id"]}"]').click();report['dialog']['afterRestore']=await page.evaluate("()=>({payment:__bbqa.outsideUI.controller.confirmation?.payment,stage:__bbqa.outsideUI.controller.confirmation?.stage})")
            preview=dialog.locator('[data-native-id="btnConfirm"]')
            if await preview.is_enabled():
                await preview.click();await page.wait_for_function("()=>__bbqa.outsideUI.controller.confirmation?.stage==='confirm'&&!__bbqa.outsideUI.controller.confirmation?.busy",timeout=15000)
                report['dialog']['previewStage']=await page.evaluate("()=>__bbqa.outsideUI.controller.confirmation?.stage")
            await dialog.locator('[data-native-id="btnClose"]').click();await dialog.wait_for(state='detached',timeout=5000)
            assert len(report['dialog']['visiblePayments'])==len(target['payments']),report['dialog']
            if eligibleDual:
                assert report['dialog'].get('afterAlt',{}).get('payment')=='alternate',report['dialog']
                assert report['dialog'].get('afterRestore',{}).get('payment')=='primary',report['dialog']
        report['guard']=await page.evaluate('()=>__bbqa.shopGuard')
        assert not report['errors'] and not report['blocked_http'],report
        assert not any(report['guard'][k] for k in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','useCosmetic','requestApply')),report['guard']
        (OUT/'normal-shop-stable.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'build':report['build'],'filters':[(x['sub'],[v['measure']['shopSub'] for v in x['viewports']],[len(v['measure']['cards']) for v in x['viewports']]) for x in report['filters']],'eligibleDual':report['offers']['eligibleDual'],'dialog':report['dialog'],'errors':report['errors'],'blocked':report['blocked_http'],'guard':report['guard']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__':asyncio.run(main())
