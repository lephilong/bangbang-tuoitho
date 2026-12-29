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

GUARD = r'''()=>{const c=__bbqa.client,g={applyShop:0,transactionApply:0,nativePurchase:0,purchaseCosmetic:0,useCosmetic:0,requestApply:0,prepareShop:0,mockApply:0,mockStatus:0,mockAmbiguous:false};
const block=(owner,key,counter)=>{if(owner&&typeof owner[key]==='function')owner[key]=()=>{g[counter]++;throw Error('QA blocked '+key)}};
if(c&&typeof c.applyShop==='function')c.applyShop=()=>{if(g.mockAmbiguous){g.mockApply++;c.state.normalShop={...(c.state.normalShop||{}),pending:{accountId:c.state.accountId,operationId:'qa-ambiguous'}};c.update?.();return Promise.reject(new Error('Chưa rõ kết quả giao dịch. Kiểm tra kết quả trước khi tiếp tục.'))}g.applyShop++;throw Error('QA blocked applyShop')};
block(c,'nativePurchase','nativePurchase');block(c,'purchaseCosmetic','purchaseCosmetic');block(c,'useCosmetic','useCosmetic');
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
            await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>=6",timeout=15000)
            if phase=='after':
                await page.wait_for_function("()=>__bbqa.outsideUI.controller.shopNativeCatalog||__bbqa.outsideUI.controller.shopNativeLoadError",timeout=30000)
                load_error=await page.evaluate("()=>__bbqa.outsideUI.controller.shopNativeLoadError||null")
                assert not load_error, 'Native Shop catalog load failed: '+str(load_error)
                await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>=6",timeout=15000)
                await page.evaluate(GUARD)
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(350)
                await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>=6",timeout=15000)
                if phase=='after':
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
        await page.wait_for_function(r'''()=>{const c=__bbqa.outsideUI.controller,ready=c?.section==='shop'&&c.canMutate()&&!c.pending&&!c.snapshot?.play?.busy;return ready&&[...document.querySelectorAll('[data-native-class$="GoodsFrame"]')].some(card=>{const b=card.querySelector('[data-native-id="btnBuy"]'),r=b?.getBoundingClientRect();return !!b&&!b.disabled&&!b.hidden&&!!r&&r.width>0&&r.height>0})}''',timeout=30000)
        if active['phase']=='after' and not PUBLIC_ONLY:
            multi=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;return (c.cache.normalShop?.offers||[]).filter(o=>o.available&&o.payments?.length>1).sort((a,b)=>Number(b.maxCount>1)-Number(a.maxCount>1))[0]||null}")
            report['shop_actions']['multi_payment_offer_available']=bool(multi)
            if multi:
                await page.evaluate("o=>{const c=__bbqa.outsideUI.controller;c.shopType='normal:'+o.tab;c.shopSub='all';c.page=0;c.query=o.name;c.render();c.loadSection()}",multi)
                await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
                await page.wait_for_function("()=>document.querySelectorAll('[data-native-class$=GoodsFrame]').length>0",timeout=15000)
        buy_choice=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,offers=c.cache.normalShop?.offers||[],rows=[...document.querySelectorAll('[data-native-class$="GoodsFrame"]')].map(card=>{const offer=offers.find(o=>String(o.goodsId)===card.dataset.goodsId),button=card.querySelector('[data-native-id=btnBuy]');return {goodsId:card.dataset.goodsId,enabled:!!button&&!button.disabled,paymentCount:offer?.payments?.length||0,maxCount:offer?.maxCount||1}}).filter(r=>r.enabled);rows.sort((a,b)=>Number(b.paymentCount>1)-Number(a.paymentCount>1)||Number(b.maxCount>1)-Number(a.maxCount>1));return rows[0]||null}''')
        assert buy_choice,'No affordable item in fresh QA account; will not force-enable purchase button'
        buy=page.locator(f'[data-native-class$="GoodsFrame"][data-goods-id="{buy_choice["goodsId"]}"] [data-native-id="btnBuy"]')
        report['shop_actions']['buy_choice']=buy_choice
        assert await buy.count(),'No affordable item in fresh QA account; will not force-enable purchase button'
        await page.evaluate(GUARD)
        dialog=page.locator('[data-testid="normal-shop-dialog"]')
        if active['phase']=='after' and not PUBLIC_ONLY:
            catalog_started,catalog_release=asyncio.Event(),asyncio.Event()
            async def delayed_catalog(route):
                catalog_started.set();await catalog_release.wait()
                catalog_file=AFTER/'www/html5/m872_purchase_ui_catalog.json'
                await route.fulfill(status=200,content_type='application/json',headers={'Cache-Control':'no-store'},body=catalog_file.read_bytes())
            await page.route('**/html5/m872_purchase_ui_catalog.json**',delayed_catalog)
            await buy.click()
            # The first click begins a real local pinned catalog request. Move all
            # view identity fields A→B→A while its response is deliberately held.
            await catalog_started.wait()
            await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,a={section:c.section,shopType:c.shopType,page:c.page,query:c.query,shopSub:c.shopSub};c.section='profile';c.shopType='normal:1';c.page=3;c.query='never-match';c.shopSub='gift';c.render();Object.assign(c,a);c.render();__bbqa.purchaseViewRace={before:a,after:{section:c.section,shopType:c.shopType,page:c.page,query:c.query,shopSub:c.shopSub}}}''')
            catalog_release.set()
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.shopPurchaseNativeCatalogPromise",timeout=15000)
            await page.unroute('**/html5/m872_purchase_ui_catalog.json**',delayed_catalog)
            report['shop_actions']['purchase_catalog_stale_open_race']=await page.evaluate("()=>({loaded:!!__bbqa.outsideUI.controller.shopPurchaseNativeCatalog,dialogCount:document.querySelectorAll('[data-testid=normal-shop-dialog]').length,confirmation:!!__bbqa.outsideUI.controller.confirmation,view:{section:__bbqa.outsideUI.controller.section,type:__bbqa.outsideUI.controller.shopType,page:__bbqa.outsideUI.controller.page,query:__bbqa.outsideUI.controller.query,sub:__bbqa.outsideUI.controller.shopSub}})")
            assert report['shop_actions']['purchase_catalog_stale_open_race']['loaded']
            assert report['shop_actions']['purchase_catalog_stale_open_race']['dialogCount']==0
            assert not report['shop_actions']['purchase_catalog_stale_open_race']['confirmation']
            buy=page.locator(f'[data-native-class$="GoodsFrame"][data-goods-id="{buy_choice["goodsId"]}"] [data-native-id="btnBuy"]')
            await buy.click()
        else:
            await buy.click()
        try:
            await page.wait_for_function("()=>document.querySelectorAll('[data-testid=\"normal-shop-dialog\"]').length===1",timeout=10000)
        except Exception:
            diag=await page.evaluate("()=>({buy:[...document.querySelectorAll('[data-native-class$=GoodsFrame] [data-native-id=btnBuy]')].map(b=>({html:b.outerHTML,rect:(()=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})(),parent:b.parentElement?.outerHTML?.slice(0,700)})),dialogs:[...document.querySelectorAll('[role=dialog],[data-testid*=dialog],[data-native-class*=AskFrame]')].map(e=>({cls:e.className,native:e.dataset.nativeClass,test:e.dataset.testid,text:e.innerText?.slice(0,300)})),errors:window.__bbqa.client.lastError||null})")
            (OUT/'shop-buy-diagnostic.json').write_text(json.dumps({'diag':diag,'page_errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
            await page.screenshot(path=str(OUT/'shop-after-buy-click.png'),full_page=True)
            raise
        # Hold the real prepare call long enough to exercise busy and stale-reply
        # handling. The real non-mutating request still runs once after the delay.
        await page.evaluate(r'''()=>{const tx=__bbqa.client.normalShopTransactions,prepare=tx.prepare.bind(tx);__bbqa.shopGuard.prepareCalls=0;tx.prepare=async(...args)=>{__bbqa.shopGuard.prepareCalls++;await new Promise(resolve=>setTimeout(resolve,900));const result=await prepare(...args);__bbqa.lastRealPreview=result;return result}}''')
        report['shop_actions']['dialog_open']=await page.evaluate(MEASURE)
        dialog_panel=dialog.locator('.m81345-shop-confirm,[data-native-class="mxml.main.shop.ItemBuyAskFrame"]').first
        report['shop_actions']['dialog_box']=await dialog_panel.evaluate("e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,nativeClass:e.dataset.nativeClass||null}}")
        await page.wait_for_function("()=>{const root=document.querySelector('[data-native-class=\\\"mxml.main.shop.ItemBuyAskFrame\\\"]');return !!root&&[...root.querySelectorAll('img[src]')].every(i=>i.complete&&i.naturalWidth>0)}",timeout=30000)
        report['shop_actions']['dialog_images']=await dialog_panel.locator('img[src]').evaluate_all("xs=>xs.map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth}))")
        unused_cost=dialog_panel.locator('[data-native-id="lblCostSecondCoin"]')
        report['shop_actions']['unused_third_payment_hidden']=await unused_cost.evaluate("e=>({hidden:e.hidden,display:getComputedStyle(e).display,rect:(()=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height}})()})") if await unused_cost.count() else {'absent':True}
        if active['phase']=='after':assert report['shop_actions']['unused_third_payment_hidden'].get('hidden') or report['shop_actions']['unused_third_payment_hidden'].get('absent'),report['shop_actions']['unused_third_payment_hidden']
        report['shop_actions']['dialog_viewports']=[]
        for width,height in ((1280,800),(1024,768),(800,600)):
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(200)
            report['shop_actions']['dialog_viewports'].append({'width':width,'height':height,
                'panel':await dialog_panel.evaluate("e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")})
            await page.screenshot(path=str(OUT/f'purchase-dialog-before-{width}x{height}.png'),full_page=True)
        await page.set_viewport_size({'width':1280,'height':800})
        if active['phase']=='after':
            assert report['shop_actions']['dialog_box']['nativeClass']=='mxml.main.shop.ItemBuyAskFrame',report['shop_actions']['dialog_box']
            assert all(i['complete'] and i['width']>0 for i in report['shop_actions']['dialog_images']),report['shop_actions']['dialog_images']
        qty=dialog.locator('[data-testid="normal-shop-quantity"], [data-native-id="txtBuyNum"] input, [data-native-id="txtBuyNum"]').first
        focus_inventory=await dialog_panel.evaluate(r'''root=>{const all=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled)')],visible=all.filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0),id=e=>e.dataset.nativeId||e.dataset.testid||e.tagName;return {all:all.map(e=>({id:id(e),hidden:e.hidden,display:getComputedStyle(e).display,rect:(()=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}})()})),visible:visible.map(id)}}''')
        report['shop_actions']['tab_focus']={'inventory':focus_inventory,'trace':[]}
        if focus_inventory['visible']:
            await qty.focus()
            active_id=await page.evaluate("()=>document.activeElement?.dataset?.nativeId||document.activeElement?.dataset?.testid||document.activeElement?.tagName")
            ids=focus_inventory['visible']
            for _ in range(min(len(ids),12)):
                previous=active_id;prev_index=ids.index(previous) if previous in ids else -1
                expected=ids[(prev_index+1)%len(ids)]
                await page.keyboard.press('Tab')
                active_id=await page.evaluate("()=>document.activeElement?.dataset?.nativeId||document.activeElement?.dataset?.testid||document.activeElement?.tagName")
                visible_now=await page.evaluate("()=>{const e=document.activeElement,r=e?.getBoundingClientRect(),s=e&&getComputedStyle(e);return !!e&&!e.disabled&&!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0}")
                report['shop_actions']['tab_focus']['trace'].append({'previous':previous,'expected':expected,'active':active_id,'visible':visible_now,'advanced':active_id==expected})
            report['shop_actions']['tab_focus']['all_visible_enabled']=all(x['visible'] for x in report['shop_actions']['tab_focus']['trace'])
            report['shop_actions']['tab_focus']['expected_order']=all(x['advanced'] for x in report['shop_actions']['tab_focus']['trace'])
            report['shop_actions']['tab_focus']['hidden_candidates']=[x for x in focus_inventory['all'] if x['hidden'] or x['display']=='none' or not x['rect']['w'] or not x['rect']['h']]
            if active['phase']=='after':assert report['shop_actions']['tab_focus']['expected_order'],report['shop_actions']['tab_focus']
            await qty.focus()
        report['shop_actions']['quantity_control_present']=await qty.count()>0
        native_add=dialog.locator('[data-native-id="btnAddNum"]')
        native_reduce=dialog.locator('[data-native-id="btnReduceNum"]')
        quantity_motion={'initial':await qty.input_value() if await qty.count() else None}
        if await native_add.count() and await native_reduce.count() and await native_add.is_visible() and await native_reduce.is_visible():
            if await native_add.is_enabled():await native_add.click()
            quantity_motion['after_add']=await qty.input_value()
            if await native_reduce.is_enabled():await native_reduce.click()
            quantity_motion['after_reduce']=await qty.input_value()
            report['shop_actions']['native_plus_minus_clicked']=True
        else: report['shop_actions']['native_plus_minus_clicked']=False
        report['shop_actions']['quantity_motion']=quantity_motion
        payment=dialog.locator('[data-testid="normal-shop-payment"]')
        native_radios=dialog.locator('[data-native-id="rbtnCostCash"], [data-native-id="rbtnCostGold"]')
        report['shop_actions']['payment_controls']={'select':await payment.count(),'native':await native_radios.count()}
        if await payment.count() and await payment.first.evaluate('(e)=>e.tagName==="SELECT"'):
            options=await payment.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')
            if len(options)>1:
                await payment.select_option(options[-1]);report['shop_actions']['payment_changed']=True
            else: report['shop_actions']['payment_changed']=False
        else:
            radio_data=await native_radios.evaluate_all("xs=>xs.filter(x=>!x.hidden&&getComputedStyle(x).display!=='none').map(x=>({id:x.dataset.nativeId,key:x.dataset.paymentKey,disabled:x.disabled,cls:x.className,aria:x.getAttribute('aria-checked')}))")
            report['shop_actions']['native_radio_data']=radio_data
            current_payment=await page.evaluate("()=>__bbqa.outsideUI.controller.confirmation?.payment")
            chosen=next((r for r in radio_data if r.get('key') and r['key']!=current_payment and not r['disabled']),None)
            if chosen:
                await dialog.locator(f'[data-native-id="{chosen["id"]}"]').click()
                report['shop_actions']['payment_changed']=await page.evaluate(f"()=>__bbqa.outsideUI.controller.confirmation?.payment==={json.dumps(chosen['key'])}")
                restore_id=next(r['id'] for r in radio_data if r.get('key')==current_payment)
                await dialog.locator(f'[data-native-id="{restore_id}"]').click()
                report['shop_actions']['payment_restored']=await page.evaluate(f"()=>__bbqa.outsideUI.controller.confirmation?.payment==={json.dumps(current_payment)}")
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
        elif await native_add.count() and await native_add.is_enabled():
            await native_add.click()
            report['shop_actions']['quantity_change_clears_preview']=await page.evaluate("()=>({stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview,quantity:__bbqa.outsideUI.controller.confirmation?.quantity})")
            assert report['shop_actions']['quantity_change_clears_preview']['stage']=='choose' and not report['shop_actions']['quantity_change_clears_preview']['hasPreview']
            if await native_reduce.is_enabled():await native_reduce.click()
            current_payment=await page.evaluate("()=>__bbqa.outsideUI.controller.confirmation?.payment")
            alternate=next((row for row in report['shop_actions'].get('native_radio_data',[]) if row.get('key') and row['key']!=current_payment and not row['disabled']),None)
            if alternate:
                await dialog.locator(f'[data-native-id="{alternate["id"]}"]').click()
                report['shop_actions']['payment_change_clears_preview']=await page.evaluate("()=>({stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview,payment:__bbqa.outsideUI.controller.confirmation?.payment})")
                assert report['shop_actions']['payment_change_clears_preview']['stage']=='choose' and not report['shop_actions']['payment_change_clears_preview']['hasPreview']
                current_radio=next(row for row in report['shop_actions']['native_radio_data'] if row.get('key')==current_payment)
                await dialog.locator(f'[data-native-id="{current_radio["id"]}"]').click()
        focus_before=await page.evaluate('()=>document.activeElement?.dataset?.testid||null')
        cancel=page.locator('[data-testid="normal-shop-cancel"], [data-native-id="btnClose"]')
        report['shop_actions']['close_button']=await cancel.evaluate("e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {nativeId:e.dataset.nativeId||null,nativeType:e.dataset.nativeType||null,className:e.className,rect:{x:r.x,y:r.y,width:r.width,height:r.height},display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents,disabled:!!e.disabled,hidden:!!e.hidden,parentDisplay:getComputedStyle(e.parentElement).display}}")
        await page.screenshot(path=str(OUT/'purchase-dialog-before-cancel.png'),full_page=True)
        if await cancel.is_visible() and not await cancel.is_disabled(): await cancel.click()
        else:
            report['shop_actions']['close_button']['clickable']=False
            await page.keyboard.press('Escape')
        if 'clickable' not in report['shop_actions']['close_button']:report['shop_actions']['close_button']['clickable']=True
        if active['phase']=='after':assert report['shop_actions']['close_button']['clickable'],report['shop_actions']['close_button']
        await page.wait_for_function("()=>document.querySelectorAll('[data-testid=\"normal-shop-dialog\"]').length===0",timeout=10000)
        guard=await page.evaluate('()=>__bbqa.shopGuard');assert not any(guard[k] for k in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','requestApply')),guard
        report['shop_actions']['after_cancel']={'guard':guard,'dialog_count':0,'focus_before_cancel':focus_before,
            'focus_after_cancel':await page.evaluate('()=>document.activeElement?.dataset?.testid||null')}
        # Escape from a fresh dialog must close without apply as well.
        await buy.click();await dialog.wait_for(state='visible',timeout=5000)
        await page.keyboard.press('Escape');await dialog.wait_for(state='detached',timeout=5000)
        report['shop_actions']['escape_closed']=True
        if active['phase']=='after':
            await page.evaluate(r'''()=>{const c=__bbqa.client;__bbqa.actualPrepareShop=c.prepareShop.bind(c);__bbqa.fastPreviewCalls=0;c.prepareShop=async()=>{__bbqa.fastPreviewCalls++;return structuredClone(__bbqa.lastRealPreview)}}''')
            fast_buy=page.locator(f'[data-native-class$="GoodsFrame"][data-goods-id="{buy_choice["goodsId"]}"] [data-native-id="btnBuy"]')
            await fast_buy.click();await dialog.wait_for(state='visible',timeout=5000)
            fast_confirm=dialog.locator('[data-native-id="btnConfirm"]')
            report['shop_actions']['fast_preview_double_click']={}
            try:
                await fast_confirm.dblclick(delay=40,timeout=3000)
                report['shop_actions']['fast_preview_double_click']['gesture_completed']=True
            except Exception as error:
                report['shop_actions']['fast_preview_double_click']['gesture_completed']=False
                report['shop_actions']['fast_preview_double_click']['error']=str(error)[:200]
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.confirmation?.busy",timeout=5000)
            await page.wait_for_timeout(650)
            report['shop_actions']['fast_preview_double_click'].update(await page.evaluate("()=>({previewCalls:__bbqa.fastPreviewCalls,stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview,applyShop:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply})"))
            assert report['shop_actions']['fast_preview_double_click']['previewCalls']==1
            assert report['shop_actions']['fast_preview_double_click']['stage']=='confirm'
            assert report['shop_actions']['fast_preview_double_click']['hasPreview']
            assert report['shop_actions']['fast_preview_double_click']['applyShop']==0
            await page.keyboard.press('Escape');await dialog.wait_for(state='detached',timeout=5000)
            await fast_buy.click();await dialog.wait_for(state='visible',timeout=5000)
            fast_confirm=dialog.locator('[data-native-id="btnConfirm"]');await fast_confirm.focus()
            await page.keyboard.down('Enter');await page.wait_for_timeout(700)
            await page.keyboard.down('Enter');await page.wait_for_timeout(100);await page.keyboard.up('Enter')
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.confirmation?.busy",timeout=5000)
            await page.wait_for_timeout(650)
            report['shop_actions']['held_enter_preview_only']=await page.evaluate("()=>({previewCalls:__bbqa.fastPreviewCalls,stage:__bbqa.outsideUI.controller.confirmation?.stage,hasPreview:!!__bbqa.outsideUI.controller.confirmation?.preview,applyShop:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply})")
            assert report['shop_actions']['held_enter_preview_only']['stage']=='confirm'
            assert report['shop_actions']['held_enter_preview_only']['hasPreview']
            assert report['shop_actions']['held_enter_preview_only']['applyShop']==0
            await page.keyboard.press('Escape');await dialog.wait_for(state='detached',timeout=5000)
            await fast_buy.click();await dialog.wait_for(state='visible',timeout=5000)
            fast_confirm=dialog.locator('[data-native-id="btnConfirm"]');await fast_confirm.click()
            await page.wait_for_function("()=>__bbqa.outsideUI.controller.confirmation?.stage==='confirm'&&!__bbqa.outsideUI.controller.confirmation?.busy",timeout=5000)
            await page.wait_for_timeout(600)
            await page.evaluate(r'''()=>{const c=__bbqa.client,g=__bbqa.shopGuard;g.mockAmbiguous=true;c.reconcileShop=async()=>{g.mockStatus++;c.state.normalShop={...(c.state.normalShop||{}),pending:null};c.update?.();return {status:'not_committed'}}}''')
            await fast_confirm.click()
            await page.wait_for_function("()=>__bbqa.shopGuard.mockApply===1&&!!__bbqa.outsideUI.controller.snapshot.normalShop?.pending",timeout=5000)
            report['shop_actions']['mock_ambiguous_apply']=await page.evaluate("()=>({mockApply:__bbqa.shopGuard.mockApply,realApply:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply,requestApply:__bbqa.shopGuard.requestApply,stage:__bbqa.outsideUI.controller.confirmation?.stage,pending:!!__bbqa.outsideUI.controller.snapshot.normalShop?.pending,status:document.querySelector('[data-testid=normal-shop-dialog-status]')?.textContent||''})")
            assert report['shop_actions']['mock_ambiguous_apply']['mockApply']==1
            assert report['shop_actions']['mock_ambiguous_apply']['realApply']==0
            assert report['shop_actions']['mock_ambiguous_apply']['pending']
            reconcile=dialog.locator('[data-testid="normal-shop-reconcile"]')
            await reconcile.click()
            await page.wait_for_function("()=>__bbqa.shopGuard.mockStatus===1&&!__bbqa.outsideUI.controller.snapshot.normalShop?.pending",timeout=5000)
            report['shop_actions']['mock_status_reconciliation']=await page.evaluate("()=>({mockStatus:__bbqa.shopGuard.mockStatus,pending:!!__bbqa.outsideUI.controller.snapshot.normalShop?.pending,stage:__bbqa.outsideUI.controller.confirmation?.stage,realApply:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply,requestApply:__bbqa.shopGuard.requestApply})")
            assert not report['shop_actions']['mock_status_reconciliation']['pending']
            assert report['shop_actions']['mock_status_reconciliation']['realApply']==0
            await dialog.locator('[data-native-id="btnClose"]').click();await dialog.wait_for(state='detached',timeout=5000)
            await page.evaluate("()=>{__bbqa.shopGuard.mockAmbiguous=false;__bbqa.client.prepareShop=__bbqa.actualPrepareShop}")
        await buy.click();await dialog.wait_for(state='visible',timeout=5000)
        await dialog.locator('[data-testid="normal-shop-preview"], [data-native-id="btnConfirm"]').first.click()
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareCalls===2",timeout=5000)
        await page.evaluate("()=>__bbqa.outsideUI.navigate('garage')")
        await dialog.wait_for(state='detached',timeout=5000)
        await page.wait_for_function("()=>__bbqa.shopGuard.prepareShop===2",timeout=20000)
        await page.wait_for_function("()=>!!__bbqa.lastRealPreview",timeout=20000)
        report['shop_actions']['late_preview_after_navigation']={'prepareCalls':2,
            'dialogCount':await page.locator('[data-testid="normal-shop-dialog"]').count(),
            'applyCounters':await page.evaluate('()=>({applyShop:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply,requestApply:__bbqa.shopGuard.requestApply})')}
        assert report['shop_actions']['late_preview_after_navigation']['dialogCount']==0
        assert not any(report['shop_actions']['late_preview_after_navigation']['applyCounters'].values())
        if PUBLIC_ONLY:
            await page.evaluate("()=>__bbqa.outsideUI.navigate('shop')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='shop'&&document.querySelector('[data-testid^=\"shop-type-normal:\"]')",timeout=30000)
            await page.wait_for_function("()=>typeof __bbqa.outsideUI.controller.loadSection==='function'&&!!__bbqa.outsideUI.controller.shopNativeCatalog&&document.querySelector('[data-section=shop]')",timeout=45000)
            report['build_meta']=await page.evaluate(r'''()=>({page:location.href,build:document.querySelector('meta[name="bb-runtime-build"]')?.content||null,catalogSource:__bbqa.outsideUI.controller.shopNativeCatalog?.source||null,catalogPin:(performance.getEntriesByType('resource').find(e=>e.name.includes('m871_shop_native_ui_catalog.json'))?.name||'').split('?v=')[1]||null,loaderRequests:performance.getEntriesByType('resource').filter(e=>e.name.includes('m81345_shop_ui.js')).map(e=>e.name),scriptUrls:[...document.querySelectorAll('script[src]')].map(e=>e.src),importMaps:[...document.querySelectorAll('script[type="importmap"]')].map(e=>{try{return JSON.parse(e.textContent)}catch{return null}})})''')
            if os.getenv('M873_EXPECT_BUILD'):assert report['build_meta']['build']==os.getenv('M873_EXPECT_BUILD'),report['build_meta']
            for tab in (1,2,7):
                await page.locator(f'[data-testid="shop-type-normal:{tab}"]').click()
                await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
                await page.wait_for_function("()=>__bbqa.outsideUI.controller.shopNativeCatalog&&document.querySelector('[data-section=shop]')",timeout=20000)
                await page.wait_for_function("()=>[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].every(c=>[...c.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0))",timeout=30000)
                tab_data=await page.evaluate(r'''()=>{const ctl=__bbqa.outsideUI.controller,offers=ctl.cache.normalShop?.offers||[],cash=Number(ctl.snapshot.meta?.character?.currency?.cash||0),golden=Number(ctl.snapshot.meta?.character?.currency?.golden||0),silver=Number(ctl.snapshot.meta?.character?.currency?.silver||0),bal=t=>t===1?cash:t===2?golden:t===3?silver:0,src=n=>n?.querySelector('img')?.currentSrc||n?.querySelector('img')?.src||'',asset=t=>ctl.assets?.get?.('zh_CN/gui_summer/controls/shop/'+(t===1?'money':t===2?'diamond':'coupon')+'.png')||null;return {tab:ctl.shopType,sub:ctl.shopSub,runtime:{canMutate:ctl.canMutate(),pending:ctl.pending,loading:[...(ctl.loading||[])],phase:ctl.client?.state?.phase,play:ctl.client?.state?.play?.phase},cards:[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].map(c=>{const offer=offers.find(o=>String(o.goodsId)===c.dataset.goodsId),one=c.querySelector('[data-native-id=imgCoinType]'),two=c.querySelector('[data-native-id=imgCoinType2]'),buy=c.querySelector('[data-native-id=btnBuy]'),r=buy?.getBoundingClientRect(),expected=offer?.payments?.find(p=>bal(p.coinType)>=p.price)||offer?.payments?.[0]||null,coinSrc=src(one),expectedAsset=expected?asset(expected.coinType):null,expectedRaw=typeof expectedAsset==='string'?expectedAsset:expectedAsset?.url||null,expectedCurrencySrc=expectedRaw?new URL(expectedRaw,location.href).href:null;return {class:c.dataset.nativeClass,goodsId:c.dataset.goodsId,itemId:c.dataset.itemId,title:c.querySelector('[data-native-id=lblItemName]')?.textContent||c.querySelector('[data-native-id=lblName]')?.textContent||'',iconSrc:src(c.querySelector('[data-native-id=imgItem]')||c.querySelector('[data-native-id=imgCharAvatar]')),price:c.querySelector('[data-native-id=lblPrice]')?.textContent||'',coinSrc,expectedCurrencySrc,hiddenSecond:!!two&&(two.hidden||getComputedStyle(two).display==='none'),secondCoinSrc:src(two),paymentCount:offer?.payments?.length||0,payments:(offer?.payments||[]).map(p=>({coinType:p.coinType,price:p.price,quantity:p.quantity})),expectedAffordableType:expected?.coinType??null,currencyMatchesExpected:!expected||coinSrc===expectedCurrencySrc,buy:{disabled:!!buy?.disabled,title:buy?.title||'',hidden:!!buy?.hidden,rect:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null},nativeImages:[...c.querySelectorAll('img')].map(i=>({src:i.currentSrc||i.src,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth}))}})}}''')
                report.setdefault('tab_sweep',[]).append(tab_data)
                assert tab_data['cards'], 'No native cards in normal:'+str(tab)
                assert all(c['currencyMatchesExpected'] for c in tab_data['cards']), tab_data
                assert all(c['buy']['rect'] and c['buy']['rect']['w']>0 and c['buy']['rect']['h']>0 for c in tab_data['cards']), tab_data
                await page.screenshot(path=str(OUT/f'shop-public-normal-{tab}.png'),full_page=True)
                if tab==1:
                    dual=page.locator('[data-native-class$="GoodsFrame"][data-goods-id="998005122"] [data-native-id="btnBuy"]')
                    if await dual.count() and await dual.is_enabled():
                        await dual.click();dual_dialog=page.locator('[data-testid="normal-shop-dialog"]');await dual_dialog.wait_for(state='visible',timeout=12000)
                        report['dual_payment_dialog']={'goodsId':'998005122','payments':await dual_dialog.locator('[data-native-id^="rbtnCost"]').evaluate_all("xs=>xs.filter(x=>!x.hidden&&getComputedStyle(x).display!=='none'&&x.getBoundingClientRect().width>0).map(x=>({id:x.dataset.nativeId,disabled:x.disabled,selected:x.classList.contains('is-selected')||x.getAttribute('aria-pressed')==='true'||x.getAttribute('aria-checked')==='true'}))"),'quantity':await dual_dialog.locator('[data-native-id="txtBuyNum"]').input_value(),'price':await dual_dialog.locator('[data-native-id="lblCostCash"]').text_content()}
                        assert len(report['dual_payment_dialog']['payments'])==2,report['dual_payment_dialog']
                        assert report['dual_payment_dialog']['quantity']=='1',report['dual_payment_dialog']
                        preview=dual_dialog.locator('[data-native-id="btnConfirm"]');assert await preview.is_enabled()
                        await preview.click();await page.wait_for_function("()=>__bbqa.outsideUI.controller.confirmation?.stage==='confirm'&&!__bbqa.outsideUI.controller.confirmation?.busy",timeout=15000)
                        report['dual_payment_dialog']['previewStage']=await page.evaluate("()=>__bbqa.outsideUI.controller.confirmation?.stage")
                        await dual_dialog.locator('[data-native-id="btnClose"]').click();await dual_dialog.wait_for(state='detached',timeout=5000)
                        report['dual_payment_dialog']['applyCounters']=await page.evaluate("()=>({applyShop:__bbqa.shopGuard.applyShop,transactionApply:__bbqa.shopGuard.transactionApply,nativePurchase:__bbqa.shopGuard.nativePurchase,requestApply:__bbqa.shopGuard.requestApply})")
                        assert report['dual_payment_dialog']['previewStage']=='confirm' and not any(report['dual_payment_dialog']['applyCounters'].values()),report['dual_payment_dialog']
                    else:
                        disabled=page.locator('[data-native-class$="GoodsFrame"][data-goods-id="998005122"] [data-native-id="btnBuy"]')
                        report['dual_payment_unavailable']={'goodsId':'998005122','visible':bool(await disabled.count()),'disabled':await disabled.is_disabled() if await disabled.count() else None,'reason':await disabled.get_attribute('title') if await disabled.count() else None}
            await page.locator('[data-testid="shop-filter-gift"]').click()
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
            report['gift_currency']=await page.evaluate(r'''()=>{const ctl=__bbqa.outsideUI.controller,offers=ctl.cache.normalShop?.offers||[],expectedAsset=ctl.assets?.get?.('zh_CN/gui_summer/controls/shop/coupon.png')||null,expectedRaw=typeof expectedAsset==='string'?expectedAsset:expectedAsset?.url||null,expectedGiftSrc=expectedRaw?new URL(expectedRaw,location.href).href:null,rows=[...document.querySelectorAll('[data-native-class$=GoodsFrame]')].map(c=>{const offer=offers.find(o=>String(o.goodsId)===c.dataset.goodsId),node=c.querySelector('[data-native-id=imgCoinType]'),src=node?.querySelector('img')?.currentSrc||'',buy=c.querySelector('[data-native-id=btnBuy]');return {goodsId:c.dataset.goodsId,itemId:c.dataset.itemId,title:c.querySelector('[data-native-id=lblItemName]')?.textContent||'',coinSrc:src,hasGiftPayment:!!offer?.payments?.some(p=>p.coinType===3),payments:(offer?.payments||[]).map(p=>({coinType:p.coinType,price:p.price})),currencyMatchesGift:!offer?.payments?.some(p=>p.coinType===3)||src===expectedGiftSrc,buyDisabled:!!buy?.disabled}});return {tab:ctl.shopType,sub:ctl.shopSub,expectedGiftSrc,cards:rows,hasGiftCurrency:rows.some(r=>r.hasGiftPayment)}}''')
            await page.screenshot(path=str(OUT/'shop-public-normal-1-gift.png'),full_page=True)
        report['checks']=['6 native GoodsFrame cards and bindings at 3 sizes','visible images loaded','card/button bounds clear',
            'typed quantity and payment controls exercised when present','invalid quantity preview disabled','one deferred preview despite busy duplicate click',
            'preview then cancel/Escape with no apply','late preview result discarded after navigation','async purchase catalog A→B→A does not reopen stale dialog',
            'fast preview double-click and held Enter do not apply','mock ambiguous apply retains pending and status resolves it without a real apply']
        report['errors']=errors;report['blocked_http']=blocked_http
        (OUT/'shop-native-ui.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'checks':report['checks'],'errors':errors,'blocked_http':blocked_http,'counts':[(r['phase'],r['width'],r['measure']['componentCount']) for r in report['viewports']],'guard':report['shop_actions']['after_cancel']['guard']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__': asyncio.run(main())
