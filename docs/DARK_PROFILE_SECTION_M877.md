# Public profile history section binding

Source: captured active Dark web client `E:/ToolLo/KiemTien/bbdark-shots/client.js`, SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.

The active `qw` public profile renderer begins at decoded-character offset `1,081,175` (UTF-8 byte offset `1,081,235`). In its history panel it resolves `Number(a.elo_section_id)`: ID 18 is `Thách Đấu`; other positive IDs use `assets.flowPresentation.sections[id].name`, then the `PvpSectionTemplate_table.xml` row whose `nSectionMode` is 1 and `nSectonId` matches, then `Chưa xếp hạng`. Nonpositive IDs use `LAADER_SECTION_TEXT4`. The resolved name appears twice: a 14 px left-aligned heading at local `(86,0)` sized `160×22`, and the existing section value at `(51,21)`.

`www/html5/m84_profile.js` now follows that binding and adds the missing source heading. Existing history art, values, tabs, and geometry are unchanged. `tests/m877_profile_section.mjs` checks the catalog, special ID, unranked fallback, and source-table fallback. Three-viewport browser verification is tracked separately by M877 QA.
