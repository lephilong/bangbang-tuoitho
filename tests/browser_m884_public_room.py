"""Real two-account StationFrame flow; refuses production or foreign staging."""
import asyncio
import json
import os
from pathlib import Path
import secrets
import time
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

BASE=os.getenv('BB_TEST_URL','https://bangbang.goltong.io.vn').rstrip('/')
OUT=Path(os.getenv('M882_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m884\room-public'))
BUILD='bb-dark-native-commerce-m884-20261231'
QUIET="()=>__bbqa.client.state.phase==='ready'&&!__bbqa.client.state.play.busy&&__bbqa.outsideUI.ready"
VISIBLE_IMAGES="()=>[...document.querySelectorAll('[data-testid=pve-finder] img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)"


async def main():
    parsed=urlsplit(BASE)
    assert BASE=='https://bangbang.goltong.io.vn','Refusing an unexpected public host'
    OUT.mkdir(parents=True,exist_ok=True)
    report={'build':BUILD,'steps':[],'viewports':[],'errors':[],'uiOverrides':[],'scenes':[]}
    pages=[];contexts=[]
    async with async_playwright() as driver:
        browser=await driver.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
        try:
            for index in range(1):
                context=await browser.new_context(viewport={'width':1280,'height':800});contexts.append(context)
                health=await (await context.request.get(BASE+'/health')).json()
                assert not health.get('instance','').startswith(('m882-stage-','m883-stage-')),'Expected production, not staging'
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
            owner=pages[0]
            before=await (await contexts[0].request.get(BASE+'/api/team-pve/status')).json()
            await owner.evaluate("""()=>{const c=__bbqa.client,send=c.roomCommand.bind(c);window.__publicRoomWrites=[];c.roomCommand=(action,...args)=>{if(!['status','list','directory','subscribe','create','leave'].includes(action))throw Error('Refusing match/account mutation in empty-room production review');__publicRoomWrites.push(action);return send(action,...args);};}""")
            await owner.evaluate("()=>__bbqa.outsideUI.navigate('pve')")
            await owner.get_by_test_id('pve-team-info-open').click(timeout=30000)
            await owner.locator('[data-testid=pve-finder] [data-native-id=btnCreate]').click(timeout=30000)
            await owner.get_by_test_id('pve-coop-native').wait_for(timeout=30000)
            await owner.wait_for_function("()=>[...document.querySelectorAll('[data-coop-art]')].length===8&&[...document.querySelectorAll('[data-coop-art]')].every(i=>!!i.getAttribute('src')&&i.complete&&i.naturalWidth>0)",timeout=45000)
            for w,h in [(1280,800),(1024,768),(800,600)]:
                await owner.set_viewport_size({'width':w,'height':h})
                await owner.wait_for_function("()=>[...document.querySelectorAll('[data-screen=room] img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)",timeout=45000)
                measure=await owner.evaluate("""()=>{const e=document.querySelector('[data-testid=pve-coop-native]'),r=e.getBoundingClientRect();return {nativeTips:!!e.querySelector('[data-native-class="mxml.gameroom.RoomTipsFrame"]'),nativeGuild:!!e.querySelector('[data-native-class="mxml.clan.CorpsSkillShortCutFrame"]'),kind:__bbqa.client.state.multiplayer.room.kind,humans:__bbqa.client.state.multiplayer.room.human_count,startDisabled:document.querySelector('[data-testid=m8-start]').disabled,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth};}""")
                assert measure['nativeTips'] and measure['nativeGuild'] and measure['kind']=='team_pve' and measure['humans']==1 and measure['startDisabled'] and measure['inside'] and measure['scrollWidth']<=w+1,measure
                report['viewports'].append({'size':[w,h],**measure})
                await owner.screenshot(path=str(OUT/f'coop-public-{w}x{h}.png'),full_page=True)
            await owner.evaluate('()=>__bbqa.client.leaveRoom()')
            after=await (await contexts[0].request.get(BASE+'/api/team-pve/status')).json()
            assert all(before[k]==after[k] for k in ['accountId','used','clears','remaining','pendingDelivery'])
            report['noEntryOrRewardConsumed']=True
            report['roomWrites']=await owner.evaluate('()=>__publicRoomWrites')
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
