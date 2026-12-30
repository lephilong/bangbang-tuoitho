# M878 handoff

Live build `bb-dark-friends-m878-20261230`, runtime `fc264e3`, baseline M877
`fdd5ecd`. Read [results](BB_DARK_PARITY_M878_RESULTS.md),
[UI source](DARK_FRIENDS_TREE_M878.md),
[QA](QA_M878_FRIEND_TREE.md),
[additional asset search](M878_ADDITIONAL_LOCAL_HASH_SEARCH.md) and
[scroll art](M878_FRIENDS_SCROLLBAR_SOURCE.md).

Friends tree/header now follows the saved active Dark class, decoded1232635 /
UTF8 byte1232695. Three independent groups mentors/friends/blocked; name-only
header and native character-level canvas, source font/glyphs/34px rows, native
scroll track at244/1,height316. Source ut starts852564/byte852617. Track wheel
uses34px; viewport wheel stays browser-native. Thumb sync runs after content
rebuild, arrows/drag retain scaling, selected row/focus/scroll survive refresh.
Meta name/avatar/level changes redraw only the fingerprinted header. M875
nativeLevelStrip body is unchanged and now exported from M81 for reuse; Friends
level10 none,11/36 original14frame24fps strips. Managed pause/resume/dispose,
no additional Ruffle player. CSS changes scoped to Friends; quest styles kept.

Do not claim full Friends business/UI parity: local API has no mentors key;
that source group defaults empty. Existing Enter/server search and relation
dialogs remain adapters, not active Dark direct addRelation/playerOptions.
No new mentorship rules or backend protocol. Popup/direct API route remains
an explicitly documented source gap.

Five requested PNGs still unresolved. New scan checked16935 valid PNG files
outside the M877 roots,200 cache-like files by first8bytes (no PNG signatures),
and four archive metadata attempts (one portableZIP unreadable). No content
hash hits, no extraction/audio/decryption/password attempt. Four scroll PNGs
are existing M84/M85 source assets and distinct from the five missing images;
all original/deployed bytes, dimensions and SHA were verified. No substituteart.

Tests: fullNode345, staging50; M877 red baseline27source mismatches, M878 local
and public three viewport sizes green, zero errors/blockedwrites. Real trusted
viewport wheel tested (synthetic dispatch cannot prove browser default scroll).
Header descriptor has no explicit label height; don't invent h22/min-height34
or compare CSS bold literally against computed700. Actual header/row/source
oracles are in the authoritative main script tests/browser_m878_friends_tree.py.
Four scrollbar GETs200/SHA, level progression/reduced-motion/old-effect cleanup,
finalexternalCount0. All contacts and level changes are local fixtures; status
refresh is mocked. Callback capture only; no messages/relations/invites/grants.

Release: five frontend files, zero-player/recent-checkpoint guard, no restart.
Backup `/srv/bb-html5/backups/before-team-m878-release-20261230110651Z`.
Game PID32198/cloudflared4392 unchanged; origin5/domain5hashes,5gzip and4PNG
dependencies,health200,newlog0ERROR verified. Helper BASEfdd5ecd is now STALE;
do not rerun against changed production hashes. No backend/fullPython changes.

Reports E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-public and release.
Controller reports/m878-deploy-review/REVIEW.html has6unchanged PNGs/SHAmanifest.
1024/800 initial captures retained90px scroll;1280 initial starts0, not all
captures show the group headers. Root owns index/bundle/release, one UI worker.
No user mouse/keyboard control or unrequested communications.
