# Cosmetic Shop description source check

Read-only comparison for the M873 clipping fix.

- Active source: `E:/ToolLo/KiemTien/bbdark-shots/client.js`, SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
- Original descriptor: `mxml.shop.CharAvatarGoodsFrame`, from `www/html5/m871_shop_native_ui_catalog.json`, component SHA-256 `ae386db4cc7fec9e69619ffb73c685da8aeff4e7e06e806ca2ba93c7d8b078bb`.

The active Shop row code near client.js offset 1,760,895 writes name to `lblName`, description to `txtDesc`, then hides `lblDesc` along with other unused controls. It sets `txtDesc.style.whiteSpace="normal"` near offset 1,762,250. The CharAvatar descriptor contains `lblName` and `lblDesc`; `lblDesc` has only `y:281` and no width/height. It has no `txtDesc` child. The source `text()` helper near offset 1,757,822 only updates an existing query result, so attempts to bind `txtDesc` on this component are no-ops. The sole `txtDesc` descriptor in the catalog belongs to a different Shop frame.

Accordingly, `m84_shop.js` keeps the catalog description data untouched and hides the source placeholder instead of binding long text into its unbounded label. No tooltip, extra text control, art, or geometry was added. QA should confirm text no longer crosses neighboring cards and that name, image, Try, and Buy remain available.
