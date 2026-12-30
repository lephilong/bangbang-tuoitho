# M876 UI source map

## Cosmetic inventory

Source: `E:\ToolLo\KiemTien\bbdark-shots\client.js`, SHA-256
`920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
The active function `v5` (corresponding to local `renderCosmeticInventory`)
begins at decoded character 916842, byte 916902. Its per-item portrait
button is at `(14,45,180,240)`, scaled `.8`, with the `inventory-equip` action,
source name alt/label and pressed state. The handler has no second permanent-item
green button. It sets the card tooltip to the full item name and displays bonus
text at `(0,237,166,24)` in 11px `#ffb795`. The local binding is
`www/html5/m84_inventory.js`; the source-aligned changes remove the extra button,
restore the card title and match the bonus text style. Empty state, Shop CTA,
lifetime label and timed-item fee remain source-matched.

## Open-box and recovery dialogs

The same active client has `mo` at decoded character 1500623, byte 1500683, which mounts
`mxml.main.shop.ItemBuyAskFrame` for an immediate normal purchase. No active
open-box or recovery handler/component was found. Local prepare/apply/reconcile
flows remain transaction adapters and are not claimed as original Dark dialogs.

## Ranked Diamond animation

The exact Dark rank-5 PNG strip remains unavailable. The verified M84 catalog
Diamond source is `section_icon_diamon.swf`, source SHA-256
`2c9b4a49584e79937a515607500c046a63a6ecb1b48479211d26017d2a7ea2ae`. Its
native movie SHA-256 is
`c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6`, with
matching source/render tag stream `b06947d0e505d44edda34974142a0b94819557318b7182456a90799247d94f21`,
40 frames at 24 fps, and no script or sound tags. `m81_profile.js` plays this
original Flash timeline only for the selected ranked type-5 row, through the
existing render-offset and menu-animation manager. This is a verified native
Flash fallback, not recovered Dark PNG-strip parity.
