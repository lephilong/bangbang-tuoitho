# M878 additional local original/cache hash search

This pass followed M877's content-MD5 confirmation. It used only user-provided local image files, first-eight-byte checks on cache-like files, and archive entry-name metadata. No authentication, archive extraction, bundle reads, audio reads, conversion, or substitute art occurred.

## Hashes and positive control

The M877 check established with a valid original FileList `VIP1.png` control that physical 32-hex PNG basenames are file-content MD5s. The source bytes had MD5 `9a83ef8a09a4143a84386a940cb684a8`, matching the FileList physical name, while the logical path MD5 differed.

The exact target hashes remain:

| Asset | Content hash |
| --- | --- |
| `zh_CN/icon/item/midFestival.png` | MD5 `f52ffd4446ea832a508548ce0568902b` |
| `zh_CN/icon/item/christmas.png` | MD5 `d90e5523b5d3dce39e54e02742b25eaa` |
| `zh_CN/icon/item/springFestival_2016.png` | MD5 `922b9dd9b3dab3baa95b86d54552a30c` |
| `zh_CN/gui_summer/controls/vip/super/SVIP6.png` | MD5 `54623d45eb4d2481115fb10b230facfe` |
| Diamond rank-5 Dark PNG strip | SHA-256 `8b252894aaff2fce3f4e03b7dfa34a4ba5d795b442402d388be2c98f29eec174` |

## Additional local image roots

Previously scanned roots from M877 (`official_rez`, `bangbanglight_cache/named_full`, `bb_light_server/netzone_harvest/named`, and `bb_server_mirror/rez`) were excluded. This pass hashed 16,935 valid PNG files in the additional roots below. No candidate matched any target MD5 or the rank-strip SHA-256.

| Additional root | PNG files checked |
| --- | ---: |
| `official_assets` | 3,076 |
| `assets` | 380 |
| `bangbang_legacy_assets` | 1,004 |
| `bangbang_legacy_web` | 0 |
| `miniclient_png` | 147 |
| `bb_capture` | 2 |
| `client_mine` | 0 |
| `_harvest_reverted` | 5 |
| `bangbang_server_probe` | 4 |
| `bbdark-shots` | 58 |
| `reports/bangbang-refs` | 0 |
| `_harvest` | 6,890 |
| Remaining `bangbanglight_cache` outside `named_full` | 5,379 |

Ten `.png`-suffixed entries did not have a PNG signature and were excluded from the valid-PNG count. The remaining named roots yielded no additional PNG files in this search scope.

## Cache-like payload checks

For 200 `.bin`, `.body`, `.dat`, `.cache`, or extensionless candidates in the enumerated additional roots, only the first eight bytes were read. None began with a PNG signature, so no candidate body was read or hashed. Files with audio, SWF, ZIP, APK, or other archive extensions were skipped.

## Archive metadata

Only archive entry names were inspected; no archive entry payload was read. No target logical name, physical MD5 basename, or rank-strip content-hash filename appeared in the entries checked:

| Archive | Metadata result |
| --- | --- |
| `BangBangGameClient.zip` | 80 entries, no exact matches |
| `MiniClientCMN_Release.zip` | 1 entry, no exact matches |
| `downloads/BangBang-Origin-Portable-1.0.1.0.zip` | Not a readable ZIP central directory; not extracted |
| `ChineseFlash-Patched-Win-34.0.0.376.7z` | 40 entries, no exact matches |

No archive entry matched, so nothing was extracted. No password was tried.

## Conclusion

The exact target content hashes were not found in the newly enumerated local image roots, PNG-signature caches, or archive metadata. This extends the previous bounded local search only; it does not claim global absence from other libraries or an unavailable live index. No new asset bytes were added.
