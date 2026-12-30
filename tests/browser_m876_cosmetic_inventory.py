"""Read-only M876 cosmetic-bag parity fixture; all item rows are page-local."""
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

OUT=Path(os.getenv('M876_AUDIT_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m876\cosmetic-inventory'))
REPO=Path(__file__).resolve().parents[1]
LOCAL_UI=os.getenv('M876_LOCAL_UI')=='1'
EXPECTED_BUILD=os.getenv('M876_EXPECT_BUILD')
EXPECTED_EXTRA=int(os.getenv('M876_EXPECT_EXTRA_BUTTONS','0'))
SIZES=((1280,800),(1024,768),(800,600))

MEASURE=r'''()=>{
const cards=[...document.querySelectorAll('.m84-cosmetic-card')],rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},relative=(e,p)=>{const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {x:a.x-b.x,y:a.y-b.y,w:a.width,h:a.height}};
return {cards:cards.map(card=>{const nameNode=card.querySelector('.m84-cosmetic-name'),portrait=card.querySelector('button.m84-art-hit'),img=portrait?.querySelector('img'),bonus=card.querySelector('.m84-character-bonus'),fee=[...card.querySelectorAll('button')].find(b=>/phí duy trì/i.test(b.getAttribute('aria-label')||b.title||''));return {name:nameNode?.textContent?.trim()||'',cardTitle:card.title||'',nameTitle:nameNode?.title||'',rect:rect(card),portrait:portrait?{rect:relative(portrait,card),style:{left:portrait.style.left,top:portrait.style.top,width:portrait.style.width,height:portrait.style.height,transform:portrait.style.transform},aria:portrait.getAttribute('aria-label'),pressed:portrait.getAttribute('aria-pressed'),slot:portrait.dataset.slotNo,action:portrait.dataset.nativeAction,tabIndex:portrait.tabIndex,disabled:portrait.disabled,image:img?{alt:img.alt,src:new URL(img.currentSrc||img.src,location.href).pathname,complete:img.complete,naturalWidth:img.naturalWidth}:null}:null,extra:[...card.querySelectorAll('button[data-testid^="inventory-equip-"]')].map(b=>({testid:b.dataset.testid,text:b.textContent.trim(),disabled:b.disabled,rect:relative(b,card)})),bonus:bonus?{text:bonus.textContent.trim(),top:bonus.style.top,left:bonus.style.left,fontSize:getComputedStyle(bonus).fontSize,color:getComputedStyle(bonus).color,rect:relative(bonus,card)}:null,fee:fee?{text:fee.textContent.trim(),title:fee.title,aria:fee.getAttribute('aria-label'),disabled:fee.disabled,rect:relative(fee,card)}:null}}),empty:(()=>{const e=document.querySelector('[data-testid="inventory-cosmetic-empty"]'),b=document.querySelector('[data-testid="inventory-cosmetic-shop"]');return e||b?{text:e?.textContent?.trim()||'',style:e?{left:e.style.left,top:e.style.top}:null,rect:e?rect(e):null,shop:b?{text:b.textContent.trim(),aria:b.getAttribute('aria-label'),style:{left:b.style.left,top:b.style.top,width:b.style.width,height:b.style.height},rect:rect(b)}:null}:null})()}
}'''

async def main():
    sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
    report={'local_ui':LOCAL_UI,'build':None,'apiBeforeFixture':None,'categories':[],'errors':[],'blockedWrites':[],'guard':None}
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=urlsplit(route.request.url).path.lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):await route.abort()
            else:await route.continue_()
        async def local_html(route):
            path=urlsplit(route.request.url).path.lstrip('/')
            local=REPO/'www'/Path(path or 'index.html')
            if path in ('html5','html5/'):local=REPO/'www'/'html5'/'index.html'
            if path.startswith('html5/') and local.is_file():
                body=local.read_bytes()
                if path.endswith('/app.js'):body+=b'\nwindow.__bbqa={client,outsideUI};'
                mime='text/javascript' if path.endswith('/app.js') else 'text/html' if path.endswith('.html') or path in ('html5','html5/') else 'application/javascript' if path.endswith('.js') else 'text/css' if path.endswith('.css') else 'application/octet-stream'
                await route.fulfill(status=200,content_type=mime,headers={'Cache-Control':'no-store'},body=body);return
            await route.continue_()
        async def instrument(route):
            response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block_write(route):
            if route.request.method.upper() in {'POST','PUT','PATCH','DELETE'}:
                report['blockedWrites'].append(route.request.url.split('?',1)[0]);await route.abort()
            else:await route.continue_()
        await context.route('**/*',quiet)
        if LOCAL_UI:await context.route('**/html5/**',local_html)
        else:await context.route('**/app.js?*',instrument)
        await context.route('**/api/inventory/**',block_write)
        for pattern in ('**/api/shop/purchase','**/api/normalshop/apply','**/api/vip/claim','**/api/vip/activate','**/api/garage/convert','**/api/netzone-events/action'):
            await context.route(pattern,block_write)
        username='qa_m876_inventory_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'Disposable QA registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('inventory')")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='inventory'",timeout=45000)
        await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c&&!c.loading.has('inventoryProfile')&&!c.loading.has('normalShop')}",timeout=45000)
        report['apiBeforeFixture']=await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller,s=c.snapshot,items=s?.meta?.containers||{};return {identity:c.identity,phase:s?.phase,play:s?.play?.phase,profileItemCounts:Object.fromEntries([4,7].map(k=>[k,items[String(k)]?.items?.length||0])),catalogIds:Object.fromEntries([4,7].map(k=>[k,(c.catalog.cosmetics||[]).filter(x=>x.containerType===k).slice(0,5).map(x=>x.itemId)])),clock:c.client.lastClock?.packet?.serverTimeSeconds??null}}''')
        await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller;if(!c.client.lastClock||!Number.isFinite(c.client.lastClock.packet.serverTimeSeconds))throw Error('Native server time unavailable');const rows={4:[2801001,2801002,2801003,2801004],7:[2900001,2900002,2900005,2900006]},now=c.client.lastClock.packet.serverTimeSeconds,original=c.update.bind(c);window.__m876={freeze:true,originalUpdate:original,ids:rows};c.update=s=>{if(!window.__m876?.freeze)original(s)};for(const kind of [4,7]){const ids=rows[kind];if(ids.some(id=>!c.cosmetic(id)))throw Error(`M876 source catalog lacks supported container ${kind} fixture ID`);const meta=structuredClone(c.snapshot.meta),items=ids.map((id,i)=>({uuid:`m876-${kind}-${i}`,templateId:id,slotNo:i,count:1,lifeTime:i<2?0:i===2?now+86400:now-30,extFlag:i<2?0:4}));meta.containers={...(meta.containers||{}),[String(kind)]:{...(meta.containers?.[String(kind)]||{}),items}};meta.character={...(meta.character||{}),...(kind===4?{avatarId:ids[1]}:{decorateId:ids[1]})};window.__m876[`meta${kind}`]=meta}c.__m876RealSnapshot=c.snapshot;c.bag=4;c.page=0;c.snapshot={...c.snapshot,meta:window.__m876.meta4};c.render()}''')
        total_extra=0
        for kind in (4,7):
            category={'containerType':kind,'viewports':[]}
            for width,height in SIZES:
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(180)
                await page.evaluate("k=>{const c=__bbqa.outsideUI.controller;c.bag=k;c.page=0;c.snapshot={...c.snapshot,meta:window.__m876[`meta${k}`]};c.render()}",kind)
                await page.wait_for_function("()=>document.querySelectorAll('.m84-cosmetic-card').length===3",timeout=10000)
                await page.wait_for_function("()=>[...document.querySelectorAll('.m84-cosmetic-card img[src]')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
                page0=await page.evaluate(MEASURE);await page.screenshot(path=str(OUT/f'inventory-{kind}-permanent-{width}x{height}.png'),full_page=True)
                page0_extra=sum(len(row['extra']) for row in page0['cards']);total_extra+=page0_extra
                category['viewports'].append({'size':[width,height],'permanentAndTimed':page0})
                await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.page=1;c.render()}")
                await page.wait_for_function("()=>document.querySelectorAll('.m84-cosmetic-card').length===3",timeout=10000)
                expired=await page.evaluate(MEASURE);await page.screenshot(path=str(OUT/f'inventory-{kind}-expired-{width}x{height}.png'),full_page=True)
                category['viewports'][-1]['expired']=expired
                await page.evaluate("k=>{const c=__bbqa.outsideUI.controller,meta={...window.__m876[`meta${k}`],containers:{...window.__m876[`meta${k}`].containers,[String(k)]:{items:[]}}};c.page=0;c.snapshot={...c.snapshot,meta};c.render()}",kind)
                await page.wait_for_function("()=>!!document.querySelector('[data-testid=inventory-cosmetic-empty]')&&!!document.querySelector('[data-testid=inventory-cosmetic-shop]')",timeout=10000)
                empty=await page.evaluate(MEASURE);await page.screenshot(path=str(OUT/f'inventory-{kind}-empty-{width}x{height}.png'),full_page=True)
                category['viewports'][-1]['empty']=empty
            report['categories'].append(category)
            await page.evaluate("k=>{const c=__bbqa.outsideUI.controller;c.page=0;c.snapshot={...c.snapshot,meta:window.__m876[`meta${k}`]};c.render()}",kind)
        await page.evaluate(r'''()=>{const c=__bbqa.outsideUI.controller;window.__m876.calls=[];window.__m876.originalUseCosmeticItem=c.useCosmeticItem.bind(c);c.useCosmeticItem=(container,item,context)=>window.__m876.calls.push({container,slotNo:item?.slotNo,uuid:item?.uuid,epoch:context?.epoch,generation:context?.generation});c.bag=4;c.page=0;c.snapshot={...c.snapshot,meta:window.__m876.meta4};c.render()}''')
        await page.get_by_test_id('bag-item-2801001').wait_for(state='visible',timeout=10000)
        await page.get_by_test_id('bag-item-2801001').click()
        mouse_calls=await page.evaluate('()=>window.__m876.calls.slice()')
        await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.bag=7;c.page=0;c.snapshot={...c.snapshot,meta:window.__m876.meta7};c.render()}")
        keyboard=page.get_by_test_id('bag-item-2900001');await keyboard.wait_for(state='visible',timeout=10000);await keyboard.focus();await page.keyboard.press('Enter')
        report['callbackChecks']={'mouse':mouse_calls,'afterKeyboard':await page.evaluate('()=>window.__m876.calls.slice()')}
        await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.useCosmeticItem=window.__m876.originalUseCosmeticItem;c.snapshot={...c.snapshot,meta:window.__m876.meta7};c.render()}")
        report['totalExtraButtons']=total_extra
        report['guard']=await page.evaluate("()=>__bbqa.shopGuard")
        report['build']=await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
        if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,f'Expected {EXPECTED_BUILD}, got {report["build"]}'
        (OUT/'cosmetic-inventory.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        assert not report['errors'],report['errors']
        assert not report['blockedWrites'],report['blockedWrites']
        assert report['guard']['useCosmetic']==0,report['guard']
        assert total_extra==EXPECTED_EXTRA,f'Expected {EXPECTED_EXTRA} extra green equip buttons, observed {total_extra}; see {OUT / "cosmetic-inventory.json"}'
        calls=report['callbackChecks']['afterKeyboard']
        assert len(report['callbackChecks']['mouse'])==1 and len(calls)==2,calls
        assert calls[0]['container']==4 and calls[0]['slotNo']==0 and calls[0]['uuid']=='m876-4-0',calls
        assert calls[1]['container']==7 and calls[1]['slotNo']==0 and calls[1]['uuid']=='m876-7-0',calls
        for category in report['categories']:
            for viewport in category['viewports']:
                rows=viewport['permanentAndTimed']['cards']
                assert len(rows)==3,viewport
                for row in rows:
                    assert row['name'] and row['portrait'] and row['portrait']['action']=='inventory-equip' and row['portrait']['tabIndex']==0 and row['portrait']['image']['complete'] and row['portrait']['image']['naturalWidth']>0,viewport
                    assert row['portrait']['style']=={'left':'14px','top':'45px','width':'180px','height':'240px','transform':'scale(0.8)'},viewport
                    assert row['cardTitle']==row['name'] or row['nameTitle']==row['name'],viewport
                    assert not row['extra'],viewport
                assert rows[1]['portrait']['pressed']=='true' and rows[0]['portrait']['pressed']=='false',viewport
                assert not rows[0]['portrait']['disabled'] and rows[1]['portrait']['disabled'] and rows[2]['portrait']['disabled'],viewport
                assert rows[2]['fee'] and rows[2]['fee']['disabled'],viewport
                expired=viewport['expired']['cards'][0]
                assert expired['portrait']['disabled'] and expired['fee'] and expired['fee']['disabled'],viewport
                assert not expired['extra'],viewport
                if category['containerType']==4:
                    assert rows[1]['bonus'] and rows[1]['bonus']['top']=='237px' and rows[1]['bonus']['fontSize']=='11px' and rows[1]['bonus']['color']=='rgb(255, 183, 149)',viewport
                empty=viewport['empty']['empty']
                assert empty and empty['text']==('Chưa có thời trang trong túi.' if category['containerType']==4 else 'Chưa có trang trí trong túi.'),viewport
                assert empty['shop'] and empty['shop']['text']=='Vào Shop' and empty['shop']['aria']==('Chọn thời trang trong Shop' if category['containerType']==4 else 'Chọn trang trí trong Shop'),viewport
        await browser.close()
    print(json.dumps({'build':report['build'],'local_ui':LOCAL_UI,'extra_buttons':total_extra,'blocked_writes':report['blockedWrites'],'errors':report['errors'],'output':str(OUT)},ensure_ascii=False))

if __name__=='__main__':asyncio.run(main())
