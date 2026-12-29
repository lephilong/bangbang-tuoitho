# Original Dark Shop purchase dialog source map

Source checked read-only: `E:/ToolLo/KiemTien/bbdark-shots/client.js` (captured 2026-12-26) and `E:/ToolLo/KiemTien/reports/bangbang-team/m871/dark-ui-source/ui-json.bin` (SHA-256 in `dark-ui-source/MANIFEST.md`). `ui-json.bin` contains original descriptors, not inferred layout.

## Normal Shop path

The original `mxml.shop.ShopFrame` descriptor is 1020×620, SHA-256 `c9032cccdcda56a983156d593a681635035f7caf931fd50905a37ccf764e1766`. In the original `Q4` ShopFrame class (client.js offset about 1,756,394), each `btnBuy` resolves its row from the nearest `data-goods-id` by matching `row.goods_id`; `confirm(row)` opens `mo(...)`. The card families used by category are `TankGoodsFrame` (tank category 2), `CharAvatarGoodsFrame` (3/9), `TankSkinGoodsFrame` (7), otherwise `ItemGoodsFrame`.

The active generic purchase component used by `mo(...)` is `mxml.main.shop.ItemBuyAskFrame`, **398×498**, descriptor SHA-256 `13159df422fd69a5d300b4c5f023ca3c2c358ff43f7a136f93e16a1875bea608`. Native IDs include:

- `lblGoodsName`, `imgIcon` for selected goods;
- `txtBuyNum`, `btnAddNum`, `btnReduceNum` for quantity;
- `frmCurrency` with `rbtnCostCash`, `rbtnCostGold` and labels `lblCostCash`, `lblGift` (a third option is cloned into `lblCostSecondCoin` if item data has >2 payment choices);
- `btnConfirm` and `btnClose`.

`mo()` initializes quantity from the passed count, caps it by remaining daily quota (`char_limit_count - char_count`, or default 999), calculates selected currency totals as price×quantity, and rejects non-integer/out-of-range quantity. Confirm calls `purchaseProduct(row, payment, quantity)` if the row has `storeId`; otherwise it calls `client.nativePurchase({kind:1, goodsId:Number(row.goods_id), ...payment}, quantity)`. This is the original native Shop path. `mxml.main.shop.TankBuyAskFrame` also exists (398×520, SHA-256 `17cf0c5c4e4e2edf2b22e46f6ec324bd1d60728692510e04ba3aefe917e4d5b0`) and `AvatarBuyAskFrame` exists (518×498, SHA-256 `9b0e21b97a7711c6471121f389dfd858601f1c50ef64eef8012e2d6255364224`), but the observed Q4 normal Shop handler explicitly instantiates `ItemBuyAskFrame`, not those alternatives.

## Bridge to this project

The source Shop row identity is `goods_id` for buying; its `template_oid` identifies the granted item/tank. Keep the native `btnBuy` bound to the selected offer, then route to this project’s `openNormalShopPurchase(ui, offer)` and existing transaction service. The project catalog likewise has distinct `goodsId` and `itemId` values. Currency payment keys are project contract values `primary`/`alternate`; `coinType` only identifies the wallet currency. The project also has `maxCount` rather than Dark's daily `char_limit_count`, so map only an explicitly verified quota. Do not derive one ID from the other.

Dark's native `btnConfirm` submits purchase immediately. This project's transaction protocol requires a non-mutating server preview followed by a separate explicit apply with a signed, expiring proof and durable operation ID. Retain this two-step safeguard when integrating the original component: the first action can request preview, and only the post-preview explicit confirmation can call apply. Closing/canceling must not call apply. Keep pending reconciliation after ambiguous responses; never retry an uncertain apply.

The public Shop query (`goodsshopquery.php`) and the `storeId`/`nativePurchase` paths are not this project's transaction API. Dark custom/event stores have separate handlers and should not be wired to the normal Shop adapter merely because they also show goods. No authenticated or purchase endpoint was called.

## Not verified

- Whether deployed Dark Shop rows always include `storeId`, and exact mapping between its payment fields and this project's `primary`/`alternate` catalog entries.
- A source-native placement for a separate server-quote review step: the original `ItemBuyAskFrame` has one immediate-confirm button. Reusing its appearance while preserving the project's required two-step preview/apply needs an integration decision and real UI review.
- Whether TankBuyAskFrame/AvatarBuyAskFrame are used in other native flows; they were not observed in the active Q4 Shop handler.
