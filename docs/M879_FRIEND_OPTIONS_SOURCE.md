# M879 source audit: Friends option popup

This note records the saved active Bang Bang Dark implementation for the popup
opened from a friend row. It is source evidence for UI integration; it does not
establish that this project's backend supports every reference action.

## Source provenance

- Saved active Dark client: `E:\ToolLo\KiemTien\bbdark-shots\client.js`,
  2,155,534 bytes, SHA-256
  `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
- `FriendsFrame` starts at decoded-character offset 1,232,635 (UTF-8 byte
  offset 1,232,695). The row handler calls `this.presentation.playerOptions`
  with the active chat host plus close/dismiss callbacks.
- `playerOptions` starts at decoded-character offset 870,657.
- Original descriptor archive: `E:\ToolLo\KiemTien\reports\bangbang-team\m871\dark-ui-source\ui-json.bin`,
  SHA-256
  `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
  It contains 402 component records. The exact `mxml.friends.FriendsOptionFrame`
  component hash is
  `d64ec1e2dbb2222f112e3cd2e994c5b1c82d6079834a6fadee617b4a9d6ed497`.
- Original stylesheet:
  `E:\ToolLo\KiemTien\reports\bangbang-team\m871\dark-ui-source\stylesheet-aa6ea5c9.css`,
  SHA-256
  `aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`.
  Relevant selectors are at lines 534–543; the player hit target and native
  button hover/disabled rules are lines 541–543.

## Component and popup geometry

The native descriptor is a 180×288 Canvas with a white 2px border, 10px corner
radius, 0.98 background alpha and original pale-blue fill. It contains three
labels at x=10 and y=5/30/50; the horizontal source cutline is at x=8,y=75,
scaled to width160. Its VBox is x=2,y=76,w=170,h=208 and has zero vertical gap.
The descriptor bitmap map binds the native info button art to the original
`friends/word_view_t` and `public/button_2_ss_green` embedded assets; retain the
source embed IDs and mappings rather than substituting a different icon.

At runtime, `playerOptions` uses this component and sizes the detached menu to
180×312. It anchors the menu beside a clicked `.friend-entry`, scales it to the
viewport, caps its position at the viewport edges, and assigns z-index3000.
The class is `dark-player-options`; the menu has role `menu` and the player's
name as its accessible label. Runtime sets the fill to `#e6f6fdf7`, a 2px white
border, 10px radius and `#0878ae` text. Player/Guild/Team labels are 158px,
bold15 Arial and ellipsize. The visible option rows use the native blue text,
bold14 Arial, 23px line height and 170px width. A native `btnWatch` info button
is placed at x=108,y=279. Outside pointer-down and Escape dismiss the detached
menu; dismissal clears the selected friend row state. The original CSS gives
the avatar hit-target at 2,1,50×64 and sets native button hover/disabled states.

The descriptor has a native `ADD_MASTER` state: it adds `btnAddMaster` at y=103,
moves the remaining buttons and sets the VBox height to228. The current runtime
list itself binds `btnAddMaster` with a null action; do not invent a master
request API from this visual state.

## Source action order and guards

The runtime's visible option list is created in this order: Add friend, Add
Master, Private chat, Copy name, Add to block list, Invite to Guild, Delete,
Watch battle. The player info button is separate. The native descriptor also
has `btnEnterRoom` and `btnGMOption`; current source runtime hides those plus
`lblRoomState` in this popup.

- Add friend is enabled when the UUID is neither already a friend nor blocked;
  it calls `client.addRelation(name)`.
- Add to block list is enabled when the UUID is not blocked; it calls
  `client.addRelation(name,2)`.
- Private chat opens the source whisper path. Copy name writes the player name
  to the clipboard.
- Invite to Guild requires no existing guild and an own team; if the public
  character lookup later reports a guild ID, the source disables the button.
  Its handler calls `guildAction("invite", {name,teamId})`.
- Delete is enabled for an existing friend or blocked UUID and calls
  `deleteRelation(uuid, blocked ? 2 : 1)`.
- Watch battle requires an unblocked, different player in lobby with a charUuid;
  it calls `observePlayer(charUuid)` and then dismisses the menu.
- The top-right native info button opens `hallPlayerProfile`.

The `FriendsFrame` search input filters friend/blocked names locally. Pressing
Enter on a nonempty value calls `addRelation(value, 1)`; the native block button
calls `addRelation(value, 2)`. This reference search is an add-by-name entry
point, not a search-results dialog. `addRelation` trims and validates a
  1–32-character name plus relationship type 1 or 2, encodes protocol message
  701 as string(name)+i32(type), then waits for `darkRelationAdded` with that
  relationship type. `deleteRelation` encodes message 702 as string(uuid)+
  i32(type), then waits for `darkRelationDeleted` matching UUID and type. The
  client source does not show how the server resolves a name to a UUID; that
  server behavior remains unverified here.

## Difference from the current adapter

At the M878 baseline, `www/html5/m833_friends.js` `options(peer)` constructs a
generic dialog with chat/invite/add/remove/block/unblock/copy actions. Its
`searchPlayers` performs `/api/friends/search` and shows generated result rows.
It does not mount `FriendsOptionFrame`, and it has no source-equivalent
`deleteRelation(uuid, kind)`, `guildAction("invite",...)`, `observePlayer`,
player-profile callback or disabled Add Master entry. These are specific
parity gaps; the existing account API must be checked before any corresponding
backend action is connected. The source UI descriptor and visible wording can
still be mounted independently of implementing unsupported business calls.

The M871 component inventory listed AS3 `SummerRankFrame` and
`ClanRankListFrame` candidates, but the later active-source audit says these are
not used by the reference web client's current leaderboard/Guild routes. The
M872 docs explicitly say not to port those unused descriptors as active Dark
UI. They are therefore excluded from the M879 live-gap list. Revalidate the
active bundle and current project before reopening that old inventory.
