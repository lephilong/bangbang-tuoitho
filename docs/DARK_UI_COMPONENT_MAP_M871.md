# Remaining UI source map — VIP, Guild, ranking

> M872 correction: the leaderboard entries below inventory the original AS3
> descriptors; they do **not** identify the active Dark web leaderboard. The
> captured Dark client constructs that screen with `gw` / `Vw` and the
> `m82-rank-table` / `m8134-rank-list` DOM/CSS. None of `SummerRankFrame`,
> `ClanRankListFrame`, `RankPlayerRender` or `RankChallengeRender` is referenced
> by that client. Do not mount those unused frames to claim web parity. See
> [DARK_ACTIVE_RANK_SOURCE_M872.md](DARK_ACTIVE_RANK_SOURCE_M872.md) for the
> verified active target. VIP and Corps/Guild mappings below are unaffected.

Source: `E:\ToolLo\KiemTien\reports\bangbang-team\m871\dark-ui-source\ui-json.bin` (plain original descriptor JSON, 4,018,780 bytes, SHA-256 `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`). The main VIP/Guild catalog files below declare this same source hash; listed component hashes were compared against the source descriptor records. Geometries are root `tree.properties.width/height` from the descriptor.

| Original descriptor | SHA-256 prefix | Geometry | Current main UI path |
|---|---|---:|---|
| `mxml.vip.VipViewFrame` | `7cefd98548723c97` | 682×610 | `m832_meta.js` VIP route, `m832_meta_catalog.js`; descriptor hash matches original |
| `mxml.vip.VipPrivilegeFrame` | `1f8a99806d36925a` | 860×591 | `m832_meta.js` VIP privilege route, same exact catalog/source |
| `mxml.clan.CorpsFrame` | `3944b47f9ec7d174` | 1018×618 | Active account Guild view: `m8_account_ui.js` calls `renderNetzoneGuild` in `m836_guild.js`; `m836_guild_catalog.js` contains exact original descriptor and source art |
| `mxml.clan.ClanMyInfo` | `53dc128d32562b4c` | 298×394 | Child panel in the native Guild descriptor set; current Guild view keeps the same component geometry |
| `mxml.clan.ClanRankListFrame` | `c766b7044011749b` | 788×340 | Guild tab in `m82_leaderboard.js`; current catalog does not include this frame descriptor |
| `mxml.main.rank.SummerRankFrame` | `3e644ff0d9f80c6a` | 882×532 | Leaderboard route in `m82_leaderboard.js`, military rows via `m81_profile.js`; full frame descriptor is not integrated there |
| `mxml.main.rank.RankChallengeRender` | `1526d471680d67dc` | 411×32 | Candidate ranked row for `m82_leaderboard.js` / `m81_profile.js`; not currently mounted as this original renderer |
| `mxml.main.rank.RankPlayerRender` | `3bc028331b51a90b` | 411×32 | Candidate player leaderboard row for `m82_leaderboard.js`; not currently mounted as this original renderer |
| `mxml.main.rank.RankTankRender` | `5991805807f3a389` | 411×32 | Candidate tank leaderboard row for `m82_leaderboard.js`; not currently mounted as this original renderer |

### Linked original art and availability

- VIP frames directly reference `controls/title/title_vip_t.png`, `controls/vip/img_buyVip_bg.png`, VIP level badges, `vip_process*.png`, and the privilege art `privilege_bg.png`, `img_award_bg.png`, `title_privilege_t.png`. Embedded sources remain indexed by original embed IDs. The active `m832_meta_catalog.js` resolves the source frames and all their direct art paths; it uses `VipViewFrame` and `VipPrivilegeFrame` by those names.
- Guild `CorpsFrame` and `ClanMyInfo` link to the ready-room background/shadow, recruitment title, pager, clan labels, row backing, info labels, and other original embed images. `m836_guild_catalog.js` has the exact source hash, these exact components, and corresponding logical image mappings. This is the active original-frame integration.
- `ClanRankListFrame` direct original art includes `rank/word_rank_t.png`, `clan/word_clanname_t.png`, `clan/w7_clanlevel_t.png`, `clan/w7_belongtocrops_t.png`, `clan/word_captain_t.png`, and `rank/row_dark_bk.png`. In the currently attached `m84_panels_catalog.json`, the four `clan/*` header-label images are missing from its asset map. The full frame is also absent from the current runtime catalog.
- `SummerRankFrame` links the original rank title/column labels, dark row backing, pager and notice art, Hall of Fame image, and VIP marker. The current `m84_panels_catalog.json` contains some matching rank art, but lacks `public/pager_bk_s.png` and `public/tip_msg.png` for this frame. The three row renderers above reference `public/cutline.png` and `vip/V1.png`; the player renderer also references `ladder/section_icon_bronze.swf`. Those paths are not in the current `m84_panels_catalog.json` asset map.

### Exact remaining dependencies

1. The `SummerRankFrame` and row-renderer inventory remains useful for archive research only. The active web target for `m82_leaderboard.js` / `m81_profile.js` is the original HTML/CSS renderer, not this unused AS3 hierarchy.
2. The same restriction applies to `ClanRankListFrame`: its missing header art does not justify replacing the active Dark Guild leaderboard with a different source screen. Use verified active bindings and CSS; keep unavailable art documented.
3. VIP and the active Corps/Guild frame already have source-matched descriptors and direct assets. This confirms their visual source mapping only; it makes no claim about VIP purchase availability or Guild business rules.
4. Original descriptors reference several embedded resources by `_embed_*` identifiers. Their logical source names/content must be retained through the existing descriptor bitmap map; the identifier itself is not sufficient grounds to invent a new filename or visual replacement.

This map is source evidence for the next UI integration batch, not a completion claim or a verification of game rules.
