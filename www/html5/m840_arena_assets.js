export async function loadArenaAssets(catalog,hydrate){
 if(catalog.arenaPresentation)return catalog;
 const response=await fetch('./m840_event_maps_catalog.json',{cache:'default'});
 if(!response.ok)throw new Error('Không tải được bản đồ sự kiện.');
 const extra=await response.json();
 if(extra.schemaVersion!==1||extra.source?.mapSha256!=='7eecff52c2e15a313e0fdb7f359bb0e5261b6c6cd9fa13c6eaea0fc9586ab60a'||Object.keys(extra.maps).join()!=='80')throw new Error('Bản đồ sự kiện không khớp source.');
 const assets={...catalog.assets};
 for(const [logical,row] of Object.entries(extra.assets)){
  if(assets[logical]&&assets[logical].sha256!==row.sha256)throw new Error('Tài nguyên sự kiện trùng tên khác nội dung.');
  assets[logical]??=row;
 }
 const data=hydrate({...extra,assets,derivedAssets:catalog.derivedAssets});
 Object.assign(catalog.assets,data.assets);
 for(const [key,rows] of Object.entries(data.bindings)){
  if(!['mapNPCs','aiNPCs','aiArms','skills','buffs'].includes(key))throw new Error('Bảng sự kiện không hợp lệ.');
  catalog[key]??={};for(const [id,row] of Object.entries(rows))catalog[key][id]={...catalog[key][id],...row};
 }
 Object.assign(catalog.maps,data.maps);Object.assign(catalog.dependencyManifests.maps,data.dependencies);
 for(const [kind,rows] of Object.entries(data.runtime))Object.assign(catalog.dependencyManifests.runtime[kind]??={},rows);
 catalog.arenaPresentation={maps:data.hudMaps,pointIcons:data.pointIcons,fireballSprites:data.fireballSprites};
 return catalog;
}
