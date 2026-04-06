const imgMapSurvival = new Image();
imgMapSurvival.src = 'music/map_sinh_tu.jpg';
const imgMapPvP = new Image();
imgMapPvP.src = 'music/map1.jpg'; // Load ảnh Map PvP sếp gửi

imgMapPvP.onload = () => {
    console.log("PVP MAP LOAD OK:", imgMapPvP.width, imgMapPvP.height);
};

imgMapPvP.onerror = () => {
    console.error("❌ LỖI LOAD MAP PVP");
};

function drawMapBackground(ctx) {
    if (gameMode === 'survival') {
        ctx.drawImage(imgMapSurvival, 0, 0, WORLD_W, WORLD_H);
    }
}

class BlockWall {
    constructor(x, y, angle) { this.x = x; this.y = y; this.angle = angle; this.life = 300; this.width = 150; this.thickness = 30; this.active = true; }
    update() { this.life--; if (this.life <= 0) this.active = false; }
    draw() { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle); ctx.fillStyle = '#7f8c8d'; ctx.fillRect(-this.thickness / 2, -this.width / 2, this.thickness, this.width); ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 3; ctx.strokeRect(-this.thickness / 2, -this.width / 2, this.thickness, this.width); ctx.restore(); }
}

class Bush {
    constructor(x, y, w, h, c1 = '#27ae60', c2 = '#2ecc71', c3 = '#1e8449', c4 = '#145a32') {
        this.x = x; this.y = y; this.w = w; this.h = h; this.circles = []; this.c3 = c3; this.c4 = c4;
        for (let i = 0; i < 12; i++) this.circles.push({ ox: Math.random() * w, oy: Math.random() * h, r: 30 + Math.random() * 20, color: Math.random() > 0.5 ? c1 : c2 });
    }
    draw() { ctx.save(); ctx.translate(this.x, this.y); ctx.globalAlpha = 0.85; this.circles.forEach(c => { ctx.fillStyle = this.c3; ctx.beginPath(); ctx.arc(c.ox, c.oy, c.r + 4, 0, Math.PI * 2); ctx.fill(); }); this.circles.forEach(c => { ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(c.ox, c.oy, c.r, 0, Math.PI * 2); ctx.fill(); }); ctx.strokeStyle = this.c4; ctx.lineWidth = 2; this.circles.forEach(c => { ctx.beginPath(); ctx.arc(c.ox, c.oy, c.r * 0.5, 0, Math.PI / 2); ctx.stroke(); }); ctx.restore(); }
}

function spawnCamp(startX, endX, numLight, numNorm, numHeavy) {
    for (let i = 0; i < numLight; i++) enemies.push(new Tank(startX + Math.random() * (endX - startX), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'light'));
    for (let i = 0; i < numNorm; i++) enemies.push(new Tank(startX + Math.random() * (endX - startX), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'normal'));
    for (let i = 0; i < numHeavy; i++) enemies.push(new Tank(startX + Math.random() * (endX - startX), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'heavy'));
}

function setupLevel(lv) {
    enemies = []; bullets = []; items = []; floatTexts = []; walls = []; bushes = []; zones = []; rProjs = []; particles = []; expOrbs = []; warnings = []; telegraphs = []; pets = []; slashes = []; blockWalls = []; barrels = [];

    if (gameMode === 'pvp') {
        WORLD_W = imgMapPvP.naturalWidth || 2400;
        WORLD_H = imgMapPvP.naturalHeight || 1600;

        // 🔥 CHƯA CÓ TEAM → KHÔNG SPAWN
        if (!player || !player.team) {
            if (!window._loggedNoTeam) {
                console.log("⏳ Chưa có team → chờ server sync...");
                window._loggedNoTeam = true;
            }
            return; // 🔥 QUAN TRỌNG: KHÔNG CRASH
        }

        let index = player.spawnIndex || 0;
        let spacing = 120;
        let teamSize = 5;

        if (player.team === 'blue') {
            player.x = 200;
            player.y = WORLD_H / 2 + (index - (teamSize - 1) / 2) * spacing;
        } else {
            player.x = WORLD_W - 200;
            player.y = WORLD_H / 2 + (index - (teamSize - 1) / 2) * spacing;
        }

        gameState = 'PLAYING';
        return;
    }

    if (gameMode === 'practice') {
        currentLevel = 0; document.getElementById('ui-current-level').innerText = 'TẬP HUẤN';
        for (let i = 0; i < 10; i++) enemies.push(new Tank(800 + Math.random() * 3000, 300 + Math.random() * 1500, 'enemy', 'heavy', 'dummy'));
        let red = new Item(300, 300); red.data = { id: 'red_buff', color: '#e74c3c', text: 'BÙA ĐỎ' }; items.push(red);
        let blue = new Item(300, 500); blue.data = { id: 'blue_buff', color: '#3498db', text: 'BÙA XANH' }; items.push(blue);
        gameState = 'PLAYING'; return;
    }

    if (gameMode === 'survival') {
        currentLevel = 1;
        document.getElementById('ui-current-level').innerText = 'VÔ TẬN';
        wave = 1;

        // Bắt buộc kích thước logic phải khớp với ảnh map_sinh_tu.jpg
        WORLD_W = imgMapSurvival.naturalWidth || 1000;
        WORLD_H = imgMapSurvival.naturalHeight || 667;

        // player spawn giữa map
        player.x = WORLD_W / 2;
        player.y = WORLD_H / 2;

        // spawn TNT theo map mới
        for (let i = 0; i < 5; i++) {
            barrels.push(new Barrel(
                Math.random() * WORLD_W,
                Math.random() * WORLD_H
            ));
        }

        spawnSurvivalWave();
        gameState = 'PLAYING';
        return;
    }

    currentLevel = lv; document.getElementById('ui-current-level').innerText = lv;

    if (lv === 5 || lv === 9) { WORLD_W = 4000; WORLD_H = 12000; player.x = WORLD_W / 2; player.y = WORLD_H - 500; }
    else if (lv === 6 || lv === 8) { WORLD_W = 15000; WORLD_H = 3000; player.x = 300; player.y = WORLD_H / 2; }
    else { WORLD_W = 12000; WORLD_H = 2500; player.x = 200; player.y = WORLD_H / 2; }

    let wallFill = '#7f8c8d', wallStroke = '#2c3e50', bC1 = '#27ae60', bC2 = '#2ecc71', bC3 = '#1e8449', bC4 = '#145a32';
    if (lv === 2 || lv === 7) { wallFill = '#e67e22'; wallStroke = '#d35400'; bC1 = '#f1c40f'; }
    if (lv === 3 || lv === 8) { wallFill = '#bdc3c7'; wallStroke = '#95a5a6'; bC1 = '#ecf0f1'; }
    if (lv === 4 || lv === 10) { wallFill = '#2c3e50'; wallStroke = '#e74c3c'; bC1 = '#e74c3c'; }
    if (lv === 5 || lv === 9) { wallFill = '#2980b9'; wallStroke = '#1abc9c'; bC1 = '#16a085'; }
    const addWall = (x, y, w, h) => walls.push({ x, y, w, h, fill: wallFill, stroke: wallStroke });

    if (lv <= 4) {
        for (let w = 1000; w < 11000; w += 1200) { addWall(w, 0, 150, 700 + Math.random() * 300); addWall(w + 500, WORLD_H - 900 + Math.random() * 200, 150, 900); }
        spawnCamp(800, 3000, 10, 5, 2);
        for (let i = 0; i < lv * 5; i++) enemies.push(new Tank(3000 + Math.random() * 5000, 200 + Math.random() * 2000, 'enemy', 'heavy', 'charger'));
        for (let i = 0; i < 10; i++) enemies.push(new Tank(4000 + Math.random() * 5000, 200 + Math.random() * 2000, 'enemy', 'heavy', 'venom'));
    }
    else if (lv === 5 || lv === 9) {
        for (let y = WORLD_H - 1500; y > 1500; y -= 1200) { addWall(0, y, WORLD_W / 2 - 300, 200); addWall(WORLD_W / 2 + 300, y, WORLD_W / 2, 200); }
        for (let i = 0; i < 20; i++) enemies.push(new Tank(1000 + Math.random() * 2000, 2000 + Math.random() * 8000, 'enemy', 'normal', 'archer'));
        for (let i = 0; i < 15; i++) enemies.push(new Tank(500 + Math.random() * 3000, 2000 + Math.random() * 8000, 'enemy', 'heavy', 'venom'));
        for (let i = 0; i < 20; i++) enemies.push(new Tank(500 + Math.random() * 3000, 2000 + Math.random() * 8000, 'enemy', 'normal', 'saw'));
    }
    else if (lv === 6 || lv === 8) {
        for (let x = 1500; x < WORLD_W - 1500; x += 1500) { addWall(x, 0, 300, WORLD_H / 2 + 300); addWall(x + 750, WORLD_H / 2 - 300, 300, WORLD_H / 2 + 300); }
        for (let i = 0; i < 20; i++) enemies.push(new Tank(2000 + Math.random() * 10000, 500 + Math.random() * 2000, 'enemy', 'heavy', 'icer'));
        for (let i = 0; i < 25; i++) enemies.push(new Tank(2000 + Math.random() * 10000, 500 + Math.random() * 2000, 'enemy', 'normal', 'ghost'));
        for (let i = 0; i < 20; i++) enemies.push(new Tank(2000 + Math.random() * 10000, 500 + Math.random() * 2000, 'enemy', 'normal', 'trapper'));
    }
    else {
        for (let w = 1500; w < WORLD_W - 1500; w += 2000) { addWall(w, 0, 300, 800); addWall(w, WORLD_H - 800, 300, 800); }
        for (let i = 0; i < 20; i++) enemies.push(new Tank(2000 + Math.random() * (WORLD_W - 3000), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'normal', 'saw'));
        for (let i = 0; i < 20; i++) enemies.push(new Tank(2000 + Math.random() * (WORLD_W - 3000), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'normal', 'ghost'));
        for (let i = 0; i < 15; i++) enemies.push(new Tank(2000 + Math.random() * (WORLD_W - 3000), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'heavy', 'charger'));
        for (let i = 0; i < 15; i++) enemies.push(new Tank(2000 + Math.random() * (WORLD_W - 3000), 200 + Math.random() * (WORLD_H - 400), 'enemy', 'heavy', 'venom'));
    }

    let bossX = (lv === 5 || lv === 9) ? WORLD_W / 2 : WORLD_W - 500;
    let bossY = (lv === 5 || lv === 9) ? 500 : WORLD_H / 2;
    let boss = new Tank(bossX, bossY, 'boss');

    const bossNames = ["CÁO CHÍN ĐUÔI", "CHUỘT ĐIỆN ĐỘT BIẾN", "CHIẾN BINH THÉP", "NHỆN CHÚA ĐỊA NGỤC", "BỌ CẠP ĐỘC TÔN", "NGƯỜI ĐÁ KHỔNG LỒ", "DƠI HÚT MÁU", "CUA BĂNG GIÁ", "RỒNG NƯỚC", "CHÚA TỂ HƯ KHÔNG"];
    const bossTypes = ['kyuubi', 'pikachu', 'lubu', 'spider', 'scorpion', 'golem', 'bat', 'crab', 'dragon', 'alien'];
    boss.name = bossNames[lv - 1] || "BÍ ẨN CỔ ĐẠI";
    boss.bossType = bossTypes[lv - 1] || 'alien';
    enemies.push(boss);

    gameState = 'PLAYING';
}

function spawnSurvivalWave() {
    let count = 5 + wave * 3;
    for (let i = 0; i < count; i++) {
        let types = ['light', 'normal'];
        if (wave >= 2) types.push('spider', 'snake', 'charger');
        if (wave >= 3) types.push('kamikaze', 'shield', 'venom');
        if (wave >= 5) types.push('heavy', 'sniper', 'saw', 'ghost');
        if (wave >= 7) types.push('cannon', 'icer', 'rock', 'healer', 'trapper');
        let t = types[Math.floor(Math.random() * types.length)];
        let spawnDistX = (Math.random() > 0.5 ? 1 : -1) * (800 + Math.random() * 600); let spawnDistY = (Math.random() > 0.5 ? 1 : -1) * (800 + Math.random() * 600);
        let e = new Tank(player.x + spawnDistX, player.y + spawnDistY, 'enemy', 'normal', t);
        let waveScale = (wave - 1); e.maxHp *= (1 + waveScale * 0.15); e.hp = e.maxHp; e.baseDmgMult *= (1 + waveScale * 0.1); e.xp *= (1 + waveScale * 0.2); enemies.push(e);
    }
    if (wave % 4 === 0) {
        let elite = new Tank(player.x + 1000, player.y, 'enemy', 'heavy', 'cannon'); elite.radius *= 1.5; elite.maxHp *= 3; elite.hp = elite.maxHp; elite.xp *= 10; elite.isElite = true; elite.color = Math.random() > 0.5 ? '#e74c3c' : '#3498db'; enemies.push(elite); floatTexts.push(new FloatText(elite.x, elite.y - 100, "QUÁI TINH ANH XUẤT HIỆN!", "#e74c3c", 30));
    }
    floatTexts.push(new FloatText(player.x, player.y - 150, "WAVE " + wave, "#f1c40f", 60));
}

function levelCleared() {
    if (currentLevel < 10) {
        gameState = 'CLEARING'; let notice = document.getElementById('level-clear-notice');
        notice.innerHTML = `HOÀN THÀNH MÀN ${currentLevel}!<br><span style="font-size:30px">Đang chuyển sang màn ${currentLevel + 1}...</span>`; notice.style.display = 'block';
        setTimeout(() => { notice.style.display = 'none'; player.hp = player.maxHp; setupLevel(currentLevel + 1); }, 3000);
    } else gameState = 'WIN';
}