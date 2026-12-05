import {element, actionButton, note, numberText} from './m8_ui_helpers.js';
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

export class M8SocialUI {
  constructor({host, client, assets = null, mode = 'quests', onClose = () => {}, onInvite = null}) {
    this.host = host;
    this.client = client;
    this.assets = assets;
    this.mode = mode;
    this.onClose = onClose;
    this.onInvite = onInvite;
    this.disposed = false;
    this.busy = false;
    this.notice = '';
    this.noticeError = false;
    this.questsData = null;
    this.friendsData = null;
    this.searchResults = null;
    this.searchQuery = '';
    this.friendTab = 'list';
    this.snapshot = null;

    this.root = element('div', null, 'm8-social-overlay');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', mode === 'quests' ? 'Nhiệm vụ và Tiếp tế' : 'Danh sách bạn bè');
    this.root.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.onClose();
      }
    });
    this.host.replaceChildren(this.root);
    this.load();
  }

  update(snapshot) {
    this.snapshot = snapshot;
  }

  dispose() {
    this.disposed = true;
    this.host.replaceChildren();
  }

  async load() {
    this.busy = true;
    this.render();
    try {
      if (this.mode === 'quests') {
        this.questsData = await apiJson('/api/quests');
      } else {
        const [friends, players] = await Promise.all([
          apiJson('/api/friends'),
          apiJson('/api/friends/search?q=' + encodeURIComponent(this.searchQuery)),
        ]);
        this.friendsData = friends;
        this.searchResults = players;
      }
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async claimQuest(questId) {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      const res = await apiJson('/api/quests/claim', {
        method: 'POST',
        body: JSON.stringify({questId}),
      });
      this.notice = res.message || 'Đã nhận thưởng!';
      this.noticeError = false;
      this.questsData = await apiJson('/api/quests');
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async searchPlayers() {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      this.searchResults = await apiJson('/api/friends/search?q=' + encodeURIComponent(this.searchQuery));
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
    } finally {
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async addFriend(friendId) {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      const res = await apiJson('/api/friends/add', {
        method: 'POST',
        body: JSON.stringify({friendId}),
      });
      this.notice = res.message || 'Đã kết bạn.';
      this.noticeError = false;
      await this.load();
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  async removeFriend(friendId) {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      const res = await apiJson('/api/friends/remove', {
        method: 'POST',
        body: JSON.stringify({friendId}),
      });
      this.notice = res.message || 'Đã xóa bạn.';
      this.noticeError = false;
      await this.load();
    } catch (err) {
      this.notice = err.message;
      this.noticeError = true;
      this.busy = false;
      if (!this.disposed) this.render();
    }
  }

  buildPanelShell() {
    const panelAssets = {
      ...(this.assets?.panels?.assets || {}),
      ...(this.assets?.ui?.assets || {}),
    };
    const hasNative = Boolean(panelAssets['box.bk_lt'] && panelAssets['public.close']);
    if (!hasNative) {
      const fallback = element('section', null, 'm8-panel m8-social-panel');
      this.root.replaceChildren(fallback);
      const header = element('div', null, 'm8-social-header');
      const titleText = this.mode === 'quests' ? 'NHIỆM VỤ & TIẾP TẾ HÀNG NGÀY' : 'BẠN BÈ & NGƯỜI CHƠI';
      header.append(element('h2', titleText, 'm8-social-title'));
      header.append(actionButton('Đóng ×', () => this.onClose(), {
        className: 'm8-social-close',
        testId: 'm8-social-close',
        title: 'Đóng',
      }));
      fallback.append(header);
      return fallback;
    }

    const outer = createNativePanel({
      assets: panelAssets,
      width: 880,
      height: 556,
      kind: 'box1',
      state: '',
      close: {asset: 'public.close', x: 836, y: 15, label: 'Đóng'},
      onClose: () => this.onClose(),
    });
    outer.root.classList.add('m8-social-native-shell');
    outer.close.dataset.testid = 'm8-social-close';
    Object.assign(outer.root.style, {
      position: 'absolute',
      left: '60px',
      top: '22px',
    });

    const titleText = this.mode === 'quests' ? 'NHIỆM VỤ & TIẾP TẾ HÀNG NGÀY' : 'BẠN BÈ & NGƯỜI CHƠI';
    const titleBanner = element('div', titleText, 'm8-social-native-heading');
    outer.content.append(titleBanner);

    const inner = createNativePanel({
      assets: panelAssets,
      width: 840,
      height: 462,
      kind: 'box3',
      state: 'DARK_BG',
    });
    Object.assign(inner.root.style, {
      position: 'absolute',
      left: '20px',
      top: '74px',
    });
    outer.content.append(inner.root);

    const body = element('div', null, 'm8-social-native-body');
    outer.content.append(body);
    this.root.replaceChildren(outer.root);
    return body;
  }

  render() {
    if (this.disposed) return;
    const body = this.buildPanelShell();

    if (this.notice) {
      body.append(note(this.notice, this.noticeError ? 'error m8-social-banner' : 'm8-social-ok m8-social-banner'));
    }

    if (this.mode === 'quests') {
      this.renderQuests(body);
    } else {
      this.renderFriends(body);
    }
  }

  renderQuests(host) {
    const sub = note('Hoàn thành nhiệm vụ hoặc điểm danh mỗi ngày để nhận Xu, Xu khóa, Xu Bạc và Thể lực trực tiếp.', 'm8-social-sub');
    host.append(sub);
    const list = element('div', null, 'm8-social-list');
    const quests = this.questsData?.quests || [];
    if (!quests.length && this.busy) {
      list.append(note('Đang tải danh sách nhiệm vụ…'));
    }
    for (const q of quests) {
      const card = element('article', null, `m8-social-card${q.ready ? ' is-ready' : q.claimed ? ' is-claimed' : ''}`);
      const info = element('div', null, 'm8-social-card-info');
      const titleRow = element('div', null, 'm8-social-card-top');
      const badge = element('span', q.daily ? 'Hàng ngày' : 'Một lần', `m8-social-badge ${q.daily ? 'is-daily' : 'is-once'}`);
      titleRow.append(element('span', q.title, 'm8-social-card-title'), badge);
      info.append(titleRow, element('div', q.desc, 'm8-social-card-desc'));

      const rw = q.rewards || {};
      const pills = element('div', null, 'm8-social-rewards');
      if (rw.cash) pills.append(element('span', `+${numberText(rw.cash)} Xu`, 'm8-reward-pill is-cash'));
      if (rw.gift) pills.append(element('span', `+${numberText(rw.gift)} Xu khóa`, 'm8-reward-pill is-gift'));
      if (rw.golden) pills.append(element('span', `+${numberText(rw.golden)} Xu Bạc`, 'm8-reward-pill is-silver'));
      if (rw.thew) pills.append(element('span', `+${numberText(rw.thew)} Thể lực`, 'm8-reward-pill is-thew'));
      pills.append(element('span', `Tiến độ: ${q.progress}`, 'm8-reward-pill is-progress'));
      info.append(pills);

      const btnLabel = q.claimed ? 'Đã nhận' : q.ready ? 'Nhận thưởng' : 'Chưa đạt';
      const btn = actionButton(btnLabel, () => this.claimQuest(q.id), {
        disabled: this.busy || !q.ready,
        className: `m8-social-cta ${q.ready ? 'primary' : ''}`,
        testId: `quest-claim-${q.id}`,
      });
      card.append(info, btn);
      list.append(card);
    }
    host.append(list);
  }

  renderFriends(host) {
    const tabs = element('div', null, 'm8-social-tabs');
    const listTab = actionButton('Danh sách bạn bè', () => { this.friendTab = 'list'; this.render(); }, {
      className: `m8-social-tab ${this.friendTab === 'list' ? 'is-active primary' : ''}`,
      testId: 'friends-tab-list',
    });
    const searchTab = actionButton('Tìm & Kết bạn', () => { this.friendTab = 'search'; this.render(); }, {
      className: `m8-social-tab ${this.friendTab === 'search' ? 'is-active primary' : ''}`,
      testId: 'friends-tab-search',
    });
    const refreshBtn = actionButton('Làm mới', () => this.load(), {
      disabled: this.busy,
      className: 'm8-social-tab',
      testId: 'friends-refresh',
    });
    tabs.append(listTab, searchTab, refreshBtn);
    host.append(tabs);

    if (this.friendTab === 'list') {
      const list = element('div', null, 'm8-social-list');
      const friends = this.friendsData?.friends || [];
      if (!friends.length) {
        list.append(note(this.busy ? 'Đang tải…' : 'Bạn chưa kết bạn với ai. Hãy chuyển sang tab "Tìm & Kết bạn" để thêm bạn!', 'm8-social-empty'));
      }
      const inRoom = this.snapshot?.play?.phase === 'room' && this.snapshot?.play?.room?.roomType !== 4;
      for (const f of friends) {
        const card = element('article', null, 'm8-social-card');
        const info = element('div', null, 'm8-social-card-info');
        info.append(
          element('div', `${f.name} (${f.username})`, 'm8-social-card-title'),
          element('div', `ID: ${f.id} · ${f.status}`, `m8-social-card-desc ${f.online ? 'is-online' : ''}`),
        );
        const actions = element('div', null, 'm8-social-actions');
        if (inRoom && f.online && this.onInvite) {
          actions.append(actionButton('Mời phòng', () => this.onInvite(f.id), {
            className: 'primary',
            disabled: this.busy,
            testId: `friend-invite-${f.id}`,
          }));
        }
        actions.append(actionButton('Xóa bạn', () => this.removeFriend(f.id), {
          disabled: this.busy,
          testId: `friend-remove-${f.id}`,
        }));
        card.append(info, actions);
        list.append(card);
      }
      host.append(list);
    } else {
      const bar = element('form', null, 'm8-social-search');
      const input = element('input');
      input.type = 'text';
      input.placeholder = 'Nhập tên nhân vật, tài khoản hoặc ID...';
      input.value = this.searchQuery;
      input.addEventListener('input', () => { this.searchQuery = input.value; });
      const go = actionButton('Tìm', null, {className: 'primary', disabled: this.busy, testId: 'friends-search-submit'});
      go.type = 'submit';
      bar.onsubmit = e => { e.preventDefault(); this.searchPlayers(); };
      bar.append(input, go);
      host.append(bar);

      const list = element('div', null, 'm8-social-list');
      const players = this.searchResults?.players || [];
      if (!players.length) {
        list.append(note(this.busy ? 'Đang tìm…' : 'Không tìm thấy người chơi phù hợp.', 'm8-social-empty'));
      }
      for (const pl of players) {
        const card = element('article', null, 'm8-social-card');
        const info = element('div', null, 'm8-social-card-info');
        info.append(
          element('div', `${pl.name} (${pl.username})`, 'm8-social-card-title'),
          element('div', `ID: ${pl.id} · ${pl.online ? 'Đang online' : 'Offline'}`, `m8-social-card-desc ${pl.online ? 'is-online' : ''}`),
        );
        const btn = actionButton(pl.isFriend ? 'Đã kết bạn' : 'Kết bạn', () => this.addFriend(pl.id), {
          disabled: this.busy || pl.isFriend,
          className: pl.isFriend ? '' : 'primary',
          testId: `friend-add-${pl.id}`,
        });
        card.append(info, btn);
        list.append(card);
      }
      host.append(list);
    }
  }
}
