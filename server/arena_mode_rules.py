"""Shared event arena construction and source individual-score notifications."""
import json
import math
import struct

from combat_data import table_row
from combat_math import D
from combat_protocol import scene
from robo_actions import RoboActions
from battle_runtime import DIRECTIONS

STATE_PACKET = 60010  # HTML5 arena-events-v1 presentation extension, never input.


def context(arena):
    return arena.state['room'].get('arena_event')


def is_happy(arena):
    return bool(context(arena) and context(arena)['mode'] == 'happy')


def is_fireball(arena):
    return bool(context(arena) and context(arena)['mode'] == 'fireball')


class HappySanta(RoboActions):
    """Invulnerable source Santa carrier; wave sequencing is published policy."""
    def __init__(self,arena,ident,info,camp,spawn):
        super().__init__(arena,ident,info,camp,spawn)
        row=table_row('AINpcTemplate_table.xml',nTemplateId=info['npc_template'])
        arms=table_row('AINpcArmsTemplate_table.xml',nTemplateId=int(row['nArmsId']))
        if arms['szAIScript']!='suicide01_ai' or D(arms['fHpCoef'])!=-1:raise ValueError('Unreviewed Santa carrier')
        skill=table_row('SkillTemplate_table.xml',nId=int(arms['nSkillId']))
        effect=table_row('EffectTemplate_table.xml',nId=int(skill['fEffect']))
        item=int(effect['fEffectVal'])
        if int(effect['iEffect'])!=52 or item not in (400,401,402):raise ValueError('Unreviewed Santa gift effect')
        self.stats.update(iHp='-1',iMp='0',iSpeed=arms['iSpeed'],iFireInterv=arms['iFireInterv'])
        self.hp=self.max_hp=D(-1);self.last_speed=int(arms['iSpeed'])
        self.info.update(happy_npc=True,happy_santa=True,mascot=True,name=row['szName'],hp=-1,max_hp=-1,
            gift_template=item,gift_interval_ms=int(arms['iFireInterv']),gift_skill=int(arms['nSkillId']),
            gift_range=int(skill['iRange']),gift_lifetime_ms=int(skill['iLifeTime']),retired=False)
        self.next_tick_at=arena.clock()+self.info['gift_interval_ms']

    @property
    def alive(self):return not self.info.get('retired',False)
    def is_untargetable(self):return True
    def damage_immune(self,school,now):return True
    def commit_hp(self,hp,now,*,critical=False):return []

    def patrol(self,now):
        if self.motion and self.motion[3]>now:return []
        self.position=self.position_at(now);self.motion=None
        from bot_ai import decide_robo
        brain={};decide_robo(self.arena,self,brain,[],now)
        dest=brain.get('goal',self.position)
        distance=math.dist(self.position,dest)
        if distance<1:return []
        # Source Santa starts inside map81's movement-only central block.
        # This carrier follows only its authored route, separately from the
        # tank walking navigator. Player and ordinary-NPC collisions persist.
        step=tuple(round(a+(b-a)*min(1,24/distance)) for a,b in zip(self.position,dest))
        dx,dy=(b-a for a,b in zip(self.position,step))
        direction=DIRECTIONS.index(((dx>0)-(dx<0),(dy>0)-(dy<0)))
        speed=int(self.stats['iSpeed'])
        self.motion=(self.position,step,now,now+max(1,round(math.dist(self.position,step)*1000/speed)));self.motion_kind=0
        return [scene(moves=(struct.pack('<IhhhBB',self.id,*self.position,speed,direction,0),))]


class HappyNpc(RoboActions):
    """Native non-counterattacking neutral actor, with source route and stats."""
    def __init__(self, arena, ident, info, camp, spawn):
        super().__init__(arena, ident, info, camp, spawn)
        row = table_row('AINpcTemplate_table.xml', nTemplateId=info['npc_template'])
        arms = table_row('AINpcArmsTemplate_table.xml', nTemplateId=int(row['nArmsId']))
        # Happy uses the legacy 1010/1035/2035/3025 level rows, which lack
        # the later PvE penetration columns. Do not pass them through PvE's
        # role/quality rebalance. Absent legacy penetration stays zero.
        level=table_row('AINpcLevelTemplate_table.xml',nLevelId=int(row['nLevelId']))
        for stat,field,coef in (('iHp','iHp','fHpCoef'),('iAttack','iBdAtk','fBdAtkCoef'),('iEgAtk','iEgAtk','fEgAtkCoef'),('iArmor','iBdArmor','fBdArmorCoef'),('iEgArmor','iEgArmor','fEgArmorCoef'),('iCentesis','iBdCtsis','fBdCtsisCoef'),('iEgCtsis','iEgCtsis','fEgCtsisCoef')):
            self.stats[stat]=str(D(level.get(field) or '0')*D(arms.get(coef) or '1'))
        self.stats.update(iSpeed=arms['iSpeed'], iFireInterv=arms['iFireInterv'], nFireRange='0', iMp='0')
        self.hp = self.max_hp = D(self.stats['iHp'])
        if self.max_hp <= 0 or arms['szAIScript'] != 'no_cotatk_ai':
            raise ValueError('Unreviewed Happy NPC behavior')
        self.info.update(happy_npc=True, mascot=True, name=row['szName'], hp=math.ceil(self.hp), max_hp=math.ceil(self.max_hp),
                         happy_respawn_ms=int(row['iRelive']), happy_drop=int(row.get('iDropId') or 401))
        self.last_speed = int(self.stats['iSpeed'])

    def _respawn(self,now,generation):
        state=(self.arena.pk or {}).get('arena_event',{}).get('santa')
        if state and self.info['point'] in state['disabled_points']:return []
        return super()._respawn(now,generation)


def construct(arena, classes):
    config = context(arena)
    terms, mode = config['terms'], config['mode']
    if mode == 'happy' and arena.geometry.id not in (80,81) or arena.geometry.id != terms['mapId']:
        raise ValueError('Event arena and geometry disagree')
    members = arena.state.get('multiplayer_players', [])
    if not terms['minimumPlayers'] <= len(members) <= terms['maximumPlayers']:
        raise ValueError('An event arena needs its authenticated shared roster')
    arena.actors = {}
    indices = {1: 0, 2: 0}
    for spawn_index,member in enumerate(members):
        ident, state = member['object_id'], member['state']
        original_camp = member['camp']
        camp = ident + 2 if mode == 'happy' else original_camp
        info = dict(acct_id=state['char_id'], name=state['name'], tank_id=state['tank_id'],
                    tank_level=state['tank_level'], tank_strength=state.get('tank_strength', 0),
                    tank_ext=state.get('tank_ext', 0), human=True, human_profile_id=state['char_id'],
                    object_id=ident, spawn_index=spawn_index if mode=='happy' else indices[original_camp],
                    in_room=not state.get('multiplayer_left', False))
        for source, target in (('crystal_build','crystals'),('military_build','military'),('guild_build','guild'),('booster_build','booster')):
            if state.get(source):
                info[target] = state[source]
        spawn = arena.geometry.spawn(1, spawn_index) if mode=='happy' else arena.geometry.spawn(original_camp, indices[original_camp])
        arena.actors[ident] = classes[state['tank_id']](arena, ident, info, camp, spawn)
        indices[original_camp] += 1
    arena.player = arena.actors[1]
    arena.bot = next(a for a in arena.actors.values() if a.id != 1)
    from pk_rules import initialize
    initialize(arena, arena.clock())
    arena.pk['end'] = arena.pk['begin'] + terms['durationSeconds'] * 1000
    arena.pk['arena_event'] = dict(mode=mode, points={a.id:0 for a in arena.actors.values()},
        drops={}, neutral_hits={}, spawners=[], flights=[], loadouts={}, areas=[], revision=1, sent_revision=0)
    arena.pk['intro_until'] = arena.clock()+3000
    arena.pk['intro_buffs'] = [(a.id,arena.new_id(6),arena.new_id(6),arena.new_id(6)) for a in arena.actors.values()]
    from map_objects import install
    install(arena)
    if mode == 'happy':
        first = {}
        santa=[]
        for row in arena.geometry.data['happy_paths']['creates']:
            if row['npcs'] and row['npcs'][0] in (2421,2422,2424):
                santa.append(row);continue
            # 2406 points to appearance51 with no body/cannon in the available
            # source. Do not create an invisible damageable NPC as a substitute.
            if not row['npcs'] or row['npcs'][0] not in (2404,2405,2407,2408,2409,2417):
                continue
            if row['point'] not in first or row['beginSeconds'] < first[row['point']]['beginSeconds']:
                first[row['point']] = row
        arena.pk['arena_event']['spawners'] = [dict(definition=r, spawn_due_at=arena.pk['begin']+r['beginSeconds']*1000, spawned=False) for r in sorted([*first.values(),*santa],key=lambda r:r['beginSeconds'])]
        if arena.geometry.id==81 and terms.get('map81WaveStarts'):
            import santa_rules
            santa_rules.install(arena)
        from bot_ai import Navigation
        arena.navigation = Navigation(arena.geometry)
        arena.bot_attacks = True  # Only non-attacking neutral patrols; no human-slot bots.
        arena.queue(arena.pk['intro_until']+200, arena._pk_tick)
    else:
        arena.bot_attacks = False
        import fireball_rules
        fireball_rules.install(arena)
    for actor in arena.actors.values():
        arena.queue(arena.pk['intro_until'], actor.on_spawn)
    arena.queue(arena.pk['intro_until'], arena._map_tick)


def score_order(arena):
    points = arena.pk['arena_event']['points']
    return sorted(arena.pk['stats'], key=lambda i:(-points[i],arena.actors[i].info['acct_id']))


def scores_packet(arena):
    e = arena.pk['arena_event']
    # Native OneObjScore uses account ID and fixed-point thousandths.
    return 1573, struct.pack('<H',len(e['points']))+b''.join(
        struct.pack('<Ii',arena.actors[i].info['acct_id'],min(2147483647,score*1000)) for i,score in e['points'].items())


def state_packet(arena):
    e = arena.pk['arena_event']
    values = dict(v=1,sceneId=arena.scene_id,mode=e['mode'],begin=arena.pk['begin'],end=arena.pk['end'],
        drops=[dict(id=i,kind=r['kind'],template=r.get('template',0),value=r.get('value',0),x=r['pos'][0],y=r['pos'][1],end=r['end']) for i,r in e['drops'].items()],
        lava=e.get('lava',[]),areas=[dict(x=r['pos'][0],y=r['pos'][1],radius=r['radius'],end=r['end']) for r in e['areas']],
        loadouts=[dict(objectId=i,q=r.get('q',1040061),qUses=r.get('q_uses',0),space=r.get('space','')) for i,r in e['loadouts'].items()])
    if e.get('santa'):
        from santa_rules import presentation
        values['santa']=presentation(arena)
    body=json.dumps(values,separators=(',',':'),ensure_ascii=False).encode()
    if len(body)>16000:
        raise ValueError('Event presentation exceeded its bounded contract')
    return STATE_PACKET,body


def entry_packets(state, arena, player):
    from battle_entry import self_snapshot_packets, actor_info
    from pk_rules import static_packets, score_packets
    now=arena.clock()
    others=[actor_info(a,now) for a in arena.actors.values() if a is not player and not a.info.get('npc_template')]
    packets=[(1586,struct.pack('<IB',max(0,arena.pk['begin']//1000),0))]+self_snapshot_packets(state,player)
    packets += [(1551,struct.pack('<H',len(others))+b''.join(others))]+static_packets(arena)
    packets += [a.snapshot(now) for a in arena.actors.values() if a.info.get('happy_npc') and a.alive]
    packets += score_packets(arena)+[state_packet(arena)]
    remaining=arena.pk.get('intro_until',0)-now
    if remaining>0:
        packets += [(1558,struct.pack('<IIIBII',actor,template,ident,1,actor,remaining))
                    for actor,*ids in arena.pk.get('intro_buffs',[]) for template,ident in zip((50353,336302,4083),ids)]
    if is_fireball(arena):
        import fireball_rules
        packets += fireball_rules.entry(arena,player)
    return packets


def add_drop(arena, pos, *, kind='points', template=400, value=5, now=None):
    terms=context(arena)['terms'];e=arena.pk['arena_event']
    # A Santa gift already in flight owns one slot until it lands/expires.
    # Other drops cannot consume that slot and make the gift vanish on landing.
    if len(e['drops'])+len(e.get('gift_flights',()))>=terms['maxDrops'] or arena.pk['finished']:
        return
    now=arena.clock() if now is None else now
    ident=arena.new_id(4)
    e['drops'][ident]=dict(pos=tuple(pos),kind=kind,template=template,value=value,end=now+terms['dropLifetimeMs'])
    e['revision']+=1


def obstacle_drop(arena,pos):
    if is_happy(arena) and arena.rng.random()<context(arena)['terms']['obstacleDropChance']:
        add_drop(arena,pos,now=getattr(arena,'event_now',None) or arena.clock())
    return []


def neutral_hit(arena,target,before,now):
    if not is_happy(arena) or not target.info.get('happy_npc') or target.hp>=before:
        return
    credit=getattr(target,'damage_credit',None)
    source=arena.actors.get(credit[0]) if credit else None
    if not source or source.id not in arena.pk['stats'] or source.generation!=credit[1]:
        return
    e=arena.pk['arena_event'];terms=context(arena)['terms']
    ready=e['neutral_hits'].setdefault(target.id,dict(next_tick_at=0))
    if now<ready['next_tick_at']:
        return
    ready['next_tick_at']=now+terms['neutralHitGapMs']
    if arena.rng.random()<terms['neutralHitDropChance']:
        template=target.info['happy_drop']
        if template not in range(400,405):template=401
        add_drop(arena,target.position_at(now),template=template,value=(5,10,20,30,40)[template-400],now=now)


def happy_death(arena,victim,now):
    pk=arena.pk
    if pk['finished'] or victim.id not in pk['stats']:
        return []
    e=pk['arena_event'];order=score_order(arena);credit=getattr(victim,'damage_credit',None)
    killer=arena.actors.get(credit[0]) if credit else None
    pk['stats'][victim.id][0]+=1
    packets=[]
    if killer and killer.id!=victim.id and killer.id in pk['stats'] and killer.generation==credit[1]:
        pk['stats'][killer.id][1]+=1;pk['stats'][killer.id][2]+=1
        terms=context(arena)['terms']
        if e['points'][victim.id]>0 and (not e['points'][killer.id] or order.index(victim.id)<order.index(killer.id)):
            gained=min(terms['bountyMaximum'],terms['bountyBase']+math.floor(e['points'][victim.id]*terms['bountyScoreRate']))
            e['points'][killer.id]=min(2000000,e['points'][killer.id]+gained)
            e['revision']+=1
        skill=int(table_row('TankBaseTemplate_table.xml',nTankId=killer.info['tank_id'])['nBullet'])
        packets.append((1566,struct.pack('<IIIhhBBBBH',killer.id,victim.id,skill,*victim.position_at(now),1,1,0,0,0)))
    pk.setdefault('contributors',{}).pop(victim.id,None)
    from pk_rules import score_packets
    return packets+score_packets(arena)


def tick(arena,now):
    if arena.pk['finished']:return []
    e=arena.pk['arena_event'];packets=[]
    if now>=arena.pk.get('intro_until',0):
        packets += [(1559,struct.pack('<II',actor,ident)) for actor,*ids in arena.pk.pop('intro_buffs',[]) for ident in ids]
    if e['mode']=='happy':
        if e.get('santa'):
            import santa_rules
            packets+=santa_rules.advance(arena,now)+santa_rules.land(arena,now)
        for spawn in e['spawners']:
            if e.get('santa'):
                from santa_rules import birth_ready
                if not birth_ready(arena,spawn,now):continue
            elif spawn['spawned'] or now<spawn['spawn_due_at']:
                continue
            definition=spawn['definition'];paths=arena.geometry.data['happy_paths']
            logic=next(r['edges'] for r in paths['logics'] if r['id']==definition['logic'])
            info=dict(npc_template=definition['npcs'][0],template=definition['npcs'][0],point=definition['point'],logic=logic,paths=paths['paths'])
            ident=arena.new_id(5)
            if definition['npcs'][0] in (2421,2422,2424):
                for old in arena.actors.values():
                    if old.info.get('happy_santa') and old.alive:
                        old.info['retired']=True;old.motion=None
                        packets.append(scene(removed=(struct.pack('<I',old.id),)))
                actor=HappySanta(arena,ident,info,0,(definition['x'],definition['y']))
                actor.next_tick_at=now+actor.info['gift_interval_ms']
            else:actor=HappyNpc(arena,ident,info,0,(definition['x'],definition['y']))
            arena.actors[ident]=actor;spawn['spawned']=True
            packets.append(actor.snapshot(now))
        for actor in arena.actors.values():
            if actor.info.get('happy_santa') and actor.alive:
                packets+=actor.patrol(now)
            if actor.info.get('happy_santa') and actor.alive and now>=actor.next_tick_at:
                actor.next_tick_at=now+actor.info['gift_interval_ms']
                if e.get('santa'):
                    packets+=santa_rules.throw(arena,actor,now)
                else:
                    template=actor.info['gift_template']
                    add_drop(arena,actor.position_at(now),template=template,value={400:5,401:10,402:20}[template],now=now)
    else:
        import fireball_rules
        packets += fireball_rules.tick(arena,now)
    if arena.pk['finished']:return packets
    humans=sorted((a for a in arena.actors.values() if a.id in arena.pk['stats'] and a.alive and not a.in_stasis()),key=lambda a:a.id)
    for ident,drop in list(e['drops'].items()):
        if now>=drop['end']:
            del e['drops'][ident];e['revision']+=1;continue
        actor=next((a for a in humans if math.dist(a.position_at(now),drop['pos'])<=context(arena)['terms']['pickupRadius']
                    and arena.geometry.wall_contact(a.position_at(now),drop['pos']) is None),None)
        if actor is None:continue
        del e['drops'][ident];e['revision']+=1
        if e['mode']=='happy':
            e['points'][actor.id]=min(2000000,e['points'][actor.id]+drop['value']);packets.append(scores_packet(arena))
        else:
            import fireball_rules
            packets += fireball_rules.pickup(arena,actor,drop,now)
    if e['revision']!=e['sent_revision']:
        packets.append(state_packet(arena));e['sent_revision']=e['revision']
    return packets


def finish_happy(arena,now):
    pk=arena.pk
    if pk['finished']:return []
    pk['finished']=True;pk['elapsed']=max(0,min(context(arena)['terms']['durationSeconds'],(now-pk['begin'])//1000))
    order=score_order(arena);top=order[0]
    pk['winner']=arena.actors[top].camp if pk['arena_event']['points'][top]>0 else 0
    for actor in arena.actors.values():
        actor.position=actor.position_at(now);actor.motion=None
    arena.pending.clear()
    from pk_rules import settlement
    return [scores_packet(arena),state_packet(arena),settlement(arena)]
