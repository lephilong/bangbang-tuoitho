# M878 FriendsFrame parity QA

The selected source is the active Dark `FriendsFrame` relation-tree handler in the captured client (`client.js` SHA `920ad94e…65957`, decoded character 1,232,676 / UTF-8 byte 1,232,736). The original tree has three independently collapsible groups in this order: Sư Đồ, Bạn bè, Sổ đen. Only Bạn bè is expanded initially. The original CSS (`aa6ea5c9…12140abd`, lines 534–552) sets a 34 px row, bold 15 px Tahoma, `#0b3541`, a gold triangle and blue person glyph. The tree scroll viewport preserves its position when the query string does not change.

The same source update sets the player name without an appended level and displays the native tank-level badge. It leaves the 64×64 avatar at native `(30,55)`; the name is at `(175,80)` with width 120, and the level canvas is at `(103,80)`.

## Red baseline

`tests/browser_m878_friends_tree.py` registers a disposable QA account and waits for the real read-only `/api/netzone-social/status` response. That response has no `mentors` key and zero friends or blocks. The browser then injects 12 fixture rows per group into the page controller only. It intercepts the subsequent status refresh with that same fixture response. A peer-row callback is replaced with a capture-only mock; no chat, friendship, block, invite, or notification action is sent.

On live build `bb-dark-profile-m877-20261230`, the three-size red baseline is in `E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-red`. It showed only two groups with counts and typed chevrons, a mutually exclusive open state, no `.dark-friend-tree` wrapper, 29 px Arial rows in `#d5e7ef`, a player label with appended `LV36`, and a hidden native level canvas. The report recorded 27 source mismatches with zero page errors or writes.

The local patched run should use the same page-only rows and read-only fixture refresh at 1280×800, 1024×768, and 800×600. Public post-release verification must unset `M878_LOCAL_UI`, set `M878_EXPECT_BUILD` to the released ID, and repeat without overriding UI modules, catalog, or assets.
