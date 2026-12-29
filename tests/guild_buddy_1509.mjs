import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeAccountPacket} from '../www/html5/m8_account_protocol.js';
import {decodePacket} from '../www/html5/protocol_m8.js';
import {createAccountState, applyAccountPacket} from '../www/html5/m8_account_state.js';
import {Writer} from '../www/html5/protocol.js';

// Mirror of the original Ko(t): accountId:u32, charUuid/name/remark strings,
// 8x u8 flags, relation:i16, 6x u32. level=f[0], sex=f[1], online=!!f[2],
// vipLevel=f[5], lastSeen=s[1], avatarId=s[2], decorateId=s[3].
const BUDDY = {accountId: 501, charUuid: 'buddy-uuid-1', name: 'Ban Be', remark: 'ghi chu',
  flags: [7, 1, 1, 0, 0, 3, 0, 0], relation: -4242, extra: [10, 20, 30, 40, 50, 60]};
const OTHER = {accountId: 500, charUuid: 'buddy-uuid-0', name: 'Other', remark: '',
  flags: [0, 0, 0, 0, 0, 0, 0, 0], relation: 0, extra: [0, 0, 0, 0, 0, 0]};

function buddyPayload(b = BUDDY) {
  const w = new Writer();
  w.u32(b.accountId).string(b.charUuid).string(b.name).string(b.remark);
  for (const f of b.flags) w.u8(f);
  w.i16(b.relation);
  for (const v of b.extra) w.u32(v);
  return w.finish();
}
const frame1509 = (b) => ({msgId: 1509, payload: buddyPayload(b)});
function frame1508(list) {
  const w = new Writer();
  w.u16(list.length);
  for (const b of list) {
    w.u32(b.accountId).string(b.charUuid).string(b.name).string(b.remark);
    for (const f of b.flags) w.u8(f);
    w.i16(b.relation);
    for (const v of b.extra) w.u32(v);
  }
  return {msgId: 1508, payload: w.finish()};
}

test('S1509 decodes exactly one native buddy record through the real decoder chain', () => {
  const packet = decodeAccountPacket(frame1509());
  assert.equal(packet.type, 'guildBuddies');
  assert.equal(packet.buddies.length, 1);
  const row = packet.buddies[0];
  assert.equal(row.accountId, 501);
  assert.equal(row.charUuid, 'buddy-uuid-1');
  assert.equal(row.name, 'Ban Be');
  assert.equal(row.remark, 'ghi chu');
  assert.equal(row.level, 7);
  assert.equal(row.sex, 1);
  assert.equal(row.online, true);
  assert.equal(row.vipLevel, 3);
  assert.equal(row.relation, -4242);
  assert.equal(row.lastSeen, 20);
  assert.equal(row.avatarId, 30);
  assert.equal(row.decorateId, 40);
  assert.equal(packet.decodedBytes, packet.byteLength);
  assert.equal(packet.trailingBytes, 0);
  const chained = decodePacket(frame1509());
  assert.equal(chained.type, 'guildBuddies');
  assert.equal(chained.buddies[0].charUuid, 'buddy-uuid-1');
});

test('S1509 online flag false and an unknown msgId still decode per the original set', () => {
  const off = decodeAccountPacket(frame1509({...BUDDY, flags: [0, 0, 0, 0, 0, 0, 0, 0]}));
  assert.equal(off.buddies[0].online, false);
  assert.equal(off.buddies[0].level, 0);
  // 1509 is inside the original KE set; a non-listed id must return null.
  assert.equal(decodeAccountPacket({msgId: 1510, payload: buddyPayload()}), null);
});

test('S1509 single record equals the S1508 list element for the same buddy', () => {
  const single = decodeAccountPacket(frame1509()).buddies[0];
  const listed = decodeAccountPacket(frame1508([BUDDY])).buddies[0];
  assert.deepEqual(single, listed);
});

test('truncated and malformed S1509 payloads throw the Truncated convention at every cut', () => {
  const payload = buddyPayload();
  for (let cut = 0; cut < payload.length; cut += 1) {
    assert.throws(() => decodeAccountPacket({msgId: 1509, payload: payload.slice(0, cut)}),
      (err) => err instanceof RangeError && /Truncated S1509/.test(err.message),
      `cut ${cut}`);
  }
  // u16 string length far beyond the payload must not allocate or hang.
  const bad = new Writer().u32(1).u16(0xffff).finish();
  assert.throws(() => decodeAccountPacket({msgId: 1509, payload: bad}), RangeError);
});

test('S1509 merges one record into live account state without dropping other buddies', () => {
  const seeded = applyAccountPacket(createAccountState(),
    decodeAccountPacket(frame1508([OTHER, BUDDY])));
  assert.deepEqual(Object.keys(seeded.buddies).sort(), ['500', '501']);
  const merged = applyAccountPacket(seeded, decodeAccountPacket(frame1509({...BUDDY, remark: 'moi'})));
  assert.equal(merged.revision, seeded.revision + 1);
  assert.equal(Object.keys(merged.buddies).length, 2);
  assert.equal(merged.buddies[501].remark, 'moi');
  assert.equal(merged.buddies[500].charUuid, 'buddy-uuid-0');
  assert.notEqual(merged, seeded);
});

test('S1508 keeps the existing full-list replacement contract', () => {
  const seeded = applyAccountPacket(createAccountState(),
    decodeAccountPacket(frame1508([OTHER, BUDDY])));
  const replaced = applyAccountPacket(seeded, decodeAccountPacket(frame1508([OTHER])));
  assert.deepEqual(Object.keys(replaced.buddies), ['500']);
});

test('a late S1509 from a prior session cannot touch the live connection state', async () => {
  const {M8Connection} = await import('../www/html5/m8_connection.js');
  const conn = new M8Connection(() => {});
  conn.state.account = applyAccountPacket(conn.state.account,
    decodeAccountPacket(frame1508([OTHER])));
  const baseline = conn.state.account;
  const late = decodeAccountPacket(frame1509());
  conn.receive(late, 'GATE', conn.generation - 1); // stale session event
  assert.equal(conn.state.account, baseline);
  conn.receive(late, 'GATE', conn.generation);
  assert.notEqual(conn.state.account, baseline);
  assert.equal(conn.state.account.buddies[501].charUuid, 'buddy-uuid-1');
  assert.equal(conn.state.account.buddies[500].charUuid, 'buddy-uuid-0');
  assert.equal(conn.state.account.revision, baseline.revision + 1);
});