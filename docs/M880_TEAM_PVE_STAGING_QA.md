# M880 team PvE/password staging QA

## Environment and scope

Executed only against the root-owned isolated staging forward `http://127.0.0.1:13380` (health instance `m879-stage-32f4c0f8ff14c15e`). The harness refuses every other hostname/port, registers two disposable accounts, blocks media requests, and suppresses only audio-preload methods so the headless scene can be reached without fetching or playing sound. It records account suffixes and phases only; credentials are never written.

## Verified flow

Both clients reached ready and completed room-support status before room actions. The run created a locked team PvE room, invited the second account, rejected a wrong password, rejected the old password after an edit, accepted the new password into the same room, cleared the password, readied both clients, started team PvE, selected and confirmed owned tanks, entered the scene with both accounts, then left and returned both to lobby. No game result, rewards, or grant were settled or claimed.

The initial harness failure happened because it treated game phase `ready` as sufficient before room-support status was received. After adding `ensureRoomSupport()` and the received/idle wait, invite and password actions succeeded. A later test-only audio abort initially caused the scene loader to reject; the final harness both aborts media URLs and replaces the audio-preload methods with no-op functions in the test page, leaving game and room actions intact.

## Final artifact

Redacted report: `E:\ToolLo\KiemTien\reports\bangbang-team\m880\staging-team-pve-final4\team-pve-password.json`.

This verifies the current staging room contract and two-account flow. It does not claim parity with unavailable original Dark PvE room-list APIs.
