"""Read-only inventory of accessible M873 web-game surfaces at three viewports."""
import asyncio
import json
import os
import secrets
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE, GUARD

OUT=Path(os.getenv('M873_AUDIT_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m873\surface-audit'))
SIZES=((1280,800),(1024,768),(800,600))
SURFACES=[
 ('lobby',None),('hall',None),('pve',None),('garage',None),('crystals',None),('companions',None),
 ('shop',None),('inventory',None),('profile',None),('military',None),('leaderboard',None),('guild',None),
 ('mailbox',None),('quests',None),('friends',None),('worldboss',None),('guildwar',None),
 ('events','giftcode'),('events','vip'),('events','vip_privileges'),('events','wheel'),('events','growth'),
 ('events','activities'),('events','firepower'),('events','happy'),('events','fireball'),
 ('events','team_ladder'),('events','team_cup'),('events','roulette14'),('events','cloud'),
 ('events','event_tools'),('events','returning'),('events','online_peak'),('events','online_rewards'),('events','pvp_drop'),
 ('events','bonfire'),('events','mystery'),('events','signin'),('events','conversions'),('events','finance'),
]

MEASURE=r'''()=>{const ui=__bbqa.outsideUI,host=document.querySelector('.m8-content:not([hidden])')||document.querySelector('[data-screen]'),visible=e=>{if(!e||e.hidden)return false;for(let n=e;n&&n!==document.body;n=n.parentElement){if(n.hidden)return false;const q=getComputedStyle(n);if(q.display==='none'||q.visibility==='hidden')return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},rect=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},nodes=[...document.querySelectorAll('body *')],clips=[];for(const e of nodes){if(!visible(e)||e.children.length>3||!e.childNodes.length)continue;const direct=[...e.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());if(!direct.length)continue;const range=document.createRange();for(const n of direct)range.selectNodeContents(n);const boxes=[...range.getClientRects()];if(!boxes.length)continue;const extent={l:Math.min(...boxes.map(r=>r.left)),t:Math.min(...boxes.map(r=>r.top)),r:Math.max(...boxes.map(r=>r.right)),b:Math.max(...boxes.map(r=>r.bottom))};let clip=e,owner=null;while(clip&&clip!==document.body){const s=getComputedStyle(clip);if(/hidden|clip|scroll|auto/.test(s.overflowX+s.overflowY)){owner=clip;break}clip=clip.parentElement}if(owner){const b=rect(owner),s=getComputedStyle(owner);if(extent.l<b.l-.75||extent.r>b.r+.75||extent.t<b.t-.75||extent.b>b.b+.75)clips.push({tag:e.tagName,id:e.id||null,testid:e.dataset.testid||null,nativeId:e.dataset.nativeId||null,text:e.textContent.trim().slice(0,160),extent,clip:{tag:owner.tagName,id:owner.id||null,nativeId:owner.dataset.nativeId||null,overflowX:s.overflowX,overflowY:s.overflowY,scrollWidth:owner.scrollWidth,clientWidth:owner.clientWidth,scrollHeight:owner.scrollHeight,clientHeight:owner.clientHeight,bounds:b}})}}const controls=[...document.querySelectorAll('button,input,select,textarea,[role=button]')],badControls=controls.filter(e=>{if(e.hidden||e.getClientRects().length===0)return false;for(let n=e;n&&n!==document.body;n=n.parentElement){if(n.hidden)return false;const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden')return false}const r=e.getBoundingClientRect();return !r.width||!r.height}),offscreen=controls.filter(visible).map(e=>({e,r:rect(e)})).filter(x=>x.r.r<0||x.r.b<0||x.r.l>innerWidth||x.r.t>innerHeight).map(x=>({testid:x.e.dataset.testid||null,nativeId:x.e.dataset.nativeId||null,text:x.e.innerText?.trim().slice(0,80)||'',rect:x.r}));const imgs=[...document.querySelectorAll('img[src]')].filter(visible).map(i=>({src:i.currentSrc||i.src,complete:i.complete,width:i.naturalWidth,height:i.naturalHeight}));return {screen:ui.screen,eventsTab:ui.eventsTab||null,controller:ui.controller?.constructor?.name||null,host:host?rect(host):null,bodyScroll:{w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight},visibleImages:imgs.length,brokenImages:imgs.filter(i=>i.complete&&!i.width),unloadedImages:imgs.filter(i=>!i.complete),visibleControls:controls.filter(visible).length,zeroSizeControls:badControls.map(e=>({testid:e.dataset.testid||null,nativeId:e.dataset.nativeId||null,text:e.innerText?.trim().slice(0,80)||''})),offscreenControls:offscreen,clippedText:clips.slice(0,30),clippedTextCount:clips.length}}'''

async def main():
    sys.stdout.reconfigure(encoding='utf-8');OUT.mkdir(parents=True,exist_ok=True)
    report={'build':None,'surfaces':[],'errors':[],'blocked_mutations':[],'guard':None}
    async with async_playwright() as p:
        browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        context=await browser.new_context(viewport={'width':1280,'height':800})
        async def quiet(route):
            path=route.request.url.split('?',1)[0].lower()
            if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.flac','.opus','.mp4','.webm')):await route.abort()
            else:await route.continue_()
        async def instrument(route):
            response=await route.fetch();await route.fulfill(response=response,body=(await response.text())+'\nwindow.__bbqa={client,outsideUI};')
        async def block(route):
            report['blocked_mutations'].append({'method':route.request.method,'url':route.request.url.split('?',1)[0]});await route.abort()
        await context.route('**/*',quiet);await context.route('**/app.js?*',instrument)
        for pattern in ('**/api/garage/convert','**/api/netzone-events/action','**/api/shop/purchase','**/api/normalshop/apply'):
            await context.route(pattern,block)
        username='qa_m873_audit_'+str(int(time.time()))+secrets.token_hex(2);password=secrets.token_urlsafe(20)
        response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
        assert response.status==200 and (await response.json()).get('success'),'QA account registration failed'
        page=await context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
        await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120000)
        await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=60000)
        await page.evaluate(GUARD)
        for index,(screen,tab) in enumerate(SURFACES):
            if screen=='events':
                await page.evaluate(f"async()=>{{__bbqa.outsideUI.eventsTab='{tab}';await __bbqa.outsideUI.navigate('events',true)}}")
            else:
                await page.evaluate(f"async()=>await __bbqa.outsideUI.navigate('{screen}')")
            await page.wait_for_function(f"()=>__bbqa.outsideUI.screen==='{screen}'",timeout=30000)
            await page.wait_for_timeout(500)
            surface={'screen':screen,'tab':tab,'viewports':[]}
            for width,height in SIZES:
                await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(120)
                data=await page.evaluate(MEASURE)
                surface['viewports'].append({'width':width,'height':height,'measure':data})
                key=tab or screen
                await page.screenshot(path=str(OUT/f'{index:02d}-{key}-{width}x{height}.png'),full_page=True)
            report['surfaces'].append(surface)
        report['build']=await page.evaluate("()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
        report['guard']=await page.evaluate('()=>__bbqa.shopGuard')
        (OUT/'surface-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'build':report['build'],'surfaces':len(report['surfaces']),'errors':report['errors'],'blocked_mutations':report['blocked_mutations'],'guard':report['guard']},ensure_ascii=False))
        await browser.close()

if __name__=='__main__':asyncio.run(main())
