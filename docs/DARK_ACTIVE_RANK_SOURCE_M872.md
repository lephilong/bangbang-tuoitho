# Active Bang Bang Dark leaderboard source map

Source comparison prepared for M872 integration. This maps the *active bundled HTML leaderboard* to the existing M82/M81/M813 project code. It does not use the AS3 descriptor inventory as evidence of active rendering, The comparison records the baseline before the M872 UI changes.

## Source provenance and identity

- Original client capture: `E:/ToolLo/KiemTien/bbdark-shots/client.js`, 2,155,534 bytes, SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`. The M871 source manifest identifies the supplied client capture as 2026-12-26.
- Original public client stylesheet: `E:/ToolLo/KiemTien/reports/bangbang-team/m871/dark-ui-source/stylesheet-aa6ea5c9.css`, 167,793 bytes, SHA-256 `aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`; the source manifest records its capture at 2026-12-29 UTC.
- The JS bundle is minified to one line. Source ranges below use zero-based UTF-8 character offsets; hashes are SHA-256 of the exact extracted source slice.

| Original source slice | Offset range | Slice SHA-256 | Role |
|---|---:|---|---|
| `var cw` categories + `dw` route builder | 1,027,025–1,027,619 | `d1178410c414f83b1af1218494fa8e03bc803ae533c475c28afc7bacc2f8e054` | seven rank tabs and endpoint/parameter mapping |
| `async function gs` | 1,027,720–1,028,736 | `2bd857804769ce60007ef2199b176a91e6efee9681596ed7989747ba08e0465c` | loads active list and `ccharrankquery.php` own-rank data |
| `function im` | 1,029,125–1,030,195 | `04ac62461c05bb1381faf77bf31f2b89cf28bc2f8d5adf00084bf4a6c9480b27` | seven source tabs, stage positions, labels and skins |
| `function gw` | 1,030,745–1,034,140 | `f8e5cb78b68470d17a79b9b28c757e25fbd58a839af4558b0ba04d0473c44229` | Guild/team list and row bindings |
| `function pm` | 1,089,671–1,090,031 | `ecfbe39f72faa8dcde422944503157b5020f6e3800fa857f7bf0cafeb0830960` | player level badge and level-effect strip |
| `function Vw` | 1,090,031–1,097,032 | `ddbc4c733925fc641e1a2e7f30ab6239ec128272c705a21c4050ebf6cfbd024b` | active ranked/military/tank/pet rows and preview |
| `function Tr` / `function em` | 602,367–602,976 / 1,025,406–1,025,489 | `08013511dd8b0574af9e739ebf9e30f6f7b815167c7a199db84bacc215d10d79` / `34bf132ee9c736b45027c0e34829647bfccda78cac7c62903aeb18d38c94f996` | original VIP badge construction and name-cell spacing |
| `function uw` / `function $p` | 1,024,486–1,024,878 / 1,024,878–1,025,406 | `cc523e6ebf0e71d05a6b8673454fff076c04ba8ea7ad264e3686dfd4f62775b5` / `b309997395dfdb1805239c4d4be4ca2b4303d4f37febb37a9fd09e6e3a1bc20f` | rank tier binding and animated medal strip |

`RankPlayerRender`, `RankChallengeRender`, `SummerRankFrame`, and `ClanRankListFrame` each occur zero times in `client.js`. The active source constructs the visible rows with `gw` and `Vw`, using DOM class names `m82-rank-table` and `m8134-rank-list`. Those AS3 descriptors remain a source inventory only; they are not the active bundled leaderboard target.

## Active source behavior

- Original tabs, in order, are `ranked`, `tank`, `guild`, `pet`, `romantic`, `team`, `stars`. `romantic` renders an unavailable-data notice. `gw` routes ranked, stars, tank and pet into `Vw`; Guild/team use the `m82-rank-table` renderer.
- `dw` maps Guild to `cGuildList.php?p=page+1&li=10`, team to `cTeamServerList.php?p=page+1&li=10&s=level`, and category rows to `crankquery.php` with `rt` values ranked=4, stars=11, tank=10, pet=7, `rd=0`, page and limit=10. Ranked also sends season and character. `gs` fetches `ccharrankquery.php` for ranked, stars, tank and pet.
- Guild source row values are `[rank, guild_name, guild_leader, guild_number, guild_level, guild_teamlevel]`, then the view control. It decorates the rank with `clan/rank_<rank>` when available, puts the commander’s level and VIP art in the leader cell, and uses `clan/button_view` for the Guild action. Team row values are `[rank, team_name, team_level, team_leader, guild_name]`, then the text view control; the team leader gets the source VIP decoration.
- Active ranked rows resolve a player’s section from `elo_section_id` through `flowPresentation.sections` and `PvpSectionTemplate_table.xml` (`uw`), then use `rankStrips` when available (`$p`) or the source section icon. Military rows derive the current threshold from `char_point` and the military catalog (`cl`), and request `zh_CN/gui_summer/controls/rank/JunxianNN.png` (`ds`). Source rows also attach VIP art (`Tr`), apply VIP name spacing (`em`), and add the animated `chrome.charLevelEffectN` strip (`pm`).
- The original stylesheet gives Guild tables columns `80px 200px 200px 80px 80px 88px 49px`. The team selector uses the general grid `48px 1fr 54px 156px 204px 66px`. Ranked/tank rows have the `data-rank-kind` grid `70px 195px 101px 45px`, width 411px; default stars rows use `50px 171px 140px 55px`, width 416px, and 32px row height.

## Active source CSS evidence

The following declarations come from the original stylesheet SHA above (the file is minified, so source CSS offsets are used rather than line numbers):

```css
.m8-account .m82-rank-table-guild :is(.m82-rank-header,.m82-rank-entry){grid-template-columns:80px 200px 200px 80px 80px 88px 49px;gap:0;padding:0;height:31px;background:transparent}
.m82-rank-table-team .m82-rank-header,.m82-rank-table-team .m82-rank-entry{grid-template-columns:48px 1fr 54px 156px 204px 66px}
.m8134-character-rank:is([data-rank-kind=ranked],[data-rank-kind=tank]) :is(.m8134-rank-header,.m8134-rank-row){grid-template-columns:70px 195px 101px 45px;width:411px}
.m8134-rank-header,.m8-account .m8134-rank-row{display:grid;grid-template-columns:50px 171px 140px 55px;align-items:center}
```

The project CSS has the team grid and default row grid, but its rendered ranked body currently never supplies the `data-rank-kind` attribute required to activate the source ranked grid.

## Comparison with current project files

| Project file (SHA-256) | Existing match | Verified difference from active Dark |
|---|---|---|
| `m82_leaderboard.js:21,35–57,65–99` (`4a0736935228d1314b4ef81b94e24f9033df3797d67cd86f184b947c24dcf1b7`) | The four exposed route bindings (`ranked`, `stars`, `guild`, `team`) match the corresponding source `dw` routes and page sizes. The team list geometry and value columns also match. | It exposes 4 tabs in a 460px nav and defaults to `stars`; source exposes 7 tabs in a 797px nav and its active renderer defaults to `ranked`. Tank/pet queries (`rt=10/7`, own-rank lookup and tank selection) are absent; romantic is absent. Guild headers and data bindings differ (see below). Team leader VIP art and source `white-space:pre` handling are absent. |
| `m81_profile.js:20–96` (`b4821271745d1e77ef4057ac3ab086b14bf816dd3cb88428fb7256e7963ff12d`) | Keeps the same 420×336 box4 frame, same halloffame preview geometry, source title path, selected row behavior, profile button art, and military threshold calculation shape. | List/header origin is (425,139) with 416px width, versus source (427,138), 411px for ranked. Header is Vietnamese text in all modes; source ranked mode uses four native rank/player/section/score art labels. Project does not set `data-rank-kind`, so source ranked/tank grid rules do not apply. Project uses raw `row.rank_type/rank_name`; source computes section/type/name/points from `elo_section_id` and the PVP section definitions. Project uses static `sectionIcons`; source prefers animated `rankStrips`, then static icons. Project omits source VIP chips and level-effect strip. `militaryRankIcon()` points at `zh_CN/II/tank/militaryRank/rank/JunxianNN.png`; active Dark requests `zh_CN/gui_summer/controls/rank/JunxianNN.png`, whose exact bytes were not present in the supplied local source library. |
| `m813_ranked.js:6–115` (`bd44358e9b073e6549a35d066c490fb5ccff12ad23fb0a61fe45a8971885185d`) | It links the local ranked flow to the leaderboard and uses the project’s section icon presentation. | It builds a separate queue/status/history panel and calls `crankstatus.php`. In the original client capture, `crankstatus.php` occurs once in the `publicQuery` allowlist (offset 231,472) and has no call site; `m813-rank-panel` occurs zero times in the client and zero times in the source stylesheet. No active Dark panel was found to support a parity claim for this screen. |
| `m82_leaderboard.css:4–12,42–52` (`d32d0254fbeb087af901b80357b48a57f80bc8f8581d66e963cc0bc18450f189`) | The team grid and default military row grid/height match source declarations. | Guild grid is project `48px 1.4fr 48px 1.2fr 92px 101px 66px`, not source `80px 200px 200px 80px 80px 88px 49px`. Project’s file has no rank-kind override; the generated boot stylesheet contains one, but `m81_profile.js` currently supplies no `data-rank-kind` attribute. |
| `m813_ranked.css:1–2` (`7af705f7ec0defa2543d95b3807464c1c701cbf433d724dcf638405e59905165`) | — | Its rounded gradient panel and queue/history styles have no matching selectors in the original Dark stylesheet. |

### Guild/team field comparison

| Kind | Active Dark row binding | Project row binding |
|---|---|---|
| Guild | rank, name, leader, member count, Guild level, summed team levels, view image | rank, name, Guild level, leader, member count/max, Guild coin, text “Xem” |
| Team | rank, team name, team level, leader, Guild name, text “Xem” | same five values and text “Xem” |

The source class `m82-rank-table-guild` also styles a 200px leader column for level/VIP art; project data currently places the level in column 3 and the leader in column 4. This is a visible binding/layout mismatch, not only a different translation.

## Project/source file hashes

- `source/www/html5/m82_leaderboard.js` — `4a0736935228d1314b4ef81b94e24f9033df3797d67cd86f184b947c24dcf1b7`
- `source/www/html5/m81_profile.js` — `b4821271745d1e77ef4057ac3ab086b14bf816dd3cb88428fb7256e7963ff12d`
- `source/www/html5/m813_ranked.js` — `bd44358e9b073e6549a35d066c490fb5ccff12ad23fb0a61fe45a8971885185d`
- `source/www/html5/m82_leaderboard.css` — `d32d0254fbeb087af901b80357b48a57f80bc8f8581d66e963cc0bc18450f189`
- `source/www/html5/m813_ranked.css` — `7af705f7ec0defa2543d95b3807464c1c701cbf433d724dcf638405e59905165`

## Scope note

This comparison is based on the bundled client and public stylesheet, not the AS3 rank descriptors. It identifies existing fidelity gaps only; it does not prescribe a replacement layout or modify project UI.
