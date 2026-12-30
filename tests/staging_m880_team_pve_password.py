"""Two-account team PvE/password smoke on the isolated M879 staging server.

Safety: refuses every host except 127.0.0.1:13380, registers disposable QA
accounts, and cleans up any waiting room in finally. Never use this against prod.
"""
import asyncio, json, os, secrets, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE

OUT=Path(os.getenv('M880_STAGING_OUTPUT',r'E:\ToolLo\KiemTien\reports\bangbang-team\m880\staging-team-pve'))
PASS='M880qaPass1';CHANGED='M880qaPass2'

def snapshot(page):
 return page.evaluate(r'''()=>{const c=__bbqa.client,s=c.state,m=s.multiplayer||{};return {accountSuffix:String(s.accountId||'').slice(-4),generation:c.generation,phase:s.phase,playPhase:s.play?.phase,playBusy:!!s.play?.busy,multiplayerReceived:!!m.received,multiplayerBusy:!!m.busy,roomId:m.room?.room_id||null,roomKind:m.room?.kind||null,locked:m.room?.locked??null,inviteCount:m.invites?.length||0}}''')

async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 parsed=urlsplit(BASE)
 if parsed.scheme!='http' or parsed.hostname!='127.0.0.1' or parsed.port!=13380:
  raise SystemExit('Refusing non-isolated target; set BB_TEST_URL=http://127.0.0.1:13380')
 report={'target':'private isolated staging','steps':[],'errors':[],'accounts':[],'cleanup':[]}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
  contexts=[];pages=[];account_ids=[]
  try:
   for i in range(2):
    context=await browser.new_context(viewport={'width':1280,'height':800});contexts.append(context)
    async def mute_media(route):
     path=urlsplit(route.request.url).path.lower()
     if route.request.resource_type=='media' or path.endswith(('.mp3','.ogg','.wav','.mp4','.webm')):await route.abort()
     else:await route.continue_()
    await context.route('**/*',mute_media)
    username=f'qa_m880_pve_{int(time.time())}_{i}_{secrets.token_hex(2)}';password=secrets.token_urlsafe(20)
    response=await context.request.post(BASE+'/api/register',data={'username':username,'password':password,'confirmPassword':password})
    payload=await response.json()
    assert response.status==200 and payload.get('success'),f'staging QA account {i} registration failed'
    page=await context.new_page();pages.append(page)
    page.on('pageerror',lambda err:report['errors'].append('pageerror: '+str(err)[:180]))
    async def instrument(route):
     response=await route.fetch();body=await response.text()
     await route.fulfill(response=response,body=body+'\nwindow.__bbqa={client,outsideUI,battleAssets};if(battleAssets){battleAssets.loadAudio=async()=>null;battleAssets.prepareNativeHitSound=async()=>null;}')
    await page.route('**/app.js?*',instrument)
    await page.goto(BASE+'/html5/',wait_until='domcontentloaded',timeout=45000)
    await page.wait_for_function("()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",timeout=120000)
    await page.evaluate('()=>__bbqa.client.ensureRoomSupport()')
    await page.wait_for_function("()=>__bbqa.client.state.multiplayer.received&&!__bbqa.client.state.multiplayer.busy&&!__bbqa.client.state.play.busy",timeout=45000)
    account_ids.append(await page.evaluate('()=>__bbqa.client.state.accountId'))
    report['accounts'].append(await snapshot(page))
    report['steps'].append({'step':f'account_{i}_room_support_ready','state':report['accounts'][-1]})

   owner,guest=pages;owner_id,guest_id=account_ids
   generations=[await pg.evaluate('()=>__bbqa.client.generation') for pg in pages]
   assert len(set(generations))==2 or all(g is not None for g in generations)
   await owner.evaluate('(pw)=>__bbqa.client.createRoom({kind:"team_pve",password:pw})',PASS)
   await owner.wait_for_function("()=>__bbqa.client.state.play.phase==='room'&&__bbqa.client.state.multiplayer.room?.kind==='team_pve'",timeout=30000)
   room=await owner.evaluate("()=>({roomId:__bbqa.client.state.multiplayer.room.room_id,kind:__bbqa.client.state.multiplayer.room.kind,locked:__bbqa.client.state.multiplayer.room.locked,seats:__bbqa.client.state.multiplayer.room.seats.length})")
   report['steps'].append({'step':'create_password_room',**room,'owner':await snapshot(owner)})
   await owner.evaluate('(id)=>__bbqa.client.inviteRoomPlayer(id,1)',guest_id)
   await guest.wait_for_function("()=>__bbqa.client.state.multiplayer?.invites?.length>0",timeout=30000)
   invitation=await guest.evaluate("()=>({id:__bbqa.client.state.multiplayer.invites[0].invite_id,locked:__bbqa.client.state.multiplayer.invites[0].locked,roomId:__bbqa.client.state.multiplayer.invites[0].room_id})")
   wrong_rejected=False
   try:await guest.evaluate('(v)=>__bbqa.client.acceptRoomInvitation(v.id,v.pwd)',{'id':invitation['id'],'pwd':'WrongM880'})
   except Exception:wrong_rejected=True
   await guest.wait_for_timeout(250)
   still_out=await guest.evaluate("()=>__bbqa.client.state.play.phase==='lobby'")
   report['steps'].append({'step':'wrong_password_rejected','lockedInvite':invitation['locked'],'rejected':wrong_rejected,'stillInLobby':still_out})
   await owner.evaluate('(pw)=>__bbqa.client.setRoomPassword(pw)',CHANGED)
   stale_rejected=False
   try:await guest.evaluate('(v)=>__bbqa.client.acceptRoomInvitation(v.id,v.pwd)',{'id':invitation['id'],'pwd':PASS})
   except Exception:stale_rejected=True
   await guest.wait_for_timeout(250)
   stale_out=await guest.evaluate("()=>__bbqa.client.state.play.phase==='lobby'")
   report['steps'].append({'step':'changed_password_rejects_old','rejected':stale_rejected,'stillInLobby':stale_out})
   await guest.evaluate('(v)=>__bbqa.client.acceptRoomInvitation(v.id,v.pwd)',{'id':invitation['id'],'pwd':CHANGED})
   await guest.wait_for_function("()=>__bbqa.client.state.play.phase==='room'&&__bbqa.client.state.multiplayer?.room?.kind==='team_pve'",timeout=30000)
   for pg in pages:
    await pg.wait_for_function("()=>__bbqa.client.state.multiplayer?.room?.seats?.filter(s=>s.kind==='human').length===2",timeout=20000)
   report['steps'].append({'step':'accept_changed_password','guest':await snapshot(guest),'sameRoom':await guest.evaluate('(id)=>__bbqa.client.state.multiplayer.room.room_id===id',room['roomId'])})
   await owner.evaluate("()=>__bbqa.client.setRoomPassword('')")
   for pg in pages:await pg.wait_for_function("()=>!__bbqa.client.state.multiplayer.room.locked",timeout=15000)
   report['steps'].append({'step':'owner_clears_password','state':await snapshot(owner)})
   await owner.evaluate('()=>__bbqa.client.setReady(true)')
   await guest.wait_for_function("()=>__bbqa.client.state.multiplayer.room.seats.find(s=>s.account_id===__bbqa.client.state.accountId)?.ready===false",timeout=15000)
   await guest.evaluate('()=>__bbqa.client.setReady(true)')
   for pg in pages:await pg.wait_for_function("()=>__bbqa.client.state.multiplayer.room.seats.filter(s=>s.kind==='human').every(s=>s.ready)",timeout=20000)
   report['steps'].append({'step':'both_ready','state':await snapshot(owner)})
   await owner.evaluate('()=>__bbqa.client.startMatch()')
   await owner.wait_for_function("()=>['selecting','loading','scene'].includes(__bbqa.client.state.play.phase)",timeout=30000)
   await guest.wait_for_function("()=>['selecting','loading','scene'].includes(__bbqa.client.state.play.phase)",timeout=30000)
   report['steps'].append({'step':'team_pve_start','states':[await snapshot(pg) for pg in pages]})
   for pg in pages:
    await pg.evaluate(r'''()=>{const c=__bbqa.client,t=c.state.tanks?.find(x=>x.containerType===0);if(c.state.play.phase!=='selecting')throw Error('Expected PvE tank selection');if(!t)throw Error('No owned permanent tank available');return c.selectTank(t.tankId)}''')
   report['steps'].append({'step':'both_selected_owned_tank','states':[await snapshot(pg) for pg in pages]})
   for pg in pages:await pg.evaluate('()=>__bbqa.client.confirmTank()')
   for pg in pages:await pg.wait_for_function("()=>['loading','scene'].includes(__bbqa.client.state.play.phase)",timeout=30000)
   report['steps'].append({'step':'both_confirmed_tank','states':[await snapshot(pg) for pg in pages]})
   await asyncio.gather(*(pg.evaluate('()=>__bbqa.client.enterScene()') for pg in pages))
   for pg in pages:await pg.wait_for_function("()=>__bbqa.client.state.play.phase==='scene'",timeout=45000)
   report['steps'].append({'step':'pve_scene_entered','states':[await snapshot(pg) for pg in pages]})
  except Exception as error:
   report['errors'].append(str(error)[:500])
   for index,pg in enumerate(pages):
    try:report.setdefault('failureStates',[]).append({'index':index,**await snapshot(pg)})
    except Exception:pass
  finally:
   # Staging-only cleanup: leave any waiting room; no reward settlement or claim.
   for index,pg in enumerate(reversed(pages)):
    try:
     current=await snapshot(pg)
     if current.get('playPhase') in ('room','selecting','loading','scene'):
      await pg.evaluate('()=>__bbqa.client.leaveRoom()')
      report['cleanup'].append({'index':len(pages)-index-1,'leftRoom':True})
    except Exception as error:report['cleanup'].append({'index':len(pages)-index-1,'error':str(error)[:180]})
   for pg in pages:
    try:await pg.close()
    except Exception:pass
   for context in contexts:
    try:await context.close()
    except Exception:pass
   try:await browser.close()
   except Exception:pass
   (OUT/'team-pve-password.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps(report,ensure_ascii=False))
 if report['errors']:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())
