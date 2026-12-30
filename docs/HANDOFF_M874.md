# M874 handoff

Live runtime: `dc0edf4`, build `bb-dark-guild-vip-m874-20261230`; previous
baseline `5f2569a` / M873. Read [results](BB_DARK_PARITY_M874_RESULTS.md) and
[QA scope](BB_DARK_PARITY_M874_QA.md) before continuing.

Original small item icons 2900009/2900012/2900013 remain unresolved. Christmas
physical name is `d90e5523...`, not the old report typo `d90e5525...`. The
66-byte 1×1 body from 43/CF4VN is invalid, including its image data; do not count
HTTP 200 as recovery. Preview art is a separate binding. See source evidence
`DARK_ITEM_ICON_MAPPING_M874.md`; no auth retry or invented aliases.

Runtime changes: owner-scoped public VIP facts for inspect/Guild/Team/member
views, S1016 login and progress byte overlays, same-owner VIP tool gate.
Fallback to captured native frame only for `storage.PROFILE_ID`; absent values
on other owners are0. Stored0 and expired timestamps win. No provisioning,
currency/item change, new DB schema or grant. Source packet offsets6/46/68.
Room vip_level remains a presentation field, not entitlement. VIP daily-point
accrual/provisioning and future S1049 server emission are not verified.

UI: source-matched smallV/SV badges, Guild level→name→VIP, TeamVIP→name,
Guild rank1..5 images and native view art, original43px level CSS. Root builds
m852_boot_styles.css from source. Active web source governs usage; stored AS3
descriptors alone are not proof of a mounted frame. Distinguish source account
membership/permissions before comparing Guild screenshots.

Checks: six focused VIP Python red→green, full Python 256 (skip 1), JS 336,
real builder test green, staging 46. Browser fixtures cover normal/expired/super
VIP and rank/view/level art at three sizes using original assets. Fixture rows never
represent production entitlement grants; no real gameplay/economy writes.

Release:9runtimefiles, one backend restart after0-player/checkpoint guard.
Backup `/srv/bb-html5/backups/before-team-m874-release-20261230042216Z`.
Public 4 hashes/origin 9 hashes/4 gzip/health 200/log 0 ERROR matched. PID 26819.
Post-deploy public-only QA passed the exact build at all three sizes, no local
UI/asset/catalog overrides, no page errors or game/economy writes. Actual new
QA character S1016 VIP fields 0/0/0 match its own observechar.php row 0/0/0.
Future releases need a fresh manifest and baseline; do not rerun M874 helper
with stale before-hashes. No force push/reset, no mouse/keyboard control.
Three worktrees are .../work/bangbang-team-m874/{source,ui,qa}; root owns
integration/index/bundle/release, one UI editor, independent source and QA.
