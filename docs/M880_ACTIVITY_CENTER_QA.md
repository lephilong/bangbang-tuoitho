# M880 Activity Center QA

## Scope

Compared the pre-change baseline, integrated M880 candidate and actual deployed website at 1280×800, 1024×768, and 800×600. Disposable QA logins were used. All 23 rows and the Go button were exercised; Go navigation was captured in memory, so no destination callback, match or purchase ran.

## Result

- Baseline commit: `15bc89a`. All three sizes rendered the custom `.m856-activity-panel`; the native ActivityCenter nodes were hidden. No browser exceptions or guarded writes occurred.
- Candidate: native `ActivityCenterFrame`, 23 activity rows at each size, all rows selectable, exactly one selected item, no broken images, no browser exceptions, and no blocked write attempts.
- The native `lstAct`, `vboxQuest`, and `btnGoTo` nodes are visible. Source-hidden `cbSelected`, `_ActivityCenterFrame_Text3`, and `lblTimeCount` remain hidden.
- Compared with the Dark 812×512 descriptor, the three native node geometries differ by at most 1 CSS pixel after scale normalization at all three sizes.
- The event-description fallback displays the existing Vietnamese project summary instead of raw Chinese source description text.
- Reward item 2009038 was localized to “Hòm quà tiêu dùng tháng 9” for events 309, 350, and 99124; the candidate rerun has no remaining CJK text in any activity detail.
- The candidate also removes the dialog-root outline that was visible in screenshots but was not part of source art.
- Final integrated and public runs pass all three sizes: 23 selectable rows, Go callback matches the existing availability contract, no raw CJK details, no broken images, no page exceptions or blocked business writes. Special cases cover scene phase, insufficient level, unknown rank clock and an out-of-window event's details route.

## Source parity boundary

Source-verified direct routes are limited to activity IDs 39 (rank window), 309 (Dark Mystery Shop present), and 990040 (Dark Bonfire present), subject to source phase/level checks. The project intentionally keeps its other 20 existing local adapter routes. Callback checks verify their current local routing contract; they do not prove parity with Dark server logic or execute the destination's business transaction.

## Artifacts

- Baseline screenshots and JSON: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-baseline`
- Candidate screenshots and JSON: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-candidate-asserted`
- Latest localized candidate screenshots and JSON: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-candidate-localization-red` (the folder name was chosen before the localization fix; the JSON records `localizationPass: true` at all sizes).
- Candidate viewport PNGs: `activity-1280x800.png`, `activity-1024x768.png`, `activity-800x600.png`
- Integrated final: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-go-main-network`.
- Actual public final: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\activity-go-public-verified`; `local: false`, build `bb-dark-activities-rooms-m880-20261230`. Only app-scope QA variable exposure and callback/data fixtures are injected; UI modules/catalogs/art are served by the deployed website.

## Staging room smoke note

The first two-account invite smoke waited for game ready but not room-support registration. Waiting for `ensureRoomSupport()` and `multiplayer.received` resolved it without weakening guards; the final flow reached scene with both accounts and returned to lobby. See `M880_TEAM_PVE_STAGING_QA.md`.

## Harness corrections

An intercepted top-level local document caused Chromium to reject loopback AUTH WebSocket with `ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`, before Activity assertions began. The harness now lets the real document load over HTTP and overrides only candidate UI resources. No browser security feature was disabled. A bounded SSH forward is owned by one QA command and closed in finally. The startup error and staged transport interruptions remain recorded separately from UI assertion results; they are not counted as passes.

The public mode exposes QA variables through the fetched app response while preserving real HTML and deployed UI resources. Initial UI loading is awaited before navigation. Startup failures are written before rethrowing; failed assertions or blocked writes now return a nonzero process status.
