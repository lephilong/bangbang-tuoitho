import { TANK_LIST, TankDefinition } from "./TankDefinitions";
import { UserData } from "./AuthScreen";
import { UIModals } from "./UIModals";

/**
 * LobbyScreen — Sảnh chờ "CĂN CỨ" giống hệt BangBang gốc
 * Layout: TopBar + Center Stage (Isometric) + Bottom Menu + Chat
 */
export class LobbyScreen {
  private container: HTMLDivElement;
  private selectedTankIndex: number = 0;
  private availableTanks: TankDefinition[] = [];
  private userData: UserData | null;
  
  private onStart: ((name: string, tankType: string, gameMode: string) => void) | null = null;

  constructor(userData?: UserData | null) {
    this.userData = userData || null;
    this.availableTanks = TANK_LIST.filter(t => t.id === "blackpanther");
    if (this.availableTanks.length === 0) this.availableTanks = TANK_LIST;
    
    this.container = document.createElement("div");
    this.container.id = "lobby-screen";
    this.container.innerHTML = this.buildHTML();
    this.applyStyles();
    document.body.appendChild(this.container);
    this.bindEvents();
    this.drawMainTank();
  }

  private buildHTML(): string {
    const u = this.userData;
    const tank = this.availableTanks[this.selectedTankIndex];
    const displayName = u?.displayName || "Chiến Binh";
    const level = u?.level || 1;
    const exp = u?.exp || 0;
    const coins = u?.coins || 0;
    const diamonds = u?.diamonds || 0;
    const silver = u?.silver || 0;
    const energy = u?.energy || 120;
    const rank = u?.rank || "Bronze";
    const totalKills = u?.totalKills || 0;
    const totalGames = u?.totalGames || 0;
    const wins = u?.wins || 0;

    return `
      <div class="bb-lobby-root">
        <!-- ═══ NỀN VŨ TRỤ (HOLOGRAPHIC SPHERE GRID) ═══ -->
        <div class="galaxy-bg"></div>

        <!-- LOA THẾ GIỚI (SERVER MARQUEE) -->
        <div class="server-marquee">
          <div class="sm-icon">📢</div>
          <div class="sm-text-wrap">
            <marquee scrollamount="4">Chúc mừng người chơi <b style="color:#00d2ff">tankmaster</b> vừa mở Rương Gacha nhận được <b style="color:#feca57">Black Panther [S]</b> vĩnh viễn!!! &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ⚠️ Nạp thẻ tại duy nhất 1 kênh chính thức.</marquee>
          </div>
        </div>

        <!-- DOCK TRÁI (LEFT SIDEBAR) -->
        <div class="floating-dock dock-left">
          <div class="fd-item"><div class="fd-icon bg-red">🎯</div></div>
          <div class="fd-item"><div class="fd-icon bg-blue">📘</div></div>
        </div>

        <!-- DOCK PHẢI (RIGHT SIDEBAR) -->
        <div class="floating-dock dock-right">
          <div class="fd-item"><div class="fd-icon bg-purple">👑</div></div>
          <div class="fd-item"><div class="fd-icon bg-green">🐾</div></div>
          <div class="fd-item"><div class="fd-icon bg-orange">🔥</div></div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- TOP HUD -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="top-hud">
          <!-- LEFT: Hiển thị Thể Lực, EXP, Level, Lực Chiến chuẩn gốc -->
          <div class="hud-left">
            <div class="hud-avatar-frame">
              <div class="hud-vip-badge">VIP ${rank}</div>
              <div class="hud-lvl-wrap"><span class="hud-lvl-val">${level}</span></div>
            </div>
            
            <div class="hud-player-info">
              <div class="hud-row-top">
                <span class="hud-pname">${displayName}</span>
                <span class="hud-power">⚔️ Lực chiến: 165/165</span>
              </div>
              <div class="hud-bar-wrap exp">
                <span class="bar-label">EXP</span>
                <div class="hud-pv-bar"><div class="fill" style="width:${Math.min(100, (exp / (level * 100)) * 100)}%"></div></div>
                <span class="bar-val">${exp}/${level * 100} (${Math.floor((exp/(level*100))*100)}%)</span>
              </div>
              <div class="hud-bar-wrap energy">
                <span class="bar-label">Thể lực</span>
                <div class="hud-pv-bar"><div class="fill" style="width:${(energy / 260) * 100}%"></div></div>
                <span class="bar-val">${energy}/260 (${Math.floor((energy/260)*100)}%)</span>
              </div>
            </div>
          </div>

          <!-- RIGHT: Currency Xu, Xu Khóa, Bạc & Băng băng Event Icons -->
          <div class="hud-right">
            <div class="hud-currency-bar">
              <button class="btn-nap-the">NẠP THẺ</button>
              <div class="cur-pill gold"><img class="c-icon" src="https://ui-avatars.com/api/?name=X&background=F39C12&color=fff&rounded=true&size=20"/><span class="cur-v">${this.fmt(coins)}</span><button class="cur-plus">+</button></div>
              <div class="cur-pill green"><img class="c-icon" src="https://ui-avatars.com/api/?name=K&background=27AE60&color=fff&rounded=true&size=20"/><span class="cur-v">${this.fmt(diamonds)}</span><button class="cur-plus">+</button></div>
              <div class="cur-pill silver"><img class="c-icon" src="https://ui-avatars.com/api/?name=B&background=BDC3C7&color=fff&rounded=true&size=20"/><span class="cur-v">${this.fmt(silver)}</span><button class="cur-plus">+</button></div>
            </div>
            
            <div class="hud-events-ribbon">
              <!-- Băng chuyền sự kiện -->
              <div class="ev-icon"><div class="ev-circle">📅</div><small>Điểm Danh</small></div>
              <div class="ev-icon"><div class="ev-circle">🎁</div><small>Nạp Lần Đầu</small></div>
              <div class="ev-icon"><div class="ev-circle">🔥</div><small>Nạp Tích Lũy</small></div>
              <div class="ev-icon"><div class="ev-circle">🛡️</div><small>Phúc Lợi</small></div>
              <div class="ev-icon"><div class="ev-circle">🎪</div><small>Sự Kiện</small></div>
              <div class="ev-icon"><div class="ev-circle">🏆</div><small>Quà Top</small></div>
            </div>
          </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══════════════════════════════════════════ -->
        <!-- CENTER STAGE 3D: Isometric Platform -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="center-stage-3d">
          <div class="cs-floor">
            <!-- Khu vực Tank dựng đứng -->
            <div class="cs-tank-zone">
              <div class="cs-tank-portal">
                <div class="pt-out"></div>
                <div class="pt-gear"></div>
                <div class="pt-in"></div>
                <div class="pt-core"></div>
              </div>
              <div class="cs-tank-glow"></div>
              <div class="cs-tank-plate">
                <span class="cs-tp-lvl">LV.${level}</span>
                <span class="cs-tp-name">${tank?.name || 'TANK'}</span>
                <button class="cs-tp-btn" id="nav-right">Đổi</button>
              </div>
              <img id="lobby-tank-img" src="${tank?.id === 'kurumi' ? '/assets/Kurumi_body.png' : '/assets/BlackPantherbg.png'}" alt="${tank?.name || 'Tank'}" class="lobby-tank-img" />
            </div>

            <!-- Khu vực Thẻ Chế Độ nằm nghiêng theo mặt phẳng -->
            <div class="cs-mode-zone">
              <div class="cs-mz-row">
                <div class="cs-mc selected" data-mode="ffa">
                  <div class="cs-mc-bg" style="background-image: url('https://picsum.photos/seed/pvp1/300/200')"></div>
                  <div class="cs-mc-overlay cs-blue"></div>
                  <div class="cs-mc-text"><span class="highlight">ĐẤU TRƯỜNG</span><br/>(PVP)</div>
                </div>
                <div class="cs-mc" data-mode="boss">
                  <div class="cs-mc-bg" style="background-image: url('https://picsum.photos/seed/pve2/300/200')"></div>
                  <div class="cs-mc-overlay cs-red"></div>
                  <div class="cs-mc-text"><span class="highlight">PHỤ BẢN</span><br/>(PVE)</div>
                </div>
              </div>
              <div class="cs-mz-row" style="gap:15px">
                <div class="cs-mc" style="flex:1" data-mode="team">
                  <div class="cs-mc-bg" style="background-image: url('https://picsum.photos/seed/league3/300/100')"></div>
                  <div class="cs-mc-overlay cs-navy"></div>
                  <div class="cs-mc-text" style="font-size: 13px">LEAGUE</div>
                </div>
                <div class="cs-mc" style="flex:1" data-mode="territory">
                  <div class="cs-mc-bg" style="background-image: url('https://picsum.photos/seed/territory4/300/100')"></div>
                  <div class="cs-mc-overlay cs-brown"></div>
                  <div class="cs-mc-text" style="font-size: 13px">LÃNH THỔ CHIẾN</div>
                </div>
              </div>
              <div class="cs-pill-row">
                <button class="cs-pill"><span style="color:#2ecc71">🏆</span> BTH</button>
                <button class="cs-pill"><span style="color:#3498db">🛡️</span> GUILD</button>
                <button class="cs-pill bg-orange" id="mb-shop-3d">🛒 SHOP</button>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- BOTTOM AREA -->
        <!-- ═══════════════════════════════════════════ -->
        
        <!-- BOTTOM LEFT: Chat -->
        <div class="bottom-left-panel">
          <!-- Chat Box -->
          <div class="lobby-chat glass-chat">
            <div class="chat-tabs">
              <div class="chat-tab active">Tổng</div>
              <div class="chat-tab">Room</div>
              <div class="chat-tab">Team</div>
              <div class="chat-tab">Guild</div>
              <div class="chat-tab">Chat riêng</div>
            </div>
            <div class="chat-messages" id="lobby-chat-msgs">
              <p><span class="chat-sys">[Hệ Thống]</span> Chào mừng đến với Bang Bang Tuổi Thơ!</p>
              <p><span class="chat-loa">[Loa] GM:</span> Tuyển guild đua top lực chiến mùa 7!</p>
              <p><span class="chat-world">[Thế Giới]</span> tankmaster: Ai trade đồ Purple+9 inbox</p>
              <p><span class="chat-sys">[Hệ Thống]</span> Chúc mừng <b>${displayName}</b> đăng nhập!</p>
              <p><span class="chat-world">[Thế Giới]</span> proPlayer2024: Map boss 8h tối nay buff x2 drop!</p>
            </div>
            <div class="chat-input-row">
              <div class="chat-channel-tag">🌐Thế G...</div>
              <input type="text" class="chat-input" placeholder="Nhập nội dung chat bằng trả lời nhanh..." />
              <button class="chat-emoji-btn">😀</button>
              <button class="chat-send-btn">Gửi</button>
            </div>
          </div>
        </div>

        <!-- BOTTOM RIGHT: Ribbon Menu Bar -->
        <div class="bottom-ribbon-menu">
           <!-- Ribbon base -->
           <div class="ribbon-bar">
             <div class="ribbon-btn" id="mb-shop"><div class="r-icon">🛒</div><span>SHOP</span></div>
             <div class="ribbon-btn" id="mb-quest"><div class="r-icon">🎖️</div><span>QUÂN TRANG</span></div>
             <div class="ribbon-btn" id="mb-tank"><div class="r-icon">🛡️</div><span>TANK</span></div>
             <div class="ribbon-btn menu-forge-btn"><div class="r-icon">⚒️</div><span>THỢ RÈN</span></div>
             <div class="ribbon-btn" id="mb-bag"><div class="r-icon">🎒</div><span>TÚI</span></div>
             <!-- Nút hệ thống nhỏ gọn ở rìa phải -->
             <div class="sys-btn" id="mb-sys"><div class="r-icon">⚙️</div><small>Hệ thống</small></div>
             <div class="sys-btn" id="mb-friends"><div class="r-icon">👥</div><small>Bạn bè</small></div>
           </div>
        </div>

        <button id="btn-start" class="btn-xuatkich">
          <div class="xk-inner">
            <span class="xk-text">XUẤT<br/>KÍCH</span>
            <div class="xk-glow"></div>
          </div>
        </button>

        <!-- Player Stats Tooltip (Bottom-left corner) -->
        <div class="player-stats-mini">
          <span>🎮 ${totalGames} trận</span>
          <span>⚔️ ${totalKills} kills</span>
          <span>🏆 ${wins} thắng</span>
        </div>
      </div>
    `;
  }

  private applyStyles() {
    // Remove old style tags
    document.getElementById("lobby-styles-v3")?.remove();
    if (document.getElementById("lobby-styles-v4")) return;
    const style = document.createElement("style");
    style.id = "lobby-styles-v4";
    style.textContent = `
      /* ═══ RESET & ROOT ═══ */
      #lobby-screen {
        position: fixed; inset: 0; z-index: 1000;
        background: #020813; font-family: 'Segoe UI', Arial, sans-serif; overflow: hidden;
        user-select: none;
      }
      .bb-lobby-root { width: 100%; height: 100%; position: relative; }

      /* ═══ GALAXY BACKGROUND & SPHERE GRID ═══ */
      .galaxy-bg {
        position: absolute; inset: 0;
        background: url('/assets/bg_lobby.jpg') center center / cover no-repeat;
        overflow: hidden;
      }
      .galaxy-bg::after {
        content: ''; position: absolute; inset: 0;
        background: rgba(2, 8, 19, 0.45);
        pointer-events: none;
      }



      /* LOA THẾ GIỚI (SERVER MARQUEE) */
      .server-marquee {
        position: absolute; top: 85px; left: 50%; transform: translateX(-50%);
        width: 600px; background: linear-gradient(90deg, transparent, rgba(50,30,0,0.9), rgba(50,30,0,0.9), transparent);
        border-top: 1px solid rgba(254,202,87,0.5); border-bottom: 1px solid rgba(254,202,87,0.5);
        display: flex; align-items: center; padding: 4px 0; z-index: 101; pointer-events: none;
      }
      .sm-icon {
        margin-left: 20px; font-size: 16px; color: #feca57; text-shadow: 0 0 10px #feca57;
      }
      .sm-text-wrap {
        flex: 1; margin: 0 20px; overflow: hidden;
      }
      .sm-text-wrap marquee {
        color: #fff; font-size: 13px; font-weight: 700; text-shadow: 0 1px 2px #000; letter-spacing: 0.5px;
      }

      /* DOCKS (SIDEBARS) */
      .floating-dock {
        position: absolute; top: 50%; transform: translateY(-50%);
        display: flex; flex-direction: column; gap: 10px; z-index: 95;
      }
      .dock-left { left: 10px; }
      .dock-right { right: 10px; }
      .fd-item { cursor: pointer; transition: transform 0.2s; }
      .fd-item:hover { transform: scale(1.1); }
      .fd-icon {
        width: 50px; height: 50px; border-radius: 12px;
        display: flex; align-items: center; justify-content: center; font-size: 24px;
        border: 2px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.6);
      }
      .fd-icon.bg-red { background: linear-gradient(135deg, #e74c3c, #c0392b); border-color:#ff7979;}
      .fd-icon.bg-blue { background: linear-gradient(135deg, #3498db, #2980b9); border-color:#74b9ff;}
      .fd-icon.bg-purple { background: linear-gradient(135deg, #9b59b6, #8e44ad); border-color:#a29bfe;}
      .fd-icon.bg-green { background: linear-gradient(135deg, #2ecc71, #27ae60); border-color:#55efc4;}
      .fd-icon.bg-orange { background: linear-gradient(135deg, #f39c12, #d35400); border-color:#fdcb6e;}

      /* ═══ TOP HUD ═══ */
      .top-hud {
        position: absolute; top: 0; left: 0; right: 0;
        display: flex; justify-content: space-between; align-items: flex-start;
        padding: 8px 12px; z-index: 100;
        pointer-events: none; /* Let clicks pass to 3D floor unless on buttons */
      }
      .top-hud > * { pointer-events: auto; }

      /* HUD Left */
      .hud-left { display: flex; align-items: center; }
      .hud-avatar-frame {
        position: relative; width: 70px; height: 70px;
        background: url('https://ui-avatars.com/api/?name=H&background=0D8ABC&color=fff') center/cover;
        border: 3px solid #00a8ff; border-radius: 12px;
        box-shadow: 0 0 15px rgba(0,168,255,0.5); z-index: 2;
      }
      .hud-vip-badge {
        position: absolute; top: -5px; left: -10px;
        background: linear-gradient(135deg, #f1c40f, #e67e22); padding: 2px 6px;
        color: #fff; font-size: 10px; font-weight: 900; border-radius: 8px;
        border: 1px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.5);
      }
      .hud-lvl-wrap {
        position: absolute; bottom: -8px; right: -8px;
        background: #e74c3c; border: 2px solid #fff; border-radius: 50%;
        width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 5px rgba(0,0,0,0.5);
      }
      .hud-lvl-val { color: #fff; font-size: 11px; font-weight: 900; }
      
      .hud-player-info {
        background: rgba(0,20,50,0.8); border: 2px solid #1e375a; border-left: none;
        padding: 6px 15px 6px 30px; margin-left: -20px; border-radius: 0 15px 15px 0;
        display: flex; flex-direction: column; gap: 4px;
        box-shadow: inset 0 0 10px rgba(0,168,255,0.2);
      }
      .hud-row-top { display: flex; justify-content: space-between; align-items: center; gap: 15px; margin-bottom: 2px;}
      .hud-pname { color: #fff; font-size: 15px; font-weight: 800; text-shadow: 0 1px 2px #000; }
      .hud-power { color: #feca57; font-size: 11px; font-weight: 800; }
      
      .hud-bar-wrap { display: flex; align-items: center; gap: 6px; }
      .bar-label { color: #8ca0b4; font-size: 9px; font-weight: 800; width: 35px; text-transform: uppercase; }
      .hud-pv-bar {
        width: 100px; height: 10px; background: rgba(0,0,0,0.8);
        border-radius: 5px; border: 1px solid rgba(255,255,255,0.2); overflow: hidden;
      }
      .hud-pv-bar .fill { height: 100%; transition: width 0.5s; }
      .exp .fill { background: linear-gradient(90deg, #7c4dff, #b388ff); }
      .energy .fill { background: linear-gradient(90deg, #2ecc71, #27ae60); }
      .bar-val { color: #fff; font-size: 9px; font-weight: 700; width: 65px; }

      /* HUD Right */
      .hud-right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px;}
      .hud-currency-bar {
        display: flex; gap: 10px; background: rgba(0,20,50,0.7);
        padding: 5px 10px; border-radius: 20px; border: 1px solid #1e375a;
        align-items: center; box-shadow: 0 4px 10px rgba(0,0,0,0.5);
      }
      .btn-nap-the {
        background: linear-gradient(180deg, #e74c3c, #c0392b); color: #fff;
        border: 2px solid #ff7979; border-radius: 12px; padding: 3px 12px; margin-right: 5px;
        font-size: 11px; font-weight: 900; cursor: pointer; box-shadow: 0 0 10px rgba(231,76,60,0.5);
      }
      .btn-nap-the:hover { filter: brightness(1.2); }
      .cur-pill { display: flex; align-items: center; gap: 4px; }
      .cur-pill .c-icon { width: 22px; height: 22px; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.5);}
      .cur-v { color: #fff; font-size: 12px; font-family: Consolas, monospace; font-weight: 800; min-width: 45px; text-align:right;}
      .cur-plus { background: #3498db; border: none; color:#fff; border-radius: 4px; width: 16px; height: 16px; font-weight: 900; line-height: 1; cursor: pointer; }
      .cur-plus:hover { background: #5dade2; }

      .hud-events-ribbon { display: flex; gap: 10px; margin-top: 5px; }
      .ev-icon { display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.15s; }
      .ev-icon:hover { transform: translateY(-5px); }
      .ev-circle {
        width: 45px; height: 45px; border-radius: 50%; background: linear-gradient(135deg, rgba(30,55,90,0.95), rgba(10,25,45,0.98));
        border: 2px solid #00a8ff; display: flex; align-items: center; justify-content: center;
        font-size: 20px; box-shadow: 0 4px 10px rgba(0,0,0,0.5);
      }
      .ev-icon:hover .ev-circle { border-color: #feca57; box-shadow: 0 4px 15px rgba(254,202,87,0.4); }
      .ev-icon small { color: #fff; font-size: 9px; font-weight: 800; text-shadow: 0 1px 2px #000; margin-top: 4px; background: rgba(0,0,0,0.5); padding: 2px 6px; border-radius: 6px;}

      /* ═══ CENTER STAGE — Layout phẳng cân đối ═══ */
      .center-stage-3d {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        z-index: 50; width: 900px; display: flex; justify-content: center;
      }
      .cs-floor {
        position: relative; display: flex; gap: 40px; align-items: center; justify-content: center;
        padding: 30px 40px; width: 100%;
        background: transparent;
        border: none;
        box-shadow: none;
      }
      .cs-floor::before, .cs-floor::after {
        display: none;
      }

      /* Tank Zone */
      .cs-tank-zone {
        position: relative; display: flex; flex-direction: column; align-items: center;
        filter: drop-shadow(0 10px 20px rgba(0,0,0,0.5)); z-index: 10;
      }

      /* Bệ Phóng — ẨN ĐI vì không cần nữa */
      .cs-tank-portal { display: none; }
      .pt-out, .pt-gear, .pt-in, .pt-core { display: none; }
      .cs-tank-glow { display: none; }
      .cs-tank-plate {
        display: flex; align-items: center; gap: 8px; margin-bottom: -15px; z-index: 12;
        background: rgba(0,20,50,0.9); border: 2px solid #00d2ff;
        border-radius: 20px; padding: 6px 18px; box-shadow: 0 0 15px rgba(0,210,255,0.6);
      }
      .cs-tp-lvl { color: #feca57; font-weight: 900; font-size: 14px; }
      .cs-tp-name { color: #fff; font-weight: 800; font-size: 16px; }
      .cs-tp-btn {
        background: #1dd1a1; color: #fff; border: 1.5px solid #fff;
        padding: 3px 12px; border-radius: 12px; font-size: 11px; font-weight: 800;
        cursor: pointer; box-shadow: 0 2px 0 #10ac84; transition: transform 0.1s;
      }
      .cs-tp-btn:hover { transform: scale(1.1); }
      .lobby-tank-img {
        width: 220px; height: auto; position: relative; z-index: 11;
        margin-bottom: 10px;
        filter: drop-shadow(0 8px 16px rgba(0,0,0,0.6));
        transition: transform 0.3s ease;
      }
      .lobby-tank-img:hover { transform: scale(1.05); }

      /* Mode Zone */
      .cs-mode-zone {
        display: flex; flex-direction: column; gap: 15px;
        z-index: 20;
      }
      .cs-mz-row { display: flex; gap: 15px; }
      .cs-mc {
        width: 190px; height: 110px; border-radius: 16px;
        border: 2px solid rgba(0,168,255,0.5); cursor: pointer; transition: all 0.2s;
        position: relative; overflow: hidden;
        box-shadow: 0 10px 20px rgba(0,0,0,0.5), inset 0 0 30px rgba(0,168,255,0.2);
        background: #000;
      }
      .cs-mc:hover { transform: translateY(-10px) scale(1.05); border-color: #feca57; box-shadow: 0 25px 30px rgba(0,0,0,0.7), 0 0 25px rgba(254,202,87,0.5); }
      .cs-mc.selected { border-color: #feca57; box-shadow: 0 0 35px rgba(254,202,87,0.7); }
      
      .cs-mc-bg { position: absolute; inset: 0; background-size: cover; background-position: center; filter: grayscale(30%); transition: all 0.3s; }
      .cs-mc:hover .cs-mc-bg { filter: grayscale(0%) scale(1.1); }
      .cs-mc-overlay { position: absolute; inset: 0; mix-blend-mode: color; opacity: 0.8; }
      .cs-mc-overlay.cs-blue { background: #007bb5; }
      .cs-mc-overlay.cs-red { background: #c62828; }
      .cs-mc-overlay.cs-navy { background: #283593; }
      .cs-mc-overlay.cs-brown { background: #4e342e; }

      .cs-mc-text {
        position: absolute; bottom: 10px; left: 12px; color: #fff; z-index: 10;
        font-size: 13px; font-weight: 800; text-shadow: 0 3px 5px #000, 0 0 5px #000; line-height: 1.3;
      }
      .cs-mc-text .highlight { font-size: 18px; letter-spacing: 1px; color: #fff; }
      
      .cs-mc[data-mode="team"], .cs-mc[data-mode="territory"] { height: 65px; }

      .cs-pill-row { display: flex; gap: 15px; justify-content: center; margin-top: 15px; }
      .cs-pill {
        padding: 8px 24px; border-radius: 20px; font-size: 13px; font-weight: 800;
        cursor: pointer; border: 2px solid rgba(0,168,255,0.4); transition: all 0.15s;
        color: #fff; background: rgba(0,20,50,0.8); box-shadow: 0 5px 15px rgba(0,0,0,0.6);
      }
      .cs-pill:hover { transform: translateY(-5px) scale(1.05); border-color: #feca57; background: #000; }
      .cs-pill.bg-orange { background: linear-gradient(180deg, #f39c12, #d68910); border-color: #feca57; text-shadow: 0 1px 2px #000; }

      /* Mode Cards Panel */
      .mode-panel { display: flex; flex-direction: column; gap: 10px; }
      .mode-card-row { display: flex; gap: 10px; }
      .mode-card {
        width: 200px; height: 120px; border-radius: 12px; overflow: hidden;
        position: relative; cursor: pointer; transition: all 0.2s;
        border: 3px solid rgba(255,255,255,0.3);
        box-shadow: 0 8px 20px rgba(0,0,0,0.5);
      }
      .mode-card:hover { transform: translateY(-5px) scale(1.03); border-color: #feca57; box-shadow: 0 12px 30px rgba(254,202,87,0.3); }
      .mode-card.selected { border-color: #feca57; box-shadow: 0 0 20px rgba(254,202,87,0.4); }
      
      .pvp-card { background: linear-gradient(135deg, #1a237e, #283593); }
      .pvp-card .mc-visual {
        position: absolute; inset: 0;
        background: linear-gradient(135deg, rgba(244,67,54,0.3), rgba(33,33,150,0.5));
      }
      .pve-card { background: linear-gradient(135deg, #4a0000, #7f1d1d); }
      .pve-card .mc-visual {
        position: absolute; inset: 0;
        background: linear-gradient(135deg, rgba(255,87,34,0.3), rgba(100,0,0,0.5));
      }
      .mc-label {
        position: absolute; bottom: 10px; left: 12px;
        color: #fff; font-size: 13px; font-weight: 700;
        text-shadow: 0 2px 4px rgba(0,0,0,0.8); line-height: 1.3;
      }
      .mc-label strong { font-size: 16px; letter-spacing: 1px; }

      .sub-modes { }
      .mode-card-sm {
        flex: 1; height: 50px; border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
        border: 2px solid rgba(255,255,255,0.2);
      }
      .league-card { background: linear-gradient(135deg, #0d47a1, #1565c0); }
      .territory-card { background: linear-gradient(135deg, #4e342e, #6d4c41); }
      .mode-card-sm:hover { border-color: #feca57; transform: translateY(-2px); }
      .mc-sm-label { color: #fff; font-size: 12px; font-weight: 800; letter-spacing: 0.5px; }

      /* ═══ BOTTOM LEFT: Chat Mới ═══ */
      .bottom-left-panel {
        position: absolute; bottom: 0; left: 0; width: 420px; z-index: 100;
      }

      .glass-chat {
        background: linear-gradient(135deg, rgba(16,36,66,0.9), rgba(6,12,25,0.95));
        border-top: 3px solid #00a8ff; border-right: 3px solid #00a8ff;
        border-top-right-radius: 30px; height: 200px;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: 5px -5px 25px rgba(0,168,255,0.2);
        backdrop-filter: blur(10px);
      }
      .chat-tabs {
        display: flex; background: rgba(0,0,0,0.4); border-bottom: 2px solid #1e375a;
        padding-left: 10px;
      }
      .chat-tab {
        padding: 6px 15px; color: #8ca0b4; font-size: 11px; font-weight: 800;
        cursor: pointer; position: relative; transition: all 0.2s;
        text-transform: uppercase; letter-spacing: 0.5px;
      }
      .chat-tab.active { color: #feca57; background: rgba(254,202,87,0.1); }
      .chat-tab.active::after {
        content: ''; position: absolute; bottom: -2px; left: 0; right: 0;
        height: 2px; background: #feca57; box-shadow: 0 -2px 5px #feca57;
      }
      .chat-tab:hover:not(.active) { color: #fff; background: rgba(255,255,255,0.05); }

      .chat-messages {
        flex: 1; padding: 10px; overflow-y: auto; font-size: 12px; color: #c8d6e5;
      }
      .chat-messages p { margin: 0 0 5px; line-height: 1.5; font-family: 'Segoe UI', Tahoma, sans-serif; }
      .chat-sys { color: #feca57; font-weight: 800; }
      .chat-loa { color: #ff9f43; font-weight: 800; background: rgba(255,159,67,0.1); padding: 0 2px;}
      .chat-world { color: #00d2ff; font-weight: 700; }
      
      .chat-input-row {
        display: flex; border-top: 1px solid #1e375a; align-items: center;
        background: rgba(0,20,50,0.6); padding: 4px 8px;
      }
      .chat-channel-tag {
        color: #00d2ff; font-size: 11px; font-weight: 800; white-space: nowrap;
        background: rgba(0,210,255,0.1); padding: 4px 8px; border-radius: 4px;
        border: 1px solid rgba(0,210,255,0.3); margin-right: 6px;
      }
      .chat-input {
        flex: 1; background: transparent; border: none; color: #fff;
        padding: 6px 8px; font-size: 12px; outline: none; font-weight: 600;
      }
      .chat-input::placeholder { color: #4a6a8a; }
      .chat-emoji-btn {
        background: transparent; border: none; font-size: 16px; cursor: pointer; padding: 0 8px;
        filter: grayscale(1); transition: filter 0.2s;
      }
      .chat-emoji-btn:hover { filter: grayscale(0); }
      .chat-send-btn {
        background: linear-gradient(135deg, #feca57, #ff9f43); color: #5a3e00;
        font-weight: 900; font-size: 11px; border: 1px solid #fff; border-radius: 6px;
        padding: 6px 15px; cursor: pointer; text-transform: uppercase;
        box-shadow: 0 2px 5px rgba(0,0,0,0.5); transition: transform 0.1s;
      }
      .chat-send-btn:hover { filter: brightness(1.1); transform: translateY(-1px); }

      /* ═══ BOTTOM CENTER: Action Pills ═══ */
      .bottom-center-actions {
        position: absolute; bottom: 70px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 10px; z-index: 100;
      }
      .action-pill {
        display: flex; align-items: center; gap: 6px;
        padding: 8px 20px; border-radius: 25px;
        font-size: 13px; font-weight: 800; cursor: pointer;
        border: 2px solid rgba(255,255,255,0.3); transition: all 0.15s;
        color: #fff;
      }
      .pvp-pill { background: linear-gradient(135deg, #e74c3c, #c0392b); border-color: #ff6b6b; }
      .guild-pill { background: linear-gradient(135deg, #27ae60, #2ecc71); border-color: #6bff6b; }
      .shop-pill-btn { background: linear-gradient(135deg, #f39c12, #d68910); border-color: #feca57; }
      .action-pill:hover { transform: translateY(-3px) scale(1.05); box-shadow: 0 6px 15px rgba(0,0,0,0.4); }
      .pill-icon { font-size: 16px; }

      /* ═══ BOTTOM RIBBON MENU ═══ */
      .bottom-ribbon-menu {
        position: absolute; bottom: 0; right: 0;
        display: flex; align-items: flex-end; z-index: 100;
      }
      .ribbon-bar {
        display: flex; align-items: flex-end; gap: 4px;
        background: linear-gradient(180deg, rgba(8,20,40,0.98), rgba(2,6,15,1));
        padding: 8px 30px 8px 40px; border-top-left-radius: 50px;
        border-top: 3px solid #00a8ff; border-left: 3px solid #00a8ff;
        box-shadow: -5px -5px 25px rgba(0,168,255,0.3);
      }
      .ribbon-btn {
        display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
        width: 75px; height: 85px; padding-bottom: 8px; cursor: pointer; transition: all 0.2s;
        border-radius: 12px; margin: 0 4px;
      }
      .ribbon-btn:hover { background: rgba(0,168,255,0.1); transform: translateY(-8px); }
      .ribbon-btn .r-icon {
        width: 50px; height: 50px; border-radius: 50%;
        background: radial-gradient(circle at 30% 30%, #3498db, #1d406b); border: 2px solid #00d2ff;
        display: flex; align-items: center; justify-content: center; font-size: 24px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.8), inset 0 0 10px rgba(0,210,255,0.5); margin-bottom: 8px;
        transition: all 0.2s;
      }
      .ribbon-btn:hover .r-icon { border-color: #feca57; box-shadow: 0 5px 20px rgba(254,202,87,0.7), inset 0 0 15px rgba(254,202,87,0.5); }
      .ribbon-btn span { color: #fff; font-size: 11px; font-weight: 800; text-shadow: 0 2px 4px #000; letter-spacing: 0.5px; }

      .sys-btn {
        display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
        width: 55px; height: 65px; padding-bottom: 5px; cursor: pointer; margin-left: 10px; opacity: 0.8;
      }
      .sys-btn:hover { opacity: 1; transform: translateY(-4px); }
      .sys-btn .r-icon { font-size: 24px; margin-bottom: 4px; }
      .sys-btn small { color: #8ca0b4; font-size: 10px; font-weight: 800; }

      /* ═══ PLAYER STATS MINI ═══ */
      .player-stats-mini {
        position: absolute; bottom: 195px; left: 12px;
        display: flex; gap: 10px; z-index: 100;
        color: #6a7a8a; font-size: 10px; font-weight: 600;
      }

      /* ═══ NÚT XUẤT KÍCH ═══ */
      .btn-xuatkich {
        position: absolute; right: 50px; bottom: 120px;
        width: 130px; height: 130px; border-radius: 50%;
        background: radial-gradient(circle at top left, #ff5252, #b71c1c);
        border: 4px solid #ff8a80;
        cursor: pointer; z-index: 200; outline: none;
        box-shadow: 0 10px 20px rgba(0,0,0,0.5), inset 0 5px 15px rgba(255,138,128,0.5), 0 0 30px rgba(255,82,82,0.6);
        transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      }
      .btn-xuatkich:hover { transform: scale(1.1) translateY(-5px); box-shadow: 0 15px 25px rgba(0,0,0,0.6), 0 0 50px rgba(255,82,82,0.8); }
      .btn-xuatkich:active { transform: scale(0.95); box-shadow: 0 5px 10px rgba(0,0,0,0.5), 0 0 20px rgba(255,82,82,0.4); }
      .xk-inner { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
      .xk-text { color: white; font-size: 26px; font-weight: 900; line-height: 1.1; text-shadow: 2px 2px 4px rgba(0,0,0,0.7); text-align: center; z-index: 2; font-style: italic; }
      .xk-glow {
        position: absolute; inset: -15px; border-radius: 50%;
        background: radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 60%);
        animation: pulseXK 2s infinite alternate; z-index: 1; pointer-events: none;
      }
      @keyframes pulseXK { 0%{ transform: scale(0.8); opacity: 0.5; } 100%{ transform: scale(1.2); opacity: 1; } }

      /* ═══ SCROLLBAR ═══ */
      .chat-messages::-webkit-scrollbar { width: 4px; }
      .chat-messages::-webkit-scrollbar-track { background: transparent; }
      .chat-messages::-webkit-scrollbar-thumb { background: #2a3a50; border-radius: 2px; }
    `;
    document.head.appendChild(style);
  }

  private bindEvents() {
    const btnStart = this.container.querySelector("#btn-start") as HTMLButtonElement;
    const btnChangeTank = this.container.querySelector("#nav-right") as HTMLButtonElement;

    // Chế độ chơi (Mode selection 3D)
    const modeCards = this.container.querySelectorAll(".cs-mc");
    let selectedMode = "team"; // Ưu tiên Đấu Đội làm mặc định
    
    // Đánh dấu UI mặc định ở thẻ "Đấu Đội"
    modeCards.forEach(card => {
      if (card.getAttribute("data-mode") === "team") card.classList.add("selected");
      else card.classList.remove("selected");
    });

    modeCards.forEach(card => {
      card.addEventListener("click", () => {
        selectedMode = card.getAttribute("data-mode") || "team";
        modeCards.forEach(c => c.classList.remove("selected"));
        if (card.classList.contains("cs-mc")) card.classList.add("selected");
      });
    });

    // Shop button (cả pill 3D và menu dưới)


    // Shop button (cả pill 3D và menu dưới)
    const shopBtns = this.container.querySelectorAll("#mb-shop, #mb-shop-3d");
    shopBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const onBuyHandler = async (itemId: string, action: string, quantity: number = 1) => {
          if (action === "buy") {
            try {
              const res = await fetch(`http://localhost:2567/api/shop/buy`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  username: this.userData?.username,
                  itemId: itemId,
                  currencyType: "xu", // Mặc định mua bằng xu trong prototype này
                  quantity: quantity
                })
              });
              const data = await res.json();
              if (data.success) {
                alert(`✅ ${data.message}`);
                if (this.userData) {
                  this.userData = { ...this.userData, ...data.updatedUser };
                  
                  // Update top bar in lobby
                  const stats = this.container.querySelectorAll(".top-bar .stat-item .val");
                  if (stats.length >= 3) {
                     stats[0].textContent = this.userData?.coins?.toLocaleString() || "0";
                     stats[1].textContent = this.userData?.silver?.toLocaleString() || "0";
                     stats[2].textContent = this.userData?.diamonds?.toLocaleString() || "0";
                  }
                }
                // Mở lại shop với callback gốc để cập nhật số dư hiển thị
                UIModals.get().openShop(this.userData, onBuyHandler);
              } else {
                alert(`❌ Lỗi: ${data.error}`);
              }
            } catch (err) {
              console.error(err);
              alert("Lỗi kết nối tới server Shop!");
            }
          }
        };

        UIModals.get().openShop(this.userData, onBuyHandler);
      });
    });

    // Forge button  
    const forgeBtns = this.container.querySelectorAll(".menu-forge-btn");
    forgeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        UIModals.get().openForge(this.userData);
      });
    });

    // Quick icon buttons
    this.container.querySelectorAll(".qi-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action");
        alert(`Tính năng "${action}" đang phát triển!`);
      });
    });

    // Menu bar buttons (placeholder)
    ["mb-quest"].forEach(id => {
      this.container.querySelector(`#${id}`)?.addEventListener("click", () => {
        alert("Tính năng đang phát triển!");
      });
    });

    // Mở túi đồ (Inventory) từ Lobby Menu
    this.container.querySelector("#mb-bag")?.addEventListener("click", () => {
      UIModals.get().openInventory(this.userData);
    });

    // Nút TANK — Mở Kho Tank
    this.container.querySelector("#mb-tank")?.addEventListener("click", () => {
      UIModals.get().openTankGarage(this.userData, (tankId) => {
        // Mở rộng danh sách về toàn bộ tank
        if (this.availableTanks.length < TANK_LIST.length) {
          this.availableTanks = [...TANK_LIST];
        }
        const idx = this.availableTanks.findIndex(t => t.id === tankId);
        if (idx >= 0) this.selectedTankIndex = idx;

        const nameEl = this.container.querySelector(".cs-tp-name");
        if (nameEl && this.availableTanks[this.selectedTankIndex]) {
          nameEl.textContent = this.availableTanks[this.selectedTankIndex].name;
        }
        
        const imgEl = this.container.querySelector("#lobby-tank-img") as HTMLImageElement;
        if (imgEl && this.availableTanks[this.selectedTankIndex]) {
           const curT = this.availableTanks[this.selectedTankIndex];
           imgEl.src = curT.id === "kurumi" ? "/assets/Kurumi.png" : "/assets/BlackPantherbg.png";
        }
        this.drawMainTank();
        // Re-draw sau khi modal đóng hoàn toàn
        setTimeout(() => this.drawMainTank(), 100);
      });
    });

    // Thay tank nhanh bằng nút Đổi
    btnChangeTank?.addEventListener("click", () => {
      this.selectedTankIndex = (this.selectedTankIndex + 1) % this.availableTanks.length;
      const nameEl = this.container.querySelector(".cs-tp-name");
      if (nameEl && this.availableTanks[this.selectedTankIndex]) {
        nameEl.textContent = this.availableTanks[this.selectedTankIndex].name;
      }

      const imgEl = this.container.querySelector("#lobby-tank-img") as HTMLImageElement;
      if (imgEl && this.availableTanks[this.selectedTankIndex]) {
         const curT = this.availableTanks[this.selectedTankIndex];
         imgEl.src = curT.id === "kurumi" ? "/assets/Kurumi.png" : "/assets/BlackPantherbg.png";
      }
      this.drawMainTank();
    });

    // XUẤT KÍCH
    if (btnStart) {
      btnStart.addEventListener("click", () => {
        const pName = this.userData?.displayName || "Chiến Binh";
        const tankId = this.availableTanks[this.selectedTankIndex]?.id || "blackpanther";

        if (!this.onStart) {
          alert("Đang tải... Thử lại!");
          return;
        }

        // TẠO GIAO DIỆN GHÉP TRẬN (MATCHMAKING)
        this.showMatchmakingUI(pName, tankId, selectedMode);
      });
    }
  }

  private showMatchmakingUI(pName: string, tankId: string, selectedMode: string) {
    const overlay = document.createElement("div");
    overlay.className = "matchmaking-overlay";
    overlay.innerHTML = `
      <div class="matchmaking-box">
        <h2 class="mm-title" id="mm-title">ĐANG TÌM KIẾM ĐỐI THỦ...</h2>
        <div class="mm-timer" id="mm-timer">00:00</div>
        
        <div class="mm-teams" id="mm-teams" style="display:none;">
          <div class="mm-team blue-team">
            <h3>ĐỘI XANH</h3>
            <div class="mm-slots" id="mm-blue-slots"></div>
          </div>
          <div class="mm-vs">VS</div>
          <div class="mm-team red-team">
            <h3>ĐỘI ĐỎ</h3>
            <div class="mm-slots" id="mm-red-slots"></div>
          </div>
        </div>

        <div class="mm-footer">
          <button class="mm-cancel-btn" id="mm-cancel">HỦY TÌM</button>
        </div>
      </div>
    `;
    this.container.appendChild(overlay);

    // CSS
    if (!document.getElementById("mm-styles")) {
      const style = document.createElement("style");
      style.id = "mm-styles";
      style.textContent = `
        .matchmaking-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 2000;
          display: flex; align-items: center; justify-content: center; backdrop-filter: blur(8px);
        }
        .matchmaking-box {
          background: linear-gradient(180deg, #0f1626, #02040a);
          border: 2px solid #1a365d; border-radius: 12px; width: 700px; max-width: 90%;
          padding: 30px; text-align: center; box-shadow: 0 0 50px rgba(0,168,255,0.2);
        }
        .mm-title { color: #00d2ff; font-size: 24px; font-weight: 900; margin-bottom: 10px; animation: pulse 1.5s infinite alternate; }
        @keyframes pulse { 0% { opacity: 0.6; transform: scale(0.98); } 100% { opacity: 1; transform: scale(1.02); } }
        .mm-timer { color: #fff; font-size: 36px; font-weight: bold; font-family: monospace; text-shadow: 0 0 10px rgba(255,255,255,0.5); }
        .mm-teams { display: flex; justify-content: space-between; align-items: stretch; margin-top: 30px; }
        .mm-team { width: 42%; }
        .mm-team h3 { margin-bottom: 15px; font-size: 18px; font-weight: 900; border-bottom: 2px solid; padding-bottom: 5px; }
        .blue-team h3 { color: #4fc3f7; border-color: #0277bd; }
        .red-team h3 { color: #ff5252; border-color: #c62828; }
        .mm-slots { display: flex; flex-direction: column; gap: 8px; }
        .mm-slot { 
          background: rgba(255,255,255,0.05); border: 2px solid rgba(255,255,255,0.1); 
          border-radius: 6px; padding: 10px; display: flex; align-items: center; gap: 10px;
          transition: 0.3s;
        }
        .mm-slot.filled { background: rgba(50,50,80,0.4); border-color: rgba(255,255,255,0.3); box-shadow: inset 0 0 10px rgba(255,255,255,0.1); }
        .mm-slot.is-me { border-color: #ffd700; background: rgba(255,215,0,0.15); box-shadow: inset 0 0 15px rgba(255,215,0,0.3); }
        .mm-slot-avatar { width: 30px; height: 30px; background: #333; border-radius: 4px; border: 1px solid #555; }
        .mm-slot.filled .mm-slot-avatar { background: #00d2ff; }
        .mm-slot.is-me .mm-slot-avatar { background: #ffd700; }
        .mm-slot-name { color: #ccc; font-size: 14px; font-weight: 600; flex: 1; text-align: left; }
        .mm-vs { font-size: 42px; font-weight: 900; color: #ffcc00; text-shadow: 0 0 20px #ff0000; font-style: italic; display: flex; align-items: center; }
        .mm-footer { margin-top: 30px; }
        .mm-cancel-btn { 
          background: transparent; border: 2px solid #ff5252; color: #ff5252; 
          padding: 10px 30px; font-size: 16px; font-weight: bold; border-radius: 8px; cursor: pointer; transition: 0.2s;
        }
        .mm-cancel-btn:hover { background: #ff5252; color: #fff; box-shadow: 0 0 20px rgba(255,82,82,0.6); }
      `;
      document.head.appendChild(style);
    }

    let seconds = 0;
    const timerEl = overlay.querySelector("#mm-timer") as HTMLElement;
    const titleEl = overlay.querySelector("#mm-title") as HTMLElement;
    const teamsEl = overlay.querySelector("#mm-teams") as HTMLElement;
    const blueSlots = overlay.querySelector("#mm-blue-slots")!;
    const redSlots = overlay.querySelector("#mm-red-slots")!;
    const cancelBtn = overlay.querySelector("#mm-cancel") as HTMLButtonElement;

    // Simulate Fake Names
    const fakeNames = ["ShadowNinja", "HunterX", "GauPro", "MasterRiven", "DarkKnight", "LeoMessi", "TigerBoss", "DragonSlayer", "NoobMaster69"];
    const shuffle = (arr: any[]) => arr.sort(() => 0.5 - Math.random());
    const matchNames = shuffle([...fakeNames]).slice(0, 9);
    
    // Khởi tạo các ô trống cho 2 đội
    for(let i=0; i<5; i++) blueSlots.innerHTML += `<div class="mm-slot"><div class="mm-slot-avatar"></div><div class="mm-slot-name">Đang chờ...</div></div>`;
    for(let i=0; i<5; i++) redSlots.innerHTML += `<div class="mm-slot"><div class="mm-slot-avatar"></div><div class="mm-slot-name">Đang chờ...</div></div>`;

    // Loop tìm trận
    let interval = setInterval(() => {
      seconds++;
      timerEl.textContent = `00:0${seconds}`;
      
      // Giả lập: Sau 2 giây thì tìm thấy đối thủ
      if (seconds === 2) {
        clearInterval(interval);
        titleEl.textContent = "TRẬN ĐẤU ĐÃ SẴN SÀNG!";
        titleEl.style.color = "#ffcc00";
        titleEl.style.animation = "none";
        timerEl.style.display = "none";
        teamsEl.style.display = "flex";
        cancelBtn.style.display = "none";

        // Logic Lấp đầy lần lượt người chơi vào 2 bên
        let filled = 0;
        const fillInterval = setInterval(() => {
          if (filled >= 10) {
            clearInterval(fillInterval);
            titleEl.textContent = "CHUẨN BỊ XUẤT KÍCH: 3";
            setTimeout(() => titleEl.textContent = "CHUẨN BỊ XUẤT KÍCH: 2", 1000);
            setTimeout(() => titleEl.textContent = "CHUẨN BỊ XUẤT KÍCH: 1", 2000);
            setTimeout(() => {
              overlay.remove();
              if (this.onStart) this.onStart(pName, tankId, selectedMode);
            }, 3000);
            return;
          }

          // Xếp người luân phiên (Local Player luôn mặc định ở Slot đầu của Blue Team)
          const isBlue = filled % 2 === 0;
          const slotIdx = Math.floor(filled / 2);
          const container = isBlue ? blueSlots : redSlots;
          const slot = container.children[slotIdx] as HTMLElement;

          slot.classList.add("filled");
          const nameEl = slot.querySelector(".mm-slot-name") as HTMLElement;
          if (isBlue && slotIdx === 0) {
            slot.classList.add("is-me");
            nameEl.textContent = pName + " (Bạn)";
            nameEl.style.color = "#ffd700";
            (slot.querySelector(".mm-slot-avatar") as HTMLElement).style.background = "#ffcc00";
          } else {
            nameEl.textContent = matchNames.pop() || "ChienBinhVoDanh";
            nameEl.style.color = "#fff";
            (slot.querySelector(".mm-slot-avatar") as HTMLElement).style.background = isBlue ? "#4fc3f7" : "#ff5252";
          }
          filled++;
        }, 150); // Tốc độ join vào phòng (150ms / người) cực nhanh để tạo cảm giác đông vui
      }
    }, 1000);

    cancelBtn.addEventListener("click", () => {
      clearInterval(interval);
      overlay.remove();
    });
  }

  private drawMainTank() {
    const canvas = this.container.querySelector("#lobby-tank-canvas") as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const tank = this.availableTanks[this.selectedTankIndex];
    if (!tank) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const time = Date.now() / 1000;

    ctx.save();
    ctx.translate(cx, cy);

    if (tank.id === "blackpanther") {
      const bpBody = (window as any).bpBodyImg || new Image();
      const bpTurret = (window as any).bpTurretImg || new Image();

      if (!bpBody.src) { bpBody.src = "/assets/bp_body.png"; (window as any).bpBodyImg = bpBody; }
      if (!bpTurret.src) { bpTurret.src = "/assets/bp_turret.png"; (window as any).bpTurretImg = bpTurret; }

      if (bpBody.complete && bpTurret.complete && bpBody.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = "#00a8ff"; ctx.shadowBlur = 25;
        // Phần mũi nhọn dài là đầu xe, lật 180 độ so với góc Top-Right để chĩa xuống Bottom-Left
        ctx.rotate(Math.PI * 0.25);
        const floatY = Math.sin(time * 2.5) * 6;
        ctx.translate(0, floatY);
        ctx.save(); ctx.scale(1.4, 1.4);
        ctx.drawImage(bpBody, -50, -55, 100, 110);
        ctx.restore();
        ctx.save(); ctx.rotate(Math.sin(time) * 0.15); ctx.scale(1.4, 1.4);
        ctx.drawImage(bpTurret, -25, -25, 50, 55);
        ctx.restore();
        ctx.restore();
      } else {
        // Placeholder while loading
        ctx.fillStyle = "#1a1a3e";
        ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#666"; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Loading...", 0, 5);
      }
    } else if (tank.id === "kurumi") {
      const kuBody = (window as any).kuBodyImg || new Image();
      const kuTurret = (window as any).kuTurretImg || new Image();

      if (!kuBody.src) { kuBody.src = "/assets/Kurumi_body.png"; (window as any).kuBodyImg = kuBody; }
      if (!kuTurret.src) { kuTurret.src = "/assets/Kurumi_turret.png"; (window as any).kuTurretImg = kuTurret; }

      if (kuBody.complete && kuTurret.complete && kuBody.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = "#ff3300"; ctx.shadowBlur = 25;
        // Phần mũi nhọn dài là đầu xe, lật 180 độ
        ctx.rotate(Math.PI * 0.25);
        const floatY = Math.sin(time * 2.5) * 6;
        ctx.translate(0, floatY);
        ctx.save(); ctx.scale(0.6, 0.6);
        ctx.drawImage(kuBody, -kuBody.width/2, -kuBody.height/2);
        ctx.restore();
        ctx.save(); ctx.rotate(Math.sin(time) * 0.15); ctx.scale(0.6, 0.6);
        ctx.drawImage(kuTurret, -kuTurret.width/2, -kuTurret.height/2);
        ctx.restore();
        ctx.restore();
      } else {
        // Placeholder while loading
        ctx.fillStyle = "#550000";
        ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Loading...", 0, 5);
      }
    } else {
      ctx.fillStyle = tank.bodyColor || "#4a90d9";
      ctx.fillRect(-30, -25, 60, 50);
      ctx.fillStyle = tank.turretColor || "#6ab0ff";
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(10, -3, 30, 6);
    }
    ctx.restore();

    // Animation loop — chỉ khởi tạo 1 lần
    if (!(this as any)._animStarted) {
      (this as any)._animStarted = true;
      const animLoop = () => {
        if (!document.getElementById("lobby-tank-canvas")) return;
        this.drawMainTank();
        (this as any)._animId = requestAnimationFrame(animLoop);
      };
      (this as any)._animId = requestAnimationFrame(animLoop);
    }
  }

  waitForStart(): Promise<{ name: string; tankType: string; gameMode: string }> {
    return new Promise((resolve) => {
      this.onStart = (name: string, tankType: string, gameMode: string) => {
        if ((this as any)._animId) cancelAnimationFrame((this as any)._animId);

        this.container.style.opacity = "0";
        this.container.style.transition = "opacity 0.4s ease";
        setTimeout(() => {
          this.container.remove();
          resolve({ name, tankType, gameMode });
        }, 400);
      };
    });
  }

  private fmt(num: number): string {
    return num.toLocaleString("en-US");
  }
}
