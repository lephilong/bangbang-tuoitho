# M873 handoff

Main repository: `bangbang-development`, branch `master`.
Live build: `bb-dark-ui-m873-20261229`, runtime commit `362237d`;
prior baseline `6126b71` (M872). M873 is already deployed and pushed.

Accepted runtime changes: `b1c198e` (source-correct cosmetic description binding),
`cde1ffb` (busy-state eligibility refresh), `eef2bb4` (wheel Tab focus).
Tests: `729ac60`, `6a7aca5`; source evidence: `f2d386c`.
The release commit adds only versioning and documentation.
Post-release test assertion commit: `8204862`. The final follow-up contains
the stable native-radio readiness check and observed public results, with no
additional runtime changes.

Read [M873 results](BB_DARK_PARITY_M873_RESULTS.md) before continuing. Do not
claim the three small item icons are recovered: original same-ID preview art
exists, ordinary item-icon PNGs do not. Do not silently alias the two bindings.
Reference normal login was rejected; no repeated auth attempts/reset/signup.

Only root owns index, bundle, integration and release. UI editor owns visible
changes; source researcher supplies exact bindings/hashes; QA uses isolated
headless Chrome without controlling the user's mouse or keyboard. Preserve
original artwork/layout; document unknowns and local rules. No force push or
reset of other work. Existing M872 unresolved functionality remains a backlog,
not evidence of completion.

Release payload is four frontend files, assets first and index last:
`m831_events.js`, `m84_shop.js`, `m8_account_ui.js`, `index.html`.
No game service restart is required. Guarded helper checks live before-hashes,
staging after-hashes, no native player connections and no recent active match
checkpoint; makes SQLite/code backup and has rollback on failure.

Observed origin/public hashes match 4/4, four gzip sidecars match, health200,
game PID19808 unchanged, both services RUNNING; no new ERROR/Traceback in watched
log. Backup `/srv/bb-html5/backups/before-team-m873-release-20261229155621Z`.
Do not rerun the initial helper against its old before-hashes; a future runtime
patch needs a fresh manifest/baseline and build version.

After any future deployment, verify public bytes/build and rerun public-only browser tests.
All actual purchase/apply/equip counters must remain zero; preview/cancel is
allowed. Record backup path and observed verification results in M873 results.
Full local checks: Python 250 (skip1), JS336; staging39. Read-only inventory:
40 screen states ×3sizes, not full gameplay/economy coverage. Bonfire/conversions
both settle within5s and remained populated30s; initial placeholders are transient.
Final public checks passed for all three fixes, purchase guarded mocks,
cosmetics/rank/Guild/Team, and stable Shop All/Gift with two-payment
alternate→primary/real preview/cancel. No UI/asset/catalog overrides. Quest
loading also settles at4.6s with156realquests; template labels are hidden.
Do not read native-radio geometry immediately after mount: its original skin
images determine intrinsic dimensions when loaded. Wait on the specific controls,
not every hidden image in the dialog. Do not force-enable controls during busy.
