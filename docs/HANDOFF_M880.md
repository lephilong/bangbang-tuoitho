# M880 handoff

Live `bb-dark-activities-rooms-m880-20261230`, runtime417612f, baseline15bc89a.
Read `BB_DARK_PARITY_M880_RESULTS.md`, `M880_FEATURE_READINESS.md`, native
source/QA notes and `DARK_UI_SOURCE_POLICY.md`. Production game25603,
cloudflared4392. Backup `/srv/bb-html5/backups/before-team-m880-release-20261231004227Z`.
GitHub main after runtime includes test/docs only; do not confuse tip with an
unreleased game change.

## Source and adapters

ActivityCenter and FindRoom descriptors/art from saved Dark client/UI JSON;
all hashes and offsets in source notes. Existing original CloseButton bitmap
comes from m8_ui_catalog/TankLib, SHA6b74f72398fce4f769b15c580a8f5096fe44ef5a66737dfc191418b548413eeb,
24×24, original symbol export without redraw. No26-PNG duplicate experiment
was merged; only3 new logical glyph PNGs were needed, old26 assets already
existed correctly on origin.

Keep23 existing local event routes; Dark active client directly enables only
39/309/990040. Do not disable working local modes or claim hidden server parity.
Item2009038 uses a faithful local Vietnamese name; unavailable original Chinese
description text falls back to existing Vietnamese project explanation.

Native Find uses code6 digits, local string password≤16. Source numeric
password inputs differ. Edit stays the functional old local dialog because
exact btnClearPwd SHA4d1601d… is unavailable; legacy73e98c… is not substituted.
M8UI calls disposeRoomAccess(false) at navigation/disposal and validates after
state update. Dialog checks phase ready, account, generation, screen token,
and owner/room for edit; pending/stale callbacks cannot close a newer modal.

## Verified crash and password fix

Native607 passed an unsupported password keyword to real serialize_room_info;
any normal PvP room could cause TypeError and GATE reconnect. Test wire mocks
had not caught this boundary. test_hall_room_wire imports actual production
serializer, covers locked/open rooms and preserves lock enforcement/packet
bytes. Fix removes keyword, never invents a password/lock byte or repurposes
isValidate. m84_flow handles authenticated password_required with original
Find after unchanged-account/generation/token/lobby checks. Other errors escape.

Do not mistake early zero button dimensions for missing PNGs. Pre-fix GATE
reconnect disposed modal before images finished. After fix, two-page headless
tests need bring_to_front and real image/layout readiness, not force-click or
fake dimensions. Source skin120×35 is135×39.375 at scale1.125.

## Checks and artifacts

Python266total(skip1), JS348, stage61. Real two-account team PvE reached scene,
left cleanly; separate real native hall→password dialog→join→edit/clear flow
passed. Settlement not claimed production; prior isolated SQLite coverage
remains the reward evidence. Public Activity23rows/Go capture and Find both
pass3viewports; no UI overrides for final public cases except app-scope QA
exposure and callback guards. Origin10/public9/gzip6/dependencies37; actual
HTML-selected10URLs×2variants20matches. Post-UI logs0new errors, health200.

Artifacts `E:\ToolLo\KiemTien\reports\bangbang-team\m880\`; final paths:
room-access-final-verified, native-find-staging-final, staging-team-pve-final4,
activity-go-main-network, activity-go-public-verified, room-public-final.
Weak room-access-main3 is historical: it did not gate every recorded flag.
Use strict canonical harness with real typing/clear/Tab/geometry assertions
and nonzero exit on failed checks. All6gallery PNGs are byte unchanged.

## Test infrastructure and release

Raw route.fulfill of top-level local HTML triggered Chromium
ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS for loopback AUTH WS. Preserve the
real HTTP document; override candidate UI modules/catalog/art only. Do not
disable browser protection. Actual network document plus UI overrides passed;
public mode exposes QA globals only on fetched app response and awaits M8UI.ready.
Startup failures must be written before raising.

Two long-lived local SSH forward processes vanished during the session.
Use controller work/bangbang-lead-m880/with_stage.py: one QA command owns its
forward with health instance check/keepalive/finally cleanup. No local tunnel
is left open. Stage HTTP3301/native49120, separate stage DB and unique launch
ID; final instance m880-stage-77b2df925730b3d2. Never restart stage while a peer
flow is running. Old PID files can be stale; verify listener command paths.

Controller prepare_release/verify_release/verify_actual_urls/build_review are
under current conversation work/bangbang-lead-m880. BASE15bc89a is now STALE:
do not rerun this release against new live code. Future release needs a new
build ID and reviewed baseline. M880 began frontend-only but the proven gate
crash required server restart; use backup plus both empty-player/checkpoint
guards. No migration. Runtime body diffs since417612f must be reviewed, not
silently bundled with test/doc follow-ups.

## Next source-backed priorities

Bonfire active renderer geometry/extra pips are documented but not changed in
M880. Native PvE StationFrame has a type4/list/watch contract gap; do not draw
fake rows or alter solo rules just to port UI. Public RO screenshots still
show a legacy1001 training bootstrap row; no join was tested for that row.
Verify its bootstrap/refresh/entry contract before claiming all hall rows work.
Keep Shop confirmation/local rules, Guild buyback/gifts, VIP payment, missing
icons/SVIP6/DiamondPNG, map130/wave/Santa and unknown odds separate from proven
features. No archive hunting should block verifiable UI/function work. Do not
claim all5v5 players/network/skills/business transactions have been rechecked.
