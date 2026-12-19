"""Map81 wave-scoped source births/dialogs and authoritative gift flight.

The source stores wave membership, birth seconds and scripts. The original
server's transition condition, birth-clock origin and throw algorithm are
unknown. Wave-relative births and1000ms flight are frozen trial policies.
"""
import math
import struct

from combat_protocol import scene


def active(arena):
    return arena.geometry.id==81 and bool((arena.pk or {}).get('arena_event',{}).get('santa'))


def install(arena):
    e=arena.pk['arena_event'];terms=arena.state['room']['arena_event']['terms']
    starts=terms['map81WaveStarts']
    if starts!=[0,120,180]:raise ValueError('Unreviewed Santa trial wave plan')
    e['santa']=dict(wave=0,begin=arena.pk['begin'],end=arena.pk['begin'],disabled_points=set(),dialogs=[],notice=None)
    e['gift_flights']=[]
    e['spawners']=[dict(definition=r,spawn_due_at=arena.pk['begin']+r['beginSeconds']*1000 if r['wave']==0 else None,spawned=False)
                   for r in arena.geometry.data['happy_paths']['creates']]


def retire(arena,now):
    packets=[]
    for actor in arena.actors.values():
        if actor.info.get('happy_santa') and actor.alive:
            actor.position=actor.position_at(now);actor.motion=None;actor.info['retired']=True
            packets.append(scene(removed=(struct.pack('<I',actor.id),)))
    return packets


def advance(arena,now):
    if not active(arena) or arena.pk['finished']:return []
    e=arena.pk['arena_event'];state=e['santa'];terms=arena.state['room']['arena_event']['terms'];packets=[]
    plan=terms['map81WaveStarts'];elapsed=max(0,now-arena.pk['begin'])
    wanted=max(i+1 for i,t in enumerate(plan) if elapsed>=t*1000)
    while state['wave']<wanted:
        state['wave']+=1;wave=state['wave'];state['begin']=arena.pk['begin']+plan[wave-1]*1000
        state['end']=arena.pk['begin']+plan[wave]*1000 if wave<len(plan) else arena.pk['end']
        state['dialogs']=[];state['notice']=None;packets+=retire(arena,now)
        for spawn in e['spawners']:
            row=spawn['definition']
            if row['wave']==wave:spawn['spawn_due_at']=state['begin']+row['beginSeconds']*1000
        script=next((r for r in arena.geometry.data['sourceWaves'] if r['wave']==wave),{'scripts':[]})
        for command in script['scripts']:
            if command['type']==5:state['disabled_points'].add(command['a'])
            elif command['type']==6:
                ident=command['a'];row=arena.geometry.data['santa_dialogs'][str(ident)]
                state['dialogs'].append(dict(id=ident,spawn_due_at=state['begin']+row['delayMs'],issued=False))
            else:raise ValueError('Unreviewed Santa wave command')
        e['revision']+=1
    for entry in state['dialogs']:
        if entry['issued'] or now<entry['spawn_due_at']:continue
        entry['issued']=True;row=arena.geometry.data['santa_dialogs'][str(entry['id'])]
        end=entry['spawn_due_at']+row['durationMs']
        if now<end:state['notice']=dict(id=entry['id'],text=row['text'],end=end);e['revision']+=1
    if state['notice'] and now>=state['notice']['end']:state['notice']=None;e['revision']+=1
    return packets


def birth_ready(arena,spawn,now):
    state=arena.pk['arena_event']['santa'];row=spawn['definition']
    return (not spawn['spawned'] and row['point'] not in state['disabled_points']
            and row['wave'] in (0,state['wave']) and spawn['spawn_due_at'] is not None and now>=spawn['spawn_due_at'])


def _packet(flight,start=None):
    start=flight['origin'] if start is None else start
    return scene(fires=(struct.pack('<IIhhhhhI',flight['id'],flight['owner'],*map(round,start),*map(round,flight['target']),flight['speed'],flight['skill']),))


def throw(arena,actor,now):
    e=arena.pk['arena_event'];terms=arena.state['room']['arena_event']['terms']
    if arena.pk['finished'] or len(e['drops'])+len(e['gift_flights'])>=terms['maxDrops']:return []
    origin=actor.position_at(now);distance=actor.info['gift_range']
    choices=[]
    for n in range(16):
        angle=n*math.pi/8;point=tuple(round(v) for v in (origin[0]+distance*math.cos(angle),origin[1]+distance*math.sin(angle)))
        if arena.geometry.can_walk_to(point):choices.append(point)
    # Placement choice is a disclosed local policy; never create unreachable
    # score cards inside the central movement-only block.
    if not choices:return []
    target=arena.rng.choice(choices);duration=actor.info['gift_lifetime_ms'];ident=arena.new_id(2)
    flight=dict(id=ident,owner=actor.id,generation=actor.generation,origin=origin,target=target,begin=now,finish=now+duration,
                skill=actor.info['gift_skill'],template=actor.info['gift_template'],speed=max(1,round(math.dist(origin,target)*1000/duration)))
    e['gift_flights'].append(flight)
    return [_packet(flight)]


def land(arena,now):
    if not active(arena) or arena.pk['finished']:return []
    from arena_mode_rules import add_drop
    e=arena.pk['arena_event'];packets=[]
    for flight in list(e['gift_flights']):
        owner=arena.actors.get(flight['owner'])
        if not owner or owner.generation!=flight['generation']:
            e['gift_flights'].remove(flight);packets.append(scene(expired_bullets=(struct.pack('<I',flight['id']),)));continue
        if now<flight['finish']:continue
        e['gift_flights'].remove(flight)
        add_drop(arena,flight['target'],template=flight['template'],value={400:5,401:10,402:20}[flight['template']],now=now)
        packets.append(scene(blown_bullets=(struct.pack('<I',flight['id']),)))
    return packets


def entry(arena,now):
    if not active(arena) or arena.pk['finished']:return []
    packets=[]
    for f in arena.pk['arena_event']['gift_flights']:
        if now>=f['finish']:continue
        ratio=max(0,min(1,(now-f['begin'])/(f['finish']-f['begin'])))
        pos=tuple(a+(b-a)*ratio for a,b in zip(f['origin'],f['target']))
        packets.append(_packet(f,pos))
    return packets


def presentation(arena):
    s=arena.pk['arena_event']['santa']
    return dict(wave=s['wave'],begin=s['begin'],end=s['end'],notice=s['notice'])
