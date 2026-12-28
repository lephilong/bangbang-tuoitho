// Contract test: real server-produced reward/recipe structures rendered by the
// real client. Server fixtures come from a Python subprocess that imports the
// actual constants (social_quests.QUESTS, events_welfare.CONVERT_RECIPES) — the
// values are never re-declared in JS. The client under test is the real
// M8EventsUI from www/html5/m8_events_ui.js, driven with a minimal DOM stub
// (same pattern as tests/native_guild_routes.mjs). Validates rendered pill
// amounts/labels and actual action-button enabled states.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {M8EventsUI} from '../www/html5/m8_events_ui.js';

// --- Real server fixtures via Python subprocess ---------------------------
const PYTHON_FIXTURE = `
import json, os, sys, types
sys.path.insert(0, os.getcwd())
# Stub DB/chat sibling modules so the import needs no game bootstrap or
# database: QUESTS/CONVERT_RECIPES are module-level constants read from the
# real server files below.
for _name in ('storage', 'characters', 'cosmetic_shop', 'pve_stamina',
              'account_lifecycle', 'inventory', 'offline_mail'):
    sys.modules.setdefault(_name, types.ModuleType(_name))
import social_quests, events_welfare
print(json.dumps({'quests': social_quests.QUESTS,
                  'recipes': list(events_welfare.CONVERT_RECIPES.values())}))
`;

const fixture = JSON.parse(execFileSync(
  process.env.PYTHON || 'python',
  ['-I', '-X', 'utf8', '-c', PYTHON_FIXTURE],
  {cwd: fileURLToPath(new URL('../server/', import.meta.url)), encoding: 'utf8', timeout: 60000},
));

// --- Minimal DOM stub ------------------------------------------------------
class StubNode {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = []; this.dataset = {}; this.style = {}; this.attributes = {};
    this.listeners = {}; this._text = ''; this.disabled = false; this._class = '';
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set className(value) { this._class = String(value); }
  get className() { return this._class; }
  append(...nodes) { this.children.push(...nodes); }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  querySelector(selector) {
    const m = selector.match(/^\[data-testid="([^"]+)"\]$/);
    if (!m) return null;
    return this._find(n => n.dataset?.testid === m[1]);
  }
  _find(pred) {
    for (const c of this.children) {
      if (pred(c)) return c;
      const hit = c._find?.(pred);
      if (hit) return hit;
    }
    return null;
  }
}
function withDocument(fn) {
  const previous = globalThis.document;
  globalThis.document = {createElement: tag => new StubNode(tag)};
  try { return fn(); } finally {
    if (previous === undefined) delete globalThis.document; else globalThis.document = previous;
  }
}
function eventsUI(data, extra = {}) {
  return Object.assign(Object.create(M8EventsUI.prototype),
    {data, pending: null, confirmRecipe: null, busy: false, disposed: false, quests: null}, extra);
}
const viVN = n => Number(n).toLocaleString('vi-VN');
const CURRENCY_ORDER = ['cash', 'golden', 'gift', 'thew'];
const LABELS = {cash: 'Xu Vàng', golden: 'Xu Bạc', gift: 'Xu khóa', thew: 'Thể lực'};
const PILL_CLASSES = {cash: 'is-cash', golden: 'is-silver', gift: 'is-gift', thew: 'is-thew'};
function expectedPillTexts(values, sign) {
  return CURRENCY_ORDER.filter(k => values?.[k]).map(k => `${sign}${viVN(values[k])} ${LABELS[k]}`);
}
function allPills(node) {
  const out = [];
  (function walk(n) {
    for (const c of n.children) {
      if (c._class?.split(' ').includes('m8-reward-pill')) out.push(c);
      walk(c);
    }
  })(node);
  return out;
}

// --- Tests -----------------------------------------------------------------
test('server fixture carries the real QUESTS/CONVERT_RECIPES producer shapes', () => {
  assert.ok(Array.isArray(fixture.quests) && fixture.quests.length > 0, 'QUESTS fixture empty');
  assert.ok(Array.isArray(fixture.recipes) && fixture.recipes.length > 0, 'CONVERT_RECIPES fixture empty');
  for (const q of fixture.quests) {
    assert.ok(typeof q.id === 'string' && typeof q.title === 'string', `quest ${q.id} shape`);
    for (const key of CURRENCY_ORDER) assert.ok(key in q.rewards, `quest ${q.id} missing reward key ${key}`);
  }
  for (const r of fixture.recipes) {
    assert.ok(typeof r.id === 'string' && typeof r.title === 'string', `recipe ${r.id} shape`);
    // Real CONVERT_RECIPES costs carry cash/golden/gift; rewards carry all four.
    for (const key of ['cash', 'golden', 'gift']) assert.ok(key in r.cost, `recipe ${r.id} missing cost key ${key}`);
    for (const key of CURRENCY_ORDER) assert.ok(key in r.reward, `recipe ${r.id} missing reward key ${key}`);
  }
});

test('rewardPills renders real quest reward values with the correct currency labels', () => withDocument(() => {
  const ui = eventsUI({});
  for (const q of fixture.quests) {
    const pills = [...ui.rewardPills(q.rewards).children];
    const expected = CURRENCY_ORDER.filter(k => q.rewards[k]);
    assert.equal(pills.length, expected.length, `${q.id}: rendered ${pills.length} pills, server rewards imply ${expected.length}`);
    pills.forEach((pill, i) => {
      const key = expected[i];
      assert.equal(pill.textContent, `+${viVN(q.rewards[key])} ${LABELS[key]}`, `${q.id}/${key} pill text`);
      assert.ok(pill._class.includes(PILL_CLASSES[key]), `${q.id}/${key} pill class ${pill._class}`);
    });
    // Zero-value currencies must not render a pill (e.g. tank_collector thew:0).
    for (const zero of CURRENCY_ORDER.filter(k => !q.rewards[k])) {
      assert.ok(!pills.some(p => p.textContent.includes(LABELS[zero])), `${q.id}: ${zero}=0 must not render`);
    }
  }
}));

test('renderSupplies renders real CONVERT_RECIPES and gates convert buttons per wallet', () => withDocument(() => {
  const recipes = fixture.recipes;
  const scenarios = [
    ['rich', {cash: 100000, golden: 100000, silver: 100000}],
    ['poor', {cash: 0, golden: 0, silver: 0}],
    // Discriminating case: only the Xu Vàng-cost recipe (cash_to_thew, 100 Xu
    // Vàng per the real server constants) may be enabled.
    ['cashOnly', {cash: 500, golden: 0, silver: 0}],
  ];
  for (const [name, wallet] of scenarios) {
    const ui = eventsUI({convertRecipes: recipes, currency: wallet});
    const host = new StubNode('div');
    ui.renderSupplies(host);
    const cards = host.children[0].children;
    assert.equal(cards.length, recipes.length, `${name}: card count`);
    recipes.forEach((r, i) => {
      const card = cards[i];
      assert.ok(card.textContent.includes(r.title), `${name}/${r.id}: title rendered`);
      const affordable = wallet.cash >= r.cost.cash && wallet.golden >= r.cost.golden && wallet.silver >= r.cost.gift;
      const button = card.querySelector(`[data-testid="events-convert-${r.id}"]`);
      assert.ok(button, `${name}/${r.id}: convert button missing`);
      assert.equal(button.textContent, affordable ? 'Đổi gói' : 'Chưa đủ tiền', `${name}/${r.id}: label`);
      assert.equal(button.disabled, !affordable, `${name}/${r.id}: enabled state (affordable=${affordable})`);
      if (name === 'cashOnly' && r.id === 'cash_to_thew') assert.equal(affordable, true, 'cash_to_thew must be affordable with 500 Xu Vàng');
      // Exact pill text for cost (−) and reward (+), derived from real server values.
      const pills = allPills(card).map(p => p.textContent);
      assert.deepEqual(pills.filter(t => t.startsWith('−')), expectedPillTexts(r.cost, '−'), `${name}/${r.id}: cost pills`);
      assert.deepEqual(pills.filter(t => t.startsWith('+')), expectedPillTexts(r.reward, '+'), `${name}/${r.id}: reward pills`);
    });
  }
}));

test('renderSupplies blocks convert buttons while a pending conversion exists and offers retry', () => withDocument(() => {
  const recipe = fixture.recipes.find(r => r.id === 'supply_bundle') || fixture.recipes[0];
  const ui = eventsUI(
    {convertRecipes: fixture.recipes, currency: {cash: 100000, golden: 100000, silver: 100000}},
    {pending: {recipeId: recipe.id, operationId: 'op-1'}},
  );
  const host = new StubNode('div');
  ui.renderSupplies(host);
  const retry = host.querySelector('[data-testid="events-convert-retry"]');
  assert.ok(retry, 'retry button missing while pending');
  assert.equal(retry.disabled, false, 'retry enabled while idle');
  assert.ok(host.textContent.includes(recipe.title), 'pending banner names the recipe');
  for (const r of fixture.recipes) {
    const button = host.querySelector(`[data-testid="events-convert-${r.id}"]`);
    assert.equal(button.disabled, true, `${r.id}: convert blocked while pending`);
  }
}));

test('renderQuests gates claim buttons by real quest reward data and server state flags', () => withDocument(() => {
  // claimed/ready/progress are per-request state computed by social_quests.get_quests;
  // rewards/title/desc/daily come from the real QUESTS constants.
  const rows = fixture.quests.map((q, i) => ({
    ...q,
    claimed: i === 0,
    ready: i === 1,
    progress: i === 1 ? '1/1' : '0/1',
  }));
  const ui = eventsUI({}, {quests: {quests: rows}});
  const host = new StubNode('div');
  ui.renderQuests(host);
  const cards = host.children[0].children;
  assert.equal(cards.length, rows.length, 'quest card count');
  rows.forEach((q, i) => {
    const card = cards[i];
    assert.equal(card.dataset.questId, q.id, `card ${i} questId`);
    assert.ok(card.textContent.includes(q.title), `quest ${q.id}: title rendered`);
    const button = card.querySelector(`[data-testid="events-quest-${q.id}"]`);
    assert.ok(button, `quest ${q.id}: claim button missing`);
    assert.equal(button.textContent, q.claimed ? 'Đã nhận' : q.ready ? 'Nhận thưởng' : 'Chưa hoàn thành', `quest ${q.id}: label`);
    assert.equal(button.disabled, !(q.ready && !q.claimed) || ui.busy, `quest ${q.id}: claim disabled`);
    assert.deepEqual([...ui.rewardPills(q.rewards).children].map(p => p.textContent),
      expectedPillTexts(q.rewards, '+'), `quest ${q.id}: pills`);
  });
}));