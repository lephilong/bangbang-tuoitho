// The lobby needs source metadata and UI atlases, not combat timelines. The
// battle loader still reads the complete, unchanged m81314 source document.
export const PVE_MENU_SHA256='2fe07909af4ae9204a65a555e01be85ce554fec0b422e001b06c302586496ef4';
export const PVE_MENU_SOURCE_SHA256='e25d8a1087f04b0c884591c717042ca8bc5544dd4adb80e7e58c2a7c1ec41da8';
let pending;
export function loadPveMenuCatalog(){
  if(!pending)pending=(async()=>{
    const response=await fetch('./m852_pve_menu_catalog.json',{cache:'default'});
    if(!response.ok)throw new Error('Không tải được giao diện trợ thủ và PvE.');
    const bytes=await response.arrayBuffer();
    const transportSha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
      .map(value=>value.toString(16).padStart(2,'0')).join('');
    if(transportSha256!==PVE_MENU_SHA256)throw new Error('Dữ liệu giao diện PvE chưa khớp phiên bản.');
    const catalog=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(catalog.schemaVersion!==1||catalog.menuProjection?.version!==1
        ||catalog.menuProjection.sourceSha256!==PVE_MENU_SOURCE_SHA256||!catalog.source?.m6CatalogSha256)
      throw new Error('Nguồn dữ liệu giao diện PvE không hợp lệ.');
    catalog.rawTemplates=catalog.templates;
    return {catalog,sourceSha256:PVE_MENU_SOURCE_SHA256,transportSha256,bytes:bytes.byteLength};
  })().catch(error=>{pending=null;throw error;});
  return pending;
}
