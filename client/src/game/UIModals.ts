import { UserData } from "./AuthScreen";
import { ITEM_DATABASE, ItemDefinition } from "../shared/ItemDefinitions";
import { TANK_LIST, TANK_DEFINITIONS, TankDefinition } from "./TankDefinitions";

export class UIModals {
  private static instance: UIModals;
  private container: HTMLDivElement;

  private constructor() {
    this.container = document.createElement("div");
    this.container.id = "ui-modals-layer";
    this.container.style.display = "none";
    
    // Đóng popup khi click ra bảng mờ bên ngoài
    this.container.addEventListener("mousedown", (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("modal-overlay")) {
        this.close();
      }
    });

    document.body.appendChild(this.container);
    this.applyStyles();
  }

  public static get(): UIModals {
    if (!UIModals.instance) UIModals.instance = new UIModals();
    return UIModals.instance;
  }

  public readonly ITEM_CATALOG = [
    // Tab: do_cu — Chỉ bán 2 Trứng Tank
    { id: "egg_blackpanther", tab: "do_cu", name: "Trứng Black Panther", desc: "Mở nhận Mảnh BP, Thủy Tinh, Thạch Anh. Thu thập 100 mảnh = nhận Tank!", price: 99, currency: "xu", badge: "SALE", timer: "Còn lại 3 Ngày", icon: "🥚", image: "/assets/BlackPantherbg.png", rarity: "orange", salePrice: 199 },
    { id: "egg_kurumi", tab: "do_cu", name: "Trứng Kurumi", desc: "Mở nhận Mảnh Kurumi, Thủy Tinh, Thạch Anh. Thu thập 100 mảnh = nhận Tank!", price: 99, currency: "xu", badge: "HOT", timer: "Còn lại 3 Ngày", icon: "🥚", image: "/assets/Kurumi.png", rarity: "orange" },
    { id: "egg_naruto", tab: "do_cu", name: "Trứng Naruto", desc: "Mở nhận Mảnh Naruto, Thủy Tinh, Thạch Anh. Thu thập 100 mảnh = nhận Tank Cửu Vĩ!", price: 99, currency: "xu", badge: "NEW", timer: "Còn lại 3 Ngày", icon: "🥚", image: "/assets/Naruto.png", rarity: "orange" },
    { id: "egg_trieuvan", tab: "do_cu", name: "Trứng Triệu Vân", desc: "Mở nhận Mảnh Triệu Vân, Thủy Tinh, Thạch Anh. Cần 100 mảnh ghép Tank!", price: 99, currency: "xu", badge: "", timer: "Thường xuyên", icon: "🥚", image: "/assets/Trieuvan.png", rarity: "blue" },
    { id: "egg_phuonghoanglua", tab: "do_cu", name: "Trứng Phượng Hoàng", desc: "Mở nhận Mảnh Phượng Hoàng Lửa. Thu thập đủ 100 mảnh để hồi sinh Phượng Hoàng!", price: 109, currency: "xu", badge: "HOT", timer: "Limited", icon: "🥚", image: "/assets/Phuonghoanglua.png", rarity: "orange" },
    { id: "egg_lubo", tab: "do_cu", name: "Trứng Lữ Bố", desc: "Mở ra Mảnh Lữ Bố - Chiến Thần Vô Song. Tỷ lệ rơi Tank 1%!", price: 129, currency: "xu", badge: "RARE", timer: "Chỉ hôm nay", icon: "🥚", image: "/assets/Lubo.png", rarity: "purple" },
    // Tab: tank
    { id: "tank_kurumi", tab: "tank", name: "Tank Kurumi", desc: "Thao túng thời gian, triệu hồi phân thân ảnh ảo", price: 3500, currency: "xu", badge: "HOT", timer: "", icon: "⏳", rarity: "orange", image: "/assets/Kurumi.png" },
    { id: "tank_naruto", tab: "tank", name: "Tank Cửu Vĩ Naruto", desc: "Ninja huyền thoại. Mượn sức mạnh Cửu Vĩ vĩ thú.", price: 4500, currency: "xu", badge: "HOT", timer: "", icon: "🦊", rarity: "orange", image: "/assets/Naruto.png" },
    { id: "tank_blackpanther", tab: "tank", name: "Tank Black Panther", desc: "Xông vào xé nát kẻ địch. Sát thủ bóng đêm.", price: 2500, currency: "xu", badge: "SALE", timer: "", icon: "🐆", rarity: "purple", image: "/assets/BlackPantherbg.png" },
    { id: "tank_ichigo", tab: "tank", name: "Tank Ichigo", desc: "Tử Thần Bankai, chém Nguyệt Nha Thiên Xung.", price: 4000, currency: "xu", badge: "HOT", timer: "", rarity: "orange", image: "/assets/Ichigo.png" },
    { id: "tank_quancong", tab: "tank", name: "Tank Quan Công", desc: "Võ thần dũng mãnh, múa Thanh Long Yển Nguyệt.", price: 3800, currency: "xu", badge: "", timer: "", rarity: "orange", image: "/assets/Quancong.png" },
    { id: "tank_zoro", tab: "tank", name: "Tank Zoro", desc: "Thợ săn hải tặc, Tam Kiếm Phái Vô Địch.", price: 4200, currency: "xu", badge: "", timer: "", rarity: "orange", image: "/assets/Zoro.png" },
    { id: "tank_phuonghoanglua", tab: "tank", name: "Tank Phượng Hoàng Lửa", desc: "Tái sinh từ đống tro tàn, thiêu rụi kẻ thù.", price: 5000, currency: "xu", badge: "NEW", timer: "", rarity: "orange", image: "/assets/Phuonghoanglua.png" },
    { id: "tank_lubo", tab: "tank", name: "Tank Lữ Bố", desc: "Chiến thần vô song, vô địch thiên hạ.", price: 5500, currency: "xu", badge: "HOT", timer: "", rarity: "orange", image: "/assets/Lubo.png" },
    { id: "tank_thachsanh", tab: "tank", name: "Tank Thạch Sanh", desc: "Anh hùng thần thoại, giáng rìu chẻ đôi núi.", price: 3000, currency: "xu", badge: "SALE", timer: "", rarity: "purple", image: "/assets/Thachsanh.png" },
    { id: "tank_gundam", tab: "tank", name: "Tank Gundam", desc: "Cỗ máy chiến đấu tối thượng, pháo laser dải ngân hà.", price: 6000, currency: "xu", badge: "NEW", timer: "", rarity: "orange", image: "/assets/Gundam.png" },
    { id: "tank_trieuvan", tab: "tank", name: "Tank Triệu Vân", desc: "Thường Sơn Triệu Tử Long. Bạch Long Thương vạn người không địch nổi.", price: 5200, currency: "xu", badge: "HOT", timer: "", rarity: "orange", image: "/assets/tv.png" },
    // Tab: skin
    { id: "skin_firehawk", tab: "skin", name: "Skin Rồng Lửa", desc: "Hiệu ứng lửa bùng cháy cực đỉnh", price: 499, currency: "xu", badge: "HOT", timer: "", icon: "🔥", rarity: "orange" },
    { id: "skin_icewolf", tab: "skin", name: "Skin Sói Băng", desc: "Màu xanh lạnh toát, hiệu ứng tuyết rơi", price: 399, currency: "xu", badge: "NEW", timer: "", icon: "❄️", rarity: "purple" },
    { id: "skin_thunder", tab: "skin", name: "Skin Sấm Sét", desc: "Hiệu ứng điện quanh thân tank", price: 299, currency: "xu", badge: "", timer: "", icon: "⚡", rarity: "blue" },
    // Tab: nguyen_lieu
    { id: "mat_lua", tab: "nguyen_lieu", name: "Mảnh Lửa", desc: "Nguyên liệu cơ bản để chế tạo", price: 50, currency: "xu", badge: "", timer: "", icon: "🔮", rarity: "white" },
    { id: "mat_bac", tab: "nguyen_lieu", name: "Mảnh Bạc", desc: "Tăng chất lượng vật phẩm chế tạo", price: 80, currency: "xu", badge: "", timer: "", icon: "💠", rarity: "green" },
    { id: "mat_vang", tab: "nguyen_lieu", name: "Mảnh Vàng", desc: "Nguyên liệu cao cấp, vật phẩm hiếm", price: 200, currency: "xu", badge: "", timer: "", icon: "🌟", rarity: "blue" },
    { id: "thuy_tinh_moonlight", tab: "nguyen_lieu", name: "Thủy Tinh Moonlight", desc: "Nguyên liệu nâng cấp đặc biệt", price: 100, currency: "xu", badge: "", timer: "", icon: "🌙", rarity: "blue" },
    { id: "thach_anh_mat_troi", tab: "nguyen_lieu", name: "Thạch Anh Mặt Trời", desc: "Nguyên liệu nâng cấp cực hiếm", price: 150, currency: "xu", badge: "", timer: "", icon: "☀️", rarity: "orange" },
    { id: "manh_naruto", tab: "nguyen_lieu", name: "Mảnh Naruto", desc: "Thu thập đủ 100 mảnh để đổi Tank Naruto", price: 200, currency: "xu", badge: "", timer: "", icon: "🍃", image: "/assets/Naruto.png", rarity: "purple" },
    { id: "manh_kurumi", tab: "nguyen_lieu", name: "Mảnh Kurumi", desc: "Thu thập đủ 100 mảnh để đổi Tank Kurumi", price: 200, currency: "xu", badge: "", timer: "", icon: "🔮", image: "/assets/Kurumi.png", rarity: "purple" },
    { id: "manh_blackpanther", tab: "nguyen_lieu", name: "Mảnh Black Panther", desc: "Thu thập đủ 100 mảnh để đổi Tank Black Panther", price: 200, currency: "xu", badge: "", timer: "", icon: "🐆", image: "/assets/BlackPantherbg.png", rarity: "purple" },
    { id: "manh_gundam", tab: "nguyen_lieu", name: "Mảnh Gundam", desc: "Thu thập đủ 100 mảnh để đổi Tank Gundam", price: 300, currency: "xu", badge: "HOT", timer: "", rarity: "orange", image: "/assets/Gundam.png" },
    { id: "manh_lubo", tab: "nguyen_lieu", name: "Mảnh Lữ Bố", desc: "Thu thập đủ 100 mảnh để đổi Tank Lữ Bố", price: 250, currency: "xu", badge: "", timer: "", rarity: "orange", image: "/assets/Lubo.png" },
    { id: "manh_phuonghoanglua", tab: "nguyen_lieu", name: "Mảnh Phượng Hoàng Lửa", desc: "Thu thập đủ 100 mảnh để đổi Tank Phượng Hoàng Lửa", price: 250, currency: "xu", badge: "", timer: "", rarity: "orange", image: "/assets/Phuonghoanglua.png" },
  ];

  /**
   * MỞ CỬA HÀNG — Giống hệt BangBang gốc
   */
  public openShop(userData: UserData | null, onBuy?: (itemId: string, type: string, quantity: number) => void) {
    let activeTab = "do_cu";
    let subTab = "all";
    let currentPage = 1;
    const ITEMS_PER_PAGE = 6;

    const TABS = [
      { id: "do_cu", label: "ĐỒ CŨ" },
      { id: "tank", label: "TANK" },
      { id: "skin", label: "SKIN" },
      { id: "trang_tri", label: "TRANG TRỊ" },
      { id: "trang_bi", label: "TRANG BỊ" },
      { id: "yp", label: "YP" },
      { id: "nguyen_lieu", label: "NGUYÊN LIỆU" },
      { id: "tho_tua", label: "THỌ TỬA" },
    ];

    const render = () => {
      let filtered = this.ITEM_CATALOG.filter(i => i.tab === activeTab);
      if (subTab === "sale") filtered = filtered.filter(i => i.badge === "SALE");
      if (subTab === "xu_khoa") filtered = filtered.filter(i => i.currency === "xu_khoa");

      const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
      if (currentPage > totalPages) currentPage = 1;
      const pageItems = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

      const ud = userData;
      const coins = ud?.coins || 0;
      const silver = ud?.silver || 0;
      const diamonds = ud?.diamonds || 0;
      const level = ud?.level || 1;
      const displayName = ud?.displayName || "Khách";
      const exp = ud?.exp || 0;

      const tabsHTML = TABS.map(t => `
        <div class="sp-tab ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}">${t.label}</div>
      `).join("");

      const badgeColor: Record<string, string> = {
        "HOT": "#ff1744", "NEW": "#00c853", "SALE": "#ff6d00", "CÓ HẠN": "#aa00ff", "GIỚI HẠN": "#2962ff"
      };

      const itemsHTML = pageItems.map(item => {
        let displayTimer = item.timer ? `<div class="sp-timer-v2">${item.timer}</div>` : '';
        if (!displayTimer && item.badge) displayTimer = `<div class="sp-timer-v2">Còn lại 3Ngày</div>`;
        return `
            <div class="sp-item-card-v2 rarity-${item.rarity || 'white'}" data-id="${item.id}">
              <div class="sp-item-top-v2" style="background: ${item.rarity === 'legendary' ? '#e74c3c' : item.rarity === 'epic' ? '#9b59b6' : item.rarity === 'rare' ? '#3498db' : '#e67e22'};">
                <div class="sp-item-name-v2">${item.name}</div>
                <button class="sp-os-btn">🔍 QUAN SÁT</button>
                ${(item as any).salePrice || item.badge === 'SALE' || item.badge === 'HOT' ? `<div class="sp-ribbon-tl ${item.badge === 'HOT' ? 'red' : 'orange'}">${item.badge || 'SALE'}</div>` : ''}
                ${item.badge === 'CÓ HẠN' || item.badge === 'GIỚI HẠN' || item.badge === 'NEW' ? `<div class="sp-ribbon-tr ${item.badge === 'NEW' ? 'green' : 'purple'}">${item.badge}</div>` : ''}
              </div>
              <div class="sp-item-body-v2">
                ${displayTimer}
                <div class="sp-item-content-v2">
                  <div class="sp-icon-box-v2" style="display:flex; justify-content:center; align-items:center;">${(item as any).image
                    ? (item.id.startsWith('egg_') 
                        ? `<div class="egg-shell">
                             <img src="${(item as any).image}" class="egg-tank-img" onerror="this.style.display='none'" />
                           </div>`
                        : `<div class="item-img-wrap" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
                             <img src="${(item as any).image}" class="item-display-img" onerror="this.style.display='none'" style="max-width: 80px; max-height: 80px; object-fit: contain; filter: drop-shadow(0 5px 8px rgba(0,0,0,0.6));" />
                           </div>`)
                    : `<div style="font-size: 32px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));">${item.icon}</div>`
                  }</div>
                  <div class="sp-desc-v2">${item.desc.replace(/\n/g, '<br>')}</div>
                </div>
                <div class="sp-price-row-v2">
                  <div class="sp-price-col-v2">
                    ${(item as any).salePrice ? `<div class="sp-old-price-v2"><span class="price-strike">${(item as any).salePrice}</span></div>` : '<div class="sp-old-price-v2" style="visibility:hidden"><span class="price-strike">0</span></div>'}
                    <div class="sp-new-price-v2"><span class="gold-bar"></span> ${item.price}</div>
                  </div>
                  <div class="sp-btns-v2">
                    <button class="sp-btn-buy-v2" data-id="${item.id}">🛒 MUA</button>
                    <button class="sp-btn-gift-v2" data-id="${item.id}">🎁 TẶNG</button>
                  </div>
                </div>
              </div>
            </div>
        `
      }).join("") || `<div class="sp-empty">Không có vật phẩm nào trong danh mục này.</div>`;

      // Pagination matching Bang Bang
      const pages = Array.from({length:totalPages}, (_,i) => `
        <span class="sp-page-v2 ${i+1===currentPage?'active':''}" data-p="${i+1}">${i+1}</span>
      `).join("");

      const isInitial = !this.container.querySelector(".sp-box-v2");

      if (isInitial) {
        this.container.innerHTML = `
          <div class="modal-overlay">
            <div class="sp-box-v2">
              <button class="sp-close-v2">✖</button>
              <div class="sp-header-tab">SHOP</div>
              
              <div class="sp-main-v2">
                <!-- LEFT EXPERT PANEL — Giống BangBang gốc -->
                <div class="sp-left-v2">
                  <!-- Level badge góc trên trái -->
                  <div class="sp-lv-badge">
                    <span class="sp-lv-num">${level}</span>
                  </div>
                  <!-- Tên nhân vật -->
                  <div class="sp-char-name">${displayName}</div>

                  <!-- Avatar nhân vật -->
                  <div class="sp-avatar-wrap">
                    <img src="/assets/avt_default.png" class="sp-avatar-img" />
                    <div class="sp-vip-tag">VIP ${Math.min(10, Math.max(1, Math.floor(level / 3) + 1))}</div>
                  </div>

                  <!-- Tiền tệ -->
                  <div class="sp-l-currencies">
                    <div class="sp-curr-row"><span class="sp-c-icon">Xu</span><span class="sp-c-val">${coins.toLocaleString()}</span></div>
                    <div class="sp-curr-row"><span class="sp-c-icon">Xu Kh...</span><span class="sp-c-val">${diamonds.toLocaleString()}</span></div>
                    <div class="sp-curr-row"><span class="sp-c-icon">Bạc</span><span class="sp-c-val">${silver.toLocaleString()}</span></div>
                  </div>

                  <button class="sp-btn-nap sp-recharge-btn">💰 TỚ MUỐN NẠP TIỀN</button>
                  <div class="sp-l-actions">
                    <button class="sp-btn-kho sp-kho-btn">💎 KHO</button>
                  </div>
                </div>

                <!-- RIGHT PANEL -->
                <div class="sp-right-v2">
                  <!-- Main Category Tabs -->
                  <div class="sp-rtabs-v2">${tabsHTML.replace(/sp-tab/g, 'sp-rtab-v2')}</div>
                  
                  <!-- Inner Blue Border Area -->
                  <div class="sp-inner-v2">
                    <div class="sp-subtabs-v2">
                      <div class="sp-subtab-v2 ${subTab==='all'?'active':''}" data-sub="all">Toàn bộ</div>
                      <div class="sp-subtab-v2 ${subTab==='sale'?'active':''}" data-sub="sale">SALE</div>
                      <div class="sp-subtab-v2 ${subTab==='xu_khoa'?'active':''}" data-sub="xu_khoa">Xu Khóa</div>
                    </div>
                    
                    <div class="sp-grid-v2">${itemsHTML}</div>
                    
                    <div class="sp-pagination-v2">
                      <button class="sp-arrow-v2" data-dir="prev">◀</button>
                      ${pages}
                      <button class="sp-arrow-v2" data-dir="next">▶</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
        this.container.style.display = "block";
      } else {
        const rtabsOpts = this.container.querySelector(".sp-rtabs-v2");
        if (rtabsOpts) rtabsOpts.innerHTML = tabsHTML.replace(/sp-tab/g, 'sp-rtab-v2');
        const subTabsOpts = this.container.querySelector(".sp-subtabs-v2");
        if (subTabsOpts) {
          subTabsOpts.innerHTML = `
                      <div class="sp-subtab-v2 ${subTab==='all'?'active':''}" data-sub="all">Toàn bộ</div>
                      <div class="sp-subtab-v2 ${subTab==='sale'?'active':''}" data-sub="sale">SALE</div>
                      <div class="sp-subtab-v2 ${subTab==='xu_khoa'?'active':''}" data-sub="xu_khoa">Xu Khóa</div>
          `;
        }
        const gridOpts = this.container.querySelector(".sp-grid-v2");
        if (gridOpts) gridOpts.innerHTML = itemsHTML;
        const pagOpts = this.container.querySelector(".sp-pagination-v2");
        if (pagOpts) {
          pagOpts.innerHTML = `
                      <button class="sp-arrow-v2" data-dir="prev">◀</button>
                      ${pages}
                      <button class="sp-arrow-v2" data-dir="next">▶</button>
          `;
        }
      }


      // === BIND STATIC EVENTS ONCE ===
      if (isInitial) {
        this.container.querySelector(".sp-close-v2")?.addEventListener("click", () => this.close());
        this.container.querySelector(".sp-recharge-btn")?.addEventListener("click", () => {
          alert("Liên hệ admin để nạp tiền!");
        });
        this.container.querySelector(".sp-kho-btn")?.addEventListener("click", () => {
          this.close();
          this.openInventory(userData);
        });
      }

      // === BIND DYNAMIC EVENTS EVERY RENDER ===

      this.container.querySelectorAll(".sp-rtab-v2").forEach(tab => {
        tab.addEventListener("click", () => {
          activeTab = tab.getAttribute("data-tab") || "do_cu";
          currentPage = 1;
          render();
        });
      });

      this.container.querySelectorAll(".sp-subtab-v2").forEach(tab => {
        tab.addEventListener("click", () => {
          subTab = tab.getAttribute("data-sub") || "all";
          currentPage = 1;
          render();
        });
      });

      this.container.querySelectorAll(".sp-page-v2").forEach(p => {
        p.addEventListener("click", () => {
          currentPage = parseInt(p.getAttribute("data-p") || "1");
          render();
        });
      });

      this.container.querySelectorAll(".sp-arrow-v2").forEach(btn => {
        btn.addEventListener("click", () => {
          const dir = btn.getAttribute("data-dir");
          if (dir === "prev" && currentPage > 1) { currentPage--; render(); }
          if (dir === "next" && currentPage < totalPages) { currentPage++; render(); }
        });
      });

      this.container.querySelectorAll(".sp-btn-buy-v2").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const id = (e.currentTarget as HTMLElement).getAttribute("data-id")!;
          const item = this.ITEM_CATALOG.find(i => i.id === id);
          if (!item) return;

          // Hiển thị Popup xác nhận mua có chọn số lượng
          let quantity = 1;
          const confirmOverlay = document.createElement("div");
          confirmOverlay.className = "modal-overlay popup-top";
          confirmOverlay.style.zIndex = "999";

          const updateBox = () => {
            const price = (item.price || 0) * quantity;
            confirmOverlay.innerHTML = `
              <div class="modal-box sp-confirm-box" style="width:340px; height:auto !important; min-height:0 !important; padding:0; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 0 20px rgba(0,0,0,0.5); position:relative; border: 4px solid #f0f0f0;">
                <button class="sp-close-v2 btn-cancel" style="position:absolute; right:-10px; top:-10px; z-index:10;">✖</button>
                
                <!-- Header: Silver bar -->
                <div style="background: linear-gradient(180deg, #e0e0e0, #bdbdbd); color: #fff; font-weight: 900; text-align: center; padding: 6px 0; border-radius: 8px 8px 0 0; text-shadow: 1px 1px 2px #555; font-size: 14px; letter-spacing: 1px; border-bottom: 2px solid #ccc;">
                  XÁC NHẬN MUA ?
                </div>
                
                <!-- Body -->
                <div style="padding:15px 25px 20px; display:flex; flex-direction:column; align-items:center; background: radial-gradient(circle, #85c1e9 0%, #3498db 100%);">
                  
                  <div style="width: 100px; height: 100px; background: rgba(255,255,255,0.2); border-radius: 12px; display:flex; justify-content:center; align-items:center; box-shadow: inset 0 0 10px rgba(0,0,0,0.2), 0 4px 6px rgba(0,0,0,0.1); border: 2px solid #5dade2; margin-bottom: 10px;">
                    ${(item as any).image 
                      ? (item.id.startsWith("egg_") 
                          ? `<div class="egg-shell" style="transform: scale(0.85);"><img src="${(item as any).image}" class="egg-tank-img" onerror="this.style.display='none'" /></div>`
                          : `<div class="inv-img-wrap" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; transform: scale(0.9);">
                               <img src="${(item as any).image}" class="item-display-img" onerror="this.style.display='none'" style="max-width: 80%; max-height: 80%; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5));" />
                             </div>`)
                      : `<div style="font-size:50px; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.4));">${item.icon}</div>`}
                  </div>
                  
                  <div style="color:#fff; font-weight:900; font-size:16px; text-shadow:1px 1px 3px rgba(0,0,0,0.6); margin-bottom: 15px;">${item.name}</div>
                  
                  <!-- Quality Row -->
                  <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom: 10px;">
                    <div style="color:#fff; font-weight:900; font-size:12px; text-shadow:1px 1px 1px #000;">SỐ LƯỢNG MUA</div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <button class="qty-btn minus" style="background: linear-gradient(180deg, #81c784, #388e3c); border:1px solid #1b5e20; color:#fff; width:22px; height:22px; border-radius:50%; cursor:pointer; font-weight:900; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 4px rgba(0,0,0,0.3); font-size:16px;">-</button>
                      
                      <div style="background: linear-gradient(180deg, #4fc3f7, #0288d1); border: 2px solid #b3e5fc; border-radius: 12px; width: 60px; height: 24px; display: flex; justify-content: center; align-items: center; box-shadow: inset 0 2px 4px rgba(0,0,0,0.2);">
                        <span style="color:#fff; font-size:14px; font-weight:900; text-shadow:1px 1px 1px #000;">${quantity}</span>
                      </div>
                      
                      <button class="qty-btn plus" style="background: linear-gradient(180deg, #ffb74d, #f57c00); border:1px solid #e65100; color:#fff; width:22px; height:22px; border-radius:50%; cursor:pointer; font-weight:900; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 4px rgba(0,0,0,0.3); font-size:16px;">+</button>
                    </div>
                  </div>
                  
                  <!-- Price Row -->
                  <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom: 15px;">
                    <div style="color:#fff; font-weight:900; font-size:12px; text-shadow:1px 1px 1px #000;">CẦN TRẢ</div>
                    <div style="background: linear-gradient(180deg, #4fc3f7, #0288d1); border: 2px solid #b3e5fc; border-radius: 12px; width: 120px; height: 26px; display: flex; align-items: center; justify-content: space-between; padding: 0 8px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.2);">
                      <div style="display:flex; align-items:center; font-size:11px; font-weight:900; color:#fff;"><span style="font-size:14px; margin-right:4px;">🪙</span>Xu</div>
                      <span style="color:#fff; font-size:14px; font-weight:900; text-shadow:1px 1px 1px #000;">${price.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <!-- Gift Toggle -->
                  <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-top:5px; background: rgba(0,0,0,0.1); border-radius: 12px; padding: 4px 10px; box-sizing: border-box; border: 1px solid rgba(255,255,255,0.2);">
                    <label style="color:#fff; font-weight:900; font-size:11px; text-shadow:1px 1px 1px #000; cursor:pointer; display:flex; align-items:center; gap:6px;">
                      <input type="checkbox" style="accent-color:#ff9800; transform:scale(1.2);"> TẶNG BẠN BÈ, NGƯỜI THƯƠNG NHA
                    </label>
                  </div>
                </div>

                <!-- Footer (Bọc màu trắng) -->
                <div style="background:#fff; padding: 10px; display:flex; justify-content:center; align-items:center;">
                  <button class="btn-confirm" style="padding: 8px 30px; background: linear-gradient(180deg, #ffb74d, #f57c00, #e65100); color: #fff; border: 2px solid #ffcc80; border-radius: 20px; cursor: pointer; font-weight: 900; font-size: 14px; text-transform: uppercase; text-shadow: 1px 1px 2px rgba(0,0,0,0.4); box-shadow: 0 4px 6px rgba(0,0,0,0.3); transition: transform 0.1s;">
                    XÁC NHẬN MUA
                  </button>
                </div>
              </div>
            `;

            confirmOverlay.querySelector(".minus")?.addEventListener("click", () => {
              if (quantity > 1) { quantity--; updateBox(); }
            });
            confirmOverlay.querySelector(".plus")?.addEventListener("click", () => {
              if (quantity < 99) { quantity++; updateBox(); }
            });
            confirmOverlay.querySelector(".btn-cancel")?.addEventListener("click", () => {
              confirmOverlay.remove();
            });
            confirmOverlay.querySelector(".btn-confirm")?.addEventListener("click", async () => {
              confirmOverlay.remove();

              // Mua item (kể cả trứng tank cũng mua vào túi đồ)
              // Mua item thông thường
              if (onBuy) onBuy(item.id, "buy", quantity);
              else alert("✅ Đã mua x" + quantity + ' "' + item.name + '" với giá 🟡 ' + price + " xu!");
            });
          };

          updateBox();
          this.container.appendChild(confirmOverlay);
        });
      });

      this.container.querySelectorAll(".sp-btn-gift-v2").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const id = (e.currentTarget as HTMLElement).getAttribute("data-id")!;
          const item = this.ITEM_CATALOG.find(i => i.id === id);
          alert(`🎁 Tặng "${item?.name}" cho bạn bè đang phát triển!`);
        });
      });
    };

    render();
  }

  /**
   * MỞ KHO ĐỒ (INVENTORY) — Giống hệt BangBang gốc
   */
  public openInventory(userData: UserData | null) {
    if (!userData) {
      alert("Khách không thể vào kho đồ!");
      return;
    }

    let activeTab = "yp";
    let currentPage = 1;
    let selectedItemId: string | null = null;
    let isOpeningBox = false;
    const ITEMS_PER_PAGE = 36;

    const INV_TABS = [
      { id: "yp", label: "VP" },
      { id: "nguyen_lieu", label: "NGUYÊN LIỆU" },
      { id: "thoi_trang", label: "THỜI TRANG" },
      { id: "trang_tbi", label: "TRANG BỊ" },
      { id: "thanh_tich", label: "THÀNH TÍCH" },
      { id: "phun", label: "PHUN" },
    ];

    const render = () => {
      const realItems = Object.keys(userData.inventory || {}).map(key => {
        const catalogItem = this.ITEM_CATALOG.find(i => i.id === key);
        let icon = catalogItem ? catalogItem.icon : "📦";
        let rarity = catalogItem ? catalogItem.rarity : "white";
        // Map Shop tab "do_cu" -> "yp". Shop Tab "nguyen_lieu" -> "nguyen_lieu". Default "yp".
        let tab = "yp";
        if (catalogItem) {
          if (catalogItem.tab === "nguyen_lieu") tab = "nguyen_lieu";
        }
        const image = (catalogItem as any)?.image;
        return { id: key, tab, icon, qty: userData.inventory[key], rarity, name: catalogItem?.name || "Vật Phẩm Lạ", image };
      }).filter(item => item.qty > 0);

      const FULL_INV = [...realItems];
      const filtered = FULL_INV.filter(i => i.tab === activeTab);
      const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
      if (currentPage > totalPages) currentPage = 1;
      const pageItems = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

      const ud = userData;
      const coins = ud?.coins || 0;
      const silver = ud?.silver || 0;
      const diamonds = ud?.diamonds || 0;
      const level = ud?.level || 1;
      const displayName = ud?.displayName || "Khách";
      const exp = ud?.exp || 0;

      const tabsHTML = INV_TABS.map(t => `
        <div class="inv-tab ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}">${t.label}</div>
      `).join("");

      // Độn thêm ô trống cho đủ 20 slot mỗi trang
      const gridCells = [];
      for (let i = 0; i < ITEMS_PER_PAGE; i++) {
        const it = pageItems[i];
        if (it) {
          const isSelected = it.id === selectedItemId ? "selected" : "";
          gridCells.push(`
            <div class="inv-cell rarity-${it.rarity} ${isSelected}" data-id="${it.id}">
              <div class="inv-c-icon">
                ${(it as any).image 
                  ? (it.id.startsWith('egg_')
                      ? `<div class="egg-shell" style="transform: scale(0.5);"><img src="${(it as any).image}" class="egg-tank-img" onerror="this.style.display='none'" /></div>`
                      : `<div class="inv-img-wrap" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; transform: scale(0.85);">
                           <img src="${(it as any).image}" class="item-display-img" onerror="this.style.display='none'" style="max-width: 100%; max-height: 100%; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5));" />
                         </div>`)
                  : `<div style="transform: scale(1); filter: drop-shadow(0 2px 2px rgba(0,0,0,0.4));">${it.icon}</div>`}
              </div>
              <div class="inv-c-qty">${it.qty}</div>
              ${isSelected ? `
                <div class="inv-cell-actions-v2">
                  <button class="inv-act-btn-v2 inv-act-use ${it.id.startsWith("manh_") && it.qty < 100 ? "btn-disabled" : ""}" data-id="${it.id}">
                    ${it.id.startsWith("manh_") ? (it.qty >= 100 ? "Ghép" : "Thiếu") : "Xài"}
                  </button>
                  <button class="inv-act-btn-v2 inv-act-sell" data-id="${it.id}">Bán</button>
                </div>
              ` : ''}
            </div>
          `);
        } else {
          gridCells.push(`<div class="inv-cell empty"><div style="font-size:30px; color:rgba(255,255,255,0.2);">?</div></div>`);
        }
      }

      const isInitial = !this.container.querySelector(".inv-box-v2");

      if (isInitial || isOpeningBox) {
        this.container.innerHTML = `
          <div class="modal-overlay">
            <div class="inv-box-v2">
              <div class="inv-title-badge-v2">KHO</div>
              <button class="inv-close-btn-v2 modal-close sp-close-v2">✖</button>
              
              <div class="inv-main-v2">
                <div class="inv-left-v2">
                  <div class="inv-char-top-v2">
                    <div class="inv-brand-level"></div>
                    <div class="inv-char-name-v2">${displayName}</div>
                    <div class="inv-vip-v2">VIP ${Math.min(10, Math.max(1, Math.floor(level / 3) + 1))}</div>
                  </div>
                  
                  <div class="inv-avatar-v2">
                    <img src="/assets/avt_default.png" onerror="this.style.display='none'" />
                  </div>
                  
                  <div class="inv-exp-row-v2">
                    <span class="inv-exp-lbl">EXP</span>
                    <div class="inv-exp-bar-v2">
                      <div class="inv-exp-fill-v2" style="width:${Math.min(100, (exp / (level * 100)) * 100)}%"></div>
                      <span class="inv-exp-data-v2">${exp}/${level * 100}</span>
                    </div>
                  </div>
                  
                  <div class="inv-stats-v2">
                    <div class="inv-stat-row-v2"><span class="inv-sl-lbl">VÀO GUILD</span><span class="inv-sl-val">Chưa có</span></div>
                    <div class="inv-stat-row-v2"><span class="inv-sl-lbl">THẮNG</span><span class="inv-sl-val">17223</span></div>
                    <div class="inv-stat-row-v2"><span class="inv-sl-lbl">CHẠY</span><span class="inv-sl-val">2%</span></div>
                    <div class="inv-stat-row-v2"><span class="inv-sl-lbl">XH NGÀY</span><span class="inv-sl-val">Giải Team: 0</span></div>
                  </div>
                </div>

                <div class="inv-right-v2">
                  <div class="inv-tabs-v2">
                    ${tabsHTML}
                  </div>
                  
                  <div class="inv-grid-wrap-v2">
                    <div class="inv-items-grid-v2">
                      ${gridCells.join("")}
                    </div>
                  </div>
                  
                  <div class="inv-footer-v2">
                    <div class="inv-wallet-v2">
                      <div class="inv-curr-v2"><span class="ic-xu"></span> Xu: <span class="val">${coins.toLocaleString()}</span></div>
                      <div class="inv-curr-v2"><span class="ic-xukhoa"></span> Xu khóa: <span class="val">${diamonds.toLocaleString()}</span></div>
                      <div class="inv-curr-v2"><span class="ic-bac"></span> Bạc: <span class="val">${silver.toLocaleString()}</span></div>
                    </div>
                    
                    <div class="inv-paginator-v2">
                      <button class="inv-p-btn" data-dir="prev">◀</button>
                      <div class="inv-p-text">${currentPage}/${totalPages}</div>
                      <button class="inv-p-btn" data-dir="next">▶</button>
                    </div>

                    <div class="inv-actions-v2">
                      <div style="position: absolute; right: 290px; bottom: 8px;">
                        <button class="btn-mo-het-v2">MỞ HẾT</button>
                      </div>
                      <button class="btn-sap-xep-v2">SẮP XẾP TÚI</button>
                      <button class="btn-ban-vp-v2">BÁN VP</button>
                      <button class="btn-den-shop-v2">ĐẾN SHOP</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          ${isOpeningBox ? `
            <div class="bb-reward-popup active">
              <div class="bb-rp-box shake">🎁</div>
            </div>
          ` : ''}
        `;
        this.container.style.display = "block";
      } else {
        const tabsOpts = this.container.querySelector(".inv-tabs-v2");
        if (tabsOpts) tabsOpts.innerHTML = tabsHTML;
        const gridOpts = this.container.querySelector(".inv-items-grid-v2");
        if (gridOpts) gridOpts.innerHTML = gridCells.join("");
        const pagOpts = this.container.querySelector(".inv-paginator-v2");
        if (pagOpts) {
          pagOpts.innerHTML = `
            <button class="inv-p-btn" data-dir="prev">◀</button>
            <div class="inv-p-text">${currentPage}/${totalPages}</div>
            <button class="inv-p-btn" data-dir="next">▶</button>
          `;
        }
      }

      // EVENTS
      if (isInitial || isOpeningBox) {
        this.container.querySelector(".sp-close-v2")?.addEventListener("click", () => {
          this.close();
        });
        this.container.querySelector(".btn-sap-xep-v2")?.addEventListener("click", () => alert("Đã sắp xếp túi đồ!"));
        this.container.querySelector(".btn-ban-vp-v2")?.addEventListener("click", () => alert("Tính năng Bán VP sắp ra mắt!"));
        this.container.querySelector(".btn-den-shop-v2")?.addEventListener("click", () => {
          this.close();
          this.openShop(userData);
        });
      }

      this.container.querySelectorAll(".inv-tab").forEach(tab => {
        tab.addEventListener("click", () => {
          activeTab = tab.getAttribute("data-tab") || "yp";
          currentPage = 1;
          render();
        });
      });

      this.container.querySelectorAll(".inv-p-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const dir = btn.getAttribute("data-dir");
          if (dir === "prev" && currentPage > 1) { currentPage--; render(); }
          if (dir === "next" && currentPage < totalPages) { currentPage++; render(); }
        });
      });

      // Lắng nghe click chọn item
      this.container.querySelectorAll(".inv-cell:not(.empty)").forEach(cell => {
        cell.addEventListener("click", (e) => {
          // Nếu click vào nút Xài/Bán thì không xử lý chọn
          if ((e.target as HTMLElement).classList.contains("inv-act-btn-v2")) return;
          const clickedId = cell.getAttribute("data-id");
          if (selectedItemId === clickedId) {
            selectedItemId = null; // Bỏ chọn nếu click lần 2
          } else {
            selectedItemId = clickedId;
          }
          render();
        });
      });

      // Nút "Xài" trên ô item → Mở popup DÙNG hoặc Ghép Mảnh
      this.container.querySelectorAll(".inv-act-use").forEach(btn => {
        btn.addEventListener("click", async (e) => {
          e.stopPropagation();
          const id = (e.currentTarget as HTMLElement).getAttribute("data-id")!;
          
          if (id.startsWith("manh_")) {
            const qty = userData.inventory?.[id] || 0;
            if (qty < 100) return alert("Cần tối thiểu 100 mảnh để Ghép Tank!");

            const confirmMerge = confirm("Bạn có chắc muốn dùng 100 mảnh để Ghép Tank Vĩnh Viễn?");
            if (!confirmMerge) return;

            try {
              const res = await fetch("http://localhost:2567/api/inventory/merge", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ username: userData.username, fragmentId: id })
              });
              const data = await res.json();
              if (data.success) {
                  Object.assign(userData, data.updatedUser); // Update local state

                  const catalogItem = this.ITEM_CATALOG.find(i => i.id === data.tankId || i.id === `tank_${data.tankId}`);
                  const tankName = catalogItem?.name || data.tankId;
                  const tankImage = catalogItem?.image || `/assets/${data.tankId.charAt(0).toUpperCase() + data.tankId.slice(1)}.png`;
                  
                  await this.showTankUnlockPopup(tankName, tankImage);
                  render(); // Re-render túi đồ
              } else {
                  alert("❌ " + data.error);
              }
            } catch (err) {
               console.error(err);
               alert("Lỗi kết nối Server ghép mảnh!");
            }
          } else {
            this.showUseItemPopup(userData, id, render);
          }
        });
      });

      // Nút "Bán" trên ô item
      this.container.querySelectorAll(".inv-act-sell").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = (e.currentTarget as HTMLElement).getAttribute("data-id")!;
          const catalogItem = this.ITEM_CATALOG.find(i => i.id === id);
          const sellPrice = Math.floor((catalogItem?.price || 50) * 0.3);
          const qty = userData.inventory?.[id] || 0;
          if (qty <= 0) return;
          const ok = confirm("Bán 1x \"" + (catalogItem?.name || "Vật phẩm") + "\" với giá " + sellPrice + " Xu?");
          if (ok) {
            userData.inventory[id] = Math.max(0, (userData.inventory[id] || 0) - 1);
            if (userData.inventory[id] <= 0) delete userData.inventory[id];
            userData.coins = (userData.coins || 0) + sellPrice;
            if (!userData.inventory[id]) selectedItemId = null;
            render();
          }
        });
      });

      // Bấm nút Mở Hộp
      this.container.querySelector(".inv-btn-open")?.addEventListener("click", async () => {
        if (!selectedItemId || !selectedItemId.includes("hop")) {
          return alert("Vui lòng chọn 1 Hộp Quà/Truyện Tranh để mở!");
        }

        isOpeningBox = true;
        render(); // Kích hoạt UI hộp rung lắc

        try {
          const res = await fetch("http://localhost:2567/api/inventory/open", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: userData.username, boxId: selectedItemId })
          });
          const data = await res.json();

          await new Promise(resolve => setTimeout(resolve, 1200)); // Đợi animation lắc 1.2s

          isOpeningBox = false;
          if (data.success) {
            Object.assign(userData, data.updatedUser); // Update state local

            if (data.isJackpot) {
              console.log(`[Hệ Thống] Người chơi ${userData.displayName} vừa Mở Hộp trúng ${data.reward.name}!`);
              alert(`🎉 JACKPOT! BẠN VỪA MỞ ĐƯỢC: ${data.reward.name.toUpperCase()}`);
            } else {
              alert(`Mở hộp thành công: Nhận được ${data.reward.name}`);
            }

            // Nếu hộp đã mở hết (qty = 0/bay khỏi map), bỏ chọn
            if (!userData.inventory[selectedItemId]) selectedItemId = null;
          } else {
            alert(`❌ Lỗi: ${data.error}`);
          }
          render();
        } catch (err) {
          isOpeningBox = false;
          render();
          alert("Lỗi kết nối Server Gacha!");
        }
      });
    };

    render();
  }

  /**
   * POPUP "DÙNG" VẬT PHẨM — Giống hệt BangBang gốc
   * Hiện popup bo viền xanh dương với icon item, chọn số lượng, nút OK
   */
  private showUseItemPopup(userData: UserData, itemId: string, rerender: () => void) {
    const catalogItem = this.ITEM_CATALOG.find(i => i.id === itemId);
    const itemName = catalogItem?.name || "Vật Phẩm";
    const itemIcon = catalogItem?.icon || "📦";
    const maxQty = userData.inventory?.[itemId] || 0;
    if (maxQty <= 0) return;

    let quantity = 1;

    const popup = document.createElement("div");
    popup.className = "modal-overlay popup-top";
    popup.style.zIndex = "9999";

    const updatePopup = () => {
      popup.innerHTML = `
        <div class="use-popup-box">
          <div class="use-popup-header">DÙNG</div>
          <div class="use-popup-body">
            <div class="use-popup-item-row">
              <div class="use-popup-icon">${itemIcon}</div>
              <div class="use-popup-info">
                <div class="use-popup-label">Chọn số lượng dùng</div>
                <div class="use-popup-stock">Có: ${maxQty}</div>
              </div>
            </div>
            <div class="use-popup-qty-row">
              <button class="use-qty-btn use-minus">−</button>
              <div class="use-qty-input">${quantity}</div>
              <button class="use-qty-btn use-plus">+</button>
              <button class="use-qty-max">Tối đa</button>
            </div>
            <button class="use-popup-ok">OK</button>
          </div>
        </div>
      `;

      // Đóng popup khi click overlay
      popup.addEventListener("click", (e) => {
        if ((e.target as HTMLElement) === popup) popup.remove();
      }, { once: true });

      popup.querySelector(".use-minus")?.addEventListener("click", () => {
        if (quantity > 1) { quantity--; updatePopup(); }
      });
      popup.querySelector(".use-plus")?.addEventListener("click", () => {
        if (quantity < maxQty) { quantity++; updatePopup(); }
      });
      popup.querySelector(".use-qty-max")?.addEventListener("click", () => {
        quantity = maxQty; updatePopup();
      });
      popup.querySelector(".use-popup-ok")?.addEventListener("click", async () => {
        // Gacha trứng tank
        if (itemId.startsWith("egg_")) {
          try {
            const res = await fetch("http://localhost:2567/api/inventory/open-egg", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ username: userData.username, eggId: itemId, quantity })
            });
            const data = await res.json();
            if (!data.success) { alert("❌ " + data.error); }
            else {
              Object.assign(userData, data.updatedUser);

              // Hiện popup NHẬN THƯỞNG
              await this.showEggRewardPopup(data.rewards, data.fragmentCount, data.fragmentsNeeded, data.tankImage);

              // Nếu trúng Tank trực tiếp hoặc ghép đủ 100 mảnh
              if (data.gotTank) {
                await this.showTankUnlockPopup(data.gotTankName, data.tankImage);
              }
              if (data.autoUnlocked) {
                await this.showTankUnlockPopup(data.autoUnlockedTankName + " (Ghép 100 mảnh)", data.tankImage);
              }
            }
          } catch { alert("Lỗi kết nối server!"); }
        } else {
          // Gọi API sử dụng vật phẩm thông thường
          try {
            const res = await fetch("http://localhost:2567/api/inventory/use", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ username: userData.username, itemId, quantity })
            });
            const data = await res.json();
            if (data.success) {
              Object.assign(userData, data.updatedUser);
              alert("✅ Đã sử dụng x" + quantity + ' "' + itemName + '"!');
            } else {
              alert("❌ " + data.error);
            }
          } catch {
            // Offline fallback: trừ trực tiếp
            userData.inventory[itemId] = Math.max(0, (userData.inventory[itemId] || 0) - quantity);
            if (userData.inventory[itemId] <= 0) delete userData.inventory[itemId];
            alert("✅ Đã sử dụng x" + quantity + ' "' + itemName + '"!');
          }
        }
        popup.remove();
        rerender();
      });
    };

    updatePopup();
    this.container.appendChild(popup);

    // Inject CSS cho popup nếu chưa có
    if (!document.getElementById("use-popup-styles")) {
      const style = document.createElement("style");
      style.id = "use-popup-styles";
      style.textContent = `
        .use-popup-box {
          width: 320px; border-radius: 16px; overflow: hidden;
          border: 3px solid #4fc3f7;
          background: linear-gradient(180deg, #e3f2fd 0%, #bbdefb 30%, #e8f5e9 100%);
          box-shadow: 0 8px 32px rgba(0,0,0,0.5), 0 0 20px rgba(79,195,247,0.3);
          animation: usePopupIn 0.25s ease-out;
        }
        @keyframes usePopupIn {
          from { transform: scale(0.8); opacity:0; }
          to { transform: scale(1); opacity:1; }
        }
        .use-popup-header {
          background: linear-gradient(90deg, #42a5f5, #1e88e5);
          color: #fff; text-align: center; font-weight: bold;
          font-size: 16px; padding: 8px 0; letter-spacing: 3px;
        }
        .use-popup-body {
          padding: 20px; display: flex; flex-direction: column;
          align-items: center; gap: 14px;
        }
        .use-popup-item-row {
          display: flex; align-items: center; gap: 12px; width: 100%;
        }
        .use-popup-icon {
          width: 50px; height: 50px; background: #fff;
          border: 2px solid #90caf9; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 28px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .use-popup-info { flex: 1; }
        .use-popup-label {
          color: #333; font-size: 14px; font-weight: 600;
        }
        .use-popup-stock {
          color: #1976d2; font-size: 13px; margin-top: 2px;
        }
        .use-popup-qty-row {
          display: flex; align-items: center; gap: 6px;
          background: #fff; border-radius: 25px; padding: 4px 8px;
          border: 2px solid #bbb; width: fit-content;
        }
        .use-qty-btn {
          width: 32px; height: 32px; border-radius: 50%;
          border: 2px solid #aaa; background: linear-gradient(180deg, #f5f5f5, #e0e0e0);
          color: #333; font-size: 18px; font-weight: bold;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        }
        .use-qty-btn:hover { background: linear-gradient(180deg, #e0e0e0, #bdbdbd); }
        .use-qty-btn:active { transform: scale(0.9); }
        .use-qty-input {
          width: 40px; text-align: center; font-size: 16px;
          font-weight: bold; color: #333;
        }
        .use-qty-max {
          margin-left: 6px; padding: 4px 10px; border-radius: 12px;
          background: linear-gradient(180deg, #ffca28, #ffb300);
          border: 1px solid #f9a825; color: #5d4037; font-size: 11px;
          font-weight: bold; cursor: pointer; transition: all 0.15s;
        }
        .use-qty-max:hover { transform: scale(1.05); }
        .use-popup-ok {
          width: 140px; padding: 10px 0; border-radius: 25px;
          background: linear-gradient(180deg, #aed581, #7cb342);
          border: 2px solid #689f38; color: #fff; font-size: 16px;
          font-weight: bold; letter-spacing: 2px; cursor: pointer;
          box-shadow: 0 3px 10px rgba(0,0,0,0.2);
          transition: all 0.2s;
        }
        .use-popup-ok:hover {
          transform: scale(1.05);
          box-shadow: 0 4px 15px rgba(104,159,56,0.4);
        }
        .use-popup-ok:active { transform: scale(0.95); }

        /* Nút Xài / Bán trên ô item đã chọn */
        .inv-cell { position: relative; }
        .inv-cell-actions {
          position: absolute; top: 0; left: 0; right: 0; bottom: 0;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          gap: 4px; background: rgba(0,0,0,0.55); border-radius: 6px;
          z-index: 5; animation: fadeInActions 0.15s ease-out;
        }
        @keyframes fadeInActions {
          from { opacity: 0; } to { opacity: 1; }
        }
        .inv-act-btn {
          width: 50px; padding: 3px 0; border-radius: 4px;
          font-size: 11px; font-weight: bold; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.3); transition: all 0.15s;
          text-align: center;
        }
        .inv-act-use {
          background: linear-gradient(180deg, #42a5f5, #1e88e5);
          color: #fff;
        }
        .inv-act-use:hover { background: linear-gradient(180deg, #64b5f6, #42a5f5); transform: scale(1.1); }
        .inv-act-sell {
          background: linear-gradient(180deg, #ef5350, #d32f2f);
          color: #fff;
        }
        .inv-act-sell:hover { background: linear-gradient(180deg, #e57373, #ef5350); transform: scale(1.1); }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * POPUP "NHẬN THƯỞNG" — Hiện 3 phần thưởng từ trứng tank (giống ảnh 2)
   */
  private showEggRewardPopup(rewards: any[], fragmentCount: number, fragmentsNeeded: number, tankImage?: string): Promise<void> {
    return new Promise(resolve => {
      const popup = document.createElement("div");
      popup.className = "modal-overlay popup-top";
      popup.style.zIndex = "99999";

      const rewardsHTML = rewards.map(r => {
        const borderColor = r.type === "tank" ? "#ff4444" : r.type === "fragment" ? "#aa44ff" : "#4488ff";
        
        let innerHTML = r.icon;
        if (r.type === "fragment" && tankImage) {
          innerHTML = `
            <div style="position: absolute; inset: 0; background: linear-gradient(135deg, #e0e0e0, #ffffff, #9e9e9e); border-radius: 6px;"></div>
            <img src="${tankImage}" style="position:absolute; width:130%; top:5px; left:-10px; opacity:0.8; filter:drop-shadow(0 2px 2px rgba(0,0,0,0.5));" onerror="this.style.display='none'" />
            <div style="position:absolute; bottom:5px; width:100%; text-align:center; color:#fff; font-size:12px; font-weight:900; text-shadow:1px 1px 2px #000, -1px -1px 2px #000, 1px -1px 2px #000, -1px 1px 2px #000; letter-spacing:0.5px; line-height:1;">Mảnh<br>Tank</div>
          `;
        } else if (r.type === "tank" && tankImage) {
          innerHTML = `
            <div style="position: absolute; inset: 0; background: radial-gradient(circle, #ffca28, #ff6f00); border-radius: 6px; box-shadow: inset 0 0 10px #ffea00;"></div>
            <img src="${tankImage}" style="position:absolute; width:120%; height:auto; object-fit:contain; filter:drop-shadow(0 4px 6px rgba(0,0,0,0.6)); z-index: 1;" onerror="this.style.display='none'" />
            <div style="position:absolute; bottom:-2px; z-index:2; text-align:center; color:#fff; font-size:10px; font-weight:900; background:#ff4444; border-radius:10px; padding:2px 6px; border:1px solid #fff;">HOT</div>
          `;
        }

        return `
          <div style="display:flex; flex-direction:column; align-items:center; gap:4px;">
            <div style="width:70px; height:70px; border:3px solid ${borderColor}; border-radius:10px; background:rgba(255,255,255,0.15);
                 display:flex; align-items:center; justify-content:center; font-size:30px; position:relative; overflow:hidden;
                 box-shadow:0 0 15px ${borderColor}44;">${innerHTML}</div>
            <div style="color:#fff; font-size:11px; text-align:center; max-width:80px; font-weight:600; text-shadow:1px 1px 1px #000;">${r.name}</div>
            <div style="color:#ffd740; font-size:14px; font-weight:bold; text-shadow:1px 1px 1px #000;">${r.qty}</div>
          </div>
        `;
      }).join("");

      const fragPct = Math.min(100, (fragmentCount / fragmentsNeeded) * 100);

      popup.innerHTML = `
        <div style="width:400px; border-radius:14px; overflow:hidden; border:3px solid #4fc3f7;
             background:linear-gradient(180deg, #0d47a1 0%, #1565c0 50%, #0d47a1 100%);
             box-shadow:0 8px 40px rgba(0,0,0,0.6); animation:usePopupIn 0.3s ease-out;">
          <div style="background:linear-gradient(90deg,#ffd740,#ff8f00); color:#5d4037; text-align:center;
               font-weight:bold; font-size:18px; padding:10px; letter-spacing:3px;">🎁 NHẬN THƯỞNG</div>
          <div style="padding:20px; display:flex; justify-content:center; gap:16px;">
            ${rewardsHTML}
          </div>
          <div style="padding:0 20px 8px;">
            <div style="color:#90caf9; font-size:11px; margin-bottom:4px;">Mảnh tank: ${fragmentCount}/${fragmentsNeeded}</div>
            <div style="background:#1a237e; border-radius:8px; height:10px; overflow:hidden;">
              <div style="background:linear-gradient(90deg,#ffd740,#ff6f00); height:100%; width:${fragPct}%; border-radius:8px; transition:width 0.3s;"></div>
            </div>
          </div>
          <div style="text-align:center; padding:12px;">
            <button class="egg-reward-close" style="padding:8px 40px; border-radius:20px; background:linear-gradient(180deg,#aed581,#7cb342);
                 border:2px solid #689f38; color:#fff; font-weight:bold; font-size:14px; cursor:pointer; letter-spacing:1px;">
              ĐÓNG
            </button>
          </div>
        </div>
      `;

      popup.querySelector(".egg-reward-close")?.addEventListener("click", () => { popup.remove(); resolve(); });
      popup.addEventListener("click", (e) => { if (e.target === popup) { popup.remove(); resolve(); } });

      this.container.appendChild(popup);
    });
  }

  /**
   * POPUP "NHẬN TANK" — Chúc mừng trúng tank (giống ảnh 4)
   */
  private showTankUnlockPopup(tankName: string, tankImage: string): Promise<void> {
    return new Promise(resolve => {
      const popup = document.createElement("div");
      popup.className = "modal-overlay popup-top";
      popup.style.zIndex = "999999";

      popup.innerHTML = `
        <div style="width:420px; border-radius:16px; overflow:hidden;
             border:3px solid #e040fb; background:linear-gradient(180deg, #1a0033 0%, #2a1050 50%, #0d0020 100%);
             box-shadow:0 0 50px rgba(224,64,251,0.5), 0 8px 40px rgba(0,0,0,0.7); animation:tankUnlockPop 0.5s ease-out;">
          <div style="background:linear-gradient(90deg,#e040fb,#7c4dff); color:#fff; text-align:center;
               font-weight:bold; font-size:20px; padding:12px; letter-spacing:4px;
               text-shadow: 0 0 20px rgba(224,64,251,0.8);">🏆 NHẬN TANK</div>
          <div style="padding:30px; display:flex; flex-direction:column; align-items:center; gap:15px;">
            <div style="position:relative;">
              <div style="position:absolute; inset:-20px; border-radius:50%; background:radial-gradient(circle, rgba(224,64,251,0.3) 0%, transparent 70%);
                   animation:tankGlow 2s ease-in-out infinite;"></div>
              <img src="${tankImage}" style="width:180px; height:180px; object-fit:contain; position:relative; z-index:1;
                   filter:drop-shadow(0 0 20px rgba(224,64,251,0.6));"
                   onerror="this.style.display='none'"/>
            </div>
            <div style="color:#fff; font-size:22px; font-weight:bold; text-shadow:0 0 15px rgba(224,64,251,0.5);
                 letter-spacing:2px;">${tankName}</div>
            <div style="color:#ce93d8; font-size:12px;">Đã thêm vào kho xe tăng của bạn!</div>
            <button class="tank-unlock-close" style="padding:10px 50px; border-radius:25px;
                 background:linear-gradient(180deg,#e040fb,#7c4dff); border:2px solid #ea80fc;
                 color:#fff; font-weight:bold; font-size:16px; cursor:pointer; letter-spacing:2px;
                 box-shadow:0 4px 20px rgba(224,64,251,0.4); margin-top:5px;">
              XÁC NHẬN
            </button>
          </div>
        </div>
      `;

      // CSS animation
      if (!document.getElementById("tank-unlock-css")) {
        const s = document.createElement("style");
        s.id = "tank-unlock-css";
        s.textContent = `
          @keyframes tankUnlockPop { from { transform:scale(0.5) rotate(-5deg); opacity:0; } to { transform:scale(1) rotate(0); opacity:1; } }
          @keyframes tankGlow { 0%,100% { opacity:0.5; transform:scale(1); } 50% { opacity:1; transform:scale(1.15); } }
        `;
        document.head.appendChild(s);
      }

      popup.querySelector(".tank-unlock-close")?.addEventListener("click", () => { popup.remove(); resolve(); });
      this.container.appendChild(popup);
    });
  }

  /**
  /**
   * MỞ XƯỞNG CHẾ TẠO (FORGE) - Bản nâng cấp
   */
  public openForge(userData: UserData | null) {
    if (!userData) {
      alert("Vui lòng đăng nhập để vào Xưởng!");
      return;
    }

    // Default levels for slots
    const equipmentLevel = (userData.inventory?.['eq_level'] as any) || { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1 };
    
    // Nòng, Rada, Động Cơ, Xích, Giáp
    const slots = [
      { id: 'p1', name: 'NÒNG (CÔNG)', icon: '⚔️', bonus: '+Sát thương' },
      { id: 'p2', name: 'RA-ĐA (BỎ QUA)', icon: '📡', bonus: '+Xuyên giáp' },
      { id: 'p3', name: 'ĐỘNG CƠ (MÁU)', icon: '⚙️', bonus: '+HP' },
      { id: 'p4', name: 'XÍCH (TỐC ĐỘ)', icon: '🛤️', bonus: '+Tốc chạy' },
      { id: 'p5', name: 'GIÁP (THỦ)', icon: '🛡️', bonus: '+Giảm ST' }
    ];

    let selectedSlotId = 'p1';

    const render = () => {
      const activeSlot = slots.find(s => s.id === selectedSlotId)!;
      const currentLvl = (equipmentLevel as any)[selectedSlotId] || 1;
      const nextLvl = currentLvl + 1;
      const costSilver = currentLvl * 500;
      const costMat = currentLvl * 2;
      
      const hasEnoughSilver = (userData?.silver || 0) >= costSilver;
      const matCount = userData?.inventory?.['mat_bac'] || 0;
      const hasEnoughMat = matCount >= costMat;

      let slotsHTML = "";
      slots.forEach(s => {
        const lvl = equipmentLevel[s.id] || 1;
        const isActive = s.id === selectedSlotId;
        slotsHTML += `
          <div class="f-slot-item ${isActive ? 'active' : ''}" data-id="${s.id}" style="padding: 10px; background: ${isActive ? 'rgba(76, 175, 80, 0.4)' : 'rgba(255,255,255,0.1)'}; border: 2px solid ${isActive ? '#4caf50' : '#455a64'}; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 10px; transition: 0.2s;">
             <div style="font-size: 24px;">${s.icon}</div>
             <div style="flex: 1;">
                <div style="color: #fff; font-weight: 900; font-size: 13px;">${s.name}</div>
                <div style="color: #ff9800; font-weight: bold; font-size: 12px;">Lv. ${lvl}</div>
             </div>
          </div>
        `;
      });

      const isInitial = !this.container.querySelector(".modal-box");
      if (isInitial) {
        this.container.innerHTML = `
          <div class="modal-overlay popup-top">
            <div class="modal-box" style="width: 850px; height: 550px; border: 4px solid #b0bec5; background: radial-gradient(circle, #263238 0%, #102027 100%); flex-direction: row; display: flex;">
              
              <!-- LEFT PANEL: Danh sách Slot -->
              <div class="forge-left-panel" style="width: 250px; border-right: 2px solid #455a64; padding: 15px; display: flex; flex-direction: column; gap: 10px;">
                 <div style="color: #4fc3f7; font-weight: 900; font-size: 18px; text-shadow: 1px 1px 2px #000; text-align: center; margin-bottom: 10px;">⚒️ TRANG BỊ</div>
                 ${slotsHTML}
              </div>

              <!-- RIGHT PANEL: Chi tiết Cường hóa -->
              <div class="forge-right-panel" style="flex: 1; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; position: relative;">
                 <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'" style="position: absolute; right: 10px; top: 10px;">✖</button>
                 
                 <div style="text-align: center;">
                   <h2 style="color: #fff; text-shadow: 2px 2px 4px #000; margin: 0; font-size: 28px;">${activeSlot.name}</h2>
                   <p style="color: #e0e0e0; font-style: italic; margin-top: 5px;">Tăng cường khả năng chiến đấu của Tank</p>
                 </div>
                 
                 <!-- Visualization -->
                 <div style="display: flex; align-items: center; justify-content: center; gap: 30px;">
                    <!-- Current -->
                    <div style="background: rgba(0,0,0,0.5); border: 2px solid #546e7a; padding: 20px; border-radius: 12px; text-align: center; width: 140px;">
                       <div style="font-size: 40px; margin-bottom: 10px; filter: drop-shadow(0 0 10px #78909c);">${activeSlot.icon}</div>
                       <div style="color: #90caf9; font-weight: bold; font-size: 16px;">Cấp ${currentLvl}</div>
                       <div style="color: #a5d6a7; font-size: 13px; margin-top: 5px;">${activeSlot.bonus} +${currentLvl * 5}%</div>
                    </div>
                    
                    <div style="font-size: 40px; color: #ff9800; animation: pulse 1s infinite alternate;">➡</div>
                    
                    <!-- Upgrade -->
                    <div style="background: rgba(0,0,0,0.5); border: 2px solid #ff9800; padding: 20px; border-radius: 12px; text-align: center; width: 140px; position: relative; overflow: hidden;">
                       <div style="position: absolute; inset: 0; background: radial-gradient(circle, rgba(255,152,0,0.3) 0%, transparent 70%);"></div>
                       <div style="font-size: 40px; margin-bottom: 10px; filter: drop-shadow(0 0 15px #ffb300);">${activeSlot.icon}</div>
                       <div style="color: #ffcc80; font-weight: bold; font-size: 16px;">Cấp ${nextLvl}</div>
                       <div style="color: #a5d6a7; font-size: 13px; margin-top: 5px;">${activeSlot.bonus} +${nextLvl * 5}%</div>
                    </div>
                 </div>
                 
                 <!-- Requirement -->
                 <div style="background: #1c313a; width: 100%; border-radius: 10px; padding: 15px; border: 2px solid #37474f;">
                    <div style="color: #81d4fa; font-weight: bold; margin-bottom: 10px;">Nguyên liệu yêu cầu:</div>
                    <div style="display: flex; gap: 20px;">
                       <div style="display: flex; align-items: center; gap: 8px;">
                          <span style="font-size: 20px;">⚪</span>
                          <span style="color: ${hasEnoughSilver ? '#fff' : '#f44336'}; font-weight: bold;">
                             Bạc: ${(userData?.silver || 0).toLocaleString()} / ${costSilver.toLocaleString()}
                          </span>
                       </div>
                       <div style="display: flex; align-items: center; gap: 8px;">
                          <span style="font-size: 20px;">💠</span>
                          <span style="color: ${hasEnoughMat ? '#fff' : '#f44336'}; font-weight: bold;">
                             Mảnh Bạc: ${matCount} / ${costMat}
                          </span>
                       </div>
                    </div>
                 </div>
                 
                 <button id="btn-do-upgrade" style="padding: 12px 60px; background: linear-gradient(180deg, #fbc02d, #f57f17); border: 2px solid #fff; border-radius: 30px; color: #fff; font-size: 20px; font-weight: 900; cursor: ${hasEnoughSilver && hasEnoughMat ? 'pointer' : 'not-allowed'}; opacity: ${hasEnoughSilver && hasEnoughMat ? '1' : '0.5'}; box-shadow: 0 4px 10px rgba(0,0,0,0.5); text-shadow: 1px 1px 2px #000;">
                   CƯỜNG HÓA
                 </button>
              </div>

            </div>
          </div>
        `;
        this.container.style.display = "block";
      } else {
        const leftPanel = this.container.querySelector(".forge-left-panel");
        if (leftPanel) {
          leftPanel.innerHTML = `
                 <div style="color: #4fc3f7; font-weight: 900; font-size: 18px; text-shadow: 1px 1px 2px #000; text-align: center; margin-bottom: 10px;">⚒️ TRANG BỊ</div>
                 ${slotsHTML}
          `;
        }
        
        const rightPanel = this.container.querySelector(".forge-right-panel");
        if (rightPanel) {
          rightPanel.innerHTML = `
                 <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'" style="position: absolute; right: 10px; top: 10px;">✖</button>
                 
                 <div style="text-align: center;">
                   <h2 style="color: #fff; text-shadow: 2px 2px 4px #000; margin: 0; font-size: 28px;">${activeSlot.name}</h2>
                   <p style="color: #e0e0e0; font-style: italic; margin-top: 5px;">Tăng cường khả năng chiến đấu của Tank</p>
                 </div>
                 
                 <!-- Visualization -->
                 <div style="display: flex; align-items: center; justify-content: center; gap: 30px;">
                    <!-- Current -->
                    <div style="background: rgba(0,0,0,0.5); border: 2px solid #546e7a; padding: 20px; border-radius: 12px; text-align: center; width: 140px;">
                       <div style="font-size: 40px; margin-bottom: 10px; filter: drop-shadow(0 0 10px #78909c);">${activeSlot.icon}</div>
                       <div style="color: #90caf9; font-weight: bold; font-size: 16px;">Cấp ${currentLvl}</div>
                       <div style="color: #a5d6a7; font-size: 13px; margin-top: 5px;">${activeSlot.bonus} +${currentLvl * 5}%</div>
                    </div>
                    
                    <div style="font-size: 40px; color: #ff9800; animation: pulse 1s infinite alternate;">➡</div>
                    
                    <!-- Upgrade -->
                    <div style="background: rgba(0,0,0,0.5); border: 2px solid #ff9800; padding: 20px; border-radius: 12px; text-align: center; width: 140px; position: relative; overflow: hidden;">
                       <div style="position: absolute; inset: 0; background: radial-gradient(circle, rgba(255,152,0,0.3) 0%, transparent 70%);"></div>
                       <div style="font-size: 40px; margin-bottom: 10px; filter: drop-shadow(0 0 15px #ffb300);">${activeSlot.icon}</div>
                       <div style="color: #ffcc80; font-weight: bold; font-size: 16px;">Cấp ${nextLvl}</div>
                       <div style="color: #a5d6a7; font-size: 13px; margin-top: 5px;">${activeSlot.bonus} +${nextLvl * 5}%</div>
                    </div>
                 </div>
                 
                 <!-- Requirement -->
                 <div style="background: #1c313a; width: 100%; border-radius: 10px; padding: 15px; border: 2px solid #37474f;">
                    <div style="color: #81d4fa; font-weight: bold; margin-bottom: 10px;">Nguyên liệu yêu cầu:</div>
                    <div style="display: flex; gap: 20px;">
                       <div style="display: flex; align-items: center; gap: 8px;">
                          <span style="font-size: 20px;">⚪</span>
                          <span style="color: ${hasEnoughSilver ? '#fff' : '#f44336'}; font-weight: bold;">
                             Bạc: ${(userData?.silver || 0).toLocaleString()} / ${costSilver.toLocaleString()}
                          </span>
                       </div>
                       <div style="display: flex; align-items: center; gap: 8px;">
                          <span style="font-size: 20px;">💠</span>
                          <span style="color: ${hasEnoughMat ? '#fff' : '#f44336'}; font-weight: bold;">
                             Mảnh Bạc: ${matCount} / ${costMat}
                          </span>
                       </div>
                    </div>
                 </div>
                 
                 <button id="btn-do-upgrade" style="padding: 12px 60px; background: linear-gradient(180deg, #fbc02d, #f57f17); border: 2px solid #fff; border-radius: 30px; color: #fff; font-size: 20px; font-weight: 900; cursor: ${hasEnoughSilver && hasEnoughMat ? 'pointer' : 'not-allowed'}; opacity: ${hasEnoughSilver && hasEnoughMat ? '1' : '0.5'}; box-shadow: 0 4px 10px rgba(0,0,0,0.5); text-shadow: 1px 1px 2px #000;">
                   CƯỜNG HÓA
                 </button>
          `;
        }
      }

      // Bind slot clicks
      const slotItems = this.container.querySelectorAll(".f-slot-item");
      slotItems.forEach(el => {
         el.addEventListener("click", () => {
            selectedSlotId = el.getAttribute("data-id") || 'p1';
            render();
         });
      });

      // Bind upgrade button
      const btnUp = this.container.querySelector("#btn-do-upgrade");
      btnUp?.addEventListener("click", () => {
         if (!hasEnoughSilver || !hasEnoughMat) {
            alert("Không đủ nguyên liệu hoặc bạc để Cường Hóa!");
            return;
         }
         
         // Mock update logic
         if (userData) {
            userData.silver = (userData.silver || 0) - costSilver;
            if (!userData.inventory) userData.inventory = {};
            userData.inventory['mat_bac'] = matCount - costMat;
            
            if (!userData.inventory['eq_level']) {
               (userData.inventory as any)['eq_level'] = { p1:1, p2:1, p3:1, p4:1, p5:1 };
            }
            (userData.inventory as any)['eq_level'][selectedSlotId] = nextLvl;
         }
         
         alert(`🎉 Đã nâng cấp ${activeSlot.name} lên Cấp ${nextLvl} thành công!`);
         render();
      });
    };

    render();
  }

  /**
   * MỞ KHO TANK — Giống hệt BangBang gốc
   */
  public openTankGarage(userData: UserData | null, onSelectTank?: (tankId: string) => void) {
    const ownedTanks = userData?.ownedTanks || ["warrior", "blackpanther"];
    let selectedTankId = ownedTanks[0] || "warrior";
    let filterRole = "all";

    // Map ảnh cho mỗi tank — BlackPanther dùng ảnh thực
    const tankImageMap: Record<string, string> = {
      blackpanther: "/assets/BlackPantherbg.png",
      kurumi: "/assets/Kurumi.png",
      naruto: "/assets/Naruto.png",
      ichigo: "/assets/Ichigo.png",
      quancong: "/assets/Quancong.png",
      gundam: "/assets/Gundam.png",
      zoro: "/assets/Zoro.png",
      phuonghoanglua: "/assets/Phuonghoanglua.png",
      lubo: "/assets/Lubo.png",
      thachsanh: "/assets/Thachsanh.png",
      trieuvan: "/assets/tv.png"
    };

    const renderModal = () => {
      const tank = TANK_DEFINITIONS[selectedTankId];
      if (!tank) return;

      const filteredTanks = filterRole === "all"
        ? TANK_LIST
        : TANK_LIST.filter(t => t.role === filterRole);

      // Rarity map
      const rarityMap: Record<string, string> = {
        warrior: "green", support: "green", assassin: "blue",
        sniper: "blue", bomber: "purple", ninja: "purple", blackpanther: "orange",
        kurumi: "orange", naruto: "orange", ichigo: "orange", quancong: "orange", gundam: "orange", zoro: "orange", phuonghoanglua: "orange", lubo: "orange", thachsanh: "purple", trieuvan: "orange"
      };

      // Tank grid items
      const tankGridHTML = filteredTanks.map((t, index) => {
        const owned = ownedTanks.includes(t.id);
        const selected = t.id === selectedTankId;
        const rarity = rarityMap[t.id] || "green";
        const isFirst = index === 0; // Black Panther / chu chiến

        return `
          <div class="tg-hex-wrapper" data-tid="${t.id}">
            <div class="tg-hex ${selected ? 'tg-selected' : ''} ${!owned ? 'tg-locked' : ''} rarity-${rarity}">
              <div class="tg-hex-bg">
                <img src="${tankImageMap[t.id] || '/assets/BlackPantherbg.png'}" class="tg-hex-img" onerror="this.style.display='none'" />
              </div>
            </div>
            <div class="tg-hex-lvl badge-${rarity}">${owned ? (userData?.level || 1) : '🔒'}</div>
            ${selected ? '<div class="tg-hx-chuchien">CHU CHIẾN</div>' : ''}
          </div>
        `;
      }).join("");

      // Stats — Đầy đủ 8 chỉ số chuẩn gốc Bang Bang
      const statsHTML = `
        <div class="tg-stat-row"><span class="tg-lbl">HP</span><span class="tg-cln">:</span><span class="tg-sv">${tank.hp}</span><span class="tg-bns">+168</span></div>
        <div class="tg-stat-row"><span class="tg-lbl">CÔNG</span><span class="tg-cln">:</span><span class="tg-sv">${tank.damage}</span><span class="tg-bns">+7</span></div>
        <div class="tg-stat-row"><span class="tg-lbl">XUYÊN</span><span class="tg-cln">:</span><span class="tg-sv">${tank.penetration}</span><span class="tg-bns"></span></div>
        <div class="tg-stat-row"><span class="tg-lbl">GIÁP VL</span><span class="tg-cln">:</span><span class="tg-sv">${tank.physicalArmor}</span><span class="tg-bns"></span></div>
        <div class="tg-stat-row"><span class="tg-lbl">KHIÊN NL</span><span class="tg-cln">:</span><span class="tg-sv">${tank.energyShield}</span><span class="tg-bns"></span></div>
        <div class="tg-stat-row"><span class="tg-lbl">DI CHUYỂN</span><span class="tg-cln">:</span><span class="tg-sv">${tank.speed}</span><span class="tg-bns"></span></div>
        <div class="tg-stat-row"><span class="tg-lbl">TỐC ĐỘ BẮN</span><span class="tg-cln">:</span><span class="tg-sv">${Math.round(1000 / tank.shootCooldown * 10) / 10}</span><span class="tg-bns"></span></div>
        <div class="tg-stat-row"><span class="tg-lbl">TẦM BẮN</span><span class="tg-cln">:</span><span class="tg-sv">${tank.range}</span><span class="tg-bns"></span></div>
      `;

      // Skills
      const skillColors: Record<string, string> = { Q: "#ff5252", E: "#448aff", SPACE: "#69f0ae", R: "#ffd740" };
      const skills = [tank.skillQ, tank.skillE, tank.skillSpace, tank.skillR];
      const skillsHTML = skills.map(s => `
        <div class="tg-skill-icon" title="${s.name}: ${s.description}">
          <div class="tg-skill-key" style="background:${skillColors[s.key] || '#888'}">${s.key}</div>
          <div class="tg-skill-name">${s.name}</div>
        </div>
      `).join("");

      const isInitial = !this.container.querySelector(".tg-box-v2");

      if (isInitial) {
        this.container.innerHTML = `
          <div class="modal-overlay">
            <div class="modal-box tg-box tg-box-v2">
              <button class="modal-close tg-close-btn-v2" title="Đóng">✖</button>
              <div class="tg-title-badge">TANK</div>
              
              <div class="tg-body-v2">
                <!-- TOP MENU -->
                <div class="tg-topbar-v2">
                  <div class="tg-tabs">
                    <div class="tg-tab ${filterRole === 'all' ? 'active' : ''}" data-role="all">ALL</div>
                    <div class="tg-tab ${filterRole === 'dps' ? 'active' : ''}" data-role="dps">DPS</div>
                    <div class="tg-tab ${filterRole === 'tank' ? 'active' : ''}" data-role="tank">TANK</div>
                    <div class="tg-tab ${filterRole === 'support' ? 'active' : ''}" data-role="support">HỖ TRỢ</div>
                  </div>
                  
                  <div class="tg-center-title">
                    <div class="tct-lvl">LV.${userData?.level || 1}</div>
                    <div class="tct-name">${tank.name}</div>
                  </div>
                  
                  <div class="tg-rtabs">
                    <div class="tg-rtab">MÔ TẢ</div>
                    <div class="tg-rtab active">CHI TIẾT</div>
                  </div>
                </div>
                
                <!-- 3 COLUMNS -->
                <div class="tg-main-cols">
                  
                  <!-- LEFT -->
                  <div class="tg-col-left">
                    <div class="tg-hexagon-grid">
                      ${tankGridHTML}
                    </div>
                    <div class="tg-pagination">
                      <span class="tg-pg active">1</span>
                      <span class="tg-pg">2</span>
                      <span class="tg-pg">3</span>
                      <span class="tg-pg">4</span>
                      <span class="tg-pg-next">➡</span>
                    </div>
                  </div>
                  
                  <!-- CENTER -->
                  <div class="tg-col-center">
                    <div class="tc-top-ammo"></div>
                    
                    <div class="tc-display-area">
                      <img class="tc-main-tank" src="${tankImageMap[selectedTankId] || '/assets/BlackPantherbg.png'}" />
                      <div class="tc-stage-base"></div>
                      <button class="tg-btn-change tc-btn-vongtang">VÒNG<br/>TĂNG</button>
                    </div>
                    
                    <div class="tc-gem-area">
                      <div class="tc-gem-title">ĐÁ X. CHUYÊN</div>
                      <div class="tc-gem-slots">
                        <div class="tc-slot tc-slot-1"></div>
                        <div class="tc-slot tc-slot-2"></div>
                        <div class="tc-slot tc-slot-3"></div>
                      </div>
                    </div>
                    
                    <div class="tc-upgrade">
                      <div class="tc-upg-text">Lv Tank đã có: LV.${userData?.level || 5}</div>
                      <button class="tg-btn-get tc-btn-updlv">
                        <span class="lock-icon">🔒</span> NÂNG LV TANK
                        <span class="red-dot"></span>
                      </button>
                    </div>
                  </div>
                  
                  <!-- RIGHT -->
                  <div class="tg-col-right">
                    <div class="tr-stats-box">
                      ${statsHTML}
                      <div class="ts-skin-attr">
                        <div class="tsa-lbl">Thuộc tính skin</div>
                        <div class="tsa-val">HP+6% TC+3%</div>
                      </div>
                    </div>
                    
                    <div class="tr-bottom-box">
                      <div class="tr-hex-preview">
                        <img src="${tankImageMap[selectedTankId] || '/assets/BlackPantherbg.png'}" onerror="this.style.display='none'">
                      </div>
                      <div class="tr-rank-skin">
                        <div class="tr-ranks-grid">
                          <div class="tr-rank a">A</div>
                          <div class="tr-rank s">S</div>
                          <div class="tr-rank ss">SS</div>
                        </div>
                        <button class="tr-btn-skin">👕 SKIN</button>
                      </div>
                    </div>
                    <div class="tr-footer-msg">Có 2 skin kích hoạt khung tím</div>
                  </div>
                  
                </div>
              </div>
            </div>
          </div>
        `;
        this.container.style.display = "block";
      } else {
        const tabsOpts = this.container.querySelector(".tg-tabs");
        if (tabsOpts) tabsOpts.innerHTML = `
                    <div class="tg-tab ${filterRole === 'all' ? 'active' : ''}" data-role="all">ALL</div>
                    <div class="tg-tab ${filterRole === 'dps' ? 'active' : ''}" data-role="dps">DPS</div>
                    <div class="tg-tab ${filterRole === 'tank' ? 'active' : ''}" data-role="tank">TANK</div>
                    <div class="tg-tab ${filterRole === 'support' ? 'active' : ''}" data-role="support">HỖ TRỢ</div>
        `;
        const titleOpts = this.container.querySelector(".tg-center-title");
        if (titleOpts) titleOpts.innerHTML = `
                    <div class="tct-lvl">LV.${userData?.level || 1}</div>
                    <div class="tct-name">${tank.name}</div>
        `;
        const gridOpts = this.container.querySelector(".tg-hexagon-grid");
        if (gridOpts) gridOpts.innerHTML = tankGridHTML;
        
        const centerOpts = this.container.querySelector(".tc-display-area");
        if (centerOpts) centerOpts.innerHTML = `
                      <img class="tc-main-tank" src="${tankImageMap[selectedTankId] || '/assets/BlackPantherbg.png'}" />
                      <div class="tc-stage-base"></div>
                      <button class="tg-btn-change tc-btn-vongtang">VÒNG<br/>TĂNG</button>
        `;
        
        const rightOpts = this.container.querySelector(".tr-stats-box");
        if (rightOpts) rightOpts.innerHTML = `
                      ${statsHTML}
                      <div class="ts-skin-attr">
                        <div class="tsa-lbl">Thuộc tính skin</div>
                        <div class="tsa-val">HP+6% TC+3%</div>
                      </div>
        `;
        const rightBottomOpts = this.container.querySelector(".tr-bottom-box");
        if (rightBottomOpts) rightBottomOpts.innerHTML = `
                      <div class="tr-hex-preview">
                        <img src="${tankImageMap[selectedTankId] || '/assets/BlackPantherbg.png'}" onerror="this.style.display='none'">
                      </div>
                      <div class="tr-rank-skin">
                        <div class="tr-ranks-grid">
                          <div class="tr-rank a">A</div>
                          <div class="tr-rank s">S</div>
                          <div class="tr-rank ss">SS</div>
                        </div>
                        <button class="tr-btn-skin">👕 SKIN</button>
                      </div>
        `;
      }
      this.bindTankGarageEvents(userData, onSelectTank, renderModal);
      this.drawTankPreview(selectedTankId);
    };

    // Store for re-render
    const self = this;
    const origRender = renderModal;

    this.bindTankGarageEvents = (ud, onSelect, rerender) => {
      // Close
      this.container.querySelector(".tg-close-btn-v2")?.addEventListener("click", () => {
        if (onSelect) onSelect(selectedTankId); // Lưu tank đã chọn ra lobby trước khi đóng
        this.close();
      });
      // Also close via overlay click
      this.container.querySelector(".modal-overlay")?.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).classList.contains("modal-overlay")) {
          if (onSelect) onSelect(selectedTankId);
          this.close();
        }
      });

      // Tab filter
      this.container.querySelectorAll(".tg-tab").forEach(tab => {
        tab.addEventListener("click", () => {
          filterRole = tab.getAttribute("data-role") || "all";
          rerender();
        });
      });

      // Tank selection
      this.container.querySelectorAll(".tg-hex-wrapper").forEach(wrapper => {
        wrapper.addEventListener("click", () => {
          const tid = wrapper.getAttribute("data-tid");
          // Chỉ chọn nếu đã sở hữu (hoặc cho test)
          if (tid) {
            selectedTankId = tid;
            if (onSelect) onSelect(tid); // Cập nhật ngay ra Lobby ngoài
            rerender();
          }
        });
      });

      // Change tank button
      this.container.querySelector(".tg-btn-change")?.addEventListener("click", () => {
        if (onSelect) onSelect(selectedTankId);
        alert(`Đã chọn tank: ${TANK_DEFINITIONS[selectedTankId]?.name}!`);
      });

      // Get button
      this.container.querySelector(".tg-btn-get")?.addEventListener("click", () => {
        const owned = (ud?.ownedTanks || []).includes(selectedTankId);
        if (owned) {
          alert("Bạn đã sở hữu tank này!");
        } else {
          alert("Cần mua tank này trong SHOP!");
        }
      });
    };

    renderModal();
  }

  private bindTankGarageEvents: (ud: UserData | null, onSelect: ((id: string) => void) | undefined, rerender: () => void) => void = () => { };

  private drawTankPreview(tankId: string) {
    const canvas = document.getElementById("tg-tank-canvas") as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const tank = TANK_DEFINITIONS[tankId];
    if (!tank) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2, cy = canvas.height / 2;

    if (tankId === "blackpanther") {
      const bpBody = (window as any).bpBodyImg || new Image();
      const bpTurret = (window as any).bpTurretImg || new Image();
      if (!bpBody.src) { bpBody.src = "/assets/bp_body.png"; (window as any).bpBodyImg = bpBody; }
      if (!bpTurret.src) { bpTurret.src = "/assets/bp_turret.png"; (window as any).bpTurretImg = bpTurret; }

      if (bpBody.complete && bpTurret.complete && bpBody.naturalWidth > 0) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.shadowColor = "#7c4dff"; ctx.shadowBlur = 20;
        ctx.save(); ctx.scale(1.5, 1.5);
        ctx.drawImage(bpBody, -50, -55, 100, 110);
        ctx.restore();
        ctx.save(); ctx.scale(1.5, 1.5);
        ctx.drawImage(bpTurret, -25, -25, 50, 55);
        ctx.restore();
        ctx.restore();
      }
    } else {
      ctx.save(); ctx.translate(cx, cy);
      ctx.shadowColor = tank.accentColor; ctx.shadowBlur = 15;
      ctx.fillStyle = tank.bodyColor;
      ctx.fillRect(-35, -28, 70, 56);
      ctx.strokeStyle = tank.accentColor; ctx.lineWidth = 2;
      ctx.strokeRect(-35, -28, 70, 56);
      ctx.fillStyle = tank.turretColor;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(12, -3.5, 35, 7);
      ctx.fillStyle = tank.accentColor;
      ctx.fillRect(45, -3, 5, 6);
      ctx.restore();
    }
  }

  /**
   * MỞ DANH SÁCH PHÒNG (Room List)
   */
  public async openRoomList(userData: UserData | null, network: any, onJoinRoom: (roomId: string, pass: string | null) => void, onCreateRoom: (mode: string, pass: string | null) => void) {
    if (!network) { alert('Mạng chưa kết nối!'); return; }
    
    // Fetch rooms initially
    let rooms: any[] = [];
    try {
        const avail = await network.getAvailableRooms();
        rooms = avail.filter((r: any) => r.name !== 'global_lobby');
    } catch(e) {
        console.error(e);
    }
    
    const render = async () => {
        const isInitial = !this.container.querySelector('.rl-box');
        
        let listHTML = '';
        if (rooms.length === 0) {
            listHTML = `<div style='color:#fff; text-align:center; padding: 50px 0;'>Không có phòng nào đang mở!</div>`;
        } else {
            listHTML = rooms.map(r => {
                const md = r.metadata || {};
                const name = md.roomName || `Phòng #${r.roomId.substring(0, 4)}`;
                const modeStr = (md.gameMode === 'pve') ? 'Kho Báu/PvE' : (md.gameMode === 'boss' ? 'Săn Boss' : 'Tử Chiến');
                
                return `
                    <div class='rl-item' style='display:flex; justify-content:space-between; align-items:center; background: rgba(0,0,0,0.4); border: 2px solid #546e7a; border-radius: 8px; padding: 10px 15px; margin-bottom: 10px;'>
                        <div style='flex:1'>
                            <div style='color: #4fc3f7; font-weight: bold; font-size: 16px;'>${name}</div>
                            <div style='color: #90caf9; font-size: 13px; margin-top: 4px;'>Chế độ: <span style='color:#ffd54f'>${modeStr}</span></div>
                        </div>
                        <div style='width: 100px; color: #a5d6a7; font-weight: bold; text-align:center;'>${r.clients}/${r.maxClients}</div>
                        <button class='rl-btn-join' data-id='${r.roomId}' style='background: #ff9800; border: 2px solid #fff; border-radius: 20px; padding: 5px 20px; color: #fff; font-weight:bold; cursor: pointer;'>VÀO</button>
                    </div>
                `;
            }).join('');
        }

        if (isInitial) {
            this.container.innerHTML = `
                <div class='modal-overlay popup-top'>
                    <div class='modal-box rl-box' style='width: 750px; height: 500px; border: 4px solid #b0bec5; background: radial-gradient(circle, #263238 0%, #102027 100%); display:flex; flex-direction:column; position:relative;'>
                        <button class='modal-close rl-close-btn' style='position:absolute; right:15px; top:15px;'>✖</button>
                        
                        <!-- Header -->
                        <div style='padding: 20px; border-bottom: 2px solid #455a64; display:flex; justify-content: space-between; align-items:center;'>
                            <div style='color: #fff; font-size: 24px; font-weight: 900; text-shadow: 2px 2px 4px #000;'>🏢 SẢNH CHỜ</div>
                            <div style='display:flex; gap: 10px;'>
                                <button id='rl-btn-refresh' style='padding: 8px 15px; background: #607d8b; border: 1px solid #fff; border-radius: 5px; color:#fff; cursor:pointer;'>🔄 Làm mới</button>
                                <button id='rl-btn-create' style='padding: 8px 20px; background: #d32f2f; border: 2px solid #ff5252; border-radius: 5px; color:#fff; font-weight:bold; cursor:pointer;'>➕ TẠO PHÒNG</button>
                            </div>
                        </div>
                        
                        <!-- List -->
                        <div class='rl-list-container' style='flex:1; padding: 20px; overflow-y:auto;'>
                            ${listHTML}
                        </div>
                    </div>
                </div>
            `;
            this.container.style.display = 'block';

            // EVENTS (Chỉ gán lần đầu)
            this.container.querySelector('.rl-close-btn')?.addEventListener('click', () => this.close());
            
            this.container.querySelector('#rl-btn-refresh')?.addEventListener('click', async () => {
                try {
                    const avail = await network.getAvailableRooms();
                    rooms = avail.filter((r: any) => r.name !== 'global_lobby');
                    render();
                } catch(e) {}
            });

            this.container.querySelector('#rl-btn-create')?.addEventListener('click', () => {
                // Mở Create Room Modal
                const createOverlay = document.createElement('div');
                createOverlay.className = "modal-overlay cr-overlay";
                createOverlay.style.zIndex = "10001";
                createOverlay.innerHTML = `
                    <div class="modal-box" style="width: 600px; padding: 25px; background: linear-gradient(180deg, #1e293b, #0f172a); border: 3px solid #64748b; border-radius: 12px; display:flex; flex-direction:column; gap:20px;">
                        <h2 style="color:#60a5fa; margin:0; font-size:24px; text-shadow: 0 2px 4px #000; border-bottom:1px solid #334155; padding-bottom:10px;">THIẾT LẬP PHÒNG CHƠI</h2>
                        
                        <div style="display:flex; gap: 15px;">
                            <!-- Thẻ Tử Chiến -->
                            <div class="cr-mode-card active" data-mode="team" style="flex:1; border: 2px solid #3b82f6; border-radius: 8px; overflow:hidden; cursor:pointer; position:relative;">
                                <img src="/assets/netzone_music/images/map1.jpg" style="width:100%; height:100px; object-fit:cover; opacity:0.8;">
                                <div style="position:absolute; bottom:0; width:100%; padding:8px 0; background:rgba(0,0,0,0.7); color:#fff; text-align:center; font-weight:bold; font-size:14px;">TỬ CHIẾN 5vs5</div>
                                <div class="cr-radio" style="position:absolute; top:8px; right:8px; width:20px; height:20px; border-radius:50%; border:2px solid #fff; background:#3b82f6;"></div>
                            </div>
                            <!-- Thẻ Chiếm Cứ Điểm -->
                            <div class="cr-mode-card" data-mode="capture" style="flex:1; border: 2px solid #475569; border-radius: 8px; overflow:hidden; cursor:pointer; position:relative;">
                                <img src="/assets/netzone_music/images/map1.jpg" style="width:100%; height:100px; object-fit:cover; opacity:0.5; filter: hue-rotate(180deg);">
                                <div style="position:absolute; bottom:0; width:100%; padding:8px 0; background:rgba(0,0,0,0.7); color:#94a3b8; text-align:center; font-weight:bold; font-size:14px;">CHIẾM CỨ ĐIỂM</div>
                                <div class="cr-radio" style="position:absolute; top:8px; right:8px; width:20px; height:20px; border-radius:50%; border:2px solid #94a3b8; background:transparent;"></div>
                            </div>
                            
                            <!-- Thẻ Kho Báu -->
                            <div class="cr-mode-card" data-mode="pve" style="flex:1; border: 2px solid #475569; border-radius: 8px; overflow:hidden; cursor:pointer; position:relative;">
                                <img src="/assets/netzone_music/images/map1.jpg" style="width:100%; height:100px; object-fit:cover; opacity:0.5;">
                                <div style="position:absolute; bottom:0; width:100%; padding:8px 0; background:rgba(0,0,0,0.7); color:#94a3b8; text-align:center; font-weight:bold; font-size:14px;">KHO BÁU (PvE)</div>
                                <div class="cr-radio" style="position:absolute; top:8px; right:8px; width:20px; height:20px; border-radius:50%; border:2px solid #94a3b8; background:transparent;"></div>
                            </div>
                        </div>
                        
                        <div style="display:flex; justify-content:space-between; align-items:center; background: rgba(0,0,0,0.3); padding:10px 15px; border-radius:8px;">
                            <span style="color:#cbd5e1; font-weight:bold;">Mật khẩu phòng:</span>
                            <input type="text" id="cr-pass" placeholder="(Bỏ trống nếu không cần)" style="background: rgba(255,255,255,0.1); border: 1px solid #475569; color:#fff; padding:6px 10px; border-radius:4px; outline:none; width:200px;">
                        </div>
                        
                        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:5px;">
                            <button id="cr-cancel" style="padding: 10px 20px; background: transparent; border: 2px solid #ef4444; color:#ef4444; border-radius:6px; font-weight:bold; cursor:pointer;">HỦY</button>
                            <button id="cr-confirm" style="padding: 10px 30px; background: #3b82f6; border: 2px solid #60a5fa; color:#fff; border-radius:6px; font-weight:bold; cursor:pointer; transition:0.2s;">XÁC NHẬN TẠO</button>
                        </div>
                    </div>
                `;
                this.container.appendChild(createOverlay);

                let selectedMode = 'team';
                const cards = createOverlay.querySelectorAll('.cr-mode-card');
                cards.forEach(card => {
                    card.addEventListener('click', () => {
                        cards.forEach(c => {
                            (c as HTMLElement).style.borderColor = '#475569';
                            (c.querySelector('.cr-radio') as HTMLElement).style.background = 'transparent';
                            (c.querySelector('.cr-radio') as HTMLElement).style.borderColor = '#94a3b8';
                            (c.querySelector('img') as HTMLElement).style.opacity = '0.5';
                            (c.querySelector('div:nth-child(2)') as HTMLElement).style.color = '#94a3b8';
                        });
                        (card as HTMLElement).style.borderColor = '#3b82f6';
                        (card.querySelector('.cr-radio') as HTMLElement).style.background = '#3b82f6';
                        (card.querySelector('.cr-radio') as HTMLElement).style.borderColor = '#fff';
                        (card.querySelector('img') as HTMLElement).style.opacity = '0.8';
                        (card.querySelector('div:nth-child(2)') as HTMLElement).style.color = '#fff';
                        selectedMode = card.getAttribute('data-mode') || 'team';
                    });
                });

                createOverlay.querySelector('#cr-cancel')?.addEventListener('click', () => {
                    createOverlay.remove();
                });

                createOverlay.querySelector('#cr-confirm')?.addEventListener('click', () => {
                    const passInput = createOverlay.querySelector('#cr-pass') as HTMLInputElement;
                    onCreateRoom(selectedMode, passInput.value.trim() || null);
                    createOverlay.remove();
                    this.close();
                });
            });
            
            this.container.addEventListener('click', (e) => {
                const target = e.target as HTMLElement;
                if (target.classList.contains('rl-btn-join')) {
                    const id = target.getAttribute('data-id');
                    if (id) {
                        onJoinRoom(id, null);
                        this.close();
                    }
                }
            });

        } else {
            const listContainer = this.container.querySelector('.rl-list-container');
            if (listContainer) listContainer.innerHTML = listHTML;
        }
    };
    
    render();
  }

  public close() {
    const overlay = this.container.querySelector('.modal-overlay') as HTMLElement;
    if (overlay) {
      overlay.style.opacity = "0";
      overlay.style.transition = "opacity 0.2s ease";
      
      const contentBox = overlay.firstElementChild as HTMLElement;
      if (contentBox) {
        contentBox.style.transform = "scale(0.8) translateY(20px)";
        contentBox.style.opacity = "0";
        contentBox.style.transition = "all 0.2s ease";
      }
      
      setTimeout(() => {
        this.container.style.display = "none";
        this.container.innerHTML = "";
      }, 200);
    } else {
      this.container.style.display = "none";
      this.container.innerHTML = "";
    }
  }

  /**
   * 🏆 TỔNG KẾT TRẬN ĐẤU (Match Summary & Loot)
   */
  public openMatchSummary(gameData: any, result: any) {
    let dropsHTML = "";
    if (result && result.earnedDrops) {
      Object.keys(result.earnedDrops).forEach(item => {
        const amt = result.earnedDrops[item];
        const uiItem = this.ITEM_CATALOG.find(i => i.id === item || i.id === `mat_${item}` || i.id === `manh_${item}`);
        const name = uiItem?.name || item;
        const img = uiItem?.image || `/assets/item_${item}.png`;
        dropsHTML += `
          <div style="display:flex; flex-direction:column; align-items:center; background:rgba(0,0,0,0.4); padding:10px; border-radius:8px; border:1px solid #ffca28; width: 80px;">
            <img src="${img}" onerror="this.src='/assets/mat_bac.png'" style="width:40px; height:40px; object-fit:contain; filter:drop-shadow(0 0 5px #ffca28);">
            <div style="font-size:10px; color:#fff; text-align:center; margin-top:5px; height:24px; overflow:hidden;">${name}</div>
            <div style="font-weight:bold; color:#ffeb3b; font-size:14px; text-shadow:0 1px 2px #000;">+ ${amt}</div>
          </div>
        `;
      });
    }

    const titleColor = gameData.isVictory ? "#ffd700" : "#ef5350";
    const titleText = gameData.isVictory ? "🎉 CHIẾN THẮNG" : "💀 THẤT BẠI";
    const bgGradient = gameData.isVictory ? "linear-gradient(135deg, #1b5e20, #004d40)" : "linear-gradient(135deg, #b71c1c, #4a148c)";

    this.container.innerHTML = `
      <div class="modal-overlay" style="z-index: 100000;">
        <div style="width: 600px; background: ${bgGradient}; border: 4px solid ${titleColor}; border-radius: 12px; display:flex; flex-direction:column; padding:0; overflow:hidden; box-shadow: 0 0 30px ${titleColor}; animation: zoomInPopup 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
          
          <div style="background: rgba(0,0,0,0.5); padding: 20px; text-align:center;">
            <h1 style="margin:0; font-size: 36px; color: ${titleColor}; text-shadow: 0 4px 6px rgba(0,0,0,0.8);">${titleText}</h1>
            <div style="color: #cfd8dc; font-size: 14px; margin-top: 5px; text-transform: uppercase;">CHẾ ĐỘ: ${gameData.gameMode === 'pve' ? 'PHỤ BẢN CHIẾN DỊCH' : gameData.gameMode.toUpperCase()}</div>
          </div>

          <div style="padding: 25px; display:flex; flex-direction:column; gap:20px; align-items:center;">
            
            <div style="display:flex; width: 100%; justify-content: space-around; background: rgba(0,0,0,0.3); padding: 15px; border-radius: 8px;">
              <div style="text-align:center;">
                <div style="color:#b0bec5; font-size:12px;">DIỆT BỌN MÁY</div>
                <div style="font-size: 28px; font-weight:900; color:#ff5252;">${gameData.kills} <span style="font-size:16px;">⚔️</span></div>
              </div>
              <div style="text-align:center;">
                <div style="color:#b0bec5; font-size:12px;">TỬ TRẬN</div>
                <div style="font-size: 28px; font-weight:900; color:#9e9e9e;">${gameData.deaths} <span style="font-size:16px;">💀</span></div>
              </div>
              ${gameData.gameMode === 'pve' ? `
              <div style="text-align:center;">
                <div style="color:#b0bec5; font-size:12px;">VƯỢT ẢI</div>
                <div style="font-size: 28px; font-weight:900; color:#4dd0e1;">${gameData.wavesCompleted} <span style="font-size:16px;">🌊</span></div>
              </div>
              ` : ''}
            </div>

            <h3 style="color:#fff; margin:0; font-size:18px; border-bottom: 1px dashed rgba(255,255,255,0.3); padding-bottom: 5px; width:100%; text-align:center;">🎁 CHIẾN LỢI PHẨM ${result?.levelUp ? '<span style="color:#69f0ae; font-size:14px; animation: flash 1s infinite;">(LEVEL UP!)</span>' : ''}</h3>
            
            <div style="display:flex; flex-wrap:wrap; justify-content: center; gap:15px; width: 100%;">
              <!-- EXP -->
              <div style="display:flex; flex-direction:column; align-items:center; background:rgba(0,0,0,0.4); padding:10px; border-radius:8px; border:1px solid #4caf50; width: 80px;">
                <div style="font-size:24px; filter:drop-shadow(0 0 5px #4caf50);">🔥</div>
                <div style="font-size:10px; color:#fff; text-align:center; margin-top:5px; height:24px;">EXP Điểm</div>
                <div style="font-weight:bold; color:#a5d6a7; font-size:14px;">+ ${result?.earnedExp || 0}</div>
              </div>
              <!-- Bạc -->
              <div style="display:flex; flex-direction:column; align-items:center; background:rgba(0,0,0,0.4); padding:10px; border-radius:8px; border:1px solid #bdbdbd; width: 80px;">
                <div style="font-size:24px; filter:drop-shadow(0 0 5px #bdbdbd);">⚪</div>
                <div style="font-size:10px; color:#fff; text-align:center; margin-top:5px; height:24px;">Bạc</div>
                <div style="font-weight:bold; color:#eeeeee; font-size:14px;">+ ${result?.earnedSilver || 0}</div>
              </div>

              <!-- Item Drops -->
              ${dropsHTML}
              ${!dropsHTML && !result ? '<div style="color:#757575; font-size:12px; margin-top:10px;">Guest không nhận đồ rớt</div>' : ''}
            </div>

            <button onclick="window.location.reload()" style="margin-top:20px; padding: 15px 40px; font-size: 20px; font-weight: bold; background: linear-gradient(180deg, #ff9800, #f57c00); border: 2px solid #fff; border-radius: 30px; color: #fff; cursor: pointer; text-shadow: 0 2px 2px #000; box-shadow: 0 5px 15px rgba(0,0,0,0.5); transition: all 0.2s;">
              🔙 VỀ SẢNH
            </button>

          </div>
        </div>
      </div>
    `;
    this.container.style.display = "block";
  }

  /**
   * 👑 BẢNG XẾP HẠNG (Leaderboard)
   */
  public async openLeaderboard() {
    this.container.innerHTML = `<div class="modal-overlay popup-top"><div class="modal-box" style="padding:40px;text-align:center;color:#fff;">Đang tải dữ liệu Bảng Xếp Hạng...</div></div>`;
    this.container.style.display = "block";

    try {
      const res = await fetch("http://localhost:2567/api/leaderboard");
      const data = await res.json();
      if (!data.success) throw new Error("Fetch failed");

      const list = data.leaderboard as any[];

      const rowsHTML = list.map((u, i) => `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1); background: ${i % 2 === 0 ? 'rgba(0,0,0,0.2)' : 'transparent'};">
          <div style="width: 50px; font-weight: 900; font-size: 18px; color: ${i===0?'#ffd700':i===1?'#c0c0c0':i===2?'#cd7f32':'#fff'}; text-shadow: 1px 1px 2px #000;">#${i + 1}</div>
          <div style="flex: 1; text-align: left; font-weight: bold; color: #4fc3f7; font-size: 16px;">
            ${u.displayName}
            <span style="font-size: 11px; color: #9e9e9e; margin-left: 5px;">(@${u.username})</span>
          </div>
          <div style="width: 100px; color: #ffeb3b; font-weight: bold;">Lv.${u.level}</div>
          <div style="width: 120px; color: #e0e0e0; display: flex; align-items: center; gap: 4px;">⚪ ${u.silver.toLocaleString()}</div>
          <div style="width: 80px; color: #a5d6a7; font-weight: bold;">${u.tanks} Tanks</div>
        </div>
      `).join("");

      this.container.innerHTML = `
        <div class="modal-overlay popup-top">
          <div class="modal-box" style="width: 700px; height: 500px; padding: 0; background: linear-gradient(180deg, #102027 0%, #263238 100%); border: 3px solid #ffca28; display: flex; flex-direction: column;">
            <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'" style="position: absolute; right: 10px; top: 10px; z-index: 10;">✖</button>
            <div style="background: linear-gradient(90deg, transparent, rgba(255, 202, 40, 0.5), transparent); padding: 15px; text-align: center;">
              <h2 style="margin: 0; color: #fff; font-size: 24px; text-shadow: 0 2px 4px #000; letter-spacing: 2px;">👑 BẢNG XẾP HẠNG TOP SERVER 👑</h2>
            </div>
            
            <!-- Thẻ Header của Bảng -->
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 15px; background: rgba(0,0,0,0.5); font-weight: bold; color: #ffab00; border-bottom: 2px solid #546e7a;">
              <div style="width: 50px;">HẠNG</div>
              <div style="flex: 1; text-align: left;">TÊN CHỈ HUY</div>
              <div style="width: 100px;">CẤP ĐỘ</div>
              <div style="width: 120px;">TÀI SẢN (BẠC)</div>
              <div style="width: 80px;">SỐ XE </div>
            </div>

            <div style="flex: 1; overflow-y: auto; padding: 5px 15px;">
              ${rowsHTML || '<div style="color:#fff; text-align:center; padding:20px;">Chưa có dữ liệu</div>'}
            </div>
          </div>
        </div>
      `;

    } catch (e) {
      this.container.innerHTML = `<div class="modal-overlay popup-top"><div class="modal-box" style="padding:40px;text-align:center;color:#fff;">Lỗi khi tải Bảng Xếp Hạng. <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'">Đóng</button></div></div>`;
    }
  }



  /**
   * 📅 ĐIỂM DANH (Attendance)
   */
  public openAttendance(userData: UserData | null) {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    const daysInMonth = new Date(today.getFullYear(), currentMonth, 0).getDate();

    // Giả lập dữ liệu điểm danh: mảng các ngày đã điểm danh
    const attendedDatesStr = localStorage.getItem("bb_attended_dates");
    let attendedDates: number[] = [];
    try { if (attendedDatesStr) attendedDates = JSON.parse(attendedDatesStr); } catch(e){}

    let daysHTML = "";
    for (let i = 1; i <= daysInMonth; i++) {
        const isToday = i === currentDay;
        const isAttended = attendedDates.includes(i);
        const isPast = i < currentDay && !isAttended;
        const isFuture = i > currentDay;
        
        let statusClass = "att-day ";
        if (isAttended) statusClass += "attended ";
        else if (isPast) statusClass += "missed ";
        else if (isToday) statusClass += "active-today ";
        else if (isFuture) statusClass += "future ";

        const reward = i % 7 === 0 ? "🎁" : "🪙"; // Quà xịn vào cuối tuần
        
        daysHTML += `
            <div class="${statusClass}">
              <div class="att-num">Ngày ${i}</div>
              <div class="att-reward">${reward}</div>
              ${isAttended ? '<div class="att-check">✔️</div>' : ''}
              ${isPast ? '<div style="color:red; font-size:10px; font-weight:bold; margin-top:2px;">Bỏ lỡ</div>' : ''}
              ${(isToday && !isAttended) ? `<button class="att-btn" id="btn-do-attend-${i}">Nhận</button>` : ''}
            </div>
        `;
    }

    this.container.innerHTML = `
      <div class="modal-overlay popup-top">
        <div class="modal-box sp-confirm-box" style="width:700px; height:500px; border: 4px solid #f0f0f0; background: radial-gradient(circle, #e3f2fd 0%, #bbdefb 100%);">
          <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'">✖</button>
          
          <div style="background: linear-gradient(90deg, #1976d2, #2196f3); padding: 15px; text-align: center; color: white; font-weight: 900; font-size: 20px; text-shadow: 1px 1px 2px #000; letter-spacing: 2px;">
            ĐIỂM DANH THÁNG ${currentMonth}
          </div>
          
          <div style="padding: 20px; overflow-y: auto; height: 100%;">
            <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px;">
              ${daysHTML}
            </div>
          </div>
        </div>
      </div>
    `;
    this.container.style.display = "block";

    // Bind event cho nút nhận hôm nay
    const btnAttend = this.container.querySelector(`#btn-do-attend-${currentDay}`);
    if (btnAttend) {
      btnAttend.addEventListener("click", () => {
          alert(`✅ Đã điểm danh thành công Ngày ${currentDay}! Nhận 100 Xu.`);
          attendedDates.push(currentDay);
          localStorage.setItem("bb_attended_dates", JSON.stringify(attendedDates));
          this.openAttendance(userData); // Rerender
      });
    }
  }

  /**
   * 🎡 VÒNG QUAY MAY MẮN (Lucky Wheel)
   */
  public openLuckyWheel(userData: UserData | null) {
    this.container.innerHTML = `
      <div class="modal-overlay popup-top">
        <div class="modal-box sp-confirm-box" style="width:500px; height:550px; border: 4px solid #f0f0f0; background: radial-gradient(circle, #ffe082 0%, #ffca28 100%);">
          <button class="sp-close-v2" onclick="document.getElementById('ui-modals-layer').style.display='none'">✖</button>
          
          <div style="background: linear-gradient(90deg, #ff8f00, #ff6f00); padding: 15px; text-align: center; color: white; font-weight: 900; font-size: 20px; text-shadow: 1px 1px 2px #000; letter-spacing: 2px;">
            VÒNG QUAY MAY MẮN
          </div>
          
          <div style="padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; position: relative;">
            
            <!-- Vòng quay UI giả lập -->
            <div id="lucky-wheel-spin" style="width: 250px; height: 250px; border-radius: 50%; background: conic-gradient(#ff5252 0% 16.6%, #4fc3f7 16.6% 33.3%, #ffb74d 33.3% 50%, #81c784 50% 66.6%, #ba68c8 66.6% 83.3%, #e0e0e0 83.3% 100%); border: 8px solid #fff; box-shadow: 0 10px 20px rgba(0,0,0,0.3); position: relative; transition: transform 3s cubic-bezier(0.25, 1, 0.5, 1);">
              <!-- Center pin -->
              <div style="position: absolute; top:50%; left:50%; transform:translate(-50%, -50%); width:30px; height:30px; background:#fff; border-radius:50%; box-shadow: 0 2px 5px rgba(0,0,0,0.5);"></div>
            </div>
            
            <div style="position: absolute; top: 120px; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 20px solid transparent; border-right: 20px solid transparent; border-top: 30px solid #fff; z-index: 10; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.5));"></div>
            
            <button id="btn-spin-wheel" style="margin-top: 40px; padding: 15px 40px; background: linear-gradient(180deg, #ff5252, #c62828); color: white; font-weight: 900; font-size: 18px; border: 3px solid #ff1744; border-radius: 30px; cursor: pointer; box-shadow: 0 5px 15px rgba(0,0,0,0.3); text-shadow: 1px 1px 2px #000; text-transform: uppercase;">
              QUAY NGAY (100 Xu)
            </button>
            <div style="margin-top: 15px; color: #b71c1c; font-weight: 800;">Xu của bạn: ${userData?.coins || 0}🪙</div>
          </div>
        </div>
      </div>
    `;
    this.container.style.display = "block";

    const btnSpin = this.container.querySelector("#btn-spin-wheel") as HTMLButtonElement;
    const wheel = this.container.querySelector("#lucky-wheel-spin") as HTMLDivElement;
    let isSpinning = false;

    btnSpin?.addEventListener("click", () => {
      if (isSpinning) return;
      isSpinning = true;
      
      const randomDeg = 360 * 5 + Math.floor(Math.random() * 360); // Quay 5 vòng + random góc
      wheel.style.transform = `rotate(${randomDeg}deg)`;
      
      setTimeout(() => {
        alert("🎉 Chúc mừng! Bạn nhận được Mảnh Tank hiếm!");
        isSpinning = false;
        wheel.style.transition = "none";
        wheel.style.transform = `rotate(${randomDeg % 360}deg)`; // Reset góc để quay lần sau
        setTimeout(() => wheel.style.transition = "transform 3s cubic-bezier(0.25, 1, 0.5, 1)", 50);
      }, 3000);
    });
  }

  private getIcon(type: string) {
    if (type === "material") return "🔮";
    if (type === "equipment") return "🛡️";
    if (type === "chest") return "🎁";
    return "💰";
  }

  private applyStyles() {
    const style = document.createElement("style");
    style.textContent = `
      #ui-modals-layer { position: fixed; inset: 0; z-index: 9999; }
      .modal-overlay {
        position: absolute; inset: 0; background: rgba(0,0,0,0.8);
        display: flex; justify-content: center; align-items: center;
        backdrop-filter: blur(5px);
        animation: modalFadeIn 0.25s ease forwards;
        transform-origin: center center;
      }
      @keyframes modalFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes modalZoomIn {
        from { transform: scale(0.9) translateY(20px); opacity: 0; }
        to { transform: scale(1) translateY(0); opacity: 1; }
      }

      .modal-box {
        background: #0d1117; border: 2px solid #CCA142; border-radius: 10px;
        box-shadow: 0 0 50px rgba(204,161,66,0.3);
        width: 800px; height: 600px; display: flex; flex-direction: column;
        position: relative; overflow: hidden;
        animation: modalZoomIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
      }
      
      .modal-close {
        position: absolute; top: 10px; right: 15px; background: transparent;
        border: none; color: #ff5252; font-size: 24px; cursor: pointer; font-weight: bold;
      }
      .modal-close:hover { transform: scale(1.2); }

      .modal-header {
        background: linear-gradient(180deg, #1c2533, #0a0e15); border-bottom: 2px solid #2a3a50;
        padding: 15px 20px; display: flex; justify-content: space-between; align-items: center;
      }
      .modal-header h2 { color: #CCA142; margin: 0; font-size: 22px; font-weight: 800; }
      .modal-wallet { color: #fff; display: flex; gap: 15px; font-weight: bold; }

      /* === SHOP V2 100% REPLICA === */
      .sp-box-v2 {
        width: 1050px; height: 580px; background: #fff;
        border: 4px solid #f8f9fa; border-radius: 12px;
        box-shadow: inset 0 0 0 2px #fff, 0 10px 40px rgba(0,0,0,0.5);
        position: relative; display: flex; flex-direction: column; overflow: visible;
        padding-top: 10px;
        animation: modalZoomIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
      }
      .sp-close-v2 {
        position: absolute; right: 0px; top: 0px; z-index: 20;
        width: 25px; height: 25px; border-radius: 50%; display: flex; justify-content: center; align-items: center;
        background: radial-gradient(circle, #f44336 0%, #b71c1c 100%);
        border: 2px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.5); font-family: Arial;
        color: #fff; font-weight: 900; font-size: 14px; cursor: pointer; text-shadow: 1px 1px 1px rgba(0,0,0,0.5);
      }
      .sp-close-v2:hover { transform: scale(1.1); }
      .sp-header-tab {
        position: absolute; top: -14px; left: 50%; transform: translateX(-50%);
        background: linear-gradient(180deg, #f8f9fa, #ced4da, #6c757d);
        border: 2px solid #fff; border-radius: 10px 10px 6px 6px;
        padding: 4px 60px; font-weight: 900; color: #fff; text-shadow: 1px 1px 2px #000;
        font-size: 13px; box-shadow: inset 0 2px 5px #fff, 0 4px 8px rgba(0,0,0,0.3);
        letter-spacing: 2px; z-index: 10;
      }
      .sp-main-v2 {
        display: flex; flex: 1; padding: 6px; gap: 6px;
        background: #fff; border-radius: 0 0 10px 10px;
      }
      /* LEFT — Chính xác BangBang gốc */
      .sp-left-v2 {
        width: 200px; border: 3px solid #5bc0de; border-radius: 12px;
        display: flex; flex-direction: column; align-items: center; overflow: hidden;
        background: linear-gradient(180deg, #87ceeb 0%, #5dade2 30%, #85c1e9 60%, #aed6f1 100%);
        box-shadow: 0 0 10px rgba(93,173,226,0.4); position: relative;
        padding-top: 8px;
      }
      /* Level badge — khiên vàng góc trên trái */
      .sp-lv-badge {
        position: absolute; top: 4px; left: 4px; z-index: 5;
        width: 34px; height: 38px; border-radius: 4px 4px 50% 50%;
        background: linear-gradient(180deg, #ffd700, #ff8c00);
        border: 2px solid #b8860b; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.5);
      }
      .sp-lv-num { color: #fff; font-weight: 900; font-size: 15px; text-shadow: 1px 1px 2px #8b4513; }
      /* Tên nhân vật */
      .sp-char-name {
        color: #1a3c5e; font-size: 13px; font-weight: 900; text-align: right;
        width: 100%; padding: 6px 10px 0; box-sizing: border-box;
        text-shadow: 0 1px 0 rgba(255,255,255,0.6);
        font-style: italic;
      }
      /* Avatar — to chiếm phần lớn panel */
      .sp-avatar-wrap {
        position: relative; margin: 2px 0 4px; width: 160px; height: 190px;
        display: flex; align-items: center; justify-content: center;
      }
      .sp-avatar-img {
        width: 160px; height: 190px; object-fit: contain;
        filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.4));
      }
      .sp-vip-tag {
        position: absolute; bottom: 2px; left: 50%; transform: translateX(-50%);
        background: linear-gradient(180deg, #ff6f00, #e65100);
        color: #fff; font-size: 11px; font-weight: 900; padding: 3px 16px;
        border-radius: 12px; border: 2px solid #ffd740;
        text-shadow: 1px 1px 1px rgba(0,0,0,0.6); white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4); letter-spacing: 1px;
      }
      /* Tiền tệ — nền xanh nhạt sáng hơn */
      .sp-l-currencies {
        width: 100%;
        background: linear-gradient(180deg, #3498db, #2e86c1);
        border-top: 2px solid #85c1e9; border-bottom: 2px solid #85c1e9;
        padding: 6px 12px; display: flex; flex-direction: column; gap: 4px;
      }
      .sp-curr-row { display: flex; justify-content: space-between; align-items: center; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.2);}
      .sp-curr-row:last-child { border-bottom: none; }
      .sp-c-icon { font-size: 12px; font-weight: 800; color: #ecf0f1; display: flex; align-items: center; gap: 5px; }
      .sp-c-icon::before { content: '🪙'; font-size: 13px; }
      .sp-curr-row:nth-child(2) .sp-c-icon::before { content: '🔷'; }
      .sp-curr-row:nth-child(3) .sp-c-icon::before { content: '⚪'; }
      .sp-c-val { color: #fff; font-weight: 900; font-size: 14px; font-family: 'Arial', sans-serif; text-shadow: 1px 1px 1px rgba(0,0,0,0.3); }
      /* Nút Nạp tiền — VÀNG CAM giống gốc */
      .sp-btn-nap {
        background: linear-gradient(180deg, #ffe082, #ffca28, #ffb300);
        border: 2px solid #fff; border-radius: 25px;
        color: #e65100; font-weight: 900; font-size: 13px; padding: 10px 0;
        cursor: pointer; text-shadow: 0 1px 0 rgba(255,255,255,0.5);
        box-shadow: 0 3px 8px rgba(0,0,0,0.25);
        width: calc(100% - 16px); margin: 8px 8px 0;
        transition: all 0.2s; letter-spacing: 0.5px;
      }
      .sp-btn-nap:hover { filter: brightness(1.1); transform: scale(1.03); }
      /* Nút KHO — xanh teal nhạt */
      .sp-l-actions { padding: 6px 8px 10px; width: 100%; box-sizing: border-box; }
      .sp-btn-kho {
        background: linear-gradient(180deg, #4dd0e1, #26c6da, #00acc1); color: #fff;
        border: 2px solid #b2ebf2; font-weight: 900; font-size: 14px; padding: 9px;
        border-radius: 25px; cursor: pointer; text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
        box-shadow: 0 3px 8px rgba(0,0,0,0.25); transition: 0.2s;
        display: flex; justify-content: center; align-items: center; gap: 6px;
        width: 100%;
      }
      .sp-btn-kho:hover { filter: brightness(1.15); transform: scale(1.03); }
      
      /* RIGHT */
      .sp-right-v2 { flex: 1; display: flex; flex-direction: column; padding-left: 8px; }
      .sp-rtabs-v2 { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 4px; margin-bottom: -2px; z-index: 5; padding-right: 40px; }
      .sp-rtab-v2 {
        background: linear-gradient(180deg, #64b5f6, #29b6f6); color: #fff; font-size: 11px; font-weight: 900;
        padding: 5px 12px 7px; border-radius: 6px 6px 0 0; cursor: pointer;
        border: 2px solid #fff; border-bottom: none; transition: 0.2s;
        box-shadow: 0 -2px 5px rgba(0,0,0,0.1); 
      }
      .sp-rtab-v2.active { background: #1fa3dc; padding-top: 6px; }
      
      .sp-inner-v2 {
        flex: 1; background: #c9ebfb; border: 4px solid #fff; border-radius: 8px;
        display: flex; flex-direction: column; box-shadow: 0 0 0 2px #1fa3dc inset, 0 4px 10px rgba(0,0,0,0.2); overflow: hidden;
      }
      .sp-subtabs-v2 { display: flex; gap: 4px; padding: 8px 16px; background: #1fa3dc; border-bottom: 2px solid #148f c1; align-items: center; }
      .sp-subtab-v2 {
        background: #fff; color: #1fa3dc; border: 1px solid #148fc1;
        font-size: 11px; font-weight: 900; padding: 4px 18px; cursor: pointer;
        border-radius: 4px; transition: 0.2s;
      }
      .sp-subtab-v2.active { background: #0288d1; color: #fff; border-color: #0288d1; box-shadow: inset 0 2px 4px rgba(0,0,0,0.3); }
      
      .sp-grid-v2 {
        flex: 1; padding: 12px; display: grid;
        grid-template-columns: repeat(3, 1fr); gap: 12px;
        grid-auto-rows: max-content; overflow-y: auto; align-content: start;
      }
      
      .sp-item-card-v2 {
        background: #fff; border: 2px solid #81d4fa; border-radius: 8px;
        display: flex; flex-direction: column; position: relative; overflow: hidden;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
      }
      .sp-item-card-v2.rarity-orange { border-color: #ffb300; }
      .sp-item-card-v2.rarity-purple { border-color: #ab47bc; }
      .sp-item-card-v2.rarity-blue { border-color: #29b6f6; }
      
      .sp-item-top-v2 {
        padding: 5px 10px; color: #fff; font-weight: 900; font-size: 13px;
        display: flex; justify-content: flex-start; align-items: center; gap: 8px;
        border-radius: 6px 6px 0 0; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
      }
      .sp-item-name-v2 { letter-spacing: 0.5px; z-index: 2;}
      .sp-os-btn {
        background: linear-gradient(180deg, #aed581, #7cb342); border: 1px solid #fff; color: #fff; text-shadow: 0 1px 1px #33691e;
        border-radius: 4px; font-size: 9px; padding: 3px 8px; cursor: pointer; font-weight: 900; box-shadow: 0 2px 2px rgba(0,0,0,0.3); z-index:2;
      }
      
      /* Ribbons */
      .sp-ribbon-tl {
        position: absolute; top: 6px; left: -28px; padding: 2px 28px;
        color: #fff; font-size: 9px; font-weight: 900; transform: rotate(-45deg);
        text-shadow: 1px 1px 1px rgba(0,0,0,0.5); box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-align: center;
        z-index: 10;
      }
      .sp-ribbon-tr {
        position: absolute; top: 6px; right: -28px; padding: 2px 28px;
        color: #fff; font-size: 9px; font-weight: 900; transform: rotate(45deg);
        box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-shadow: 1px 1px 1px rgba(0,0,0,0.5); text-align: center;
        z-index: 10;
      }
      .sp-ribbon-tl.orange { background: #ff9800; }
      .sp-ribbon-tl.red { background: #e53935; }
      .sp-ribbon-tr.purple { background: #8e24aa; }
      .sp-ribbon-tr.green { background: #4caf50; }
      
      .sp-item-body-v2 { padding: 8px; display: flex; flex-direction: column; flex: 1; }
      .sp-timer-v2 { color: #d32f2f; font-size: 11px; font-weight: 900; margin-bottom: 4px; margin-left: 5px;}
      .sp-item-content-v2 { display: flex; gap: 10px; flex: 1; margin-bottom: 8px; align-items: stretch;}
      .sp-icon-box-v2 {
        min-width: 80px; height: 80px; border: 2px dashed #ff9800; border-radius: 8px;
        background: #fff8e1; display: flex; justify-content: center; align-items: center; font-size: 40px;
      }
      /* Hình quả trứng chứa ảnh tank */
      .egg-shell {
        width: 64px; height: 76px; position: relative;
        border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
        background: linear-gradient(160deg, #fff8e1 0%, #ffe082 30%, #ffb300 70%, #ff8f00 100%);
        border: 2.5px solid #e65100;
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        box-shadow: 0 3px 10px rgba(230,81,0,0.3), inset 0 -8px 15px rgba(0,0,0,0.08);
        transition: transform 0.2s;
      }
      .egg-shell:hover { transform: scale(1.08) rotate(-3deg); }
      .egg-shell::before {
        content: ''; position: absolute; top: 4px; left: 8px;
        width: 18px; height: 10px; border-radius: 50%;
        background: rgba(255,255,255,0.6);
        transform: rotate(-30deg);
      }
      .egg-tank-img {
        width: 48px; height: 48px; object-fit: contain;
        filter: drop-shadow(0 1px 3px rgba(0,0,0,0.4));
        position: relative; z-index: 1;
      }
      .sp-desc-v2 { flex: 1; font-size: 11px; color: #424242; font-weight: 600; line-height: 1.3; border-top: 1px solid #eee; padding-top: 4px; }
      
      .sp-price-row-v2 { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 4px; border-top: 1px dashed #ccc; padding-top: 6px;}
      .sp-price-col-v2 { display: flex; flex-direction: column; gap: 2px; }
      .sp-old-price-v2 { color: #f44336; font-weight: bold; font-size: 11px; min-height: 14px; margin-left: 12px; }
      .sp-old-price-v2 .price-strike { position: relative; display: inline-block; }
      .sp-old-price-v2 .price-strike::after { content: ''; position: absolute; left: -2px; right: -2px; top: 50%; height: 2px; background: red; transform: rotate(-10deg); }
      
      .sp-new-price-v2 { background: #fff8e1; border: 1px solid #ffc107; padding: 2px 10px; border-radius: 4px; color: #3e2723; font-weight: 900; font-size: 13px; display: flex; align-items: center; gap: 4px;}
      .gold-bar { display: inline-block; width: 14px; height: 10px; background: #ffb300; border: 1px solid #f57f17; transform: skewX(-15deg); }
      
      .sp-btns-v2 { display: flex; gap: 6px; }
      .sp-btn-buy-v2 { background: linear-gradient(180deg, #ffca28, #f57f17); border: 2px solid #fff; border-radius: 6px; color: #fff; font-weight: 900; font-size: 12px; padding: 4px 18px; cursor: pointer; text-shadow: 1px 1px 1px #b45309; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
      .sp-btn-gift-v2 { background: linear-gradient(180deg, #aed581, #558b2f); border: 2px solid #fff; border-radius: 6px; color: #fff; font-weight: 900; font-size: 12px; padding: 4px 18px; cursor: pointer; text-shadow: 1px 1px 1px #1b5e20; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
      
      .sp-pagination-v2 {
        display: flex; justify-content: center; align-items: center; gap: 8px;
        background: #1fa3dc; border-top: 2px solid #fff; padding: 8px;
        box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
      }
      .sp-page-v2 {
        width: 22px; height: 22px; background: transparent; border: 2px solid transparent; border-radius: 50%;
        color: #fff; font-size: 12px; font-weight: 900; display: flex;
        justify-content: center; align-items: center; cursor: pointer; transition: 0.2s;
      }
      .sp-page-v2.active { background: #8bc34a; border-color: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); color: #fff; }
      .sp-arrow-v2 { background: transparent; border: none; color: #fff; font-size: 16px; cursor: pointer; font-weight: 900; text-shadow: 1px 1px 2px rgba(0,0,0,0.5); }
      
      /* === INVENTORY V2 === */
      .inv-box-v2 {
        width: 860px; height: 500px; padding: 15px 10px 10px 10px;
        background: #3eb5f1; border: 4px solid #fff; border-radius: 12px;
        position: relative; font-family: sans-serif;
        box-shadow: inset 0 0 0 2px #b0e5fb, 0 10px 30px rgba(0,0,0,0.5);
      }
      .inv-title-badge-v2 {
        position: absolute; top: -14px; left: 50%; transform: translateX(-50%);
        background: linear-gradient(180deg, #f5f5f5, #d4d4d4);
        padding: 2px 40px; border-radius: 16px; border: 3px solid #fff;
        color: #fff; font-weight: 900; font-size: 16px; text-shadow: 1px 1px 2px #888;
        box-shadow: 0 4px 6px rgba(0,0,0,0.4); z-index: 10;
      }
      .inv-close-btn-v2 {
        position: absolute; right: -8px; top: -8px;
        width: 28px; height: 28px; background: #e53935; color: #fff;
        border: 2px solid #fff; border-radius: 50%; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3); z-index: 10;
      }
      .inv-main-v2 {
        display: flex; gap: 8px; height: 100%;
      }
      
      /* Cột trái */
      .inv-left-v2 {
        width: 180px; background: #1fa2e9; border: 2px solid #00d2ff;
        border-radius: 8px; padding: 10px; display: flex; flex-direction: column;
        box-shadow: inset 0 2px 5px rgba(0,0,0,0.2); position: relative;
      }
      .inv-char-top-v2 { position: relative; height: 40px; }
      .inv-brand-level { position: absolute; left: -5px; top: -5px; width: 40px; height: 20px; background: gold; color: red; font-size: 10px; font-weight: bold; }
      .inv-char-name-v2 { color: #ffe259; font-weight: 900; font-size: 14px; text-align: center; text-shadow: 1px 1px 2px #000; }
      .inv-vip-v2 { position: absolute; right: -5px; top: 0; color: #fff; font-size: 12px; font-weight: 900; background: #ab47bc; padding: 2px 8px; border-radius: 10px; border: 1px solid #ce93d8; text-shadow: 1px 1px 1px #000; }
      
      .inv-avatar-v2 { flex: 1; display:flex; justify-content:center; align-items:center; }
      .inv-avatar-v2 img { width: 140px; height: 140px; object-fit: contain; }
      
      .inv-exp-row-v2 { display: flex; align-items: center; gap: 6px; margin-top: auto; margin-bottom: 10px; }
      .inv-exp-lbl { color: #fff; font-weight: 900; font-size: 12px; text-shadow: 1px 1px 1px #000; }
      .inv-exp-bar-v2 { flex: 1; height: 16px; background: #000; border: 1px solid #fff; border-radius: 8px; position: relative; overflow:hidden;}
      .inv-exp-fill-v2 { height: 100%; background: #4fc3f7; }
      .inv-exp-data-v2 { position: absolute; inset: 0; display:flex; justify-content:center; align-items:center; color: #fff; font-size: 10px; font-weight: bold; }
      
      .inv-stats-v2 { display: flex; flex-direction: column; gap: 4px; }
      .inv-stat-row-v2 { background: #0c82c9; display:flex; border-radius: 10px; padding: 2px 8px; align-items: center; justify-content: space-between; }
      .inv-sl-lbl { color: #fff; font-size: 10px; font-weight: 900; text-shadow: 1px 1px 1px #000; }
      .inv-sl-val { color: #fff; font-size: 10px; font-weight: bold; }
      
      /* Cột phải */
      .inv-right-v2 { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
      
      .inv-tabs-v2 { display: flex; padding-left: 20px; }
      .inv-tab {
        background: #2099e0; color: #fff; font-size: 11px; font-weight: 900;
        padding: 5px 12px; border-radius: 8px 8px 0 0; border: 1px solid #1a8ccf;
        border-bottom: none; cursor: pointer; text-shadow: 1px 1px 1px #000;
        margin-right: -4px; z-index: 1; position: relative;
      }
      .inv-tab.active { background: #4bc6f9; color: #fff; border-color: #aaeaff; z-index: 2; padding-top: 8px; margin-top: -3px; }
      
      .inv-grid-wrap-v2 {
        flex: 1; background: #4bc6f9; border-radius: 8px; border-top-left-radius: 0;
        border: 2px solid #aaeaff; padding: 6px; box-shadow: inset 0 2px 6px rgba(0,0,0,0.1);
      }
      .inv-items-grid-v2 { display: grid; grid-template-columns: repeat(9, 1fr); grid-template-rows: repeat(4, 1fr); gap: 4px; height: 100%; }
      .inv-cell {
        background: linear-gradient(135deg, #a1e2fc, #66d2fb); border-radius: 6px;
        position: relative; display: flex; align-items: center; justify-content: center;
        border: 2px solid transparent; cursor: pointer; box-shadow: inset 0 0 10px rgba(255,255,255,0.5);
      }
      .inv-cell:hover { filter: brightness(1.1); transform: scale(1.05); z-index:10; }
      .inv-cell.selected { border: 2px solid #fff; box-shadow: 0 0 8px #fff; transform: scale(1.1); z-index: 10;}
      .inv-cell.rarity-orange { border-color: #ff9800; background: linear-gradient(135deg, #ffd180, #ff9800); }
      .inv-cell.rarity-purple { border-color: #e040fb; background: linear-gradient(135deg, #ea80fc, #e040fb); }
      .inv-cell.rarity-blue { border-color: #448aff; background: linear-gradient(135deg, #82b1ff, #448aff); }
      .inv-cell.rarity-green { border-color: #69f0ae; background: linear-gradient(135deg, #b9f6ca, #69f0ae); }
      .inv-cell.empty { background: rgba(0,100,200,0.1); border: 1px solid rgba(255,255,255,0.2); box-shadow:none; }
      
      .inv-c-icon { position: absolute; inset: 0; display:flex; justify-content:center; align-items:center; }
      .inv-c-qty { position: absolute; bottom: 1px; right: 3px; font-size: 11px; font-weight: 900; color: #fff; text-shadow: 1px 1px 1px #000; }
      
      .inv-cell-actions-v2 {
        position: absolute; top: calc(100% + 5px); right: -10px; z-index: 50; 
        display:flex; flex-direction:column; gap:4px; 
        background: #fff; padding: 4px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.5);
      }
      .inv-act-btn-v2 { 
        background: linear-gradient(180deg, #51c4ff, #1fa2e9); color:#fff; border:none; 
        font-size:12px; padding:4px 18px; cursor:pointer; font-weight:900; border-radius: 6px; width: 60px;
        text-shadow: 1px 1px 1px rgba(0,0,0,0.5); font-family: sans-serif; box-shadow: 0 2px 2px rgba(0,0,0,0.2) inset;
      }
      .inv-act-btn-v2:not(.btn-disabled):hover { filter: brightness(1.1); transform: scale(1.02); }
      .inv-act-btn-v2.btn-disabled { opacity: 0.5; cursor: not-allowed; filter: grayscale(1); }
      
      /* Footer */
      .inv-footer-v2 { display: flex; align-items: flex-end; justify-content: space-between; padding-top: 6px; height: 50px; position:relative; }
      
      .inv-wallet-v2 { display: flex; flex-direction: column; gap: 2px; margin-left: 10px; margin-bottom: 5px;}
      .inv-curr-v2 { color: #fff; font-size: 12px; font-weight: 900; text-shadow: 1px 1px 1px #000; display:flex; align-items:center; gap:4px; }
      
      .inv-paginator-v2 { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; }
      .pag-btn { background: transparent; border: none; color: #fff; font-size: 20px; font-weight: 900; cursor: pointer; text-shadow: 1px 1px 2px #000; }
      .pag-text { background: #1fa2e9; color: #fff; font-size: 12px; font-weight: 900; padding: 2px 14px; border-radius: 12px; border: 1px solid #aaeaff; }
      
      .inv-actions-v2 { display: flex; flex-direction: column; gap: 4px; padding-right: 5px; }
      .btn-sap-xep-v2 { background: linear-gradient(180deg, #cddc39, #9e9d24); border: 2px solid #f4ff81; color:#fff; font-weight:900; font-size:10px; padding: 4px 15px; border-radius:12px; text-shadow:1px 1px 1px #000; box-shadow:0 2px 4px rgba(0,0,0,0.3); cursor:pointer;}
      .btn-ban-vp-v2 { background: linear-gradient(180deg, #ffb300, #f57f17); border: 2px solid #ffe082; color:#fff; font-weight:900; font-size:10px; padding: 4px 15px; border-radius:12px; text-shadow:1px 1px 1px #000; box-shadow:0 2px 4px rgba(0,0,0,0.3); cursor:pointer;}
      .btn-den-shop-v2 { background: linear-gradient(180deg, #ff8a65, #e64a19); border: 2px solid #ffccbc; color:#fff; font-weight:900; font-size:10px; padding: 4px 15px; border-radius:12px; text-shadow:1px 1px 1px #000; box-shadow:0 2px 4px rgba(0,0,0,0.3); cursor:pointer;}
      .btn-mo-het-v2 { background: linear-gradient(180deg, #81d4fa, #29b6f6); border: 2px solid #fff; color:#fff; font-weight:900; font-size:10px; padding: 4px 15px; border-radius:12px; text-shadow:1px 1px 1px #000; box-shadow:0 2px 4px rgba(0,0,0,0.3); cursor:pointer;}

      .inv-action-btns { display: flex; flex-direction: column; gap: 4px; }
      .inv-action-btns button {
        padding: 5px 12px; border-radius: 12px; font-size: 9px; font-weight: 900; cursor: pointer;
        border: 2px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.2); color: #fff; width: 90px;
      }
      .inv-btn-sort { background: linear-gradient(180deg, #9ca3af, #6b7280); }
      .inv-btn-sell { background: linear-gradient(180deg, #f97316, #ea580c); }
      .inv-btn-open { background: linear-gradient(180deg, #f97316, #ea580c); }
      .inv-action-btns button:hover { filter: brightness(1.1); transform: translateY(-1px); }

      /* === TANK GARAGE V2 EXACT === */
      .tg-box-v2 {
         width: 960px; height: 560px; padding: 0 !important;
         background: linear-gradient(180deg, #42a5f5, #1e88e5);
         border: 4px solid #fff; border-radius: 10px;
         box-shadow: 0 0 0 2px #90caf9 inset, 0 10px 30px rgba(0,0,0,0.6);
         position: relative; display: flex; flex-direction: column; overflow: visible;
      }
      .tg-title-badge {
         position: absolute; top: -18px; left: 50%; transform: translateX(-50%); z-index: 10;
         color: #fff; font-size: 22px; font-weight: 900; 
         background: linear-gradient(180deg, #b3e5fc, #03a9f4, #0288d1);
         border: 2px solid #fff; border-radius: 20px; padding: 2px 25px; 
         box-shadow: 0 4px 6px rgba(0,0,0,0.5); font-family: sans-serif;
         text-shadow: 1px 2px 0px #01579b, -1px -1px 0px #01579b; letter-spacing: 2px;
      }
      .tg-close-btn-v2 {
         position: absolute; right: -12px; top: -12px; z-index: 10;
         width: 28px; height: 28px; border-radius: 50%;
         background: #f44336; color: #fff; font-weight: bold; font-size: 14px;
         border: 2px solid #fff; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.4);
      }
      
      .tg-body-v2 {
         flex: 1; display: flex; flex-direction: column; padding: 8px 12px 12px 12px; gap: 8px;
         background: url('/assets/bg_pattern.png') center / cover; border-radius: 8px;
      }
      
      /* TOP BAR */
      .tg-topbar-v2 { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
      
      .tg-tabs { display: flex; gap: 4px; }
      .tg-tab {
         background: linear-gradient(180deg, #4fc3f7, #0288d1);
         border: 1px solid #e1f5fe; border-radius: 6px; padding: 4px 12px;
         color: #fff; font-weight: 800; font-size: 11px; cursor: pointer;
         box-shadow: 0 2px 4px rgba(0,0,0,0.3); text-shadow: 0 1px 1px #000;
         transition: all 0.2s;
      }
      .tg-tab.active { background: linear-gradient(180deg, #ffca28, #f57f17); border-color: #fff; }
      
      .tg-center-title { display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .tct-lvl { color: #ffeb3b; font-weight: 900; font-size: 14px; text-shadow: 1px 1px 2px #000; margin-bottom: 2px; }
      .tct-name { color: #fff; font-weight: 900; font-size: 18px; text-shadow: 0 2px 4px rgba(0,0,0,0.8); letter-spacing: 1px; }
      
      .tg-rtabs { display: flex; gap: 4px; }
      .tg-rtab {
         background: transparent; color: #fff; font-weight: 800; font-size: 11px;
         border: 2px solid transparent; cursor: pointer; padding: 4px 14px; border-radius: 12px;
         text-shadow: 0 1px 1px #000;
      }
      .tg-rtab.active { background: linear-gradient(180deg, #ffca28, #f57f17); border: 2px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
      
      /* MAIN COLS */
      .tg-main-cols { display: flex; flex: 1; gap: 12px; }
      
      /* LEFT */
      .tg-col-left { width: 320px; display: flex; flex-direction: column; align-items: center; }
      .tg-hexagon-grid {
         display: flex; flex-wrap: wrap; justify-content: flex-start;
         width: 300px; margin-top: 15px; padding: 0;
      }
      .tg-hex-wrapper { position: relative; width: 84px; height: 96px; margin-right: 10px; margin-bottom: -18px; }
      .tg-hex-wrapper:nth-child(5n + 4) { margin-left: 47px; }
      
      .tg-hex {
         width: 100%; height: 100%;
         clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%);
         background: #1e293b; display: flex; justify-content: center; align-items: center;
         cursor: pointer; transition: all 0.2s;
      }
      .tg-hex.tg-selected { filter: drop-shadow(0 0 10px #00e5ff) brightness(1.2); }
      .tg-hex.tg-locked { filter: grayscale(100%) opacity(0.7); }
      .tg-hex:hover { transform: scale(1.05); }
      
      .tg-hex.rarity-green { background: linear-gradient(180deg, #4ade80, #16a34a); }
      .tg-hex.rarity-blue { background: linear-gradient(180deg, #38bdf8, #0ea5e9); }
      .tg-hex.rarity-purple { background: linear-gradient(180deg, #c084fc, #9333ea); }
      .tg-hex.rarity-orange { background: linear-gradient(180deg, #fbbf24, #d97706); }
      
      .tg-hex-bg {
         width: 90%; height: 90%; background: #0f172a;
         clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%);
         display: flex; justify-content: center; align-items: center;
      }
      .tg-hex-img { width: 130%; height: auto; transform: translateY(-5px); }
      
      .tg-hex-lvl {
         position: absolute; bottom: -5px; left: 50%; transform: translateX(-50%);
         color: #fff; font-size: 12px; font-weight: 900;
         padding: 2px 14px; border-radius: 6px; box-shadow: 0 2px 2px rgba(0,0,0,0.5); z-index: 5;
      }
      .badge-green { background: linear-gradient(180deg, #4ade80, #16a34a); }
      .badge-blue { background: linear-gradient(180deg, #38bdf8, #0ea5e9); }
      .badge-purple { background: linear-gradient(180deg, #c084fc, #9333ea); }
      .badge-orange { background: linear-gradient(180deg, #fbbf24, #d97706); }
      
      .tg-hx-chuchien {
         position: absolute; top: -6px; left: -12px; 
         background: linear-gradient(180deg, #ffca28, #f57f17); border: 2px solid #fff;
         color: #fff; font-size: 11px; font-weight: 900; padding: 3px 10px; border-radius: 4px; 
         transform: rotate(-15deg); z-index: 10; box-shadow: 0 3px 6px rgba(0,0,0,0.5); text-shadow: 1px 1px 2px #b45309;
      }
      
      .tg-pagination { display: flex; gap: 12px; justify-content: center; margin-top: auto; padding-bottom: 5px; }
      .tg-pg { color: #fff; font-weight: 900; cursor: pointer; text-shadow: 0 1px 2px #000; font-size: 14px; }
      .tg-pg.active { color: #ffeb3b; transform: scale(1.3); }
      .tg-pg-next { color: #fff; font-weight: bold; cursor: pointer; }
      
      /* CENTER */
      .tg-col-center { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; }
      .tc-top-ammo { position: absolute; top: 0; left: 15px; width: 40px; height: 34px; background: linear-gradient(180deg, #ffb74d, #f57c00); border: 2px solid #fff; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.4); }
      
      .tc-display-area { position: relative; margin-top: 25px; width: 340px; height: 240px; display: flex; justify-content: center; align-items: center; }
      .tc-main-tank { width: 270px; z-index: 10; filter: drop-shadow(0 15px 15px rgba(0,0,0,0.6)); transition: transform 0.3s; }
      .tc-main-tank:hover { transform: scale(1.05); }
      .tc-stage-base {
         position: absolute; bottom: -5px; width: 310px; height: 100px;
         background: radial-gradient(ellipse at center, #00e5ff 0%, #0091ea 70%, transparent 100%);
         border-radius: 50%; border: 4px solid #b3e5fc; box-shadow: 0 0 30px #00e5ff, inset 0 0 30px #00e5ff;
         z-index: 1;
      }
      .tc-btn-vongtang {
         position: absolute; right: 0px; top: 50%; transform: translateY(-50%); z-index: 20;
         width: 55px; height: 55px; border-radius: 50%;
         background: linear-gradient(180deg, #ffca28, #f57f17); border: 2px solid #fff;
         color: #fff; font-weight: 900; font-size: 11px; cursor: pointer; box-shadow: 0 4px 6px rgba(0,0,0,0.5);
         display: flex; justify-content: center; align-items: center; text-align: center; line-height: 1.1;
      }
      
      .tc-gem-area { display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 10; margin-top: 5px; }
      .tc-gem-title { color: #ffca28; font-size: 12px; font-weight: 900; text-shadow: 0 1px 2px #000; letter-spacing: 1px; }
      .tc-gem-slots { display: flex; gap: 18px; }
      .tc-slot { width: 48px; height: 48px; border-radius: 8px; border: 2px solid #81d4fa; background: rgba(0,0,0,0.4); box-shadow: inset 0 0 10px rgba(0,0,0,0.5); position: relative; }
      
      .tc-upgrade { margin-top: auto; display: flex; flex-direction: column; align-items: center; background: rgba(13, 71, 161, 0.4); border-radius: 12px 12px 0 0; border: 2px solid #64b5f6; border-bottom: none; padding: 12px 45px; }
      .tc-upg-text { color: #fff; font-size: 13px; font-weight: 900; text-shadow: 0 2px 2px #000; margin-bottom: 6px; }
      .tc-btn-updlv {
         background: linear-gradient(180deg, #ffb74d, #e65100); border: 2px solid #fff;
         color: #fff; font-weight: 900; font-size: 15px; border-radius: 20px; padding: 8px 24px;
         display: flex; align-items: center; gap: 8px; cursor: pointer; box-shadow: 0 4px 0 #b42c00;
         text-shadow: 1px 1px 1px inset rgba(0,0,0,0.5); position: relative;
      }
      .lock-icon { font-size: 14px; filter: drop-shadow(0 1px 1px #000); }
      .red-dot { width: 10px; height: 10px; background: #f44336; border-radius: 50%; position: absolute; right: -2px; top: -2px; border: 2px solid #fff; }
      
      /* RIGHT */
      .tg-col-right { width: 230px; display: flex; flex-direction: column; gap: 8px; }
      .tr-stats-box { 
         background: rgba(13, 71, 161, 0.4); border: 2px solid #81d4fa; 
         border-radius: 8px; padding: 14px 18px; display: flex; flex-direction: column; gap: 8px;
         box-shadow: inset 0 0 15px rgba(0,0,0,0.4);
      }
      .tg-stat-row { display: flex; align-items: center; font-size: 14px; font-weight: 900; color: #fff; text-shadow: 1px 1px 2px #000; }
      .tg-lbl { width: 95px; text-shadow: 0 2px 2px #000; }
      .tg-cln { margin-right: 14px; }
      .tg-sv { flex: 1; text-align: left; font-family: 'Consolas', monospace; text-shadow: 0 2px 2px #000; }
      .tg-bns { color: #4ade80; text-align: right; width: 45px; font-family: 'Consolas', monospace; text-shadow: 0 2px 2px #000; }
      
      .ts-skin-attr { margin-top: 10px; }
      .tsa-lbl { color: #ffca28; font-size: 12px; font-weight: 900; text-shadow: 0 1px 2px #000; }
      .tsa-val { color: #fff; font-size: 12px; font-weight: 800; text-shadow: 0 1px 2px #000; margin-top: 3px; }
      
      .tr-bottom-box { display: flex; gap: 18px; align-items: stretch; margin-top: auto; }
      .tr-hex-preview {
         width: 90px; height: 100px; margin-top: 5px;
         clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%);
         background: linear-gradient(180deg, #0288d1, #01579b); padding: 4px; border: 2px solid #81d4fa; display: flex; justify-content: center; align-items: center;
      }
      .tr-hex-preview img { width: 140%; height: auto; object-fit: contain; transform: scale(1.1) translateY(-5px); filter: drop-shadow(0 4px 4px rgba(0,0,0,0.6)); }
      
      .tr-rank-skin { display: flex; flex-direction: column; justify-content: space-between; flex: 1; gap: 6px; }
      .tr-ranks-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      .tr-rank { height: 30px; display: flex; align-items: center; justify-content: center; font-weight: 900; color: #fff; border: 2px solid #fff; border-radius: 6px; transform: skewX(-10deg); box-shadow: 0 2px 4px rgba(0,0,0,0.5); text-shadow: 1px 1px 2px #000; font-size: 15px; }
      .tr-rank.a { background: linear-gradient(180deg, #4caf50, #2e7d32); }
      .tr-rank.s { background: linear-gradient(180deg, #ff9800, #e65100); }
      .tr-rank.ss { background: linear-gradient(180deg, #ab47bc, #7b1fa2); grid-column: span 2; }
      
      .tr-btn-skin { 
          background: linear-gradient(180deg, #ff80ab, #f50057); color: #fff; font-weight: 900; 
          border: 2px solid #f8bbd0; border-radius: 20px; padding: 8px 12px; cursor: pointer; 
          box-shadow: 0 4px 0 #880e4f; width: 100%; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 15px; margin-bottom: 2px;
      }
      
      .tr-footer-msg { color: #fff; font-size: 12px; font-weight: 900; text-align: center; text-shadow: 0 2px 2px #000; margin-top: -5px; }

      /* GACHA REWARD POPUP */
      .bb-reward-popup {
        position: absolute; inset: 0; background: rgba(0,0,0,0.85); z-index: 100;
        display: flex; align-items: center; justify-content: center;
        opacity: 0; pointer-events: none; transition: opacity 0.3s;
      }
      .bb-reward-popup.active { opacity: 1; pointer-events: auto; }
      .bb-rp-box { font-size: 80px; filter: drop-shadow(0 0 20px #f57f17); }
      .shake { animation: shake 0.3s infinite ease-in-out; }
      
      @keyframes shake {
        0% { transform: rotate(0deg) scale(1); }
        25% { transform: rotate(15deg) scale(1.2); filter: drop-shadow(0 0 30px #f57f17); }
        50% { transform: rotate(0deg) scale(1.2); }
        75% { transform: rotate(-15deg) scale(1.2); filter: drop-shadow(0 0 30px #f57f17); }
        100% { transform: rotate(0deg) scale(1); }
      }

      /* ATTENDANCE CALENDAR */
      .att-day {
        background: #fff; border: 2px solid #90caf9; border-radius: 8px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        height: 70px; position: relative; box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }
      .att-num { font-size: 11px; font-weight: bold; color: #1565c0; margin-top: 5px; }
      .att-reward { font-size: 24px; margin-top: 5px; }
      .att-check { position: absolute; inset: 0; background: rgba(76, 175, 80, 0.4); display: flex; align-items: center; justify-content: center; font-size: 30px; border-radius: 6px; }
      .att-day.attended { border-color: #4caf50; opacity: 0.8; }
      .att-day.future { background: #e0e0e0; border-color: #bdbdbd; opacity: 0.6; }
      .att-day.missed { background: #ffebee; border-color: #ef5350; opacity: 0.7; }
      .att-day.active-today { border-color: #ff9800; background: #fff3e0; box-shadow: 0 0 10px rgba(255,152,0,0.5); transform: scale(1.05); z-index: 5; }
      .att-btn {
        position: absolute; bottom: -10px; background: linear-gradient(180deg, #ffb300, #ff8f00);
        color: #fff; font-weight: bold; border: 2px solid #fff; border-radius: 12px;
        padding: 2px 10px; font-size: 11px; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      }
      .att-btn:hover { filter: brightness(1.1); transform: scale(1.1); }
    `;
    document.head.appendChild(style);
  }

  public openWaitingRoom(room: any) {
      const waitingOverlay = document.createElement('div');
      waitingOverlay.className = "modal-overlay waiting-overlay";
      waitingOverlay.style.zIndex = "9999";
      waitingOverlay.style.background = "url('/assets/netzone_music/images/map1.jpg') center/cover";
      waitingOverlay.style.display = "flex";
      waitingOverlay.style.flexDirection = "column";

      // Filter làm mờ map
      const backdrop = document.createElement('div');
      backdrop.style.position = "absolute";
      backdrop.style.inset = "0";
      backdrop.style.background = "rgba(10, 14, 26, 0.85)";
      backdrop.style.backdropFilter = "blur(10px)";
      waitingOverlay.appendChild(backdrop);

      const content = document.createElement('div');
      content.style.position = "relative";
      content.style.zIndex = "1";
      content.style.width = "1200px";
      content.style.maxWidth = "95vw";
      content.style.height = "800px";
      content.style.maxHeight = "95vh";
      content.style.margin = "auto";
      content.style.display = "flex";
      content.style.flexDirection = "column";
      
      content.innerHTML = `
          <div style="text-align:center; padding: 20px;">
              <h1 style="color:#fcd34d; text-shadow: 0 0 20px #d97706; font-size: 36px; margin-bottom:5px; text-transform:uppercase;">PHÒNG CHỜ - ${room.state.gameMode === 'team' ? 'TỬ CHIẾN 5vs5' : 'HỖN CHIẾN'}</h1>
              <p style="color:#94a3b8; font-size:16px;">Đợi các người chơi cùng phòng sẵn sàng...</p>
          </div>
          
          <div style="flex:1; display:flex; gap:30px; padding:20px;">
              <!-- ĐỘI XANH (BLUE) -->
              <div style="flex:1; background:linear-gradient(180deg, rgba(30,58,138,0.4), rgba(15,23,42,0.8)); border: 2px solid #3b82f6; border-radius:12px; display:flex; flex-direction:column; box-shadow: 0 0 30px rgba(59,130,246,0.3);">
                  <div style="background:#1e3a8a; padding:15px; text-align:center; border-radius:10px 10px 0 0; font-weight:bold; color:#bfdbfe; font-size:20px; border-bottom:2px solid #3b82f6; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">ĐỘI XANH</div>
                  <div id="wr-blue-team" style="flex:1; padding:15px; display:flex; flex-direction:column; gap:10px;">
                      <!-- Slots -->
                  </div>
              </div>

              <!-- ĐỘI ĐỎ (RED) -->
              <div style="flex:1; background:linear-gradient(180deg, rgba(153,27,27,0.4), rgba(15,23,42,0.8)); border: 2px solid #ef4444; border-radius:12px; display:flex; flex-direction:column; box-shadow: 0 0 30px rgba(239,68,68,0.3);">
                  <div style="background:#7f1d1d; padding:15px; text-align:center; border-radius:10px 10px 0 0; font-weight:bold; color:#fecaca; font-size:20px; border-bottom:2px solid #ef4444; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">ĐỘI ĐỎ</div>
                  <div id="wr-red-team" style="flex:1; padding:15px; display:flex; flex-direction:column; gap:10px;">
                      <!-- Slots -->
                  </div>
              </div>
          </div>

          <div style="padding: 20px; text-align:center;">
              <button id="wr-btn-start" style="padding:15px 80px; font-size:26px; font-weight:bold; font-family:'Baloo 2', cursive; background:linear-gradient(180deg, #f59e0b, #d97706); color:#fff; border:3px solid #fef3c7; border-radius:40px; cursor:pointer; box-shadow:0 0 30px rgba(245,158,11,0.6); transition:transform 0.2s, filter 0.2s;">XUẤT KÍCH</button>
          </div>
      `;
      waitingOverlay.appendChild(content);
      document.body.appendChild(waitingOverlay);

      const btnStart = waitingOverlay.querySelector('#wr-btn-start') as HTMLButtonElement;
      btnStart.addEventListener('mouseover', () => { btnStart.style.transform = 'scale(1.05)'; btnStart.style.filter = 'brightness(1.2)'; });
      btnStart.addEventListener('mouseout', () => { btnStart.style.transform = 'scale(1)'; btnStart.style.filter = 'brightness(1)'; });

      const renderPlayers = () => {
          const blueContainer = waitingOverlay.querySelector('#wr-blue-team');
          const redContainer = waitingOverlay.querySelector('#wr-red-team');
          if(!blueContainer || !redContainer) return;
          blueContainer.innerHTML = '';
          redContainer.innerHTML = '';

          const players = Array.from(room.state.players.values()) as any[];
          const bluePlayers = players.filter(p => p.teamId === 'blue' || p.teamId === ''); // Nếu FFA thì xếp đại bên trái
          const redPlayers = players.filter(p => p.teamId === 'red');

          const createSlot = (p: any, emptyText: string) => {
              if (p) {
                  return `
                      <div style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); border-radius:8px; padding:15px; display:flex; align-items:center; gap:20px; position:relative; overflow:hidden;">
                          <div style="position:absolute; left:0; top:0; bottom:0; width:6px; background:${p.teamId==='red'?'#ef4444':'#3b82f6'};"></div>
                          <img src="/assets/netzone_music/images/assets/tank_${p.tankType}.png" style="width:60px; height:60px; object-fit:contain; filter:drop-shadow(0 0 10px ${p.teamId==='red'?'#ef4444':'#3b82f6'});" onerror="this.src='/assets/netzone_music/images/assets/tank_warrior.png'">
                          <div style="flex:1;">
                              <div style="font-weight:bold; color:#fff; font-size:20px; text-shadow:0 2px 2px #000;">${p.name}</div>
                              <div style="color:#cbd5e1; font-size:14px; text-transform:uppercase; font-weight:bold;">Tank: <span style="color:#fbbf24">${p.tankType}</span></div>
                          </div>
                      </div>
                  `;
              } else {
                  return `
                      <div style="background:rgba(0,0,0,0.4); border:2px dashed rgba(255,255,255,0.1); border-radius:8px; padding:15px; display:flex; align-items:center; justify-content:center; height:90px;">
                          <span style="color:#475569; font-weight:bold; font-size:16px;">${emptyText}</span>
                      </div>
                  `;
              }
          };

          for(let i=0; i<5; i++) {
              blueContainer.innerHTML += createSlot(bluePlayers[i], "Đang chờ người tham gia...");
              redContainer.innerHTML += createSlot(redPlayers[i], "Đang chờ người tham gia...");
          }
      };

      renderPlayers();

      room.state.players.onAdd = () => renderPlayers();
      room.state.players.onRemove = () => renderPlayers();
      room.state.players.onChange = () => renderPlayers();

      // Lắng nghe tín hiệu Start để tắt UI
      room.state.listen("status", (newVal: string) => {
          if (newVal === "playing") {
              waitingOverlay.remove();
          }
      });

      waitingOverlay.querySelector('#wr-btn-start')?.addEventListener('click', () => {
          room.send('start_game', {});
      });
  }
}
