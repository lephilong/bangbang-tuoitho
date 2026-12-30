# M876 Diamond timeline QA

The renderer uses the existing M84 original Flash movie, not a reconstructed
or recovered Dark PNG strip. Source and movie hashes/tag streams are documented
in [source evidence](DARK_M876_FIVE_GAPS_SOURCE_CHECK.md). Only the selected
rank type 5 row is eligible, with exact source/movie/tag-stream pins and an empty
script-tag list. Other rows preserve their static or M875 PNG-strip path.

The browser fixture reads actual own profile/leaderboard data first, then places
eight temporary rank rows in the page cache. It does not write ranks, entitlement,
inventory or rewards. It uses a disposable QA account and an isolated headless
Chrome, not the user's mouse/keyboard or browser session. Media requests are
blocked; the verified movie has no sound tags.

Local result: `diamond-root-local/` under
`E:/ToolLo/KiemTien/reports/bangbang-team/m876/`. All three viewport sizes
(1280×800, 1024×768, 800×600) reached `native-swf`/playing with the exact logical
asset, source SHA and movie SHA, one active Diamond movie and an attached player.
The full public SWF response was HTTP200, 256668 bytes and matched the expected
SHA. The original 200×200 stage is still scaled to the existing 26×26 icon host;
the preserved viewing RECT includes the original glow overhang.

Two cropped captures 350ms apart have different decoded RGBA data (225 changed
pixels in the local sample), establishing actual motion rather than merely a
playing flag or PNG metadata difference. Raw `diamond-motion-a.png` and
`diamond-motion-b.png` are saved without editing. Fixture levels are10, and the
crop stays inside this row, excluding the other animated medals and level FX.
Browser reduced-motion emulation stops/destroys the native player and reveals
the static fallback; switching back restarts verified playback. Selecting a
different row removes the Diamond manager entry, and leaving the page removes
the fallback host. No page errors or attempted blocked game writes occurred.

This is not a 5v5 FPS/memory benchmark, cross-browser certification, or pixel
comparison with the unavailable Dark rank-5 PNG strip. The setting disabled,
renderer failure or mismatched asset metadata must keep the existing fallback.
The exact Dark strip remains an explicitly open resource gap.

The same fixture on the previous public M875 build was red: it timed out
waiting for the selected row's native playback, while the old renderer remained
static. That log is `checks/diamond-before.log`; this is an intentional red
baseline, not a deployed regression or a claim that all baseline sizes passed.

The public-only M876 run passed the exact
`bb-dark-inventory-diamond-m876-20261230` build at all three sizes with
`local_ui:false`. Public code/catalog/images and original movie came from the
live domain. The two public frame crops changed209 decoded RGBA pixels; the
movie was HTTP200 with the pinned size/hash. Reduced-motion and cleanup passed,
one Diamond player was active, and no page errors or attempted blocked writes
occurred. JSON and raw screenshots are in `diamond-public/` under the report
root above. No fixture rank or inventory was written to the game server.
