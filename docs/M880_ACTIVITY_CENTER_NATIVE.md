# M880 — Activity Center native Dark UI

## Source oracle

- Saved active client: `E:\ToolLo\KiemTien\bbdark-shots\client.js`, SHA-256
  `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
- Active renderer `S6 extends Ye("ActivityCenterFrame")` starts at decoded
  offset `1,960,095`; a 6,000-character callsite slice hashes to
  `aef44c53a27b3dec1fc74b46e41e66338784c0cd0caa6289b3fd8b10f5e5efb1`.
- Original descriptor source: `E:\ToolLo\KiemTien\reports\bangbang-team\m871\dark-ui-source\ui-json.bin`, SHA-256
  `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- `mxml.main.ActivityCenterFrame` descriptor hash
  `94212f381120f3e3b4b29a73c019e6c5649334a9aae58087c3aa7f8a30ce5301`,
  812×512. `lstAct` is x47/y83/204×392; `vboxQuest` x283/y76/476×406;
  `btnGoTo` x462/y450/100×33; `lblTimeCount` y419; close is 24×24 at
  right14/top33.
- `mxml.main.ActivityCenterItemFrame` descriptor hash
  `89c822b8e8b7730cc2cbe3dd4aeab3781a87a1a9b28f64ed05f38b18bf05a4a9`,
  184×77. Its active renderer hides `imgState` and `lblTime`, writes
  `lblActName`, applies the native `SELECTED` state and handles row selection.
- `mxml.questmission.AwardItemFrame` hash
  `e046e1710faa8d2aafa3710970c865dc809284961c4073933063e3aed018abc7`.
- Source scrollbar helper is `ut` at decoded offset 852,564. It mounts the
  track at x230/y83/h392 and uses 77px row steps; it does not resize `lstAct`.
  Native scrollbar image hashes are recorded in `www/html5/m84_flow_catalog.json`
  for `flow.scrollbar_up`, `down`, `block`, and `bk`.

The saved Dark callsite hides only `cbSelected`, `_ActivityCenterFrame_Text3`
and `lblTimeCount`. It populates the native 23-row activity list, selected
activity name/level/time/description and native reward renderer, then gates the
original `btnGoTo` by lobby, level and the available rank/bonfire/mystery state.

## Local adapter

`www/html5/m834_activities.js` now binds the project’s 23 activity rows and
existing route/availability logic to those original native components. The
local trial facts, configuration caveats and unresolved-rule text stay inside
the original scrollable `txtQuestDesc`; they do not add a new visible control.
Local project routes and server rules remain adapters and are not claimed as
Dark server parity. The work changes no event API or economy behavior.

The pre-M880 `M834Activities.initExtra()` hid `lstAct`, `vboxQuest` and
`btnGoTo`, replacing them with `.m856-activity-panel` list/detail cards; this
was the verified presentation gap addressed here.
