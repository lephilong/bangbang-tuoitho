const fs = require('fs');

const uiModalsPath = 'client/src/game/UIModals.ts';
let code = fs.readFileSync(uiModalsPath, 'utf8');

const htmlPattern = /(<div class="sp-item-top">.*?this\.container\.style\.display = "block";)/s;

const newHtml = `
            <div class="sp-item-card-v2 rarity-\${item.rarity || 'white'}">
              <div class="sp-item-top-v2" style="background: \${item.rarity === 'legendary' ? '#e74c3c' : item.rarity === 'epic' ? '#9b59b6' : item.rarity === 'rare' ? '#3498db' : '#e67e22'};">
                <div class="sp-item-name-v2">\${item.name}</div>
                <button class="sp-os-btn">🔍 QUAN SÁT</button>
                \${item.sale ? \`<div class="sp-ribbon-tl \${item.sale > 20 ? 'red' : 'orange'}">\${item.sale > 20 ? 'HOT' : 'SALE'}</div>\` : ''}
                \${item.id.includes('vinh_vien') || item.id.includes('sasuke') || item.id.includes('joker') ? \`<div class="sp-ribbon-tr purple">CÓ HẠN</div>\` : ''}
              </div>
              <div class="sp-item-body-v2">
                <div class="sp-timer-v2">\${timer || 'Còn lại 3Ngày'}</div>
                <div class="sp-item-content-v2">
                  <div class="sp-icon-box-v2">\${item.icon}</div>
                  <div class="sp-desc-v2">\${item.desc.replace(/\\n/g, '<br>')}</div>
                </div>
                <div class="sp-price-row-v2">
                  <div class="sp-price-col-v2">
                    \${item.sale ? \`<div class="sp-old-price-v2"><span class="price-strike">\${Math.floor((item.price || 999) * 1.5)}</span></div>\` : '<div class="sp-old-price-v2"></div>'}
                    <div class="sp-new-price-v2"><span class="gold-bar"></span> \${item.price}</div>
                  </div>
                  <div class="sp-btns-v2">
                    <button class="sp-btn-buy-v2" data-id="\${item.id}">🛒 MUA</button>
                    <button class="sp-btn-gift-v2" data-id="\${item.id}">🎁 TẶNG</button>
                  </div>
                </div>
              </div>
            </div>
        \`
      }).join("") || \`<div class="sp-empty">Không có vật phẩm nào trong danh mục này.</div>\`;

      // Pagination matching Bang Bang
      const pages = Array.from({length:totalPages}, (_,i) => \`
        <span class="sp-page-v2 \${i+1===currentPage?'active':''}" data-p="\${i+1}">\${i+1}</span>
      \`).join("");

      this.container.innerHTML = \`
        <div class="modal-overlay">
          <div class="sp-box-v2">
            <button class="sp-close-v2">✖</button>
            <div class="sp-header-tab">SHOP</div>
            
            <div class="sp-main-v2">
              <!-- LEFT EXPERT PANEL -->
              <div class="sp-left-v2" style="background: url('https://i.imgur.com/5VlB6C9.jpeg') top/cover, linear-gradient(180deg, #ffd54f, #ffb300);">
                <div class="sp-l-top">
                  <div class="sp-l-tag">FA.TIT-</div>
                  <div class="sp-l-vip">VIP7</div>
                </div>
                
                <div style="flex:1;"></div>
                
                <div class="sp-l-exp">EXP +10% Bạc +10%</div>
                
                <div class="sp-l-currencies">
                  <div class="sp-curr-row"><span class="sp-c-icon">Xu</span><span class="sp-c-val">\${coins.toLocaleString()}</span></div>
                  <div class="sp-curr-row"><span class="sp-c-icon">Xu Khóa</span><span class="sp-c-val">\${(diamonds*100||10145).toLocaleString()}</span></div>
                  <div class="sp-curr-row"><span class="sp-c-icon">Bạc</span><span class="sp-c-val">\${silver.toLocaleString()}</span></div>
                </div>
                
                <button class="sp-btn-nap">TỚ MUỐN NẠP TIỀN</button>
                <div class="sp-l-actions">
                  <button class="sp-btn-kho">💠 KHO</button>
                </div>
              </div>

              <!-- RIGHT PANEL -->
              <div class="sp-right-v2">
                <!-- Main Category Tabs -->
                <div class="sp-rtabs-v2">\${tabsHTML.replace(/sp-tab/g, 'sp-rtab-v2')}</div>
                
                <!-- Inner Blue Border Area -->
                <div class="sp-inner-v2">
                  <div class="sp-subtabs-v2">
                    <div class="sp-subtab-v2 \${subTab==='all'?'active':''}" data-sub="all">Toàn bộ</div>
                    <div class="sp-subtab-v2 \${subTab==='sale'?'active':''}" data-sub="sale">SALE</div>
                    <div class="sp-subtab-v2 \${subTab==='xu_khoa'?'active':''}" data-sub="xu_khoa">Xu Khóa</div>
                  </div>
                  
                  <div class="sp-grid-v2">\${itemsHTML}</div>
                  
                  <div class="sp-pagination-v2">
                    <button class="sp-arrow-v2" data-dir="prev">◀</button>
                    \${pages}
                    <button class="sp-arrow-v2" data-dir="next">▶</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      \`;

      this.container.style.display = "block";
`;

// Replace HTML rendering loop exactly starting from `<div class="sp-item-top">`
let firstPart = code.split('        <div class="sp-item-top">')[0];
// Need to find where the loop ends and DOM logic starts
let secondPartMatch = code.match(/this\.container\.style\.display = "block";/);
let secondPartIndex = secondPartMatch.index + secondPartMatch[0].length;
let secondPart = code.substring(secondPartIndex);

code = firstPart + newHtml + secondPart;

// Bindings patch
code = code.replace(/\.modal-close/g, '.sp-close-v2');
code = code.replace(/\.sp-tab"/g, '.sp-rtab-v2"');
code = code.replace(/\.sp-subtab"/g, '.sp-subtab-v2"');
code = code.replace(/\.sp-page"/g, '.sp-page-v2"');
code = code.replace(/\.sp-page-arrow"/g, '.sp-arrow-v2"');
code = code.replace(/\.sp-btn-buy"/g, '.sp-btn-buy-v2"');

// Replace CSS
const cssPattern = /      \/\* === SHOP === \*\/.*?\/\* === INVENTORY \(KHO\) === \*\//s;
const newCss = `      /* === SHOP V2 100% REPLICA === */
      .sp-box-v2 {
        width: 860px; height: 550px; background: #fff;
        border: 5px solid #e2e8f0; border-radius: 14px;
        box-shadow: inset 0 0 0 2px #fff, 0 15px 50px rgba(0,0,0,0.6);
        position: relative; display: flex; flex-direction: column; overflow: visible;
        padding-top: 10px;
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
      /* LEFT */
      .sp-left-v2 {
        width: 200px; border: 2px solid #ecf0f1; border-radius: 12px;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: inset 0 0 5px rgba(0,0,0,0.2), 0 0 5px rgba(0,0,0,0.1); position: relative;
        background-color: #ffd54f; 
      }
      .sp-l-top { display: flex; justify-content: space-between; padding: 10px; align-items: flex-start; z-index: 2; position: absolute; width: 100%; box-sizing: border-box;}
      .sp-l-tag { background: transparent; color: #3e2723; font-size: 13px; font-weight: 900; font-family: 'Times New Roman', serif; letter-spacing: 0.5px; opacity: 0.8;}
      .sp-l-vip { font-size: 15px; font-weight: 900; color: #fff; text-shadow: -1px -1px 0 #d35400, 1px -1px 0 #d35400, -1px 1px 0 #d35400, 1px 1px 0 #d35400; font-style: italic; letter-spacing: 1px; }
      
      .sp-l-exp { color: #fff; text-align: center; font-size: 12px; font-weight: 900; text-shadow: 1px 1px 2px #000; margin-bottom: 6px; z-index: 2; background: rgba(0,0,0,0.4); padding: 4px; box-shadow: inset 0 0 5px rgba(0,0,0,0.8); }
      
      .sp-l-currencies {
        background: #1fa3dc; border-top: 2px solid #000; border-bottom: 2px solid #000;
        padding: 8px; display: flex; flex-direction: column; gap: 6px; z-index: 2;
      }
      .sp-curr-row { display: flex; justify-content: space-between; align-items: center; background: transparent; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 2px;}
      .sp-curr-row:last-child { border-bottom: none; }
      .sp-c-icon { font-size: 12px; font-weight: 900; color: #1a252f; text-shadow: 1px 1px 0 rgba(255,255,255,0.7); display: flex; align-items: center; gap: 4px; }
      .sp-c-icon::before { content: ''; display: inline-block; width: 16px; height: 16px; background: url('https://png.icons8.com/color/50/000000/coin.png') center/cover; }
      .sp-curr-row:nth-child(2) .sp-c-icon::before { filter: hue-rotate(180deg); }
      .sp-curr-row:nth-child(3) .sp-c-icon::before { filter: grayscale(1); }
      .sp-c-val { color: #fff; font-weight: 900; font-family: 'Arial', sans-serif; text-shadow: 1px 1px 1px #000; }
      
      .sp-btn-nap {
        background: linear-gradient(180deg, #ffeb3b, #fbc02d, #f57f17); border: none;
        color: #b71c1c; font-weight: 900; font-size: 15px; padding: 12px 0; margin-top: 8px;
        cursor: pointer; text-shadow: 1px 1px 0 #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.4); 
        width: 100%; border-radius: 4px; border: 2px solid #fff;
        clip-path: polygon(0% 5%, 5% 0%, 95% 0%, 100% 5%, 100% 95%, 95% 100%, 5% 100%, 0% 95%);
        font-family: inherit; z-index: 2;
      }
      .sp-btn-nap:hover { filter: brightness(1.1); transform: scale(1.02); }
      
      .sp-l-actions { padding: 4px 8px 8px; display: flex; flex-direction: column; z-index: 2; background: transparent; }
      .sp-btn-kho {
        background: linear-gradient(180deg, #3498db, #2980b9); color: #fff;
        border: 2px solid #fff; font-weight: 900; font-size: 15px; padding: 10px;
        border-radius: 30px; cursor: pointer; text-shadow: 1px 1px 2px #000;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3); transition: 0.2s;
        display: flex; justify-content: center; align-items: center; gap: 6px;
      }
      .sp-btn-kho:hover { filter: brightness(1.2); }
      
      /* RIGHT */
      .sp-right-v2 { flex: 1; display: flex; flex-direction: column; padding-left: 8px; }
      .sp-rtabs-v2 { display: flex; gap: 4px; padding: 0 4px; margin-bottom: -2px; z-index: 5;}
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
        grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 12px;
      }
      
      .sp-item-card-v2 {
        background: #fff; border: 2px solid #81d4fa; border-radius: 8px;
        display: flex; flex-direction: column; position: relative;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
      }
      .sp-item-card-v2.rarity-orange { border-color: #ffb300; }
      .sp-item-card-v2.rarity-purple { border-color: #ab47bc; }
      .sp-item-card-v2.rarity-blue { border-color: #29b6f6; }
      
      .sp-item-top-v2 {
        padding: 5px 10px; color: #fff; font-weight: 900; font-size: 13px;
        display: flex; justify-content: space-between; align-items: center;
        border-radius: 6px 6px 0 0; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
      }
      .sp-item-name-v2 { letter-spacing: 0.5px; z-index: 2;}
      .sp-os-btn {
        background: linear-gradient(180deg, #aed581, #7cb342); border: 1px solid #fff; color: #fff; text-shadow: 0 1px 1px #33691e;
        border-radius: 4px; font-size: 9px; padding: 3px 8px; cursor: pointer; font-weight: 900; box-shadow: 0 2px 2px rgba(0,0,0,0.3); z-index:2;
      }
      
      /* Ribbons */
      .sp-ribbon-tl {
        position: absolute; top: -5px; left: -5px; padding: 4px 20px;
        color: #fff; font-size: 10px; font-weight: 900; transform: rotate(-45deg);
        transform-origin: top left; text-shadow: 1px 1px 1px rgba(0,0,0,0.5); box-shadow: 0 2px 4px rgba(0,0,0,0.4);
      }
      .sp-ribbon-tr {
        position: absolute; top: 0px; right: 0px; padding: 4px 20px;
        color: #fff; font-size: 10px; font-weight: 900; transform: translate(25%, -25%) rotate(45deg);
        box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-shadow: 1px 1px 1px rgba(0,0,0,0.5); z-index: 2;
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
      .sp-desc-v2 { flex: 1; font-size: 11px; color: #424242; font-weight: 600; line-height: 1.3; border-top: 1px solid #eee; padding-top: 4px; }
      
      .sp-price-row-v2 { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 4px; border-top: 1px dashed #ccc; padding-top: 6px;}
      .sp-price-col-v2 { display: flex; flex-direction: column; gap: 2px; }
      .sp-old-price-v2 { color: #f44336; font-weight: bold; font-size: 11px; min-height: 14px;}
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
      
      /* === INVENTORY (KHO) === */`;

code = code.replace(cssPattern, newCss);

fs.writeFileSync(uiModalsPath, code, 'utf8');
console.log('Patched');
