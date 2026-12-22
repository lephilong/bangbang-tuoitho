import {actionButton, assetImage, element, nativeText, selectInput, textInput} from './m8_ui_helpers.js';
import {searchText} from './m825_menu_model.js';
import {nativePortraitViewport} from './m83_tank_presentation.js';
import {nativeHudFrameGeometry,nativeHudFrames} from './m7_robo_hud.js';

const PAGE_SIZE = 12;
const GRADES = {2:'A',3:'S',4:'SS',5:'SSS'};

function portraitBounds(asset, sequence) {
  if (!sequence) {
    const art = asset.asset || asset.source;
    return {left:asset.bitmapOffset?.[0]||0,top:asset.bitmapOffset?.[1]||0,width:art?.width||200,height:art?.height||200};
  }
  const rects = nativeHudFrames(sequence,0).map(frame => nativeHudFrameGeometry(frame,asset.bitmapOffset)).filter(Boolean);
  if (!rects.length) return {left:0,top:0,width:200,height:200};
  const left = Math.min(...rects.map(rect => rect.left)), top = Math.min(...rects.map(rect => rect.top));
  return {left,top,width:Math.max(...rects.map(rect => rect.left+rect.width))-left,
    height:Math.max(...rects.map(rect => rect.top+rect.height))-top};
}

export function tankLibraryEntries(garage, presentation, portraits) {
  const skinsByTank = new Map();
  for (const skin of garage?.skins || []) {
    if (!skin.ready || !portraits?.[skin.externalId]) continue;
    const skins = skinsByTank.get(skin.tankId) || new Map();
    if (skins.has(skin.externalId)) continue;
    const source = presentation?.skinCandidates?.[skin.tankId]?.find(row => row.externalId === skin.externalId);
    const quality = source?.quality || 0;
    const name = nativeText(garage.items?.[skin.itemId]?.name || portraits[skin.externalId].name).trim()
      || 'Trang phục ' + skin.externalId;
    skins.set(skin.externalId, {externalId:skin.externalId,name,quality});
    skinsByTank.set(skin.tankId, skins);
  }
  return Object.values(garage?.tanks || {}).filter(tank => !tank.deferred).map(tank => ({
    id:tank.tankId,name:nativeText(tank.name).trim()||'Tank '+tank.tankId,icon:tank.microIcon,
    description:nativeText(tank.description).trim(),
    skins:[...(skinsByTank.get(tank.tankId)?.values() || [])].sort((a,b) => b.quality-a.quality || a.name.localeCompare(b.name,'vi')),
  })).sort((a,b) => a.name.localeCompare(b.name,'vi') || a.id-b.id);
}

export function tankLibraryPage(tanks, query='', sssOnly=false, index=0) {
  const needle = searchText(query);
  const rows = tanks.filter(tank =>
    (!sssOnly || tank.skins.some(skin => skin.quality === 5))
    && (!needle || searchText(tank.name+' '+tank.id).includes(needle)
      || tank.skins.some(skin => searchText(skin.name).includes(needle))));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.max(0, Math.min(Math.trunc(index)||0, pages-1));
  return {page,pages,total:rows.length,entries:rows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)};
}

export function openTankLibrary(host, assets, trigger) {
  const tanks = tankLibraryEntries(assets.garage, assets.presentation, assets.hud?.portraits);
  const dialog = element('dialog',null,'m8-tank-library');
  dialog.dataset.testid = 'tank-library';
  dialog.setAttribute('aria-labelledby','tank-library-title');
  const title = element('h2','Thư viện tank');title.id = 'tank-library-title';
  const close = actionButton('Đóng',() => dialog.close(),{testId:'tank-library-close'});
  const header = element('header');header.append(title,close);

  const search = textInput('',{type:'search',placeholder:'Tìm tank hoặc trang phục…',maxLength:80});
  search.setAttribute('aria-label','Tìm tank hoặc trang phục');search.autofocus = true;
  const filter = element('input');filter.type = 'checkbox';
  const filterLabel = element('label');filterLabel.append(filter,element('span','Có skin SSS'));
  const toolbar = element('div',null,'m8-tank-library-tools');toolbar.append(search,filterLabel);

  const list = element('ul',null,'m8-tank-library-list');
  const label = element('span');label.setAttribute('role','status');
  let page = 0, current = null, portrait = null, closing = false;
  const previous = actionButton('Trước',() => { page--; refresh(); });
  const next = actionButton('Sau',() => { page++; refresh(); });
  const pages = element('nav');pages.setAttribute('aria-label','Trang kết quả');pages.append(previous,label,next);
  const directory = element('div',null,'m8-tank-library-directory');directory.append(toolbar,list,pages);

  const detail = element('section',null,'m8-tank-library-detail');detail.setAttribute('aria-label','Xem tank');
  const name = element('h3'), description = element('p');
  const appearance = selectInput([],null,'Trang phục xem trước');
  const effects = element('input');effects.type = 'checkbox';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  effects.checked = !motion.matches;effects.disabled = motion.matches;
  const effectsLabel = element('label');effectsLabel.append(effects,element('span','Hiệu ứng'));
  const picture = element('div',null,'m8-tank-library-picture');picture.dataset.testid = 'tank-library-picture';
  const empty = element('p','Không tìm thấy tank hoặc trang phục phù hợp.');empty.hidden = true;
  const controls = element('div',null,'m8-tank-library-tools');controls.append(appearance,effectsLabel);
  detail.append(name,description,picture,controls);
  const body = element('div',null,'m8-tank-library-body');body.append(directory,detail,empty);
  dialog.append(header,body);

  function draw() {
    portrait?.dispose?.();portrait = null;
    picture.replaceChildren();
    if (!current) return;
    const tank = {tankId:current.id,level:1,externalId:Number(appearance.value)||0};
    const external = assets.tankExternal(tank), art = assets.hud?.portraits?.[external];
    if (art) {
      const sequence = art.animation || assets.hud.effects?.[art.effect];
      const animate = effects.checked && !motion.matches;
      const viewport = animate && sequence ? nativePortraitViewport(assets.presentation?.portraits?.[external]) : null;
      const bounds = viewport || portraitBounds(art,sequence);
      const scale = Math.min(1.4,176/Math.max(1,bounds.width),176/Math.max(1,bounds.height));
      portrait = assets.portraitForTank(tank,{size:200,animate,preferNative:true});
      Object.assign(portrait.firstElementChild.style,{
        left:`${100-(bounds.left+bounds.width/2)*scale}px`,
        top:`${100-(bounds.top+bounds.height/2)*scale}px`,transform:`scale(${scale})`,
      });
      picture.append(portrait);
    } else {
      const image = assets.get(current.icon);
      picture.append(image?assetImage(image,current.name):element('span','Chưa có ảnh xem trước'));
    }
  }

  function choose(tank, force = false) {
    if (tank === current && !force) return;
    current = tank;
    detail.hidden = !tank;empty.hidden = !!tank;
    name.textContent = tank?.name||'';
    description.textContent = tank?.description||'';description.hidden = !description.textContent;
    const skinRows = (tank?.skins||[]).filter(skin => !filter.checked || skin.quality === 5);
    appearance.replaceChildren(...selectInput([{value:0,label:'Ngoại hình cơ bản'},...skinRows.map(skin => ({
      value:skin.externalId,label:(GRADES[skin.quality]?GRADES[skin.quality]+' · ':'')+skin.name,
    }))]).children);
    const needle = searchText(search.value);
    appearance.value = String(skinRows.find(skin => needle && searchText(skin.name).includes(needle))?.externalId
      || (filter.checked?skinRows[0]?.externalId:0) || 0);
    appearance.disabled = !skinRows.length;
    for (const button of list.querySelectorAll('button')) button.setAttribute('aria-pressed',String(Number(button.dataset.tankId) === tank?.id));
    draw();
  }

  function refresh(force = false) {
    const result = tankLibraryPage(tanks,search.value,filter.checked,page);
    page = result.page;
    previous.disabled = page === 0;next.disabled = page+1 >= result.pages;
    label.textContent = result.total ? `Trang ${page+1}/${result.pages} · ${result.total} tank` : '0 tank';
    const selected = result.entries.includes(current)?current:result.entries[0]||null;
    list.replaceChildren(...result.entries.map(tank => {
      const row = element('li');
      const button = actionButton(tank.name,() => choose(tank));
      button.dataset.tankId = String(tank.id);button.setAttribute('aria-pressed',String(tank === selected));
      const art = assets.get(tank.icon);
      if(art) button.prepend(assetImage(art));
      row.append(button);return row;
    }));
    choose(selected,force);
  }

  search.addEventListener('input',() => { page=0;refresh(true); });
  filter.addEventListener('change',() => { page=0;refresh(true); });
  appearance.addEventListener('change',draw);effects.addEventListener('change',draw);
  function motionChanged() { effects.disabled = motion.matches;draw(); }
  motion.addEventListener('change',motionChanged);
  function dispose() {
    if (closing) return;
    closing = true;portrait?.dispose?.();portrait = null;
    motion.removeEventListener('change',motionChanged);
    if (dialog.open) dialog.close();
    dialog.remove();
    if (trigger?.isConnected) trigger.focus({preventScroll:true});
  }
  dialog.addEventListener('close',dispose,{once:true});
  host.append(dialog);refresh(true);dialog.showModal();
  return dispose;
}
