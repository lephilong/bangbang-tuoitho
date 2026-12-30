# M878 FriendsFrame parity QA

The selected source is the active Dark `FriendsFrame` relation-tree handler in the captured client (`client.js` SHA `920ad94e…65957`, decoded class start 1,232,635 / UTF-8 byte 1,232,695). The original tree has three independently collapsible groups in this order: Sư Đồ, Bạn bè, Sổ đen. Only Bạn bè is expanded initially. The original CSS (`aa6ea5c9…12140abd`, lines 534–552) sets a 34 px row, bold 15 px Tahoma, `#0b3541`, a gold triangle and blue person glyph. The tree scroll viewport preserves its position when the query string does not change. Track wheel uses the source 34 px step; viewport wheel is native browser scrolling.

The same source update sets the character name without an appended level and displays the character-level badge. It leaves the 64×64 avatar at native `(30,55)`; the name is at `(175,80)` with width 120, and the level canvas is at `(103,80)`. Original level strips for levels 11 and 36 have 14 frames at 24 fps and are advanced through WAAPI; level 10 has no strip. Reduced motion pauses and resumes the strip, and replacing the level or leaving FriendsFrame disposes its animation.

## Red baseline

`tests/browser_m878_friends_tree.py` registers a disposable QA account and waits for the real read-only `/api/netzone-social/status` response. That response has no `mentors` key and zero friends or blocks. The browser then injects 12 fixture rows per group into the page controller only. It intercepts the subsequent status refresh with that same fixture response. A peer-row callback is replaced with a capture-only mock; no chat, friendship, block, invite, or notification action is sent.

On live build `bb-dark-profile-m877-20261230`, the three-size red baseline is in `E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-red`. It showed only two groups with counts and typed chevrons, a mutually exclusive open state, no `.dark-friend-tree` wrapper, 29 px Arial rows in `#d5e7ef`, a player label with appended `LV36`, and a hidden native level canvas. The report recorded 27 source mismatches with zero page errors or writes.

## Local green run

The patched run used the same page-only rows and read-only fixture refresh at 1280×800, 1024×768, and 800×600. Evidence is in `E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-local-final`. All three sizes passed with zero mismatches, page errors, or blocked writes. It verified source group order and independent state, empty and restored scroll-thumb visibility, exact scrollbar PNG response hashes, 34 px source track-wheel movement, trusted native viewport-wheel movement, thumb drag, and 90 px scroll preservation across refresh. It also verified the name/avatar/level bindings, level 10/11/36 state, 14-frame/24-fps animation progression, cleanup, and reduced-motion pause/resume.

The local run used the QA worktree's UI code and test-built boot stylesheet. It did not override catalog data or original assets. The public run below used the deployed build without overriding UI modules, catalog, or assets.

## Public verification

The no-override run against `bb-dark-friends-m878-20261230` is in `E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-public`. The report recorded `local_ui: false`, zero source mismatches, zero page errors, and zero blocked writes. All three viewport sizes passed the group, scrollbar, trusted wheel, refresh-preservation, character-header, level-animation, reduced-motion, and cleanup checks. All four scrollbar responses were HTTP 200 and matched their captured source SHA-256 values. Friend rows and mentor rows remained page-only fixture data; the pre-fixture API had no `mentors` key and no friends or blocks.
