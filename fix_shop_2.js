const fs = require('fs');
const uiModalsPath = 'client/src/game/UIModals.ts';
let code = fs.readFileSync(uiModalsPath, 'utf8');

// 1. Convert to 3 columns and widen wrapper
code = code.replace(/\.sp-box-v2 \{[^}]+\}/, `.sp-box-v2 {
        width: 1050px; height: 580px; background: #fff;
        border: 4px solid #f8f9fa; border-radius: 12px;
        box-shadow: inset 0 0 0 2px #fff, 0 10px 40px rgba(0,0,0,0.5);
        position: relative; display: flex; flex-direction: column; overflow: visible;
        padding-top: 10px;
      }`);

code = code.replace(/\.sp-grid-v2 \{[^}]+\}/, `.sp-grid-v2 {
        flex: 1; padding: 12px; display: grid;
        grid-template-columns: repeat(3, 1fr); gap: 12px;
        grid-auto-rows: max-content; overflow-y: auto; align-content: start;
      }`);

code = code.replace(/\.sp-left-v2 \{[^}]+\}/, `.sp-left-v2 {
        width: 240px; border: 2px solid #ecf0f1; border-radius: 12px;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: inset 0 0 5px rgba(0,0,0,0.2); position: relative;
        background-color: #ffd54f;
      }`);

// 2. Fix top bar layout so QUAN SÁT button anchors text
code = code.replace(/\.sp-item-top-v2 \{[^}]+\}/, `.sp-item-top-v2 {
        padding: 5px 10px; color: #fff; font-weight: 900; font-size: 13px;
        display: flex; justify-content: flex-start; align-items: center; gap: 8px;
        border-radius: 6px 6px 0 0; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
      }`);

// 3. Fix Ribbon size to not overlap QUAN SÁT button or text
code = code.replace(/\.sp-ribbon-tl \{[^}]+\}/, `.sp-ribbon-tl {
        position: absolute; top: 6px; left: -28px; padding: 2px 28px;
        color: #fff; font-size: 9px; font-weight: 900; transform: rotate(-45deg);
        text-shadow: 1px 1px 1px rgba(0,0,0,0.5); box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-align: center;
        z-index: 10;
      }`);

code = code.replace(/\.sp-ribbon-tr \{[^}]+\}/, `.sp-ribbon-tr {
        position: absolute; top: 6px; right: -28px; padding: 2px 28px;
        color: #fff; font-size: 9px; font-weight: 900; transform: rotate(45deg);
        box-shadow: 0 2px 4px rgba(0,0,0,0.4); text-shadow: 1px 1px 1px rgba(0,0,0,0.5); text-align: center;
        z-index: 10;
      }`);

// 4. Align old price
code = code.replace(/\.sp-old-price-v2 \{[^}]+\}/, `.sp-old-price-v2 { color: #f44336; font-weight: bold; font-size: 11px; min-height: 14px; margin-left: 12px; }`);

fs.writeFileSync(uiModalsPath, code, 'utf8');
console.log('Fixed grids and overlaps.');
