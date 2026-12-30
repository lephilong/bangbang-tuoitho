# M880 room access UI provenance

## Native FindRoomFrame

- Active Dark callsite: saved `client.js` SHA-256
  `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`, decoded
  controller range `1,135,658–1,231,847`; the find-room handlers are in the
  `openFind` range around `1,142,924–1,150,000`.
- Descriptor: saved `ui-json.bin` SHA-256
  `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- `mxml.gameroom.FindRoomFrame` SHA-256
  `c22333efd0baaa4e19aaf7a03e83acb20f9a41b23f5f1ac77ccfc1275f19649d`, source
  size 358×258. `mxml.common.Box1` SHA-256
  `3292408d34b1ef27369e2e02d84a3687df9ad688e589aeaad37eb5172fad7964`.
- The native descriptor positions both inputs at x-centered, y=82 and y=148,
  each 210×35; the source confirm control is centered 17 px from the bottom,
  and close is 15 px from the top and right. The source image references and
  control ordering are retained. The stage centers the native frame at (330,180)
  in the existing 1018×618 room stage.
- Runtime bitmap refs are bound by SHA-256 to existing exact local `m826`,
  `m834`, and `m872` assets. Three path glyphs were copied byte-for-byte from
  `E:\WEMAKE\BangBang\official_rez` and hash-checked before catalog creation:
  `title_findroom_t.png` (`09354f7c4696065479e7ccff4061cf8704b36f9114d6be884a2288d954eaf840`),
  `label_goroomid_t.png` (`e979d288c901e97f99a9850064ad5af7431b040168ebce1aff9c0edd4d2f3d19`),
  and `word_inputroompassword_t.png`
  (`788e61f5e3e31d67810d179ff0f4e78f0ae59bc7a5aad4220270201b4b621be9`).
- This UI keeps the project's existing authenticated JSON `joinRoomCode`
  route, requires a six-digit room code, and supports the project’s 1–16
  character string password, which can include letters. The source input is
  numeric and six characters; password is masked locally. Partial native numeric
  room handlers also exist on the server; this change does not replace the JSON
  string-password contract with them. These adapter rules
  are documented differences, not claims of protocol parity.

## EditRoomPasswordFrame deferred

The source descriptor is `d1d15a96a544b4233da2d0bb2587422680d9c4009199fe99c2e98927baeb614e`.
The original `btnClearPwd` uses bitmap SHA-256
`4d1601d588ee1b4399524bf23b89fb442159cd87a5eb1b381d59a40ad8048548`, which was
not present in the 28,167 local PNG scan. The similarly named legacy asset has
SHA-256 `73e98c3b…` and is not byte-identical; it is not substituted. The edit
password flow therefore keeps its existing functional local dialog and server
contract. Its original numeric 1–6 character Dark input rule also differs from
the project’s 1–16 character string rule and is not imposed on the local API.

## Activity Center localization note

Reward item `2009038` has a Chinese source label without a Vietnamese mapping in
the saved catalog. The UI keeps the source ID and art and displays the local
Vietnamese translation “Hòm quà tiêu dùng tháng 9”. Other unavailable event
description strings retain the already documented Vietnamese summary fallback.
