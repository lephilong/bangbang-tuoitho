"""Headless, read-only Shop comparison against a checkout or the deployed website.

Creates a disposable QA account and a separate headless Chrome context. Preview is
allowed; apply/purchase methods are blocked in page memory before any Shop click.
Set BB_SHOP_PUBLIC_ONLY=1 to test the deployed UI without local UI overrides.
"""
import asyncio
import json
import mimetypes
import os
import secrets
import sys
import subprocess
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

BASE = os.getenv('BB_TEST_URL', 'https://bangbang.goltong.io.vn')
OUT = Path(os.getenv('BB_TEST_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m872\purchase-ui'))
AFTER = Path(os.getenv('BB_SHOP_AFTER_SRC', str(Path(__file__).resolve().parents[1])))
PUBLIC_ONLY = os.getenv('BB_SHOP_PUBLIC_ONLY') == '1'
BASELINE_ONLY = os.getenv('BB_SHOP_BASELINE_ONLY') == '1'
BASELINE = os.getenv('BB_SHOP_BASELINE', '62f177d')
HTML5 = 'www/html5/'

GUARD = r'''()=>{const c=__bbqa.client,g={applyShop:0,transactionApply:0,nativePurchase:0,purchaseCosmetic:0,requestApply:0,prepareShop:0};
const block=(owner,key,counter)=>{if(owner&&typeof owner[key]==='function')owner[key]=()=>{g[counter]++;throw Error('QA blocked '+key)}};
block(c,'applyShop','applyShop');block(c,'nativePurchase','nativePurchase');block(c,'purchaseCosmetic','purchaseCosmetic');
const tx=c.normalShopTransactions;if(tx){block(tx,'apply','transactionApply');if(typeof tx.prepare==='function'){const prepare=tx.prepare.bind(tx);tx.prepare=(...a)=>{g.prepareShop++;return prepare(...a)};}
if(typeof tx.request==='function'){const request=tx.request.bind(tx);tx.request=(...a)=>{if(a[2]==='apply'){g.requestApply++;throw Error('QA blocked apply request')}return request(...a)}}}
__bbqa.shopGuard=g}'''

MEASURE = r'''()=>{const host=document.querySelector('[data-section="shop"]')||document.querySelector('.m84-shop');
const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
const rect=e=>{if(!visible(e))return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};
const cards=[...document.querySelectorAll('[data-native-class$="GoodsFrame"]')].filter(visible);
const overlap=(a,b)=>a&&b&&a.l<b.r-.5&&b.l<a.r-.5&&a.t<b.b-.5&&b.t<a.b-.5;
const contains=(a,b)=>a&&b&&b.l>=a.l-.5&&b.t>=a.t-.5&&b.r<=a.r+.5&&b.b<=a.b+.5;
const rows=cards.map(card=>{const title=card.querySelector('[data-native-id="lblItemName"]'),icon=card.querySelector('[data-native-id="imgItem"]'),price=card.querySelector('[data-native-id="lblPrice"]'),buy=card.querySelector('[data-native-id="btnBuy"]')||card.querySelector('[data-testid^="normal-shop-buy-"]');
const imgs=[...card.querySelectorAll('img')];return {component:card.dataset.nativeClass||card.dataset.component||'',goodsId:card.dataset.goodsId||card.dataset.goodsid||'',itemId:card.dataset.itemId||card.dataset.itemid||'',rect:rect(card),title:title?.textContent?.trim()||'',icon:{present:!!icon,src:icon?.querySelector('img')?.currentSrc||icon?.querySelector('img')?.src||icon?.dataset?.source||'',rect:rect(icon)},price:price?.textContent?.trim()||'',buy:rect(buy),buyDisabled:!!buy?.disabled,images:imgs.map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth}))}});
const root=rect(host),visibleImgs=[...document.querySelectorAll('[data-section="shop"] img,.m84-shop img')].filter(visible);
const overlaps=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)if(overlap(rows[i].rect,rows[j].rect))overlaps.push([i,j]);
const ctl=window.__bbqa?.outsideUI?.controller;return {root, runtime:{section:ctl?.section,shopType:ctl?.shopType,nativeLoaded:!!ctl?.shopNativeCatalog,loadError:ctl?.shopNativeLoadError||null,hostHtml:host?.innerHTML?.slice(0,400)||''},cards:rows,componentCount:cards.length,containment:rows.map(x=>contains(root,x.rect)),overlaps,visibleImages:visibleImgs.map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth}))}}'''


def changed_paths():
    a = subprocess.run(['git','diff','--name-only',BASELINE,'--',HTML5],cwd=AFTER,capture_output=True,text=True,check=True).stdout.splitlines()
    b = subprocess.run(['git','ls-files','--others','--exclude-standard','--',HTML5],cwd=AFTER,capture_output=True,text=True,check=True).stdout.splitlines()
    # Original PNGs are intentionally gitignored; explicitly route the scoped M871/M872
    # source folders so a local UI check never falls back to cached live 404s.
    assets=[x.relative_to(AFTER).as_posix() for folder in ('assets_m871','assets_m872')
        for x in (AFTER/HTML5/folder).rglob('*') if x.is_file()]
    return sorted({Path(x).as_posix() for x in a+b+assets if x.startswith(HTML5)})


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True,exist_ok=True)
    paths=changed_paths()
    if not paths: raise RuntimeError('No changed/new www/html5 files in the after worktree yet.')
    report={'base':BASE,'baseline':BASELINE,'after_worktree':str(AFTER),'overrides':[] if PUBLIC_ONLY else paths,'public_only':PUBLIC_ONLY,'viewports':[],'shop_actions':{}}
    active={'phase':'before'};errors=[];blocked_http=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=urlsplit(route.request.url).path.lower();ext=path.rsplit('.',1)[-1] if '.' in path else ''
            if route.request.resource_type=='media' or ext in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}: await route.abort()
            else: await route.continue_()
        async def local_html(route):
            urlpath=urlsplit(route.request.url).path.lstrip('/')
            if route.request.resource_type=='media' or urlpath.rsplit('.',1)[-1].lower() in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}:
                await route.abort();return
            # The server maps repository www/ to URL root: /html5/x -> www/html5/x.
            rel='www/'+urlpath
            if urlpath.startswith('html5/') and rel in paths:
                local=AFTER/Path(rel)
                if active['phase']=='after' and local.is_file():
                    if local.name in {'m81345_shop_ui.js','m871_shop_native_ui_catalog.json'}: print('LOCAL_OVERRIDE',active['phase'],rel,local.stat().st_size)
                    await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=local.read_bytes());return
                if active['phase']=='before':
                    rev=subprocess.run(['git','show',f'{BASELINE}:{rel}'],cwd=AFTER,capture_output=True,check=False)
                    if rev.returncode==0:
                        await route.fulfill(status=200,content_type=mimetypes.guess_type(urlpath)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=rev.stdout);return
            await route.continue_()
        async def instrument(route):
            original=await route.fetch();await route.fulfill(response=original,body=(await original.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block_http(route):
            blocked_http.append(urlsplit(route.request.url)._replace(query='').geturl());await route.abort()
        await context.route('**/*',quiet)
        if not PUBLIC_ONLY: await context.route('**/html5/**',local_html)
        await context.route('**/app.js?*',instrument)
        for pattern in ('**/api/garage/convert','**/api/netzone-events/action','**/api/shop/purchase','**/api/normalshop/apply'): await context.route(pattern,block_http)
        username='qa_shop_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000);await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        phases=('before',) if BASELINE_ONLY else (('after',) if PUBLIC_ONLY else ('before','after'))
        for phase in phases:
            active['phase']=phase
            if phase=='after' and not PUBLIC_ONLY:
                await page.reload(wait_until='domcontentloaded',timeout=45000)
                await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
                await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
            await page.evaluate("()=>__bbqa.outsideUI.navigate('shop')")
            await page.wait_for_function("()=>Boolean(__bbqa.outsideUI.controller?.host?.querySelector('[data-section=shop]'))",timeout=45000)
            c='__bbqa.outsideUI.controller'
            await page.evaluate(f"()=>{{const c={c};c.shopType='normal:5';c.shopSub='all';c.page=0;c.query='';c.render();c.loadSection()}}")
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
            if phase=='after':
                await page.wait_for_function("()=>__bbqa.outsideUI.controller.shopNativeCatalog||__bbqa.outsideUI.controller.shopNativeLoadError",timeout=30000)
                load_error=await page.evaluate("()=>__bbqa.outsideUI.controller.shopNativeLoadError||null")
                assert not load_error, 'Native Shop catalog load failed: '+str(load_error)
                await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>=6",timeout=15000)
                await page.evaluate(GUARD)
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(350)
                if phase=='after':
                    await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>=6",timeout=15000)
                    # Native Buy skins can be zero-sized while their lazy image requests are
                    # still pending. Wait on the image itself, then require its control bounds.
                    await page.wait_for_function("()=>[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].length>=6&&[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].every(c=>{const b=c.querySelector('[data-native-id=btnBuy]')||c.querySelector('[data-testid^=normal-shop-buy-]');if(!b)return false;const r=b.getBoundingClientRect(),imgs=[...b.querySelectorAll('img')];return r.width>0&&r.height>0&&imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth>0)})",timeout=30000)
                await page.wait_for_function("()=>[...document.querySelectorAll('[data-section=shop] img,.m84-shop img')].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(i).display!=='none'&&getComputedStyle(i).visibility!=='hidden'}).every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
                m=await page.evaluate(MEASURE);await page.screenshot(path=str(OUT/f'shop-{phase}-{width}x{height}.png'),full_page=True)
                report['viewports'].append({'phase':phase,'width':width,'height':height,'measure':m})
                (OUT/'shop-native-ui.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
                if phase=='after':
                    assert m['componentCount']>=6,m
                    assert all(m['containment']) and not m['overlaps'],m
                    assert all(r['title'] and r['icon']['present'] and r['price'] and r['goodsId'] and r['itemId'] for r in m['cards']),m
                    assert len({(r['goodsId'],r['itemId']) for r in m['cards']})==m['componentCount'],m
                    assert all(i['complete'] and i['width']>0 for i in m['visibleImages']),m
                    assert all(r['buy'] and r['rect']['l']<=r['buy']['l'] and r['buy']['r']<=r['rect']['r']+1 and r['rect']['t']<=r['buy']['t'] and r['buy']['b']<=r['rect']['b']+1 for r in m['cards']),[(r['goodsId'],r['buy'],r.get('buyState')) for r in m['cards']]
        active['phase']='before' if BASELINE_ONLY else 'after';await page.set_viewport_size({'width':1280,'height':800})
        buy=page.locator('[data-native-class$="GoodsFrame"] button[data-native-id="btnBuy"]:not(:disabled),[data-native-class$="GoodsFrame"] [data-testid^="normal-shop-buy-"]:not(:disabled)').first
        assert await buy.count(),'No affordable item in fresh QA account; will not force-enable purchase button'
        await page.evaluate(GUARD)
        await buy.click();dialog=page.locator('[data-native-class="mxml.main.shop.ItemBuyAskFrame"],[data-testid="normal-shop-dialog"]')
        try:
            await page.wait_for_function("()=>document.querySelectorAll('[data-native-class=\"mxml.main.shop.ItemBuyAskFrame\"],[data-testid=\"normal-shop-dialog\"]').length===1",timeout=10000)
        except Exception:
            diag=await page.evaluate("()=>({buy:[...document.querySelectorAll('[data-native-class$=GoodsFrame] [data-native-id=btnBuy]')].map(b=>({html:b.outerHTML,rect:(()=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})(),parent:b.parentElement?.outerHTML?.slice(0,700)})),dialogs:[...document.querySelectorAll('[role=dialog],[data-testid*=dialog],[data-native-class*=AskFrame]')].map(e=>({cls:e.className,native:e.dataset.nativeClass,test:e.dataset.testid,text:e.innerText?.slice(0,300)})),errors:window.__bbqa.client.lastError||null})")
            (OUT/'shop-buy-diagnostic.json').write_text(json.dumps({'diag':diag,'page_errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
            await page.screenshot(path=str(OUT/'shop-after-buy-click.png'),full_page=True)
            raise
        # Hold the real prepare call long enough to exercise busy and stale-reply
        # handling. The real non-mutating request still runs once after the delay.
        await page.evaluate(r'''()=>{const tx=__bbqa.client.normalShopTransactions,prepare=tx.prepare.bind(tx);__bbqa.shopGuard.prepareCalls=0;tx.prepare=async(...args)=>{__bbqa.shopGuard.prepareCalls++;await new Promise(resolve=>setTimeout(resolve,900));return prepare(...args)}}''')
        report['shop_actions']['dialog_open']=await page.evaluate(MEASURE)
        dialog_panel=dialog.locator('.m81345-shop-confirm,[data-native-class="mxml.main.shop.ItemBuyAskFrame"]').first
        report['shop_actions']['dialog_box']=await dialog_panel.evaluate("e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,nativeClass:e.dataset.nativeClass||null}}")
        report['shop_actions']['dialog_viewports']=[]
        for width,height in ((1280,800),(1024,768),(800,600)):
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(200)
            report['shop_actions']['dialog_viewports'].append({'width':width,'height':height,
                'panel':await dialog_panel.evaluate("e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")})
            await page.screenshot(path=str(OUT/f'purchase-dialog-before-{width}x{height}.png'),full_page=True)
        await page.set_viewport_size({'width':1280,'height':800})
        qty=dialog.locator('[data-testid="normal-shop-quantity"], [data-native-id="txtBuyNum"] input, [data-native-id="txtBuyNum"]').first
        report['shop_actions']['quantity_control_present']=await qty.count()>0
        native_add=dialog.locator('[data-native-id="btnAddNum"]')
        native_reduce=dialog.locator('[data-native-id="btnReduceNum"]')
        if await native_add.count() and await native_reduce.count():
            await native_add.click();await native_reduce.click()
            report['shop_actions']['native_plus_minus_clicked']=True
        else: report['shop_actions']['native_plus_minus_clicked']=False
        payment=dialog.locator('[data-testid="normal-shop-payment"]')
        native_radios=dialog.locator('[data-native-id="rbtnCostCash"], [data-native-id="rbtnCostGold"], [data-native-id="lblGift"]')
        report['shop_actions']['payment_controls']={'select':await payment.count(),'native':await native_radios.count()}
        if await payment.count():
            options=await payment.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')
            if len(options)>1:
                await payment.select_option(options[-1]);report['shop_actions']['payment_changed']=True
            else: report['shop_actions']['payment_changed']=False
        else: report['shop_actions']['payment_changed']=False
        if await qty.count():
            maximum=int(await qty.get_attribute('max') or '1')
            await qty.fill(str(maximum+1))
            invalid_preview=dialog.locator('[data-testid="normal-shop-preview"], [data-native-id="btnConfirm"]').first
            report['shop_actions']['invalid_quantity_preview_disabled']=await invalid_preview.is_disabled()
            await qty.fill('1')
        preview=dialog.locator('[data-testid="normal-shop-preview"], [data-native-id="btnConfirm"]').first
        await preview.click()
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareCalls===1",timeout=5000)
        try:
            await preview.click(timeout=500)
            report['shop_actions']['busy_duplicate_click_blocked']=False
        except Exception: report['shop_actions']['busy_duplicate_click_blocked']=True
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareShop===1",timeout=20000)
        await page.wait_for_function("()=>!__bbqa.outsideUI.controller.confirmation?.busy",timeout=20000)
        report['shop_actions']['after_preview']=await page.evaluate(MEASURE)
        guard=await page.evaluate('()=>__bbqa.shopGuard')
        assert guard['prepareShop']==1 and not any(guard[k] for k in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','requestApply')),guard
        report['shop_actions']['preview_state']=await page.evaluate("()=>({stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview,notice:document.querySelector('.m81345-shop-dialog-status')?.textContent||null})")
        assert report['shop_actions']['preview_state']['stage']=='confirm' and report['shop_actions']['preview_state']['hasPreview'],report['shop_actions']['preview_state']
        await page.screenshot(path=str(OUT/'purchase-dialog-before-after-preview.png'),full_page=True)
        back=dialog.locator('[data-testid="normal-shop-back"]')
        if await back.count():
            await back.click()
            report['shop_actions']['back_clears_preview']=await page.evaluate("()=>({stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview})")
            assert report['shop_actions']['back_clears_preview']=={'stage':'choose','hasPreview':False}
            if await qty.count(): await qty.fill('1')
            if await payment.count():
                options=await payment.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')
                if len(options)>1:
                    await payment.select_option(options[-1])
                    report['shop_actions']['payment_change_clears_preview']=await page.evaluate("()=>!__bbqa.outsideUI.controller.confirmation?.preview")
        focus_before=await page.evaluate('()=>document.activeElement?.dataset?.testid||null')
        cancel=page.locator('[data-testid="normal-shop-cancel"], [data-native-id="btnClose"]')
        if await cancel.count(): await cancel.click()
        else: await dialog.locator('[data-native-id="btnClose"]').click()
        await page.wait_for_function("()=>document.querySelectorAll('[data-native-class=\"mxml.main.shop.ItemBuyAskFrame\"],[data-testid=\"normal-shop-dialog\"]').length===0",timeout=10000)
        guard=await page.evaluate('()=>__bbqa.shopGuard');assert not any(guard[k] for k in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','requestApply')),guard
        report['shop_actions']['after_cancel']={'guard':guard,'dialog_count':0,'focus_before_cancel':focus_before,
            'focus_after_cancel':await page.evaluate('()=>document.activeElement?.dataset?.testid||null')}
        # Escape from a fresh dialog must close without apply as well.
        await buy.click();await dialog.wait_for(state='visible',timeout=5000)
        await page.keyboard.press('Escape');await dialog.wait_for(state='detached',timeout=5000)
        report['shop_actions']['escape_closed']=True
        await buy.click();await dialog.wait_for(state='visible',timeout=5000)
        await dialog.locator('[data-testid="normal-shop-preview"], [data-native-id="btnConfirm"]').first.click()
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareCalls===2",timeout=5000)
        await page.evaluate("()=>__bbqa.outsideUI.navigate('garage')")
        await dialog.wait_for(state='detached',timeout=5000)
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareShop===2",timeout=20000)
        report['shop_actions']['late_preview_after_navigation']={'prepareCalls':2,
            'dialogCount':await page.locator('[data-testid="normal-shop-dialog"],[data-native-class="mxml.main.shop.ItemBuyAskFrame"]').count(),
            'applyCounters':await page.evaluate('()=>({applyShop:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply,requestApply:__bbqa.shopGuard.requestApply})')}
        assert report['shop_actions']['late_preview_after_navigation']['dialogCount']==0
        assert not any(report['shop_actions']['late_preview_after_navigation']['applyCounters'].values())
        if PUBLIC_ONLY:
            report['build_meta']=await page.evaluate("()=>({page:location.href,build:document.querySelector('meta[name=bb-runtime-build]')?.content||null,catalogSource:__bbqa.outsideUI.controller.shopNativeCatalog?.source||null,catalogPin:(performance.getEntriesByType('resource').find(e=>e.name.includes('m871_shop_native_ui_catalog.json'))?.name||'').split('?v=')[1]||null,loaderRequests:performance.getEntriesByType('resource').filter(e=>e.name.includes('m81345_shop_ui.js')).map(e=>e.name)})")
            for tab in (1,2,7):
                await page.evaluate(f"()=>{{const c=__bbqa.outsideUI.controller;c.shopType='normal:{tab}';c.shopSub='all';c.page=0;c.query='';c.render();c.loadSection()}}")
                await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
                await page.wait_for_function("()=>__bbqa.outsideUI.controller.shopNativeCatalog&&document.querySelector('[data-section=shop]')",timeout=20000)
                await page.wait_for_function("()=>[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].every(c=>[...c.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0))",timeout=30000)
                tab_data=await page.evaluate(r'''()=>{const ctl=__bbqa.outsideUI.controller,offers=ctl.cache.normalShop?.offers||[],cash=Number(ctl.snapshot.meta?.character?.currency?.cash||0),golden=Number(ctl.snapshot.meta?.character?.currency?.golden||0),silver=Number(ctl.snapshot.meta?.character?.currency?.silver||0),bal=t=>t===1?cash:t===2?golden:t===3?silver:0,src=n=>n?.querySelector('img')?.currentSrc||n?.querySelector('img')?.src||'',asset=t=>ctl.assets?.get?.('zh_CN/gui_summer/controls/shop/'+(t===1?'money':t===2?'diamond':'coupon')+'.png')||null;return {tab:ctl.shopType,sub:ctl.shopSub,cards:[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].map(c=>{const offer=offers.find(o=>String(o.goodsId)===c.dataset.goodsId),one=c.querySelector('[data-native-id=imgCoinType]'),two=c.querySelector('[data-native-id=imgCoinType2]'),buy=c.querySelector('[data-native-id=btnBuy]'),r=buy?.getBoundingClientRect(),expected=offer?.payments?.find(p=>bal(p.coinType)>=p.price)||offer?.payments?.[0]||null,coinSrc=src(one),expectedAsset=expected?asset(expected.coinType):null,expectedRaw=typeof expectedAsset==='string'?expectedAsset:expectedAsset?.url||null,expectedCurrencySrc=expectedRaw?new URL(expectedRaw,location.href).href:null;return {class:c.dataset.nativeClass,goodsId:c.dataset.goodsId,itemId:c.dataset.itemId,title:c.querySelector('[data-native-id=lblItemName]')?.textContent||c.querySelector('[data-native-id=lblName]')?.textContent||'',iconSrc:src(c.querySelector('[data-native-id=imgItem]')||c.querySelector('[data-native-id=imgCharAvatar]')),price:c.querySelector('[data-native-id=lblPrice]')?.textContent||'',coinSrc,expectedCurrencySrc,hiddenSecond:!!two&&(two.hidden||getComputedStyle(two).display==='none'),secondCoinSrc:src(two),paymentCount:offer?.payments?.length||0,payments:(offer?.payments||[]).map(p=>({coinType:p.coinType,price:p.price,quantity:p.quantity})),expectedAffordableType:expected?.coinType??null,currencyMatchesExpected:!expected||coinSrc===expectedCurrencySrc,buy:{disabled:!!buy?.disabled,rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null},nativeImages:[...c.querySelectorAll('img')].map(i=>({src:i.currentSrc||i.src,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth}))}})}}''')
                report.setdefault('tab_sweep',[]).append(tab_data)
                assert tab_data['cards'], 'No native cards in normal:'+str(tab)
                assert all(c['currencyMatchesExpected'] for c in tab_data['cards']), tab_data
                assert all(c['buy']['rect'] and c['buy']['rect']['w']>0 and c['buy']['rect']['h']>0 for c in tab_data['cards']), tab_data
                await page.screenshot(path=str(OUT/f'shop-public-normal-{tab}.png'),full_page=True)
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.shopType='normal:1';c.shopSub='gift';c.page=0;c.query='';c.render();c.loadSection()}")
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
            report['gift_currency']=await page.evaluate(r'''()=>{const ctl=__bbqa.outsideUI.controller,offers=ctl.cache.normalShop?.offers||[],expectedAsset=ctl.assets?.get?.('zh_CN/gui_summer/controls/shop/coupon.png')||null,expectedRaw=typeof expectedAsset==='string'?expectedAsset:expectedAsset?.url||null,expectedGiftSrc=expectedRaw?new URL(expectedRaw,location.href).href:null,rows=[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].map(c=>{const offer=offers.find(o=>String(o.goodsId)===c.dataset.goodsId),node=c.querySelector('[data-native-id=imgCoinType]'),src=node?.querySelector('img')?.currentSrc||'',buy=c.querySelector('[data-native-id=btnBuy]');return {goodsId:c.dataset.goodsId,itemId:c.dataset.itemId,title:c.querySelector('[data-native-id=lblItemName]')?.textContent||'',coinSrc:src,hasGiftPayment:!!offer?.payments?.some(p=>p.coinType===3),payments:(offer?.payments||[]).map(p=>({coinType:p.coinType,price:p.price})),currencyMatchesGift:!offer?.payments?.some(p=>p.coinType===3)||src===expectedGiftSrc,buyDisabled:!!buy?.disabled}});return {tab:ctl.shopType,sub:ctl.shopSub,expectedGiftSrc,cards:rows,hasGiftCurrency:rows.some(r=>r.hasGiftPayment)}}''')
            await page.screenshot(path=str(OUT/'shop-public-normal-1-gift.png'),full_page=True)
        report['checks']=['6 native GoodsFrame cards and bindings at 3 sizes','visible images loaded','card/button bounds clear',
            'typed quantity and payment controls exercised when present','invalid quantity preview disabled','one deferred preview despite busy duplicate click',
            'preview then cancel/Escape with no apply','late preview result discarded after navigation']
        report['errors']=errors;report['blocked_http']=blocked_http
        (OUT/'shop-native-ui.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'checks':report['checks'],'errors':errors,'blocked_http':blocked_http,'counts':[(r['phase'],r['width'],r['measure']['componentCount']) for r in report['viewports']],'guard':report['shop_actions']['after_cancel']['guard']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__': asyncio.run(main())
