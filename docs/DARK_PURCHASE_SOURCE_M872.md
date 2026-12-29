# M872 original Dark purchase dialog

The normal Shop now mounts the original `mxml.main.shop.ItemBuyAskFrame` at its
source size, 398×498. This replaces the manual 650×530 normal-purchase panel.
The exact descriptor SHA-256 is
`13159df422fd69a5d300b4c5f023ca3c2c358ff43f7a136f93e16a1875bea608`.

## Source and reproduction

- UI source: `ui-json.bin`, SHA-256
  `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- Plain BBP1 resource index: SHA-256
  `6ef0cef50c2e681510b7934fbc4b0c5b22fee964c56717bcfd2450c3f8b4277d`.
- Active source binding: `function mo` at character offset 1,500,623 in the
  supplied `E:/ToolLo/KiemTien/bbdark-shots/client.js`; complete source SHA-256
  `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
- Runtime catalog: `www/html5/m872_purchase_ui_catalog.json`, SHA-256
  `8ef30c66525d636ec3148e60f9f9333162615f2c6bc22da564207645aca8e64b`.
  Seven complete component records were compared with the original JSON.
- Art: 43 original PNGs, 97,272 bytes. Every runtime URL includes the first 16
  characters of its SHA-256. Catalog records retain logical paths, hashes,
  source locations and acquisition methods. Relative `sourceFile` values refer
  to `E:/WEMAKE/BangBang/official_rez`.

Some original package URLs returned 403. Those responses were respected. Exact
assets were recovered from the user's supplied original resource library and
previously verified project assets. Several local PNGs contained the same PNG
scanlines with a different deflate encoding. `tools/m872_original_png.py`
preserves those scanlines and accepts a rebuilt PNG only when the entire file
matches the expected source SHA-256. No drawing, resampling, screenshot cropping
or replacement artwork is involved. Its test fixture checks scanline identity
and CRC rejection.

The unresolved `icon_qiaoba_upitem_05.png` is the descriptor's authoring default.
The active source replaces `imgIcon` with the selected product. The adapter does
the same before displaying the dialog, including existing sprite-frame crops.
It never displays a fabricated fallback image.

## Runtime binding

Native quantity, plus/minus, payment choices, totals, confirm and close controls
retain the original component hierarchy. `CloseButton` uses the exact original
runtime `public.close` skin (24×24); it is not a replacement icon. The enclosing
1020×620 account stage supplies responsive scaling once.

The original `mo` function adds a plain status label at left 15/top 376, width
368, centered white bold 13px/19px Tahoma. That same source area displays local
quote totals, rewards and transaction status. It is not a newly designed panel.
The source overlay is `#0004`. Native gift/friends/recommend controls stay hidden
as in the active normal-Shop source path.

Local transactions retain their existing server-authoritative prepare → explicit
apply protocol, signed quote, operation identity and ambiguous-result
reconciliation. This is a compatibility adapter, not a claim that the Dark
server uses the same transaction API. Quantity/payment changes discard quotes;
a fresh user action after quote review is required to apply. Catalog completion
after navigation cannot open a stale dialog, including A → B → A navigation.
The adapter preserves current item eligibility and quantity limits.

## Cosmetic Shop adapter

Local cosmetic categories 4/7 now mount the original
`mxml.shop.CharAvatarGoodsFrame` (250×380), SHA-256
`ae386db4cc7fec9e69619ffb73c685da8aeff4e7e06e806ca2ba93c7d8b078bb`, from
the already verified M871 source catalog. Native `btnTry` and `btnBuy` replace
the manually positioned controls. The existing try/equip behavior is retained.
Ownership and affordability still come from local inventory and wallet state;
NEW ribbons require an explicit offer flag.

These categories use the same original `ItemBuyAskFrame` surface, while keeping
the existing C250 `purchaseCosmetic` transaction. This path supports one permanent
item, so its native quantity controls are disabled at one and it shows exactly
the offer's payment method. It does not fabricate a normal-Shop server quote.
The existing explicit confirmation, eligibility recheck, busy guard and stale
identity/navigation guards remain in place. As in original `mo`, the purchase
popup resolves `garage.items[itemId].icon`; the card keeps the larger character
or decoration preview. Passing that full preview to the size-free native icon
node had made it overlap the quantity and price fields; using the correct
original small item icon fixes the binding without inventing a new icon size.
Original sprite-frame crops are retained when applicable.

Open-box and recovery confirmation paths remain on their existing UI. This
integration does not verify original drop probabilities or make an all-Shop or
whole-game completion claim. Integration checks and publication evidence are
recorded separately in the M872 results report.
