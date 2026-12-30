# M879 deployed Friends options QA

Target: `https://bangbang.goltong.io.vn`, deployed build `bb-dark-friends-actions-m879-20261230` (runtime release `9abbe96`, per integration owner).

## Result

The authoritative browser harness completed all three viewport scenarios. Native FriendsOptionFrame, source gates, exact-name search behavior, Guild invite ownership/occupancy guards, stale response dismissal, and popup lifecycle checks passed. There were no JavaScript errors and no blocked write requests.

One check did not pass: the public profile info option was disabled at all three sizes, so the harness could not observe public profile navigation and recorded `public-profile-callback` as unresolved at 800×600. This report does not attribute the cause; integration owner is cross-checking the independent public profile test.

No relation, chat, block, Guild invite, purchase, or reward action was sent. The harness used fixture status/search data and captured callbacks only. It did not override deployed UI code or assets.

## Artifacts

Machine-readable report and screenshots: `E:\ToolLo\KiemTien\reports\bangbang-team\m879\friends-options-public\`.
