# M881 inventory fixed-pack adapter

## Scope and evidence

- The active public Dark client has a generic item-action popover (`public/button60`) and a native `mxml.common.Box1` confirmation (`state=CONFIRM`, 354×288) with quantity controls. Its `bagActions` allowlist does not contain this project's fixed sign-in or bonfire pack IDs, so this change does not claim that Dark exposes those exact packs through its original bag action map.
- `button60.png` is the user's local original `E:/WEMAKE/BangBang/official_rez/zh_CN/gui_summer/controls/public/button60.png`, copied byte-for-byte as `www/html5/assets_m881_button60.png` (62×32, SHA-256 `8455e521b362f0c28b583fbf7803308c108dbd60f282e39a7fa6729783ffb4b0`). The confirmation's `button_window_green.png` resolves from the existing TankLib-backed flow catalog. Its title, input background, minus/plus/max PNGs are copied unchanged from the named original library; their hashes and source paths are recorded in `M881_PACK_ORIGINAL_ART.json`. The exact current Dark encrypted CSS bitmap revision is unknown; no encrypted `/p/*.bin` content was used.
- The project's reviewed server implementation does support the explicit `open_pack` action for exactly the sign-in present IDs and the four `bonfireQuests[].nItemId1` values. It consumes one present and commits reviewed table rewards. The UI adapter reuses the original generic use/confirmation art for this local server action; it does not add pack data or grant rules.
- Scope is deliberately limited to IDs 2000601–2000607, 2000650–2000652, 2001513, 2001515, 2001517, and 2001519. Other type-20 items and feed items are not opened here.

## Interaction and safety

Selecting an owned fixed pack in bag type 2 opens the source `nI` item-action popover at its native 68×70 geometry, with original 60×32 `button60` art for Xài and a disabled Xóa row because no delete consumer is verified. Outside pointer-down dismisses the popover as in the source. Its confirmation follows the public `gc` item-use layout: original title x140/y18, item quality/icon x55/y71, quantity input x128/y146/96×32 and OK x117/y235/120×35 in Box1 354×288. Quantity remains read-only 1 and plus/minus/max are disabled because the reviewed API consumes one pack per operation. It sends one `open_pack` request. Current UUID, slot, template ID, positive count, character generation, and profile are checked before a new request. A profile-scoped session receipt key preserves the same operation ID after an uncertain network result; if the pack disappears before its acknowledgement, the original confirmation reopens and retries with the saved operation ID without requiring a row that no longer exists. A mismatched operation or receipt is rejected. The server remains authoritative for ownership, rewards, and the one-item debit.

## Verification limits

The Dark account audit did not contain one of these packs. The completed M881 isolated-staging acceptance used a new QA account, obtained its current sign-in pack through the normal sign-in API, opened it through the real native bag controls, deliberately dropped the committed response, reloaded with the consumed stack absent, and replayed the same operation ID. The server returned the identical receipt, the pack stayed consumed exactly once, and the native wallet delta matched that single receipt. The accepted report has zero page errors, zero unexpected blocked mutations, and no local UI/module overrides. No account inventory, balance, UUID, or reward preview was copied into the project. The local adapter does not claim parity with a hidden Dark allowlist; it is a binding of the reviewed local fixed-pack API onto Dark's generic native item-use controls.


## Accepted checks

- `node --test tests/m881_inventory_pack.mjs`: 5 passed.
- `tests/browser_m881_inventory_stage_pack.py`: real endpoint acceptance, source Box1/quantity/image checks at1280×800,1024×768,800×600;1 sign-in grant and2 open attempts with the same operation ID.
- Canonical evidence: `E:/ToolLo/KiemTien/reports/bangbang-team/m881/inventory/real-stage-final5/report.json`. Earlier attempts are retained: one overlong QA username, an overly broad write blocker catching session/setup reads, and an image-readiness race were harness failures, not accepted product passes.
- This transaction test refuses non-loopback hosts or a non-M881 staging identity. No purchase, pack use or claim was tested on the real production player account.
