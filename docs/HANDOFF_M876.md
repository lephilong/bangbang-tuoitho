# M876 handoff

Live build `bb-dark-inventory-diamond-m876-20261230`, runtime `a3fbf70`, previous
baseline `276ea4d` / M875. Read [results](BB_DARK_PARITY_M876_RESULTS.md),
[source checks](DARK_M876_FIVE_GAPS_SOURCE_CHECK.md) and
[UI source map](DARK_M876_UI_SOURCE_MAP.md). No whole-game parity claim.

Cosmetic inventory: remove the extra green permanent-item action; keep source
portrait-button action, add full card title, restore bonus11px/#ffb795.
Active source is minified v5 at decoded character916842/byte916902, not the
previous interior917147 offset. `mo` purchase begins character1500623/byte1500683.
Original open-box/recovery dialog handlers remain unverified; existing local
prepare/apply/reconcile compatibility UI is unchanged.

Selected ranked type5 can play the exact M84 native movie through the existing
menu manager/renderOffset path. Only one selected Diamond row; source SHA2c9b…,
moviec5a9…, source/render tagstreamb069… all pinned, no scripts/sounds. Original
40-frame24fps timeline and8nested sprites preserved. Asset is tracked in GitHub
now, from byte-identical deployed library, not a new conversion. Seven M875
rank PNG strips unchanged. The exact Dark rank5 PNG is STILL MISSING; native
source fallback is not proof of PNG pixel parity. Three shopicons and large
SVIP6 remain unresolved. No preview/small-image aliases, invented artwork or
new authentication retries; public current Dark portal did not expose new index.

Checks: full JS343, staging50; browser red inventory baseline12extra buttons →
green at3sizes/2categories, mock UI mouse+Enter callbacks with0realclient equip.
Diamond local and public at3sizes verified actual playing/SWF SHA/bytes/one
player, decoded-frame motion, reduced-motion static and detach cleanup.
Public raw crop changed209pixels. No pageerrors/blocked game writes; fixture
rows only cache, no grants/rank/purchase/equip/claim. M876 had no backend change;
full Python260(skip1) is the prior M875 result, not a new M876 full-suite run.

Production:3frontend files replaced; existing immutable SWF dependency verified
read-only, including staging's shared asset path. Backend PID32198 and
cloudflared4392 unchanged, no restart. Zero-player/checkpoint guard, backup
`/srv/bb-html5/backups/before-team-m876-release-20261230080123Z`.
Origin4/domain4hashes and3gzip/health200/newlog0ERROR verified.
Helper BASE276ea4d is now STALE; do not rerun M876 deploy against changed hashes.

Reports E:/ToolLo/KiemTien/reports/bangbang-team/m876; inventory-public and
diamond-public have live-build code/asset checks (no local override). Controller
reports/m876-deploy-review/REVIEW.html has6unchanged PNGs plus SHAmanifest.
Browser scripts are tests/browser_m876_cosmetic_inventory.py and
tests/browser_m876_diamond_movie.py. Do not use user mouse/keyboard. Root
completed final QA/release directly after workers exhausted workspace credits.
