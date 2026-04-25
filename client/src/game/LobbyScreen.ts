import { TANK_LIST, TankDefinition } from "./TankDefinitions";
import { UserData } from "./AuthScreen";
import { UIModals } from "./UIModals";
import { soundManager } from "./SoundManager";

/**
 * LobbyScreen — Sảnh chờ "CĂN CỨ" giống hệt BangBang gốc
 * Layout: TopBar + Center Stage (Isometric) + Bottom Menu + Chat
 */
export class LobbyScreen {
  private container: HTMLDivElement;
  private selectedTankIndex: number = 0;
  private availableTanks: TankDefinition[] = [];
  private userData: UserData | null;
  private network: any;
  
  private onStart: ((name: string, tankType: string, gameMode: string) => void) | null = null;

  constructor(userData?: UserData | null, networkManager?: any) {
    this.userData = userData || null;
    this.network = networkManager;
    this.availableTanks = TANK_LIST.filter(t => t.id === "blackpanther");
    if (this.availableTanks.length === 0) this.availableTanks = TANK_LIST;

    // Đọc tank đã lưu từ localStorage
    const savedTankId = localStorage.getItem("bbtt_selected_tank");
    if (savedTankId) {
      // Mở rộng danh sách nếu tank đã lưu không có trong danh sách hiện tại
      if (!this.availableTanks.find(t => t.id === savedTankId)) {
        this.availableTanks = [...TANK_LIST];
      }
      const idx = this.availableTanks.findIndex(t => t.id === savedTankId);
      if (idx >= 0) this.selectedTankIndex = idx;
    }
    
    this.container = document.createElement("div");
    this.container.id = "lobby-screen";
    this.container.innerHTML = this.buildHTML();
    this.applyStyles();
    document.body.appendChild(this.container);
    this.bindEvents();
    this.drawMainTank();
    
    // Khởi tạo Network Global Lobby
    if (this.network) {
      this.initNetwork();
    }

    // Phát nhạc sảnh chờ
    soundManager.playBgm('/assets/netzone_music/audio/nhacsanhcho.mp3');
  }

  private async initNetwork() {
    try {
      const room = await this.network.joinGlobalLobby(this.userData?.displayName || "Chiến Binh");
      
      const msgsContainer = this.container.querySelector("#lobby-chat-msgs");
      
      room.onMessage("chat", (data: any) => {
        if (!msgsContainer) return;
        
        // Loại bỏ các tin nhắn mẫu đầu tiên nếu muốn
        if (msgsContainer.children.length === 4 && msgsContainer.querySelector(".chat-sys")) {
           // Giữ lại hoặc để nguyên
        }

        const p = document.createElement("p");
        // Kiểm tra xem là local hay người khác để tô màu khác biệt chút
        const senderColor = (data.sender === (this.userData?.displayName || "Chiến Binh")) ? "#64b5f6" : "#66bb6a";
        p.innerHTML = `<i class="chat-ico i-world">🌐</i><span class="chat-world" style="color:${senderColor}">[Sảnh] ${data.sender}:</span> ${this.escapeHtml(data.text)}`;
        
        msgsContainer.appendChild(p);
        msgsContainer.scrollTop = msgsContainer.scrollHeight;
        
        // Giữ lại tối đa 30 dòng
        while (msgsContainer.children.length > 30) {
          msgsContainer.removeChild(msgsContainer.firstChild!);
        }
      });
      
      // Xử lý gửi tin nhắn
      const inputEl = this.container.querySelector(".bb-chat-input-wrapper input") as HTMLInputElement;
      const btnEl = this.container.querySelector(".bb-chat-enter");
      
      const sendMsg = () => {
        const text = inputEl.value.trim();
        if (text) {
          room.send("chat", { sender: this.userData?.displayName || "Chiến Binh", text });
          inputEl.value = "";
        }
      };

      inputEl?.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMsg(); });
      btnEl?.addEventListener("click", sendMsg);
      
    } catch(e) {
      console.error("Lobby network fail", e);
    }
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
        <div class="sys-dock-left">
          <div class="sdl-item"><div class="sdl-img">📜</div><span class="sdl-txt">K.YẾU</span></div>
          <div class="sdl-item"><div class="sdl-img">💎</div><span class="sdl-txt">VIP</span></div>
          <div class="sdl-item"><div class="sdl-img">🌠</div><span class="sdl-txt">H.Đ NGÀY</span></div>
          <div class="sdl-item">
            <div class="sdl-badge">5</div>
            <div class="sdl-img">🎡</div>
            <span class="sdl-txt vq">VÒNG QUAY<br/>BÍ ẨN</span>
          </div>
        </div>

        <!-- DOCK PHẢI (RIGHT SIDEBAR) -->
        <div class="sys-dock-right">
          <div class="sdl-item"><div class="sdl-img">⚙️</div><span class="sdl-txt">ĐỔI</span></div>
          <div class="sdl-item"><div class="sdl-img">🐝</div><span class="sdl-txt">VUI ĐẠI<br/>CHIẾN</span></div>
          <div class="sdl-item"><div class="sdl-img">🎪</div><span class="sdl-txt">TR.TÂM<br/>HUB</span></div>
          <div class="sdl-item">
            <div class="sdl-badge tick"></div>
            <div class="sdl-img">📋</div>
            <span class="sdl-txt">TIN TỨC</span>
          </div>
          <div class="sdl-item"><div class="sdl-img">📝</div><span class="sdl-txt">SỔ TAY<br/>HL</span></div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- TOP HUD -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="top-hud">
          <!-- LEFT: Hiển thị Thể Lực, EXP, Level, Lực Chiến chuẩn gốc -->
          <!-- LEFT: Hiển thị Thể Lực, EXP, Level, chuẩn gốc -->
          <div class="sys-player-plate">
            <div class="spp-avatar">
              <span class="spp-vip">Ve</span>
              <div class="spp-avatar-letter">${displayName.charAt(0).toUpperCase()}</div>
            </div>
            <div class="spp-info">
              <div class="spp-row-name">
                <span class="spp-level-star">${level}</span>
                <span class="spp-pname">${displayName}</span>
              </div>
              <div class="spp-row-bar">
                <span class="spp-label gold">EXP</span>
                <div class="spp-bar-container">
                  <div class="spp-bar-text">${exp}/${level * 100} (${Math.floor((exp/(level*100))*100)}%)</div>
                  <div class="spp-bar-track"><div class="spp-bar-fill exp fill-orange" style="width:${Math.min(100, (exp / (level * 100)) * 100)}%"></div></div>
                </div>
                <button class="spp-btn-plus orange">+</button>
              </div>
              <div class="spp-row-bar">
                <span class="spp-label green">TH.LỰC</span>
                <div class="spp-bar-container">
                  <div class="spp-bar-text">${energy}/260 (${Math.floor((energy/260)*100)}%)</div>
                  <div class="spp-bar-track"><div class="spp-bar-fill nrg fill-green" style="width:${(energy / 260) * 100}%"></div></div>
                </div>
                <button class="spp-btn-plus green">+</button>
              </div>
            </div>
          </div>

          <!-- RIGHT: Currency Xu, Xu Khóa, Bạc & Băng băng Event Icons -->
          <div class="sys-right-hud">
            <div class="srh-top-bar">
              <button class="btn-nap-tien"><i class="icon-cash">💸</i> NẠP TIỀN</button>
              <div class="cur-bubble">
                 <div class="cur-bubble-content">
                   <div class="cur-icon xu"></div>
                   <span class="cur-val orange">${coins}</span>
                 </div>
                 <button class="cur-plus">+</button>
              </div>
              <div class="cur-bubble">
                 <div class="cur-bubble-content">
                   <div class="cur-icon xu-khoa"></div>
                   <span class="cur-val green">${diamonds}</span>
                 </div>
                 <button class="cur-plus">+</button>
              </div>
              <div class="cur-bubble">
                 <div class="cur-bubble-content">
                   <div class="cur-icon bac"></div>
                   <span class="cur-val white">${silver}</span>
                 </div>
                 <button class="cur-plus">+</button>
              </div>
            </div>
            
            <div class="srh-event-ribbon">
              <div class="ev-item"><div class="ev-img">🌱</div><span class="ev-txt">NÔNG TRẠI</span></div>
              <div class="ev-item" id="btn-lucky-wheel"><div class="ev-img">🎡</div><span class="ev-txt">VÒNG<br/>QUAY</span></div>
              <div class="ev-item"><div class="ev-img">🎉</div><span class="ev-txt">HĐ<br/>TIÊU PHÍ</span></div>
              <div class="ev-item"><div class="ev-img">🔥</div><span class="ev-txt">TIỆC LỬA TRẠI</span></div>
              <div class="ev-item"><div class="ev-img">🔮</div><span class="ev-txt">TIỆM<br/>THẦN BÍ</span></div>
              <div class="ev-item"><div class="ev-img">⚔️</div><span class="ev-txt">ĐẤU<br/>KHIÊU CHIẾN</span></div>
              <div class="ev-item" id="btn-attendance"><div class="ev-img">📅</div><span class="ev-txt">ĐIỂM DANH</span></div>
              <div class="ev-item"><div class="ev-img">💎</div><span class="ev-txt">NẠP TÍCH LŨY</span></div>
              <div class="ev-item"><div class="ev-img">💳</div><span class="ev-txt">PHÚC LỢI THÁNG</span></div>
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
              <div class="cs-tank-plate-classic">
                <div class="ctpc-info">
                  <span class="ctpc-lvl">LV.${level}</span>
                  <div class="ctpc-divider"></div>
                  <span class="ctpc-name">${tank?.name || 'TANK'}</span>
                </div>
                <button class="ctpc-btn" id="nav-right">ĐỔI</button>
              </div>
              <img id="lobby-tank-img" src="${(() => { const id=tank?.id||'blackpanther'; return id==='blackpanther'?'/assets/BlackPantherbg.png':'/assets/'+id.charAt(0).toUpperCase()+id.slice(1)+'.png';})()}" alt="${tank?.name || 'Tank'}" class="lobby-tank-img" />
            </div>

            <!-- Khu vực Thẻ Chế Độ nằm nghiêng theo mặt phẳng -->
            <div class="cs-mode-zone">
              <div class="cs-mz-row">
                <div class="cs-mc-classic pvp selected" data-mode="ffa">
                  <div class="mc-bg" style="background-image: url('https://picsum.photos/seed/pvp1/300/200')"></div>
                  <div class="mc-wedge w-yellow"></div>
                  <span class="mc-label v-yellow">ĐẤU TRƯỜNG <span style="font-size: 11px; font-weight: normal; font-style: normal;">(PVP)</span></span>
                </div>
                <div class="cs-mc-classic pve" data-mode="pve">
                  <div class="mc-bg" style="background-image: url('https://picsum.photos/seed/pve2/300/200')"></div>
                  <div class="mc-wedge w-blue"></div>
                  <span class="mc-label v-blue">PHỤ BẢN <span style="font-size: 11px; font-weight: normal; font-style: normal;">(PVE)</span></span>
                </div>
              </div>
              <div class="cs-mz-row row-2" style="margin-top: 5px;">
                <div class="cs-mc-classic league" style="flex:1" data-mode="team">
                  <div class="mc-bg" style="background-image: url('https://picsum.photos/seed/league3/300/100')"></div>
                  <div class="mc-wedge w-purple"></div>
                  <span class="mc-label v-purple">LEAGUE</span>
                </div>
                <div class="cs-mc-classic territory" style="flex:1" data-mode="territory">
                  <div class="mc-bg" style="background-image: url('https://picsum.photos/seed/territory4/300/100')"></div>
                  <div class="mc-wedge w-dark"></div>
                  <span class="mc-label v-dark">LÃNH THỔ CHIẾN</span>
                </div>
              </div>
              <div class="cs-pill-row classic btn-row">
                <button class="cp-btn green" id="btn-bxh"><span class="cp-icn">🏆</span> BXH</button>
                <button class="cp-btn green"><span class="cp-icn">🛡️</span> GUILD</button>
                <button class="cp-btn orange" id="mb-shop-3d"><span class="cp-icn">🛒</span> SHOP</button>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- BOTTOM AREA -->
        <!-- ═══════════════════════════════════════════ -->
        <!-- BOTTOM LEFT FLOATING CHAT MESSAGES -->
        <div class="bottom-left-panel">
          <div class="lobby-chat floating-chat">
            <div class="chat-tabs">
              <div class="chat-tab active">Tổng</div>
              <div class="chat-tab">Room</div>
              <div class="chat-tab">Team</div>
              <div class="chat-tab">Guild</div>
              <div class="chat-tab">Chat riêng</div>
            </div>
            <div class="chat-messages" id="lobby-chat-msgs">
              <p><i class="chat-ico i-sys">ℹ</i><span class="chat-sys">[Hệ T.]</span> Chào mừng đến với Bang Bang Tuổi Thơ!</p>
              <p><i class="chat-ico i-loa">🔊</i><span class="chat-loa">[Loa]gianghomoira:</span> uồi</p>
              <p><i class="chat-ico i-sys">↪</i><span style="color:#ff4757">Chúc mừng [bankai_kkshi] trong Thi Đấu PvP nhận được 1 [Thạch anh mặt trời]!</span></p>
              <p><i class="chat-ico i-world">🌐</i><span class="chat-world">[Thế Giới]dgcbvdwc:</span> <img src="https://upload.wikimedia.org/wikipedia/commons/c/ca/1x1.png" style="width:14px;height:14px;background:#feca57;vertical-align:middle;border-radius:2px" alt="V1"/> 46 Nhận Tank LV.6 BangBang Và VIP8 Tại MuaTank.VN</p>
            </div>
          </div>
        </div>

        <!-- FULL DESKTOP BOTTOM BAR -->
        <div class="bb-full-bottom-dock">
          <div class="bb-menu-bg full-width-bg">
            <!-- Left Side (Chat & Friends) -->
            <div class="bb-dock-left">
              <button class="bb-pill bg-blue btn-channel">
                <i class="icon-speaker">🔊</i> Thế G.. <span style="font-size: 10px; margin-left: 2px">▲</span>
              </button>
              
              <div class="bb-chat-input-wrapper">
                <input type="text" placeholder="Nhập nội dung chat bằng trả lời nhanh" />
                <button class="bb-chat-enter">↵</button>
              </div>

              <div class="bb-circle-group">
                <button class="bb-circle sm"><i class="icon-friends">👥</i></button>
                <button class="bb-circle sm"><i class="icon-chat">💬</i></button>
              </div>
            </div>

            <!-- Spacer -->
            <div class="bb-dock-spacer"></div>

            <!-- Right Side (Menu) -->
            <div class="bb-dock-right">
               <div class="bb-pill-group">
                 <button class="bb-pill bg-shop" id="mb-shop"><i class="icon-cart">🛒</i> SHOP</button>
                 <button class="bb-pill bg-blue" id="mb-quest"><i class="icon-medal">🏅</i> QUÂN HÀM</button>
                 <button class="bb-pill bg-blue" id="mb-tank"><i class="icon-tank">🛡️</i> TANK</button>
                 <button class="bb-pill bg-blue menu-forge-btn"><i class="icon-robot">🤖</i> TRỢ THỦ</button>
                 <button class="bb-pill bg-blue" id="mb-bag"><i class="icon-bag">🎒</i> TÚI</button>
               </div>
               
               <div class="bb-circle-group">
                 <button class="bb-circle sm"><i class="icon-exclaim">❗</i></button>
                 <button class="bb-circle sm" id="mb-sys"><i class="icon-gear">⚙️</i></button>
                 <button class="bb-circle sm bb-back"><i class="icon-back">↩</i></button>
               </div>
            </div>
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
        background: #020813; font-family: 'Nunito', sans-serif; overflow: hidden;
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
      .sys-dock-left {
        position: absolute; top: 120px; left: 15px;
        display: flex; flex-direction: column; gap: 10px; z-index: 95;
      }
      .sdl-item {
        display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.15s; position: relative; width: 44px;
      }
      .sdl-item:hover { transform: scale(1.05); filter: brightness(1.2); }
      .sdl-img {
        font-size: 32px; filter: drop-shadow(0 4px 5px rgba(0,0,0,0.8)); line-height: 1; margin-bottom: 2px;
      }
      .sdl-txt {
        color: #feca57; font-size: 9px; font-weight: 900; font-family: Arial, sans-serif; text-align: center;
        text-shadow: 1px 1px 0 #b33939, -1px -1px 0 #b33939, 1px -1px 0 #b33939, -1px 1px 0 #b33939, 0 2px 2px #000;
        letter-spacing: -0.2px; line-height: 1.1; width: 60px; text-transform: uppercase; z-index: 2;
      }
      .sdl-txt.vq { font-size: 8px; line-height: 1; margin-top: -2px;}
      .sdl-badge {
        position: absolute; top: -5px; right: -5px; background: linear-gradient(180deg, #ff6b6b, #c0392b); color: #fff;
        font-size: 10px; font-weight: 900; padding: 1px 4px; border-radius: 10px; border: 1px solid #fff;
        box-shadow: 0 2px 4px rgba(0,0,0,0.5); z-index: 5;
      }

      /* RIGHT SIDEBAR CLASSIC */
      .sys-dock-right {
        position: absolute; top: 120px; right: 15px;
        display: flex; flex-direction: column; gap: 10px; z-index: 95;
      }
      .sdl-badge.tick {
        position: absolute; top: 0; right: 0; width: 10px; height: 10px;
        background: linear-gradient(180deg, #ff6b6b, #c0392b); border-radius: 50%;
        border: 1px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.5); padding: 0;
      }

      /* ═══ TOP HUD ═══ */
      .top-hud {
        position: absolute; top: 0; left: 0; right: 0;
        display: flex; justify-content: space-between; align-items: flex-start;
        padding: 8px 12px; z-index: 100;
        pointer-events: none; /* Let clicks pass to 3D floor unless on buttons */
      }
      .top-hud > * { pointer-events: auto; }

      /* HUD Left - Classic Player Plate */
      .sys-player-plate {
        display: flex; gap: 4px; padding: 4px; align-items: stretch;
        background: radial-gradient(circle at center, #0b2144, #051025);
        border: 2px solid #00d2ff; border-radius: 8px; box-shadow: 0 4px 10px rgba(0,0,0,0.5), inset 0 0 10px rgba(0,210,255,0.2);
        height: 52px; width: max-content; pointer-events: auto;
      }
      .spp-avatar {
        position: relative; width: 40px; height: 40px; border: 1px solid #00a8ff;
        background: #000; overflow: hidden; border-radius: 4px; margin-top: 1px;
      }
      .spp-avatar-letter {
        width: 100%; height: 100%; background: #0a4f8a; color: #fff; font-size: 24px; font-weight: bold; 
        display: flex; align-items: center; justify-content: center;
        text-shadow: 1px 1px 2px #000;
      }
      .spp-vip {
        position: absolute; top: -1px; left: 1px; color: #feca57; font-size: 10px;
        font-weight: 800; font-family: Arial, sans-serif; text-shadow: 1px 1px 1px #000; z-index: 2;
      }
      
      .spp-info { display: flex; flex-direction: column; justify-content: space-between; padding-right: 4px; gap: 2px;}
      .spp-row-name { display: flex; align-items: center; gap: 4px; margin-bottom: 0px; }
      .spp-level-star {
        background: url('https://upload.wikimedia.org/wikipedia/commons/e/e5/Yellow_star.svg') no-repeat center;
        background-size: contain; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;
        color: #fff; font-size: 9px; font-weight: 900; text-shadow: 1px 1px 0 #000;
        margin-left: -2px; margin-top: -2px;
      }
      .spp-pname { color: #feca57; font-weight: bold; font-family: Arial, sans-serif; font-size: 13px; text-shadow: 1px 1px 1px #000; letter-spacing: -0.3px; }
      
      .spp-row-bar { display: flex; align-items: center; gap: 4px; }
      .spp-label { font-size: 9px; font-weight: 900; font-family: Arial, sans-serif; width: 34px; text-shadow: 1px 1px 1px #000; letter-spacing: -0.4px;}
      .spp-label.gold { color: #feca57; }
      .spp-label.green { color: #a4e800; }
      
      .spp-bar-container { position: relative; width: 105px; height: 10px; margin-top: 1px; }
      .spp-bar-track { width: 100%; height: 100%; background: #000; border: 1px solid #111; box-shadow: inset 0 1px 2px #000; }
      .spp-bar-fill { height: 100%; transition: width 0.3s ease; }
      .spp-bar-fill.fill-orange { background: linear-gradient(180deg, #f39c12, #d35400); }
      .spp-bar-fill.fill-green { background: linear-gradient(180deg, #a4e800, #5da000); }
      
      .spp-bar-text {
        position: absolute; width: 100%; text-align: center; top: -1px; left: 0;
        font-size: 9px; font-weight: 900; font-family: Tahoma, Arial, sans-serif; color: #fff;
        text-shadow: 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000;
        z-index: 2; pointer-events: none; line-height: 10px; letter-spacing: -0.2px; white-space: nowrap;
      }
      
      .spp-btn-plus {
        width: 14px; height: 14px; border-radius: 50%; border: 1px solid #fff;
        color: #fff; font-size: 13px; font-weight: 900; display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 1px 2px rgba(0,0,0,0.8); line-height: 1; padding-bottom: 1px;
      }
      .spp-btn-plus.orange { background: linear-gradient(180deg, #feca57, #d35400); }
      .spp-btn-plus.green { background: linear-gradient(180deg, #a4e800, #27ae60); }
      .spp-btn-plus:active { transform: scale(0.85); box-shadow: none; filter: brightness(1.2); }

      /* HUD Right - Classic View */
      .sys-right-hud { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: auto; }
      .srh-top-bar { display: flex; align-items: stretch; gap: 4px; }
      
      .btn-nap-tien {
        background: linear-gradient(180deg, #fffa65, #ffaf40);
        border: 2px solid #f39c12; border-radius: 16px;
        padding: 0 12px 0 8px; color: #fff; text-shadow: 1px 1px 0 #d35400, -1px -1px 0 #d35400, 1px -1px 0 #d35400, -1px 1px 0 #d35400, 0 2px 2px #d35400;
        font-weight: 900; font-size: 11px; cursor: pointer; display: flex; align-items: center; gap: 4px;
        box-shadow: inset 0 2px 4px rgba(255,255,255,0.6); z-index: 2; font-family: Arial, sans-serif;
      }
      .btn-nap-tien:hover { filter: brightness(1.1); }
      .btn-nap-tien:active { transform: scale(0.95); }
      .btn-nap-tien i { font-style: normal; font-size: 14px; text-shadow: none; filter: drop-shadow(1px 1px 1px rgba(0,0,0,0.5)); transform: rotate(-15deg); }
      
      .cur-bubble {
        display: flex; align-items: stretch; background: #001f3f;
        border: 2px solid #00d2ff; border-radius: 16px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.5), inset 0 0 5px rgba(0,210,255,0.4);
        height: 28px; overflow: hidden;
      }
      .cur-bubble-content {
        display: flex; align-items: center; gap: 4px; padding: 2px 8px 2px 6px;
      }
      
      .cur-icon { width: 18px; height: 18px; background-size: contain; background-repeat: no-repeat; background-position: center;}
      .cur-icon.xu { background-image: url('https://upload.wikimedia.org/wikipedia/commons/4/46/Money_Flat_Icon.svg'); filter: sepia(1) hue-rotate(10deg) saturate(3); }
      .cur-icon.xu-khoa { background-image: url('https://upload.wikimedia.org/wikipedia/commons/4/46/Money_Flat_Icon.svg'); filter: sepia(1) hue-rotate(90deg) saturate(2); }
      .cur-icon.bac { background-image: url('https://upload.wikimedia.org/wikipedia/commons/c/ca/1x1.png'); background-color: #bdc3c7; border-radius: 50%; border: 2px solid #ecf0f1; box-shadow: inset 0 -2px 0 #7f8c8d; }
      
      .cur-val { font-size: 14px; font-weight: 900; font-family: Tahoma, Arial, sans-serif; text-shadow: 1px 1px 1px #000; min-width: 40px; text-align: right; letter-spacing: -0.5px;}
      .cur-val.orange { color: #feca57; }
      .cur-val.green { color: #2ecc71; }
      .cur-val.white { color: #fff; }
      
      .cur-plus {
        background: linear-gradient(180deg, #a4e800, #27ae60);
        border: none; border-left: 1px solid rgba(0,0,0,0.5); color: #fff;
        width: 28px; font-weight: 900; font-size: 18px;
        display: flex; align-items: center; justify-content: center; cursor: pointer;
        box-shadow: inset 0 1px 2px rgba(255,255,255,0.4); padding-bottom: 2px;
      }
      .cur-plus:hover { filter: brightness(1.1); }
      .cur-plus:active { background: #27ae60; }
      
      /* Event Ribbon Classic */
      .srh-event-ribbon {
        display: flex; gap: 6px; margin-top: 5px; justify-content: flex-end;
      }
      .ev-item {
        display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.15s; width: 48px;
      }
      .ev-item:hover { transform: translateY(-3px) scale(1.05); filter: brightness(1.1); }
      .ev-img {
        font-size: 26px; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.6)); margin-bottom: 2px; z-index: 2; line-height: 1;
      }
      .ev-txt {
        color: #feca57; font-size: 8px; font-weight: 900; font-family: Arial, sans-serif; text-align: center;
        text-shadow: 1px 1px 0 #b33939, -1px -1px 0 #b33939, 1px -1px 0 #b33939, -1px 1px 0 #b33939, 0 1px 2px #000;
        letter-spacing: -0.2px; line-height: 1.1; width: 60px; text-transform: uppercase; z-index: 3; margin-top: -2px;
      }

      /* ═══ CENTER STAGE — Layout phẳng cân đối ═══ */
      .center-stage-3d {
        position: absolute; top: 52%; left: 50%; transform: translate(-50%, -50%);
        z-index: 50; width: 900px; display: flex; justify-content: center;
      }
      .cs-floor {
        position: relative; display: flex; gap: 20px; align-items: center; justify-content: center;
        padding: 30px 40px; width: 100%;
        background: transparent;
        border: none;
        box-shadow: none;
        left: 45px; top: -55px;
      }
      .cs-floor::before, .cs-floor::after {
        display: none;
      }

      /* Tank Zone */
      .cs-tank-zone {
        position: relative; display: flex; flex-direction: column; align-items: center;
        filter: drop-shadow(0 10px 20px rgba(0,0,0,0.5)); z-index: 10;
        margin-right: -10px;
      }

      /* Bệ Phóng — ẨN ĐI vì không cần nữa */
      .cs-tank-portal { display: none; }
      .pt-out, .pt-gear, .pt-in, .pt-core { display: none; }
      .cs-tank-glow { display: none; }
      
      /* Tank Plate Classic */
      .cs-tank-plate-classic {
        display: flex; align-items: center; gap: 8px; margin-bottom: 25px; margin-left: -50px; z-index: 12;
      }
      .ctpc-info {
        display: flex; align-items: center; border: 2px solid #00d2ff;
        border-radius: 8px; background: rgba(0, 16, 40, 0.85); box-shadow: inset 0 0 8px rgba(0,210,255,0.4), 0 0 5px rgba(0,210,255,0.3);
        padding: 4px 14px; height: 28px;
      }
      .ctpc-lvl { color: #feca57; font-weight: 900; font-size: 15px; margin-right: 14px; text-shadow: 1px 1px 0 #000; }
      .ctpc-divider { width: 1px; height: 16px; background: rgba(0,210,255,0.5); margin-right: 14px;}
      .ctpc-name { color: #fff; font-weight: 800; font-size: 15px; text-shadow: 1px 1px 0 #000; }
      .ctpc-btn {
        background: linear-gradient(180deg, #00d2ff, #0097e6); color: #fff;
        border: 2px solid #fff; border-radius: 8px; height: 28px; padding: 0 18px;
        font-size: 13px; font-weight: 900; cursor: pointer; box-shadow: 0 4px 6px rgba(0,0,0,0.6);
        text-shadow: 1px 1px 0 #004; transition: transform 0.1s; letter-spacing: 0.5px;
      }
      .ctpc-btn:hover { transform: scale(1.05); filter: brightness(1.1); }

      .lobby-tank-img {
        width: 240px; height: auto; position: relative; z-index: 11;
        margin-bottom: 0px;
        filter: drop-shadow(0 15px 25px rgba(0,0,0,0.8));
        transition: transform 0.3s ease;
      }
      .lobby-tank-img:hover { transform: scale(1.03); }

      /* Mode Zone Classic */
      .cs-mode-zone {
        display: flex; flex-direction: column; gap: 8px;
        z-index: 20; padding-top: 20px; align-items: flex-start;
      }
      .cs-mz-row { display: flex; gap: 12px; }
      .cs-mz-row.row-2 { margin-left: 55px; }
      
      .cs-mc-classic {
        width: 215px; height: 110px; border-radius: 6px; position: relative; overflow: hidden;
        cursor: pointer; transition: all 0.2s; box-shadow: 0 8px 15px rgba(0,0,0,0.6);
        background: #111; border: 2px solid transparent; border-top: 3px solid #e0f0ff;
      }
      .cs-mc-classic:hover { transform: translateY(-3px) scale(1.02); }
      .cs-mc-classic.pvp { border-color: #f1c40f; border-top-color: #fff; box-shadow: 0 0 10px rgba(241,196,15,0.4), 0 8px 15px rgba(0,0,0,0.6); }
      .cs-mc-classic.pve { border-color: #3498db; border-top-color: #fff; box-shadow: 0 0 10px rgba(52,152,219,0.4), 0 8px 15px rgba(0,0,0,0.6); }
      .cs-mc-classic.league { border-color: #00d2ff; border-top-color: #fff; height: 60px; }
      .cs-mc-classic.territory { border-color: #2c3e50; border-top-color: #fff; height: 60px; }
      
      .mc-bg { position: absolute; inset: 0; background-size: cover; background-position: center; transition: transform 0.3s; opacity: 0.9;}
      .cs-mc-classic:hover .mc-bg { transform: scale(1.1); opacity: 1;}
      
      /* Wedges cho thẻ chế độ */
      .mc-wedge {
        position: absolute; bottom: 0; left: 0; height: 28px; z-index: 5;
      }
      .w-yellow { background: linear-gradient(135deg, rgba(211,84,0,0.95), rgba(192,57,43,0.98)); right: 10px; clip-path: polygon(0 0, 90% 0, 100% 100%, 0 100%); height: 32px;}
      .w-blue { background: linear-gradient(135deg, rgba(41,128,185,0.95), rgba(21,67,96,0.98)); right: 30px; clip-path: polygon(0 0, 85% 0, 100% 100%, 0 100%); height: 32px;}
      .w-purple { background: linear-gradient(135deg, rgba(81,45,168,0.9), rgba(49,27,100,0.98)); right: 80px; clip-path: polygon(0 0, 80% 0, 100% 100%, 0 100%); height: 24px;}
      .w-dark { background: linear-gradient(135deg, rgba(44,62,80,0.9), rgba(26,37,47,0.98)); right: 40px; clip-path: polygon(0 0, 85% 0, 100% 100%, 0 100%); height: 24px;}
      
      .mc-label {
        position: absolute; bottom: 6px; left: 10px; z-index: 10;
        font-family: 'Baloo 2', sans-serif; font-size: 18px; font-weight: 800;
        text-shadow: 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 0 2px 4px rgba(0,0,0,0.8);
        color: #fff; font-style: normal; letter-spacing: 0px;
      }
      .mc-label.v-yellow { color: #f1c40f; }
      .mc-label.v-purple, .mc-label.v-dark { font-size: 14px; bottom: 4px; }

      .cs-pill-row.classic.btn-row { display: flex; gap: 10px; justify-content: flex-start; margin-top: 5px; margin-left: 100px; }
      .cp-btn {
        display: flex; align-items: center; gap: 6px; padding: 4px 18px; border-radius: 4px;
        font-size: 12px; font-weight: 900; color: #fff; font-family: Arial, sans-serif;
        text-shadow: 1px 1px 0 #000; cursor: pointer; transition: 0.1s;
      }
      .cp-btn:hover { filter: brightness(1.1); transform: translateY(-2px); }
      .cp-btn:active { transform: scale(0.95); }
      .cp-btn.green { border: 2px solid #2ecc71; background: linear-gradient(180deg, #27ae60, #1e8449); box-shadow: inset 0 0 8px rgba(46,204,113,0.6), 0 4px 6px rgba(0,0,0,0.5); }
      .cp-btn.orange { border: 2px solid #f1c40f; background: linear-gradient(180deg, #e67e22, #d35400); box-shadow: inset 0 0 8px rgba(241,196,15,0.6), 0 4px 6px rgba(0,0,0,0.5); }
      .cp-icn { font-size: 14px; font-style: normal; filter: drop-shadow(1px 1px 0 #000); }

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
        position: absolute; bottom: 70px; left: 10px; width: 440px; z-index: 90;
      }

      .floating-chat {
        background: #252830; border: 2px solid #5a6673; border-radius: 12px;
        height: 180px; display: flex; flex-direction: column; overflow: hidden;
        box-shadow: 0 5px 15px rgba(0,0,0,0.7);
        pointer-events: auto;
      }
      .chat-tabs {
        display: flex; background: #323842; border-bottom: 2px solid #1a1e24;
        padding: 5px 10px 0 10px; gap: 4px;
      }
      .chat-tab {
        padding: 6px 16px; color: #a9b5c2; font-size: 13px; font-weight: bold;
        cursor: pointer; position: relative; border-radius: 6px 6px 0 0;
        transition: all 0.1s; letter-spacing: 0.2px; font-family: arial, sans-serif;
      }
      .chat-tab.active { 
        color: #fff; background: linear-gradient(180deg, #d38d1e, #b86200); 
        text-shadow: 1px 1px 1px #000; box-shadow: inset 0 1px 2px rgba(255,255,255,0.4);
        border: 1px solid #c77e16; border-bottom: none;
      }
      .chat-tab:hover:not(.active) { color: #fff; background: rgba(255,255,255,0.1); }

      .chat-messages {
        flex: 1; padding: 6px 4px 6px 8px; overflow-y: auto; font-size: 13px; color: #e5eef5;
        font-family: Arial, sans-serif; line-height: 1.4;
      }
      /* Custom Blue Scrollbar */
      .chat-messages::-webkit-scrollbar { width: 14px; background: #1a1e24; border-left: 1px solid #333; }
      .chat-messages::-webkit-scrollbar-thumb { background: #00a8ff; border-radius: 2px; border: 1px solid #0077cc; }
      .chat-messages::-webkit-scrollbar-button:single-button { background: #00a8ff; display: block; border-style: solid; height: 12px; width: 14px; }
      .chat-messages::-webkit-scrollbar-button:single-button:horizontal:decrement { border-width: 0 6px 6px 6px; border-color: transparent transparent #fff transparent; }
      .chat-messages::-webkit-scrollbar-button:single-button:horizontal:increment { border-width: 6px 6px 0 6px; border-color: #fff transparent transparent transparent; }
      .chat-messages::-webkit-scrollbar-button:single-button:vertical:decrement { border-width: 0 6px 6px 6px; border-color: transparent transparent #fff transparent; }
      .chat-messages::-webkit-scrollbar-button:single-button:vertical:increment { border-width: 6px 6px 0 6px; border-color: #fff transparent transparent transparent; }

      .chat-messages p { margin: 0 0 6px 0; font-weight: normal; text-shadow: 1px 1px 1px #000; display: flex; align-items: flex-start; gap: 4px; }
      
      .chat-ico {
        display: inline-flex; align-items: center; justify-content: center;
        width: 14px; height: 14px; border-radius: 50%; font-style: normal;
        background: #3498db; color: #fff; font-size: 9px; box-shadow: inset 0 1px 2px rgba(255,255,255,0.5);
        margin-top: 2px; flex-shrink: 0;
      }
      .chat-ico.i-loa { background: #3498db; }
      .chat-ico.i-sys { background: #34495e; color: #aaa; }
      
      .chat-sys { color: #feca57; font-weight: bold; margin-right: 4px; }
      .chat-loa { color: #1abc9c; font-weight: bold; margin-right: 4px; }
      .chat-world { color: #a29bfe; font-weight: bold; margin-right: 4px; }
      
      /* ═══ BOTTOM CENTER: Action Pills ═══ */
      .bottom-center-actions {
        position: absolute; bottom: 80px; left: 50%; transform: translateX(-50%);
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

      /* ═══ ORIGINAL BANGBANG BOTTOM MENU BAR (FULL WIDTH) ═══ */
      .bb-full-bottom-dock {
        position: absolute; bottom: 0; left: 0; right: 0;
        z-index: 150;
      }
      .bb-menu-bg.full-width-bg {
        display: flex; align-items: stretch; justify-content: space-between;
        background: linear-gradient(180deg, #d3d9e0, #9ba4b5, #5f6a7d);
        padding: 8px 15px; border-radius: 0; width: 100%;
        border-top: 3px solid #f0f4f8; border-left: none;
        box-shadow: 0 -5px 15px rgba(0,0,0,0.5), inset 0 5px 10px rgba(255,255,255,0.7);
        border-top-left-radius: 25px; /* Slight curve left like original */
        border-top-right-radius: 25px;
      }
      .bb-dock-left { display: flex; align-items: center; gap: 10px; }
      .bb-dock-spacer { flex: 1; }
      .bb-dock-right { display: flex; align-items: center; gap: 15px; }
      
      .bb-pill-group { display: flex; gap: 6px; align-items: center; }
      .bb-circle-group { display: flex; gap: 4px; align-items: center; margin-left: 5px; }

      /* Chat Input inside bottom bar */
      .bb-chat-input-wrapper {
        background: linear-gradient(180deg, #48dbfb, #0abde3, #227093);
        border: 2px solid #c8d6e5; border-radius: 20px;
        display: flex; align-items: center; padding: 2px 4px 2px 15px;
        width: 320px; box-shadow: 0 4px 6px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.4);
        transition: filter 0.2s;
      }
      .bb-chat-input-wrapper:hover { filter: brightness(1.1); }
      .bb-chat-input-wrapper input {
        flex: 1; background: transparent; border: none; outline: none;
        color: #fff; font-size: 13px; font-weight: 700; text-shadow: 0 1px 2px rgba(0,0,0,0.8);
      }
      .bb-chat-input-wrapper input::placeholder { color: rgba(255,255,255,0.7); }
      .bb-chat-enter {
        background: linear-gradient(180deg, #feca57, #d35400); border: 2px solid #fff;
        color: #fff; font-size: 16px; font-weight: 900;
        width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.5); text-shadow: 0 1px 1px #000;
      }
      .bb-chat-enter:active { transform: scale(0.9); }

      .bb-pill {
        display: flex; align-items: center; gap: 6px;
        padding: 5px 15px 5px 6px; border-radius: 30px; border: none; outline: none;
        font-family: 'Baloo 2', sans-serif; font-size: 15px; font-weight: 800; color: #fff;
        text-shadow: 1px 1px 0px #000, 0 2px 2px rgba(0,0,0,0.6); letter-spacing: 0.5px;
        cursor: pointer; transition: transform 0.1s, filter 0.2s;
        box-shadow: 0 4px 6px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.4);
        white-space: nowrap;
      }
      .bb-pill i {
        font-style: normal; font-size: 15px; background: rgba(255,255,255,0.2);
        width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
        box-shadow: inset 0 2px 2px rgba(255,255,255,0.5);
      }
      .bb-pill.bg-shop { background: linear-gradient(180deg, #feca57, #ff9f43, #d35400); border: 2px solid #ffdd59; }
      .bb-pill.bg-blue { background: linear-gradient(180deg, #48dbfb, #0abde3, #227093); border: 2px solid #c8d6e5; }
      .bb-pill:active { transform: translateY(2px); box-shadow: 0 1px 2px rgba(0,0,0,0.5); }
      .bb-pill:hover { filter: brightness(1.15); }

      .bb-circle {
        width: 38px; height: 38px; border-radius: 50%; border: 2px solid #c8d6e5;
        background: linear-gradient(180deg, #48dbfb, #0abde3, #227093);
        color: #fff; font-size: 18px; cursor: pointer; transition: all 0.1s;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 4px 6px rgba(0,0,0,0.4), inset 0 3px 5px rgba(255,255,255,0.5);
      }
      .bb-circle.sm { width: 34px; height: 34px; font-size: 16px; }
      .bb-circle:hover { filter: brightness(1.2); }
      .bb-circle:active { transform: translateY(2px); box-shadow: 0 1px 2px rgba(0,0,0,0.5); }
      .bb-circle.bb-back { background: linear-gradient(180deg, #718093, #353b48, #2f3640); border-color: #dcdde1; }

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
      .xk-text { font-family: 'Baloo 2', sans-serif; font-weight: 800; color: white; font-size: 28px; line-height: 1.1; text-shadow: 2px 2px 4px rgba(0,0,0,0.7); text-align: center; z-index: 2; font-style: normal; }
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

    this.container.querySelector("#btn-attendance")?.addEventListener("click", () => {
      UIModals.get().openAttendance(this.userData);
    });

    this.container.querySelector("#btn-lucky-wheel")?.addEventListener("click", () => {
      UIModals.get().openLuckyWheel(this.userData);
    });

    this.container.querySelector("#btn-bxh")?.addEventListener("click", () => {
      UIModals.get().openLeaderboard();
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

    // Nút ⚙️ CÀI ĐẶT — Mở popup Settings + Đăng xuất
    this.container.querySelector("#mb-sys")?.addEventListener("click", () => {
      const overlay = document.createElement("div");
      overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:99999;display:flex;align-items:center;justify-content:center;";

      overlay.innerHTML = `
        <div style="width:340px; border-radius:14px; overflow:hidden; border:3px solid #4fc3f7;
             background:linear-gradient(180deg, #0d47a1, #1565c0, #0d47a1);
             box-shadow:0 8px 40px rgba(0,0,0,0.6); animation:usePopupIn 0.3s ease-out;">
          <div style="background:linear-gradient(90deg,#42a5f5,#1e88e5); color:#fff; text-align:center;
               font-weight:bold; font-size:17px; padding:10px; letter-spacing:3px;">⚙️ CÀI ĐẶT</div>
          <div style="padding:20px; display:flex; flex-direction:column; gap:12px;">

            <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.1);
                 padding:10px 14px; border-radius:8px;">
              <span style="color:#fff; font-weight:600;">🔊 Âm thanh</span>
              <label style="position:relative; width:44px; height:24px; cursor:pointer;">
                <input type="checkbox" checked style="display:none;" id="sys-sound-toggle"/>
                <div style="width:44px;height:24px;border-radius:12px;background:#4caf50;transition:0.3s;position:relative;">
                  <div style="width:20px;height:20px;border-radius:50%;background:#fff;position:absolute;top:2px;left:22px;transition:0.3s;box-shadow:0 1px 3px rgba(0,0,0,0.3);"></div>
                </div>
              </label>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.1);
                 padding:10px 14px; border-radius:8px;">
              <span style="color:#fff; font-weight:600;">🎵 Nhạc nền</span>
              <label style="position:relative; width:44px; height:24px; cursor:pointer;">
                <input type="checkbox" checked style="display:none;" id="sys-music-toggle"/>
                <div style="width:44px;height:24px;border-radius:12px;background:#4caf50;transition:0.3s;position:relative;">
                  <div style="width:20px;height:20px;border-radius:50%;background:#fff;position:absolute;top:2px;left:22px;transition:0.3s;box-shadow:0 1px 3px rgba(0,0,0,0.3);"></div>
                </div>
              </label>
            </div>

            <div style="text-align:center; color:#90caf9; font-size:11px; padding:4px 0; border-top:1px solid rgba(255,255,255,0.1);">
              Tài khoản: <b style="color:#fff;">${this.userData?.displayName || "Khách"}</b> — Lv.${this.userData?.level || 1}
            </div>

            <button id="sys-logout" style="padding:12px; border-radius:10px; border:2px solid #ef5350;
                 background:linear-gradient(180deg,#ef5350,#d32f2f); color:#fff; font-weight:bold;
                 font-size:15px; cursor:pointer; letter-spacing:2px; transition:all 0.2s;
                 box-shadow:0 3px 10px rgba(239,83,80,0.4);">
              🚪 ĐĂNG XUẤT
            </button>

            <button id="sys-close" style="padding:8px; border-radius:8px; border:none;
                 background:rgba(255,255,255,0.15); color:#90caf9; font-size:13px; cursor:pointer;">
              Đóng
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);

      overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
      overlay.querySelector("#sys-close")?.addEventListener("click", () => overlay.remove());

      overlay.querySelector("#sys-logout")?.addEventListener("click", () => {
        const ok = confirm("Bạn chắc chắn muốn đăng xuất?");
        if (ok) {
          localStorage.removeItem("bb_token");
          localStorage.removeItem("bb_user");
          overlay.remove();
          window.location.reload();
        }
      });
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
        // Lưu vào localStorage để giữ khi F5
        localStorage.setItem("bbtt_selected_tank", tankId);

        const nameEl = this.container.querySelector(".ctpc-name");
        if (nameEl && this.availableTanks[this.selectedTankIndex]) {
          nameEl.textContent = this.availableTanks[this.selectedTankIndex].name;
        }
        
        const imgEl = this.container.querySelector("#lobby-tank-img") as HTMLImageElement;
        if (imgEl && this.availableTanks[this.selectedTankIndex]) {
           const curT = this.availableTanks[this.selectedTankIndex];
           const id = curT.id;
           imgEl.src = id === 'blackpanther' ? '/assets/BlackPantherbg.png' : '/assets/' + id.charAt(0).toUpperCase() + id.slice(1) + '.png';
        }
        this.drawMainTank();
        // Re-draw sau khi modal đóng hoàn toàn
        setTimeout(() => this.drawMainTank(), 100);
      });
    });

    // Thay tank nhanh bằng nút Đổi
    btnChangeTank?.addEventListener("click", () => {
      UIModals.get().openTankGarage(this.userData, (tankId) => {
        if (this.availableTanks.length < TANK_LIST.length) {
          this.availableTanks = [...TANK_LIST];
        }
        const idx = this.availableTanks.findIndex(t => t.id === tankId);
        if (idx >= 0) this.selectedTankIndex = idx;
        localStorage.setItem("bbtt_selected_tank", tankId);

        const nameEl = this.container.querySelector(".ctpc-name");
        if (nameEl && this.availableTanks[this.selectedTankIndex]) {
          nameEl.textContent = this.availableTanks[this.selectedTankIndex].name;
        }
        
        const imgEl = this.container.querySelector("#lobby-tank-img") as HTMLImageElement;
        if (imgEl && this.availableTanks[this.selectedTankIndex]) {
           const curT = this.availableTanks[this.selectedTankIndex];
           const id = curT.id;
           imgEl.src = id === 'blackpanther' ? '/assets/BlackPantherbg.png' : '/assets/' + id.charAt(0).toUpperCase() + id.slice(1) + '.png';
        }
        this.drawMainTank();
        setTimeout(() => this.drawMainTank(), 100);
      });
    });

    // XUẤT KÍCH NAY TRỞ THÀNH "PHÒNG CHƠI"
    if (btnStart) {
      const textSpan = btnStart.querySelector(".xk-text");
      if (textSpan) textSpan.innerHTML = "PHÒNG<br/>CHƠI";

      btnStart.addEventListener("click", () => {
        const pName = this.userData?.displayName || "Chiến Binh";
        const tankId = this.availableTanks[this.selectedTankIndex]?.id || "blackpanther";

        if (!this.onStart) {
          alert("Đang tải... Thử lại!");
          return;
        }

        // Gọi modal Room List, khi có event Joined hoặc Created thì gọi onStart()
        UIModals.get().openRoomList(this.userData, this.network, 
          // onJoin
          (roomId: string, pass: string | null) => {
             // @ts-ignore
             if (this.onStart) this.onStart(pName, tankId, { isCreate: false, roomId: roomId });
          },
          // onCreate
          (mode: string, pass: string | null) => {
             // @ts-ignore
             if (this.onStart) this.onStart(pName, tankId, { isCreate: true, mode: mode });
          }
        );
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
    } else if (["kurumi", "naruto", "ichigo", "quancong", "gundam"].includes(tank.id)) {
      const imgKey = tank.id + "LobbyImg";
      const lobbyImg = (window as any)[imgKey] || new Image();
      if (!lobbyImg.src) { lobbyImg.src = "/assets/" + tank.id.charAt(0).toUpperCase() + tank.id.slice(1) + ".png"; (window as any)[imgKey] = lobbyImg; }

      if (lobbyImg.complete && lobbyImg.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = tank.id === "kurumi" ? "#ff3300" : (tank.id === "naruto" ? "#ffb74d" : (tank.id === "ichigo" ? "#e040fb" : (tank.id === "gundam" ? "#4fc3f7" : "#00ff00")));
        ctx.shadowBlur = 25;
        const floatY = Math.sin(time * 2.5) * 6;
        ctx.translate(0, floatY);
        // Tùy chỉnh scale mỗi nhân vật
        const scale = tank.id === "kurumi" ? 0.55 : 0.8;
        const w = lobbyImg.width * scale;
        const h = lobbyImg.height * scale;
        ctx.drawImage(lobbyImg, -w / 2, -h / 2, w, h);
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

  waitForStart(): Promise<{ name: string; tankType: string; gameMode: string; isCreate: boolean; roomId?: string }> {
    return new Promise((resolve) => {
      this.onStart = (name: string, tankType: string, payload: any) => {
        if ((this as any)._animId) cancelAnimationFrame((this as any)._animId);

        this.container.style.opacity = "0";
        this.container.style.transition = "opacity 0.4s ease";
        setTimeout(() => {
          this.container.remove();
          soundManager.stopBgm();
          // payload holds { isCreate: boolean, roomId?: string, mode?: string }
          resolve({ 
            name, 
            tankType, 
            gameMode: payload.mode || "ffa", 
            isCreate: payload.isCreate, 
            roomId: payload.roomId 
          });
        }, 400);
      };
    });
  }

  private fmt(num: number): string {
    return num.toLocaleString("en-US");
  }
}
