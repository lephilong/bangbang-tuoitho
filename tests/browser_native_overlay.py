"""Run native overlay controls without using any logged-in account or browser."""
import argparse,asyncio,json,re,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent

async def verify(page,base,import_map):
    fixture=REPO/'tests/fixtures/m850'
    async def serve(route):
        name=route.request.url.split('/')[-1].split('?')[0]
        if name not in {p.name for p in fixture.iterdir()}:return await route.abort()
        await route.fulfill(body=(fixture/name).read_bytes(),content_type='image/png' if name.endswith('.png') else 'application/json')
    await page.route('**/__qa_m850/*',serve)
    html=(REPO/'tests/native_overlay_preview.html').read_text(encoding='utf-8').replace('<main></main>','<main></main><script type="importmap">'+import_map+'</script>')
    await page.route('**/__qa_overlay.html',lambda route:route.fulfill(body=html,content_type='text/html'))
    await page.goto(base+'/html5/__qa_overlay.html',wait_until='domcontentloaded')
    await page.wait_for_function('window.qaResult',timeout=90000)
    result=await page.evaluate('window.qaResult');assert result['passed'],result
    return result

async def main(args):
    server=None
    if args.base_url:base=args.base_url.rstrip('/')
    else:
        import preview_lobby_hud
        server=ThreadingHTTPServer(('127.0.0.1',0),preview_lobby_hud.Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            index=await(await page.request.get(base+'/html5/index.html')).text()
            imports=re.search(r'<script\b[^>]*type="importmap"[^>]*>(.*?)</script>',index,re.S).group(1)
            result=await verify(page,base,imports);result.update(pageErrors=errors,existingBrowserSessionUsed=False,authenticatedAccountUsed=False)
            args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_bytes(json.dumps(result,indent=2).encode())
            assert not errors,errors
            print(json.dumps({'passed':True,'controls':sum(r['controlComparisons'] for r in result['results']),'bodyComparisons':len(result['body']),'pageErrors':errors}))
            await browser.close()
    finally:
        if server:server.shutdown();server.server_close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--base-url');parser.add_argument('--output',type=Path,required=True)
    asyncio.run(main(parser.parse_args()))
