"""Anonymous, isolated browser replay of native sampling and OS motion changes."""
import argparse,asyncio,json,re,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright

REPO=Path(__file__).resolve().parent.parent

async def verify(page,base,import_map):
    fixture=REPO/'tests/fixtures/m849'
    async def serve(route):
        name=route.request.url.split('/')[-1].split('?')[0]
        if name not in {p.name for p in fixture.iterdir()}:
            return await route.abort()
        await route.fulfill(body=(fixture/name).read_bytes(),content_type='application/json' if name.endswith('.json') else 'image/png')
    await page.route('**/__qa_m849/*',serve)
    html=(REPO/'tests/native_bitmap_sampling_preview.html').read_text(encoding='utf-8').replace('<main></main>','<main></main><script type="importmap">'+import_map+'</script>')
    await page.route('**/__qa_sampling.html',lambda route:route.fulfill(body=html,content_type='text/html'))
    await page.emulate_media(reduced_motion='no-preference')
    await page.goto(base+'/html5/__qa_sampling.html',wait_until='domcontentloaded')
    await page.wait_for_function('window.qaResult',timeout=90000)
    result=await page.evaluate('window.qaResult')
    assert result['passed'],result
    await page.wait_for_function('motionControl.animation.dataset.animationPlaying==="true"')
    await page.evaluate('motionControl.settings.draft.settingFlag=123')
    original=await page.evaluate('JSON.stringify(motionControl.settings.draft)')
    changes=[]
    for mode in ['reduce','no-preference','reduce','no-preference']:
        await page.emulate_media(reduced_motion=mode)
        reduced=mode=='reduce'
        await page.wait_for_function('(r)=>document.querySelector("[data-testid=m849-motion-status]").dataset.reducedMotion===String(r) && motionControl.animation.dataset.animationPlaying===String(!r)',arg=reduced)
        assert await page.evaluate('JSON.stringify(motionControl.settings.draft)')==original
        changes.append({'reducedMotion':reduced,'animationPlaying':not reduced,'status':await page.locator('[data-testid=m849-motion-status]').inner_text(),'unsavedSettingsPreserved':True})
    await page.evaluate('motionControl.settings.dispose();motionControl.manager.dispose()')
    await page.emulate_media(reduced_motion='reduce')
    assert await page.locator('#settings').inner_html()==''
    result.update(motionChanges=changes,disposedWithoutRender=True,authenticatedAccountUsed=False,existingBrowserSessionUsed=False)
    return result

async def main(args):
    server=None
    if args.base_url:base=args.base_url.rstrip('/')
    else:
        import preview_lobby_hud
        server=ThreadingHTTPServer(('127.0.0.1',0),preview_lobby_hud.Handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True)
            page=await browser.new_page(viewport={'width':1200,'height':900});errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            index=await (await page.request.get(base+'/html5/index.html')).text()
            import_map=re.search(r'<script\b[^>]*type="importmap"[^>]*>(.*?)</script>',index,re.S).group(1)
            result=await verify(page,base,import_map);result['pageErrors']=errors
            args.output.parent.mkdir(parents=True,exist_ok=True)
            args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
            assert not errors,errors
            print(json.dumps({'passed':True,'pixelComparisons':len(result['results']),'motionChanges':len(result['motionChanges']),'pageErrors':errors}))
            await browser.close()
    finally:
        if server:server.shutdown();server.server_close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url');parser.add_argument('--output',type=Path,required=True)
    asyncio.run(main(parser.parse_args()))
