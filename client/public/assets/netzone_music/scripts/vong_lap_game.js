// ==========================================
// VONG_LAP_GAME.JS - LOGIC XỬ LÝ VA CHẠM VÀ VÒNG LẶP RENDER... (phần code cũ của sếp ở dưới)

function checkCollisions() {
    bullets.forEach(b => {
        if (!b.active) return;
        barrels.forEach(barrel => {
            if (barrel.active && Math.hypot(b.x - barrel.x, b.y - barrel.y) < b.radius + barrel.radius) {
                barrel.hp -= b.damage;
                barrel.hitFlash = 5;
                let isPiercing = b.type.includes('clone') || b.type === 'pika_e' || b.type === 'lubu_q' || b.type === 'ichigo_q' || b.type === 'ichigo_knife' || b.type === 'thachsanh_giant_arrow' || b.type === 'zoro_space' || b.type === 'gundam_laser';
                if (!isPiercing) {
                    b.active = false;
                }
                if (barrel.hp <= 0) {
                    barrel.active = false;
                    explode(barrel.x, barrel.y, 300, 600);
                }
            }
        });
        // 1. VA CHẠM VỚI NGƯỜI CHƠI KHÁC (PvP)
        if (b.owner === 'player' && typeof networkPlayers !== 'undefined') {
            Object.keys(networkPlayers).forEach(id => {
                let p = networkPlayers[id];
                if (player.team && p.team && player.team === p.team) return;
                if (!p.isDead && p.hp > 0 && Math.hypot(b.x - p.x, b.y - p.y) < p.radius + b.radius && !b.hitTargets.has(p)) {
                    b.hitTargets.add(p);
                    let ccList = [];
                    if (b.type === 'lubu_q') ccList.push({ type: 'stunned', duration: 60 });
                    if (b.type === 'zoro_space') ccList.push({ type: 'slowed', duration: 120 });
                    if (b.type === 'clone_slow') ccList.push({ type: 'slowed', duration: 120 });
                    if (b.type === 'clone_knockup') ccList.push({ type: 'knockup', duration: 90 });
                    if (b.type === 'ichigo_q' && b.isBankai) ccList.push({ type: 'knockup', duration: 45 });
                    if (b.type === 'gundam_missile') {
                        if (typeof ccList !== 'undefined') ccList.push({ type: 'slowed', duration: 40 }); // cho PvP
                        else if (e && e.states) e.states.slowed = 40; // cho PvE
                    }

                    if (b.type === 'ichigo_knife') {
                        let maxR = b.maxRange || 400;
                        let dist = b.distTraveled || 0;
                        if (dist > maxR * 0.7) ccList.push({ type: 'knockup', duration: 30 });
                        else ccList.push({ type: 'slowed', duration: 60 });
                    }

                    if (b.type === 'quancong_r') ccList.push({ type: 'silenced', duration: 60 });

                    // 2. GỬI SÁT THƯƠNG VÀ CC CHO ĐỐI THỦ
                    socket.emit('dealDamage', { targetId: id, damage: b.damage, ccList: ccList });
                    if (p.hp < 0) p.hp = 0;
                    let dmgColor = b.isCrit ? "#ff0000" : "#ffffff";
                    let dmgSize = b.isCrit ? 24 : 18;
                    floatTexts.push(new FloatText(p.x + (Math.random() * 20 - 10), p.y - p.radius - 20, "-" + Math.floor(b.damage), dmgColor, dmgSize));
                    // 3. XỬ LÝ HÚT MÁU KHI BẮN TRÚNG NGƯỜI CHƠI KHÁC
                    // (Giữ nguyên phần hút máu đã fix từ trước)
                    if (player.buffs.lifesteal > 0 && b.type === 'player') { let healAmount = b.damage * 0.3; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x, player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                    if (player.buffs.nineTails > 0 && b.type.includes('clone')) { let healAmount = b.damage * 1.0; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x, player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                    if (player.heroClass === 'zoro' && p.zoroMarkTimer > 0) { let healAmount = b.damage; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x, player.y - player.radius - 20, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                    if (player.heroClass === 'lubu' && player.buffs.chienThan > 0) { let healAmount = b.damage * 0.3; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                    if (player.heroClass === 'ichigo') {
                        if (b.type === 'ichigo_knife') {
                            let healAmount = b.damage * 0.5;
                            player.hp = Math.min(player.maxHp, player.hp + healAmount);
                            floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16));
                        }
                        else if (player.buffs.bankai > 0) {
                            let healAmount = b.damage * 0.3;
                            player.hp = Math.min(player.maxHp, player.hp + healAmount);
                            floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16));
                        }
                    }
                    if (player.heroClass === 'gundam' && player.buffs.gundamQ > 0 && b.owner === 'player') {
                        let healAmount = b.damage; // 100%
                        player.hp = Math.min(player.maxHp, player.hp + healAmount);
                        floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 20, "+" + Math.floor(healAmount), "#2ecc71", 16));
                    }
                    let isPiercing = b.type.includes('clone') || b.type === 'pika_e' || b.type === 'lubu_q' || b.type === 'ichigo_q' || b.type === 'ichigo_knife' || b.type === 'thachsanh_giant_arrow' || b.type === 'zoro_space' || b.type === 'gundam_laser';

                    if (!isPiercing) {
                        b.active = false;
                    }
                }
            });
        }
        for (let w of blockWalls) {
            if (w.active && b.owner === 'player') {
                let dist = Math.hypot(b.x - w.x, b.y - w.y);
                if (dist < 50) {
                    let isPiercing = b.type.includes('clone') || b.type === 'pika_e' || b.type === 'lubu_q' || b.type === 'ichigo_q' || b.type === 'ichigo_knife' || b.type === 'thachsanh_giant_arrow' || b.type === 'zoro_space' || b.type === 'gundam_laser';
                    if (!isPiercing) {
                        b.active = false;
                    }
                    for (let i = 0; i < 5; i++) particles.push(new Particle(b.x, b.y, '#7f8c8d'));
                    w.life -= b.damage;
                    if (!b.active) return;
                }
            }
        }

        if (b.type === 'player' || b.type === 'trieuvan_attack' || b.type.includes('clone') || b.type === 'shuriken_r' || b.type.includes('pika') || b.type.includes('lubu') || b.type.includes('ichigo') || b.type.includes('thachsanh') || b.type.includes('quancong') || b.type.includes('phuonghoang') || b.type.includes('zoro') || b.type.includes('gundam')) {
            enemies.forEach(e => {
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius && !b.hitTargets.has(e)) {
                    b.hitTargets.add(e);
                    if (e.heroClass === 'shield') { let angToB = Math.atan2(b.y - e.y, b.x - e.x); let angDiff = Math.abs(angToB - e.angle); while (angDiff > Math.PI) angDiff = Math.abs(angDiff - Math.PI * 2); if (angDiff < Math.PI / 2.5) { b.damage *= 0.1; for (let i = 0; i < 5; i++) particles.push(new Particle(b.x, b.y, '#bdc3c7')); } }
                    if (player.buffs.lifesteal > 0 && b.type === 'player') { let healAmount = b.damage * 0.3; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                    if (player.buffs.nineTails > 0 && b.type.includes('clone')) { let healAmount = b.damage * 1.0; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }

                    if (b.type === 'shuriken_r') { triggerShake(25); explode(b.x, b.y, 250, b.damage); b.active = false; } else if (b.type === 'pika_ball') { triggerShake(5); explode(b.x, b.y, 150, b.damage); b.active = false; } else {
                        if (b.type === 'quancong_r') { e.states.silenced = 60; floatTexts.push(new FloatText(e.x, e.y - 50, "CÂM LẶNG!", "#9b59b6", 20)); }

                        // === BẮT ĐẦU TÍNH TOÁN LÕI CÔNG NGHỆ ===
                        let actualDamage = b.damage;
                        if (b.owner === 'player') {
                            if (player.augPredator && (e.states.stunned > 0 || e.states.slowed > 0 || e.states.knockup > 0 || e.states.silenced > 0)) actualDamage *= 1.15;
                            const isBasicAttack = ['player', 'phuonghoang_attack', 'pika_attack', 'trieuvan_attack', 'lubu_attack', 'ichigo_knife', 'quancong_bullet', 'thachsanh_arrow', 'thachsanh_giant_arrow'].includes(b.type);
                            if (player.augBloodMagic && !isBasicAttack) actualDamage *= 1.10;
                            if (player.augVenom && isBasicAttack) e.states.bleeding = Math.max(e.states.bleeding, 90);
                        }

                        // TRỪ MÁU ĐỊCH
                        e.hp -= actualDamage; e.hitFlash = 5;
                        // ZORO: Hồi máu 100% khi đánh vào kẻ địch có Dấu ấn
                        if (player.heroClass === 'zoro' && b.owner === 'player' && e.zoroMarkTimer > 0) {
                            let heal = actualDamage;
                            player.hp = Math.min(player.maxHp, player.hp + heal);
                            floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 20, "+" + Math.floor(heal), "#2ecc71", 16));
                        }

                        // ZORO SPACE: Làm chậm
                        if (b.type === 'zoro_space') {
                            e.states.slowed = 120;
                            floatTexts.push(new FloatText(e.x, e.y - 50, "SLOW!", "#00ffff", 15));
                        }
                        if (b.isCrit) { floatTexts.push(new FloatText(e.x, e.y - 40, `-${Math.floor(actualDamage)} CRIT!`, '#e74c3c', 26)); triggerShake(5); }
                        else { floatTexts.push(new FloatText(e.x, e.y - 30, `-${Math.floor(actualDamage)}`, '#fff', 18)); }

                        // HUYẾT KIẾM NERF (3%)
                        if (player.augVampire && b.owner === 'player') {
                            let healAmount = actualDamage * 0.03;
                            player.hp = Math.min(player.maxHp, player.hp + healAmount);
                            if (healAmount >= 1) floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 20, "+" + Math.floor(healAmount), "#2ecc71", 14));
                        }
                        if (b.type === 'lubu_q') { e.states.stunned = 60; floatTexts.push(new FloatText(e.x, e.y - 50, "STUNNED!", "#f1c40f", 20)); }
                        if (player.heroClass === 'lubu' && player.buffs.chienThan > 0) { let healAmount = b.damage * 0.3; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 10, "+" + Math.floor(healAmount), "#2ecc71", 16)); }
                        if (player.heroClass === 'trieuvan' && b.type === 'trieuvan_attack') player.applyTrieuVanLifesteal(b.damage);
                        if (b.type === 'clone_slow') { e.states.slowed = 120; floatTexts.push(new FloatText(e.x, e.y - 50, "SLOWED!", "#00ffff", 15)); }
                        if (b.type === 'clone_knockup') { e.states.knockup = 90; floatTexts.push(new FloatText(e.x, e.y - 60, "HẤT TUNG!", "red", 22)); }
                        if (b.type === 'pika_e') { b.bounceCount++; drawLightning(ctx, b.x, b.y, e.x, e.y, '#00ffff'); SFX.play('zap'); if (b.bounceCount < 4) { let nextT = null; let minD = 500; window.getValidTargets().forEach(en => { if (!b.hitTargets.has(en)) { let d = Math.hypot(en.x - b.x, en.y - b.y); if (d < minD) { minD = d; nextT = en; } } }); if (nextT) { let ang = Math.atan2(nextT.y - b.y, nextT.x - b.x); b.vx = Math.cos(ang) * b.speed; b.vy = Math.sin(ang) * b.speed; } else b.active = false; } else b.active = false; }
                        if (b.type === 'ichigo_q' && b.isBankai) e.states.knockup = 45;
                        if (b.type === 'ichigo_knife') { if (b.distTraveled > b.maxRange * 0.7) { e.states.knockup = 30; floatTexts.push(new FloatText(e.x, e.y - 50, "HẤT TUNG!", "red", 20)); } else { e.states.slowed = 60; let healAmount = b.damage * 0.5; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(e.x, e.y - 50, "SLOW!", "#00ffff", 16)); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 20, "+" + Math.floor(healAmount), "#2ecc71", 16)); } }
                        if (b.type === 'thachsanh_e_arrow' || b.type === 'thachsanh_giant_arrow') { e.states.slowed = 60; floatTexts.push(new FloatText(e.x, e.y - 40, "SLOW!", "#00ffff", 14)); if (b.type === 'thachsanh_giant_arrow') { let healAmount = b.damage * 0.50; player.hp = Math.min(player.maxHp, player.hp + healAmount); floatTexts.push(new FloatText(player.x + (Math.random() * 20 - 10), player.y - player.radius - 20, "+" + Math.floor(healAmount), "#2ecc71", 16)); } }
                        if (!b.type.includes('clone') && b.type !== 'pika_e' && b.type !== 'lubu_q' && b.type !== 'ichigo_q' && b.type !== 'ichigo_knife' && b.type !== 'thachsanh_giant_arrow' && b.type !== 'zoro_space') b.active = false;
                    }
                }
            });

            if (Math.hypot(b.x - player.x, b.y - player.y) < player.radius + b.radius) {
                if (player.states.untargetable) return;

                // --- 1. ZORO Q: PHẢN ĐÒN (Bao cả đạn mạng PvP lẫn đạn quái PvE) ---
                if (player.heroClass === 'zoro' && player.buffs.zoroQ > 0 && (b.owner === 'network' || b.owner !== 'player')) {
                    floatTexts.push(new FloatText(player.x, player.y - 30, "PHẢN BẬT!", "#2ecc71", 20));
                    if (window.sfxZoroQ2) {
                        let soundQ2 = window.sfxZoroQ2.cloneNode();
                        soundQ2.volume = window.sfxZoroQ2.volume;
                        soundQ2.play().catch(e => console.log(e));
                    }

                    // Biến viên đạn gốc thành lưỡi kiếm và quay xe 180 độ
                    b.owner = 'player';
                    b.type = 'zoro_tiny_blade';
                    b.radius = 15;
                    b.damage = 40 * player.baseDmgMult;
                    b.angle += Math.PI;
                    b.speed = 18;
                    b.vx = Math.cos(b.angle) * b.speed;
                    b.vy = Math.sin(b.angle) * b.speed;

                    // Nhân bản thêm 2 lưỡi kiếm bay chéo sang 2 bên
                    for (let i of [-0.2, 0.2]) {
                        let extraB = new Bullet(b.x, b.y, b.angle + i, 'zoro_tiny_blade', player.baseDmgMult, 'player');
                        extraB.speed = 18; extraB.radius = 15; extraB.damage = 40 * player.baseDmgMult;
                        extraB.vx = Math.cos(extraB.angle) * extraB.speed;
                        extraB.vy = Math.sin(extraB.angle) * extraB.speed;
                        bullets.push(extraB);
                    }
                    return;
                }

                if (b.owner === 'network') {
                    if (player.buffs.shield > 0) {
                        floatTexts.push(new FloatText(player.x, player.y - 30, "BLOCKED", "#3498db", 20));
                        b.active = false;
                    } else {
                        let isPiercing = b.type.includes('clone') || b.type === 'pika_e' || b.type === 'lubu_q' || b.type === 'ichigo_q' || b.type === 'ichigo_knife' || b.type === 'thachsanh_giant_arrow' || b.type === 'zoro_space' || b.type === 'gundam_laser';

                        if (!isPiercing) {
                            b.active = false;
                        }
                    }

                } else if (b.owner !== 'player') {
                    if (player.buffs.shield > 0) {
                        floatTexts.push(new FloatText(player.x, player.y - 30, "BLOCKED", "#3498db", 20));
                        b.active = false;
                    } else {
                        if (b.type === 'spider_web') { player.states.silenced = 120; floatTexts.push(new FloatText(player.x, player.y - 50, "SILENCED!", "#9b59b6", 20)); }
                        if (b.type === 'snake_poison') { player.states.bleeding = 180; floatTexts.push(new FloatText(player.x, player.y - 50, "BLEEDING!", "#e74c3c", 20)); }
                        if (b.type === 'cannon_ball' || b.type === 'boss_rocket') { explode(b.x, b.y, 200, b.damage); b.active = false; return; }

                        player.hp -= b.damage;
                        player.hitFlash = 8;
                        triggerShake(5);

                        if (b.type === 'enemy_stun') { player.states.stunned = 30; floatTexts.push(new FloatText(player.x, player.y - 50, `STUNNED!`, '#f1c40f', 20)); }

                        document.getElementById('damage-vignette').style.boxShadow = "inset 0 0 100px rgba(255,0,0,0.7)";
                        setTimeout(() => document.getElementById('damage-vignette').style.boxShadow = "inset 0 0 100px rgba(255,0,0,0)", 100);

                        floatTexts.push(new FloatText(player.x, player.y - 30, `-${Math.floor(b.damage)}`, '#e74c3c', 22));
                        b.active = false;
                    }
                }
            }
        }
    });

    items.forEach(i => {
        if (!player.states.untargetable && Math.hypot(i.x - player.x, i.y - player.y) < player.radius + i.radius) {
            i.active = false; floatTexts.push(new FloatText(player.x, player.y - 60, i.data.text, i.data.color, 22));
            if (i.data.id === 'heal') player.hp = Math.min(player.maxHp, player.hp + 300); if (i.data.id === 'invis') player.buffs.invis = 420; if (i.data.id === 'spread') player.buffs.spread = 420;
            if (i.data.id === 'shield') player.buffs.shield = 300; if (i.data.id === 'rapid') player.buffs.rapid = 300; if (i.data.id === 'speed') player.buffs.speed = 300;
            if (i.data.id === 'red_buff') { player.buffs.redBuff = 900; player.hp = player.maxHp; floatTexts.push(new FloatText(player.x, player.y - 90, "X2 SÁT THƯƠNG (15s)", "#e74c3c", 18)); }
            if (i.data.id === 'blue_buff') { player.buffs.blueBuff = 900; player.mp = player.maxMp; floatTexts.push(new FloatText(player.x, player.y - 90, "HỒI CHIÊU NHANH (15s)", "#3498db", 18)); }
        }
    });

    enemies = enemies.filter(e => {
        if (e.hp <= 0) {
            if (player && player.augVenom && e.states.bleeding > 0) {
                explode(e.x, e.y, 100, 20 * player.baseDmgMult);
            }
            if (player.heroClass === 'thachsanh' && player.buffs.xuyenTamTien > 0) { player.buffs.xuyenTamTien += 60; floatTexts.push(new FloatText(player.x, player.y - 80, "+1s ULTI!", "#f1c40f", 18)); }
            expOrbs.push(new ExpOrb(e.x, e.y, e.xp));
            if (e.type === 'boss') { levelCleared(); }
            if (e.isElite) { let buffItem = new Item(e.x, e.y); if (e.color === '#e74c3c') buffItem.data = { id: 'red_buff', color: '#e74c3c', text: 'BÙA ĐỎ' }; else buffItem.data = { id: 'blue_buff', color: '#3498db', text: 'BÙA XANH' }; items.push(buffItem); } else if (Math.random() < 0.25) { items.push(new Item(e.x, e.y)); }
            SFX.play('explosion'); for (let i = 0; i < 30; i++) particles.push(new Particle(e.x, e.y, e.color)); return false;
        } return true;
    });

    bullets = bullets.filter(b => b.active); items = items.filter(i => i.active); floatTexts = floatTexts.filter(t => t.life > 0); zones = zones.filter(z => z.life > 0); particles = particles.filter(p => p.life > 0); rProjs = rProjs.filter(rp => rp.active); expOrbs = expOrbs.filter(eo => eo.active); warnings = warnings.filter(w => w.active); telegraphs = telegraphs.filter(t => t.active); pets = pets.filter(p => p.active); blockWalls = blockWalls.filter(w => w.active);
}

// ==========================================
// HỆ THỐNG DELTA TIME - CỐ ĐỊNH BƯỚC NHẢY (FIXED TIME STEP)
// ==========================================
const LOGIC_TICK_RATE = 1000 / 60;
let lastTime = 0;
let accumulator = 0;

function updateGameLogic() {
    // --- GUNDAM TÊN LỬA TỰ TÌM ĐỊCH ---
    bullets.forEach(b => {
        if (b.type === 'gundam_missile' && b.active) {
            let target = null;
            let minDist = 500;
            // Tìm địch gần nhất (PvE)
            enemies.forEach(e => {
                let d = Math.hypot(e.x - b.x, e.y - b.y);
                if (d < minDist && e.hp > 0) { minDist = d; target = e; }
            });
            // Tìm địch gần nhất (PvP)
            if (!target && typeof networkPlayers !== 'undefined') {
                Object.values(networkPlayers).forEach(p => {
                    if (p.hp > 0 && !p.isDead && p.team !== b.ownerTeam) {
                        let d = Math.hypot(p.x - b.x, p.y - b.y);
                        if (d < minDist) { minDist = d; target = p; }
                    }
                });
            }
            if (target) {
                // Bẻ lái từ từ về phía mục tiêu
                let targetAngle = Math.atan2(target.y - b.y, target.x - b.x);
                if (typeof lerpAngle === 'function') b.angle = lerpAngle(b.angle, targetAngle, 0.08);
                b.vx = Math.cos(b.angle) * b.speed;
                b.vy = Math.sin(b.angle) * b.speed;
            }
            // Tạo khói xanh lam cho tên lửa
            if (Math.random() > 0.4 && typeof particles !== 'undefined') particles.push(new Particle(b.x, b.y, '#3498db'));
        }

        // Tạo vệt sáng xanh cho tia Laser
        if (b.type === 'gundam_laser' && b.active) {
            if (Math.random() > 0.2 && typeof particles !== 'undefined') particles.push(new Particle(b.x, b.y, '#00ffff'));
        }
    });

    // 🔥 FIX: không cho player nằm ngoài map
    if (player) {
        player.x = Math.max(0, Math.min(WORLD_W, player.x));
        player.y = Math.max(0, Math.min(WORLD_H, player.y));
    }
    if (gameState !== 'PLAYING' && gameState !== 'CLEARING') return;

    // XỬ LÝ KHUNG TỬ VONG (TỐI ƯU MƯỢT & KHÔNG BỊ DÍNH 3 MẠNG)
    if (player.hp <= 0 && gameState !== 'LOSE') {
        if (gameMode === 'pvp') {
            if (!player.isDead) {
                player.isDead = true;
                // 🔥 NÉM XÁC RA KHỎI BẢN ĐỒ ĐỂ BIẾN MẤT HOÀN TOÀN
                player.x = -9999;
                player.y = -9999;
                if (typeof socket !== 'undefined') socket.emit('playerDied', 'killed');
            }
        } else {
            // CHỈ CÓ STORY MODE MỚI BỊ TRỪ MẠNG
            if (gameMode === 'story') {
                if (playerLives > 1) {
                    playerLives--;
                    player.hp = player.maxHp;
                    player.states.untargetable = true;
                    setTimeout(() => player.states.untargetable = false, 3000);
                    updateLivesUI();
                    floatTexts.push(new FloatText(player.x, player.y - 80, "HỒI SINH!", "#2ecc71", 40));
                    triggerShake(20);
                } else {
                    gameState = 'LOSE';
                    document.getElementById('go-stats').style.display = 'none';
                }
            } else if (gameMode === 'survival') {
                gameState = 'LOSE';
                let isNewRecord = false;
                if (wave > highScoreWave) {
                    highScoreWave = wave;
                    localStorage.setItem('bangbang_highestWave', highScoreWave);
                    isNewRecord = true;
                }
                let statsEl = document.getElementById('go-stats');
                statsEl.style.display = 'block';
                statsEl.innerHTML = `WAVE ĐẠT ĐƯỢC: ${wave} <br> KỶ LỤC CAO NHẤT: ${highScoreWave}`;
                if (isNewRecord) statsEl.innerHTML += `<br><span style="color:#f1c40f; font-size:35px; text-shadow:0 0 15px #e67e22;">🔥 KỶ LỤC MỚI! 🔥</span>`;
            }
        }
    }

    player.update(); enemies.forEach(e => e.update()); bullets.forEach(b => b.update()); items.forEach(i => i.update()); barrels.forEach(b => b.update()); zones.forEach(z => z.update()); rProjs.forEach(rp => rp.update()); floatTexts.forEach(t => t.update()); particles.forEach(p => p.update()); expOrbs.forEach(eo => eo.update()); warnings.forEach(w => w.update()); telegraphs.forEach(tl => tl.update()); pets.forEach(p => p.update()); slashes.forEach(s => s.update()); slashes = slashes.filter(s => s.life > 0); blockWalls.forEach(w => w.update()); checkCollisions();

    worldMouseX = (mouseX / camera.zoom) + camera.x;
    worldMouseY = (mouseY / camera.zoom) + camera.y;

    let autoScale = Math.max(1, canvas.width / WORLD_W, canvas.height / WORLD_H);

    let scale = 1;
    if (gameMode === 'survival' || gameMode === 'pvp') {
        scale = Math.max(canvas.width / WORLD_W, canvas.height / WORLD_H);
        if (scale < 1) scale = 1;
    }
    let viewW = camera.w / scale;
    let viewH = camera.h / scale;

    let targetCamX = Math.max(0, Math.min(WORLD_W - viewW, player.x - viewW / 2));
    let targetCamY = Math.max(0, Math.min(WORLD_H - viewH, player.y - viewH / 2));
    camera.x += (targetCamX - camera.x) * 0.1;
    camera.y += (targetCamY - camera.y) * 0.1;
    camera.x = Math.max(0, Math.min(camera.x, WORLD_W - viewW));
    camera.y = Math.max(0, Math.min(camera.y, WORLD_H - viewH));

    if (screenShake > 0) { screenShake *= 0.9; if (screenShake < 0.5) screenShake = 0; }

    if (gameMode === 'survival' && enemies.length === 0) { wave++; spawnSurvivalWave(); if (wave % 2 === 0) barrels.push(new Barrel(player.x + (Math.random() - 0.5) * 1200, player.y + (Math.random() - 0.5) * 1200)); }
    barrels = barrels.filter(b => b.active);
}

// --- HÀM VẼ TẦM CHIÊU VÀ TÂM KHÓA MỤC TIÊU ---
function drawAimIndicator(ctx, player, skillKey) {
    let aimData = SKILL_AIM[player.heroClass]?.[skillKey];
    if (!aimData) return;

    if (player.heroClass === 'quancong' && skillKey === 'e' && player.qcEStage === 2) aimData = { type: 'target', range: 600 };
    if (player.heroClass === 'lubu' && skillKey === 'space' && player.lubuRStage === 3) aimData = { type: 'aoe', range: 700, radius: 150 };

    let mouseDist = Math.hypot(worldMouseX - player.x, worldMouseY - player.y);
    let angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);

    ctx.save();
    ctx.translate(player.x, player.y);

    // Vòng tròn tầm giới hạn tối đa
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, aimData.range || 600, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    let themeColor = 'rgba(52, 152, 219,'; // Xanh biển nhạt
    if (aimData.type === 'target') themeColor = 'rgba(231, 76, 60,'; // Đỏ nhạt

    if (aimData.type === 'skillshot' || aimData.type === 'dash') {
        let range = aimData.range || 600;
        let w = aimData.width || 40;
        ctx.rotate(angle);
        ctx.fillStyle = themeColor + '0.25)';
        ctx.strokeStyle = themeColor + '0.8)';
        ctx.beginPath(); ctx.rect(0, -w / 2, range, w); ctx.fill(); ctx.stroke();
    }
    else if (aimData.type === 'cone') {
        let range = aimData.range || 400;
        let a = aimData.angle || Math.PI / 3;
        ctx.rotate(angle);
        ctx.fillStyle = themeColor + '0.25)';
        ctx.strokeStyle = themeColor + '0.8)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, range, -a / 2, a / 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
    }
    else if (aimData.type === 'aoe') {
        let radius = aimData.radius || 150;
        let range = aimData.range || 600;
        let d = Math.min(mouseDist, range);
        let cx = Math.cos(angle) * d;
        let cy = Math.sin(angle) * d;

        ctx.fillStyle = themeColor + '0.25)';
        ctx.strokeStyle = themeColor + '0.8)';
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    else if (aimData.type === 'target') {
        let range = aimData.range || 600;
        let target = null;
        let minDist = 300;
        window.getValidTargets().forEach(e => {
            // SỬA LỖI TẠI ĐÂY: Thêm chữ let dMouse = 
            let dMouse = Math.hypot(e.x - worldMouseX, e.y - worldMouseY);
            let dPlayer = Math.hypot(e.x - player.x, e.y - player.y);
            if (dMouse < minDist && dPlayer <= range) { minDist = dMouse; target = e; }
        });
        // ... giữ nguyên phần dưới

        if (target) {
            ctx.restore();
            ctx.save();
            ctx.translate(target.x, target.y);
            ctx.rotate(Date.now() * 0.005);
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 3;
            let tr = target.radius + 20;
            ctx.beginPath(); ctx.arc(0, 0, tr, 0, Math.PI * 2); ctx.stroke();
            for (let i = 0; i < 4; i++) {
                ctx.beginPath(); ctx.moveTo(tr, 0); ctx.lineTo(tr + 15, 0); ctx.stroke();
                ctx.rotate(Math.PI / 2);
            }
            ctx.restore();
            ctx.save();
        } else {
            ctx.rotate(angle);
            ctx.strokeStyle = 'rgba(231, 76, 60, 0.4)';
            ctx.setLineDash([10, 10]);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(range, 0); ctx.stroke();
            ctx.setLineDash([]);
        }
    }
    else if (aimData.type === 'self') {
        let radius = aimData.range || player.radius + 20;
        ctx.fillStyle = themeColor + '0.25)';
        ctx.strokeStyle = themeColor + '0.8)';
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
}

function drawGameGraphics() {
    if (gameState === 'WIN' || gameState === 'LOSE') {
        bgmGame.pause(); document.getElementById('game-over').style.display = 'flex'; document.getElementById('go-title').innerText = gameState === 'WIN' ? 'CHINH PHỤC THÀNH CÔNG!' : 'XE TĂNG ĐÃ NỔ!'; document.getElementById('go-title').style.color = gameState === 'WIN' ? '#f1c40f' : '#e74c3c';
        return;
    }

    if (gameState !== 'PLAYING' && gameState !== 'CLEARING') return;


    let shakeOffX = 0; let shakeOffY = 0;
    if (screenShake > 0) { shakeOffX = (Math.random() - 0.5) * screenShake; shakeOffY = (Math.random() - 0.5) * screenShake; }

    // Tự động ép game phóng to lấp đầy màn hình để không bao giờ lộ viền đen
    let scale = 1;
    if (gameMode === 'survival' || gameMode === 'pvp') {
        scale = Math.max(canvas.width / WORLD_W, canvas.height / WORLD_H);
        if (scale < 1) scale = 1;
    }
    window.globalScale = scale; // Lưu lại để tính toán chuột

    ctx.save();
    ctx.scale(scale, scale); // Ép tỷ lệ
    ctx.translate(-camera.x + (shakeOffX / scale), -camera.y + (shakeOffY / scale));

    if (gameMode === 'survival') {
        // Tham số WORLD_W, WORLD_H ở đây bắt buộc ảnh map_sinh_tu giãn ra che kín nền
        ctx.drawImage(imgMapSurvival, 0, 0, WORLD_W, WORLD_H);
    } else if (gameMode === 'pvp') {
        // VẼ BẢN ĐỒ RỪNG RẬM CHO CHẾ ĐỘ PVP
        if (typeof imgMapPvP !== 'undefined' && imgMapPvP.complete) {
            ctx.drawImage(imgMapPvP, 0, 0, WORLD_W, WORLD_H);
        } else {
            ctx.fillStyle = '#27ae60'; // Nền xanh rêu nếu ảnh chưa load xong
            ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }
    } else {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
        let sX = Math.floor(camera.x / 100) * 100;
        let sY = Math.floor(camera.y / 100) * 100;
        for (let i = sX; i < camera.x + camera.w + 100; i += 100) { ctx.beginPath(); ctx.moveTo(i, camera.y - 100); ctx.lineTo(i, camera.y + camera.h + 100); ctx.stroke(); }
        for (let i = sY; i < camera.y + camera.h + 100; i += 100) { ctx.beginPath(); ctx.moveTo(camera.x - 100, i); ctx.lineTo(camera.x + camera.w + 100, i); ctx.stroke(); }

    }
    ctx.lineWidth = 4; walls.forEach(w => { ctx.fillStyle = w.fill || '#444'; ctx.strokeStyle = w.stroke || '#222'; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.strokeRect(w.x, w.y, w.w, w.h); });
    if (player.heroClass === 'lubu' && player.lubuRDelay > 0) { ctx.save(); ctx.translate(player.lubuRTarget.x, player.lubuRTarget.y); ctx.rotate(Date.now() * 0.01); let p = player.lubuRDelay / 60; ctx.strokeStyle = 'rgba(231, 76, 60, 0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 150 * p, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(231, 76, 60, 0.3)'; ctx.beginPath(); ctx.moveTo(-160, 0); ctx.lineTo(160, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -160); ctx.lineTo(0, 160); ctx.stroke(); ctx.restore(); }

    bushes.forEach(b => b.draw()); expOrbs.forEach(eo => eo.draw()); items.forEach(i => i.draw()); zones.forEach(z => z.draw()); warnings.forEach(w => w.draw()); telegraphs.forEach(tl => tl.draw()); rProjs.forEach(rp => rp.draw()); slashes.forEach(s => s.draw()); bullets.forEach(b => b.draw()); particles.forEach(p => p.draw()); blockWalls.forEach(w => w.draw());

    enemies.forEach(e => e.draw());
    if (typeof emitMyState === 'function') emitMyState();
    if (typeof networkPlayers !== 'undefined') {
        Object.values(networkPlayers).forEach(p => {
            if (!p) return;
            if (p.isDead && typeof gameMode !== 'undefined' && gameMode === 'pvp') {
                return;
            }
            // 👉 BẮT ĐẦU CHÈN THÊM: XỬ LÝ HIỆU ỨNG PHƯỢNG HOÀNG (ĐỊCH)
            if (p.phAura > 0) p.phAura--;
            // --- GIẢI CỨU KẺ ĐỊCH KHỎI BỊ KẸT CC MÃI MÃI ---
            if (p.states) {
                if (p.states.knockup > 0) p.states.knockup--;
                if (p.states.stunned > 0) p.states.stunned--;
                if (p.states.silenced > 0) p.states.silenced--;
                if (p.states.rooted > 0) p.states.rooted--;
                if (p.states.slowed > 0) p.states.slowed--;
                if (p.states.untargetable > 0) p.states.untargetable--;
            }
            if (p.phEgg > 0) p.phEgg--;
            if (p.phEDash > 0) {
                p.phEDash--;
                if (p.phEDash % 3 === 0 && typeof zones !== 'undefined') {
                    // Tạo vệt lửa "Ảo" (Chỉ hiện hình, sát thương để máy chủ nhân tự lo)
                    let visualFire = new FireTrailZone(p.x, p.y, 0, p);
                    visualFire.update = function () {
                        this.life--; // Ghi đè hàm update để Vệt Lửa này KHÔNG gây sát thương
                        if (this.life % 15 === 0 && Math.random() > 0.5) {
                            particles.push(new Particle(this.x + (Math.random() - 0.5) * 40, this.y + (Math.random() - 0.5) * 40, '#e67e22'));
                        }
                    };
                    zones.push(visualFire);
                }
            }
            if (p.targetX !== undefined) {
                p.x += (p.targetX - p.x) * 0.3;
                p.y += (p.targetY - p.y) * 0.3;
                if (typeof lerpAngle === 'function') {
                    p.angle = lerpAngle(p.angle, p.targetAngle, 0.3);
                    p.bodyAngle = lerpAngle(p.bodyAngle, p.targetBodyAngle, 0.3);
                }
            }
            p.draw();
        });
    }
    pets.forEach(p => p.draw());

    if (player) {
        if (typeof gameMode !== 'undefined' && gameMode === 'pvp' && player.isDead) {
        }
        else if (!(player.heroClass === 'ichigo' && player.ichigoUltTimer > 0)) {
            player.draw();
        }
    }

    if (typeof slashes !== 'undefined') {
        slashes.forEach(s => s.draw());
    }

    floatTexts.forEach(t => t.draw());
    barrels.forEach(b => b.draw());

    if (typeof drawPostCharacterEffects === 'function') {
        drawPostCharacterEffects(ctx);
    }

    if (typeof drawUnkillableUI === 'function') {
        drawUnkillableUI(ctx);
    }

    if (aimingSkill && player && player.hp > 0 && !player.states.untargetable) {
        drawAimIndicator(ctx, player, aimingSkill);
    }

    ctx.restore();

    let boss = enemies.find(e => e.type === 'boss');
    if (boss && Math.hypot(player.x - boss.x, player.y - boss.y) < 1800) {
        ctx.fillStyle = '#000'; ctx.fillRect(canvas.width / 2 - 300, 20, 600, 25); ctx.fillStyle = '#8e44ad'; ctx.fillRect(canvas.width / 2 - 300, 20, 600 * (Math.max(0, boss.hp) / boss.maxHp), 25);
        ctx.strokeStyle = '#fff'; ctx.strokeRect(canvas.width / 2 - 300, 20, 600, 25); ctx.fillStyle = '#fff'; ctx.font = "bold 16px Arial"; ctx.textAlign = "center"; ctx.fillText(`${boss.name}: ${Math.floor(Math.max(0, boss.hp))}`, canvas.width / 2, 38);
    }

    // 1. Xóa sạch nền minimap cũ
    miniCtx.clearRect(0, 0, 300, 62.5);

    // 2. Nếu là map sinh tồn thì vẽ nền map nhỏ xuống dưới cùng
    if (gameMode === 'survival') {
        miniCtx.drawImage(imgMapSurvival, 0, 0, 300, 62.5);
    }

    let scX = 300 / WORLD_W; let scY = 62.5 / WORLD_H;

    miniCtx.fillStyle = '#555'; walls.forEach(w => miniCtx.fillRect(w.x * scX, w.y * scY, w.w * scX, w.h * scY));
    miniCtx.fillStyle = '#27ae60'; bushes.forEach(b => miniCtx.fillRect(b.x * scX, b.y * scY, b.w * scX, b.h * scY));
    miniCtx.fillStyle = 'red'; enemies.forEach(e => miniCtx.fillRect(e.x * scX, e.y * scY, 3, 3));

    if (boss) { miniCtx.fillStyle = 'purple'; miniCtx.fillRect(boss.x * scX - 2, boss.y * scY - 2, 6, 6); }
    if (!player.states.untargetable) { miniCtx.fillStyle = '#3498db'; miniCtx.fillRect(player.x * scX - 2, player.y * scY - 2, 5, 5); }

    miniCtx.strokeStyle = 'white'; miniCtx.strokeRect(camera.x * scX, camera.y * scY, (camera.w / camera.zoom) * scX, (camera.h / camera.zoom) * scY);

    if (typeof networkPlayers !== 'undefined' && typeof miniCtx !== 'undefined') {
        miniCtx.fillStyle = '#f1c40f'; // Màu vàng nổi bật
        Object.values(networkPlayers).forEach(p => {
            if (p.hp > 0) {
                // Tự động tính toán tỷ lệ thu nhỏ dựa trên kích thước Canvas của Minimap và Map thế giới
                let ratioX = miniCtx.canvas.width / WORLD_W;
                let ratioY = miniCtx.canvas.height / WORLD_H;

                // Vẽ một hình vuông nhỏ kích thước 4x4 làm ký hiệu
                miniCtx.fillRect(p.x * ratioX - 2, p.y * ratioY - 2, 4, 4);
            }
        });
    }
}

function gameLoop(timestamp) {
    requestAnimationFrame(gameLoop);

    if (gameState === 'AUGMENT') return;

    if (!timestamp) timestamp = performance.now();
    let frameTime = timestamp - lastTime;

    if (frameTime > 250) frameTime = 250;
    lastTime = timestamp;

    accumulator += frameTime;

    while (accumulator >= LOGIC_TICK_RATE) {
        updateGameLogic();
        accumulator -= LOGIC_TICK_RATE;
    }

    drawGameGraphics();
}

function startGame() {
    playerName = document.getElementById('player-name-input').value.trim() || 'Player';
    document.getElementById('lobby-screen').style.display = 'none';
    let instTitle = document.getElementById('inst-title'); let instContent = document.getElementById('inst-content');

    if (gameMode === 'story') {
        instTitle.innerText = "CHẾ ĐỘ CỐT TRUYỆN (10 MÀN)";
        instContent.innerHTML = `
            <ul style="padding-left: 20px; margin: 0;">
                <li style="margin-bottom: 15px;"><b>🎯 Nhiệm vụ tối thượng:</b> Chinh phục liên tiếp <b>10 Màn chơi</b> với độ khó tăng dần để giải cứu Đa Vũ Trụ. Bạn được hệ thống cấp <b>❤️ 3 Mạng (Hồi sinh tại chỗ)</b> - hãy trân trọng từng cơ hội!</li>
                <li style="margin-bottom: 15px;"><b>🗺️ Địa hình hiểm trở:</b> Trải nghiệm chiến đấu nghẹt thở qua nhiều môi trường: từ luồn lách trong hang động chật hẹp, lội ngược dòng suối xiết, đến việc sống sót giữa tâm địa ngục dung nham.</li>
                <li style="margin-bottom: 15px;"><b>👹 Đối đầu Cực Hạn:</b> Chạm trán 7 loại quái vật mới (Trâu điên, Sên độc, Thạch băng...). Đặc biệt, <b>Boss Trấn Ải có ngoại hình độc dị và tung 5 chiêu ngập màn hình</b>. Tuy nhiên chúng xài chiêu chậm, đây là cơ hội để bạn trổ tài "múa phím" né chiêu!</li>
            </ul>`;
    } else if (gameMode === 'practice') {
        instTitle.innerText = "PHÒNG TẬP THỜI GIAN";
        instContent.innerHTML = `
            <ul style="padding-left: 20px; margin: 0;">
                <li style="margin-bottom: 15px;"><b>🎯 Mục tiêu:</b> Nơi lý tưởng để bạn làm quen với bộ kỹ năng, kiểm tra sát thương (DPS) và sáng tạo các chuỗi Combo hủy diệt.</li>
                <li style="margin-bottom: 15px;"><b>🤖 Quái gỗ huấn luyện:</b> Những bao cát di động máu vô hạn, di chuyển siêu chậm và hoàn toàn vô hại. Có sẵn Bùa Xanh/Đỏ để test sức mạnh max tầm.</li>
                <li style="margin-bottom: 15px;"><b>💡 Mẹo:</b> Nhấn phím <b>F5</b> để trở về Sảnh Chờ bất cứ lúc nào bạn muốn đổi xe tăng khác.</li>
            </ul>`;
    } else {
        instTitle.innerText = "SINH TỒN VÔ TẬN";
        instContent.innerHTML = `
            <ul style="padding-left: 20px; margin: 0;">
                <li style="margin-bottom: 15px;"><b>🌊 Cơn lốc quái vật:</b> Đối mặt với những đợt tấn công (Wave) không hồi kết. Sức mạnh, tốc độ và số lượng quái vật sẽ tiến hóa điên cuồng. Liệu bạn có thể phá vỡ Kỷ Lục?</li>
                <li style="margin-bottom: 15px;"><b>🧬 Đột biến Gen (Lõi Công Nghệ):</b> Nhặt Ngọc Kinh Nghiệm để thăng cấp. Cứ <b>mỗi 5 Cấp Độ</b>, thời gian sẽ đóng băng để bạn lựa chọn 1 trong 3 <b>Lõi Công Nghệ</b> giúp thăng tiến sức mạnh vượt bậc.</li>
                <li style="margin-bottom: 15px;"><b>🧨 Chiến thuật bản đồ:</b> Bắn nổ các <b>Thùng TNT</b> để thiêu rụi bầy quái, và rình rập săn lùng <b>Quái Tinh Anh (Elite)</b> xuất hiện mỗi 4 Wave để đoạt lấy Bùa Đỏ/Xanh đầy quyền năng!</li>
            </ul>`;
    }
    document.getElementById('instruction-screen').style.display = 'flex';
}

function actuallyStartGame() {
    document.getElementById('instruction-screen').style.display = 'none';
    document.getElementById('hud-wrapper').style.display = 'flex';
    let counter = document.getElementById('online-counter');
    if (counter) counter.style.display = 'none';
    document.getElementById('minimap-container').style.display = 'block';
    SFX.init(); bgmLobby.pause(); bgmGame.play().catch(e => console.log("Cần tương tác để phát nhạc: ", e));
    if (gameMode !== 'pvp') {
        player = new Tank(0, 0, 'player', 'normal', selectedTankID);
    }
    if (typeof socket !== 'undefined') socket.emit('setHeroClass', selectedTankID);
    playerLives = 3;
    document.getElementById('ui-lives-row').style.display = gameMode === 'story' ? 'flex' : 'none'; updateLivesUI();
    setupHUD(); setupTooltips(); setupLevel(1);

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);

    document.getElementById('settings-btn').style.display = 'block';
    // Bọc an toàn: Kiểm tra xem keybindDisplay có tồn tại không rồi mới lặp
    if (document.querySelector('#ui-q .skill-key') && typeof keybindDisplay !== 'undefined') {
        ['q', 'e', 'r', 'space'].forEach(k => {
            let el = document.querySelector('#ui-' + k + ' .skill-key');
            if (el) el.innerText = keybindDisplay[k] || k.toUpperCase();
        });
    }
}
