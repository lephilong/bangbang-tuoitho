# M879 deployed Friends options QA

Target: `https://bangbang.goltong.io.vn`, deployed build `bb-dark-friends-actions-m879-20261230` (runtime release `9abbe96`, per integration owner).

## Result

The authoritative browser harness completed all three viewport scenarios. Native FriendsOptionFrame, source gates, exact-name search behavior, Guild invite ownership/occupancy guards, stale response dismissal, and popup lifecycle checks passed. There were no JavaScript errors and no blocked write requests.

The initial public run in `friends-options-public` recorded the profile info option disabled and could not observe navigation at 800×600. Its cause is unknown; that first report is retained unchanged.

A separate standalone asset probe timed out before the application reached its ready state. It produced no runtime callback evidence and does not establish a cause for the initial disabled result.

The final rerun in `friends-options-public-final` passed all three viewports and every focused check, including zero failures for the profile callback. An independent public profile probe opened the fixture profile for the test account at all three sizes, with no errors or writes. The actual browser response hashes matched the local deployed build for `app.js` (`99a952646d8992150442ef6948719beab01632e3ec0b07dbd3cff53f68892e16`), `m8_ui.js` (`35c8028bfe48b16d6a4c8cb50c827ccf947ef881dab7dfae0bb3c0b69ec4b3b1`), and `m833_friends.js` (`a6012941388831da9a04b2369a7e61fd00bff7f461e67c0d008338dcf5c46e47`). A separate response verifier matched selected module/style URLs across identity and gzip encodings (12/12).

No relation, chat, block, Guild invite, purchase, or reward action was sent. The harness used fixture status/search data and captured callbacks only. It did not override deployed UI code or assets.

## Artifacts

Machine-readable reports and screenshots: `E:\ToolLo\KiemTien\reports\bangbang-team\m879\friends-options-public\` (initial observation), `...\friends-options-public-final\` (passing rerun), and `...\friend-profile-public-probe\` (independent profile navigation). The 12-response URL/encoding check is at `...\release\actual-url-verification.json`.
