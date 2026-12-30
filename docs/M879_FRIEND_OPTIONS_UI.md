# M879 — Native FriendsOptionFrame integration

## Source

`www/html5/m833_friends_option.js` exports the exact saved
`mxml.friends.FriendsOptionFrame` descriptor. Its provenance is the Dark
`ui-json.bin` SHA-256
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`;
the component SHA-256 is
`d64ec1e2dbb2222f112e3cd2e994c5b1c82d6079834a6fadee617b4a9d6ed497`.
The saved client `playerOptions` method begins at decoded offset870657; the
popup and source guards are recorded in `M879_FRIEND_OPTIONS_SOURCE.md`.
The popup uses the source native component, embedded info-button assets, font,
geometry and hover/disabled CSS from stylesheet SHA-256
`aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`.

## Integrated behavior

- Clicking a friend or blocked row opens a fixed, viewport-clamped native
  180×312 menu beside that row. Outside pointer-down and Escape close it; Escape
  returns focus and selected state to the current row after refresh.
- Source order and labels are retained for Add friend, Add Master, Private
  chat, Copy name, Add to block list, Invite to Guild, Delete, Watch battle.
  Native room/GM options and room status are hidden as in the saved Dark client.
- Add friend, block, remove friend and unblock use the local relation receipt
  adapter with the selected target ID. Private chat uses the existing lobby
  whisper callback; copy uses the clipboard API. Block/delete do not add a new
  confirmation panel.
- Enter in the source search input and its Add/Block buttons use the project's
  opt-in `/api/friends/search?...&exact=1` adapter. It requires one exact display
  name before calling the existing relation receipt. Empty, ambiguous or error
  results do not call the relation adapter. The local HTTP adapter is not Dark
  message701; the reference server's name-to-UUID behavior remains unverified.
- Add Master remains disabled because the source runtime has no handler. Guild
  invitation requires known target Guild/Team fields to be empty and an own
  team. When local data lacks those fields, a read-only `observechar.php` lookup
  may fill them after checking `account_oid`; failed or stale lookups leave the
  action disabled. Watch battle remains disabled because this client has no
  `observePlayer` route.
- The native profile icon calls the existing account profile callback when M8UI
  supplies it. The row popup itself does not mutate profile or Guild data.

These unresolved actions and name-lookup differences are product capability
limits, not claims of full Friends business parity. The local mentors group
still has no status/API data or mentorship rules.
