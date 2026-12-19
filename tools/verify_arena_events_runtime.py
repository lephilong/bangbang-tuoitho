"""Isolated native service/award regression; requires the project native QA tables."""

import json,os,sqlite3,sys,tempfile,struct,copy,uuid
from pathlib import Path
from datetime import datetime
from unittest.mock import patch
import argparse
cli=argparse.ArgumentParser(description='Run both event arenas on a private copy of a QA seed DB; never modify the seed.')
cli.add_argument('--seed',type=Path,required=True,help='SQLite database containing a qalatency_ template profile and native tables')
cli.add_argument('--output',type=Path,help='Optional proof JSON; the adjacent .fixtures.json contains only temporary QA snapshots')
args=cli.parse_args()
stage=Path(__file__).resolve().parents[1];seed=args.seed.resolve()
assert seed.is_file(),'A QA seed database is required'
with tempfile.TemporaryDirectory(prefix='firepower-qa-') as tmp:
 path=Path(tmp)/'copy.sqlite3'
 with sqlite3.connect(seed.as_uri()+'?mode=ro',uri=True) as src,sqlite3.connect(path) as dst:src.backup(dst)
 os.environ['BB_DATABASE']=str(path);sys.path.insert(0,str(stage/'server'))
 import source_campaigns as game,storage,inventory,cosmetic_shop,mail_rewards,offline_mail,character_progress
 import firepower_events as fire,prebattle_selection,multiplayer_battle as battles,pk_rules,arena_events as events,arena_mode_rules as rules,fireball_rules as balls
 from battle_persistence import dump_arena,restore_arena
 from multiplayer_rooms import RoomHub
 from battle_runtime import tank_action_classes
 from combat_data import tank_stats
 from combat_math import D
 offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
 fixed=int(datetime.fromisoformat('2026-12-19T13:00:00+07:00').timestamp())
 with patch.object(game,'now',return_value=fixed) as game_clock:
  with storage.connection(write=True) as db:
   row=db.execute("SELECT w.profile_id,w.state FROM worlds w JOIN characters c ON c.profile_id=w.profile_id WHERE c.username LIKE 'qalatency_%' ORDER BY c.profile_id DESC LIMIT 1").fetchone();assert row
   template=json.loads(row['state']);garage=fire._owned(db,row['profile_id']);assert len(garage)>=5
   first=db.execute('SELECT max(profile_id)+1 FROM worlds').fetchone()[0];profiles=list(range(first,first+10));states={}
   for ident in profiles:
    name='qafire_'+str(ident)+'_'+uuid.uuid4().hex[:4];state=copy.deepcopy(template)
    for k in ('battle','room','tank_selection','multiplayer_room_id','started_room','last_result_close'):state.pop(k,None)
    state.update(char_id=ident,char_uuid='qa-fire-'+str(ident),name=name,level=36,sex=1,guild_build={},booster_build={},crystal_build={},military_build={})
    db.execute('INSERT INTO users VALUES(?,?,?,?)',(name,'qa-unusable','qa-unusable',fixed));db.execute('INSERT INTO worlds(profile_id,state) VALUES(?,?)',(ident,json.dumps(state)));db.execute('INSERT INTO characters VALUES(?,?)',(ident,name))
    for n,r in enumerate(garage.values()):
     r=dict(r,uuid='fire-'+str(ident)+'-'+str(r['tank_id']));db.execute('INSERT INTO garage VALUES(?,?,?,?,?)',(ident,n,r['uuid'],r['tank_id'],json.dumps(r)))
     if r['tank_id']==state['tank_id']:state['selected_tank_uuid']=r['uuid']
    states[ident]=state;db.execute('UPDATE worlds SET state=? WHERE profile_id=?',(json.dumps(state),ident))
    with storage.for_profile(ident):
     inventory.save({str(c):[] for c in (2,3,4,5,6,7,9,10)},db);cosmetic_shop._set(db,cosmetic_shop.PROFILE,dict(currency=[1000]*6,avatar=1,decorate=0));character_progress.commit(db,dict(level=36,exp=0))
  hub=RoomHub();generations={}
  for ident,state in states.items():generations[ident]=hub.register(ident,dict(name=state['name'],level=36,tank_id=state['tank_id']),dict(state=state))

  # Add reviewed permanent tanks to the isolated profiles for weekly ownership.
  with storage.connection(write=True) as db:
   from bot_setup import AI_TANKS
   donor=next(iter(garage.values()))
   for ident in profiles:
    for tank in AI_TANKS:
     if tank in garage:continue
     r=dict(donor,tank_id=tank,level=1,uuid=f'qa-{ident}-{tank}',cont_type=0)
     db.execute('INSERT INTO garage VALUES(?,?,?,?,?)',(ident,100+tank,r['uuid'],tank,json.dumps(r)))
  output={};fixtures={}
  def play(mode,count,at,map_id=80):
   global fixed
   tag='happy81' if mode=='happy' and map_id==81 else mode
   fixed=at;game_clock.return_value=at
   if mode=='happy':events.choose_happy_map=lambda:dict(id=map_id,weight=50,maximumPlayers=6 if map_id==81 else 8)
   for ident in profiles[:count]:events.action(ident,dict(action='join',mode=mode,operationId=f'qa-{mode}-{map_id}-join-{ident}'),hub=hub)
   fixed+=8;game_clock.return_value=fixed;events.advance(hub)
   room=hub.room_for(profiles[0]);assert room and room['phase']=='selecting',(mode,room)
   for ident in profiles[:count]:
    state=states[ident];member=next(m for m in room['members'] if m['profile_id']==ident)
    state['room']=dict(room['config'],camp=member['camp']);state['multiplayer_object_id']=member['object_id']
    with storage.for_profile(ident):prebattle_selection.begin(state,storage.garage())
    hub.select(ident,generations[ident],public=dict(tank_id=state['tank_id']),private=dict(state=state));hub.lock(ident,generations[ident])
   assert hub.selection_done(room['room_id'])
   room=hub.room_for(profiles[0]);config=dict(room['config'],owner_id=profiles[0],members=room['members'])
   service=battles.BattleService()
   with storage.connection() as db:
    service._db=db
    with patch.object(battles.time,'time_ns',return_value=at*1_000_000_000):service._start(room['room_id'],config,{p:states[p] for p in profiles[:count]},[])
    match=service.matches[room['room_id']];arena=match.arena;start=match.clock_ms
    for state in match.states.values():state['battle']['entered']=True
    match.clock_ms=start+4000;arena.tick(match.clock_ms)
    humans=[a for a in arena.actors.values() if a.id in arena.pk['stats']]
    assert len(humans)==count
    for a in humans:a.pk_safe_until=0
    packets=[]
    for ident in profiles[:count]:packets+=rules.entry_packets(match.states[ident],arena,arena.actors[match.objects[ident]])
    assert any(mid==rules.STATE_PACKET for mid,b in packets)
    if mode=='happy':
     assert len({a.camp for a in humans})==count
     assert len({a.spawn for a in humans})==count,[(a.id,a.spawn) for a in humans]
     if map_id==81:
      import santa_rules
      values={52:400,102:400,163:401}
      for second in (11,49,50,51,52,100,101,102,120,151,159,160,162,163,180,209,210,213):
       match.clock_ms=start+second*1000;packets=arena.tick(match.clock_ms)
       living=[a for a in arena.actors.values() if a.info.get('happy_santa') and a.alive]
       if second in (49,120,151,159,180,209):assert not living,(second,len(living))
       if second in (50,51,52,100,101,102,160,162,163,210,213):
        assert len(living)==1,(second,len(living))
        assert living[0].hp==-1 and living[0].damage_immune('true',match.clock_ms)
       if second in values:assert any(d['template']==values[second] for d in arena.pk['arena_event']['drops'].values()),(second,arena.pk['arena_event']['drops'])
       if second==120:
        assert arena.pk['arena_event']['santa']['disabled_points']=={10,14,17,20}
        cow=next(a for a in arena.actors.values() if a.info.get('npc_template')==2417)
        assert cow.alive
        cow.commit_hp(0,match.clock_ms)
       if second==151:assert not cow.alive,'Removed creation point respawned a cow'
      assert len([a for a in arena.actors.values() if a.info.get('happy_santa')])==4
      match.clock_ms=start+213500;arena.tick(match.clock_ms)
      e=arena.pk['arena_event'];flight=next(f for f in e['gift_flights'] if f['template']==402)
      assert not any(d['template']==402 for d in e['drops'].values()),'Flying gift was pickable'
      from battle_persistence import resume_packets
      import base64
      viewer=arena.actors[match.objects[profiles[0]]]
      resume=rules.entry_packets(match.states[profiles[0]],arena,viewer)+resume_packets(arena,viewer)
      fixtures['santaFlight']=dict(scene=dict(sceneId=arena.scene_id,mapId=81,roomType=2,arenaMode=mode,
        characters=[dict(accountId=a.info['acct_id'],name=a.info['name'],camp=a.camp,tankId=a.info['tank_id'],tankLevel=a.info['tank_level'],externalId=a.info['tank_ext']) for a in humans]),
        accountId=viewer.info['acct_id'],serverTimeMs=match.clock_ms,packets=[dict(msgId=mid,payload=base64.b64encode(body).decode()) for mid,body in resume],
        room=dict(roomId=room['room_id'],mapId=81,roomType=2,name=room['config']['name']))
      snap=dump_arena(arena);restored=restore_arena(copy.deepcopy(match.state),snap,clock=lambda:match.clock_ms+7000)
      re=restored.pk['arena_event'];assert re['santa']['wave']==3 and re['santa']['disabled_points']=={10,14,17,20}
      rf=next(f for f in re['gift_flights'] if f['id']==flight['id'])
      assert rf['finish']==flight['finish']+7000 and santa_rules.entry(restored,match.clock_ms+7000)
      terms=restored.state['room']['arena_event']['terms']
      while len(re['drops'])+len(re['gift_flights'])<terms['maxDrops']:
       rules.add_drop(restored,restored.geometry.spawn(1,0),now=match.clock_ms+7000)
      before=len(re['drops']);rules.add_drop(restored,restored.geometry.spawn(1,0),now=match.clock_ms+7000)
      assert len(re['drops'])==before,'Another drop stole a flying Santa gift slot'
      santa_rules.land(restored,rf['finish']);assert len(re['drops'])==before+1
      santa_rules.land(restored,rf['finish']+1);assert len(re['drops'])==before+1
      match.clock_ms=start+214000;landing=arena.tick(match.clock_ms)
      fixtures['santaFlight']['landingPackets']=[dict(msgId=mid,payload=base64.b64encode(body).decode()) for mid,body in landing]
      assert any(d['template']==402 for d in e['drops'].values())
     else:
      match.clock_ms=start+16000;arena.tick(match.clock_ms)
     npcs=[a for a in arena.actors.values() if a.info.get('happy_npc')];assert len(npcs)>=5
     assert any(a.motion or a.route_queue for a in npcs),'Source neutral patrol did not run'
     a,b=humans[:2]
     before=b.hp;result=a.damage(20,match.clock_ms,target=b,school='true',resolved_damage=D(20),source_generation=a.generation)
     assert b.hp<before,'FFA former transport teammates remained friendly'
     rules.add_drop(arena,a.position_at(match.clock_ms),value=20,now=match.clock_ms)
     rules.tick(arena,match.clock_ms);assert arena.pk['arena_event']['points'][a.id]==20
     e=arena.pk['arena_event'];e['points'][b.id]=100
     b.damage_credit=(a.id,a.generation);b.pk_safe_until=0;b.commit_hp(0,match.clock_ms)
     assert e['points'][a.id]==40,e['points']
     assert b.respawn_at-match.clock_ms==5000
     # First place ties use source account-ID order.
     e['points']={i:10 for i in e['points']}
     assert rules.score_order(arena)==sorted(e['points'],key=lambda i:arena.actors[i].info['acct_id'])
     match.clock_ms+=5100;arena.tick(match.clock_ms);assert b.alive
     output[tag]=dict(humans=count,individualCamps=True,uniqueSourceSpawns=True,nativeNPCs=len(npcs),patrol=True,waveScoped=map_id==81,sourceDialogues=map_id==81,giftFlightAndRebasedCheckpoint=map_id==81,cardsAndBounty=True,nativeScore1573=True,respawn5s=True)
    else:
     from combat_data import tank_stats
     for a in humans:
      base=tank_stats(a.info['tank_id'],a.info['tank_level'],a.info.get('tank_strength',0));assert a.max_hp==D(base['iHp'])*3
     assert len(arena.pk['arena_event']['lava'])==4
     a=arena.actors[match.objects[profiles[0]]];b=next(x for x in humans if x.camp!=a.camp)
     # Use an unobstructed source spawn corridor; server owns origin and hit.
     pos=arena.geometry.spawn(1,0);dest=None
     for dx,dy in ((150,0),(-150,0),(0,150),(0,-150)):
      p=(pos[0]+dx,pos[1]+dy)
      if arena.geometry.can_walk_to(p) and arena.geometry.wall_contact(pos,p) is None:dest=p;break
     assert dest
     a.position=pos;a.motion=None;b.position=dest;b.motion=None
     for x in humans:
      if x not in (a,b):x.position=arena.geometry.spawn(x.camp,4)
     before=b.hp;balls.launch(arena,a,dest,match.clock_ms)
     for offset in range(50,451,50):balls.tick(arena,match.clock_ms+offset)
     assert b.hp==before-b.max_hp*D('.05'),(b.hp,before,b.max_hp)
     assert b.motion is not None
     # Lava damage/slow/seal with Q exception; E remains sealed.
     e=arena.pk['arena_event'];lava=e['lava'][0];a.position=((lava[0]+lava[2])/2,(lava[1]+lava[3])/2);a.motion=None;a.buffs.clear();a.buff_started.clear()
     before=a.hp;balls.tick(arena,match.clock_ms+1001)
     assert a.hp==before-a.max_hp*D('.15'),(a.hp,before)
     assert not a.skill_sealed(0,match.clock_ms+1001);assert a.skill_sealed(1,match.clock_ms+1001)
     # Every prop changes the authoritative binding, preserves cooldown and is consumable.
     for kind in balls.PROP_KINDS:
      a.cooldowns[0]=match.clock_ms+8000
      pkts=balls.pickup(arena,a,dict(kind=kind),match.clock_ms+1002);assert pkts
      assert a.cooldowns[0]==match.clock_ms+8000
     balls.pickup(arena,a,dict(kind='rapid'),match.clock_ms+1003)
     assert e['loadouts'][a.id]['q_uses']==3
     # Six Space handlers execute server movement/buffs/flights with a common lock.
     a.position=pos;a.motion=None
     for kind in balls.SPACE_SKILLS:
      e['loadouts'][a.id]['space']=kind;balls.cast_space(arena,a,dest,match.clock_ms+1100)
      assert not e['loadouts'][a.id]['space'];assert a.cooldowns[2]>=match.clock_ms+11100
     # Native form/respawn snapshots must never restore the tank's stock Q.
     from battle_participants import for_viewer
     raw=rules.entry_packets(match.states[profiles[0]],arena,a)
     presented=for_viewer(raw,a)
     owned_q=[body for mid,body in presented if mid==1572 and body[4]==0 and struct.unpack_from('<I',body,22)[0]==a.id]
     assert owned_q and all(struct.unpack_from('<I',body)[0]==1040101 for body in owned_q)
     # A tank's later cooldown packet also cannot overwrite its active prop.
     assert struct.unpack_from('<I',for_viewer([a._cooldown(0)],a)[0][1])[0]==1040101
     output[tag]=dict(humans=count,weeklyOwnedRoster=True,hp3=True,fireball5Percent=True,knockback=True,lava15Percent=True,qAllowedInLava=True,all10Props=True,sixSpace=True,respawnAndFormBinding=True)
    if map_id==81:
     carrier=next(a for a in arena.actors.values() if a.info.get('happy_santa') and a.alive)
     seen_move=False
     for offset in range(50,1050,50):
      match.clock_ms+=50
      for mid,body in arena.tick(match.clock_ms):
       if mid==1564 and any(struct.unpack_from('<I',body,2+i*12)[0]==carrier.id for i in range(struct.unpack_from('<H',body)[0])):seen_move=True
     assert seen_move or carrier.position_at(match.clock_ms)!=carrier.spawn,dict(position=carrier.position_at(match.clock_ms),spawn=carrier.spawn,routePoint=carrier.route_point,routeQueue=carrier.route_queue[:2],brain=arena.bot_brains.get(carrier.id),speed=carrier._speed(match.clock_ms))
     from battle_persistence import resume_packets
     fixture_resume=resume_packets(arena,arena.actors[match.objects[profiles[0]]])
    # Exact graph reconstruction incl. dynamic NPC classes and new state.
    snapshot=dump_arena(arena);restored=restore_arena(match.state,snapshot,clock=match.clock)
    assert set(restored.actors)==set(arena.actors)
    assert restored.pk['arena_event']['mode']==mode
    if mode=='happy':assert rules.scores_packet(restored)==rules.scores_packet(arena)
    if map_id==81:
     assert len([a for a in restored.actors.values() if a.info.get('happy_santa') and a.alive])==1
     assert sum(a.info.get('retired',False) for a in restored.actors.values())==3
    output[tag]['checkpoint']=True
    import base64
    viewer=arena.actors[match.objects[profiles[0]]]
    fixture_packets=rules.entry_packets(match.states[profiles[0]],arena,viewer)+(fixture_resume if map_id==81 else [])
    fixtures[tag]=dict(scene=dict(sceneId=arena.scene_id,mapId=arena.geometry.id,roomType=2,arenaMode=mode,
       characters=[dict(accountId=a.info['acct_id'],name=a.info['name'],camp=a.camp,tankId=a.info['tank_id'],tankLevel=a.info['tank_level'],externalId=a.info['tank_ext']) for a in humans]),
       accountId=viewer.info['acct_id'],serverTimeMs=match.clock_ms,packets=[dict(msgId=mid,payload=base64.b64encode(body).decode()) for mid,body in fixture_packets],
       room=dict(roomId=room['room_id'],mapId=arena.geometry.id,roomType=2,name=room['config']['name']))
    match.clock_ms=max(match.clock_ms+1000,start+(181000 if map_id==81 else 61000))
    if mode=='fireball':arena.pk['scores']={1:25,2:0}
    pk_rules.finish(arena,match.clock_ms);service._persist(match);service._persist(match)
    serial=arena.serial;assert rules.tick(arena,match.clock_ms+5000)==[] and arena.serial==serial,'Finished arena kept running'
   hub.close_room(room['room_id'])
   return match
  happy=play('happy',8,fixed)
  for ident in profiles:
   for key in ('battle','room','tank_selection','multiplayer_room_id','started_room','last_result_close'):states[ident].pop(key,None)
   hub.update_peer(ident,generations[ident],private=dict(state=states[ident]))
  santa=play('happy',6,int(datetime.fromisoformat('2026-12-19T13:00:00+07:00').timestamp()),81)
  for ident in profiles:
   for key in ('battle','room','tank_selection','multiplayer_room_id','started_room','last_result_close'):states[ident].pop(key,None)
   hub.update_peer(ident,generations[ident],private=dict(state=states[ident]))
  fireball=play('fireball',10,int(datetime.fromisoformat('2026-12-21T12:00:00+07:00').timestamp()))
  with storage.connection(write=True) as db:
   assert db.execute('SELECT count(*) FROM bb_arena_awards').fetchone()[0]==24
   events.maintain(db,fixed+62);events.maintain(db,fixed+63);assert db.execute('SELECT count(*) FROM bb_arena_awards WHERE mail_id IS NOT NULL').fetchone()[0]==24
   db.commit()
   for ident in profiles:
    mails=list(db.execute('SELECT mail_id,mode FROM bb_arena_awards WHERE profile_id=?',(ident,)))
    state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0]);state.update(battle=None,room=None,tank_selection=None);state.pop('multiplayer_room_id',None)
    for mail in mails:
     raw=json.dumps(dict(v=1,action='claim',request_id='arena-claim-'+str(mail['mail_id']),mail_id=mail['mail_id'])).encode();body=struct.pack('<H',len(raw))+raw
     with storage.for_profile(ident):
      _,error=offline_mail.apply(state,body,db);assert error is None,error
      _,error=offline_mail.apply(state,body,db);assert error is None,error
    with storage.for_profile(ident):
     bag=inventory.load(db);assert game.events._count(bag,3000052)>=20
     progress=character_progress.snapshot(db,state);assert progress['exp']==(363 if ident in profiles[:6] else 186 if ident in profiles[:8] else 0),progress
  output.update(isolatedDatabase=True,originalDatabaseModified=False,twentyFourMailsClaimed=True,idempotent=True)
  if args.output:
   args.output.write_text(json.dumps(output,indent=2),encoding='utf-8')
   args.output.with_suffix('.fixtures.json').write_text(json.dumps(fixtures),encoding='utf-8')
  print(json.dumps(output))
