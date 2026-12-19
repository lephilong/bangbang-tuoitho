import {element, actionButton, note} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';

const outcomeText = {win:'Thắng', loss:'Thua', draw:'Hòa'};
const phaseText = {active:'Đang chọn tank / thi đấu', completed:'Đã kết thúc', cancelled:'Đã hủy'};

export class GuildWarUI {
  constructor({host, client, assets, onClose, onGuild, closeLabel='Về sảnh'}) {
    Object.assign(this, {host, client, assets, onClose, onGuild, closeLabel});
    this.identity = client.state.accountId;
    this.generation = client.generation;
    this.abort = new AbortController();
    this.disposed = false;
    this.pending = false;
    this.loading = false;
    this.error = '';
    this.value = null;
    this.root = element('section', null, 'guild-war');
    this.root.dataset.testid = 'guild-war';
    host.append(this.root);
    this.render();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 3000);
  }

  valid() {
    return !this.disposed && this.client.generation === this.generation
      && this.client.state.accountId === this.identity;
  }

  async request(value) {
    const response = await fetch('/api/guild-war', {
      method:value ? 'POST' : 'GET', credentials:'same-origin', signal:this.abort.signal,
      headers:value ? {'Content-Type':'application/json'} : {},
      ...(value ? {body:JSON.stringify(value)} : {}),
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Không tải được Chiến Guild.');
    return result;
  }

  async refresh() {
    if (!this.valid() || this.pending || this.loading) return;
    this.loading = true;
    try {
      const value = await this.request();
      if (this.valid() && (this.error || JSON.stringify(this.value) !== JSON.stringify(value))) {
        this.error = '';
        this.value = value;
        this.render();
      }
    } catch (error) {
      if (this.valid()) { this.error = error.message; this.render(); }
    } finally { this.loading = false; }
  }

  async act(action, values = {}) {
    if (!this.valid() || this.pending) return;
    this.pending = true;
    this.error = '';
    this.render();
    try {
      const value = await this.request({action, ...values});
      if (this.valid()) this.value = value;
    } catch (error) {
      if (this.valid()) this.error = error.message;
    } finally {
      this.pending = false;
      if (this.valid()) this.render();
    }
  }

  button(label, action, values, disabled = false) {
    return actionButton(label, () => this.act(action, values), {
      disabled:this.pending || disabled, testId:'guild-war-' + action,
    });
  }

  render() {
    const value = this.value;
    const scroll = this.root.querySelector('.guild-war-body')?.scrollTop || 0;
    const focused = this.root.contains(document.activeElement) ? document.activeElement.dataset.testid : null;
    const panel = createNativePanel({assets:this.assets.panels.assets, kind:'box3',
      state:'DARK_BG', width:960, height:560});
    panel.root.classList.add('guild-war-panel');
    const body = element('div', null, 'guild-war-body');
    panel.content.append(body);
    const heading = element('header', null, 'guild-war-heading');
    heading.append(element('h1', 'Lãnh Thổ Chiến'), actionButton(this.closeLabel, this.onClose, {testId:'guild-war-close'}));
    body.append(heading);
    if (this.error) {
      const error = note(this.error, 'error');
      error.setAttribute('role', 'alert');
      body.append(error);
    }
    if (!value) {
      if(this.error)body.append(actionButton('Thử lại', () => this.refresh(), {testId:'guild-war-retry'}));
      else{const loading=note('Đang tải lãnh thổ…');loading.setAttribute('role','status');body.append(loading);}
      this.root.replaceChildren(panel.root);
      return;
    }
    const columns = element('div', null, 'guild-war-columns');
    const territory = element('section', null, 'guild-war-territory');
    const art = this.assets.m3?.maps?.['7']?.preview || this.assets.get('lobby.background');
    if (art) territory.style.backgroundImage = `linear-gradient(105deg, #081827 5%, #102336ed 40%, #10233676 100%), url("${art.url}")`;
    territory.append(element('h2', 'Việt Dã'),
      element('p', `Chủ sở hữu · ${value.territory.owner_name}`),
      element('p', 'Hai Guild · 5 người mỗi phe'),
      element('p', 'Chiếm cứ điểm · 1.000 điểm · 10 phút'),
      note(value.rules.schedule), note(value.rules.reward));
    const roster = element('section', null, 'guild-war-roster');
    roster.append(element('h2', 'Đội hình đăng ký'));
    if (!value.guild_id) {
      roster.append(note('Tham gia Guild để đăng ký đội hình.'), actionButton('Mở Guild', this.onGuild, {testId:'guild-war-open-guild'}));
    } else if (value.active) {
      roster.append(note('Đội hình đã khóa. Máy chủ đang đưa bạn tới chọn tank hoặc trận đấu.'),
        note(`Mã phòng ${value.active.room_id}`));
    } else {
      const team = value.team;
      const list = element('ol', null, 'guild-war-members');
      for (let index = 0; index < 5; index++) {
        const member = team?.roster[index];
        list.append(element('li', member ? `${member.name} · ${member.online ? 'Ở sảnh' : 'Đang bận / offline'}` : 'Chờ thành viên'));
      }
      roster.append(list);
      const joined = team?.roster.some(member => member.profile_id === this.identity);
      roster.append(this.button(joined ? 'Rút đăng ký' : 'Tham gia đội', joined ? 'leave' : 'join', {}, !!team?.ready && !joined));
      if (team?.can_ready) roster.append(
        this.button(team.ready ? 'Đang tìm đối thủ…' : 'Chốt đội và tìm đối thủ', 'ready', {}, team.roster.length !== 5 || !!team.ready),
        this.button('Hủy đăng ký đội', 'cancel', {}));
      if (team?.ready) roster.append(note('Đang chờ một Guild khác đủ 5 thành viên. Thành viên rút sẽ mở lại đội hình.'));
    }
    columns.append(territory, roster);
    body.append(columns);
    const history = element('section', null, 'guild-war-history');
    history.append(element('h2', 'Kết quả của bạn'));
    if (!value.history.length) history.append(note('Chưa có trận Chiến Guild hoàn tất.'));
    for (const row of value.history.slice(0, 5)) {
      const line = element('div', null, 'guild-war-result');
      const scores = JSON.parse(row.scores || '{}');
      line.append(element('span', `${outcomeText[row.outcome]} · ${scores['1'] || 0} – ${scores['2'] || 0} · ${new Date(row.ended_at * 1000).toLocaleString('vi-VN')}`));
      if (!row.claimed_at) line.append(this.button('Xác nhận kết quả', 'claim', {match_id:row.id}));
      else line.append(element('span', 'Đã xác nhận'));
      history.append(line);
    }
    if (value.recent[0]?.phase === 'cancelled') history.append(note(`${phaseText.cancelled} lượt gần nhất do đội hình thay đổi hoặc kết nối bị gián đoạn.`));
    body.append(history);
    this.root.replaceChildren(panel.root);
    body.scrollTop=scroll;
    if(focused)this.root.querySelector('[data-testid="'+focused+'"]')?.focus({preventScroll:true});
  }

  update() {}

  dispose() {
    this.disposed = true;
    clearInterval(this.timer);
    this.abort.abort();
    this.root.remove();
  }
}
