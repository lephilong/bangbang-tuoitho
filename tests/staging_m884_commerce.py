"""Real two-account StationFrame flow; refuses production or foreign staging."""
import asyncio
import json
import os
from pathlib import Path
import secrets
import time
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:13380').rstrip('/')
OUT=Path(os.getenv('M884_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m884\commerce-stage'))
BUILD='bb-dark-native-commerce-m884-20261231'
QUIET="()=>__bbqa.client.state.phase==='ready'&&!__bbqa.client.state.play.busy&&__bbqa.outsideUI.ready"
VISIBLE_IMAGES="()=>[...document.querySelectorAll('[data-testid=pve-finder] img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)"


async def main():
    parsed=urlsplit(BASE)
    assert parsed.scheme=='http' and parsed.hostname=='127.0.0.1' and parsed.port==13380,'Refusing non-isolated target'
    OUT.mkdir(parents=True,exist_ok=True)
    report={'build':BUILD,'steps':[],'viewports':[],'errors':[],'uiOverrides':[],'scenes':[]}
    pages=[];contexts=[]
    async with async_playwright() as driver:
        browser=await driver.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        try:
            for index in range(1):
                context=await browser.new_context(viewport={'width':1280,'height':800});contexts.append(context)
                health=await (await context.request.get(BASE+'/health')).json()
                assert health.get('instance','').startswith('m884-stage-'),'Wrong staging identity'
                async def route(r):
                    req=r.request;path=urlsplit(req.url).path.lower()
                    if req.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.m4a','.aac','.opus','.mp4','.webm')):
                        await r.abort();return
                    if path.endswith('/app.js'):
                        response=await r.fetch();body=await response.text()
                        await r.fulfill(response=response,body=body+'\nwindow.__bbqa={client,outsideUI,battleAssets};battleAssets.loadAudio=async()=>null;battleAssets.prepareNativeHitSound=async()=>null;');return
                    await r.continue_()
                await context.route('**/*',route)
                name=f'q882_{int(time.time())}_{index}_{secrets.token_hex(2)}';password=secrets.token_urlsafe(20)
                registration=await context.request.post(BASE+'/api/register',data={'username':name,'password':password,'confirmPassword':password})
                assert registration.status==200 and (await registration.json()).get('success')
                page=await context.new_page();pages.append(page)
                page.on('pageerror',lambda e:report['errors'].append(str(e)[:500]))
                await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
                await page.wait_for_function(QUIET,timeout=120000)
                await page.evaluate('()=>__bbqa.client.ensureRoomSupport()')
                await page.wait_for_function(QUIET,timeout=45000)
                assert await page.locator('meta[name=bb-runtime-build]').get_attribute('content')==BUILD
                await page.evaluate("""()=>{window.__m882LoadTrace=[];const c=__bbqa.client,send=c.gate.send.bind(c.gate);c.gate.send=frame=>{const id=new DataView(frame.buffer,frame.byteOffset,frame.byteLength).getUint16(2,true);if([605,552].includes(id))__m882LoadTrace.push({sent:id,time:Date.now()});return send(frame);};const receive=c.receive.bind(c);c.receive=(p,...args)=>{if(['roomLoaded','battleStart','sceneEntered','sceneMe','sceneOthers','systemError'].includes(p.type))__m882LoadTrace.push({received:p.msgId,type:p.type,loaded:p.loaded,time:Date.now()});return receive(p,...args);};}""")
                print(json.dumps({'readyAccount':index}),flush=True)
            page=pages[0]
            async def capture(name,component):
                for w,h in [(1280,800),(1024,768),(800,600)]:
                    await page.set_viewport_size({'width':w,'height':h})
                    await page.wait_for_function("()=>[...document.querySelectorAll('.m884-original-dialog img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)",timeout=45000)
                    measure=await page.locator('.m884-original-dialog [role=dialog]').evaluate("e=>{const r=e.getBoundingClientRect();return{component:e.dataset.nativeClass,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,inputs:[...e.querySelectorAll('input')].map(n=>({id:n.dataset.nativeId,value:n.value,readOnly:n.readOnly,disabled:n.disabled})),placeholder:!![...e.querySelectorAll('input')].find(n=>n.value==='400 / 1200')}}")
                    report['viewports'].append({'screen':name,'size':[w,h],**measure})
                    assert measure['component']==component and measure['inside'] and measure['scrollWidth']<=w+1 and not measure['placeholder'],measure
                    await page.screenshot(path=str(OUT/f'{name}-{w}x{h}.png'),full_page=True)
                await page.set_viewport_size({'width':1280,'height':800})
            await page.evaluate("()=>__bbqa.outsideUI.navigate('guild')")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.section==='guild'&&__bbqa.outsideUI.controller.canMutate()&&!__bbqa.outsideUI.controller.loading.size",timeout=45000)
            await page.evaluate("async()=>{const c=__bbqa.outsideUI.controller,card=c.catalog.guildItems['2600007'];await c.client.guildPurchase(card,{coinType:2,count:1});}")
            await page.wait_for_function(QUIET,timeout=30000)
            suffix=str(int(time.time()))[-7:]
            await page.evaluate("arg=>__bbqa.client.guildAction('create',{name:'Q884'+arg,teamName:'T884'+arg})",suffix)
            await page.wait_for_function("()=>!!__bbqa.client.state.account?.guild&&!__bbqa.client.state.play.busy",timeout=30000)
            await page.get_by_test_id('guild-native-donate').click(timeout=30000)
            await page.get_by_test_id('guild-donation-native').wait_for(timeout=15000)
            await capture('guild-donation','mxml.clan.CorpsDonateFrame')
            amount=page.get_by_label('Số điểm cống hiến',exact=True)
            await amount.fill('11')
            assert await page.get_by_test_id('account-confirm').is_disabled()
            await amount.fill('10')
            await page.locator('[data-native-id=frmCurrency] [data-native-id=rbtnCostGold]').click()
            before=await page.evaluate("()=>({silver:__bbqa.client.state.meta.character.currency.golden,limits:__bbqa.client.state.account.limits[12]||0})")
            await page.get_by_test_id('account-confirm').click()
            await page.wait_for_function("()=>!__bbqa.outsideUI.controller.pending&&!__bbqa.outsideUI.controller.confirmation&&!__bbqa.client.state.play.busy",timeout=30000)
            after=await page.evaluate("()=>({silver:__bbqa.client.state.meta.character.currency.golden,limits:__bbqa.client.state.account.limits[12]||0})")
            assert before['silver']-after['silver']==100 and after['limits']-before['limits']==10,(before,after)
            report['steps'].append({'step':'real_guild_donation_acknowledged','silverSpent':100,'pointsAdded':10,'invalidMultipleBlocked':True})
            await page.evaluate("()=>{const ui=__bbqa.outsideUI;ui.eventsTab='mystery';return ui.navigate('events')}")
            await page.wait_for_function("()=>{const c=__bbqa.outsideUI.controller;return c?.mode==='mystery'&&!!c.data?.mystery&&!c.loading&&!c.busy&&!c.pending}",timeout=30000)
            offer=await page.evaluate("()=>{const c=__bbqa.outsideUI.controller,o=c.data.mystery.slots.find(o=>!o.bought&&o.left>0&&o.price<=c.data.currency[0]);if(!o)throw Error('No affordable test offer');window.__m884Receipts=[];const request=c.request.bind(c);c.request=async(path,options)=>{const data=await request(path,options);if(path==='action')__m884Receipts.push({receipt:data.receipt,currency:data.status?.currency});return data;};return{...o,period:c.data.mystery.period,balance:c.data.currency[0]};}")
            await page.get_by_test_id('meta-mystery-buy-'+str(offer['slot'])).click()
            await page.get_by_test_id('meta-mystery-confirm-native').wait_for(timeout=10000)
            await capture('mystery-purchase','mxml.store.StoreItemBuyAskFrame')
            assert await page.get_by_test_id('meta-mystery-quantity').input_value()=='1'
            assert await page.get_by_test_id('meta-mystery-quantity').get_attribute('readonly') is not None
            await page.get_by_test_id('meta-confirm').click()
            await page.wait_for_function("()=>__m884Receipts.length===1&&!__bbqa.outsideUI.controller.busy&&!__bbqa.outsideUI.controller.pending",timeout=30000)
            receipt=await page.evaluate("()=>__m884Receipts[0]")
            assert offer['balance']-receipt['currency'][0]==offer['price'],receipt
            assert any(r.get('id')==offer['item'] and r.get('quantity')==offer['count'] for r in receipt['receipt']['rewards']),receipt
            report['steps'].append({'step':'real_mystery_purchase_acknowledged','price':offer['price'],'quantity':offer['count'],'receiptMatches':True,'requests':1})
            assert not report['errors'],report['errors']
        except Exception as error:
            report['failure']=str(error)[:1800]
            for i,page in enumerate(pages):
                try:
                    await page.screenshot(path=str(OUT/f'failure-{i}.png'),full_page=True)
                    report.setdefault('failureStates',[]).append(await page.evaluate("()=>({phase:__bbqa.client.state.phase,playPhase:__bbqa.client.state.play.phase,busy:__bbqa.client.state.play.busy,error:__bbqa.client.state.play.error,controller:__bbqa.outsideUI.controller?.constructor.name,finder:!!__bbqa.outsideUI.controller?.teamFinder,notice:__bbqa.outsideUI.controller?.notice,stage:__bbqa.outsideUI.dialogStage,render:__bbqa.client.state.play.render,load:__bbqa.client.state.flow?.load,trace:__m882LoadTrace.slice(-30)})"))
                except Exception:pass
        finally:
            for page in reversed(pages):
                try:
                    await page.evaluate("async()=>{const c=__bbqa.client;if(['room','selecting','loading','scene'].includes(c.state.play.phase))await c.leaveRoom();}")
                except Exception:pass
            for context in contexts:await context.close()
            await browser.close()
            (OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'build':BUILD,'viewports':len(report['viewports']),'steps':report['steps'],'sceneCount':len(report['scenes']),'errors':report['errors'],'waitingRoom':report.get('waitingRoom'),'failure':report.get('failure'),'output':str(OUT)},ensure_ascii=False))
    if report.get('failure'):raise SystemExit(1)


if __name__=='__main__':asyncio.run(main())
