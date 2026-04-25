import { InputManager } from "./game/InputManager";
import { Renderer } from "./game/Renderer";
import { NetworkManager } from "./network/NetworkManager";
import { LobbyScreen } from "./game/LobbyScreen";
import { AuthScreen, UserData } from "./game/AuthScreen";
import { soundManager } from "./game/SoundManager";
import { ChatBox } from "./game/ChatBox";
import { TANK_DEFINITIONS } from "./game/TankDefinitions";
import { UIModals } from "./game/UIModals";

/**
 * 🎮 BANG BANG TUỔI THƠ — v0.9.30
 * Flow: Auth → Lobby → Game
 */
document.addEventListener("click", () => soundManager.unlock(), { once: true });

// --- OVERRIDE NATIVE ALERT CỦA BROWSER ---
window.alert = (msg: any) => {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText = "position:fixed; top:20px; left:50%; transform:translateX(-50%); z-index:999999; display:flex; flex-direction:column; gap:10px; pointer-events:none;";
    document.body.appendChild(container);
  }
  
  const textMsg = msg?.toString() || "";
  const isError = textMsg.toLowerCase().includes("lỗi") || textMsg.toLowerCase().includes("không") || textMsg.includes("❌");
  const isSuccess = textMsg.includes("✅") || textMsg.includes("🎉");
  
  let bgGradient = "linear-gradient(135deg, #1976d2, #0d47a1)";
  let borderLeft = "#64b5f6";
  
  if (isError) {
    bgGradient = "linear-gradient(135deg, #d32f2f, #b71c1c)";
    borderLeft = "#ff5252";
  } else if (isSuccess) {
    bgGradient = "linear-gradient(135deg, #2e7d32, #1b5e20)";
    borderLeft = "#69f0ae";
  }
  
  const toast = document.createElement("div");
  toast.style.cssText = `
    min-width: 320px;
    padding: 16px 20px;
    background: ${bgGradient};
    color: white;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    font-size: 15px;
    font-weight: 600;
    border-radius: 8px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.5);
    border: 2px solid ${borderLeft};
    opacity: 0;
    transform: translateY(-20px);
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    text-align: center;
    text-shadow: 0 1px 2px rgba(0,0,0,0.8);
  `;
  toast.innerHTML = textMsg.replace(/\n/g, '<br>');
  
  container.appendChild(toast);
  
  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });
  
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-20px)";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};
// ----------------------------------------

async function main() {
  try {
    // === 1. AUTH ===
    const auth = new AuthScreen();
    const { token, userData, isGuest } = await auth.waitForAuth();

    let playerName = "Khách";
    let finalUserData = userData;

    if (userData) {
      playerName = userData.displayName;
    }

    // Force unlock tanks for testing
    if (finalUserData && finalUserData.ownedTanks) {
      if (!finalUserData.ownedTanks.includes("kurumi")) finalUserData.ownedTanks.push("kurumi");
      if (!finalUserData.ownedTanks.includes("ichigo")) finalUserData.ownedTanks.push("ichigo");
      if (!finalUserData.ownedTanks.includes("quancong")) finalUserData.ownedTanks.push("quancong");
      if (!finalUserData.ownedTanks.includes("gundam")) finalUserData.ownedTanks.push("gundam");
      if (!finalUserData.ownedTanks.includes("zoro")) finalUserData.ownedTanks.push("zoro");
      if (!finalUserData.ownedTanks.includes("phuonghoanglua")) finalUserData.ownedTanks.push("phuonghoanglua");
      if (!finalUserData.ownedTanks.includes("lubo")) finalUserData.ownedTanks.push("lubo");
      if (!finalUserData.ownedTanks.includes("thachsanh")) finalUserData.ownedTanks.push("thachsanh");
    }

    // === 2. LOBBY ===
    const network = new NetworkManager();
    const lobby = new LobbyScreen(finalUserData, network);
    console.log("[MAIN] Lobby đã khởi tạo, chờ XUẤT KÍCH...");
    
    const { name: finalName, tankType, gameMode, isCreate, roomId } = await lobby.waitForStart();
    console.log("[MAIN] XUẤT KÍCH thành công!", { finalName, tankType, gameMode, isCreate, roomId });
    
    // Ngắt lobby room
    network.disconnect();

    if (finalName) playerName = finalName;

    soundManager.unlock();
    soundManager.playBgm('/assets/netzone_music/audio/nhactrongtran.mp3');

    // === 3. GAME ===
    const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    if (!canvas) { alert("Không tìm thấy canvas!"); return; }

    document.getElementById("game-header")!.style.display = "block";
    canvas.style.display = "block";
    document.getElementById("game-hud")!.style.display = "flex";

    const input = new InputManager(canvas);
    const renderer = new Renderer(canvas);
    const chatBox = new ChatBox();

    let room: import("colyseus.js").Room;
    if (isCreate) {
       room = await network.createBattleRoom(playerName, gameMode, tankType);
    } else if (roomId) {
       room = await network.joinBattleById(roomId, playerName, tankType);
    } else {
       // Dự phòng rủi ro tìm nhanh (fallback)
       room = await network.joinBattle(playerName, tankType, gameMode);
    }

    // Hiển thị Waiting Room nếu Server đang chờ
    if (room.state.status === "waiting") {
        UIModals.get().openWaitingRoom(room);
    }

    chatBox.setOnSend((msg) => room.send("chat", { message: msg }));

    room.onMessage("match_end", async (data) => {
      // Dừng vòng lặp vẽ tạm thời hoặc vẽ đè lên
      if (!isGuest && finalUserData) {
        try {
          const res = await fetch("http://localhost:2567/api/inventory/match-result", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: finalUserData.username,
              gameMode: data.gameMode,
              kills: data.kills,
              isVictory: data.isVictory,
              wavesCompleted: data.wavesCompleted
            })
          });
          const result = await res.json();
          if (result.success) {
            // Cập nhật localUserData
            Object.assign(finalUserData, result.updatedUser);
            localStorage.setItem("bangbang_user_data", JSON.stringify(finalUserData));
            
            // Hiện Popup thông báo phần thưởng
            UIModals.get().openMatchSummary(data, result);
          }
        } catch (e) {
          console.error("Match result sync error", e);
        }
      } else {
        // GUEST: Just show frontend summary without syncing
        UIModals.get().openMatchSummary(data, null);
      }
    });


    if (!isGuest && finalUserData) {
      chatBox.addSystemMessage(`${finalUserData.displayName} — Lv.${finalUserData.level} ${finalUserData.rank} | 💰${finalUserData.coins} | ${finalUserData.ownedTanks.length} tanks`);
    }

    let lastChatCount = 0;
    const hudHp = document.getElementById("hud-hp")!;
    const hudKills = document.getElementById("hud-kills")!;
    const hudPlayers = document.getElementById("hud-players")!;

    const playerIndexMap = new Map<string, number>();
    let nextIndex = 0;
    const prevAliveState = new Map<string, boolean>();
    const prevHpState = new Map<string, number>();
    let prevBulletCount = 0;
    let prevLocalKills = 0;
    const prevSkillCDs: Record<string, number> = { Q: 0, Space: 0, E: 0, R: 0 };
    let killStreakCount = 0;
    let lastKillTime = 0;
    const prevBulletPositions = new Map<string, { x: number; y: number; tankType: string }>();
    let prevLevel = 1;

    canvas.addEventListener("mousedown", () => soundManager.unlock(), { once: true });

    function gameLoop() {
      const localPlayer = room.state.players.get(network.sessionId);

      if (localPlayer) {
        renderer.updateCamera(localPlayer.x, localPlayer.y, room.state.mapWidth, room.state.mapHeight);
      }

      if (localPlayer && localPlayer.alive && !chatBox.isChatOpen()) {
        network.sendInput(input.getInput(localPlayer.x, localPlayer.y, renderer.cameraX, renderer.cameraY));
      }

      renderer.clear();
      renderer.beginWorldDraw();

      room.state.powerUps.forEach((pu: any) => {
        renderer.drawPowerUp(pu.x, pu.y, pu.powerType, pu.active);
      });

      room.state.obstacles.forEach((obs: any) => {
        renderer.drawObstacle(obs.x, obs.y, obs.width, obs.height, obs.obstacleType, obs.hp);
      });

      if (room.state.gameMode === "capture") {
        renderer.drawCaptureZone(
          room.state.captureZoneX, 
          room.state.captureZoneY, 
          room.state.captureZoneRadius, 
          room.state.captureZoneTeam, 
          room.state.captureProgress
        );
      }

      room.state.bosses?.forEach((boss: any) => {
        if (boss.hp > 0) renderer.drawBoss(boss.x, boss.y, boss.width, boss.hp, boss.maxHp);
      });

      // Track bullet positions for impact VFX
      const currentBulletIds = new Set<string>();
      let curBullets = 0;
      room.state.bullets.forEach((bullet: any, bulletId: string) => {
        curBullets++;
        if (!prevBulletPositions.has(bulletId)) {
           if (bullet.tankType === "ichigo") {
             soundManager.playSoundObj("/assets/netzone_music/audio/ichigo_am_dan_ban_thuong_ichigo.mp3", 0.3);
           } else if (bullet.tankType === "quancong") {
             soundManager.playSoundObj("/assets/netzone_music/audio/Chem_E2_QC.mp3", 0.4);
           } else if (bullet.tankType === "gundam") {
             soundManager.playSoundObj("/assets/netzone_music/audio/gundam_gun_aa.mp3", 0.4);
           } else if (bullet.tankType === "zoro") {
             soundManager.playSoundObj("/assets/zoro_ban_thuong_zoro.mp3", 0.4);
           } else {
             soundManager.shoot();
           }
        }
        currentBulletIds.add(bulletId);
        prevBulletPositions.set(bulletId, { x: bullet.x, y: bullet.y, tankType: bullet.tankType || "warrior" });
        renderer.drawBullet(bullet.x, bullet.y, bullet.angle, bullet.ownerId === network.sessionId, bullet.tankType, bullet.isLaser, bullet.isRasenProjectile);
      });
      prevBulletPositions.forEach((pos, id) => {
        if (!currentBulletIds.has(id)) {
          const impactColor = pos.tankType === "blackpanther" ? "#e040fb" : "#ffcc00";
          renderer.addImpact(pos.x, pos.y, impactColor, 18);
          prevBulletPositions.delete(id);
        }
      });
      prevBulletCount = curBullets;

      room.state.players.forEach((player: any, sessionId: string) => {
        if (!playerIndexMap.has(sessionId)) playerIndexMap.set(sessionId, nextIndex++);
        const isLocal = sessionId === network.sessionId;
        const wasAlive = prevAliveState.get(sessionId);

        if (wasAlive === true && !player.alive) {
          renderer.addExplosion(player.x, player.y);
          soundManager.explosion();
          if (isLocal) soundManager.death();
        }
        if (wasAlive === false && player.alive && isLocal) soundManager.respawn();
        prevAliveState.set(sessionId, player.alive);

        // === KIỂM TRA MÁU TRẢ VỀ ĐỂ HIỂN THỊ CHỈ SỐ SÁT THƯƠNG ===
        const prevHp = prevHpState.get(sessionId);
        if (prevHp !== undefined && player.hp !== prevHp && player.alive && wasAlive !== false) {
          const diff = player.hp - prevHp;
          if (diff < 0) {
            const damage = Math.abs(diff);
            // Sát thương "Chí Mạng" nếu mất lố 20% máu tối đa trong 1 nốt nhạc
            const isCrit = damage > player.maxHp * 0.2;
            renderer.addDamagePopup(player.x, player.y, damage, isCrit, false);
          } else if (diff > 0 && player.hp <= player.maxHp) {
            // Hồi máu
            renderer.addDamagePopup(player.x, player.y, diff, false, true);
          }
        }
        prevHpState.set(sessionId, player.hp);

        renderer.drawTank(
          player.x, player.y, player.altitude || 0, player.turretAngle, player.bodyAngle || 0,
          player.hp, player.maxHp, player.name,
          isLocal, playerIndexMap.get(sessionId)!, player.alive,
          player.rage, player.skillECooldown, player.skillEMaxCooldown,
          player.tankType || "warrior", player.invincibleTimer, player.isBoss
        );
      });

      // === SKILL VFX TRIGGERS ===
      if (localPlayer && localPlayer.alive) {
        const angle = localPlayer.turretAngle || 0;
        
        // --- Black Panther ---
        if (localPlayer.tankType === "blackpanther") {
          if (localPlayer.skillQCooldown > 0 && prevSkillCDs.Q <= 0) renderer.addSkillVFX("bp_claw", localPlayer.x, localPlayer.y, angle, 500);
          if (localPlayer.skillECooldown > 0 && prevSkillCDs.E <= 0) renderer.addSkillVFX("bp_dash", localPlayer.x, localPlayer.y, angle, 400);
          if (localPlayer.skillRCooldown > 0 && prevSkillCDs.R <= 0) renderer.addSkillVFX("bp_rage", localPlayer.x, localPlayer.y, angle, 800);
          if (localPlayer.skillSpaceCooldown > 0 && prevSkillCDs.Space <= 0) renderer.addSkillVFX("bp_hunt", localPlayer.x, localPlayer.y, angle, 1200);
        }
        
        // --- Cửu Vĩ Naruto ---
        if (localPlayer.tankType === "naruto") {
          if (localPlayer.skillECooldown > 0 && prevSkillCDs.E <= 0) renderer.addSkillVFX("naruto_phan_than", localPlayer.x, localPlayer.y, angle, 1000);
          if (localPlayer.skillRCooldown > 0 && prevSkillCDs.R <= 0) renderer.addSkillVFX("naruto_rasen", localPlayer.x, localPlayer.y, angle, 800);
        }

        // --- Gundam ---
        if (localPlayer.tankType === "gundam") {
          if (localPlayer.skillSpaceCooldown > 0 && prevSkillCDs.Space <= 0) soundManager.playSoundObj("/assets/netzone_music/audio/gundam_gun_sp.mp3", 0.6);
          if (localPlayer.skillRCooldown > 0 && prevSkillCDs.R <= 0) soundManager.playSoundObj("/assets/netzone_music/audio/gundam_gun_r.mp3", 0.7);
        }

        // --- Zoro ---
        if (localPlayer.tankType === "zoro") {
          if (localPlayer.skillQCooldown > 0 && prevSkillCDs.Q <= 0) soundManager.playSoundObj("/assets/zoro_q1_zoro.mp3", 0.6);
          if (localPlayer.skillSpaceCooldown > 0 && prevSkillCDs.Space <= 0) soundManager.playSoundObj("/assets/zoro_space_zoro.mp3", 0.6);
          if (localPlayer.skillECooldown > 0 && prevSkillCDs.E <= 0) soundManager.playSoundObj("/assets/zoro_e_zoro.mp3", 0.6);
          if (localPlayer.skillRCooldown > 0 && prevSkillCDs.R <= 0) soundManager.playSoundObj("/assets/zoro_q2_zoro.mp3", 0.8);
        }

        // --- Phuong hoang lua ---
        if (localPlayer.tankType === "phuonghoanglua") {
          if (localPlayer.skillECooldown > 0 && prevSkillCDs.E <= 0) soundManager.playSoundObj("/assets/E_Phuonghoang.mp3", 0.7);
          if (localPlayer.skillSpaceCooldown > 0 && prevSkillCDs.Space <= 0) soundManager.playSoundObj("/assets/E_Phuonghoang.mp3", 0.6);
          if (localPlayer.skillRCooldown > 0 && prevSkillCDs.R <= 0) soundManager.playSoundObj("/assets/E_Phuonghoang.mp3", 0.8);
        }

        prevSkillCDs.Q = localPlayer.skillQCooldown;
        prevSkillCDs.E = localPlayer.skillECooldown;
        prevSkillCDs.R = localPlayer.skillRCooldown;
        prevSkillCDs.Space = localPlayer.skillSpaceCooldown;
      }

      if (localPlayer && localPlayer.kills > prevLocalKills) {
        soundManager.kill();
        const now = Date.now();
        if (now - lastKillTime < 5000) {
          killStreakCount++;
          if (killStreakCount >= 2) renderer.addKillstreak(killStreakCount);
        } else {
          killStreakCount = 1;
        }
        lastKillTime = now;
        prevLocalKills = localPlayer.kills;
      }

      // Movement trail for Black Panther
      if (localPlayer && localPlayer.alive && localPlayer.tankType === "blackpanther") {
        if (localPlayer.vx !== undefined && localPlayer.vy !== undefined &&
            (Math.abs(localPlayer.vx) > 10 || Math.abs(localPlayer.vy) > 10)) {
          renderer.addTrail(localPlayer.x, localPlayer.y, "#7c4dff");
        }
      }

      renderer.drawTrails();
      renderer.drawImpacts();
      renderer.drawSkillVFXs();
      renderer.drawExplosions();
      renderer.drawDamagePopups();
      renderer.endWorldDraw();

      // === SCREEN-SPACE UI ===
      renderer.drawKillstreakNotifs();

      if (room.state.killFeed?.length > 0) {
        renderer.drawKillFeed(room.state.killFeed.map((e: any) => ({
          killerName: e.killerName, victimName: e.victimName, timestamp: e.timestamp,
        })));
      }

      if (room.state.chatMessages?.length > lastChatCount) {
        for (let i = lastChatCount; i < room.state.chatMessages.length; i++) {
          const m = room.state.chatMessages[i];
          chatBox.addMessage(m.senderName, m.message, m.senderId === network.sessionId, m.teamId);
        }
        lastChatCount = room.state.chatMessages.length;
      }

      if (localPlayer) {
        const tt = localPlayer.tankType || tankType;
        const def = TANK_DEFINITIONS[tt];
        renderer.drawRageBar(20, canvas.height - 40, localPlayer.rage);
        
        renderer.drawProgressionHUD(
          20, canvas.height - 62,
          localPlayer.level || 1,
          localPlayer.exp || 0,
          localPlayer.expToNext || 100,
          localPlayer.gold || 0
        );
        if ((localPlayer.level || 1) > (prevLevel || 1)) {
          renderer.addLevelUpNotif(localPlayer.level);
        }
        prevLevel = localPlayer.level || 1;

        const skillBarX = (canvas.width - 4 * 56) / 2;
        const skillBarY = canvas.height - 70;
        renderer.drawSkillBar(skillBarX, skillBarY, tt, [
          { key: "R", name: def?.skillR?.name || "Ultimate", cd: localPlayer.skillRCooldown, maxCd: localPlayer.skillRMaxCooldown },
          { key: "E", name: def?.skillE?.name || "Skill E", cd: localPlayer.skillECooldown, maxCd: localPlayer.skillEMaxCooldown },
          { key: "SPACE", name: def?.skillSpace?.name || "Lướt", cd: localPlayer.skillSpaceCooldown, maxCd: localPlayer.skillSpaceMaxCooldown },
          { key: "Q", name: def?.skillQ?.name || "Bản Năng", cd: localPlayer.skillQCooldown, maxCd: localPlayer.skillQMaxCooldown },
        ]);

        hudHp.textContent = `${localPlayer.hp}/${localPlayer.maxHp}`;
        hudKills.textContent = String(localPlayer.kills);
        hudPlayers.textContent = String(room.state.players.size);
        const hpPct = localPlayer.hp / localPlayer.maxHp;
        hudHp.style.color = hpPct > 0.6 ? "#66ffcc" : hpPct > 0.3 ? "#ffaa00" : "#ff4444";

        if (!localPlayer.alive) renderer.drawDeathOverlay(localPlayer.respawnTimer);
      }

      if (room.state.gameMode === "pve") {
        const ctx = canvas.getContext("2d")!;
        ctx.save();
        ctx.fillStyle = "rgba(10, 15, 30, 0.85)";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(10, 80, 200, 40, 10);
        ctx.fill();
        ctx.strokeStyle = "#ffeb3b"; ctx.lineWidth = 2; ctx.stroke();
        
        ctx.fillStyle = "#fff";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`⚔️ ẢI CHIẾN DỊCH: ${room.state.currentWave} / ${room.state.totalWaves}`, 25, 106);
        ctx.restore();
      }

      if (room.state.gameMode === "team" || room.state.gameMode === "capture") {
        const ctx = canvas.getContext("2d")!;
        ctx.save();
        
        // Vẽ Nền của Bảng Điểm
        ctx.fillStyle = "rgba(10, 15, 30, 0.85)";
        const bgW = 200, bgH = 50;
        const bgX = (canvas.width - bgW) / 2;
        ctx.beginPath(); 
        if (ctx.roundRect) {
          ctx.roundRect(bgX, 5, bgW, bgH, 10); 
        } else {
          (renderer as any).roundRect(bgX, 5, bgW, bgH, 10);
        }
        ctx.fill();
        ctx.strokeStyle = room.state.isOvertime ? "#ff1744" : "#4fc3f7"; 
        ctx.lineWidth = 2; ctx.stroke();

        // Điểm số hai đội
        ctx.font = "900 24px 'Segoe UI'"; ctx.textAlign = "center";
        
        ctx.fillStyle = "#ff5252"; 
        ctx.fillText(Math.floor(room.state.redScore).toString(), canvas.width/2 - 60, 38);
        
        ctx.fillStyle = "#4fc3f7"; 
        ctx.fillText(Math.floor(room.state.blueScore).toString(), canvas.width/2 + 60, 38);
        
        // Thời gian & Overtime
        const ms = room.state.matchTimeLeft;
        const totalSecs = Math.floor(Math.max(0, ms) / 1000);
        const m = Math.floor(totalSecs / 60).toString().padStart(2, "0");
        const s = (totalSecs % 60).toString().padStart(2, "0");
        
        ctx.textAlign = "center";
        
        if (room.state.isOvertime) {
          ctx.font = "bold 14px 'Segoe UI'";
          ctx.fillStyle = "#ff1744";
          ctx.fillText("BÙ GIỜ TỬ THẦN", canvas.width/2, 24);
          ctx.font = "bold 16px monospace";
          ctx.fillText(`${m}:${s}`, canvas.width/2, 44);
        } else {
          ctx.font = "bold 18px monospace";
          ctx.fillStyle = "#ffd700";
          ctx.fillText(`${m}:${s}`, canvas.width/2, 30);
          // Target Point
          ctx.font = "bold 10px 'Segoe UI'";
          ctx.fillStyle = "#ccc";
          ctx.fillText(`Goal: ${room.state.scoreLimit}`, canvas.width/2, 45);
        }

        ctx.restore();
      }

      const mmP: any[] = [], mmO: any[] = [];
      room.state.players.forEach((p: any, sid: string) => {
        mmP.push({ x: p.x, y: p.y, alive: p.alive, isLocal: sid === network.sessionId, tankType: p.tankType || "warrior" });
      });
      room.state.obstacles.forEach((o: any) => {
        mmO.push({ x: o.x, y: o.y, w: o.width, h: o.height, type: o.obstacleType });
      });
      renderer.drawMinimap(mmP, mmO, room.state.mapWidth, room.state.mapHeight);

      if (input.tabHeld || room.state.matchEnded) {
        const pList: any[] = [];
        room.state.players.forEach((p: any, sid: string) => {
          pList.push({ name: p.name, kills: p.kills, deaths: p.deaths, isLocal: sid === network.sessionId, tankType: p.tankType || "warrior" });
        });
        if (room.state.matchEnded) renderer.drawGameOverOverlay(room.state.winnerName);
        renderer.drawScoreboard(pList);
      }

      requestAnimationFrame(gameLoop);
    }

    gameLoop();

  } catch (err) {
    console.error("Lỗi game:", err);
    alert("⚠️ Không thể kết nối server!\nChạy: cd server && npm run dev\n\nChi tiết: " + err);
  }
}

main();
