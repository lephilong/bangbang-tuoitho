# M884: exact PNG recovery and original commerce dialogs

Build: `bb-dark-native-commerce-m884-20261231`. Baseline: `6e59aad` (M883a).

## Correction to the previous nine-bitmap finding

All nine PNGs are now **byte-for-byte matches** for the saved Dark descriptor.
The earlier “different revision” diagnosis was wrong. `Container.blob()` skipped
an alignment NUL by shortening a fixed-length slice, silently dropping the last
PNG byte. Moving the entire read window by one byte recovers the original file,
with the exact descriptor SHA-256. A regression test demonstrated the final
`IEND` CRC byte was missing before the fix, and passes after it.

Source is the already saved **plaintext** BBP1 index, SHA-256
`6ef0cef50c2e681510b7934fbc4b0c5b22fee964c56717bcfd2450c3f8b4277d`.
`M884_NINE_BITMAPS.json` records each expected/extracted hash and index entry.
Files are copied as unchanged contiguous PNG bytes, without cropping, drawing,
re-encoding, or remote protected-package extraction. Source UI descriptor hash:
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.

The nine old original-library PNGs happened to be pixel-identical to the saved
index images. They remain available for older clients, but the current room
catalog now points to the exact source files and no longer marks these nine as
revision variants. This correction does not establish parity for other missing
icons/large SVIP6/diamond-strip files or for a newer live Dark release.

## Original Guild donation dialog

`CorpsDonateFrame`, 398×326, source component SHA-256
`6f196367c690167c03635293a054b317f523531a46659dca98aeb6083d59127a`,
now supplies the full frame, quantity controls, daily fields, currency radios,
button skins and captions. `CurrencyTypeFrame.cashGold` is the original state.
The existing local `donationState()` and acknowledged `guildPurchase()` action
still own prices, balances, daily limits and contribution conversion. No funds,
membership or contribution are updated optimistically by the dialog.

The dialog checks view/epoch/identity/connection generation, disables unavailable
actions and disposes its native renderer on rerender/close. Existing local rules
remain: contribution in multiples of 10, native count = points/10, cash price or
silver price from the Guild item catalog. The custom silver daily limit and cash
ABI limit are **local configuration**, not a newly recovered Dark economy rule.

## Original mystery-store purchase dialog and stale-offer fix

`StoreItemBuyAskFrame`, 398×400, source component SHA-256
`549bad3a76fd6912787bebd325da92e5f37b511ad541714bc3543ceeafee3043`,
replaces the generic red HTML confirmation. The original item slot, name,
quantity, `PriceLabel.CASH`, close and purchase controls are bound to the offer.
The local offer is one bundle per account/slot/period, so quantity is read-only
one and both quantity-step buttons are disabled. Bundle contents retain the
actual server item count; one bundle is not assumed to mean one item.

Previously the confirmation displayed an old offer but its callback read the
**new current period** after a status refresh. It could therefore request a
different period's product. The dialog now captures period/slot/item/count/price
when opened, rejects changes/stock exhaustion/already-bought state, rechecks the
current session and balance, and sends the captured period. Existing operation
IDs, receipt validation, retry/reconciliation and server settlement stay intact.
Native modal observers are disposed through the shared event modal close path.

## Verification and unresolved scope

The build tool and its four tests are staging-only; production receives frontend
files, not the extraction tool. No server rules changed in M884.

The staging browser test uses a disposable account, buys a creation card through
the existing native API, creates a Guild, submits a real 10-point/100-silver
donation, then purchases one real mystery-store bundle and validates price and
receipt. Guild donation and mystery purchase frames are checked at 1280×800,
1024×768 and 800×600. Unit tests exercise period rollover, changed offer fields,
insufficient funds, changed session and duplicate clicks.

Still unverified: active consumers of every legacy Flash UI class; hidden Dark
event odds/pools, stock/price configuration, reward settlement and Guild/VIP
backend rules. The mystery-store stock/period/limit and Guild contribution limits
remain the existing local implementation. Other generic event dialogs, deferred
Guild gifts/buyback/upkeep and the previously missing unrelated assets are not
declared completed by this release. No authenticated reference-account purchase
or source-server mutation was performed.
