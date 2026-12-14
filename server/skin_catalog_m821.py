"""M821 source-backed cosmetic bindings. No DB migration or combat row changes.

Mikasa has a complete 474xxx visual kit. Pumpkin10701 reuses its 9002/9003
native geometry and base 327xxx kit; its legacy648xxx row belongs to Fire Dance.
Ownership and permanent-item checks continue through native C207.
"""
from copy import deepcopy

ITEMS = {(10000078,10648):2907813,(10000052,10701):2905221}
MIKASA_EFFECTS = {'tank': 10000078, 'skill': {'352100': 474100, '352101': 474101, '352201': 474201, '352301': 474301, '352401': 474401, '352501': 474501, '352601': 474601}, 'buff': {'352101': 474101, '352201': 474201, '352302': 474302, '352404': 474404, '352405': 474405, '352406': 474406, '352407': 474407, '352502': 474502, '352504': 474504, '352601': 474601, '352602': 474602}, 'scene': {}}
LEGACY = {10648:'Skin đang thiếu hoặc chưa xác minh đủ tài nguyên, chưa thể mặc.',
          10701:'Skin có hiệu ứng chiêu riêng, sẽ được hỗ trợ ở batch tiếp theo.'}

def effective_settings(support,effects):
    result,maps=deepcopy(support),deepcopy(effects)
    for (tank,ext),item in ITEMS.items():
        group=result.setdefault(str(tank),{})
        if not isinstance(group,dict) or group.get(str(ext)) not in (None,'ready',LEGACY[ext]):
            raise ValueError(f'M821: trạng thái skin {ext} khác nguồn đã kiểm.')
        previous=maps.get(str(ext))
        if ext==10648:
            if previous is not None and previous!=MIKASA_EFFECTS:
                raise ValueError('M821: ánh xạ Mikasa khác nguồn đã kiểm.')
            maps[str(ext)]=deepcopy(MIKASA_EFFECTS)
        elif previous is not None:
            raise ValueError('M821: Xe Bí Ngô II phải giữ bộ kỹ năng Bí Ngô gốc.')
        group[str(ext)]='ready'
    return result,maps

def item_matches(template_id,tank,exterior):
    item,pair=int(template_id),(int(tank),int(exterior))
    if pair in ITEMS:return item==ITEMS[pair]
    return item not in ITEMS.values()

def validate_source_rows(db):
    for (tank,ext),item in ITEMS.items():
        row=db.execute('SELECT nType,nContType,iReuseA,iReuseB FROM client_ItemTemplate_table WHERE nItemId=? ORDER BY _ordinal DESC LIMIT 1',(str(item),)).fetchone()
        if row is None or tuple(map(str,row))!=('29','6',str(tank),str(ext)):
            raise ValueError(f'M821: vật phẩm {item} khác nguồn đã kiểm.')
    for ext,body,cannon in [(10648,9663,9662),(10701,9003,9002)]:
        row=db.execute('SELECT nBodyId,nCrenelId FROM client_TankExternalTemplate_table WHERE nId=? ORDER BY _ordinal DESC LIMIT 1',(str(ext),)).fetchone()
        if row is None or tuple(map(str,row))!=(str(body),str(cannon)):
            raise ValueError(f'M821: ngoại hình {ext} khác nguồn đã kiểm.')
    for ext,kit in [(10648,(474100,474201,474301,474101,474401)),(10701,(648100,648201,648301,648101,648401))]:
        row=db.execute('SELECT nBullet,nSkill1,nSkill2,nSkill3,nSkill4 FROM client_TankSkinAttrTemplate_table WHERE nID=? ORDER BY _ordinal DESC LIMIT 1',(str(ext),)).fetchone()
        if row is None or tuple(map(str,row))!=tuple(map(str,kit)):
            raise ValueError(f'M821: bộ skin {ext} khác nguồn đã kiểm.')
