"""Real team challenges and a disclosed four-team knockout trial.

SQLite owns enrollment, ranks, brackets and prize outboxes. RoomHub acquires
authenticated human seats; only the shared battle transaction settles results.
"""
from datetime import datetime,timedelta
from functools import lru_cache
import json
from pathlib import Path
import threading
import uuid
from urllib.parse import urlparse

import character_progress
import guilds
import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import offline_mail
import storage

_lock=threading.RLock()


@lru_cache(maxsize=1)
def catalog():return json.loads(Path(__file__).with_name('team_competitions_catalog.json').read_text(encoding='utf-8'))


def now():
    import source_campaigns
    return source_campaigns.now()


def initialize(*,recover=False):
    with storage.connection(write=True) as db:
        for sql in (
            'CREATE TABLE IF NOT EXISTS bb_comp_parties(mode TEXT NOT NULL,team_id INTEGER NOT NULL,roster TEXT NOT NULL,ready INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(mode,team_id))',
            'CREATE TABLE IF NOT EXISTS bb_comp_ready_days(mode TEXT NOT NULL,team_id INTEGER NOT NULL,day TEXT NOT NULL,PRIMARY KEY(mode,team_id))',
            'CREATE TABLE IF NOT EXISTS bb_comp_ladder(team_id INTEGER PRIMARY KEY,position INTEGER UNIQUE NOT NULL)',
            'CREATE TABLE IF NOT EXISTS bb_comp_cups(id TEXT PRIMARY KEY,day TEXT UNIQUE NOT NULL,phase TEXT NOT NULL,teams TEXT NOT NULL,terms TEXT NOT NULL,winner INTEGER)',
            'CREATE TABLE IF NOT EXISTS bb_comp_matches(id TEXT PRIMARY KEY,kind TEXT NOT NULL,phase TEXT NOT NULL,team_a INTEGER NOT NULL,team_b INTEGER NOT NULL,roster TEXT NOT NULL,terms TEXT NOT NULL,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,room_id INTEGER UNIQUE,cup_id TEXT,round INTEGER NOT NULL DEFAULT 0,winner INTEGER,ended_at INTEGER,eligible INTEGER NOT NULL DEFAULT 0)',
            'CREATE TABLE IF NOT EXISTS bb_comp_awards(profile_id INTEGER NOT NULL,award_key TEXT NOT NULL,label TEXT NOT NULL,rewards TEXT NOT NULL,exp INTEGER NOT NULL,created_at INTEGER NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(profile_id,award_key))',
            'CREATE TABLE IF NOT EXISTS bb_comp_mail_exp(mail_id TEXT PRIMARY KEY,profile_id INTEGER NOT NULL,amount INTEGER NOT NULL)',
            'CREATE TABLE IF NOT EXISTS bb_comp_weeks(week TEXT PRIMARY KEY,terms TEXT NOT NULL,closed_at INTEGER)',
            'CREATE TABLE IF NOT EXISTS bb_comp_requests(profile_id INTEGER NOT NULL,operation_id TEXT NOT NULL,intent TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(profile_id,operation_id))'):
            db.execute(sql)
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_award_outbox ON bb_comp_awards(mail_id,attempted_at)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_match_a ON bb_comp_matches(phase,team_a)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_match_b ON bb_comp_matches(phase,team_b)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_match_recent ON bb_comp_matches(created_at DESC,id DESC)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_match_cup ON bb_comp_matches(cup_id,round,id)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_match_week ON bb_comp_matches(kind,phase,eligible,ended_at)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_comp_award_profile ON bb_comp_awards(profile_id,created_at DESC,award_key)')
        if recover:
            db.execute("UPDATE bb_comp_matches SET phase='cancelled' WHERE phase IN ('offered','queued','active')")
            db.execute("UPDATE bb_comp_cups SET phase='cancelled' WHERE phase='active'")
            db.execute('UPDATE bb_comp_parties SET ready=0')


def is_open(mode,stamp):
    t=datetime.fromtimestamp(stamp,events.VN);minute=t.hour*60+t.minute
    return (1200<=minute<1262) if mode=='ladder' else t.weekday() in (5,6) and 1140<=minute<1200


def week(stamp):
    t=datetime.fromtimestamp(stamp,events.VN);return (t-timedelta(days=t.weekday())).strftime('%Y-%m-%d')


def _captain(db,profile,team):
    g=guilds.guild(db,team['guild'])
    return bool(g and profile in (team['leader'],g['leader'],g['vice']))


def _busy(db,team):
    return bool(db.execute("SELECT 1 FROM bb_comp_matches WHERE phase IN ('offered','queued','active') AND (team_a=? OR team_b=?)",(team,team)).fetchone())


def _ready(db,p):
    return bool(p and p['ready'] and db.execute('SELECT 1 FROM bb_comp_ready_days WHERE mode=? AND team_id=? AND day=?',(p['mode'],p['team_id'],datetime.fromtimestamp(now(),events.VN).strftime('%Y-%m-%d'))).fetchone())


def _party(db,mode,team):return db.execute('SELECT * FROM bb_comp_parties WHERE mode=? AND team_id=?',(mode,team)).fetchone()


def _roster(db,mode,team,hub,*,ready=True):
    p=_party(db,mode,team);t=guilds.team(db,team)
    if not p or not t or ready and not _ready(db,p):raise ValueError('Đội chưa chốt đội hình.')
    roster=json.loads(p['roster'])
    if len(roster)!=5 or len(set(roster))!=5:raise ValueError('Cần đúng 5 thành viên đăng ký.')
    for ident in roster:
        member=guilds.member(db,ident)
        if not member or member['team']!=team or member['guild']!=t['guild'] or not hub.available(ident):raise ValueError('Thành viên đã đổi đội hoặc không còn ở sảnh.')
        with storage.for_profile(ident):
            if character_progress.snapshot(db,guilds.state_for(db,ident))['level']<5:raise ValueError('Mỗi thành viên cần cấp 5.')
    return roster


def _new_match(db,kind,a,b,left,right,stamp,*,cup=None,round=0,terms=None):
    ident='tc-'+uuid.uuid4().hex
    roster={str(p):dict(team=t,camp=c) for t,players,c in ((a,left,1),(b,right,2)) for p in players}
    if len(roster)!=10:raise ValueError('Hai đội phải có 10 người khác nhau.')
    db.execute('INSERT INTO bb_comp_matches(id,kind,phase,team_a,team_b,roster,terms,created_at,expires_at,cup_id,round) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        (ident,kind,'offered' if kind=='ladder' else 'queued',a,b,events._json(roster),events._json(terms or catalog()),stamp,stamp+catalog()['offerSeconds'] if kind=='ladder' else stamp+catalog()['selectionWaitSeconds'],cup,round))
    return ident


def _cancel(db,ident):
    row=db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(ident,)).fetchone()
    if row and row['phase'] in ('offered','queued','active'):
        db.execute("UPDATE bb_comp_matches SET phase='cancelled' WHERE id=?",(ident,))
        if row['cup_id']:db.execute("UPDATE bb_comp_cups SET phase='cancelled' WHERE id=? AND phase='active'",(row['cup_id'],))


def _award(db,profile,key,label,rewards,exp,stamp):
    mail_rewards.normalize(rewards,mail_rewards.catalog(db))
    db.execute('INSERT OR IGNORE INTO bb_comp_awards(profile_id,award_key,label,rewards,exp,created_at) VALUES(?,?,?,?,?,?)',
        (profile,key,label,events._json(rewards),exp,stamp))


def _close_weeks(db,stamp):
    current=week(stamp)
    for w in db.execute('SELECT * FROM bb_comp_weeks WHERE week<? AND closed_at IS NULL ORDER BY week',(current,)).fetchall():
        terms=json.loads(w['terms']);start=int(datetime.fromisoformat(w['week']).replace(tzinfo=events.VN).timestamp());end=start+7*86400
        played=db.execute("SELECT * FROM bb_comp_matches WHERE kind='ladder' AND phase='completed' AND eligible=1 AND ended_at>=? AND ended_at<? ORDER BY ended_at,id",(start,end)).fetchall()
        rosters={}
        for m in played:
            for team in (m['team_a'],m['team_b']):rosters[team]=[int(p) for p,r in json.loads(m['roster']).items() if r['team']==team and r.get('prizeEligible',True)]
        order=[(r['position'],r['team_id']) for r in db.execute('SELECT * FROM bb_comp_ladder WHERE position<=10 ORDER BY position') if r['team_id'] in rosters]
        for rank,team in order:
            for profile in rosters[team]:_award(db,profile,'week-'+w['week']+'-'+str(team),'BXH Đấu đội tuần '+w['week']+' · Hạng '+str(rank),terms['weekly'][str(rank)],0,stamp)
        db.execute('UPDATE bb_comp_weeks SET closed_at=? WHERE week=?',(stamp,w['week']))


def _cup(db,hub,stamp):
    day=datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d')
    if not is_open('cup',stamp) or db.execute('SELECT 1 FROM bb_comp_cups WHERE day=?',(day,)).fetchone():return
    teams=[];guild_ids=set()
    for p in db.execute("SELECT * FROM bb_comp_parties WHERE mode='cup' AND ready=1 ORDER BY team_id"):
        t=guilds.team(db,p['team_id'])
        if not t or t['guild'] in guild_ids or _busy(db,t['id']):continue
        try:roster=_roster(db,'cup',t['id'],hub)
        except ValueError:continue
        teams.append((t['id'],roster));guild_ids.add(t['guild'])
        if len(teams)==4:break
    if len(teams)<4:return
    ranks={r['team_id']:r['position'] for r in db.execute('SELECT * FROM bb_comp_ladder')}
    teams.sort(key=lambda p:(ranks.get(p[0],1<<30),p[0]));ident='cup-'+uuid.uuid4().hex;terms=catalog()
    db.execute('INSERT INTO bb_comp_cups VALUES(?,?,?,?,?,NULL)',(ident,day,'active',events._json([t for t,_ in teams]),events._json(terms)))
    for a,b in ((teams[0],teams[3]),(teams[1],teams[2])):_new_match(db,'cup',a[0],b[0],a[1],b[1],stamp,cup=ident,round=1,terms=terms)


def advance(hub=None):
    from multiplayer_rooms import HUB
    hub=HUB if hub is None else hub;stamp=now()
    with _lock:
        with storage.connection(write=True) as db:
            _close_weeks(db,stamp)
            for row in db.execute("SELECT * FROM bb_comp_matches WHERE phase IN ('offered','queued','active')").fetchall():
                room=hub.room_data(row['room_id']) if row['room_id'] else None
                if row['phase']=='active' and not room or row['phase']!='active' and row['expires_at']<=stamp:_cancel(db,row['id'])
            _cup(db,hub,stamp)
        with storage.connection() as db:queued=[dict(r) for r in db.execute("SELECT * FROM bb_comp_matches WHERE phase='queued' ORDER BY created_at,id")]
        for row in queued:
            roster=json.loads(row['roster']);ids=list(map(int,roster))
            if not all(hub.available(p) for p in ids):continue
            room=None
            try:
                with storage.connection(write=True) as db:
                    current=db.execute('SELECT phase FROM bb_comp_matches WHERE id=?',(row['id'],)).fetchone()
                    if not current or current['phase']!='queued':continue
                    for team in (row['team_a'],row['team_b']):
                        current_roster=_roster(db,row['kind'],team,hub)
                        if set(current_roster)!={int(p) for p,r in roster.items() if r['team']==team}:raise ValueError('Đội hình đã thay đổi.')
                    terms=json.loads(row['terms']);room=hub.create_competition(row['id'],[int(p) for p,r in roster.items() if r['camp']==1],[int(p) for p,r in roster.items() if r['camp']==2],terms['mapId'],terms['mode'])
                    db.execute("UPDATE bb_comp_matches SET phase='active',room_id=? WHERE id=?",(room['room_id'],row['id']))
                hub.activate_competition(room['room_id'])
            except ValueError:
                if room:hub.close_room(room['room_id'],reason='competition_cancelled')
                with storage.connection(write=True) as db:_cancel(db,row['id'])
            except BaseException:
                if room:hub.close_room(room['room_id'],reason='competition_cancelled')
                raise


def action(profile,payload,*,hub=None):
    from multiplayer_rooms import HUB
    hub=HUB if hub is None else hub
    fields={'reset':set(),'join':set(),'leave':set(),'ready':set(),'challenge':{'targetTeam'},'accept':{'matchId'},'decline':{'matchId'}}
    if not isinstance(payload,dict):raise ValueError('Yêu cầu không hợp lệ.')
    op=payload.get('action');mode=payload.get('mode');key=payload.get('operationId')
    if not isinstance(op,str) or op not in fields or mode not in ('ladder','cup') or not isinstance(key,str) or not events.ID.fullmatch(key) or set(payload)!={'action','mode','operationId'}|fields[op]:raise ValueError('Thao tác hoặc trường dữ liệu không hợp lệ.')
    if 'targetTeam' in payload and (type(payload['targetTeam']) is not int or not 1<=payload['targetTeam']<=0x7fffffff):raise ValueError('Đội đối thủ không hợp lệ.')
    if 'matchId' in payload and (not isinstance(payload['matchId'],str) or not payload['matchId'].startswith('tc-') or len(payload['matchId'])!=35):raise ValueError('Mã lượt đấu không hợp lệ.')
    intent={k:v for k,v in payload.items() if k!='operationId'}
    advance(hub)
    with _lock,storage.connection(write=True) as db:
        old=db.execute('SELECT * FROM bb_comp_requests WHERE profile_id=? AND operation_id=?',(profile,key)).fetchone()
        if old:
            if json.loads(old['intent'])!=intent:raise ValueError('Mã giao dịch đã dùng cho thao tác khác.')
            receipt=json.loads(old['result'])
        else:
            stamp=now();mine=guilds.member(db,profile);team=guilds.team(db,mine['team']) if mine else None
            if not team:raise ValueError('Bạn cần tham gia một đội Guild trước.')
            party=_party(db,mode,team['id']);roster=json.loads(party['roster']) if party else []
            if op in ('accept','decline'):
                row=db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(payload['matchId'],)).fetchone()
                if not row or row['kind']!=mode or row['phase']!='offered' or row['expires_at']<=stamp or row['team_b']!=team['id'] or not _captain(db,profile,team):raise ValueError('Lời thách đấu đã đổi hoặc bạn không có quyền xác nhận.')
                if op=='decline':_cancel(db,row['id'])
                else:
                    if not is_open(mode,stamp):raise ValueError('Ngoài giờ nhận thách đấu.')
                    for t in (row['team_a'],row['team_b']):_roster(db,mode,t,hub)
                    db.execute("UPDATE bb_comp_matches SET phase='queued',expires_at=? WHERE id=?",(stamp+catalog()['selectionWaitSeconds'],row['id']))
            else:
                if _busy(db,team['id']):raise ValueError('Đội hình đang khóa trong một lượt đấu.')
                if op=='join':
                    if not hub.available(profile):raise ValueError('Về sảnh và hủy hàng chờ/phòng khác trước.')
                    with storage.for_profile(profile):
                        if character_progress.snapshot(db,guilds.state_for(db,profile))['level']<5:raise ValueError('Cần cấp nhân vật 5.')
                    if profile not in roster:
                        if _ready(db,party) or len(roster)>=5:raise ValueError('Đội đã chốt hoặc đủ 5 người.')
                        roster.append(profile)
                    db.execute('INSERT INTO bb_comp_parties VALUES(?,?,?,0) ON CONFLICT(mode,team_id) DO UPDATE SET roster=excluded.roster',(mode,team['id'],events._json(roster)))
                    if mode=='ladder' and not db.execute('SELECT 1 FROM bb_comp_ladder WHERE team_id=?',(team['id'],)).fetchone():db.execute('INSERT INTO bb_comp_ladder VALUES(?,(SELECT COALESCE(max(position),0)+1 FROM bb_comp_ladder))',(team['id'],))
                elif op=='reset':
                    if not _captain(db,profile,team):raise ValueError('Chỉ đội trưởng được hủy đội hình.')
                    db.execute('UPDATE bb_comp_parties SET roster=?,ready=0 WHERE mode=? AND team_id=?',('[]',mode,team['id']))
                elif op=='leave':
                    if profile not in roster:raise ValueError('Bạn chưa đăng ký đội hình này.')
                    roster.remove(profile);db.execute('UPDATE bb_comp_parties SET roster=?,ready=0 WHERE mode=? AND team_id=?',(events._json(roster),mode,team['id']))
                else:
                    if not _captain(db,profile,team):raise ValueError('Chỉ đội trưởng, chủ/phó Guild được chốt hoặc thách đấu.')
                    if not is_open(mode,stamp):raise ValueError('Ngoài giờ mở sự kiện.')
                    _roster(db,mode,team['id'],hub,ready=op!='ready')
                    if op=='ready':
                        if mode=='cup' and db.execute('SELECT 1 FROM bb_comp_cups WHERE day=?',(datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d'),)).fetchone():raise ValueError('Giải hôm nay đã đủ nhánh hoặc đã kết thúc.')
                        db.execute('UPDATE bb_comp_parties SET ready=1 WHERE mode=? AND team_id=?',(mode,team['id']))
                        db.execute('INSERT OR REPLACE INTO bb_comp_ready_days VALUES(?,?,?)',(mode,team['id'],datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d')))
                    else:
                        target=payload['targetTeam'];other=guilds.team(db,target)
                        if mode!='ladder' or not other or target==team['id'] or other['guild']==team['guild'] or _busy(db,target):raise ValueError('Đối thủ không hợp lệ hoặc đang bận.')
                        positions={r['team_id']:r['position'] for r in db.execute('SELECT * FROM bb_comp_ladder')}
                        if target not in positions or not 1<=positions[team['id']]-positions[target]<=10:raise ValueError('Chỉ thách đấu trong 10 hạng phía trên.')
                        _new_match(db,mode,team['id'],target,_roster(db,mode,team['id'],hub),_roster(db,mode,target,hub),stamp)
            receipt=dict(operationId=key,rewards=[],awards=[],message='Đã ghi nhận thao tác đội thi đấu.')
            db.execute('INSERT INTO bb_comp_requests VALUES(?,?,?,?)',(profile,key,events._json(intent),events._json(receipt)))
    advance(hub)
    return dict(success=True,receipt=receipt,status=status(profile,hub=hub))


def validate_start(db,ident,states):
    row=db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(ident,)).fetchone()
    if not row or row['phase']!='active' or row['expires_at']<=now():raise ValueError('Lượt thi đấu đã hủy hoặc hết hạn bắt đầu.')
    roster=json.loads(row['roster'])
    if set(map(int,roster))!=set(states):raise ValueError('Đội hình trận không khớp đăng ký.')
    for profile,state in states.items():
        mine=guilds.member(db,profile);r=roster[str(profile)]
        if not mine or mine['team']!=r['team'] or state['room']['camp']!=r['camp']:raise ValueError('Thành viên đã đổi đội hoặc phe.')


def settle(db,ident,states,arena):
    row=db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(ident,)).fetchone()
    if not row or row['phase'] in ('completed','cancelled'):return
    if row['phase']!='active' or not arena.pk['finished']:raise ValueError('Trận thi đấu chưa có kết quả.')
    roster=json.loads(row['roster']);terms=json.loads(row['terms']);stamp=now();_close_weeks(db,stamp)
    if set(map(int,roster))!=set(states):raise ValueError('Kết quả sai đội hình.')
    if arena.pk.get('elapsed',0)<terms['minimumSeconds'] or not all(s['battle'].get('entered') for s in states.values()):_cancel(db,ident);return
    winner=row['team_a'] if arena.pk['winner']==1 else row['team_b'] if arena.pk['winner']==2 else None
    if row['kind']=='cup' and winner is None:
        cup=db.execute('SELECT * FROM bb_comp_cups WHERE id=?',(row['cup_id'],)).fetchone();seed=json.loads(cup['teams']);winner=min((row['team_a'],row['team_b']),key=seed.index)
    for profile,s in states.items():roster[str(profile)]['prizeEligible']=not bool(s['battle'].get('forfeit'))
    db.execute("UPDATE bb_comp_matches SET phase='completed',winner=?,ended_at=?,eligible=1,roster=? WHERE id=?",(winner,stamp,events._json(roster),ident))
    day=datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d')
    if row['kind']=='ladder':
        db.execute('INSERT OR IGNORE INTO bb_comp_weeks VALUES(?,?,NULL)',(week(stamp),row['terms']))
        if winner==row['team_a']:
            a=db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=?',(row['team_a'],)).fetchone()[0];b=db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=?',(row['team_b'],)).fetchone()[0]
            db.execute('UPDATE bb_comp_ladder SET position=0 WHERE team_id=?',(row['team_a'],));db.execute('UPDATE bb_comp_ladder SET position=? WHERE team_id=?',(a,row['team_b']));db.execute('UPDATE bb_comp_ladder SET position=? WHERE team_id=?',(b,row['team_a']))
        for profile,state in states.items():
            if state['battle'].get('forfeit'):continue
            n=db.execute("SELECT count(*) FROM bb_comp_awards WHERE profile_id=? AND award_key LIKE ?",(profile,'daily-'+day+'-%')).fetchone()[0]
            if n<3:
                award=terms['daily'][n];_award(db,profile,'daily-'+day+'-'+ident,'Đấu đội · Trận '+str(n+1)+' · '+str(award['exp'])+' EXP',award['rewards'],award['exp'],stamp)
    else:
        cup=db.execute('SELECT * FROM bb_comp_cups WHERE id=?',(row['cup_id'],)).fetchone()
        if cup['phase']!='active':return
        if row['round']==1:
            semis=db.execute("SELECT * FROM bb_comp_matches WHERE cup_id=? AND round=1 ORDER BY id",(row['cup_id'],)).fetchall()
            if all(m['phase']=='completed' for m in semis):
                teams=[m['winner'] for m in semis];players=[[int(p) for p,r in json.loads(m['roster']).items() if r['team']==m['winner']] for m in semis]
                _new_match(db,'cup',teams[0],teams[1],players[0],players[1],stamp,cup=row['cup_id'],round=2,terms=json.loads(cup['terms']))
        else:
            db.execute("UPDATE bb_comp_cups SET phase='completed',winner=? WHERE id=?",(winner,row['cup_id']))
            seeds=json.loads(cup['teams']);cup_terms=json.loads(cup['terms']);all_rosters={}
            for m in db.execute('SELECT roster FROM bb_comp_matches WHERE cup_id=? ORDER BY round,id',(row['cup_id'],)):
                snapshot=json.loads(m['roster'])
                for team in {r['team'] for r in snapshot.values()}:all_rosters[team]=[int(p) for p,r in snapshot.items() if r['team']==team and r.get('prizeEligible',True)]
            runner=row['team_b'] if winner==row['team_a'] else row['team_a']
            for team in seeds:
                rank=1 if team==winner else 2 if team==runner else 3
                for profile in all_rosters[team]:_award(db,profile,'cup-'+cup['id'],'Siêu giải đấu · Hạng '+str(rank),cup_terms['cupPrizes'][str(rank)],0,stamp)
            db.execute("UPDATE bb_comp_parties SET ready=0 WHERE mode='cup'")


def maintain(db,stamp):
    _close_weeks(db,stamp);changed=set()
    for r in db.execute('SELECT * FROM bb_comp_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),created_at,profile_id LIMIT 30').fetchall():
        key=(r['profile_id'],r['award_key']);db.execute('UPDATE bb_comp_awards SET attempted_at=? WHERE profile_id=? AND award_key=?',(stamp,*key));db.execute('SAVEPOINT comp_mail')
        try:
            import hashlib
            with storage.for_profile(r['profile_id']):result=offline_mail.deliver_system(db,r['profile_id'],r['label'],'Quà thi đấu đã chốt. EXP (nếu có) nhận cùng thư; luật riêng được công bố trong bảng sự kiện.',json.loads(r['rewards']),'tc-'+hashlib.sha256((str(r['profile_id'])+r['award_key']).encode()).hexdigest()[:48])
            if r['exp']:db.execute('INSERT OR IGNORE INTO bb_comp_mail_exp VALUES(?,?,?)',(result['mail_id'],r['profile_id'],r['exp']))
            db.execute('UPDATE bb_comp_awards SET mail_id=? WHERE profile_id=? AND award_key=?',(result['mail_id'],*key));db.execute('RELEASE comp_mail');changed.add(r['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO comp_mail');db.execute('RELEASE comp_mail')
            if exc.code not in ('mailbox_full','recipient_deleted','recipient_missing'):raise
    return changed


def _person(db,profile,hub):
    row=db.execute('SELECT state FROM worlds WHERE profile_id=?',(profile,)).fetchone()
    return dict(id=profile,name=json.loads(row[0]).get('name','Nhân vật') if row else 'Nhân vật đã rời game',online=bool(row and hub.available(profile)))


def status(profile,*,hub=None):
    from multiplayer_rooms import HUB
    import source_campaigns as game
    hub=HUB if hub is None else hub;advance(hub);stamp=now()
    with storage.connection() as db:
        mine=guilds.member(db,profile);team=guilds.team(db,mine['team']) if mine else None
        parties={}
        for mode in ('ladder','cup'):
            p=_party(db,mode,team['id']) if team else None
            parties[mode]=dict(ready=_ready(db,p),roster=[_person(db,i,hub) for i in json.loads(p['roster'])] if p else [],open=is_open(mode,stamp))
        board=[]
        own=db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=?',(team['id'],)).fetchone() if team else None
        own_rank=own[0] if own else 0
        for r in db.execute('SELECT * FROM bb_comp_ladder WHERE position<=50 OR position BETWEEN ? AND ? ORDER BY position',(own_rank-10,own_rank)):
            t=guilds.team(db,r['team_id']);p=_party(db,'ladder',r['team_id']);board.append(dict(teamId=r['team_id'],rank=r['position'],name=t['name'] if t else 'Đội đã giải tán',ready=_ready(db,p),busy=_busy(db,r['team_id'])))
        own_team=team['id'] if team else 0
        own_matches=list(db.execute("SELECT * FROM bb_comp_matches WHERE phase IN ('offered','queued','active') AND (team_a=? OR team_b=?) ORDER BY created_at DESC,id DESC",(own_team,own_team)))
        recent=list(db.execute('SELECT * FROM bb_comp_matches ORDER BY created_at DESC,id DESC LIMIT 30'))
        combined={r['id']:r for r in own_matches+recent}
        matches=[dict(id=r['id'],kind=r['kind'],phase=r['phase'],teamA=r['team_a'],teamB=r['team_b'],winner=r['winner'],round=r['round'],cup=r['cup_id'],expiresAt=r['expires_at']) for r in combined.values()]
        allowed=game.available(db)
        rewards=[dict(label=r['label'],exp=r['exp'],delivered=bool(r['mail_id']),rewards=game.public_rewards(json.loads(r['rewards']),allowed)) for r in db.execute('SELECT * FROM bb_comp_awards WHERE profile_id=? ORDER BY created_at DESC,award_key DESC LIMIT 20',(profile,))]
        return dict(success=True,profileId=profile,serverNow=stamp,teamNames={str(r['id']):r['name'] for r in db.execute('SELECT id,name FROM guild_teams WHERE id IN (SELECT team_id FROM bb_comp_parties)')},rules=catalog()['rules'],team=dict(id=team['id'],name=team['name'],captain=_captain(db,profile,team),busy=_busy(db,team['id'])) if team else None,parties=parties,board=board,matches=matches,rewards=rewards,
            weekly=[dict(rank=int(k),rewards=game.public_rewards(v,allowed)) for k,v in catalog()['weekly'].items()],cupToday=dict(cup) if (cup:=db.execute('SELECT id,phase,winner FROM bb_comp_cups WHERE day=?',(datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d'),)).fetchone()) else None,
            cupPrizes={k:game.public_rewards(v,allowed) for k,v in catalog()['cupPrizes'].items()},daily=[dict(exp=a['exp'],rewards=game.public_rewards(a['rewards'],allowed)) for a in catalog()['daily']])


def handle(handler,store):
    session=store.session_from_cookie(handler._cookie())
    if not session:return handler._json(401,dict(success=False,message='Vui lòng đăng nhập.'))
    try:
        import characters
        profile=characters.for_username(session['username'])
        if handler.command=='POST':
            origin=handler.headers.get('Origin')
            if origin and urlparse(origin).netloc!=handler.headers.get('Host'):return handler._json(403,dict(success=False,message='Nguồn yêu cầu không hợp lệ.'))
            result=action(profile,handler._read_json())
        else:result=status(profile)
        return handler._json(200,result)
    except ValueError as exc:return handler._json(400,dict(success=False,message=str(exc)))
