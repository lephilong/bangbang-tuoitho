# Original decoration icon and preview bindings (M873)

Read-only source check against the supplied original library at `E:\WEMAKE\BangBang`. This establishes per-item resource bindings; it does not claim the missing `icon/item` PNGs are present or byte-identical to another file.

## Item table bindings

`official_rez/zh_CN/xml/ItemTemplate_table.xml` SHA-256: `e994871b6ef5735da79c4f7cf4c0a8815e2a75b33ba6be8eef7362953d846c0c`.

| Item ID | Original `szIconPath1` (ordinary item icon) | Original `szUrl` (decoration preview) | Supplied individual icon resource |
| --- | --- | --- | --- |
| 2900009 | `midFestival.png` | `midFestival.swf` | `zh_CN/individual/icon/midFestival.swf`, SHA-256 `d1f21909550ae60c12dddebd2d6067c5e63ea5dd930f40bab83eb5cda5b95361` |
| 2900012 | `christmas.png` | `christmas.swf` | `zh_CN/individual/icon/christmas.swf`, SHA-256 `03da911fa033c775b05d3d0cfa1f56a9561f143d107e1e645a47a4de1f73d4b4` |
| 2900013 | `springFestival_2016.png` | `springFestival_2016.png` | `zh_CN/individual/icon/springFestival_2016.png`, SHA-256 `65bc02ecc8bb438e6f4f02bca21d989d79076aa80826b5acaef6f286c9688764` |

The row numbers in the original XML are 15392, 15437, and 15452 respectively. Each row has `nType=30`; `ITEM_TYPE.as` defines `ITEM_T_DECORATE=30` (SHA-256 `053bd43100630c3057bfab910c6b38ff691a41fed88a4d7036412c5269a97e9b`). The `szUrl` values are explicit per-ID source data, not inferred from filenames.

The original `zh_CN/icon/item/` files for all three `szIconPath1` values are absent from the supplied `official_rez` tree. In particular, `springFestival.png` (without `_2016`) is a separate resource and is not evidence for item 2900013.

The ordinary purchase confirmation is a distinct path: `BuyItemAskView.as` (SHA-256 `62ae2a8b82bc82b9514d4496acf61a475c4793826015814dcacc2c49a420cea3`, line 567) sets `imgIcon.source = ResourcePath.ITEM_ICON_PATH + template.szIconPath1`; `ITEM_ICON_PATH` resolves to `/icon/item/`. This is why the `szUrl` preview assets do not resolve the missing `szIconPath1` PNG dependency.

## Original preview binding

`BuyAvatarAskWindow.as` (SHA-256 `726e0b54f6254d2095019e88094455d0fc3daf35ae185358a0dacb8b3482c35e`) gets the template using `ItemTempletData.getTemplet(m_goodsStruct.templetId)`. For `ITEM_T_DECORATE`, it assigns `imgAvatar.source = ResourcePath.ORNATE_ICON_PATH + template.szUrl` (lines 76–80). `ResourcePath.ORNATE_ICON_PATH` resolves to `GlobalDef.resRoot + "/individual/icon/"` (ResourcePath.as SHA-256 `89b46c66a9c05ddcd6b35856e8f6954eee7210f417ec6935c657ceb136e49350`). `UILayer.as` constructs this view from the `GoodsStruct` in both ordinary and present purchase paths (lines 4570 and 4921; SHA-256 `887fb03c3a0837acb179ae477a6ad354890a4b4fcbe4506cea2bf32d6ea3ca0e`).

So the original source proves that these same three item IDs select the listed `individual/icon` assets for the decoration purchase preview. The mappings are `szUrl` → preview resources, not aliases for `szIconPath1`: IDs 2900009 and 2900012 point to SWFs, while 2900013 points to a PNG. This evidence can support an explicitly documented same-item preview adapter, but it does not supply the three missing ordinary item-icon PNGs or justify silently substituting preview art into ordinary icon slots.

## Scope limits

The current authenticated Dark reference check ended at login: HTTP 200 JSON returned `success=false` and the sanitized message `Sai tài khoản hoặc mật khẩu.` No gameplay bootstrap, current item registry, or current asset index was reached. This is an authentication blocker, not evidence that the live service lacks these assets. Earlier public BBP1 evidence is limited to its captured namespace and has no entries for the three `icon/item` paths.
