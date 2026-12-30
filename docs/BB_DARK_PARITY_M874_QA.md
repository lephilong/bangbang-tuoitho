# M874 targeted Dark parity QA

## One source-backed gap: Guild and Team rank leader cells omit source VIP badges

Original client: `E:/ToolLo/KiemTien/bbdark-shots/client.js`, SHA-256
`920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.

- The active `gw` group-rank renderer at decoded UTF-8 character offset 1,032,637 binds each
  leader's `*_leader_vip`, `*_leader_super_vip`, and `*_leader_vippoint` into
  `Tr`. The Guild case also binds `guild_leader_level` to
  `chrome.charLevel${level}`. The active helper around character 602,367 evaluates
  timestamps against the native server clock, derives the level from VIP points,
  and picks the original small badge (`vip/Vn.png` or `vip/super/SVn.png`).
  Expired normal VIP therefore produces no badge. The active Guild DOM order is
  level badge, leader name, VIP badge; Team order is VIP badge then leader name.
- Current `www/html5/m82_leaderboard.js` before M874 emitted plain text cells for
  both group rank tables. Its leader cells did not evaluate VIP timestamps or
  points and did not render the Guild level badge.
- The source artwork remains the original Dark catalog. The screenshot
  `E:/ToolLo/KiemTien/bbdark-shots/99_vip.png` shows populated VIP identity and
  native benefit artwork (SHA-256
  `c7f96a92ebbb7e8ca60a75f368f6d97930353012822062e646426a3739ec58cd`).

The deployed M873 UI-only cache fixture recorded this gap for both Guild and
Team rows at 1280×800: normal VIP had no badge, expired VIP had no badge, and
super VIP had no badge. This was an intentional red assertion against the
baseline, not a failing real-account transaction. The fixture never changed
server account state, source assets, UI catalog or eligibility.

## M874 fix and QA

The UI worker's source-matched changes are cherry-picked as `c48f481`,
`92da4b9` and `fb459e6` on this QA branch. The reproducible browser fixture is
[`browser_m874_guild_vip_readiness.py`](../tests/browser_m874_guild_vip_readiness.py).
It registers a disposable account, blocks the relevant write routes, and records
actual Guild/inventory/profile/VIP surfaces at 1280×800, 1024×768 and 800×600.
It then injects short-lived rows into the page's in-memory leaderboard cache and
renders the actual group-rank UI with the original loaded assets. The fixture
covers active normal VIP, expired VIP and active super VIP for both Guild and
Team. Guild rows exercise all five native rank images and the native view
button. Assertions check resolved source asset URLs and sizes, no expired badge,
the 43-pixel native Guild level badge, and the accessible Xem label.

Run public baseline:

```powershell
python tests\browser_m874_guild_vip_readiness.py
```

Run the local frontend patch against the public API using workspace HTML5 code
and public original asset delivery:

```powershell
$env:M874_LOCAL_UI='1'
python tests\browser_m874_guild_vip_readiness.py
Remove-Item Env:\M874_LOCAL_UI
```

Set `M874_EXPECT_BUILD` to make the browser runner reject any other page build.

After deployment, the public-only form is:

```powershell
$env:M874_EXPECT_BUILD='bb-dark-guild-vip-m874-20261230'
$env:M874_AUDIT_OUTPUT='E:\ToolLo\KiemTien\reports\bangbang-team\m874\guild-vip-public'
python tests\browser_m874_guild_vip_readiness.py
Remove-Item Env:\M874_EXPECT_BUILD
Remove-Item Env:\M874_AUDIT_OUTPUT
```

The first public run is expected to fail its VIP assertion on M873 and save the
red measurement before exiting nonzero. Current results and screenshots live
under `E:/ToolLo/KiemTien/reports/bangbang-team/m874/`.

Observed: the public M873 fixture was red at all six Guild/Team × viewport
cases (no VIP decorations and no Guild leader level art). The local UI patch run
was green at all six cases: normal VIP 12 matched the original `V12` asset,
expired normal VIP emitted no badge, active super VIP 12 matched original
`super/SV12`, and all Guild leader rows included level art. Original asset URLs
were compared through the live asset manifest; rendered dimensions followed
the stage scale, including 0.8× at 800×600. Guild rank 1–5 images and
`clan/button_view.png` matched source asset URLs and scaled dimensions; the view
controls retained readable `Xem Guild ...` labels. Guild level art measured
43×21.5 native pixels before stage scaling. Both runs had zero page errors and
zero blocked write attempts.

Post-deployment public-only run passed on `bb-dark-guild-vip-m874-20261230`
with no local UI override. For the disposable account, native S1016 state and
the same character's read-only `observechar.php` row agreed: VIP time, points
and super VIP time were all zero in both views. The live account had no VIP
entitlement. Active normal, expired and active super VIP rank values remained
page-local fixture rows and caused no server mutations. Public JSON and
screenshots are in `E:/ToolLo/KiemTien/reports/bangbang-team/m874/guild-vip-public/`.

## State and scope notes

The older Guild screenshot `96_guild.png` (SHA-256
`5a88d56a807cca907beff6f7d5530e49d527315910a5f2d0b2bc192e7dfeb35`) is from a
joined reference account. The M873 Guild directory screenshot is from a fresh
account, so their member-versus-recruitment difference is state eligibility and
was not filed as a UI defect. No comparable read-only Guild account was
available; no join/create/leave/apply action was performed.

The M873 `18-vip-1280x800.png` has loading/template text, but a targeted live
check waited five seconds after opening the VIP and VIP privilege tabs. On the
disposable account those event tabs had no loading state and contained resolved
labels/rewards (`0 / 10`, VIP1 progress copy, daily benefit labels and VIP terms).
This indicates the captured loading/template state is not a stable failure in
that route. It is not the same route as the old screenshot's populated member
VIP popup and is not used as an equivalence claim.

No purchase, apply, equip, claim, spin, join, invite or room-start action was
issued. The live read-only pass saw no page errors and no blocked write attempts.
It covered the listed panels and fixture rows only; it does not verify all game
functions.
