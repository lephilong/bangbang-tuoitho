"""Build bounded map/asset sidecars from reviewed, unprotected source files.

Binary layouts: tankMapLib MapHeader, BlockInfoChunk, NpcInfoChunk,
RebirthChunk, PathChunk, FlagChunk, WaveScriptChunk and PropChunk.
Only plain public /rez/ resources and the committed manifest subset are used.
"""
from copy import deepcopy
import gzip
import hashlib
from io import BytesIO
import json
from pathlib import Path
import struct
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/evidence/arena_maps'
WWW = ROOT / 'www/html5'


def parse_map(data):
    at = 0

    def ints(n=1):
        nonlocal at
        if not 0 <= n <= 200000 or at + n * 4 > len(data):
            raise ValueError('Map record exceeds the input')
        result = struct.unpack_from('<' + 'i' * n, data, at)
        at += n * 4
        return result[0] if n == 1 else list(result)

    def count():
        n = ints()
        if not 0 <= n <= 20000:
            raise ValueError('Map collection is too large')
        return n

    def scripts(n):
        nonlocal at
        result = []
        for _ in range(n):
            values = ints(3)
            if at + 2 > len(data):
                raise ValueError('Truncated script string')
            size = struct.unpack_from('<H', data, at)[0]
            at += 2
            if at + size > len(data):
                raise ValueError('Truncated script string')
            text = data[at:at + size].decode('utf-8')
            at += size
            result.append(dict(type=values[0], a=values[1], b=values[2], text=text))
        return result

    header = ints(9)
    if header[0] != 1006 or header[1] not in (80, 81) or header[2:4] != [1656, 1656] or header[5] != 12:
        raise ValueError('Unreviewed map version, dimensions or identifier')
    chunks = {}
    for _ in range(header[5]):
        tag, _legacy_size = ints(2)
        n = count()
        if tag in chunks:
            raise ValueError('Duplicate map chunk')
        if tag == 2:
            rows = []
            for _ in range(n):
                row = ints(6)
                rows.append(dict(zip(('instance', 'template', 'x', 'y', 'camp', 'prop'), row), scripts=scripts(count())))
        elif tag == 9:
            paths = []
            for _ in range(n):
                start, end = ints(2)
                paths.append(dict(ends=[start, end], points=[ints(2) for _ in range(count())]))
            logics = []
            for _ in range(count()):
                ident, total = ints(2)
                edges = []
                for _ in range(total):
                    point, length = ints(2)
                    if not 0 <= length <= 1000:
                        raise ValueError('Unbounded path links')
                    edges.append(dict(id=point, next=[ints() for _ in range(length)]))
                logics.append(dict(id=ident, edges=edges))
            creates = []
            for _ in range(count()):
                values = ints(9)
                creates.append(dict(zip(('point', 'x', 'y', 'lives', 'camp', 'beginSeconds', 'intervalSeconds', 'logic', 'wave'), values),
                                    npcs=[ints() for _ in range(count())]))
            rows = dict(paths=paths, logics=logics, creates=creates)
        elif tag == 7:
            if n or count():
                raise ValueError('Happy map unexpectedly contains capture flags')
            rows = []
        elif tag == 8:
            if n:
                raise ValueError('Unreviewed zone scripts')
            rows = []
        elif tag == 10:
            rows = []
            for _ in range(n):
                wave, total = ints(2)
                rows.append(dict(wave=wave, scripts=scripts(total)))
        else:
            stride = {1: 5, 3: 3, 4: 4, 5: 3, 6: 2, 11: 5, 12: 3}.get(tag)
            if stride is None:
                raise ValueError('Unreviewed map chunk')
            rows = [ints(stride) for _ in range(n)]
        chunks[tag] = rows
    if at != len(data):
        raise ValueError('Unconsumed map bytes')
    return dict(header=header, chunks=chunks)


def number_row(row):
    def convert(v):
        if not isinstance(v, str):
            return v
        try:
            return int(v) if '.' not in v else float(v)
        except ValueError:
            return v
    return {k: convert(v) for k, v in row.items()}


def main():
    evidence = json.loads((ROOT / 'docs/evidence/ARENA_EVENTS_SOURCE.json').read_text(encoding='utf-8'))
    mapping = json.loads((SOURCE / 'fileList.json').read_text(encoding='utf-8'))
    known, bindings = {}, {}
    for name in ('m6_asset_catalog.json', 'm89_pk_catalog.json', 'm810_modes_catalog.json', 'm81314_assets_catalog.json'):
        path = WWW / name
        doc = json.loads(path.read_bytes() if path.exists() else gzip.decompress(Path(str(path) + '.gz').read_bytes()))
        known.update(doc.get('assets', {}))
        for kind, rows in doc.get('bindings', doc).items():
            if kind in ('mapNPCs', 'appearances', 'aiNPCs', 'aiArms', 'skills', 'buffs', 'sceneItems', 'exhibits'):
                bindings.setdefault(kind, {}).update(rows)
    assets, downloads = {}, []
    dest = WWW / 'assets_m840'
    dest.mkdir(exist_ok=True)

    def resolve(logical, local=None):
        if logical in assets:
            return assets[logical]
        if logical in known:
            return known[logical]
        mapped = mapping[logical]
        origins = ['https://cf4vn.bar/rez/' + mapped,
                   'https://raw.githubusercontent.com/VuongGiaKayn98/BangBang_Offline/main/www/rez/' + mapped]
        if local:
            raw = Path(local).read_bytes()
            origin = next(r['url'] for r in evidence['maps'] if r['logical'] == logical)
        else:
            failure = None
            for origin in origins:
                try:
                    with urllib.request.urlopen(urllib.request.Request(origin, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as response:
                        raw = response.read(8 * 1024 * 1024 + 1)
                    if len(raw) > 8 * 1024 * 1024:
                        raise ValueError('Asset exceeds the reviewed size bound')
                    break
                except Exception as exc:
                    failure = exc
            else:
                raise ValueError('Missing plain source asset: ' + logical) from failure
        digest = hashlib.sha256(raw).hexdigest()
        path = dest / (digest[:24] + Path(logical).suffix)
        if not path.exists():
            path.write_bytes(raw)
        row = dict(logical=logical, mapped=mapped, url='/html5/assets_m840/' + path.name,
                   exists=True, status='ready', category='original-arena-event', bytes=len(raw), sha256=digest,
                   sourceUrl=origin)
        if logical.endswith(('.jpg', '.png')):
            with Image.open(BytesIO(raw)) as image:
                image.verify()
            with Image.open(BytesIO(raw)) as image:
                row.update(width=image.width, height=image.height, mode=image.mode)
        assets[logical] = row
        downloads.append(dict(logical=logical, sha256=digest, bytes=len(raw), sourceUrl=origin))
        return row

    source_npcs = {int(r['nTemplateId']): number_row(r) for r in evidence['tables']['NpcTemplate']}
    maps, server_maps, hud_maps = {}, {}, {}
    extra_bindings = {k: {} for k in ('mapNPCs', 'aiNPCs', 'aiArms', 'skills', 'buffs', 'appearances','exhibits')}
    for n in (80,81):
        raw_bytes = (SOURCE / f'data{n}.map').read_bytes()
        parsed = parse_map(raw_bytes)
        c, header = parsed['chunks'], parsed['header']
        npcs = []
        for row in c[2]:
            if row['scripts']:
                raise ValueError('Happy obstacle has unreviewed death scripts')
            info = source_npcs[row['template']]
            entry = dict(row, hp=int(info['iHp']))
            entry.pop('scripts')
            if row['template'] == 1233:
                entry['script_only'] = True  # Decorative butterfly timeline not yet converted.
            npcs.append(entry)
            if str(row['template']) in bindings.get('mapNPCs', {}):
                continue
            if row['template'] == 1233:
                continue
            resources = {}
            for field in ('szImageFile', 'szBrokenImage1', 'szBrokenImage2', 'szBrokenImage3', 'szLeftImage', 'szDestorySwf'):
                if not info.get(field):
                    continue
                logical = 'zh_CN/npc/' + info[field]
                if logical.endswith('.swf') and logical not in known:
                    continue
                resolve(logical)
                resources[field] = dict(assetRef=logical)
            extra_bindings['mapNPCs'][str(row['template'])] = dict(info, raw=deepcopy(info),resources=resources,
                anchor={'x':-info['iImgWidth']/2,'y':-info['iImgHeight']/2},nativeWireType=3,
                anchorSource='NpcObject bitmap centers the original image')

        rectangles = lambda types: [[x-w/2, y-h/2, x+w/2, y+h/2] for x,y,w,h,kind in c[1] if kind in types]
        objects = [[r['x']-source_npcs[r['template']]['iWidth']/2, r['y']-source_npcs[r['template']]['iHeight']/2,
                    r['x']+source_npcs[r['template']]['iWidth']/2, r['y']+source_npcs[r['template']]['iHeight']/2]
                   for r in npcs if source_npcs[r['template']]['iType'] not in (51,52,53)]
        spawn = [[x,y] for camp,x,y in c[3]]
        respawn = [[x,y] for camp,x,y,index in c[4]]
        bounds = [36,36,header[2]-36,header[3]-36]
        server_maps[str(n)] = dict(width=header[2], height=header[3], bounds=bounds,
            walls=rectangles({-1})+objects, movement_walls=rectangles({-1,-2})+objects,
            spawns={'1':spawn,'2':spawn}, respawns={'1':respawn,'2':respawn}, npcs=npcs, robos=[],
            air_drops=[[x,y] for camp,x,y in c[5]], happy_paths=c[9], sourceWaves=c[10],
            sourceSha256=hashlib.sha256(raw_bytes).hexdigest())
        background = resolve(f'zh_CN/map/stage{n}.jpg')
        minimap = resolve(f'zh_CN/map/stage{n}_small.jpg')
        resolve(f'zh_CN/map/data{n}.map', SOURCE/f'data{n}.map')
        raw = number_row(next(r for r in evidence['tables']['MapTemplate'] if r['nMapId']==str(n)))
        maps[str(n)] = dict(mapId=n, width=header[2], height=header[3], bounds=bounds, cellSize=24, columns=header[2]//24,
            gridCells=c[6], blocks=c[1], staticNPCs=[dict(r,templateId=r['template'],type=source_npcs[r['template']]['iType'],
                width=source_npcs[r['template']]['iWidth'],height=source_npcs[r['template']]['iHeight'],
                blocksWalk=source_npcs[r['template']]['iType'] not in (51,52,53)) for r in npcs if not r.get('script_only')],
            raw=raw, background=dict(assetRef=background['logical']), source=dict(assetRef=f'zh_CN/map/data{n}.map'),
            spawns=spawn,respawns=respawn,robos=[], npcTemplates={}, sourceRefs=[], skillIds=[],buffIds=[],exhibitIds=[])
        hud_maps[str(n)] = deepcopy(json.loads((WWW/'m89_pk_catalog.json').read_text(encoding='utf-8'))['hudMaps']['4'])
        hud_maps[str(n)].update(mapId=n,minimap=minimap,airPoints=[],dataMapSha256=server_maps[str(n)]['sourceSha256'])
    server_maps['81']['santa_dialogs']={r['nId']:dict(delayMs=int(r['nDelayTime'])*1000,
        durationMs=int(r['iTime'])*1000,nativeText=r['szContent'],
        text='Các bạn, quà đã tới! Ai đến trước nhận trước!') for r in evidence['tables']['DialogTemplate']}
    for row in evidence['tables']['AINpcTemplate']:
        if int(row['nTemplateId']) in (2404,2405,2406,2407,2408,2409,2417,2421,2422,2424):
            extra_bindings['aiNPCs'][row['nTemplateId']] = number_row(row)
    for row in evidence['tables']['AINpcArmsTemplate']:
        if int(row['nTemplateId']) in (6130102,6130103,6130104,6130105,6130107,6130108,6130110):
            extra_bindings['aiArms'][row['nTemplateId']] = number_row(row)
    for row in evidence['tables']['SkillTemplate']:
        extra_bindings['skills'][row['nId']] = number_row(row)
    for row in evidence['tables']['BuffTemplate']:
        extra_bindings['buffs'][row['nBuffId']] = number_row(row)
    points = {}
    for template, value in zip(range(400,405),(5,10,20,30,40)):
        points[str(template)] = resolve(f'zh_CN/icon/scene/{value}.png')
    bullets = {}
    for template,name,frames in [(1040061,'putonghuoqiu.png',6),(1040071,'chaodahuoqiu.png',6),(1040091,'chaonenghuoqiu.png',8)]:
        try:
            bullets[str(template)] = dict(asset=resolve('zh_CN/tank/bullet/'+name),frames=frames)
        except ValueError:
            if template == 1040061:
                raise
            bullets[str(template)] = dict(asset=resolve('zh_CN/tank/bullet/putonghuoqiu.png'),frames=6,
                scale=2 if template==1040071 else 1,
                unverifiedVisual='Missing original '+name+'; reuse the verified ordinary fireball image')

    def logicals(value):
        found=set()
        def visit(v):
            if isinstance(v,dict):
                if v.get('assetRef'):found.add(v['assetRef'])
                if v.get('logical') and v.get('url'):found.add(v['logical'])
                for child in v.values():visit(child)
            elif isinstance(v,list):
                for child in v:visit(child)
        visit(value)
        return sorted(found)
    cast=resolve('zh_CN/swf/skills/fxstart_huoqiushu.swf')
    cast=dict(cast,derived=json.loads((ROOT/'docs/evidence/ARENA_FIREBALL_CAST_ATLAS.json').read_text('utf-8')))
    if cast['sha256']!=cast['derived']['sourceSha256']:raise ValueError('Fireball cast atlas does not match original movie')
    assets[cast['logical']]=cast
    for row in evidence['tables']['BulletExhibit']:
        ident=int(row['nBulletId'])
        if ident==316:
            gift=resolve('zh_CN/tank/bullet/libao.png')
            if (gift['width'],gift['height'])!=(720,120):raise ValueError('Unreviewed Santa gift sheet')
            extra_bindings['exhibits']['316']=dict(number_row(row),resources={
                'szBulletImage':{'assetRef':gift['logical']},
                'szExplodeFileName':{'assetRef':'zh_CN/swf/skills/normal_bullet_blow.swf'},
                'szFireEffectSwf':{'assetRef':'zh_CN/swf/skills/fxstart_atkclose.swf'}})
        if ident in (59401,59402,59403):extra_bindings['exhibits'][str(ident)]=dict(number_row(row),resources={
            'szFireEffectSwf':{'assetRef':cast['logical']},'szFireSound':{'assetRef':'zh_CN/sound/bullet/tianmahuixingquan.mp3'}})
    santa=deepcopy(bindings['appearances']['1154'])
    component=number_row(evidence['tables']['TankComponentExhibit'][0])
    external=number_row(evidence['tables']['TankExternalTemplate'][0])
    image=resolve('zh_CN/tank/body/shengdanlaoren_body.png')
    if (image['width'],image['height'])!=(1200,1200):raise ValueError('Unreviewed Santa eight-direction sheet')
    body=santa['body']
    body.update(componentId=4776,raw=component,source={'assetRef':image['logical']},resources={},
        frames=[dict(sx=(i%8)*150,sy=(i//8)*150,w=150,h=150,offsetX=-75,offsetY=-75,sourceFrame=i) for i in range(64)])
    body['directionLayout']['framesPerDirection']=8
    santa.update(externalId=1158,raw=external,cannon=None,engine=None)
    extra_bindings['appearances']['1158']=santa
    deps_by_map={str(n):logicals([maps[str(n)],[bindings.get('mapNPCs',{}).get(str(r['template']),extra_bindings['mapNPCs'].get(str(r['template']))) for r in server_maps[str(n)]['npcs']],list(points.values())]) for n in (80,81)}
    deps=[]
    runtime={}
    for key,row in extra_bindings['aiNPCs'].items():
        if key=='2406':continue  # Source appearance51 has no verified visible renderer.
        arms=extra_bindings['aiArms'][str(row['nArmsId'])]
        appearance=extra_bindings['appearances'].get(str(arms['exhibitId'])) or bindings['appearances'][str(arms['exhibitId'])]
        runtime[key]=dict(nativeSupport='ready',typedIds={'npc':[int(key)]},logicalResources=logicals(appearance),missing=[])
        deps.extend(runtime[key]['logicalResources'])
    for logical in set(deps):
        if logical not in assets and logical not in known:
            raise ValueError('Unresolved dependency: '+logical)
    # Space hook and wave already have converted original art in the base
    # catalog. Reuse those exact bindings instead of painting a fireball.
    runtime_skills={str(skill):dict(nativeSupport='ready',typedIds={'skill':[skill]},
        logicalResources=logicals(bindings['exhibits'][str(exhibit)]),missing=[])
        for skill,exhibit in ((1040171,458),(1040181,41132))}
    for skill in (1040061,1040071,1040081,1040091,1040101):runtime_skills[str(skill)]=dict(nativeSupport='ready',typedIds={'skill':[skill]},logicalResources=[cast['logical'],'zh_CN/sound/bullet/tianmahuixingquan.mp3'],missing=[])
    for skill in (1000067,1000068,1000070):
        runtime_skills[str(skill)]=dict(nativeSupport='ready',typedIds={'skill':[skill]},logicalResources=logicals(extra_bindings['exhibits']['316']),missing=[])
    deps_by_map['81']+=runtime_skills['1000068']['logicalResources']
    document=dict(schemaVersion=1, source=dict(mapSha256=server_maps['80']['sourceSha256'],
        mapHashes={k:v['sourceSha256'] for k,v in server_maps.items()},binaryDurationSeconds=header[6],tableDurationSeconds=raw['iTime'],omittedDecorations=[1233]),
        maps=maps,hudMaps=hud_maps,assets=assets,bindings=extra_bindings,
        dependencies={str(n):dict(typedIds={'npc':sorted({i for r in server_maps[str(n)]['happy_paths']['creates'] for i in r['npcs'] if str(i) in runtime})},
            logicalResources=sorted(set(deps_by_map[str(n)]+[logical for r in server_maps[str(n)]['happy_paths']['creates'] for i in r['npcs'] if str(i) in runtime for logical in runtime[str(i)]['logicalResources']])),missing=[]) for n in (80,81)},
        runtime={'npc':runtime,'skill':runtime_skills},pointIcons=points,fireballSprites=bullets)
    (ROOT/'server/arena_event_maps.json').write_bytes((json.dumps(server_maps,ensure_ascii=False,separators=(',',':'))+'\n').encode())
    (WWW/'m840_event_maps_catalog.json').write_bytes((json.dumps(document,ensure_ascii=False,separators=(',',':'))+'\n').encode())
    (ROOT/'docs/evidence/ARENA_EVENT_ASSETS.json').write_bytes((json.dumps(downloads,ensure_ascii=False,indent=2)+'\n').encode())
    print(json.dumps(dict(serverMaps=list(server_maps),newAssets=len(assets),sourceNPCs=len(runtime),logicalResources=len(set().union(*(set(v['logicalResources']) for v in document['dependencies'].values()))))))


if __name__ == '__main__':
    main()
