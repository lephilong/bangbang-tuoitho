# M877 bounded original asset hash check

No public/authenticated access was retried, no bundles or audio were read, and no substitute art was used. This pass tested known FileList physical names against original PNG content and local image inventories.

## Physical 32-hex names are content MD5s

The original FileList maps `zh_CN/gui_summer/controls/vip/VIP1.png` to physical `zh_CN/gui_summer/controls/vip/9a83ef8a09a4143a84386a940cb684a8.png`. The user-provided original `official_rez/zh_CN/gui_summer/controls/vip/VIP1.png` is 2,388 bytes with MD5 `9a83ef8a09a4143a84386a940cb684a8` and SHA-256 `de408a48cc69def71d2e606e31a23297a0809ef8d800df0bd5352fddbe31d07c`. MD5 of its logical path string is `ee8b7e84c714f60a71d17b9638099529`, so the physical name matches the file bytes, not the logical path. The AS3 `FileListTemplet` record also separates `path` from `md5Path` and `size`.

## Three shop icon content hashes

The source mappings established in M874 remain:

| Logical source icon | FileList physical content MD5 |
| --- | --- |
| `zh_CN/icon/item/midFestival.png` | `f52ffd4446ea832a508548ce0568902b` |
| `zh_CN/icon/item/christmas.png` | `d90e5523b5d3dce39e54e02742b25eaa` |
| `zh_CN/icon/item/springFestival_2016.png` | `922b9dd9b3dab3baa95b86d54552a30c` |

All three values occur in the original FileList/mirror metadata and in mirror lists marked missing/refetch/sweep, but no recovered PNG object was found. This pass hashed 28,632 existing PNGs across these user-provided original/cache roots: `official_rez` (7,042), `bangbanglight_cache/named_full` (7,489), `bb_light_server/netzone_harvest/named` (7,042), and `bb_server_mirror/rez` (7,059). None had any of the three target content MD5s, including files under different names.

## Large SVIP6 badge mapping

Fresh original FileList metadata maps `zh_CN/gui_summer/controls/vip/super/SVIP6.png` to `zh_CN/gui_summer/controls/vip/super/54623d45eb4d2481115fb10b230facfe.png` in both `bangbanglight_cache/live_data/fileList_decoded.xml` and `bb_light_server/netzone_harvest/rez/fileList.xml`. No file with that physical name was present, and no PNG in the 28,632-file scan had that content MD5. The valid `sv6.png` control remains a different small badge and was not substituted.

The exact target was also checked on the project `/rez` namespace at `/zh_CN/gui_summer/controls/vip/super/54623d45eb4d2481115fb10b230facfe.png`. Its same-host mapped `VIP1` positive control returned the expected 2,388-byte PNG/SHA, while the target returned 404 HTML (335 bytes). On the user-provided `bangbang43.space/rez` host, the mapped `VIP1` path returned a different 2,021-byte image with SHA-256 `7f195a52eb3bc509147ae7f2d2a2a20c78314edb2385b507c70fd973161a4bb3`; it did not match the known source control, so the target was not requested there.

## Diamond rank PNG strip

The M875 manifest’s exact expected SHA-256 is `8b252894aaff2fce3f4e03b7dfa34a4ba5d795b442402d388be2c98f29eec174`. No PNG in the same local image scan had this SHA. The original rank-5 SWF and the verified M84 native movie remain available as source-backed Flash playback, as documented in M876; neither is the missing Dark PNG strip.

## Result

The content-hash lead is confirmed, and existing original/cache image inventories contain no exact bytes for the three shop icons, SVIP6 large badge, or Diamond PNG strip. The M876 public entry check found no current index to query, so this result applies only to the listed local inventories and captured metadata.
