# Bang Bang Dark native Shop pilot — M871

This change replaces hand-built normal Shop item cards with original Dark GoodsFrame components and local PNGs. The surrounding Shop shell, product data and transaction flow remain the project’s implementation.

## Provenance

- Original public `ui.json`: `https://bangbangdark.com/p/7b0a2fa5bfab143412d3f813394fbc67.bin`, SHA-256 `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- Original public `assets.bin`: `https://bangbangdark.com/assets.bin`, SHA-256 `6ef0cef50c2e681510b7934fbc4b0c5b22fee964c56717bcfd2450c3f8b4277d`.
- Original client capture `client.js`: `E:\ToolLo\KiemTien\bbdark-shots\client.js`, captured 2026-12-26. Shop class slice SHA-256 `2b83c0f5e766e4162d9ffa207b9c2714b2cdfb98a52e83bfe6aa55d23f9f9ed7`; compact render slice SHA-256 `a0accc28d9b765c16bab6bb3a4641b2bd849a916022653452ff1b54c171e7975`.
- Component hashes, sizes, image package/index mappings, local image URLs and exact PNG SHA-256 values are recorded in `www/html5/m871_shop_native_ui_catalog.json`. The catalog includes the source hashes and generation time in UTC. Images are served locally from `www/html5/assets_m871/`.

## Scope and verification

The native card mapping, text/icon/currency binding, conditional `is_new` ribbon and 24-pixel price-label adjustment follow the original class/render source. Existing purchase preview, cancel and explicit confirmation handlers remain in place. Card buttons resolve within their own GoodsFrame; tank previews retain the project’s animation.

Currency art resolves through the original M84 resource map (`money`, `diamond`, `coupon`); the second price/currency pair stays hidden as in the captured Dark renderer. Runtime image URLs include a source-SHA query version to bypass predeployment negative CDN entries; original PNG bytes are unchanged. The generator retains this URL rule.

The original Dark `ItemBuyAskFrame` descriptor and invocation have been found, but that dialog has not been integrated; its exact payment/quota mapping remains unverified parity work. Other shop branches retain their existing UI. The `is_new` ribbon appears only when the current offer contains that explicit source field. Project product data, prices and reward rules were not changed.

`node --check` and 15 focused Node tests pass. Headless browser QA passed at 1280×800, 1024×768 and 800×600 with six cards, loaded images, no overlap/clipping, and preview/cancel without applying or purchasing. Final public-only M871a QA also covered recommendations, Tank, Skin and gift-filter currency bindings; full JavaScript suite331 passes.
