# Active Dark leaderboard API and data map

Read-only comparison of the active original client capture and current local routes. No UI or server code was changed.

## Source evidence

- Original active client: `E:\ToolLo\KiemTien\bbdark-shots\client.js`, SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
- Its tab declaration order is `ranked`, `tank`, `guild`, `pet`, `romantic`, `team`, `stars`. The labels in the captured source are “X.HẠNG”, “Tank”, “Guild”, “Lực Chiến Pet”, “Bảng Lãng Mạn”, “Giải Team”, “Quân hàm”.
- The source request builder maps ranked→`crankquery.php?rt=4`, stars→`rt=11`, tank→`rt=10`, pet→`rt=7`, guild→`cGuildList.php`, team→`cTeamServerList.php`. Tank first loads `cTopPowerTankList.php` if no tank is selected. The `romantic` branch returns after rendering and does not issue a leaderboard request.
- Current local UI `www/html5/m82_leaderboard.js` exposes only ranked, stars, guild, and team. Its content SHA-256 is `4a0736935228d1314b4ef81b94e24f9033df3797d67cd86f184b947c24dcf1b7`.

## Support matrix

| Original tab | Source request | Local response/data contract | Assessment |
|---|---|---|---|
| ranked | `crankquery.php`, `rt=4`; own rank `ccharrankquery.php`, `rt=4` | `server/character_info.py` dispatches to `ranked_matches.rank_list`. Persisted `rank_entries` carries season/rating/portrait; response rows include `char_rank`, `char_point`, `char_elo`, `elo_section_id`, `rank_type`, `rank_name`, bot/record fields, and tank/level portrait fields. | Supported and data-backed locally. This confirms local availability, not identical original ranking rules/order. |
| stars (Quân hàm) | `crankquery.php`, `rt=11`; own rank `ccharrankquery.php`, `rt=11` | `_ranked` derives stars from permanent `garage` rows via `military_rank.count_stars`, and emits `char_rank`, `char_point`, `all_point`, `military_name`, `char_maintank`, tank level/external ID and public profile fields. | Supported and data-backed locally. |
| tank | `cTopPowerTankList.php`, then `crankquery.php`, `rt=10` and selected `tid`; source also requests own `ccharrankquery.php`, `rt=10` | `ctoppowertanklist.php` is allow-listed but explicitly returns `[]`. `crankquery.php` has no `rt=10` handler; it returns the empty/default result. No global tank-power rank schema/score query was found. | Not supported as a leaderboard by current local APIs. Garage tank records exist, but that alone is not a tank ranking contract. |
| pet (Lực Chiến Pet) | `crankquery.php`, `rt=7`; own rank `ccharrankquery.php`, `rt=7` | No `rt=7` leaderboard branch. `character_info._public_companion` can expose a validated equipped companion on an individual inspect response from settings/inventory, but there is no global ranking query or ordering field. | Not supported as a leaderboard. Profile companion data is not a pet leaderboard. |
| romantic (Bảng Lãng Mạn) | No request in the active source loader; it only calls render and returns. | No romantic leaderboard route/schema found. Individual public profile initializes `char_romantic=0`; this is a placeholder, not evidence of stored ranking data. | Backend support unknown/absent. Do not show an empty list as if supported. |
| guild | `cGuildList.php` | Lowercase route `cguildlist.php` is handled by `server/guild_protocol.py`. Backed fields: `guild_id`, `guild_name`, `guild_leader`, `guild_number`, `guild_maxnum`, `guild_level`; `ranked_list` adds `guild_teamlevel` from persisted team levels. | Supported and data-backed locally. Local order currently uses its own `(-level,id)` rule; this map makes no claim that it matches the original. |
| team (Giải Team) | `cTeamServerList.php?s=level` | Lowercase `cteamserverlist.php` is handled by `guild_protocol.ranked_list`; `team_row` reads persisted `guild_teams` and returns team id/name/level/leader and guild name. | Supported and data-backed locally. Current order is a local level/score rule; equivalence to original ordering is unproven. |

For `crankquery.php`, local `character_info.http` has explicit list handling for `rt=11` and delegates `rt=4` to the season-ranked handler. The `rt=7` and `rt=10` codes are not implemented. `ccharrankquery.php` likewise has explicit `rt=11` and `rt=4` behavior only.

## Ranked section and presentation sources

- Local ranked list rows already carry `elo_section_id`, `rank_type`, and `rank_name`. `ranked_matches.section()` maps score to its local `SECTIONS`; `ranked_matches.rank_list()` adds these response fields. The file documents this as the local ranked implementation, so do not claim its current order/scoring/reset rules are original Dark behavior.
- `www/html5/m84_flow_catalog.json` has source-backed `sections`, `sectionIcons`, `sectionBorders`, and `sectionFrames`. `m813_ranked.js` uses `flowPresentation.sectionIcons[rank_type]` for the ranked medal. The local display path is a static icon lookup.
- The original client has a `rankStrips` path: it reads `rankStrips[elo_section_id]` and vertically animates a multi-frame image. The current `m84_flow_catalog` exposes `sectionIcons`, not the original `rankStrips` sprite-strip contract; current `m813_ranked.js` does not animate the section icon. Treat animated rank-strip parity as a presentation gap, not missing rank data.
- Original guild/team rows call the VIP badge helper using `guild_leader_vip`/`team_leader_vip`, the matching super-VIP time field, and leader VIP points. Local `list_row` and `team_row` include these keys but set their values to zero. The local guild/team badge fields therefore are placeholders and do not supply authentic leader VIP state. The individual character/public profile path does have VIP fields, but ranked portrait snapshots from `ranked_matches._portrait` do not include them.
- Local original art/catalog support exists for character levels: `m83_chrome_catalog.json` includes `chrome.charLevel*`, and `m83_presentation_catalog.json` includes `chrome.charLevelEffect1` through `6`. `m84_character.js` renders level effects at level 11 and above. The current leaderboard row in `m81_profile.js` uses `chrome.charLevelN` only; it does not add the level effect.

## Military icon asset check

The active source resolves military art to `zh_CN/gui_summer/controls/rank/JunxianNN.png`. That exact logical path does not exist under the supplied `E:\WEMAKE\BangBang\official_rez` tree. A separate local original alias exists in `m81_panel_catalog.json`: `zh_CN/II/tank/militaryRank/rank/JunxianNN.png`, embedded by `MilitaryRankModuleFactory.swf` (source SHA-256 `9b1e40779b766a783f2cdb2e0d6b073e6c871b6ce8d6f05234fcf3d424e8a9af`). The verified Junxian01 embedded PNG hash is `8afde53400453bce791b2ba6b6d84fe8f4cc2de71eb5f932c2a5d9c187907933`; the authoritative local PNG at the alias path has different raw-file SHA because it is a separately encoded PNG. This is a real original military-rank asset with matching rank-number naming, but it is from a different SWF/logical path. No byte/pixel identity with the active `gui_summer/controls/rank/JunxianNN.png` target was established, so it is not claimed as an exact alias. The active target art remains unknown; do not redraw or silently substitute.

## Relevant file hashes

- `server/character_info.py`: `5999769c871f32648bb2b865cb7633bf6f182aaec87e52d3a9530f83c18266b0`
- `server/guild_protocol.py`: `96a7fac3cf2e19289210af6e2259aa83ad6eca7e91297d7c7eecb0b9c4a0a24a`
- `server/ranked_matches.py`: `043eb4fd9c9ac3530e7d35ad8d66ae30516df04cad1640f69f3d1efa132794ae`
- `www/html5/m81_profile.js`: `b4821271745d1e77ef4057ac3ab086b14bf816dd3cb88428fb7256e7963ff12d`
- `www/html5/m84_flow_catalog.json`: `378f5b7028d0eae846ae3feec11bf30029a387c302eff3d6cabb857ed76c3006`
- `www/html5/m83_chrome_catalog.json`: `ae441b38d2fb6a040cfc89b322ea0e86cbd48fffa0bf790209f9ca8cf1e9315d`
- `www/html5/m83_presentation_catalog.json`: `39b4fa5d4ea73530c5984a93fa6e6d6c4faec6cfb253073acb743405127f0949`
