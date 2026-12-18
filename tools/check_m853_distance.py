"""Compare the original beam atlas and the visible-strip path in an isolated Chrome tab.

Pass a populated /html5/ URL on HTTPS or localhost. Requires Python Playwright and Chrome.
The benchmark only reads static assets and creates no sessions or characters.
"""
import argparse
import json
import re
from playwright.sync_api import sync_playwright


COMPARE = r"""
async () => {
  const {SpriteSurface}=await import('./sprite_surface.js');
  const {M8BattleAssets}=await import('./m8_assets.js');
  const store=new M8BattleAssets(),catalog=await store.loadCatalog();
  const name='zh_CN/tank/bullet/swf/bullet_yemo_e.swf';
  const desc=store.derived(catalog.assets[name]);
  if(desc.mode!=='distance-frames'||desc.frames.length!==720)throw Error('Fixture changed');
  store.splitSceneEffects({manifests:[{logicalResources:[name]}]},{characters:[]},1,[name]);
  await store.stageEffectBytes();
  const surface=new SpriteSurface(document.createElement('canvas'));
  const gl=surface.gl;
  if(!gl)throw Error('WebGL unavailable');
  surface.resize(960,720,1);
  const checks=[];
  for(const index of [342,468,551,682]){
    const frame=desc.frames[index],page=frame.asset;
    const bitmap=await store.loadImage(page);
    if(!(bitmap instanceof ImageBitmap))throw Error('Bitmap path unavailable');
    const reference=new Image();
    reference.src=URL.createObjectURL(new Blob([await store.binary(page)],{type:'image/png'}));
    try { await reference.decode(); } finally { URL.revokeObjectURL(reference.src); }
    const draw=(angle,cropped)=>{
      surface.clear();
      const start=performance.now();
      const tile=cropped?surface.atlasRegion(bitmap,frame,{distance:true}):null;
      if(cropped&&!tile)throw Error('Missing distance region');
      surface.draw(tile?.image??reference,{x:480,y:360,rotation:angle,
        sx:tile?.sx??frame.sx,sy:tile?.sy??frame.sy,sw:frame.w,sh:frame.h});
      const ms=performance.now()-start;
      const pixels=new Uint8Array(960*720*4);
      gl.readPixels(0,0,960,720,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return {pixels,ms};
    };
    for(const angle of [0,Math.PI/4,Math.PI*0.72]){
      const slice=draw(angle,true),full=draw(angle,false);
      let peak=0,channels=0,visible=0;
      for(let i=0;i<full.pixels.length;i++){
        if(i%4!==3&&full.pixels[i]>70)visible++;
        const diff=Math.abs(full.pixels[i]-slice.pixels[i]);
        peak=Math.max(peak,diff);
        if(diff)channels++;
      }
      checks.push({index,angle,peak,channels,visible,fullMs:full.ms,sliceMs:slice.ms});
    }
    surface.releaseTexture(bitmap);
    surface.releaseTexture(reference);
    store.evictImage(page.url);
  }
  const staged=store.deferredEffects.map(e=>e.page.bytes);
  const remaining=surface.distanceBytes;
  surface.dispose();store.releaseScene();
  return {checks,staged,remaining,integrityFailures:store.integrityFailures};
}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base_url")
    args = parser.parse_args()
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page()
        # Use the live module versions without starting the lobby.
        base = args.base_url.rstrip("/")
        index = page.request.get(base + "/", headers={"Cache-Control": "no-cache"})
        match = re.search(r'<script\b[^>]*\btype="importmap"[^>]*>.*?</script>', index.text(), re.DOTALL)
        if not index.ok or not match:
            raise RuntimeError("Cannot read the deployed import map")
        fixture_url = base + "/m86_loading.css"
        page.route(fixture_url, lambda route: route.fulfill(
            content_type="text/html", body="<!doctype html>" + match.group()))
        page.goto(fixture_url)
        result = page.evaluate(COMPARE)
        browser.close()
    print(json.dumps(result, indent=2))
    assert len(result["checks"]) == 12 and len(result["staged"]) == 3
    assert result["remaining"] == result["integrityFailures"] == 0
    for row in result["checks"]:
        assert row["visible"] and row["peak"] <= (2 if row["angle"] else 0), row


if __name__ == "__main__":
    main()
