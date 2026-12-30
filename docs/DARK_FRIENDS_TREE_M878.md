# Friends relation tree parity

## Active source

Captured active client `E:/ToolLo/KiemTien/bbdark-shots/client.js`, SHA-256
`920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
`FriendsFrame` begins at decoded-character offset `1,232,635` (UTF-8 byte
`1,232,695`). A bounded constructor excerpt is anchored at decoded-character
offset `1,232,676` (UTF-8 byte `1,232,736`), inside the
`super(...,"FriendsFrame")` argument. It nests `.dark-friend-tree` in
`treeRelation`, opens only the
friends group initially, orders `mentors` / `Sư Đồ`, `friends` / `Bạn bè`,
`blocked` / `Sổ đen`, and retains each group's expanded state and list scroll.
Its source `ut()` scroll track sits at `(244,1)`, height `316`, arrow step `34`.
The active class updates the player heading with name only and calls `Pn()` on
`cvsCharLevel`; it does not append level text or hide the canvas. The scroll
helper `ut()` begins at decoded-character offset `852,564` (UTF-8 byte
`852,617`). `Pn()` begins at decoded-character/UTF-8 byte offset `20,271`;
it resolves `chrome.charLevelN`, hides the level host only when that asset is
absent, and attaches the matching original `levelStrip` where available. The
M878 adapter reuses the verified M875 WAAPI strip helper and manager lifecycle.
The track refreshes its thumb after each list rebuild/scroll, scrolls by 34px
for arrow buttons and track wheel input, and keeps pointer-drag distance scaled
to the logical 316px track.

Active CSS is
`E:/ToolLo/KiemTien/reports/bangbang-team/m871/dark-ui-source/stylesheet-aa6ea5c9.css`,
SHA-256 `AA6EA5C91C2FE6DF00C8C4DA718328599B444E14A3AE096C0B11A99912140ABD`.
Lines 534–552 define the tree, 34px Tahoma bold 15px rows, gold disclosure
triangle, and original blue person glyph. Lines 436–445 define the 18px native
scroll track and its button treatment.

Exact source scroll assets are already in `m84_flow_catalog.json` and the
shared M8 asset resolver: `flow.scrollbar_up` SHA
`f4e7f050514c281938a8e4f2ff5527d5859877e0a37f97222905846891b4648d`,
`flow.scrollbar_down` SHA
`cb081a9cacdc1428f3ed0d4d93269214ac77b30e4079959fd6134af845ecef44`,
`flow.scrollbar_block` SHA
`b545fb32de9383d51818e25b8b99123440be0cb8d1462093be6864ac40d4a5ef`, and
`flow.scrollbar_bk` SHA
`a5c848d3bd28ae3f44e9e929aadd098d8e25fd3804eaf29092f7d3262b889b06`.
Catalog dimensions are respectively 19×19, 19×19, 19×505, and 20×100.

## Local adapter limits

The local read-only social status has `friends` and `blocked` arrays, but no
`mentors` key. The source group is still rendered empty when that key is
absent; no mentorship records or rules are inferred. Local Enter search and
peer options preserve the existing server search/dialog adapters; they do not
claim parity with the active client's direct `addRelation` and
`presentation.playerOptions` paths. No relation mutation is performed by the
UI parity checks.
