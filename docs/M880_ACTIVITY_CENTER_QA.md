# M880 Activity Center QA

## Scope

Compared the local pre-change baseline with the M880 UI candidate using a headless Chromium browser at 1280×800, 1024×768, and 800×600. The fixture uses a disposable QA login. All event rows were selected to inspect details; the Go button was not clicked and write actions were guarded.

## Result

- Baseline commit: `15bc89a`. All three sizes rendered the custom `.m856-activity-panel`; the native ActivityCenter nodes were hidden. No browser exceptions or guarded writes occurred.
- Candidate: native `ActivityCenterFrame`, 23 activity rows at each size, all rows selectable, exactly one selected item, no broken images, no browser exceptions, and no blocked write attempts.
- The native `lstAct`, `vboxQuest`, and `btnGoTo` nodes are visible. Source-hidden `cbSelected`, `_ActivityCenterFrame_Text3`, and `lblTimeCount` remain hidden.
- Compared with the Dark 812×512 descriptor, the three native node geometries differ by at most 1 CSS pixel after scale normalization at all three sizes.
- The event-description fallback displays the existing Vietnamese project summary instead of raw Chinese source description text.
- Current unresolved presentation detail: reward item 2009038 appears as `9月消费宝箱` for events 309, 350, and 99124. The asset catalog identifies its art as `zh_CN/icon/item/gift_shenmiqiu04.png`; Vietnamese localization is still pending.

## Source parity boundary

Source-verified direct routes are limited to activity IDs 39 (rank window), 309 (Dark Mystery Shop present), and 990040 (Dark Bonfire present), subject to source phase/level checks. The project intentionally keeps its other 20 existing local adapter routes and availability rules. This QA confirms their UI selection and detail rendering only; it does not claim those routes are equivalent to Dark client behavior. The Go action was not invoked.

## Artifacts

- Baseline screenshots and JSON: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-baseline`
- Candidate screenshots and JSON: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-candidate-asserted`
- Candidate viewport PNGs: `activity-1280x800.png`, `activity-1024x768.png`, `activity-800x600.png`

## Staging room smoke note

A separate isolated staging smoke created a team PvE room successfully, then the invite request failed with `Phiên game đã thay đổi. Hãy tải lại trang.` from `M81337Connection.roomRequest`. The run stopped immediately; password verification, guest join, ready, and match start were not reached. No retry was performed so the root agent could take over the staging repro.
