const socket = io();
socket.emit('setPlayerName', localStorage.getItem('playerName') || 'Player');
let networkPlayers = {};

// DÁN ĐOẠN NÀY VÀO FILE mang_ket_noi.js (Thay cho currentPlayers và newPlayer cũ)

// CHỈ GỌI TANK KHI NHẬN LỆNH VÀO MAP TỪ SERVER
socket.on('draftEnded', (data) => {
    // 1. Xóa sạch tàn dư trận cũ (nếu có)
    networkPlayers = {};

    // 2. Triệu hồi xe tăng của CHÍNH MÌNH
    let myData = data.players[socket.id];
    if (myData) {
        // Biến player toàn cục đã được khai báo bên vong_lap_game.js
        player = new Tank(myData.x, myData.y, 'player', myData.team, myData.heroClass);
        player.hp = player.maxHp; // Bơm đầy máu
    }

    // 3. Triệu hồi xe tăng của NHỮNG NGƯỜI KHÁC trong cùng phòng
    Object.keys(data.players).forEach(id => {
        if (id !== socket.id) {
            let pInfo = data.players[id];

            // 🔥 BƯỚC 1: BẮT BUỘC khai sinh nó là 'player' để lấy đúng Máu, Hình ảnh Tướng và Bán kính
            networkPlayers[id] = new Tank(pInfo.x, pInfo.y, 'player', 'normal', pInfo.heroClass);

            // 🔥 BƯỚC 2: Đeo đồ xong xuôi rồi mới lột xác nó thành 'network' để chạy thuật toán Trượt Mượt (Lerp)
            networkPlayers[id].type = 'network';

            // 🔥 BƯỚC 3: Cấp thẻ team và chốt tọa độ gốc
            networkPlayers[id].team = pInfo.team;
            networkPlayers[id].hp = networkPlayers[id].maxHp;

            networkPlayers[id].targetX = pInfo.x;
            networkPlayers[id].targetY = pInfo.y;
        }
    });
});

socket.on('playerHeroChanged', (data) => {
    if (networkPlayers[data.id]) {
        // Khi đối thủ đổi tướng, ta tạo lại nhân vật của họ để load đúng hình ảnh mới
        let oldP = networkPlayers[data.id];
        addNetworkPlayer(data.id, {
            x: oldP.x, y: oldP.y, angle: oldP.angle,
            hp: oldP.hp, heroClass: data.heroClass
        });
    }
});

socket.on('playerDisconnected', (id) => {
    if (networkPlayers[id]) {
        explode(networkPlayers[id].x, networkPlayers[id].y, 100, 0);
        delete networkPlayers[id];
        networkPlayers[id].phEgg = pInfo.phEgg;
    }
});

function addNetworkPlayer(id, info) {
    let oldP = networkPlayers[id]; // Lấy dữ liệu thằng cũ nếu nó đã tồn tại
    let p = new Tank(info.x, info.y, 'player', 'normal', info.heroClass);

    p.name = info.name || (oldP ? oldP.name : "Player");
    p.skills = p.skills || {};
    p.type = 'network';
    p.networkId = id;

    p.team = info.team || (oldP ? oldP.team : undefined);

    if (typeof info.hp !== 'undefined') {
        p.hp = info.hp;
    }
    p.angle = info.angle || 0;

    p.states = {
        slowed: 0, knockup: 0, silenced: 0,
        stunned: 0, bleeding: 0, untargetable: false
    };

    p.isDead = false;
    p.respawnTime = Date.now();

    networkPlayers[id] = p;
    p.targetX = p.x;
    p.targetY = p.y;
}

socket.on('takeDamage', (data) => {
    if (data.targetId === socket.id && player && player.hp > 0 && !player.isDead) {
        // Chỉ gọi duy nhất 1 hàm này để nó lo trọn gói cả Máu, CC và Chữ nổi
        applyNetworkDamageToMe(data.damage, data.ccList || []);
    }
});

// === DÁN VÀO mang_ket_noi.js (Thay cho đoạn cũ) ===
socket.on('playerRespawned', (data) => {

    // ===== 1. NẾU LÀ CHÍNH MÌNH HỒI SINH =====
    if (data.id === socket.id) {
        if (!player) return;

        // Cập nhật Team và vị trí xuất hiện
        if (data.team) player.team = data.team;
        if (typeof data.spawnIndex !== 'undefined') player.spawnIndex = data.spawnIndex;

        if (player.team && typeof player.spawnIndex !== 'undefined') {
            if (typeof setupLevel === 'function') setupLevel(1);
        }

        // Tạo lại xe tăng mới tinh nếu có đổi tướng (Chống tàng hình)
        if (data.heroClass && player.heroClass !== data.heroClass) {
            player = new Tank(data.x, data.y, 'player', player.team, data.heroClass);
            if (typeof setHeroClass === 'function') {
                setHeroClass(data.heroClass);
            } else {
                player.heroClass = data.heroClass;
                if (typeof updateSkillUI === 'function') updateSkillUI();
            }
        }

        // Bơm đầy máu và giải trừ trạng thái
        player.x = data.x;
        player.y = data.y;
        player.hp = data.hp || player.maxHp;
        player.isDead = false;
        player.states.untargetable = false;

        return; // Xong phần mình thì dừng lại!
    }

    // ===== 2. NẾU LÀ KẺ ĐỊCH HOẶC ĐỒNG ĐỘI HỒI SINH =====
    if (typeof networkPlayers !== 'undefined') {
        if (networkPlayers[data.id]) {

            // Địch đổi tướng -> Tạo lại xe tăng cho địch
            if (data.heroClass && networkPlayers[data.id].heroClass !== data.heroClass) {
                let oldP = networkPlayers[data.id];
                if (typeof addNetworkPlayer === 'function') {
                    addNetworkPlayer(data.id, {
                        x: data.x, y: data.y, angle: oldP.angle,
                        hp: data.hp, maxHp: data.hp,
                        heroClass: data.heroClass,
                        team: data.team || oldP.team, name: oldP.name
                    });
                }
            } else {
                let p = networkPlayers[data.id];
                p.x = data.x; p.y = data.y;
                p.targetX = data.x; p.targetY = data.y;
                p.hp = data.hp || p.maxHp;
                p.isDead = false;
                p.states.untargetable = false;

                p.respawnTime = Date.now();
            }
        } else {
            // Thêm địch mới nếu hệ thống lỡ quên
            if (typeof addNetworkPlayer === 'function') {
                addNetworkPlayer(data.id, {
                    x: data.x, y: data.y, angle: 0,
                    hp: data.hp, maxHp: data.hp,
                    heroClass: data.heroClass || 'zoro'
                });
            }
        }
    }
});

// Hàm tính góc quay đường ngắn nhất (để xe không bị xoay vòng tròn lạ lùng)
function lerpAngle(current, target, t) {
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return current + d * t;
}

// --- NHẬN DỮ LIỆU DI CHUYỂN VÀ HIỆU ỨNG TỪ ĐỐI THỦ ---
socket.on('playerMoved', (data) => {
    let p = networkPlayers[data.id];
    if (p) {
        p.targetX = data.playerInfo.x;
        p.targetY = data.playerInfo.y;
        p.targetBodyAngle = data.playerInfo.bodyAngle !== undefined ? data.playerInfo.bodyAngle : data.playerInfo.angle;
        p.targetAngle = data.playerInfo.angle;

        if (p.heroClass !== data.playerInfo.heroClass) {
            // 🔥 rebuild player đúng cách
            addNetworkPlayer(data.id, data.playerInfo);
            return;
        }
        if (typeof data.playerInfo.hp !== 'undefined') {
            if (data.playerInfo.hp <= 0 && Date.now() - (p.respawnTime || 0) < 2000) {
                // Bỏ qua gói tin sát thương bị lag khi vừa hồi sinh
            } else {
                p.hp = data.playerInfo.hp;
                if (p.hp <= 0) p.isDead = true;
                else p.isDead = false; // 🔥 CHÌA KHÓA ĐÂY: Nếu máu > 0 thì ÉP SỐNG LẠI NGAY LẬP TỨC!
            }
        }

        // ĐỒNG BỘ HIỆU ỨNG DÍNH TRÊN NGƯỜI (Aura, Khiên, Tàng hình, Hóa Trứng...)
        if (data.playerInfo.buffs) p.buffs = Object.assign({}, data.playerInfo.buffs);
        if (data.playerInfo.states) Object.assign(p.states, data.playerInfo.states);
        p.phAura = data.playerInfo.phAura;
        p.phEgg = data.playerInfo.phEgg;
        p.ichigoUltTimer = data.playerInfo.ichigoUltTimer;
        p.zoroMarkTimer = data.playerInfo.zoroMarkTimer;
        p.dashTrail = data.playerInfo.dashTrail || [];
        p.tsRainTimer = data.playerInfo.tsRainTimer;
        p.tsRainPos = data.playerInfo.tsRainPos;
        p.lubuRStage = data.playerInfo.lubuRStage;
        p.lubuRTarget = data.playerInfo.lubuRTarget;
        p.dashTimer = data.playerInfo.dashTimer;

        // Chống giật lag
        if (Math.hypot(p.targetX - p.x, p.targetY - p.y) > 200) {
            p.x = p.targetX;
            p.y = p.targetY;
        }
    }
});

// --- GỬI DỮ LIỆU CỦA BẢN THÂN LÊN SERVER ---
// Thêm biến đồng hồ ở ngay trên đầu hàm
let lastSyncTime = 0;

function emitMyState() {
    if (typeof socket === 'undefined' || !player) return;

    // 🔥 BỌC ĐIỀU KIỆN 50ms: Giảm tải Server, fix triệt để vụ Delay 3 giây
    if (Date.now() - lastSyncTime > 50) {

        // ĐÓNG GÓI DỮ LIỆU SẠCH
        let pData = {
            id: socket.id,
            x: player.x,
            y: player.y,
            angle: player.angle,
            bodyAngle: player.bodyAngle,
            hp: player.hp,
            maxHp: player.maxHp,
            heroClass: player.heroClass,
            phAura: player.phAura,
            phEgg: player.phEgg,
            trieuvanQ: player.buffs ? player.buffs.trieuvanQ : 0,
            trieuvanR: player.buffs ? player.buffs.trieuvanR : 0,
            buffs: player.buffs,
            states: player.states,
            dashTimer: player.dashTimer
        };

        socket.emit('playerMovement', pData);

        lastSyncTime = Date.now();
    }
}

// =========================================================
// HỆ THỐNG BẮT MẠCH TOÀN CẦU (BẢN FIX ĐẠN BAY SIÊU TỐC)
// =========================================================
if (window.vfxInterval) clearInterval(window.vfxInterval);
if (window.vfxTimeout) clearTimeout(window.vfxTimeout);

const originalPush = Array.prototype.push;

// Đưa biến ra ngoài để không bị reset
let lastVFXSend = 0;

Array.prototype.push = function (...args) {
    // Luôn chạy lệnh gốc để bản thân mình thấy đạn/hiệu ứng trước
    let result = originalPush.apply(this, args);

    if (typeof socket === 'undefined') return result;

    for (let i = 0; i < args.length; i++) {
        let item = args[i];
        if (item && typeof item === 'object') {
            let cName = item.constructor.name;

            // ===== 1. LUỒNG ƯU TIÊN: BẮN ĐẠN (KHÔNG BỊ CHẶN BỞI THỜI GIAN) =====
            if (cName === 'Bullet' && item.owner === 'player' && !item.networkSent) {
                // Đóng dấu để không gửi trùng
                item.networkSent = true;

                let oX = item.x - Math.cos(item.angle) * 45;
                let oY = item.y - Math.sin(item.angle) * 45;
                let baseMult = (typeof player !== 'undefined' && player.baseDmgMult) ? player.baseDmgMult : 1;

                socket.emit('playerShoot', {
                    x: oX,
                    y: oY,
                    angle: item.angle,
                    type: item.type,
                    mult: baseMult,
                    isCrit: item.isCrit,
                    isBankai: item.isBankai || (typeof player !== 'undefined' && player.isBankai),
                    maxRange: item.maxRange
                });
            }

            // ===== 2. LUỒNG PHỤ: HIỆU ỨNG VFX (CHẶN 30ms ĐỂ TRÁNH LAG SERVER) =====
            let vfxList = ['SlashVFX', 'PhoenixNovaVFX', 'ImageSlashVFX', 'FireTrailZone', 'AoeWarning'];

            if (vfxList.includes(cName) && !item.isNetwork && !item.networkSent) {
                let now = Date.now();
                // Chỉ bóp nghẹt Hiệu Ứng, tuyệt đối không bóp nghẹt Đạn
                if (now - lastVFXSend < 30) continue; // Dùng continue để xét tiếp, không return

                lastVFXSend = now;
                item.networkSent = true;

                let arrName = 'particles';
                if (['SlashVFX', 'PhoenixNovaVFX', 'ImageSlashVFX'].includes(cName)) arrName = 'slashes';
                else if (['RasenganProj', 'DragonProj'].includes(cName)) arrName = 'rProjs';
                else if (['FireTrailZone', 'QuanCongSpaceDrop'].includes(cName)) arrName = 'zones';
                else if (cName === 'AoeWarning') arrName = 'warnings';
                else if (cName === 'Pet') arrName = 'pets';

                socket.emit('playerVFX', {
                    array: arrName,
                    type: cName,
                    x: item.x,
                    y: item.y,
                    angle: item.angle || 0,
                    radius: item.radius || item.maxRadius || 0,
                    scale: item.scale || 1,
                    life: item.maxLife || item.life || 30,
                    targetX: item.targetX || (item.x + (item.vx || 0) * 100),
                    targetY: item.targetY || (item.y + (item.vy || 0) * 100)
                });
            }
        }
    }

    return result;
};

// --- MÁY ĐỐI THỦ NHẬN TÍN HIỆU VÀ VẼ LÊN MÀN HÌNH (BẢN FIX CC) ---
socket.on('enemyShoot', (data) => {
    let canvas = document.getElementById('gameCanvas');
    if (canvas && canvas.style.display === 'none') return;

    let safeX = data.x + Math.cos(data.angle) * 30;
    let safeY = data.y + Math.sin(data.angle) * 30;
    let b = new Bullet(data.x, data.y, data.angle, data.type, data.mult, 'network');

    // 👉 LẤY TRỌN GÓI DỮ LIỆU TỪ FILE LOGIC CỦA SẾP:
    b.type = data.type;
    b.isCrit = data.isCrit;
    b.isBankai = data.isBankai;
    b.networkSent = true;

    // 👉 CẤP SỐ ĐO QUÃNG ĐƯỜNG (Để chiêu E tính được > 0.7 maxRange)
    b.distTraveled = 0;
    b.maxRange = data.maxRange || 500;

    if (typeof bullets !== 'undefined') bullets.push(b);
});

socket.on('enemyVFX', (data) => {
    let vfx = null;
    try {
        if (data.type === 'SlashVFX') vfx = new SlashVFX(data.x, data.y, data.angle);
        else if (data.type === 'PhoenixNovaVFX') vfx = new PhoenixNovaVFX(data.x, data.y, data.radius);
        else if (data.type === 'ImageSlashVFX') vfx = new ImageSlashVFX(data.x, data.y, data.angle, data.scale, data.life, window.imgIchigoSpace || null);
        else if (data.type === 'FireTrailZone') {
            vfx = new FireTrailZone(data.x, data.y, 0, null);
            vfx.update = function () {
                this.life--;
                if (this.life % 15 === 0 && Math.random() > 0.5 && typeof particles !== 'undefined') {
                    particles.push(new Particle(this.x + (Math.random() - 0.5) * 40, this.y + (Math.random() - 0.5) * 40, '#e67e22'));
                }
            };
        } else if (data.type === 'RasenganProj') vfx = new RasenganProj(data.x, data.y, data.targetX, data.targetY, 0);
        else if (data.type === 'AoeWarning') vfx = new AoeWarning(data.x, data.y, data.radius, data.life, 'shockwave', 0);
    } catch (e) { }

    if (vfx) {
        vfx.isNetwork = true;
        vfx.damage = 0; vfx.dmg = 0; // Đảm bảo đồ của đối thủ chỉ làm cảnh, không gây sát thương ảo

        if (data.array === 'slashes' && typeof slashes !== 'undefined') slashes.push(vfx);
        else if (data.array === 'rProjs' && typeof rProjs !== 'undefined') rProjs.push(vfx);
        else if (data.array === 'zones' && typeof zones !== 'undefined') zones.push(vfx);
        else if (data.array === 'warnings' && typeof warnings !== 'undefined') warnings.push(vfx);
        else if (data.array === 'pets' && typeof pets !== 'undefined') pets.push(vfx);
    }
});
// =========================================================
// HỆ THỐNG ĐỒNG BỘ SÁT THƯƠNG & KHỐNG CHẾ (HOÀN THIỆN 100%)
// =========================================================

function applyNetworkDamageToMe(dmg, ccList = []) {
    if (!player || player.hp <= 0 || player.states.untargetable) return;
    if (dmg > 0) {
        player.hp -= dmg;
        player.hitFlash = 5;
        if (typeof floatTexts !== 'undefined') floatTexts.push(new FloatText(player.x, player.y - 30, `-${Math.floor(dmg)}`, '#e74c3c', 25));
    }
    if (ccList && ccList.length > 0) {
        ccList.forEach(cc => {
            if (player.states[cc.type] !== undefined) {
                player.states[cc.type] = Math.max(player.states[cc.type], cc.duration);
            }
        });
    }

    // ===== BẮT MẠCH TỬ VONG PVP Ở ĐÂY =====
    if (player.hp <= 0 && !player.isDead) {
        player.isDead = true;
        // Gửi lệnh báo tử lên Server
        if (typeof socket !== 'undefined') socket.emit('playerDied', 'enemy');
    }
}

function amITargeted(data, caster, radius = 100) {
    if (data.targetId === socket.id) return true;
    if (data.targetX !== undefined && Math.hypot(player.x - data.targetX, player.y - data.targetY) < player.radius + radius) return true;
    return false;
}

socket.on('enemyCastSkill', (data) => {
    let canvas = document.getElementById('gameCanvas');
    if (canvas && canvas.style.display === 'none') return;

    let p = networkPlayers[data.id];
    if (!p) return;

    try {
        // TẤT CẢ SÁT THƯƠNG (applyNetworkDamageToMe) ĐÃ BỊ XÓA BỎ Ở ĐÂY.
        // NHIỆM VỤ CỦA HÀM NÀY BÂY GIỜ CHỈ LÀ VẼ HIỆU ỨNG (VFX) VÀ ÂM THANH!
        if (data.skill === 'pikachu_e') {
            if (typeof triggerShake === 'function') triggerShake(10);
        }
        else if (data.skill === 'pikachu_space') {
            if (typeof pets !== 'undefined') { let pet = new Pet(data.targetX, data.targetY, p); pet.isNetwork = true; pets.push(pet); }
        }
        else if (data.skill === 'trieuvan_q') {
            p.buffs.trieuvanQ = 60;

            if (typeof SFX !== 'undefined') SFX.play('dash');
            if (typeof floatTexts !== 'undefined')
                floatTexts.push(new FloatText(p.x, p.y - 40, "Q", "#74b9ff", 20));
        }

        else if (data.skill === 'trieuvan_r') {
            p.buffs.trieuvanR = 15;

            if (typeof SFX !== 'undefined') SFX.play('dash');
            if (typeof triggerShake === 'function') triggerShake(15);
        }
        else if (data.skill === 'trieuvan_space') {
            if (typeof rProjs !== 'undefined') { let dragon = new DragonProj(p.x, p.y, p.angle, p.baseDmgMult || 1, p); dragon.isNetwork = true; rProjs.push(dragon); }
        }
        else if (data.skill === 'lubu_space') {
            if (typeof SFX !== 'undefined') SFX.play('dash');
            if (typeof warnings !== 'undefined') warnings.push(new LubuSpaceNetworkVFX(data.targetX, data.targetY, 180, 30));
            setTimeout(() => {
                if (p) { p.x = data.targetX; p.y = data.targetY; }
                if (typeof triggerShake === 'function') triggerShake(30);
                if (typeof SFX !== 'undefined') SFX.play('explosion');
                if (typeof particles !== 'undefined') { for (let i = 0; i < 30; i++) particles.push(new Particle(data.targetX, data.targetY, '#00e5ff')); }
            }, 500);
        }
        else if (data.skill === 'quancong_q') {
            if (typeof SFX !== 'undefined') SFX.play('dash');
            if (typeof particles !== 'undefined') particles.push(new SpinSlashVFX(p.x, p.y, 180));
        }
        else if (data.skill === 'quancong_e') {
            if (typeof sfxChemE2QC !== 'undefined') { let loudSfx = sfxChemE2QC.cloneNode(); loudSfx.volume = 1.0; loudSfx.play().catch(e => { }); }
            for (let i = 0; i < 8; i++) {
                setTimeout(() => {
                    if (typeof particles !== 'undefined') {
                        particles.push(new GreenSlashVFX(data.targetX, data.targetY, Math.random() * Math.PI * 2, 1.0));
                        particles.push(new CrossSlashVFX(data.targetX, data.targetY));
                    }
                }, i * 150);
            }
        }
        else if (data.skill === 'quancong_space') {
            let drop = new QuanCongSpaceDrop(data.targetX, data.targetY, p.baseDmgMult || 1, p); drop.isNetwork = true;
            if (typeof zones !== 'undefined') zones.push(drop);
        }
        else if (data.skill === 'naruto_space') {
            if (typeof SFX !== 'undefined') SFX.play('rasengan_cast');
            if (typeof floatTexts !== 'undefined') floatTexts.push(new FloatText(p.x, p.y - 70, "RASENGAN!", "#3498db", 30));
            if (typeof triggerShake === 'function') triggerShake(10);
            if (typeof rProjs !== 'undefined') {
                let tx = data.targetX !== undefined ? data.targetX : p.x + 500;
                let ty = data.targetY !== undefined ? data.targetY : p.y;
                let proj = new RasenganProj(p.x, p.y, tx, ty, p.baseDmgMult || 1);
                proj.isNetwork = true; rProjs.push(proj);
            }
        }
        else if (data.skill === 'zoro_e') { if (window.sfxZoroE) { window.sfxZoroE.currentTime = 0; window.sfxZoroE.play().catch(e => { }); } }
        else if (data.skill === 'zoro_space') { if (window.sfxZoroSpace) { window.sfxZoroSpace.currentTime = 0; window.sfxZoroSpace.play().catch(e => { }); } if (typeof triggerShake === 'function') triggerShake(25); }
        else if (data.skill === 'zoro_r') { if (typeof SFX !== 'undefined') SFX.play('zap'); if (typeof triggerShake === 'function') triggerShake(10); }
        // --- XỬ LÝ KỸ NĂNG PHƯỢNG HOÀNG LỬA TỪ MÁY ĐỊCH ---
        else if (data.skill === 'phuonghoang_q') {
            p.phAura = 300;
            if (typeof SFX !== 'undefined') SFX.play('levelup');
            if (typeof floatTexts !== 'undefined') floatTexts.push(new FloatText(p.x, p.y - 40, "HỎA VỰC!", "#e74c3c", 20));
        }
        else if (data.skill === 'phuonghoang_e') {
            p.phEDash = 18;
            if (typeof sfxEPhuongHoang !== 'undefined') {
                let sfx = sfxEPhuongHoang.cloneNode();
                sfx.volume = 1.0;
                sfx.play().catch(e => { });
            }
        }
        else if (data.skill === 'phuonghoang_r') {
            if (typeof triggerShake === 'function') triggerShake(20);
            if (typeof SFX !== 'undefined') SFX.play('explosion');
            // Bản thân đốm lửa to PhoenixNovaVFX đã được hệ thống bắt tự động, ở đây ta chỉ thêm rung màn hình và âm thanh
        }
        else if (data.skill === 'phuonghoang_space') {
            p.phEgg = 180;
            if (typeof SFX !== 'undefined') SFX.play('rasengan_cast');
            if (typeof floatTexts !== 'undefined') floatTexts.push(new FloatText(p.x, p.y - 60, "TÁI SINH!", "#f1c40f", 30));
        }
        else if (data.skill === 'thachsanh_e') {
            // 🔥 Gọi đúng tên Đạn/Hiệu ứng E của Thạch Sanh bên máy địch
            let angleToTarget = Math.atan2(data.targetY - p.y, data.targetX - p.x);

            // (Nếu E của sếp xài hàm shoot như Mũi Tên Khổng Lồ, thì code thế này)
            if (typeof shoot === 'function') {
                shoot(p.x, p.y, angleToTarget, 'thachsanh_giant_arrow', 1.0, false, 'enemy');
            }
        }
        else if (data.skill === 'gundam_q') {
            p.buffs.gundamQ = 120;
            if (typeof SFX !== 'undefined') SFX.play('levelup');
            if (typeof floatTexts !== 'undefined') floatTexts.push(new FloatText(p.x, p.y - 40, "GIẢI CỨU!", "#3498db", 20));
        }
        else if (data.skill === 'gundam_r') {
            if (typeof playVoice === 'function' && typeof sfxGunR !== 'undefined') playVoice(sfxGunR);
        }
        else if (data.skill === 'gundam_space') {
            if (typeof window.sfxGunSpace !== 'undefined') {
                window.sfxGunSpace.currentTime = 0;
                window.sfxGunSpace.play().catch(e => { });
            }
            if (typeof triggerShake === 'function') triggerShake(25);

            if (typeof zones !== 'undefined') {
                zones.push(new GundamLaserBeam(p, data.angle || p.angle, 3.5));
            }
        }
    } catch (e) { console.log("Lỗi đồng bộ chiêu:", e); }
});

socket.on('updateHp', (data) => {
    if (data.id === socket.id && player) {
        if (data.hp <= 0 && Date.now() - (player.respawnTime || 0) < 2000) return;

        player.hp = data.hp;
        if (player.hp <= 0) {

            if (!player.isDead) {
                player.isDead = true;
                if (typeof socket !== 'undefined') socket.emit('playerDied', 'enemy');
            }

            player.isDead = true;
            player.states.untargetable = true;
        }
    }

    if (networkPlayers[data.id]) {
        let p = networkPlayers[data.id];
        if (data.hp <= 0 && Date.now() - (p.respawnTime || 0) < 2000) return;

        p.hp = data.hp;
        if (p.hp <= 0) {
            p.isDead = true;
            p.states.untargetable = true;
        }
    }
});

socket.on('updateRoom', (room) => {
    if (room && room.players) {
        let myInfo = room.players.find(p => p.id === socket.id);

        // Nếu Server báo mình chưa sẵn sàng (vì mới đánh xong)
        if (myInfo && myInfo.isReady === false) {
            if (typeof isReady !== 'undefined') window.isReady = false;

            let btn = document.getElementById('btn-ready') || document.getElementById('pvp-ready-btn');
            if (btn) {
                btn.innerText = "SẴN SÀNG";
                btn.style.background = "#2ecc71";
            }
        }
    }
});

setInterval(() => {
    if (!player || player.hp <= 0 || player.states.untargetable) return;

    Object.values(networkPlayers).forEach(p => {
        if (p.hp <= 0) return;
        let dist = Math.hypot(p.x - player.x, p.y - player.y);
        let mult = p.baseDmgMult || 1.0;
        let dashHitbox = player.radius + p.radius + 60;

        if (p.heroClass === 'zoro' && p.dashTimer > 0 && dist < dashHitbox) {
            if (!player.immuneZoroE) { applyNetworkDamageToMe(25 * mult, [{ type: 'stunned', duration: 60 }]); player.zoroMarkTimer = 300; player.immuneZoroE = true; setTimeout(() => player.immuneZoroE = false, 500); }
        }
        else if (p.heroClass === 'ichigo' && p.dashTimer > 0 && dist < dashHitbox) {
            if (!player.immuneIchiQ) { applyNetworkDamageToMe(20 * mult, [{ type: 'knockup', duration: 30 }]); player.immuneIchiQ = true; setTimeout(() => player.immuneIchiQ = false, 500); }
        }
        else if (p.heroClass === 'trieuvan' && p.dashTimer > 0 && dist < dashHitbox) {
            if (!player.immuneTVE) { applyNetworkDamageToMe(30 * mult, [{ type: 'slowed', duration: 60 }]); player.immuneTVE = true; setTimeout(() => player.immuneTVE = false, 500); }
        }
    });

    if (typeof rProjs !== 'undefined') {
        rProjs.forEach(rp => {
            if (rp.isNetwork) {
                let dist = Math.hypot(rp.x - player.x, rp.y - player.y);
                let mult = rp.dmgMult || 1.0;
                if (rp.constructor.name === 'RasenganProj' && dist < 180 + player.radius) {
                    player.x += (rp.x - player.x) * 0.08; player.y += (rp.y - player.y) * 0.08;
                    if (!rp.netTick) rp.netTick = 0;
                    if (rp.netTick % 10 === 0) applyNetworkDamageToMe(20 * mult, [{ type: 'silenced', duration: 40 }, { type: 'slowed', duration: 40 }]);
                    rp.netTick++;
                }
                else if (rp.constructor.name === 'DragonProj' && dist < 120 + player.radius && !rp.hitMe) {
                    rp.hitMe = true; applyNetworkDamageToMe(40 * mult, [{ type: 'knockup', duration: 60 }]);
                }
            }
        });
    }

    if (typeof pets !== 'undefined') {
        pets.forEach(pet => {
            if (pet.isNetwork) {
                let dist = Math.hypot(pet.x - player.x, pet.y - player.y);
                if (dist < 150 + player.radius) {
                    if (!pet.netTick) pet.netTick = 0;
                    if (pet.netTick % 30 === 0) applyNetworkDamageToMe(15, [{ type: 'slowed', duration: 30 }]);
                    pet.netTick++;
                }
            }
        });
    }

    if (typeof zones !== 'undefined') {
        zones.forEach(z => {
            if (z.isNetwork) {
                let dist = Math.hypot(z.x - player.x, z.y - player.y);
                if (z.constructor.name === 'QuanCongSpaceDrop' && dist < 250) {
                    if (!z.netTick) z.netTick = 0;
                    if (z.netTick % 15 === 0) applyNetworkDamageToMe(15 * (z.dmgMult || 1), [{ type: 'slowed', duration: 30 }]);
                    z.netTick++;
                }
            }
        });
    }
}, 1000 / 60);

// --- CLASS HIỆU ỨNG: TỰ VẼ VÒNG ĐỎ CÓ DẤU X BẰNG CODE 100% ---
class LubuSpaceNetworkVFX {
    constructor(x, y, radius, maxLife) {
        this.x = x; this.y = y;
        this.radius = radius;
        this.maxLife = maxLife;
        this.life = maxLife;
        this.active = true;
    }
    update() {
        this.life--;
        if (this.life <= 0) this.active = false;
    }
    draw(ctxParam) {
        let context = ctxParam || ctx;

        context.save();
        context.translate(this.x, this.y);

        // Tạo hiệu ứng mờ dần khi sắp hết thời gian
        let opacity = Math.max(0, this.life / this.maxLife);
        context.globalAlpha = opacity;

        // 1. Vẽ Vòng tròn nền đỏ mờ
        context.beginPath();
        context.arc(0, 0, this.radius, 0, Math.PI * 2);
        context.fillStyle = 'rgba(231, 76, 60, 0.2)'; // Đỏ nhạt
        context.fill();

        // 2. Vẽ Viền vòng tròn ngoài cùng
        context.lineWidth = 4;
        context.strokeStyle = '#e74c3c'; // Đỏ tươi
        context.stroke();

        // 3. Vẽ dấu X ở giữa (Kích thước bằng 70% vòng tròn)
        let xSize = this.radius * 0.7;
        context.beginPath();
        // Nét chéo 1 (\)
        context.moveTo(-xSize, -xSize);
        context.lineTo(xSize, xSize);
        // Nét chéo 2 (/)
        context.moveTo(xSize, -xSize);
        context.lineTo(-xSize, xSize);

        context.lineWidth = 5;
        context.strokeStyle = 'rgba(231, 76, 60, 0.8)'; // Đỏ đậm hơn chút
        context.stroke();

        // 4. Vẽ 1 chấm tâm điểm nhỏ xíu ở giữa dấu X
        context.beginPath();
        context.arc(0, 0, 8, 0, Math.PI * 2);
        context.fillStyle = '#c0392b'; // Đỏ máu
        context.fill();

        context.restore();
    }
}