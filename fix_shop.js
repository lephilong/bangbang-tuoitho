const fs = require('fs');

const uiModalsPath = 'client/src/game/UIModals.ts';
let code = fs.readFileSync(uiModalsPath, 'utf8');

const htmlPattern = /<div class="sp-item-card-v2 rarity-.*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*`/s;

const newHtml = `<div class="sp-item-card-v2 rarity-\${item.rarity || 'white'}" data-id="\${item.id}">
              <div class="sp-item-top-v2" style="background: \${item.rarity === 'legendary' ? '#e74c3c' : item.rarity === 'epic' ? '#9b59b6' : item.rarity === 'rare' ? '#3498db' : '#e67e22'};">
                <div class="sp-item-name-v2">\${item.name}</div>
                <button class="sp-os-btn">🔍 QUAN SÁT</button>
                \${(item as any).salePrice || item.badge === 'SALE' || item.badge === 'HOT' ? \`<div class="sp-ribbon-tl \${item.badge === 'HOT' ? 'red' : 'orange'}">\${item.badge || 'SALE'}</div>\` : ''}
                \${item.badge === 'CÓ HẠN' || item.badge === 'GIỚI HẠN' || item.badge === 'NEW' ? \`<div class="sp-ribbon-tr \${item.badge === 'NEW' ? 'green' : 'purple'}">\${item.badge}</div>\` : ''}
              </div>
              <div class="sp-item-body-v2">
                \${displayTimer}
                <div class="sp-item-content-v2">
                  <div class="sp-icon-box-v2">\${item.icon}</div>
                  <div class="sp-desc-v2">\${item.desc.replace(/\\n/g, '<br>')}</div>
                </div>
                <div class="sp-price-row-v2">
                  <div class="sp-price-col-v2">
                    \${(item as any).salePrice ? \`<div class="sp-old-price-v2"><span class="price-strike">\${(item as any).salePrice}</span></div>\` : '<div class="sp-old-price-v2" style="visibility:hidden"><span class="price-strike">0</span></div>'}
                    <div class="sp-new-price-v2"><span class="gold-bar"></span> \${item.price}</div>
                  </div>
                  <div class="sp-btns-v2">
                    <button class="sp-btn-buy-v2" data-id="\${item.id}">🛒 MUA</button>
                    <button class="sp-btn-gift-v2" data-id="\${item.id}">🎁 TẶNG</button>
                  </div>
                </div>
              </div>
            </div>
        \``;

code = code.replace(htmlPattern, newHtml);

// Fix layout issues
code = code.replace(/<div class="sp-left-v2" style=".*?">/, `<div class="sp-left-v2" style="background: linear-gradient(180deg, #ffca28, #ff8f00);">`);

code = code.replace(/\.sp-box-v2 \{[^}]+\}/, `.sp-box-v2 {
        width: 960px; height: 580px; background: #fff;
        border: 4px solid #f8f9fa; border-radius: 12px;
        box-shadow: inset 0 0 0 2px #fff, 0 10px 40px rgba(0,0,0,0.5);
        position: relative; display: flex; flex-direction: column; overflow: visible;
        padding-top: 10px;
      }`);

code = code.replace(/\.sp-left-v2 \{[^}]+\}/, `.sp-left-v2 {
        width: 220px; border: 2px solid #ecf0f1; border-radius: 12px;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: inset 0 0 5px rgba(0,0,0,0.2); position: relative;
        background-color: #ffd54f;
      }`);

code = code.replace(/\.sp-rtabs-v2 \{[^}]+\}/, `.sp-rtabs-v2 { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 4px; margin-bottom: -2px; z-index: 5; padding-right: 40px; }`);

code = code.replace(/\.sp-item-card-v2 \{[^}]+\}/, `.sp-item-card-v2 {
        background: #fff; border: 2px solid #81d4fa; border-radius: 8px;
        display: flex; flex-direction: column; position: relative; overflow: hidden;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
      }`);

// Fix Ribbon positions to be perfect triangles in the corners
code = code.replace(/\.sp-ribbon-tl \{[^}]+\}/, `.sp-ribbon-tl {
        position: absolute; top: 12px; left: -26px; padding: 4px 30px;
        color: #fff; font-size: 10px; font-weight: 900; transform: rotate(-45deg);
        text-shadow: 1px 1px 1px rgba(0,0,0,0.5); box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-align: center;
        z-index: 10;
      }`);

code = code.replace(/\.sp-ribbon-tr \{[^}]+\}/, `.sp-ribbon-tr {
        position: absolute; top: 12px; right: -26px; padding: 4px 30px;
        color: #fff; font-size: 10px; font-weight: 900; transform: rotate(45deg);
        box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-shadow: 1px 1px 1px rgba(0,0,0,0.5); text-align: center;
        z-index: 10;
      }`);

code = code.replace(/\.sp-grid-v2 \{[^}]+\}/, `.sp-grid-v2 {
        flex: 1; padding: 12px; display: grid;
        grid-template-columns: repeat(2, 1fr); gap: 12px;
        grid-auto-rows: max-content; overflow-y: auto; align-content: start;
      }`);

// Fix duplicate .sp-close-v2 bug (global override). Revert the one at line 907 back to .modal-close
code = code.replace(/\.sp-close-v2 \{\s*position: absolute; top: 10px; right: 15px; background: transparent;\s*border: none; color: #ff5252; font-size: 24px; cursor: pointer; font-weight: bold;\s*\}/s, `.modal-close {
        position: absolute; top: 10px; right: 15px; background: transparent;
        border: none; color: #ff5252; font-size: 24px; cursor: pointer; font-weight: bold;
      }`);
code = code.replace(/\.sp-close-v2:hover \{\s*transform: scale\(1\.2\);\s*\}/, `.modal-close:hover { transform: scale(1.2); }`);

fs.writeFileSync(uiModalsPath, code, 'utf8');
console.log('Fixed UI issues.');
