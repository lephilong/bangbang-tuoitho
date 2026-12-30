# M879 Friends options focused QA

## Result

The local M879 candidate passed the focused browser checks at 1280×800, 1024×768, and 800×600. The red baseline at parent `046fd22` still opened the generated centered player dialog instead of the source `FriendsOptionFrame` popup.

Candidate result: 3 viewports, no page errors, no blocked write requests, no failing checks. Candidate screenshot and machine-readable report files are in `E:\ToolLo\KiemTien\reports\bangbang-team\m879\friends-options-green\`.

Red baseline: one viewport, no page errors, no blocked writes, and the expected `native-option-panel-missing` mismatch. Screenshot and report are in `E:\ToolLo\KiemTien\reports\bangbang-team\m879\friends-options-red\`.

## Coverage

- Source component identity `mxml.friends.FriendsOptionFrame`, native order, dimensions, visibility, disabled states, and source geometry.
- Existing friend, blocked player, and unrelated player action gates.
- Guild invite lookup from an id-only status row: matching `account_oid` with `guild_id=0` enables one captured invite; occupied guild, wrong account, and delayed response after dismiss remain inactive.
- Exact-name search zero, multiple, and foreign-profile responses; single-match capture; field preservation on late reply; and stale response rejection after session change.
- Escape/outside dismissal, focus restoration, busy/pending dismissal, and public profile navigation callback.
- Relation and Guild actions were replaced with in-memory capture callbacks. Requests that mutate state were blocked by the browser harness; no chat, friend/block, invite, purchase, or grant was sent.

## Source reference

The native descriptor was identified in the local Dark UI source bundle: ui-json SHA256 `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`; component SHA256 `d64ec1e2dbb2222f112e3cd2e994c5b1c82d6079834a6fadee617b4a9d6ed497`. Its base size is 180×288; runtime popup size is 180×312. Native actions with no local supported route remain disabled.

This is local headless-browser QA only. Public website validation and release/deployment are owned by the parent integration task and are not claimed here.
