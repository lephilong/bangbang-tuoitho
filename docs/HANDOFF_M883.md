# M883 handoff

Superseded in part by M884: all nine previously mismatched bitmap files are now
descriptor-byte-exact after fixing an aligned-PNG extraction bug. See
`M884_NATIVE_COMMERCE_SOURCE.md`; do not repeat the old revision diagnosis.

User goal: original Bang Bang Dark UI and working PvE co-op, Guild, shop and
events; update GitHub and website; record unknowns. No physical mouse/keyboard
automation. Continue with verified source, preserve server authority and private
account boundaries.

Runtime build: `bb-dark-coop-room-m883-20261231`; baseline `cd39e3f`.

Follow-up build: `bb-dark-coop-room-m883a-20261231`, based on core runtime
`5ced223`. The PvE-team entry button now disables while `mutable` is false,
matching `openTeamFinder()`'s existing server-readiness guard. Previously its
enabled appearance could accept a click that the handler silently ignored
during initial synchronization. This changes no game rule or original art.

Changes: original RoomTipsFrame and CorpsSkillShortCutFrame in co-op and solo
PvE rooms; closed third source card; source map/difficulty positions; personal
entry status with account/room/generation/disposal guards. Original tip button
caption replaces added HTML text. Old CSS Guild frame and co-op brief removed.

See `M883_PVE_ROOM_SOURCE.md` and `M883_PVE_ROOM_ART.json` for provenance and
revision/consumer limitations. Nine bindings use a different original Flash
bitmap revision. Co-op remains two-person type3 map201 with local reward/entry
rules. The co-op skill shortcut routes into the existing Guild UI; solo keeps its
acknowledged skill picker. VIP promotional art does not activate payments.

Tests: `tests/m883_coop_lifecycle.mjs` protects late personal-status responses;
`tests/staging_m883_room.py` exercises two disposable accounts, three viewport
sizes, room passwords/invitations/readiness and scene entry; `tests/staging_m883_solo.py`
checks solo presentation and a separately labelled Guild skill render fixture;
`tests/browser_m883_routes.py` checks PvP hall, PvE finder, Guild, normal shop and
activity center at three sizes without production game writes.

Controllers/evidence stay outside the repo in the current conversation workspace
under `work/bangbang-lead-m883` and
`E:\ToolLo\KiemTien\reports\bangbang-team\m883`.
Private staging is separate from production. The final release evidence/report
records actual deployed hashes, commit, backup and observed test outcomes.

Remaining work: verify more active Dark consumers/source art and original event
dialogs before replacing local adapters; do not treat a native source class as
proof of hidden reward/payment/AI rules. Existing missing-asset and map130/Santa
uncertainties remain documented, and do not block unrelated improvements.
