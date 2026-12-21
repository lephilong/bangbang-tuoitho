import {element, actionButton, note, numberText, textInput} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';
import {welfareSessionCurrent} from './m830_welfare.js';

async function apiJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: options.body ? {'Content-Type': 'application/json'} : undefined,
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const error = new Error(data.message || `Lỗi máy chủ (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

const TABS = [
  ['giftcode', 'Giftcode'],
  ['checkin', 'Điểm danh tháng'],
  ['wheel', 'Vòng quay'],
  ['growth', 'Quà trưởng thành'],
  ['vip', 'Phúc lợi VIP'],
  ['quests', 'Nhiệm vụ'],
  ['supplies', 'Tiếp tế'],
];

export class M8EventsUI {
  constructor({host, client, assets = null, initialTab = 'giftcode', onClose = () => {}, onStatusChange = null, onNativeEvent = null}) {
    this.host = host;
    this.client = client;
    this.assets = assets;
    this.tab = TABS.some(([k]) => k === initialTab) ? initialTab : 'giftcode';
    this.onClose = onClose;
    this.onNativeEvent = onNativeEvent;
    this.onStatusChange = onStatusChange;
    this.disposed = false;
    this.generation=client.generation;this.accountId=client.state?.accountId;this.abort=new AbortController();
    this.busy = false;
    this.spinning = false;
    this.wheelAngle = 0;
    this.notice = '';
    this.noticeError = false;
    this.data = null;
    this.quests = null;
    this.pending = null;
    this.confirmRecipe = null;
    this.codeInputValue = '';

    this.root = element('div', null, 'm8-social-overlay m8-events-overlay');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'Phúc lợi & Sự kiện');
    this.root.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.spinning) {
        e.stopPropagation();
        this.onClose();
      }
    });
    this.host.replaceChildren(this.root);
    this.load();
  }

  current(){return welfareSessionCurrent(this);}
  request(url,options={}){return apiJson(url,{...options,signal:this.abort.signal});}
  update() {if(!this.current())this.dispose();}

  dispose() {
    this.disposed = true;
    this.abort.abort();
    this.root.remove();
  }

  async load() {
    this.busy = true;
    this.render();
    try {
      const data=await this.request('/api/events/status');if(!this.current())return;this.data=data;
      this.restoreConversion();
      this.onStatusChange?.(this.data);
    } catch (err) {
      if(!this.current())return;this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) {
        this.render();
        if (this.tab === 'quests' && this.data) this.loadQuests();
      }
    }
  }

  async perform(url, payload, after = null) {
    if (!this.current()||this.busy || this.spinning) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      const res = await this.request(url, {method: 'POST', body: JSON.stringify(payload || {})});
      if(!this.current())return;this.notice = res.message || 'Thành công!';
      this.noticeError = false;
      if (after) await after(res);
      const data=await this.request('/api/events/status');if(!this.current())return;this.data=data;
      this.onStatusChange?.(this.data);
    } catch (err) {
      if(!this.current())return;this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async spinWheel() {
    if (!this.current()||this.busy || this.spinning) return;
    this.spinning = true;
    this.notice = 'Đang quay thưởng…';
    this.noticeError = false;
    this.render();
    try {
      const res = await this.request('/api/wheel/spin', {method: 'POST', body: '{}'});
      if(!this.current())return;const idx = Number(res.slotIndex) || 0;
      const sliceDeg = 360 / Math.max(1,this.data?.wheel?.slots?.length||8);
      // Align chosen slice top-center under pointer (0deg = top)
      const targetMod = (360 - (idx * sliceDeg + sliceDeg / 2) + 360) % 360;
      const currentMod = ((this.wheelAngle % 360) + 360) % 360;
      const delta = 360 * 4 + ((targetMod - currentMod + 360) % 360);
      this.wheelAngle += delta;
      const wheelEl = this.root.querySelector('.m8-wheel-disc');
      if (wheelEl) {
        wheelEl.style.transform = `rotate(${this.wheelAngle}deg)`;
      }
      await new Promise(r => setTimeout(r, 1450));
      if (!this.current()) return;
      this.notice = res.message || 'Quay thành công!';
      this.noticeError = false;
      const data=await this.request('/api/events/status');if(!this.current())return;this.data=data;
      this.onStatusChange?.(this.data);
    } catch (err) {
      if(!this.current())return;this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.spinning = false;
      if (!this.disposed) this.render();
    }
  }

  buildShell() {
    const panelAssets = {
      ...(this.assets?.panels?.assets || {}),
      ...(this.assets?.ui?.assets || {}),
    };
    const outer = createNativePanel({
      assets: panelAssets,
      width: 900,
      height: 560,
      kind: 'box1',
      state: '',
      close: {asset: 'public.close', x: 856, y: 15, label: 'Đóng'},
      onClose: () => { if (!this.spinning) this.onClose(); },
    });
    outer.root.classList.add('m8-social-native-shell', 'm8-events-shell');
    outer.close.dataset.testid = 'm8-events-close';
    Object.assign(outer.root.style, {position: 'absolute', left: '50px', top: '20px'});

    outer.content.append(element('div', 'PHÚC LỢI & SỰ KIỆN', 'm8-social-native-heading m8-events-heading'));
    const inner = createNativePanel({assets: panelAssets, width: 860, height: 466, kind: 'box3', state: 'DARK_BG'});
    Object.assign(inner.root.style, {position: 'absolute', left: '20px', top: '74px'});
    outer.content.append(inner.root);

    const body = element('div', null, 'm8-events-body');
    outer.content.append(body);
    this.root.replaceChildren(outer.root);
    return body;
  }

  render() {
    if (!this.current()) return;
    const body = this.buildShell();

    const tabs = element('div', null, 'm8-social-tabs');
    for (const [key, label] of TABS) {
      const btn = actionButton(label, () => {
        if (!this.current()||this.busy || this.spinning) return;
        if(this.onNativeEvent&&['wheel','growth','checkin'].includes(key))return this.onNativeEvent(key==='checkin'?'signin':key);
        this.tab = key;
        this.confirmVipLevel = null;
        this.notice = '';
        if (key === 'quests') this.loadQuests();
        else this.render();
      }, {
        className: `m8-social-tab ${this.tab === key ? 'is-active primary' : ''}`,
        testId: `events-tab-${key}`,
        disabled: this.busy || this.spinning,
      });
      tabs.append(btn);
    }
    body.append(tabs);

    body.append(note(`Ngày ${this.data?.today || '…'} · Làm mới nhiệm vụ ngày và lượt miễn phí lúc 00:00 (giờ Việt Nam).`, 'm8-social-sub m8-event-reset'));
    if (this.notice) {
      body.append(note(this.notice, this.noticeError ? 'error m8-social-banner' : 'm8-social-ok m8-social-banner'));
    }

    if (!this.data) {
      body.append(note(this.busy ? 'Đang tải dữ liệu phúc lợi…' : 'Chưa tải được dữ liệu phúc lợi.'));
      if (!this.busy) body.append(actionButton('Tải lại', () => this.load()));
      return;
    }

    if (this.tab === 'giftcode') this.renderGiftcode(body);
    else if (this.tab === 'checkin') this.renderCheckin(body);
    else if (this.tab === 'wheel') this.renderWheel(body);
    else if (this.tab === 'vip') this.renderVip(body);
    else if (this.tab === 'quests') this.renderQuests(body);
    else if (this.tab === 'supplies') this.renderSupplies(body);
  }

  async loadQuests() {
    if (!this.current()||this.busy) return;
    this.busy = true;
    this.render();
    try { const data=await this.request('/api/quests');if(this.current())this.quests=data; }
    catch (err) { this.notice = err.message; this.noticeError = true; }
    finally { this.busy = false; this.render(); }
  }

  rewardPills(rewards, cost = false) {
    const pills = element('div', null, 'm8-social-rewards');
    for (const [key, label, style] of [['cash', 'Xu Vàng', 'cash'], ['golden', 'Xu Bạc', 'silver'], ['gift', 'Xu khóa', 'gift'], ['thew', 'Thể lực', 'thew']]) {
      if (rewards?.[key]) pills.append(element('span', `${cost ? '−' : '+'}${numberText(rewards[key])} ${label}`, `m8-reward-pill is-${style}`));
    }
    return pills;
  }

  renderQuests(host) {
    const list = element('div', null, 'm8-social-list');
    if (!this.quests) {
      list.append(note(this.busy ? 'Đang tải nhiệm vụ…' : 'Chưa tải được nhiệm vụ.'));
      list.append(actionButton('Tải lại', () => this.loadQuests(), {disabled: this.busy}));
    }
    for (const q of this.quests?.quests || []) {
      const card = element('article', null, `m8-social-card${q.claimed ? ' is-claimed' : q.ready ? ' is-ready' : ''}`);
      card.dataset.questId = q.id;
      const info = element('div', null, 'm8-social-card-info');
      info.append(element('strong', q.title || q.name, 'm8-social-card-title'), element('div', `${q.daily ? 'Hằng ngày' : 'Một lần'} · ${q.progress} · ${q.desc || ''}`, 'm8-social-card-desc'), this.rewardPills(q.rewards));
      card.append(info, actionButton(q.claimed ? 'Đã nhận' : q.ready ? 'Nhận thưởng' : 'Chưa hoàn thành', () => this.perform('/api/quests/claim', {questId: q.id}, async () => { this.quests = await this.request('/api/quests'); }), {disabled: this.busy || !q.ready, className: q.ready ? 'primary' : '', testId: `events-quest-${q.id}`}));
      list.append(card);
    }
    host.append(list);
  }

  conversionKey() { return `bb.events.convert.${this.data.profileId}`; }

  restoreConversion() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.conversionKey()) || 'null');
      if (saved && typeof saved.operationId === 'string' && this.data.convertRecipes.some(r => r.id === saved.recipeId)) this.pending = saved;
    } catch { /* Storage errors are handled before any purchase. */ }
  }

  async convert(recipe) {
    if (!this.current()||this.busy || this.spinning) return;
    try {
      if (!this.pending) {
        const pending = {recipeId: recipe.id, operationId: crypto.randomUUID()};
        localStorage.setItem(this.conversionKey(), JSON.stringify(pending));
        this.pending = pending;
      }
    } catch {
      this.notice = 'Không lưu được giao dịch trên thiết bị. Hãy cho phép lưu trữ rồi thử lại.';
      this.noticeError = true; this.render(); return;
    }
    this.busy = true; this.notice = ''; this.render();
    try {
      const result = await this.request('/api/garage/convert', {method: 'POST', body: JSON.stringify(this.pending)});
      if(!this.current())return;localStorage.removeItem(this.conversionKey());
      this.pending = null; this.confirmRecipe = null;
      this.notice = result.message; this.noticeError = false;
      const data=await this.request('/api/events/status');if(!this.current())return;this.data=data;
      this.onStatusChange?.(this.data);
    } catch (err) {
      if(!this.current())return;
      if (err.status === 400) {
        localStorage.removeItem(this.conversionKey()); this.pending = null;
      }
      this.notice = this.pending ? 'Chưa xác nhận được giao dịch. Gửi lại cùng yêu cầu để kiểm tra và hoàn tất; hệ thống chỉ tính phí một lần.' : err.message;
      this.noticeError = true;
    } finally { this.busy = false; this.render(); }
  }

  renderSupplies(host) {
    const recipes = this.data?.convertRecipes || [];
    const pendingRecipe = recipes.find(r => r.id === this.pending?.recipeId);
    if (pendingRecipe) {
      host.append(note(`Giao dịch đang chờ xác nhận: ${pendingRecipe.title}`, 'm8-social-banner'));
      host.append(actionButton('Gửi lại yêu cầu này', () => this.convert(pendingRecipe), {disabled: this.busy, className: 'primary', testId: 'events-convert-retry'}));
    }
    const list = element('div', null, 'm8-social-list');
    for (const r of recipes) {
      const card = element('article', null, 'm8-social-card');
      const info = element('div', null, 'm8-social-card-info');
      info.append(element('strong', r.title, 'm8-social-card-title'), element('div', r.desc, 'm8-social-card-desc'), element('span', 'Chi phí', 'm8-social-card-desc'), this.rewardPills(r.cost, true), element('span', 'Nhận được', 'm8-social-card-desc'), this.rewardPills(r.reward));
      const wallet = this.data.currency;
      const affordable = wallet.cash >= r.cost.cash && wallet.golden >= r.cost.golden && wallet.silver >= r.cost.gift;
      const actions = element('div', null, 'm8-event-actions');
      if (this.confirmRecipe === r.id && !this.pending) {
        actions.append(element('strong', 'Xác nhận đổi gói này?', 'm8-social-card-desc'), actionButton('Xác nhận đổi', () => this.convert(r), {disabled: this.busy || !affordable, className: 'primary', testId: `events-convert-confirm-${r.id}`}), actionButton('Hủy', () => { this.confirmRecipe = null; this.render(); }, {disabled: this.busy}));
      } else actions.append(actionButton(affordable ? 'Đổi gói' : 'Chưa đủ tiền', () => { this.confirmRecipe = r.id; this.render(); }, {disabled: this.busy || !!this.pending || !affordable, testId: `events-convert-${r.id}`}));
      card.append(info, actions); list.append(card);
    }
    host.append(list);
  }

  renderGiftcode(host) {
    const form = element('form', null, 'm8-social-search');
    const inp = textInput(this.codeInputValue, {placeholder: 'Nhập mã Giftcode (VD: TANTHU2026)...', maxLength: 32});
    inp.dataset.testid = 'giftcode-input';
    inp.addEventListener('input', () => { this.codeInputValue = inp.value; });
    const go = actionButton('Đổi quà ngay', null, {className: 'primary', disabled: this.busy, testId: 'giftcode-submit'});
    go.type = 'submit';
    form.onsubmit = e => {
      e.preventDefault();
      this.perform('/api/giftcode/redeem', {code: inp.value});
    };
    form.append(inp, go);
    host.append(form);

    const list = element('div', null, 'm8-social-list');
    for (const g of this.data?.giftcodes || []) {
      const card = element('article', null, `m8-social-card${g.claimed ? ' is-claimed' : ' is-ready'}`);
      const info = element('div', null, 'm8-social-card-info');
      const top = element('div', null, 'm8-social-card-top');
      top.append(element('span', g.code, 'm8-social-badge is-once'), element('span', g.title, 'm8-social-card-title'));
      info.append(top, element('div', g.desc, 'm8-social-card-desc'));
      const pills = element('div', null, 'm8-social-rewards');
      if (g.cash) pills.append(element('span', `+${numberText(g.cash)} Xu Vàng`, 'm8-reward-pill is-cash'));
      if (g.gift) pills.append(element('span', `+${numberText(g.gift)} Xu khóa`, 'm8-reward-pill is-gift'));
      if (g.golden) pills.append(element('span', `+${numberText(g.golden)} Xu Bạc`, 'm8-reward-pill is-silver'));
      if (g.thew) pills.append(element('span', `+${numberText(g.thew)} Thể lực`, 'm8-reward-pill is-thew'));
      info.append(pills);
      const btn = actionButton(g.claimed ? 'Đã nhận' : 'Nhận mã này', () => {
        this.codeInputValue = g.code;
        this.perform('/api/giftcode/redeem', {code: g.code});
      }, {disabled: this.busy || g.claimed, className: g.claimed ? '' : 'primary', testId: `giftcode-quick-${g.code}`});
      card.append(info, btn);
      list.append(card);
    }
    host.append(list);
  }

  renderCheckin(host) {
    const ck = this.data?.checkin || {days: []};
    host.append(note(`Đã điểm danh: ${ck.claimedCount || 0}/7 ngày · Mỗi ngày nhận một mốc quà tăng dần.`, 'm8-social-sub'));
    const grid = element('div', null, 'm8-checkin-grid');
    for (const d of ck.days || []) {
      const card = element('article', null, `m8-checkin-card${d.claimed ? ' is-claimed' : d.canClaim ? ' is-ready' : ''}`);
      card.append(element('div', d.label, 'm8-checkin-day'));
      const pills = element('div', null, 'm8-checkin-rewards');
      pills.append(
        element('span', `+${numberText(d.cash)} Xu Vàng`, 'm8-reward-pill is-cash'),
        element('span', `+${numberText(d.golden)} Xu Bạc`, 'm8-reward-pill is-silver'),
        element('span', `+${numberText(d.gift)} Xu khóa`, 'm8-reward-pill is-gift'),
        element('span', `+${numberText(d.thew)} Thể lực`, 'm8-reward-pill is-thew'),
      );
      card.append(pills);
      const btn = actionButton(d.claimed ? 'Đã nhận' : d.canClaim ? 'Điểm danh' : 'Chưa tới', () => {
        this.perform('/api/checkin/claim', {});
      }, {disabled: this.busy || !d.canClaim, className: d.canClaim ? 'primary' : '', testId: `checkin-day-${d.day}`});
      card.append(btn);
      grid.append(card);
    }
    host.append(grid);
  }

  renderWheel(host) {
    const wh = this.data?.wheel || {slots: [], freeLeft: 0, paidCostGolden: 500};
    const wrap = element('div', null, 'm8-wheel-layout');
    const stage = element('div', null, 'm8-wheel-stage');
    stage.append(element('div', '▼', 'm8-wheel-pointer'));

    const disc = element('div', null, 'm8-wheel-disc');
    disc.style.transform = `rotate(${this.wheelAngle}deg)`;
    const slots = wh.slots || [];
    const slice = 360 / Math.max(1, slots.length);
    const stops = slots.map((s, i) => `${s.color} ${i * slice}deg ${(i + 1) * slice}deg`).join(', ');
    disc.style.background = `conic-gradient(${stops})`;
    slots.forEach((s, i) => {
      const deg = i * slice + slice / 2;
      const shortLbl = s.label.replace('Xu khóa', 'Khóa').replace('Xu Bạc', 'Bạc').replace('Thể lực', 'TL').replace('NỔ HŨ +6.000 Xu', 'NỔ HŨ 6K');
      const lbl = element('span', shortLbl, 'm8-wheel-label');
      lbl.style.transform = `rotate(${deg}deg) translateY(-92px)`;
      disc.append(lbl);
    });
    stage.append(disc, element('div', 'QUAY', 'm8-wheel-hub'));

    const side = element('div', null, 'm8-wheel-side');
    side.append(
      element('h3', 'Vòng Quay May Mắn', 'm8-wheel-title'),
      note(`Lượt miễn phí hôm nay: ${wh.freeLeft}/${wh.freePerDay}\nQuay thêm sau khi hết lượt: ${numberText(wh.paidCostGolden)} Xu Bạc / lượt.`, 'm8-social-sub'),
    );
    const spinLabel = wh.freeLeft > 0 ? `Quay miễn phí (còn ${wh.freeLeft})` : `Quay ngay (${numberText(wh.paidCostGolden)} Xu Bạc)`;
    const spinBtn = actionButton(this.spinning ? 'Đang quay…' : spinLabel, () => this.spinWheel(), {
      disabled: this.busy || this.spinning,
      className: 'primary m8-wheel-btn',
      testId: 'wheel-spin-btn',
    });
    side.append(spinBtn);

    const prizeList = element('div', null, 'm8-wheel-prizes');
    for (const s of slots) {
      const odds = new Intl.NumberFormat('vi-VN', {style: 'percent', maximumFractionDigits: 2}).format(s.probability || 0);
      const pill = element('span', `${s.label} · ${odds}`, 'm8-reward-pill is-progress');
      pill.style.borderColor = s.color;
      prizeList.append(pill);
    }
    side.append(prizeList);

    wrap.append(stage, side);
    host.append(wrap);
  }

  renderVip(host) {
    const vip = this.data?.vip || {level: 0, tiers: []};
    const balance = this.data.currency?.cash;
    const banner = element('div', null, 'm8-vip-banner');
    const heading = element('div');
    heading.append(element('strong', vip.level ? `Gói quà đang dùng · VIP ${vip.level}` : 'Gói quà VIP 1 miễn phí', 'm8-vip-rank'),
      element('div', `Số dư ${numberText(balance)} Xu Vàng`, 'm8-social-card-desc'));
    banner.append(
      heading,
      actionButton(vip.claimedToday ? 'Đã nhận quà VIP hôm nay' : 'Nhận Quà VIP Hàng Ngày', () => {
        this.perform('/api/vip/claim', {});
      }, {disabled: this.busy || !vip.canClaimToday, className: vip.canClaimToday ? 'primary' : '', testId: 'vip-claim-daily'}),
    );
    host.append(banner);
    host.append(note('Gói quà hằng ngày dùng Xu Vàng trong game. Xem điểm VIP và quyền lợi chiến đấu ở mục Đặc quyền VIP.'));

    const list = element('div', null, 'm8-social-list');
    for (const t of vip.tiers || []) {
      const unlocked = vip.level >= t.level;
      const card = element('article', null, `m8-social-card${unlocked ? ' is-claimed' : ' is-ready'}`);
      const info = element('div', null, 'm8-social-card-info');
      info.append(element('div', t.name, 'm8-social-card-title'));
      const d = t.daily;
      const pills = element('div', null, 'm8-social-rewards');
      pills.append(
        element('span', `Mỗi ngày: +${numberText(d.cash)} Xu Vàng`, 'm8-reward-pill is-cash'),
        element('span', `+${numberText(d.gift)} Xu khóa`, 'm8-reward-pill is-gift'),
        element('span', `+${numberText(d.golden)} Xu Bạc`, 'm8-reward-pill is-silver'),
        element('span', `+${numberText(d.thew)} Thể lực`, 'm8-reward-pill is-thew'),
      );
      info.append(pills);
      const affordable = t.costCash === 0 || (Number.isFinite(balance) && balance >= t.costCash);
      const activate = () => {
        this.confirmVipLevel = null;
        return this.perform('/api/vip/activate', {level: t.level});
      };
      const actions = element('div', null, 'm8-event-actions');
      const focusAction = id => this.root.querySelector(`[data-testid="${id}"]`)?.focus();
      const chooseId = `vip-activate-${t.level}`, confirmId = `vip-confirm-${t.level}`;
      if (!unlocked && this.confirmVipLevel === t.level) {
        actions.append(element('strong', `Dùng ${numberText(t.costCash)} Xu Vàng?`, 'm8-social-card-desc'),
          actionButton('Xác nhận', activate, {disabled:this.busy||!affordable,className:'primary',testId:confirmId}),
          actionButton('Hủy', () => { this.confirmVipLevel=null;this.render();focusAction(chooseId); }, {testId:`vip-cancel-${t.level}`}));
      } else {
        const btnText = unlocked ? (vip.level === t.level ? 'Đang dùng' : 'Đã vượt cấp') : !affordable ? 'Thiếu Xu Vàng'
          : t.costCash === 0 ? 'Kích hoạt miễn phí' : `Kích hoạt · ${numberText(t.costCash)} Xu Vàng`;
        actions.append(actionButton(btnText, () => {
          if (t.costCash === 0) return activate();
          this.confirmVipLevel = t.level; this.render(); focusAction(confirmId);
        }, {disabled:this.busy||unlocked||!affordable,className:!unlocked&&affordable?'primary':'',testId:chooseId}));
      }
      card.append(info, actions);
      list.append(card);
    }
    host.append(list);
  }
}
