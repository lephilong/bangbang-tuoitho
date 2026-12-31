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
OUT=Path(os.getenv('M882_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m883\finder-stage'))
BUILD='bb-dark-coop-room-m883a-20261231'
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
            for index in range(2):
                context=await browser.new_context(viewport={'width':1280,'height':800});contexts.append(context)
                health=await (await context.request.get(BASE+'/health')).json()
                assert health.get('instance','').startswith('m883-stage-'),'Wrong staging identity'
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
            owner,guest=pages
            await owner.evaluate("()=>__bbqa.client.createRoom({kind:'team_pve',password:'M882passA'})")
            code=await owner.evaluate('()=>__bbqa.client.state.multiplayer.room.code')
            await owner.get_by_test_id('pve-coop-native').wait_for(timeout=30000)
            await owner.wait_for_function("()=>[...document.querySelectorAll('[data-coop-art]')].length===8&&[...document.querySelectorAll('[data-coop-art]')].every(i=>!!i.getAttribute('src')&&i.complete&&i.naturalWidth>0)",timeout=45000)
            await owner.wait_for_function("()=>document.querySelector('[data-testid=pve-coop-entries]')?.textContent==='Lượt còn: 3/3'",timeout=30000)
            for w,h in [(1280,800),(1024,768),(800,600)]:
                await owner.set_viewport_size({'width':w,'height':h})
                await owner.wait_for_function("()=>[...document.querySelectorAll('[data-screen=room] img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)",timeout=45000)
                measure=await owner.evaluate("""()=>{const ui=__bbqa.outsideUI,e=document.querySelector('[data-testid=pve-coop-native]'),r=e.getBoundingClientRect(),n=document.querySelector('[data-native-class="mxml.gameroom.RoomTipsFrame"]'),g=document.querySelector('[data-native-class="mxml.clan.CorpsSkillShortCutFrame"]');return {nativeTips:!!n,nativeGuild:!!g,customBrief:!!document.querySelector('.m826-coop-brief'),closed:!!e.querySelector('[data-native-state=close]'),tipsVisible:[...n.querySelectorAll('button')].filter(b=>!b.hidden).length,entries:e.querySelector('[data-testid=pve-coop-entries]').textContent,roomType:ui.state.play.room.roomType,roomKind:ui.state.multiplayer.room.kind,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,roles:{passwordDisabled:document.querySelector('[data-testid=room-password]').disabled,startDisabled:document.querySelector('[data-testid=m8-start]').disabled}};}""")
                report.setdefault('waitingViewports',[]).append({'size':[w,h],**measure})
                assert measure['nativeTips'] and measure['nativeGuild'] and measure['closed'] and not measure['customBrief'],measure
                assert measure['tipsVisible']==1 and measure['roomKind']=='team_pve' and measure['inside'] and measure['scrollWidth']<=w+1,measure
                assert not measure['roles']['passwordDisabled'] and measure['roles']['startDisabled'],measure
                await owner.screenshot(path=str(OUT/f'waiting-owner-{w}x{h}.png'),full_page=True)
            await owner.set_viewport_size({'width':1280,'height':800})

            await guest.evaluate("async()=>await __bbqa.outsideUI.navigate('pve')")
            await guest.get_by_test_id('pve-team-info-open').wait_for(timeout=30000)
            await guest.get_by_test_id('pve-team-info-open').click()
            await guest.get_by_test_id('pve-finder').wait_for(timeout=30000)
            await guest.wait_for_function("code=>!!__bbqa.outsideUI.controller.teamFinder?.directory?.rows.some(r=>r.code===code)",arg=code,timeout=30000)
            report['steps'].append({'step':'real_locked_room_listed','roomTypeKept':await guest.evaluate('()=>__bbqa.outsideUI.controller.teamFinder.directory.rows[0].room_type')})
            for w,h in [(1280,800),(1024,768),(800,600)]:
                await guest.set_viewport_size({'width':w,'height':h})
                await guest.wait_for_function(QUIET,timeout=30000)
                await guest.wait_for_function(VISIBLE_IMAGES,timeout=30000)
                measure=await guest.evaluate("""()=>{const e=document.querySelector('[data-testid=pve-finder]'),r=e.getBoundingClientRect(),row=e.querySelector('.m882-finder-row'),id=row?.querySelector('[data-native-id=lblRoomId]');return {frame:{x:r.x,y:r.y,w:r.width,h:r.height},inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,rowCount:e.querySelectorAll('.m882-finder-row').length,codeFits:!id||id.scrollWidth<=id.clientWidth+1,sourceComponent:e.dataset.nativeClass,lockVisible:!!row&&!row.querySelector('[data-native-id=imgLock]').hidden,busy:!!__bbqa.client.state.play.busy};}""")
                report['viewports'].append({'size':[w,h],**measure})
                await guest.screenshot(path=str(OUT/f'finder-{w}x{h}.png'),full_page=True)
                assert measure['inside'] and measure['scrollWidth']<=w+1 and measure['lockVisible'],measure
                assert measure['sourceComponent']=='mxml.instance.StationFrame' and measure['codeFits'],measure
            report['steps'].append({'step':'three_viewports_pass'})
            print(json.dumps({'finderScreens':3}),flush=True)
            await guest.set_viewport_size({'width':1280,'height':800})
            await guest.locator(f'[data-room-code="{code}"] button:visible').first.click()
            dialog=guest.get_by_role('dialog',name='Tìm phòng PvE tổ đội')
            await dialog.wait_for(timeout=10000)
            assert await dialog.get_by_label('Mã phòng PvE',exact=True).input_value()==code
            password=dialog.get_by_label('Mật khẩu phòng PvE',exact=True)
            await password.fill('wrongM882')
            await dialog.locator('[data-native-id=btnConfirm]').click()
            await guest.wait_for_function("()=>!__bbqa.outsideUI.controller.teamFinder.pending&&!__bbqa.client.state.play.busy&&!!__bbqa.outsideUI.controller.notice",timeout=30000)
            assert await guest.evaluate("()=>__bbqa.client.state.play.phase==='lobby'")
            report['steps'].append({'step':'wrong_password_rejected_on_native_dialog','staysInLobby':True})
            await owner.evaluate("()=>__bbqa.client.setRoomPassword('M882passB')")
            await password.fill('M882passB')
            await guest.screenshot(path=str(OUT/'finder-password-dialog.png'),full_page=True)
            await dialog.locator('[data-native-id=btnConfirm]').click()
            for page in pages:
                await page.wait_for_function("()=>__bbqa.client.state.play.phase==='room'&&__bbqa.client.state.multiplayer.room?.human_count===2&&!__bbqa.client.state.play.busy",timeout=30000)
            report['steps'].append({'step':'updated_password_joins_same_two_player_room','sameRoom':await guest.evaluate('(code)=>__bbqa.client.state.multiplayer.room.code===code',code)})
            await owner.evaluate("()=>__bbqa.client.setRoomPassword('')")
            assert await guest.get_by_test_id('room-password').is_disabled()
            await guest.evaluate('()=>__bbqa.client.leaveRoom()')
            await owner.wait_for_function("()=>__bbqa.client.state.multiplayer.room?.human_count===1&&!__bbqa.client.state.play.busy",timeout=30000)
            guest_id=await guest.evaluate('()=>__bbqa.client.state.accountId')
            await owner.get_by_test_id(f'room-invite-{guest_id}-1').click(timeout=20000)
            await guest.get_by_test_id('room-invite-accept').click(timeout=20000)
            for page in pages:
                await page.wait_for_function("()=>__bbqa.client.state.multiplayer.room?.human_count===2&&__bbqa.client.state.play.phase==='room'&&!__bbqa.client.state.play.busy",timeout=30000)
            report['steps'].append({'step':'real_online_invite_accepted_same_room','guestPasswordDisabled':True})
            await guest.get_by_test_id('m8-ready').click()
            await owner.wait_for_function("()=>!document.querySelector('[data-testid=m8-start]').disabled",timeout=30000)
            await owner.screenshot(path=str(OUT/'waiting-two-players-ready.png'),full_page=True)
            await owner.get_by_test_id('m8-start').click()

            for page in pages:
                await page.wait_for_function("()=>__bbqa.client.state.play.phase==='selecting'&&!__bbqa.client.state.play.busy",timeout=30000)
                await page.evaluate("first=>{const c=__bbqa.client,t=(!first&&c.state.tanks.find(t=>t.containerType===0&&t.tankId===10000001))||c.state.tanks.find(t=>t.containerType===0);return c.selectTank(t.tankId)}",os.getenv('M882_PICK_FIRST')=='1')
            for page in pages:await page.evaluate('()=>__bbqa.client.confirmTank()')
            for page in pages:await page.wait_for_function("()=>['loading','scene'].includes(__bbqa.client.state.play.phase)",timeout=30000)
            print(json.dumps({'bothTanksConfirmed':True}),flush=True)
            await asyncio.gather(*(page.evaluate('()=>__bbqa.client.enterScene()') for page in pages))
            for page in pages:
                await page.wait_for_function("()=>__bbqa.client.state.play.phase==='scene'",timeout=45000)
                report['scenes'].append(await page.evaluate("()=>({phase:__bbqa.client.state.play.phase,kind:__bbqa.client.state.multiplayer.room?.kind,humanCount:__bbqa.client.state.multiplayer.room?.human_count,mapId:__bbqa.client.state.play.scene?.mapId})"))
            await owner.screenshot(path=str(OUT/'two-players-scene.png'),full_page=True)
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
    print(json.dumps({'build':BUILD,'viewports':len(report['viewports']),'steps':report['steps'],'sceneCount':len(report['scenes']),'errors':report['errors'],'failure':report.get('failure'),'output':str(OUT)},ensure_ascii=False))
    if report.get('failure'):raise SystemExit(1)


if __name__=='__main__':asyncio.run(main())
