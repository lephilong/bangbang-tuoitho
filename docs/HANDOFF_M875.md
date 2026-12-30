# M875 handoff

Live build: `bb-dark-rank-fx-m875-20261230`. Baseline `fece777` / M874.
Runtime commit `a9bc6bc`, extended QA `9f86d0f`.
Read [results](BB_DARK_PARITY_M875_RESULTS.md),
[source evidence](DARK_ICON_AND_RANK_STRIP_SOURCE_M875.md), and
[browser QA scope](QA_M875_PLAYER_RANK_PARITY.md).
Release: 21 runtime files, one backend restart after the zero-player/recent
checkpoint guard. Backup
`/srv/bb-html5/backups/before-team-m875-release-20261230071920Z`.
Origin 21 hashes, domain 20 hashes, seven gzip, health 200 and new error log 0
verified. Game PID32198, cloudflared PID4392. Final public browser results are
recorded in the linked QA and results documents.
Public-only browser QA passed all three viewport sizes with the exact live
build and no UI/catalog/image overrides. VIP/rank fixtures are temporary cache
rows, not account grants; actual first three API rows had all VIP fields at0.
No page errors or attempted blocked game/economy writes. Six byte-identical
before/after screenshots are in the controller workspace's
`reports/m875-deploy-review/REVIEW.html`.

Player ranking UI now uses the captured active Dark `Vw`, `pm`, `vs`, `$p`,
`Tr` and `em` handlers: level strips, vertical rank strips, small/large VIP and
VIP name colors, source CSS. The live authenticated Dark session was unavailable;
these claims refer to the hash-identified saved client/CSS and public packages.
Do not infer active usage from an archived AS3 descriptor alone.

`m8_assets.js` installs six level strips only when the original M83 source SWF
SHA matches. Original logical movie aliases remain unchanged. The new catalog is
a static JS import, not another boot-time JSON fetch; PNGs load on display.
Thirteen PNGs total 29,588,451 bytes, lazy loaded. The six level sheets total
about 214KB. Large rank sheets retain original bytes and metadata.

`m82_menu_animation.js` manages external WAAPI strips separately from native
movie slots. Pause/resume follows enabled/reduced-motion/visibility and
intersection state; detach, rerender, release and dispose cancel registrations.
No per-row Ruffle instances were added.

Backend `ranked_matches.rank_list` reuses M874's owner-scoped public VIP helper.
Real rows use their current world/profile; bots and missing owners receive zero
VIP facts instead of stale cached facts. Legacy fallback is limited to the
legacy owner. No new DB schema, grant, currency/item write or rank scoring change.

Original resource resolver `N()` uses a BBP1 index. Direct logical-path 404 does
not establish absence. Level/rank JSON packages and all accepted PNGs were
fetched by exact index entries, SHA-checked and decoded; no aggregate music/audio
bundle or authentication bypass was used.

Still missing: three exact small item icons (2900009/2900012/2900013), rank strip
5 and large `super/SVIP6.png`. The original public garage package now confirms
the three icon ID/path mappings, but PNG bytes remain unresolved. Christmas is
`d90e5523...`, not the older `d90e5525...` typo. Invalid 1×1 bodies and preview
SWFs are not those icons. Preserve the explicit gaps; do not invent aliases.

Rank 5 keeps prior static fallback; available types are 0,1,2,3,4,6,7. Original
rank type 0 metadata yields a 1px clipped height at width 28; do not silently
redesign it. Missing large SVIP6 is omitted by the source-style helper; the
small SV6 badge works. These are not claims that all VIP artwork is complete.

Tests: Python 260 (skip 1), JavaScript 343, staging 50. Browser uses disposable
QA accounts and temporary cache fixtures for normal/expired/super VIP, levels
and rank types at 1280×800, 1024×768, 800×600. It does not grant real entitlement,
purchase, equip, claim, join or start a match. Synthetic document.hidden is
disclosed separately from actual reduced-motion browser emulation.

Release helper baseline must be refreshed for any later release. Root owns
integration/index/CSS bundle/release; one UI worker, independent source and QA.
Do not rerun the M875 deploy helper against already changed production hashes.
No force push/reset or user mouse/keyboard control. Existing unverified gameplay,
event, reward and other UI gaps remain; this batch does not complete all game
features.
