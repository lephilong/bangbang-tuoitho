"""Authoritative fireball replacement kit; no client-side damage or pickups.

Source skill/buff constants are kept apart from the published local arena,
knockback interpolation, drop pool and unresolved Space-effect coefficients.
"""
import math
import struct

from battle_participants import private
from combat_geometry import actor_contact, point_at
from combat_math import D
from combat_protocol import props, scene

Q_SKILLS = (1040061,1040071,1040081,1040091,1040101)
SPACE_SKILLS = dict(blink=1040131,haste=1040141,blackhole=1040151,reflect=1040161,hook=1040171,wave=1040181)
PROP_KINDS = ('super','scatter','strong','rapid',*SPACE_SKILLS)


def active(arena):
    return arena.state['room'].get('arena_event',{}).get('mode')=='fireball'


def _terms(arena):return arena.state['room']['arena_event']['terms']
def _event(arena):return arena.pk['arena_event']
def _loadout(arena,actor):return _event(arena)['loadouts'].setdefault(actor.id,dict(q=1040061,q_uses=0,space=''))


def install(arena):
    e=_event(arena);g=arena.geometry
    # Reviewed local map34 geometry. Select clear central rectangles, never
    # pretend these four hazards are the missing source map130.
    center=(g.width/2,g.height/2)
    candidates=[]
    for y in range(84,g.height-84,72):
        for x in range(84,g.width-84,72):
            if g.can_walk_to((x,y)) and all(math.dist((x,y),g.spawn(c))>=240 for c in (1,2)):
                candidates.append((x,y))
    chosen=[]
    for dx,dy in ((-180,-120),(180,-120),(-180,120),(180,120)):
        target=center[0]+dx,center[1]+dy
        legal=[p for p in candidates if all(math.dist(p,q)>=180 for q in chosen)]
        if not legal:raise ValueError('Local fireball arena has no safe hazard layout')
        chosen.append(min(legal,key=lambda p:(math.dist(p,target),p)))
    e['lava']=[[x-60,y-60,x+60,y+60] for x,y in chosen]
    e['air_drop_due_at']=arena.pk['intro_until']+7000
    e['lava_ticks']={};e['credit']={};e['reflect_requests']=[];e['reflect_ready']={}
    e['drop_points']=[p for p in candidates if all(math.dist(p,q)>=120 for q in chosen)]
    for actor in arena.actors.values():
        if actor.id in arena.pk['stats']:_loadout(arena,actor)


def _q_props(actor,changed=False):
    load=_loadout(actor.arena,actor)
    body=props(load['q'],0,load['q_uses'] or -1,actor.cooldowns.get(0,0))+struct.pack('<I',actor.id)
    return (1579 if changed else 1572),body


def _space_props(actor,changed=False):
    load=_loadout(actor.arena,actor)
    if not load['space']:
        mid,body=actor._cooldown(2)
        return (1579 if changed else mid),body
    return (1579 if changed else 1572),props(SPACE_SKILLS[load['space']],2,1,actor.cooldowns.get(2,0))+struct.pack('<I',actor.id)


def _fire_packet(flight,start=None):
    start=flight['start'] if start is None else start
    return scene(fires=(struct.pack('<IIhhhhhI',flight['id'],flight['owner'],*map(round,start),*map(round,flight['end']),round(flight['speed']),flight['template']),))


def entry(arena,actor):
    packets=[_q_props(actor,True),_space_props(actor,True)]
    now=arena.clock()
    for f in _event(arena)['flights']:
        if now<f['finish']:
            pos=point_at(f['start'],f['end'],max(0,min(1,(now-f['begin'])/(f['finish']-f['begin']))))
            packets.append(_fire_packet(f,pos))
    return packets


def launch(arena,actor,dest,now,*,template=1040061,depth=0):
    start=actor.position_at(now)
    if math.dist(start,dest)<1:return []
    packets=[]
    angles=(-22.5,0,22.5) if template==1040081 else (0,)
    for angle in angles:
        direction=math.atan2(dest[1]-start[1],dest[0]-start[0])+math.radians(angle)
        distance=744 if template==1040181 else 528
        endpoint=(round(start[0]+distance*math.cos(direction)),round(start[1]+distance*math.sin(direction)))
        duration=4000 if template==1040181 else 600 if template==1040091 else 1000
        ident=arena.new_id(2)
        f=dict(id=ident,owner=actor.id,generation=actor.generation,start=start,end=endpoint,begin=now,finish=now+duration,previous=now,
            speed=distance*1000/duration,template=template,hits=set(),depth=depth,
            width=240 if template==1040181 else 120 if template==1040071 else 96,
            missing_hp=float(max(D(0),min(D(1),1-actor.hp/actor.max_hp))))
        _event(arena)['flights'].append(f);packets.append(_fire_packet(f))
    return packets


def _move(target,dest,now,speed):
    start=target.position_at(now)
    duration=target._set_motion(start,dest,speed,now,kind=1)
    target.forced_until=now+duration
    actual=target.motion[1] if target.motion else target.position
    return [scene(moves=(target._move_event(actual,speed,1),))]


def handle(arena,actor,message,payload):
    if not active(arena):return None
    if message==510 and len(payload)>=12:
        scene_id,sx,sy,x,y=struct.unpack_from('<Ihhhh',payload)
        slot=0
    elif message==503 and len(payload)>=13:
        scene_id,target,slot,x,y=struct.unpack_from('<IIBhh',payload)
    else:return None
    if slot!=0 and (slot!=2 or not _loadout(arena,actor)['space']):return None
    now=arena.clock();packets=arena.tick(now)
    if (scene_id!=arena.scene_id or not arena.input_open(now,actor) or not actor.alive or actor.blocked('attack',now)
            or actor.skill_sealed(slot,now) or actor.cooldowns.get(slot,0)>now):return packets
    dest=arena.geometry.clamp_tank_position((x,y))
    if slot==0:
        if math.dist(actor.position_at(now),dest)<1:return packets
        load=_loadout(arena,actor);template=load['q']
        packets+=launch(arena,actor,dest,now,template=template)
        if template==1040101 and load['q_uses']>1:
            load['q_uses']-=1;delay=100
        else:
            load['q']=1040061;load['q_uses']=0;delay=8000
        actor.cooldowns[0]=now+delay
        _event(arena)['revision']+=1
        packets.append(private(actor,_q_props(actor,True)))
    else:
        packets+=cast_space(arena,actor,dest,now)
    return packets


def cast_space(arena,actor,dest,now):
    e=_event(arena);load=_loadout(arena,actor);kind=load['space'];load['space']='';packets=[]
    actor.cooldowns[2]=max(actor.cooldowns.get(2,0),now+10000)
    start=actor.position_at(now)
    if kind=='blink':
        distance=math.dist(start,dest)
        end=point_at(start,dest,min(1,408/max(1,distance)))
        # Blink crosses ordinary walls but cannot end inside one.
        end=arena.free_position(end,now) or start
        actor.position,actor.motion=end,None
        packets.append(scene(moves=(actor._move_event(end,0,5),)))
    elif kind=='haste':packets+=actor._buff(10401411,now)
    elif kind=='reflect':packets+=actor._buff(10401611,now)
    elif kind=='blackhole':
        distance=math.dist(start,dest);end=point_at(start,dest,min(1,480/max(1,distance)))
        e['areas'].append(dict(owner=actor.id,generation=actor.generation,pos=end,radius=_terms(arena)['blackholeRadius'],end=now+_terms(arena)['blackholeDurationMs'],next_tick_at=now))
    elif kind=='hook':packets+=launch(arena,actor,dest,now,template=1040171)
    elif kind=='wave':packets+=launch(arena,actor,dest,now,template=1040181)
    e['revision']+=1;packets.append(private(actor,_space_props(actor,True)))
    return packets


def pickup(arena,actor,drop,now):
    load=_loadout(arena,actor);kind=drop['kind'];e=_event(arena)
    if kind in ('super','scatter','strong','rapid'):
        load['q']={'super':1040071,'scatter':1040081,'strong':1040091,'rapid':1040101}[kind]
        load['q_uses']=3 if kind=='rapid' else 1
        packet=_q_props(actor,True)
    elif kind in SPACE_SKILLS:
        load['space']=kind;packet=_space_props(actor,True)
    else:return []
    e['revision']+=1
    return [private(actor,packet)]


def died(arena,actor,now):
    _event(arena)['loadouts'][actor.id]=dict(q=1040061,q_uses=0,space='')
    _event(arena)['credit'].pop(actor.id,None)
    _event(arena)['revision']+=1


def blocked_normal_projectile(source,target,flight,now):
    arena=source.arena
    if not active(arena) or not target.has_buff(10401611,now) or not flight or flight.get('kind')!='bullet':return False
    e=_event(arena);ready=e['reflect_ready'].setdefault(target.id,dict(next_tick_at=0))
    if not flight.get('reflected') and now>=ready['next_tick_at'] and len(e['reflect_requests'])<8:
        ready['next_tick_at']=now+250
        e['reflect_requests'].append(dict(owner=target.id,generation=target.generation,target=source.id))
    return True


def tick(arena,now):
    e=_event(arena);terms=_terms(arena);packets=[]
    if arena.pk['finished']:return packets
    for request in e['reflect_requests']:
        owner=arena.actors.get(request['owner']);target=arena.actors.get(request['target'])
        if owner and owner.alive and owner.generation==request['generation'] and target:
            packets+=launch(arena,owner,target.position_at(now),now,depth=1)
    e['reflect_requests']=[]
    for f in list(e['flights']):
        if arena.pk['finished']:break
        owner=arena.actors.get(f['owner'])
        if not owner or owner.generation!=f['generation']:
            e['flights'].remove(f);packets.append(scene(expired_bullets=(struct.pack('<I',f['id']),)));continue
        previous=f['previous'];start=point_at(f['start'],f['end'],max(0,(previous-f['begin'])/(f['finish']-f['begin'])))
        end=point_at(f['start'],f['end'],min(1,(now-f['begin'])/(f['finish']-f['begin'])))
        wall=arena.geometry.wall_contact(start,end)
        targets=[]
        for target in arena.actors.values():
            if (target.id not in arena.pk['stats'] or target.id==owner.id or target.camp==owner.camp
                    or not target.alive or target.in_stasis() or (target.id,target.generation) in f['hits']):continue
            hit=actor_contact(start,end,target,previous,now,36+f['width']/2)
            if hit is not None and (wall is None or hit<wall):targets.append((hit,target.id,target))
        expired=False
        for _,_,target in sorted(targets,key=lambda r:r[:2]):
            f['hits'].add((target.id,target.generation))
            if target.has_buff(10401611,now):
                if not f['depth']:packets+=launch(arena,target,owner.position_at(now),now,depth=1)
                expired=True;break
            if target.damage_immune('true',now):continue
            if f['template']==1040171:
                packets+=_move(target,owner.position_at(now),now,terms['knockSpeed']);expired=True;break
            raw=target.max_hp*D('.05')
            packets+=owner.damage(raw,now,target=target,school='true',resolved_damage=raw,source_generation=f['generation'],crystal_vamp=False)[0]
            if arena.pk['finished']:break
            if target.alive and not target.in_stasis():
                direction=(f['end'][0]-f['start'][0],f['end'][1]-f['start'][1]);length=max(1,math.hypot(*direction))
                distance=(terms['knockBase']+terms['knockMissingHpBonus']*f['missing_hp'])*(2 if f['template'] in (1040091,1040181) else 1)
                pos=target.position_at(now);dest=(pos[0]+direction[0]/length*distance,pos[1]+direction[1]/length*distance)
                packets+=_move(target,dest,now,terms['knockSpeed'])
                packets+=owner._buff(10400613,now,target.id)
                e['credit'][target.id]=dict(owner=owner.id,generation=owner.generation)
        f['previous']=now
        if expired or wall is not None or now>=f['finish']:
            if f in e['flights']:e['flights'].remove(f)
            packets.append(scene(expired_bullets=(struct.pack('<I',f['id']),)))
    if arena.pk['finished']:return packets
    for actor in list(arena.actors.values()):
        if arena.pk['finished']:return packets
        if actor.id not in arena.pk['stats'] or not actor.alive or actor.in_stasis():continue
        x,y=actor.position_at(now)
        if not any(l<=x<=r and t<=y<=b for l,t,r,b in e['lava']):continue
        ready=e['lava_ticks'].setdefault(actor.id,dict(next_tick_at=0))
        if now<ready['next_tick_at']:continue
        ready['next_tick_at']=now+terms['lavaTickMs']
        packets+=actor._buff(10400312,now,refresh=True)
        packets+=actor._buff(10400313,now,refresh=True)
        if not actor.damage_immune('true',now):
            credit=e['credit'].get(actor.id);owner=arena.actors.get(credit['owner']) if credit else None
            actor.damage_credit=(owner.id,owner.generation) if owner and owner.generation==credit['generation'] else None
            packets+=actor.commit_hp(max(D(0),actor.hp-actor.max_hp*D(terms['lavaDamageRate'])),now)
    if arena.pk['finished']:return packets
    for area in list(e['areas']):
        owner=arena.actors.get(area['owner'])
        if now>=area['end'] or not owner or owner.generation!=area['generation']:
            e['areas'].remove(area);e['revision']+=1;continue
        if now<area['next_tick_at']:continue
        area['next_tick_at']=now+terms['blackholeTickMs']
        for target in arena.actors.values():
            if (target.id in arena.pk['stats'] and target.camp!=owner.camp and target.alive and not target.in_stasis()
                    and math.dist(target.position_at(now),area['pos'])<=area['radius']):
                dest=point_at(target.position_at(now),area['pos'],min(1,60/max(1,math.dist(target.position_at(now),area['pos']))))
                packets+=_move(target,dest,now,480)
    if now>=e['air_drop_due_at']:
        e['air_drop_due_at']=now+terms['dropIntervalMs']
        from arena_mode_rules import add_drop
        for _ in range(terms['dropBatch']):
            if e['drop_points']:add_drop(arena,arena.rng.choice(e['drop_points']),kind=arena.rng.choice(PROP_KINDS),now=now)
    return packets
