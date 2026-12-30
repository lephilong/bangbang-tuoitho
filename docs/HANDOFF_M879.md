# M879 handoff

Live build `bb-dark-friends-actions-m879-20261230`, runtime `9abbe96`, baseline
`1a5cbb4`. Read `BB_DARK_PARITY_M879_RESULTS.md`, `M879_FRIEND_OPTIONS_SOURCE.md`,
`M879_FRIEND_OPTIONS_UI.md`, `M879_META_LOADING.md`, the local/public QA notes,
`M879_FEATURE_READINESS.md` and `M879_DARK_CLIENT_RULES_INDEX.md`.

Friends uses the byte-identical FriendsOptionFrame descriptor from the saved
Dark UI JSON; native popup180×312, original font/labels/order/assets/hover.
Only supported local adapters run: add/block/remove/unblock receipts, whisper,
copy, existing public profile and Guild invite with known empty target guild.
Mentorship has no data/API; source AddMaster handler null, observePlayer absent.
Those actions stay disabled. No original backend/name resolution/odds claims.

Exact-name HTTP lookup is opt-in `exact=1`; trim/casefold1–32 display-name only,
no ID/username/substring fallback, multiple results remain ambiguous. Generic
search unchanged; own block flag added. UI refuses0/multiple/foreign profile,
binds ID, clears only on matching receipt+unchanged input. Requests are still
account/generation guarded and keep receipt retry semantics. No migration.

Profile button routes through M8UI.openFriendProfile with account/generation/
navigation token guards into existing M8AccountUI.publicQuery/observechar.php.
Source popup observes guild metadata only for matching account_oid and current
menu; id-only local rows fall back to valid profile ID. A dynamically enabled
invite checks current button.disabled, not a stale captured boolean. Escape
document capture prevents parent Events Escape from closing the whole panel;
refresh rebuild finds the current focus row. Source reset class m824-native is
needed on the detached native component.

Meta initial control map preserves original disabled flags. Restore before
render so ownership/balance rules run last. Close/retry/mystery-refresh stay
available as before; failed initial status keeps dependent buttons locked.
Repro on M878 had5 null-data page errors; local/public final16 cases pass.

Checks: Python265total(skip1), JS348, staging60; real2-QA-account HTTP staging
add/retry/conflict/block/unblock/remove, other owner/world state unchanged.
Menu main/public3sizes green with captured actions only. Actual public profile
3sizes reads another real QA public profile; no relation/economy write. M878
tree/header/scroll/level regression passes. Forty-screen initial snapshot has
loading/scroll/ellipsis flags; do not claim all business flows or all UI pass.

Harness fixes: local directory URL must serve index.html, not fall through to
old public index. Recreate each Friends controller per viewport after the
deliberate account-change case; a correctly disposed controller must not be
revived. Public final metadata local_ui=false; only app window exposure and
data/callback fixtures. Initial public disabled profile and standalone boot
timeout preserved without enough evidence for cause; later full public run
and profile probe passed unchanged runtime. New profile harness captures module
URLs/SHA and pre-ready state on failure; keep monitoring startup reliability.

Release9runtime(2server+7frontend),3test-only staging. Zero-player/recent-match
guards before backup and immediately before one restart. Backup
`/srv/bb-html5/backups/before-team-m879-release-20261230150450Z`.
Game23035/tunnel4392; origin9/domain7/gzip7/dependencies7 hashes, health200,
newlog0ERROR. Also6actual HTML-selected URLs×identity/gzip=12matches, plus actual
browser app/m8_ui/m833 SHA. Public exact lookup differs from generic prefix as
expected;401 anonymous. No production relation/invite/grant/purchase tests.

Important staging pitfall: old helper PID file was stale while an older stage
still owned3301/49120. New process failed bind but old health200 falsely passed.
M879 helper verifies every listener's cmdline equals the exact staging app,
stops only those stage PIDs, forces staging BB_DATABASE, assigns BB_LAUNCH_ID
and verifies that instance plus process still alive. Final stage PID20807.
Do not use old health-only helper. Controller `work/bangbang-lead-m879/` contains
prepare_release.py, verify_release.py, verify_actual_urls.py, stage_social_smoke.py
and build_review.py. BASE1a5cbb4 is now STALE; never rerun against new live hashes.

Artifacts `E:/ToolLo/KiemTien/reports/bangbang-team/m879/`; controller gallery
`reports/m879-deploy-review/REVIEW.html` has6unaltered PNGs+SHA. Five requested
images remain unresolved:3small cosmetic icons, largeSVIP6, Dark Diamond PNG.
M876 selected Diamond uses original Flash40frames24fps; no substitute art.
No user mouse/keyboard control, force push, destructive reset or audio fetch.
