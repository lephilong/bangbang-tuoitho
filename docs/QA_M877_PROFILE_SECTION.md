# M877 public profile section QA

The focused browser check is `tests/browser_m877_profile_section.py`. It opens a disposable QA account in headless Chrome, waits for its valid profile, then changes only the page controller's cached `elo_section_id` to source-backed cases 18, 2, 0, and 999999. No profile mutation, rank write, equipment action, purchase, or other gameplay request is sent. The harness blocks relevant write routes and fails if one is attempted.

The source oracle is the captured active Dark client `qw` handler documented in `docs/DARK_PROFILE_SECTION_M877.md`: section18 maps to “Thách Đấu”; all other IDs use the flow section catalog, then the matching mode1 section-table row, then “Chưa xếp hạng”. There is no separate native-string fallback for ID0; the tested0/unknown IDs have no matching source record. The resolved label appears both in the original history heading at native `(86,0,160,22)` with 14 px left-aligned text and in the section value at `(51,21)`.

## Evidence

Public baseline on `bb-dark-inventory-diamond-m876-20261230`, with no local UI override:

- `E:/ToolLo/KiemTien/reports/bangbang-team/m877/profile-section-red`
- Four fixture cases across 1280×800, 1024×768, and 800×600. The old UI showed raw `18`, `2`, and `999999`, used “Không Huy Chương” for ID 0, and omitted the upper resolved section heading: 12 source mismatches total.

Local patched UI run:

- `E:/ToolLo/KiemTien/reports/bangbang-team/m877/profile-section-local-green`
- All 12 render cases matched the source names and heading. At all viewports the heading measured native x=86, y=0, width=160, height=22, font 14 px, left aligned. The existing lower value stayed at native x=51, y=21. No page errors or blocked write attempts occurred.

The local run serves the repository's HTML5 modules while all data remains read-only except for page-local cache fixtures. The public run after release must unset `M877_LOCAL_UI`, set `M877_EXPECT_BUILD` to the deployed build ID, and rerun the same four cases.

Public post-release run on `bb-dark-profile-m877-20261230`, with no local UI override:

- `E:/ToolLo/KiemTien/reports/bangbang-team/m877/profile-section-public`
- All 12 cases passed with zero mismatches, page errors, or blocked write attempts.
