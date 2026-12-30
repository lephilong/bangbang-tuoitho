# Exact item icon mapping check (M874)

Read-only check of the three original small item icons. No auth was retried, no protected bundles were fetched, and no substitute art was made.

## Correct mappings

Parsed the XML key/value siblings directly (not the prior report text) in three supplied manifests. All agree:

| Canonical logical path | Physical original fileList path |
| --- | --- |
| `zh_CN/icon/item/midFestival.png` | `zh_CN/icon/item/f52ffd4446ea832a508548ce0568902b.png` |
| `zh_CN/icon/item/christmas.png` | `zh_CN/icon/item/d90e5523b5d3dce39e54e02742b25eaa.png` |
| `zh_CN/icon/item/springFestival_2016.png` | `zh_CN/icon/item/922b9dd9b3dab3baa95b86d54552a30c.png` |

Sources: `bb_light_server/netzone_harvest/rez/fileList.xml` SHA-256 `f8acb44d6a7bfc68d580596ba4ba4ec15343bbc6f8119c097e48abe531305f38`; `bangbanglight_cache/live_data/fileList_decoded.xml` SHA-256 `5feed19ad7100bf87abb236879ff176091a062245377a6108df219cba6ecb439`; `bangbang_server_probe/fileList_decoded.xml` SHA-256 `a9794abccbc30a763abbbb7aae49d7778cefb9a01fe2624cb112e6700451af6d`. `netzone_harvest/fileList_map.json` (SHA-256 `06eed0924927a0598d6c34a647e6fcaef29035159be1ffbbd35fb9f8d86f25ba`) agrees. The conflicting `d90e5525...` string in `m873/original-icon-cache-search.md` is a typo: that name is not the XML mapping. The related JSON `m873/offline-fileList-target-mappings.json` has the correct `d90e5523...` value (SHA-256 `684c252262cce04c646cec2defc53eb63ab0ce18b6b391f7ab0b075945292a31`).

Item ID bindings are separately present in original `official_rez/zh_CN/xml/ItemTemplate_table.xml` (SHA-256 `e994871b6ef5735da79c4f7cf4c0a8815e2a75b33ba6be8eef7362953d846c0c`): 2900009 → `midFestival.png`, 2900012 → `christmas.png`, 2900013 → `springFestival_2016.png` via `szIconPath1`.

An exact physical-name search of the supplied `E:\WEMAKE\BangBang` tree found none of the three mapped PNGs. This includes the corrected `d90e5523...` name.

## Targeted public PNG checks

Only the three mapped PNG paths and known positive item-icon controls were requested; redirects were not followed.

| Reference | Targets | Positive controls | Result |
| --- | --- | --- | --- |
| `bangbang43.space/rez` | `midFestival` 404; `christmas` 200 but 66 bytes, SHA-256 `15752b3ad5b18011a50e5add45aa354770b75c07f859ec7c8c801fe49add8134`; `springFestival_2016` 404 | mapped `springFestival.png` 200, 100×100 PNG; `boy002.png` 200, 180×240 PNG | The `christmas` response has a PNG signature and 1×1 IHDR, but its IDAT zlib stream fails to decode (`incorrect data check`). It is not a usable original icon. The old typo candidate `d90e5525...` returns 404; the correct fileList candidate is `d90e5523...`. |
| `bangbangdark.com/rez` | all 3 returned 404 | both controls returned 404 | Endpoint is not a positive-control path; no absence claim. |
| `netzone.id.vn/rez` | all 3 returned 404 | both controls returned 404 | Endpoint is not a positive-control path; no absence claim. |
| `bangbang.goltong.io.vn/rez` (our project site) | all 3 returned 404 | both controls returned 200 with valid PNG dimensions | This is a useful own-site control, not the old external reference. |
| `raw.githubusercontent.com/VuongGiaKayn98/BangBang_Offline/main/www/rez` (old offline reference) | all 3 returned 404 | mapped `springFestival.png` returned 200, 100×100 PNG | Exact old-reference files not present at that path. |

## Conclusion

The typo is resolved in favor of `d90e5523...` by four source manifests. No usable exact original PNG bytes were found locally or in these targeted public checks. The 66-byte 1×1 response is invalid image data and is not an asset. Runtime/current Dark item bindings remain unverified because the authorized reference login was denied in M873; these results do not claim global absence from the live game.

## Additional user-provided references

- `https://bangbangunit.unitglobalvn.com/game_ruffle` returned HTTP 302 to `/login?next=/game_ruffle`. No authentication or redirect follow-up was attempted.
- `https://cf4vn.bar/` returned public landing HTML titled “Bang Bang 4VN”. Its references were UI/site artwork and scripts; there was no public `rez`, `fileList`, or game asset manifest in the HTML.
- The three exact mapped PNG paths under `https://cf4vn.bar/rez/zh_CN/icon/item/` and one mapped positive control (`springFestival.png`) all returned the same 66-byte, 1×1 PNG, SHA-256 `15752b3ad5b18011a50e5add45aa354770b75c07f859ec7c8c801fe49add8134`. Since the positive control also resolves to this same invalid placeholder, these responses do not establish original assets. This byte sequence is the same undecodable 1×1 body observed at the 43 reference.
