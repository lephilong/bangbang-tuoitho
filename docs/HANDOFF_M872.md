# Bang Bang — M872 handoff

Repository: `bangbang-tuoitho`, branch `master`.
Website: https://bangbang.goltong.io.vn/html5/ .
Deployed build: `bb-dark-native-ui-m872-20261229`.

Current implementation and validation are recorded in
[BB_DARK_PARITY_M872_RESULTS.md](BB_DARK_PARITY_M872_RESULTS.md).
The source policy is [DARK_UI_SOURCE_POLICY.md](DARK_UI_SOURCE_POLICY.md).

M872 mounts original `ItemBuyAskFrame` 398×498 for normal/cosmetic purchases,
`CharAvatarGoodsFrame` 250×380 for Avatar/Phông nền, and source-backed rank/Guild
grids. Existing prepare/apply/reconcile and C250 contracts remain. Cosmetic
confirmation uses the small garage item icon, while cards keep the large
preview. Three unavailable original icons are explicitly identified in the
existing status label; their legitimate offers remain purchasable.

Validation: Python 250 passed (1 skipped), JavaScript 334/334, isolated staging
39 passed. Public 56/56 file hashes match. Public browser suites use no local
UI, image or catalog overrides; no real purchase/apply/equip operation occurred.
Game was not restarted. Backup:
`/srv/bb-html5/backups/before-team-m872-release-20261229034710Z`.

Evidence: `E:/ToolLo/KiemTien/reports/bangbang-team/m872/`.
Original client: `E:/ToolLo/KiemTien/bbdark-shots/client.js`.
Original descriptors: M871 `dark-ui-source/` directory.
Supplied resource library: `E:/WEMAKE/BangBang/official_rez`.

Open items: exact small midFestival/christmas/springFestival_2016 icons;
original open-box/recovery dialogs; animated rankStrips and exact Junxian art;
Tank/Pet ranking APIs and romantic data; source parity for rank queue/history
and utility menu; other unverified event rules/map130/Santa. Four leaderboard
tabs have real local APIs. This release does not establish whole-game parity.

AS3 rank descriptors in the archive are not the active Dark HTML leaderboard.
CSS source changes are built through `tools/build_m852_boot_styles.py`; the
generated bundle is checked against its source. Reusable headless checks are
`tests/browser_dark_shop_native.py` and
`tests/browser_m872_cosmetic_native.py` (`BB_SHOP_PUBLIC_ONLY=1`).
