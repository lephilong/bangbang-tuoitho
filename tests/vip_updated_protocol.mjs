import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeMetaPacket} from '../www/html5/m8_meta_protocol.js';
import {decodePacket} from '../www/html5/protocol_m8.js';
import {createMetaState,applyMetaPacket,snapshotMetaState} from '../www/html5/m8_meta_state.js';
import {Writer} from '../www/html5/protocol.js';

// Native S1049 field order, verbatim from the original decoder.
const VIP_FIELDS = ['vipPoints', 'vipTime', 'vipAddedTime', 'vipPointsAddToday',
  'superVipTime', 'superVipAddedTime'];
const VIP_VALUES = {vipPoints: 4242, vipTime: 987654, vipAddedTime: 111,
  vipPointsAddToday: 70000, superVipTime: 222, superVipAddedTime: 333};

function vipPayload(values = VIP_VALUES) {
  const w = new Writer();
  for (const field of VIP_FIELDS) w.u32(values[field]);
  return w.finish();
}
function vipPacket(values) {
  return decodeMetaPacket({msgId: 1049, payload: vipPayload(values)});
}

// Mirror of protocol.js CHAR_BASIC, used to build a real S1016 characterData frame.
const CHAR_BASIC = [
  ['accountId', 'u32'], ['sex', 'u8'], ['level', 'u8'], ['vipTime', 'u32'], ['exp', 'i32'],
  ['tankExpDoubleTime', 'u32'], ['expDoubleTime', 'u32'], ['tokenDoubleTime', 'u32'],
  ['materialDoubleTime', 'u32'], ['tokenDoubleUse', 'u16'], ['materialDoubleUse', 'u16'],
  ['tankExpDoubleUse', 'u16'], ['militaryLevel', 'u16'], ['militaryExp', 'i32'],
  ['sprayId', 'u32'], ['vipPoints', 'u32'], ['vipPointsAddToday', 'u16'], ['avatarId', 'u32'],
  ['decorateId', 'u32'], ['fizz', 'i16'], ['weekFizz', 'i16'], ['vipTankTryTime', 'u32'],
  ['superVipTime', 'u32'], ['actionFlag', 'u32'], ['thew', 'i16'], ['thewBuy', 'i16'],
  ['createTime', 'u32'], ['onlineTime', 'u32'], ['honorId', 'u32'], ['goldenPool', 'u32'],
  ['rlteStageCount', 'u32'], ['settingFlag', 'u32'], ['cashbackTimes', 'u32'],
  ['cashbackPicked', 'u32'], ['prenticeCashback', 'u32'], ['graduateCount', 'u16'],
  ['groceryAdd', 'u16'], ['gmLevel', 'u8'], ['hasTankSoulRankAward', 'u8'], ['militaryStar', 'u32'],
  ['name', 'string'], ['charUuid', 'string'],
];
function characterDataPayload(overrides = {}) {
  const values = {accountId: 77, sex: 1, level: 12, vipTime: 555, exp: 1000,
    tankExpDoubleTime: 0, expDoubleTime: 0, tokenDoubleTime: 0, materialDoubleTime: 0,
    tokenDoubleUse: 0, materialDoubleUse: 0, tankExpDoubleUse: 0, militaryLevel: 1,
    militaryExp: 0, sprayId: 0, vipPoints: 100, vipPointsAddToday: 65535, avatarId: 9,
    decorateId: 0, fizz: 0, weekFizz: 0, vipTankTryTime: 0, superVipTime: 0, actionFlag: 0,
    thew: 0, thewBuy: 0, createTime: 1, onlineTime: 2, honorId: 0, goldenPool: 0,
    rlteStageCount: 0, settingFlag: 0, cashbackTimes: 0, cashbackPicked: 0,
    prenticeCashback: 0, graduateCount: 0, groceryAdd: 0, gmLevel: 0,
    hasTankSoulRankAward: 0, militaryStar: 0, name: 'TestChar', charUuid: 'uuid-test',
    ...overrides};
  const w = new Writer();
  for (const [key, kind] of CHAR_BASIC) w[kind](values[key]);
  for (const amount of [10, 20, 30, 40, 50, 60]) w.i32(amount);
  w.string('');
  w.u16(4);
  for (const tech of [1, 2, 3, 4]) w.i32(tech);
  return w.finish();
}
function characterDataPacket(overrides) {
  return decodePacket({msgId: 1016, payload: characterDataPayload(overrides)});
}

test('S1049 decodes six u32 fields in the native order', () => {
  const packet = vipPacket();
  assert.equal(packet.msgId, 1049);
  assert.equal(packet.type, 'vipUpdated');
  for (const field of VIP_FIELDS) assert.equal(packet[field], VIP_VALUES[field]);
  assert.equal(packet.decodedBytes, 24);
});

test('the real top-level pipeline routes S1049 through the meta decoder', () => {
  const packet = decodePacket({msgId: 1049, payload: vipPayload()});
  assert.equal(packet.type, 'vipUpdated');
  assert.equal(packet.vipPointsAddToday, 70000);
  assert.equal(packet.tail.length, 0);
});

test('truncated S1049 payloads fail with the shared truncation error', () => {
  const full = vipPayload();
  assert.equal(full.length, 24);
  for (const cut of [0, 4, 20, 23]) {
    assert.throws(() => decodeMetaPacket({msgId: 1049, payload: full.slice(0, cut)}),
      (error) => error instanceof RangeError && error.message.includes('Truncated S1049'));
  }
});

test('state applies the four native character fields, added-time fields stay packet-only', () => {
  const base = applyMetaPacket(createMetaState(), characterDataPacket());
  assert.equal(base.character.vipPoints, 100);
  const next = applyMetaPacket(base, vipPacket());
  assert.equal(next.revision, base.revision + 1);
  assert.equal(next.character.vipPoints, 4242);
  assert.equal(next.character.vipTime, 987654);
  assert.equal(next.character.vipPointsAddToday, 70000);
  assert.equal(next.character.superVipTime, 222);
  // The original reducer merges only these four; the others never enter character.
  assert.equal('vipAddedTime' in next.character, false);
  assert.equal('superVipAddedTime' in next.character, false);
  // Unrelated native character fields survive the merge untouched.
  assert.equal(next.character.name, 'TestChar');
  assert.equal(next.character.level, 12);
  assert.deepEqual(next.character.currency, {cash: 10, golden: 20, silver: 30,
    honor: 40, crystal: 50, presentPoint: 60});
  const snapshot = snapshotMetaState(next);
  assert.equal(snapshot.character.vipPointsAddToday, 70000);
  assert.equal(snapshot.character.superVipTime, 222);
});

test('CHAR_BASIC keeps vipPointsAddToday at u16 while S1049 widens it to u32', () => {
  const basic = characterDataPacket({vipPointsAddToday: 65535});
  assert.equal(basic.type, 'characterData');
  assert.equal(basic.vipPointsAddToday, 65535);
  // Fields after it must stay aligned; a width change would shift them.
  assert.equal(basic.avatarId, 9);
  assert.equal(basic.name, 'TestChar');
  assert.throws(() => characterDataPayload({vipPointsAddToday: 70000}), RangeError);
  const wide = vipPacket({...VIP_VALUES, vipPointsAddToday: 0x12345678});
  assert.equal(wide.vipPointsAddToday, 0x12345678);
});

test('a late S1049 from a prior session cannot update the new character', async () => {
  const {M8Connection} = await import('../www/html5/m8_connection.js');
  const conn = new M8Connection(() => {});
  const baseline = applyMetaPacket(createMetaState(), characterDataPacket());
  conn.state.meta = baseline;
  const late = vipPacket();
  conn.receive(late, 'GATE', conn.generation - 1); // stale event from a closed session
  assert.equal(conn.state.meta, baseline);
  assert.equal(conn.state.meta.character.vipPoints, 100);
  conn.receive(late, 'GATE', conn.generation);
  assert.equal(conn.state.meta.character.vipPoints, 4242);
  assert.equal(conn.state.meta.character.vipPointsAddToday, 70000);
  assert.equal(conn.state.meta.character.name, 'TestChar');
});