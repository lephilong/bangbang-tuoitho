import test from 'node:test';
import assert from 'node:assert/strict';
import {NativeChannel} from '../www/html5/net.js';
import {encodeFrame} from '../www/html5/sixcube.js';
import {Writer} from '../www/html5/protocol.js';

const message='Nhân vật đang mở ở phiên khác. Hãy đóng phiên cũ trước.';
class Socket {
  static OPEN=1;
  constructor(){this.readyState=1;Socket.last=this;}
  send(){}
  close(){this.readyState=3;this.onclose?.({code:1000});}
  receive(bytes){this.onmessage({data:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});}
}
globalThis.location={href:'https://example.test/html5/'};
globalThis.WebSocket=Socket;
const bindError=()=>encodeFrame(1501,new Writer().u32(54).i32(3997).u16(1).string(message).finish());
async function open(){const channel=new NativeChannel('GATE');const ready=channel.open();const socket=Socket.last;socket.receive(new Uint8Array([0,0]));await ready;return {channel,socket};}

test('duplicate GATE bind reports the server message before generic websocket close',async()=>{
  const {channel,socket}=await open();
  const waiting=channel.packet(1008);
  socket.receive(bindError());socket.onclose({code:1011});
  await assert.rejects(waiting,error=>error.message===message);
  assert.equal(channel.waiters.size,0);
});
test('a bind rejection received before the waiter is registered fails immediately',async()=>{
  const {channel,socket}=await open();socket.receive(bindError());
  const timer=setTimeout(()=>socket.close(),100);
  try{await assert.rejects(channel.packet(1008),error=>error.message===message);}finally{clearTimeout(timer);}
});
test('unrelated 1011 errors retain their generic message',async()=>{
  const {channel,socket}=await open();const waiting=channel.packet(1008);socket.onclose({code:1011});
  await assert.rejects(waiting,/GATE: kết nối đã đóng \(1011\)/);
});
test('ordinary in-game system errors remain available to their action owner',async()=>{
  const {channel,socket}=await open();
  socket.receive(encodeFrame(1501,new Writer().u32(250).i32(3997).u16(1).string('Không đủ Xu.').finish()));
  assert.equal(channel.failure,undefined);assert.equal(channel.history.at(-1).requestId,250);socket.close();
});
