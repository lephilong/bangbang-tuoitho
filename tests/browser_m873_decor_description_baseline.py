"""Capture live category-7 native description clipping before M873 UI changes."""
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
from browser_dark_shop_native import AFTER, BASE, GUARD, HTML5, changed_paths

OUT = Path(os.getenv('M873_BASELINE_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m873\description-baseline'))
PUBLIC_ONLY = os.getenv('M873_PUBLIC_ONLY') == '1'
EXPECT_NO_CLIPPING = os.getenv('EXPECT_NO_CLIPPING', os.getenv('M873_EXPECT_NO_CLIPPING', '0')) == '1'
EXPECTED_BUILD = os.getenv('M873_EXPECT_BUILD')

MEASURE = r'''()=>{const c=__bbqa.outsideUI.controller,host=document.querySelector('[data-section="shop"]'),cards=[...document.querySelectorAll('[data-native-class="mxml.shop.CharAvatarGoodsFrame"]')],rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}},rows=cards.map(card=>{const el=card.querySelector('[data-native-id="lblDesc"]'),style=el&&getComputedStyle(el),range=document.createRange();if(el)range.selectNodeContents(el);const textRects=el?[...range.getClientRects()].map(r=>({left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height})):[],box=rect(el),extent=textRects.length?{left:Math.min(...textRects.map(r=>r.left)),top:Math.min(...textRects.map(r=>r.top)),right:Math.max(...textRects.map(r=>r.right)),bottom:Math.max(...textRects.map(r=>r.bottom))}:null,icon=card.querySelector('[data-native-id="imgCharAvatar"]'),buy=card.querySelector('[data-native-id="btnBuy"]'),tryButton=card.querySelector('[data-native-id="btnTry"]'),description=c.catalog.cosmetics.find(x=>String(x.itemId)===card.dataset.itemId)?.description||'';return {goodsId:card.dataset.goodsId,itemId:card.dataset.itemId,name:card.querySelector('[data-native-id="lblName"]')?.textContent?.trim()||'',text:el?.textContent?.trim()||'',description,descHidden:!!el&&(el.hidden||style.display==='none'||style.visibility==='hidden'),bounds:box,textRects,extent,exceedsLabel:!!(box&&extent&&(extent.left<box.left-.5||extent.right>box.right+.5||extent.top<box.top-.5||extent.bottom>box.bottom+.5)),layout:el?{color:style.color,font:style.font,fontSize:style.fontSize,lineHeight:style.lineHeight,whiteSpace:style.whiteSpace,overflow:style.overflow,textOverflow:style.textOverflow,textAlign:style.textAlign,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight}:null,iconPresent:!!icon,namePresent:!!card.querySelector('[data-native-id="lblName"]')?.textContent?.trim(),buyPresent:!!buy,tryPresent:!!tryButton,card:rect(card),images:[...card.querySelectorAll('img[src]')].map(i=>({src:i.currentSrc,loaded:i.complete&&i.naturalWidth>0}))}});return {host:rect(host),rows}}'''

async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    paths=[] if PUBLIC_ONLY else changed_paths()
    if not PUBLIC_ONLY and not paths:raise RuntimeError('No local M873 UI override files found.')
    errors=[]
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
                if local.is_file():
                    await route.fulfill(status=200,content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',headers={'Cache-Control':'no-store'},body=local.read_bytes());return
            await route.continue_()
        await context.route('**/*',quiet)
        if not PUBLIC_ONLY:await context.route('**/html5/**',local_html)
        await context.route('**/app.js?*',instrument)
        username='qa_m873_clip_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        await page.evaluate("()=>__bbqa.outsideUI.navigate('shop')")
        await page.wait_for_function("()=>__bbqa.outsideUI.controller?.host?.querySelector('[data-section=shop]')",timeout=45000)
        await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.shopType=7;c.shopSub='all';c.page=0;c.query='';c.render();c.loadSection()}")
        await page.wait_for_function("()=>!!__bbqa.outsideUI.controller.shopNativeCatalog&&document.querySelectorAll('[data-native-class=\"mxml.shop.CharAvatarGoodsFrame\"]').length>0",timeout=45000)
        await page.wait_for_function("()=>[...document.querySelectorAll('[data-native-class=\"mxml.shop.CharAvatarGoodsFrame\"] img[src]')].every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
        report={'url':BASE+'/html5/','build':await page.locator('meta[name="bb-runtime-build"]').get_attribute('content'),'expected_build':EXPECTED_BUILD,'category':7,'public_only':PUBLIC_ONLY,'expect_no_clipping':EXPECT_NO_CLIPPING,'overrides':paths,'viewports':[],'errors':errors,'guards':None}
        if EXPECTED_BUILD:assert report['build']==EXPECTED_BUILD,report
        for width,height in ((1280,800),(1024,768),(800,600)):
            await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(200)
            measurement=await page.evaluate(MEASURE)
            report['viewports'].append({'width':width,'height':height,'measure':measurement})
            await page.screenshot(path=str(OUT/f'decor-description-{width}x{height}.png'),full_page=True)
            if EXPECT_NO_CLIPPING or not PUBLIC_ONLY:
                assert all(r['descHidden'] and r['description'] and r['namePresent'] and r['iconPresent'] and r['buyPresent'] and r['tryPresent'] for r in measurement['rows']),measurement
                assert not any(r['exceedsLabel'] for r in measurement['rows']),measurement
        report['guards']=await page.evaluate('()=>__bbqa.shopGuard')
        assert report['guards'] and not any(report['guards'][k] for k in ('applyShop','transactionApply','nativePurchase','purchaseCosmetic','useCosmetic','requestApply')),report['guards']
        assert not errors,errors
        (OUT/'decor-description-baseline.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'build':report['build'],'sizes':[(x['width'],x['height'],[r['exceedsLabel'] for r in x['measure']['rows']]) for x in report['viewports']],'errors':errors,'guards':report['guards']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__':asyncio.run(main())
