"""Isolated solo PvE view; the Guild render fixture is explicitly labelled."""
import asyncio
import json
import os
from pathlib import Path
import secrets
import time
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

BASE=os.getenv('BB_TEST_URL','http://127.0.0.1:13380').rstrip('/')
OUT=Path(os.getenv('M882_OUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m883\solo-stage'))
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
            for index in range(1):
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
            owner=pages[0]
            await owner.evaluate("()=>__bbqa.outsideUI.navigate('pve')")
            await owner.wait_for_function("()=>__bbqa.outsideUI.controller?.cards?.length>0&&__bbqa.outsideUI.controller.mutable",timeout=30000)
            await owner.evaluate("()=>{const c=__bbqa.outsideUI.controller,row=c.cards.find(r=>r.supported&&!c.lockText(r,false));return c.enter(row.mapId,true)}")
            await owner.get_by_test_id('pve-waiting-room').wait_for(timeout=30000)
            for w,h in [(1280,800),(800,600)]:
                await owner.set_viewport_size({'width':w,'height':h})
                await owner.wait_for_function("()=>[...document.querySelectorAll('[data-testid=pve-waiting-room] img[src]')].filter(i=>{for(let n=i;n;n=n.parentElement){if(n.hidden||getComputedStyle(n).display==='none')return false;}return !!i.getClientRects().length;}).every(i=>i.complete&&i.naturalWidth>0)",timeout=45000)
                measure=await owner.evaluate("""()=>{const e=document.querySelector('[data-testid=pve-waiting-room]'),r=e.getBoundingClientRect(),n=e.querySelector('[data-native-class="mxml.gameroom.RoomTipsFrame"]'),g=e.querySelector('[data-native-class="mxml.clan.CorpsSkillShortCutFrame"]');return {nativeTips:!!n,nativeGuild:!!g,customGuild:!!e.querySelector('.pve-room-guild-frame'),customVip:!!e.querySelector('.pve-room-vip-label'),tipsVisible:[...n.querySelectorAll('button')].filter(b=>!b.hidden).length,guildGeometry:g.parentElement.dataset.frameGeometry,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth};}""")
                report['viewports'].append({'size':[w,h],**measure})
                assert measure['nativeTips'] and measure['nativeGuild'] and not measure['customGuild'] and not measure['customVip'],measure
                assert measure['tipsVisible']==1 and measure['inside'] and measure['scrollWidth']<=w+1,measure
                await owner.screenshot(path=str(OUT/f'solo-{w}x{h}.png'),full_page=True)
            report['soloCaption']=await owner.evaluate("""async()=>{const {pveRoomPlayer,pveRoomTankName}=await import('/html5/m81327_pve_room.js'),c=__bbqa.outsideUI.pveRoomController,tank=pveRoomPlayer(c.snapshot).tank;return {expected:pveRoomTankName(c.assets,tank),actual:document.querySelector('.pve-room-tank-caption').textContent};}""")
            assert report['soloCaption']['expected']==report['soloCaption']['actual'],report['soloCaption']
            report['guildFixture']=await owner.evaluate("""async()=>{
              const {NativePveGuildSkills}=await import('/html5/m883_pve_native.js'),{pveRoomGuildOptions}=await import('/html5/m81327_pve_room.js');
              const catalog=__bbqa.outsideUI.assets.account,active=catalog.guildSkills.find(r=>[1,2].includes(r.skillType)&&r.nLevel===1),passive=catalog.guildSkills.find(r=>![1,2].includes(r.skillType)&&r.nLevel===1),accountId=__bbqa.client.state.accountId;
              if(!active||!passive)throw Error('No source skill catalog');
              const snapshot={accountId,meta:{character:{accountId}},account:{guild:{id:1},slotFlags:(1<<1)|(1<<5),learned:{[active.nGuildSkillId]:1,[passive.nGuildSkillId]:1},research:{[active.nGuildSkillId]:1,[passive.nGuildSkillId]:1},slots:{1:{skillId:active.nGuildSkillId,level:1},5:{skillId:passive.nGuildSkillId,level:1}}}};
              const host=document.createElement('div');Object.assign(host.style,{position:'absolute',left:'-1000px',top:'0',width:'269px',height:'101px'});document.body.append(host);
              let selected=null;const view=new NativePveGuildSkills(host,slot=>{selected=slot});
              try{view.update(snapshot,catalog,pveRoomGuildOptions);const buttons=[...host.querySelectorAll('button[data-testid]')],enabled=buttons.filter(b=>!b.disabled),icons=[...host.querySelectorAll('[data-testid] img')].filter(i=>i.getAttribute('src'));enabled[0].click();
                const geometry=host.querySelector('[data-native-class]').dataset.nativeState;
                view.update({...snapshot,accountId:accountId+1},catalog,pveRoomGuildOptions);
                return {fixtureOnly:true,geometry,enabled:enabled.length,icons:icons.length,selected,staleAccountState:host.querySelector('[data-native-class]').dataset.nativeState,staleAccountControls:host.querySelectorAll('button[data-testid]:not(:disabled)').length};
              }finally{view.dispose();host.remove();}
            }""")
            assert report['guildFixture']=={'fixtureOnly':True,'geometry':'HAS_CORPS','enabled':2,'icons':2,'selected':1,'staleAccountState':'NO_CORPS','staleAccountControls':0},report['guildFixture']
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
