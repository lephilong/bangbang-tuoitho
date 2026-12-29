"""Read-only local M872 cosmetic card and source confirmation QA.

Uses a disposable account, actual visible Buy/Try clicks, and guards purchase/equip
methods before interaction. It does not click confirmation or call a mutation API.
Set BB_SHOP_PUBLIC_ONLY=1 to exercise the deployed site without local UI or asset routes.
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
from browser_dark_shop_native import AFTER, BASE, GUARD, HTML5, PUBLIC_ONLY, changed_paths

OUT=Path(os.getenv('BB_COSMETIC_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m872\cosmetic-ui'))

COSMETIC_MEASURE=r'''()=>{const host=document.querySelector('[data-section="shop"]'),visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0,rect=e=>{if(!visible(e))return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},cards=[...document.querySelectorAll('[data-native-class="mxml.shop.CharAvatarGoodsFrame"]')].filter(visible),root=rect(host),rows=cards.map(c=>{const icon=c.querySelector('[data-native-id="imgCharAvatar"]'),img=icon?.querySelector('img'),buy=c.querySelector('[data-native-id="btnBuy"]'),tryButton=c.querySelector('[data-native-id="btnTry"]');return {goodsId:c.dataset.goodsId,itemId:c.dataset.itemId,component:c.dataset.nativeClass,rect:rect(c),name:c.querySelector('[data-native-id="lblName"]')?.textContent?.trim()||'',description:c.querySelector('[data-native-id="lblDesc"]')?.textContent?.trim()||'',icon:{present:!!icon,src:img?.currentSrc||img?.src||'',rect:rect(icon)},price:c.querySelector('[data-native-id="lblPrice"]')?.textContent?.trim()||'',buy:{rect:rect(buy),hidden:!!buy?.hidden,disabled:!!buy?.disabled,testid:buy?.dataset.testid||''},equippable:{role:icon?.getAttribute('role')||null,tabIndex:icon?.tabIndex??-1,aria:icon?.getAttribute('aria-label')||null},try:{rect:rect(tryButton),disabled:!!tryButton?.disabled,testid:tryButton?.dataset.testid||''},images:[...c.querySelectorAll('img[src]')].map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth}))}}),overlaps=[],fits=row=>{const inside=(a,b)=>!b||!!a&&b.l>=a.l-.5&&b.t>=a.t-.5&&b.r<=a.r+.5&&b.b<=a.b+.5;return inside(row.rect,row.buy.rect)&&inside(row.rect,row.try.rect)};for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i].rect,b=rows[j].rect;if(a&&b&&a.l<b.r-.5&&b.l<a.r-.5&&a.t<b.b-.5&&b.t<a.b-.5)overlaps.push([i,j]);}return {root,rows,componentCount:rows.length,overlaps,containment:rows.map(x=>root&&x.rect&&x.rect.l>=root.l-.5&&x.rect.t>=root.t-.5&&x.rect.r<=root.r+.5&&x.rect.b<=root.b+.5),controlsFit:rows.map(fits)}}'''

async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True,exist_ok=True)
    paths=[] if PUBLIC_ONLY else changed_paths()
    if not PUBLIC_ONLY and not paths:raise RuntimeError('No M872 UI files/assets found in after worktree.')
    report={'base':BASE,'after_worktree':str(AFTER),'overrides':paths,'public_only':PUBLIC_ONLY,'categories':[],'purchase_dialog':{},'errors':[],'blocked_http':[]}
    errors=[];blocked_http=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=urlsplit(route.request.url).path.lower();ext=path.rsplit('.',1)[-1] if '.' in path else ''
            if route.request.resource_type=='media' or ext in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}:await route.abort()
            else:await route.continue_()
        async def local_html(route):
            urlpath=urlsplit(route.request.url).path.lstrip('/')
            if route.request.resource_type=='media' or urlpath.rsplit('.',1)[-1].lower() in {'mp3','ogg','wav','m4a','aac','flac','opus','mp4','webm'}:
                await route.abort();return
            rel='www/'+urlpath
            if urlpath.startswith('html5/') and rel in paths:
                local=AFTER/Path(rel)
                if local.is_file():
                    await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=local.read_bytes());return
            await route.continue_()
        async def instrument(route):
            original=await route.fetch();await route.fulfill(response=original,body=(await original.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block_http(route):
            blocked_http.append(urlsplit(route.request.url)._replace(query='').geturl());await route.abort()
        await context.route('**/*',quiet)
        if not PUBLIC_ONLY:await context.route('**/html5/**',local_html)
        await context.route('**/app.js?*',instrument)
        for pattern in ('**/api/garage/convert','**/api/netzone-events/action','**/api/shop/purchase','**/api/normalshop/apply'):
            await context.route(pattern,block_http)
        username='qa_cosmetic_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("()=>__bbqa.outsideUI.navigate('shop')")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.host?.querySelector('[data-section=shop]')",timeout=45000)
        c='__bbqa.outsideUI.controller'
        report['all_offer_icons']=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,rows=c.catalog.cosmetics||[];return rows.map(g=>{const key=c.assets.garage?.items?.[g.itemId]?.icon,asset=key&&c.assets.get(key);return {containerType:g.containerType,goodsId:g.goodsId,itemId:g.itemId,name:g.name,price:g.price,coinType:g.coinType,iconName:key||null,resolved:!!asset,width:asset?.width||0,height:asset?.height||0}})}''')
        for category in (4,7):
            await page.evaluate(f"()=>{{const c={c};c.shopType={category};c.shopSub='all';c.page=0;c.query='';c.render();c.loadSection()}}")
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.loading?.has('normalShop')",timeout=45000)
            await page.wait_for_function("()=>__bbqa.outsideUI.controller.shopNativeCatalog||__bbqa.outsideUI.controller.shopNativeLoadError",timeout=30000)
            assert not await page.evaluate("()=>__bbqa.outsideUI.controller.shopNativeLoadError||null")
            await page.wait_for_function("()=>document.querySelectorAll('[data-native-class=\\\"mxml.shop.CharAvatarGoodsFrame\\\"]').length>0",timeout=20000)
            await page.wait_for_function("()=>[...document.querySelectorAll('[data-native-class=\\\"mxml.shop.CharAvatarGoodsFrame\\\"] img[src]')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
            category_data={'containerType':category,'viewports':[]}
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(250)
                m=await page.evaluate(COSMETIC_MEASURE)
                category_data['viewports'].append({'width':width,'height':height,'measure':m})
                await page.screenshot(path=str(OUT/f'cosmetic-{category}-{width}x{height}.png'),full_page=True)
                assert m['componentCount']>0,m
                assert all(m['containment']) and not m['overlaps'],m
                assert all(m['controlsFit']),m
                assert all(r['name'] and r['icon']['present'] and r['price'] and (r['buy']['rect'] or r['buy']['hidden']) and r['try']['rect'] for r in m['rows']),m
                assert all(i['complete'] and i['width']>0 for row in m['rows'] for i in row['images']),m
            await page.set_viewport_size({'width':1280,'height':800})
            category_data['try_before']=await page.evaluate("()=>structuredClone(__bbqa.outsideUI.controller.shopPreview||{})")
            try_button=page.locator('[data-native-class="mxml.shop.CharAvatarGoodsFrame"] button[data-native-id="btnTry"]:not(:disabled)').first
            assert await try_button.count(),'No usable native Try control on cosmetics category '+str(category)
            await try_button.click()
            category_data['try_after']=await page.evaluate("()=>structuredClone(__bbqa.outsideUI.controller.shopPreview||{})")
            assert category_data['try_after']!=category_data['try_before'],category_data
            buy=page.locator('[data-native-class="mxml.shop.CharAvatarGoodsFrame"] button[data-native-id="btnBuy"]:not(:disabled)').first
            assert await buy.count(),'No affordable unowned cosmetic in category '+str(category)
            category_data['buy_goods_id']=await buy.evaluate("e=>e.closest('[data-goods-id]')?.dataset.goodsId")
            if category==4:
                # Hold the lazy original purchase catalog. Restore all the view
                # identity fields A→B→A before its response and ensure it stays closed.
                started,released=asyncio.Event(),asyncio.Event()
                async def delayed_catalog(route):
                    started.set();await released.wait()
                    if PUBLIC_ONLY:
                        response=await route.fetch();await route.fulfill(response=response)
                    else:
                        file=AFTER/'www/html5/m872_purchase_ui_catalog.json'
                        await route.fulfill(status=200,content_type='application/json',headers={'Cache-Control':'no-store'},body=file.read_bytes())
                await page.route('**/html5/m872_purchase_ui_catalog.json**',delayed_catalog)
                await buy.click();await started.wait()
                await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,a={section:c.section,shopType:c.shopType,page:c.page,query:c.query,shopSub:c.shopSub};c.section='profile';c.shopType=7;c.page=2;c.query='never-match';c.shopSub='gift';const b={section:c.section,shopType:c.shopType,page:c.page,query:c.query,shopSub:c.shopSub};c.render();Object.assign(c,a);c.render();__bbqa.cosmeticViewRace={before:a,during:b,after:{section:c.section,shopType:c.shopType,page:c.page,query:c.query,shopSub:c.shopSub}}}''')
                released.set();await page.wait_for_function("()=>!__bbqa.outsideUI.controller.cosmeticPurchaseCatalogPromise",timeout=15000)
                await page.unroute('**/html5/m872_purchase_ui_catalog.json**',delayed_catalog)
                category_data['stale_open_race']=await page.evaluate("()=>({catalog:!!__bbqa.outsideUI.controller.shopPurchaseNativeCatalog,dialogCount:document.querySelectorAll('[data-testid=native-cosmetic-purchase-dialog]').length,confirmation:!!__bbqa.outsideUI.controller.confirmation,view:__bbqa.cosmeticViewRace})")
                assert category_data['stale_open_race']['catalog'] and category_data['stale_open_race']['dialogCount']==0 and not category_data['stale_open_race']['confirmation']
                buy=page.locator(f'[data-native-class="mxml.shop.CharAvatarGoodsFrame"][data-goods-id="{category_data["buy_goods_id"]}"] [data-native-id="btnBuy"]:not(:disabled)')
                await buy.click()
            else:
                await buy.click()
            dialog=page.locator('[data-testid="native-cosmetic-purchase-dialog"]')
            await dialog.wait_for(state='visible',timeout=15000)
            await page.wait_for_function("()=>{const r=document.querySelector('[data-testid=\\\"native-cosmetic-purchase-dialog\\\"]');return !!r&&[...r.querySelectorAll('img[src]')].every(i=>i.complete&&i.naturalWidth>0)}",timeout=30000)
            category_data['dialog']={
                'nativeClass':await dialog.get_attribute('data-native-class'),
                'frame':await dialog.evaluate("e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height}}"),
                'nativeBounds':await dialog.evaluate(r'''e=>{const ids=['imgIcon','lblGoodsName','txtBuyNum','lblCostCash','lblCostGold','lblGift','lblCostSecondCoin'];const get=id=>{const n=e.querySelector(`[data-native-id="${id}"]`);if(!n||n.hidden||getComputedStyle(n).display==='none'||!n.getBoundingClientRect().width||!n.getBoundingClientRect().height)return null;const r=n.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};const icon=get('imgIcon'),frame=e.getBoundingClientRect(),targets=ids.slice(1).map(id=>({id,rect:get(id)})).filter(x=>x.rect);return {frame:{l:frame.left,t:frame.top,r:frame.right,b:frame.bottom},icon,targets,iconInsideFrame:!!icon&&icon.l>=frame.left-.5&&icon.t>=frame.top-.5&&icon.r<=frame.right+.5&&icon.b<=frame.bottom+.5,iconOverlaps:targets.filter(x=>icon&&icon.l<x.rect.r-.5&&x.rect.l<icon.r-.5&&icon.t<x.rect.b-.5&&x.rect.t<icon.b-.5).map(x=>x.id)}}'''),
                'quantity':await dialog.locator('[data-native-id="txtBuyNum"]').evaluate("e=>({value:e.value,disabled:e.disabled,rect:(()=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}})()})"),
                'add':await dialog.locator('[data-native-id="btnAddNum"]').evaluate("e=>({disabled:e.disabled,hidden:e.hidden,rect:(()=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}})()})"),
                'reduce':await dialog.locator('[data-native-id="btnReduceNum"]').evaluate("e=>({disabled:e.disabled,hidden:e.hidden,rect:(()=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}})()})"),
                'visiblePayments':await dialog.locator('[data-native-id^="rbtnCost"]').evaluate_all("xs=>xs.filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(e=>({id:e.dataset.nativeId,selected:e.getAttribute('aria-pressed'),disabled:e.disabled}))"),
                'costLabel':await dialog.locator('[data-native-id="lblCostCash"]').text_content(),
                'confirmDisabled':await dialog.locator('[data-native-id="btnConfirm"]').is_disabled(),
                'closeRect':await dialog.locator('[data-native-id="btnClose"]').evaluate("e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,disabled:e.disabled}}"),
                'images':await dialog.locator('img[src]').evaluate_all("xs=>xs.map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth}))")}
            category_data['dialog']['viewports']=[]
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(150)
                bounds=await dialog.evaluate("e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
                category_data['dialog']['viewports'].append({'width':width,'height':height,'bounds':bounds})
                await page.screenshot(path=str(OUT/f'cosmetic-dialog-{category}-{width}x{height}.png'),full_page=True)
            await page.set_viewport_size({'width':1280,'height':800})
            assert category_data['dialog']['nativeClass']=='mxml.main.shop.ItemBuyAskFrame',category_data['dialog']
            assert category_data['dialog']['nativeBounds']['iconInsideFrame'] and not category_data['dialog']['nativeBounds']['iconOverlaps'],category_data['dialog']['nativeBounds']
            assert category_data['dialog']['quantity']['value']=='1' and category_data['dialog']['quantity']['disabled'],category_data['dialog']
            assert len(category_data['dialog']['visiblePayments'])==1,category_data['dialog']
            assert all(i['complete'] and i['width']>0 for i in category_data['dialog']['images']),category_data['dialog']
            category_data['dialog']['focusBeforeCancel']=await page.evaluate("()=>document.activeElement?.dataset?.testid||document.activeElement?.dataset?.nativeId||null")
            if category==4:await dialog.locator('[data-native-id="btnClose"]').click()
            else:await page.keyboard.press('Escape')
            await dialog.wait_for(state='detached',timeout=5000)
            category_data['dialog']['focusAfterCancel']=await page.evaluate("()=>document.activeElement?.dataset?.testid||document.activeElement?.dataset?.nativeId||null")
            report['categories'].append(category_data)
            g=await page.evaluate('()=>__bbqa.shopGuard')
            assert not any(g[key] for key in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','useCosmetic','requestApply')),g
        await page.evaluate("()=>__bbqa.outsideUI.navigate('leaderboard')")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='leaderboard'&&document.querySelector('[data-testid=rank-tab-ranked]')",timeout=45000)
        rank_report={'tabs':[],'ranked':{},'guild':{},'team':{}}
        for kind in ('ranked','guild','team'):
            tab=page.locator(f'[data-testid="rank-tab-{kind}"]');await tab.click()
            await page.wait_for_function(f"()=>__bbqa.outsideUI.controller.rankKind==='{kind}'&&!__bbqa.outsideUI.controller.loading.has('leaderboard')",timeout=45000)
            await page.wait_for_timeout(200)
            rank_report['tabs'].append(kind)
            for width,height in ((1280,800),(1024,768),(800,600)):
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(150)
                if kind=='ranked':
                    details=await page.evaluate(r'''()=>{const b=document.querySelector('.m8134-character-rank'),h=document.querySelector('.m8134-rank-header'),cells=[...h.children],tabs=[...document.querySelectorAll('.m8134-rank-tabs button')],rs=h.getBoundingClientRect();return {kind:b?.dataset.rankKind,headerWidth:rs.width,grid:getComputedStyle(h).gridTemplateColumns,cells:cells.map(c=>{const r=c.getBoundingClientRect();return {text:c.innerText,images:[...c.querySelectorAll('img')].map(i=>({src:i.currentSrc,complete:i.complete,width:i.naturalWidth})),x:r.x,width:r.width}}),tabs:tabs.map(x=>x.getAttribute('aria-label')||x.textContent.trim()),rows:document.querySelectorAll('.m8134-rank-row').length}}''')
                    rank_report['ranked'][f'{width}x{height}']=details
                    assert details['kind']=='ranked' and len(details['cells'])==4 and details['headerWidth']>0,details
                    assert len(details['tabs'])==4,details
                    assert all(cell['width']>0 and cell['images'] and all(i['complete'] and i['width']>0 for i in cell['images']) for cell in details['cells']),details
                    assert details['grid']=='70px 195px 101px 45px',details
                else:
                    details=await page.evaluate(r'''()=>{const table=document.querySelector('.m82-rank-table'),header=table?.querySelector('.m82-rank-header'),rows=[...table?.querySelectorAll('.m82-rank-entry')||[]],cells=header?[...header.children]:[];return {kind:__bbqa.outsideUI.controller.rankKind,tableWidth:table?.getBoundingClientRect().width,grid:header&&getComputedStyle(header).gridTemplateColumns,headers:cells.map(x=>x.textContent.trim()),headerRects:cells.map(x=>{const r=x.getBoundingClientRect();return {x:r.x,width:r.width}}),row:rows[0]?[...rows[0].children].map(x=>x.textContent.trim()):[],rows:rows.length,hasCoin:!!table?.querySelector('.m82-rank-entry [data-field=coin]')||cells.some(x=>/quỹ|coin/i.test(x.textContent))}}''')
                    rank_report[kind][f'{width}x{height}']=details
                    expected=7 if kind=='guild' else 6
                    assert len(details['headers'])==expected and details['tableWidth']>0,details
                    assert len(details['row']) in (0,expected),details
                    if kind=='guild':assert details['headers']==['Hạng','Guild','Chủ Guild','Thành viên','Cấp','Tổng cấp đội',''] and not details['hasCoin'],details
                await page.screenshot(path=str(OUT/f'rank-{kind}-{width}x{height}.png'),full_page=True)
        report['rank']=rank_report
        missing=[x for x in report['all_offer_icons'] if x['containerType']==7 and not x['resolved']]
        report['missing_icon_dialogs']=[]
        for item in missing:
            await page.evaluate(f"()=>{{const c={c},rows=c.catalog.cosmetics.filter(g=>g.containerType===7),idx=rows.findIndex(g=>String(g.itemId)==='{item['itemId']}');c.section='shop';c.shopType=7;c.shopSub='all';c.query='';c.page=Math.floor(idx/3);c.render()}}")
            buy=page.locator(f'[data-native-class="mxml.shop.CharAvatarGoodsFrame"][data-goods-id="{item["goodsId"]}"] [data-native-id="btnBuy"]')
            await buy.wait_for(state='visible',timeout=10000)
            entry={'itemId':item['itemId'],'goodsId':item['goodsId'],'price':item['price'],'coinType':item['coinType'],'buttonDisabled':await buy.is_disabled()}
            assert not entry['buttonDisabled'],entry
            await buy.click();dialog=page.locator('[data-testid="native-cosmetic-purchase-dialog"]');await dialog.wait_for(state='visible',timeout=12000)
            entry['nativeIcon']=await dialog.locator('[data-native-id="imgIcon"]').evaluate("e=>({missing:e.getAttribute('data-native-icon-missing'),images:e.querySelectorAll('img[src]').length})")
            entry['status']=await dialog.locator('[data-native-id="m872PurchaseStatus"]').text_content()
            entry['quantity']=await dialog.locator('[data-native-id="txtBuyNum"]').input_value()
            entry['payments']=await dialog.locator('[data-native-id^="rbtnCost"]').evaluate_all("xs=>xs.filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).length")
            entry['costLabel']=(await dialog.locator('[data-native-id="lblCostCash"]').text_content() or '').strip()
            entry['confirmDisabled']=await dialog.locator('[data-native-id="btnConfirm"]').is_disabled()
            entry['cancelFocus']=await page.evaluate("()=>document.activeElement?.dataset?.nativeId||document.activeElement?.dataset?.testid||null")
            await dialog.locator('[data-native-id="btnClose"]').click();await dialog.wait_for(state='detached',timeout=5000)
            report['missing_icon_dialogs'].append(entry)
            assert entry['nativeIcon']['missing']=='original-item-icon-unavailable' and entry['nativeIcon']['images']==0,entry
            assert entry['quantity']=='1' and entry['payments']==1 and not entry['confirmDisabled'],entry
            assert 'Thiếu biểu tượng gốc' in entry['status'] and str(item['price']) in entry['status'],entry
        report['errors']=errors;report['blocked_http']=blocked_http
        report['guards']=await page.evaluate('()=>__bbqa.shopGuard')
        if PUBLIC_ONLY:
            report['build_meta']=await page.evaluate(r'''()=>({page:location.href,build:document.querySelector('meta[name="bb-runtime-build"]')?.content||null,catalogSource:__bbqa.outsideUI.controller.shopNativeCatalog?.source||null,catalogPin:(performance.getEntriesByType('resource').find(e=>e.name.includes('m872_purchase_ui_catalog.json'))?.name||'').split('?v=')[1]||null,uiScripts:performance.getEntriesByType('resource').filter(e=>/m84_shop\.js|m872_cosmetic_shop_ui\.js|m82_leaderboard\.js/.test(e.name)).map(e=>e.name),scriptUrls:[...document.querySelectorAll('script[src]')].map(e=>e.src),importMaps:[...document.querySelectorAll('script[type="importmap"]')].map(e=>{try{return JSON.parse(e.textContent)}catch{return null}})})''')
            if os.getenv('M873_EXPECT_BUILD'):assert report['build_meta']['build']==os.getenv('M873_EXPECT_BUILD'),report['build_meta']
        (OUT/'cosmetic-native-ui.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'categories':[x['containerType'] for x in report['categories']],'errors':errors,'blocked_http':blocked_http,'guards':report['guards']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__':asyncio.run(main())
