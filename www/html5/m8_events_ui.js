import {element, actionButton, note, numberText, textInput} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';

async function apiJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: options.body ? {'Content-Type': 'application/json'} : undefined,
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Lỗi máy chủ (${response.status}).`);
  }
  return data;
}

const TABS = [
  ['giftcode', 'Giftcode'],
  ['checkin', 'Điểm danh 7 ngày'],
  ['wheel', 'Vòng quay'],
  ['vip', 'Phúc lợi VIP'],
];

export class M8EventsUI {
  constructor({host, client, assets = null, initialTab = 'giftcode', onClose = () => {}, onStatusChange = null}) {
    this.host = host;
    this.client = client;
    this.assets = assets;
    this.tab = TABS.some(([k]) => k === initialTab) ? initialTab : 'giftcode';
    this.onClose = onClose;
    this.onStatusChange = onStatusChange;
    this.disposed = false;
    this.busy = false;
    this.spinning = false;
    this.wheelAngle = 0;
    this.notice = '';
    this.noticeError = false;
    this.data = null;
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

  update() {}

  dispose() {
    this.disposed = true;
    this.host.replaceChildren();
  }

  async load() {
    this.busy = true;
    this.render();
    try {
      this.data = await apiJson('/api/events/status');
      this.onStatusChange?.(this.data);
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async perform(url, payload, after = null) {
    if (this.busy || this.spinning) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      const res = await apiJson(url, {method: 'POST', body: JSON.stringify(payload || {})});
      this.notice = res.message || 'Thành công!';
      this.noticeError = false;
      if (after) await after(res);
      this.data = await apiJson('/api/events/status');
      this.onStatusChange?.(this.data);
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async spinWheel() {
    if (this.busy || this.spinning) return;
    this.spinning = true;
    this.notice = 'Đang quay thưởng…';
    this.noticeError = false;
    this.render();
    try {
      const res = await apiJson('/api/wheel/spin', {method: 'POST', body: '{}'});
      const idx = Number(res.slotIndex) || 0;
      const sliceDeg = 360 / 8;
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
      if (this.disposed) return;
      this.notice = res.message || 'Quay thành công!';
      this.noticeError = false;
      this.data = await apiJson('/api/events/status');
      this.onStatusChange?.(this.data);
    } catch (err) {
      this.notice = err.message;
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
    if (this.disposed) return;
    const body = this.buildShell();

    const tabs = element('div', null, 'm8-social-tabs');
    for (const [key, label] of TABS) {
      const btn = actionButton(label, () => {
        if (this.spinning) return;
        this.tab = key;
        this.notice = '';
        this.render();
      }, {
        className: `m8-social-tab ${this.tab === key ? 'is-active primary' : ''}`,
        testId: `events-tab-${key}`,
      });
      tabs.append(btn);
    }
    body.append(tabs);

    if (this.notice) {
      body.append(note(this.notice, this.noticeError ? 'error m8-social-banner' : 'm8-social-ok m8-social-banner'));
    }

    if (!this.data && this.busy) {
      body.append(note('Đang tải dữ liệu phúc lợi…'));
      return;
    }

    if (this.tab === 'giftcode') this.renderGiftcode(body);
    else if (this.tab === 'checkin') this.renderCheckin(body);
    else if (this.tab === 'wheel') this.renderWheel(body);
    else if (this.tab === 'vip') this.renderVip(body);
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
      if (g.cash) pills.append(element('span', `+${numberText(g.cash)} Xu`, 'm8-reward-pill is-cash'));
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
        element('span', `+${numberText(d.cash)} Xu`, 'm8-reward-pill is-cash'),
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
      const pill = element('span', s.label, 'm8-reward-pill is-progress');
      pill.style.borderColor = s.color;
      prizeList.append(pill);
    }
    side.append(prizeList);

    wrap.append(stage, side);
    host.append(wrap);
  }

  renderVip(host) {
    const vip = this.data?.vip || {level: 0, tiers: []};
    const banner = element('div', null, 'm8-vip-banner');
    banner.append(
      element('strong', vip.level ? `Hạng hiện tại: VIP ${vip.level}` : 'Chưa kích hoạt VIP (VIP 1 hoàn toàn Miễn Phí!)', 'm8-vip-rank'),
      actionButton(vip.claimedToday ? 'Đã nhận quà VIP hôm nay' : 'Nhận Quà VIP Hàng Ngày', () => {
        this.perform('/api/vip/claim', {});
      }, {disabled: this.busy || !vip.canClaimToday, className: vip.canClaimToday ? 'primary' : '', testId: 'vip-claim-daily'}),
    );
    host.append(banner);

    const list = element('div', null, 'm8-social-list');
    for (const t of vip.tiers || []) {
      const unlocked = vip.level >= t.level;
      const card = element('article', null, `m8-social-card${unlocked ? ' is-claimed' : ' is-ready'}`);
      const info = element('div', null, 'm8-social-card-info');
      info.append(element('div', t.name, 'm8-social-card-title'));
      const d = t.daily;
      const pills = element('div', null, 'm8-social-rewards');
      pills.append(
        element('span', `Mỗi ngày: +${numberText(d.cash)} Xu`, 'm8-reward-pill is-cash'),
        element('span', `+${numberText(d.gift)} Xu khóa`, 'm8-reward-pill is-gift'),
        element('span', `+${numberText(d.golden)} Xu Bạc`, 'm8-reward-pill is-silver'),
        element('span', `+${numberText(d.thew)} Thể lực`, 'm8-reward-pill is-thew'),
      );
      info.append(pills);
      const btnText = unlocked ? 'Đã kích hoạt' : t.costCash === 0 ? 'Kích hoạt Miễn Phí' : `Kích hoạt (${numberText(t.costCash)} Xu)`;
      const btn = actionButton(btnText, () => this.perform('/api/vip/activate', {level: t.level}), {
        disabled: this.busy || unlocked,
        className: unlocked ? '' : 'primary',
        testId: `vip-activate-${t.level}`,
      });
      card.append(info, btn);
      list.append(card);
    }
    host.append(list);
  }
}
