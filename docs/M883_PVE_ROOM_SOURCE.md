# M883: original PvE waiting-room components

**M884 correction:** the nine images described below as revision variants have
now been recovered byte-exactly. The original extraction window dropped the last
PNG byte; the different-revision diagnosis was incorrect. Historical M883
evidence is preserved; see [M884 source report](M884_NATIVE_COMMERCE_SOURCE.md).

Build: `bb-dark-coop-room-m883-20261231`. Baseline: `cd39e3f` (M882).
The final `bb-dark-coop-room-m883a-20261231` follow-up also aligns the existing
PvE-team entry button's disabled state with its actual `mutable` guard, so an
early click cannot be accepted visually while the handler refuses it.

## Verified source and changes

The saved public Dark UI descriptor (`ui-json.bin`, SHA-256
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`)
contains `RoomFrame.pve`, `RoomTipsFrame` and `CorpsSkillShortCutFrame`.
The descriptor trees in `m883_pve_room_catalog.js` retain the source properties,
coordinates, image keys and state operations; they are rendered by the existing
native renderer. The local co-op room now uses the original PvE right column
instead of the added HTML mission brief. A third card is explicitly **closed**;
there are still exactly two human seats.

The solo card's caption now resolves the selected skin for the same tank and
external ID, as the shared room card already does. It no longer labels a skin
portrait with just the base tank's name; missing/mismatched skin data falls back
to the base name rather than borrowing another tank's cosmetic name.

Source component hashes:

| Component | SHA-256 |
| --- | --- |
| RoomFrame | `161c73a3ae149e9d6eb3af4d4027048968e29c67c51b4eff55a342960f2fc5db` |
| RoomTipsFrame | `b2b1dcc167f9a4d72f2444a2bb2bf80d28be3420a4c3374888dd4faaa388991e` |
| CorpsSkillShortCutFrame | `ba35c68e74f7222aa09b2dbd5a117c05d5504e711114e7bf031f7058d546534b` |

`RoomTipsFrame` state `1` keeps exactly the tip1 banner and `btnBuyVip`.
Other source buttons are removed by the source state operations. Both solo and
co-op waiting rooms use its original caption bitmap; the former HTML “QUÀ VIP”
caption was removed. This button opens the existing VIP welfare panel. It does
not activate payments, grant lives, or implement the banner's promotional claim.

Both rooms use `CorpsSkillShortCutFrame`, including `HAS_CORPS` / `NO_CORPS`,
instead of the reconstructed CSS tab/frame. Dynamic skill icons still require:
the current account's own character metadata, membership, an opened native slot,
the lesser learned/researched level, the matching active/passive type, and no
duplicate skill in another slot. No catalog icon grants a skill. Solo PvE keeps
its existing acknowledged in-room picker. Co-op opens the existing Guild UI for
eligible skill controls; no unverified combat-equipment endpoint was added.

The personal entry counter reads `/api/team-pve/status`. Account ID, generation,
room ID and view lifetime guard late responses; requests abort on disposal and
refresh at most once per minute. Failure displays an unavailable status rather
than an invented balance. The game server remains the entry/start authority.

## Original assets and explicit limits

Ten PNG files were copied byte-for-byte from existing original library material;
no interface art was drawn or edited. Existing local art is reused by hash.
`M883_PVE_ROOM_ART.json` records original paths, used hashes and source descriptor
hashes. The tip1 JPEG is the existing archive-verified `room.tipVip` asset from
`m81327_pve_room_art.js`, unchanged.

**Nine bitmap bindings are original Flash revision variants, not byte matches
for the saved Dark descriptor revision.** This includes the Guild skill frame,
title, empty backgrounds/no-Guild caption and four tip-button captions. Unused
tip2/3/4 JPEG branches are retained as unresolved source references and are not
exposed or remotely requested by this adapter. The nested source picker factory
marker is not a recovered implementation of `CorpsSkillGrid`.

The current saved Dark client does not demonstrate the active consumer of every
Flash shortcut marker. The new adapter therefore establishes source component
parity, **not verified equivalence to every active Dark room/skill interaction**.
No new authenticated Dark audit or hidden server source was obtained in M883.

## Rules preserved; not claimed as Dark backend parity

Co-op stays local **rooms-v1 / native type 3**, map201, two humans, six shared
lives and three daily entries. It is not recast as the native type-4 solo room.
Host, ready, account-generation, invitation, password and start gates remain in
the existing client/server flows. No extra seat, observer, AI teammate, hard-mode
selector, stamina purchase or local reward grant is invented by this UI.

Guild, normal-shop and event services are unchanged in this release. Their
existing native screens and purchase preview/confirmation are regression-tested.
Hidden Dark matching, event odds/pools, shop prices/quotas, VIP payment settlement,
Guild war/reward rules, map130 and Santa wave/AI remain unverified where prior
source reports mark them so. The previous missing icons/large SVIP6/diamond strip
are not declared recovered by this release.
