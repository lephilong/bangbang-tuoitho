# M877 handoff

Live build `bb-dark-profile-m877-20261230`, runtime `5b83262`, previous baseline
`4dabb96` / M876. Read [results](BB_DARK_PARITY_M877_RESULTS.md),
[source](DARK_PROFILE_SECTION_M877.md),
[asset check](M877_FILELIST_HASH_AND_ASSET_CHECK.md) and
[QA](QA_M877_PROFILE_SECTION.md).

Public profile history now displays the resolved rank name rather than raw
elo_section_id and restores the source heading at(86,0,160,22),14px,left. Existing
lower value stays(51,21). Exact source is captured `qw` at decoded char1081175 /
UTF8 byte1081235, SHA920ad94e…65957. ID18→Thách Đấu; ALL other IDs use flow
section name→matching mode1/nSectonId table row→Chưa xếp hạng. No native-string
or positive-ID-only branch. This is presentation binding; Elo/rank/season and
public/private data contracts are unchanged. No new art/layout design.

Source inventory pass: known VIP1 original bytes establish content-MD5 filename
mapping. 28632 PNG files across four named original/cache roots were content
hashed; no targets. Exact largeSVIP6 physical name now verified as
54623d45eb4d2481115fb10b230facfe.png. Project rez positive control matches source
VIP1 but target404.43 positive control does not match, so no targetprobe there.
Three shopicons, SVIP6large and rank5 DarkPNG remain unavailable; no stand-ins,
auth retries, decryption or broad media downloads. M876 selected Diamond native
Flash fallback remains untouched and is not claimed PNG pixel parity.

Checks: helper2 tests (actual flow catalog plus mode1 table fallback), fullNode345,
staging50. Browser real profile first, then page-cache IDs18/2/0/999999 only.
Old public M876 had12 source mismatches over3sizes; local and public M877 all12
pass names/heading/geometry,0pageerrors/blockedwrites. Public code/catalog/images
were not overridden. No backend change/fullPython rerun; M875260(skip1) is prior
coverage, not an M877 full-suite result. Not every tab/game/event/UI is verified.

Release: two frontend files, no restart, gamePID32198/cloudflared4392. Guarded
zero-player/recent-checkpoint deployment, backup
`/srv/bb-html5/backups/before-team-m877-release-20261230094059Z`.
Origin2/domain2 hashes and2gzip/health200/newlog0ERROR verified.
Helper BASE4dabb96 is now STALE; never rerun against modified live hashes.

Reports E:/ToolLo/KiemTien/reports/bangbang-team/m877. Controller
reports/m877-deploy-review/REVIEW.html has6unchanged before/after PNGs and SHA.
Three M877 worktrees source/ui/qa were used; source and UI/QA commits accepted.
Only one UI editor. Root owns index/bundle/integration/release. No user mouse
or keyboard control, force push, reset or real game/economy test writes.
