// ActivityTemplate nHour and nDayWeek fields, plus DailyBattleSettleTemplate.
import {EVENT_SOURCE_CONSTANTS} from './m834_event_constants.js';

const schedule = new Map([
 [4, {dayMask:127, startMinute:600, duration:60, level:1}],
 [3, {dayMask:127, startMinute:780, duration:60, level:3}],
 [6, {dayMask:127, startMinute:900, duration:60, level:1}],
 [5, {dayMask:127, startMinute:1140, duration:60, level:3}],
 [2, {dayMask:65, startMinute:1140, duration:60, level:5}],
 [1, {dayMask:127, startMinute:1200, duration:62, level:5}],
 [7, {dayMask:127, startMinute:1260, duration:60, level:1}],
 [401, {dayMask:84, startMinute:1020, duration:60, level:8}],
 [402, {dayMask:84, startMinute:720, duration:60, level:8}],
 [403, {dayMask:42, startMinute:720, duration:60, level:8}],
 [404, {dayMask:42, startMinute:1020, duration:60, level:8}],
]);
const weekdays = ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const vnOffset = 7 * 3600;
const daySeconds = 86400;

function timeLabel(minutes){
 const hour = Math.floor(minutes/60)%24;
 return String(hour).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
export function sourceCompetition(id,serverSeconds=null){
 const rule=schedule.get(id);
 if(!rule)return null;
 const days=rule.dayMask===127?'Hằng ngày':weekdays.filter((_,i)=>rule.dayMask&(1<<i)).join(', ');
 const clock=timeLabel(rule.startMinute)+'–'+timeLabel(rule.startMinute+rule.duration);
 const text=days+' · '+clock;
 if(!Number.isFinite(serverSeconds))return {...rule,text};
 const local=serverSeconds+vnOffset, midnight=Math.floor(local/daySeconds)*daySeconds;
 let inWindow=false,next=null;
 for(let offset=-1;offset<=7;offset++){
  const day=midnight+offset*daySeconds;
  const weekday=new Date(day*1000).getUTCDay();
  if(!(rule.dayMask&(1<<weekday)))continue;
  const start=day+rule.startMinute*60;
  if(local>=start&&local<start+rule.duration*60)inWindow=true;
  if(local<start&&next===null)next={weekday:weekdays[weekday],time:timeLabel(rule.startMinute)};
 }
 return {...rule,text,inWindow,next};
}

const dailyPrizes = new Map([
 [3, [[1000,186,[[3000051,40],[3000001,40]]], [900,177,[[3000051,30],[3000001,30]]], [800,168,[[3000051,20],[3000001,20]]]]],
 [1, [[1000,308,[[3000051,20],[3000001,20]]], [900,270,[[3000051,15],[3000001,15]]], [800,231,[[3000051,10],[3000001,10]]]]],
]);
export function sourceCompetitionPrizes(type){return dailyPrizes.get(type)||null;}

export const teamPveLimit=3; // LimitTemplate 282 resets at 00:00.
export const teamPveAwards=Object.freeze([
 {clear:1,silver:2500,exp:497,itemId:3000001,quantity:50},
 {clear:2,silver:2000,exp:385,itemId:3000001,quantity:45},
 {clear:3,silver:1500,exp:274,itemId:3000001,quantity:40},
]);


// RuleDescriptionTemplate 1, 2, 5, 11 and the original activity controllers.
const guides = new Map([
 [1, {facts:['Đấu đội dùng BXH đội: được thách đấu đội xếp trên trong phạm vi 10 hạng; thắng thì hai đội đổi hạng, thua giữ nguyên. Bảng tổng kết có quà tăng thêm cho ba trận đầu.'],
      missing:'Đã có bản thử nghiệm: đăng ký đội, xác nhận thách đấu, đổi hạng và quà qua Hòm thư. Quy mô, bản đồ, chốt tuần và người nhận quà dùng cấu hình riêng công bố trong bảng thi đấu.'}],
 [2, {facts:['Siêu giải đấu có khung giờ cuối tuần và quy định cấp tham gia riêng.'],
      missing:'Bản thử nghiệm dùng 4 đội, bán kết/chung kết và quà riêng được công bố. Source gửi thể thức/quà từ máy chủ nên chưa khẳng định là luật giải thương mại gốc.'}],
 [3, {facts:['Thứ hạng cá nhân tính theo điểm. Phá vật cản hoặc đánh NPC trung lập có thể làm rơi thẻ điểm.',
      'Nhặt thẻ để cộng điểm. Hạ người xếp trên mình cũng được cộng điểm.'],
      missing:'Đã có bản thử nghiệm trên bản đồ Nông trường 80: ghép 2–8 người thật, điểm cá nhân, NPC/thẻ và thư thưởng. Tỷ lệ rơi, điểm hạ hạng cao, Ruby/sắt và lịch xuất hiện NPC dùng cấu hình riêng; chưa xác minh sóng NPC, bản đồ Giáng sinh 81 timeline bướm và NPC 2406 (ngoại hình rỗng).'}],
 [4, {facts:['Loại sự kiện gốc là tăng thưởng rơi trong PvP. Bảng hoạt động liệt kê các bản đồ áp dụng.'],
      missing:'Bản thử nghiệm dùng gói vật liệu cơ sở và giới hạn riêng, ghi rõ trong bảng Tăng rơi PvP; vẫn chưa có bảng rơi PK gốc và ý nghĩa tham số sau từng mã bản đồ.'}],
 [28, {permanentTanks:5, facts:['Hỏa lực chia hai phe. Đồng đội phải chọn tank khác nhau.',
       'Buff 10400234–37: HP tăng 50%, tốc bắn tăng 50%, hồi chiêu giảm 80%, khống chế giảm 50%. Mô tả Skill 1040024 cũ ghi khác buff.'],
       missing:'Map, hồi sinh 1 giây, quà và giới hạn trận đang dùng cấu hình riêng; xem bảng Hỏa lực.'}],
 [32, {facts:['Mỗi tuần máy chủ chọn 8 tank có thể xuất chiến. Đồng đội được dùng cùng tank.',
       'Kỹ năng Q bắn bóng lửa đẩy lùi mục tiêu. Tank càng ít máu thì đẩy càng xa. Nhặt đạo cụ để đổi bóng lửa hoặc kỹ năng phím Cách.',
       'Buff Bóng lửa tăng HP 200%. Q thường có hồi chiêu 8 giây, tầm 528; mô tả/Effect ghi sát thương 5% HP tối đa. Dung nham mô tả 15% HP tối đa/giây và chậm 50%; Q vẫn dùng được.'],
       missing:'Bản thử nghiệm đã có 8 tank mỗi tuần, Q/6 Space nhặt được, dung nham và thư thưởng. Chưa có bản đồ gốc 130: công khai dùng map 34 với 4 vùng dung nham riêng. Cách chọn có trọng số, lực đẩy, một số hệ số Space, rơi đạo cụ và thưởng dùng cấu hình riêng; thiếu ảnh Q lớn/mạnh, tạm dùng ảnh Q thường.'}],
 [7, {facts:['Quà quay lại gồm mốc nhận thưởng và hai nhóm nhiệm vụ đăng nhập, thắng trận hằng ngày.'],
      missing:'Bảng hiện có thiếu các dòng thưởng tương ứng và ngưỡng vắng mặt.'}],
 [16, {facts:['Máy chủ thông báo từng đợt phát. Giờ phát phụ thuộc giờ bắt đầu và chu kỳ của đợt.'],
       missing:'Chưa có chu kỳ, lịch từng đợt và quà đi kèm.'}],
 [35, {facts:['Mỗi người mua tối đa 20 phần/ngày. Mỗi phần có một quà bảo đảm.',
       'Khi đủ số phần, hệ thống mở thưởng và gửi quà qua Hòm thư. Nếu hết giờ khi chưa đủ phần, vẫn có lượt mở thưởng và có thể không có người trúng.',
       `Bảng công thức ghi giá mỗi phần là ${EVENT_SOURCE_CONSTANTS.cloud.price}. Loại tiền thanh toán chưa được xác minh.`,
       `Quà bảo đảm tham chiếu gói ${EVENT_SOURCE_CONSTANTS.cloud.packageId}. Các hộp liên quan: Triệu Vân, Lữ Bố, Gia Cát, Chu Du.`],
       missing:'Còn thiếu loại tiền, số phần mỗi đợt, cấu hình giới hạn theo kỳ, cách chọn quà bảo đảm và chọn người trúng.'}],
 [36, {facts:['Quỹ này trả 20 Xu Khóa ngày đầu, sau đó 10 Xu Khóa/ngày trong ngày 2 đến ngày 7.',
       `Bảng công thức ghi giá quỹ ${EVENT_SOURCE_CONSTANTS.finance.price}, yêu cầu từ cấp ${EVENT_SOURCE_CONSTANTS.finance.minimumLevel}. Loại tiền thanh toán chưa được xác minh.`,
       'Quà đến hạn được tính theo ngày lịch từ ngày bắt đầu quỹ. Có thể còn quà ngày trước chưa nhận.'],
       missing:'Còn thiếu kỳ mở, loại tiền thanh toán và cách máy chủ xác nhận mua quỹ, bắt đầu kỳ nhận quà.'}],
 [42, {facts:['Giờ trao thưởng toàn máy chủ được gửi từ máy chủ trong trạng thái sự kiện.'],
       missing:'Chưa có giờ trao thưởng, điều kiện đủ lượt và bảng quà.'}],
 [135, {facts:['Nhiệm vụ đăng nhập của vòng quay tham chiếu vé 2600054. Vé này dẫn đến 12 ô của RouletteTemplate loại 14.',
        'Bảng dưới giữ nguyên trọng số nguồn. Ô đầu có thêm điều kiện lượt quay chưa được xác minh.'],
        missing:'Vé còn ghi hạn sử dụng cũ. Chưa xác minh giá vé, điều kiện mở vòng và cách áp dụng điều kiện lượt quay.'}],
]);
export function sourceEventGuide(row){
 return guides.get(Number(row?.nType))||null;
}
export function sourceEventMinimumLevel(row){
 return Number(row?.nType)===36?EVENT_SOURCE_CONSTANTS.finance.minimumLevel:
  sourceCompetition(row?.nId)?.level||Number(row?.nLevel)||1;
}
export function permanentTankCount(tanks){
 if(!Array.isArray(tanks))return null;
 return new Set(tanks.filter(tank=>tank?.containerType===0&&Number.isInteger(tank.tankId)&&tank.tankId>0)
  .map(tank=>tank.tankId)).size;
}


// Quest 27010 -> ticket 2600054 -> RouletteTemplate type 14.
export const luckyRoulettePreview=Object.freeze([
 {id:146,itemId:2000059,name:'Thủy Tinh',quantity:1,weight:1000,requiredUses:10},
 {id:147,itemId:3000148,name:'Tinh thể Mặt Trời',quantity:1,weight:1400000},
 {id:148,itemId:3800002,name:'Tinh Thể Siêu Năng II',quantity:2,weight:1400000},
 {id:149,itemId:2004215,name:'Trứng Phượng Hoàng Lửa',quantity:1,weight:750000},
 {id:150,itemId:3000151,name:'Phiếu skin tank',quantity:5,weight:700000},
 {id:151,itemId:2002042,name:'Gói 188 Xu Khóa',quantity:1,weight:500000},
 {id:152,itemId:2003017,name:'Heo đất',quantity:5,weight:1496000},
 {id:153,itemId:2003022,name:'Túi Hồng Ngọc',quantity:1,weight:1200000},
 {id:154,itemId:4400001,name:'Lõi Vạn Năng I',quantity:1,weight:1300000},
 {id:155,itemId:2002063,name:'Gói 8.888 Xu Khóa',quantity:1,weight:3000},
 {id:156,itemId:3900002,name:'Dung dịch tăng tỷ lệ No.2',quantity:1,weight:750000},
 {id:157,itemId:2003079,name:'Trứng Thủy Tinh',quantity:1,weight:500000},
]);

// A source condition passing is not an announcement that the server supports
// the event. Keep these checks separate from activityAvailability/routes.
export function sourceEventChecklist(row,{phase,level,tanks,serverSeconds}={}){
 if(!sourceEventGuide(row))return [];
 const checks=[];
 const add=(id,label,state)=>checks.push({id,label,state});
 add('lobby','Về sảnh để tham gia',phase===undefined?'unknown':phase==='lobby'?'pass':'fail');
 const minimum=sourceEventMinimumLevel(row);
 add('level',`Cấp nhân vật từ ${minimum}`,Number.isInteger(level)&&level>0?(level>=minimum?'pass':'fail'):'unknown');
 const rule=sourceCompetition(row.nId,serverSeconds);
 if(rule)add('schedule','Lịch thi đấu: '+rule.text+' (giờ Việt Nam)',
  typeof rule.inWindow==='boolean'?(rule.inWindow?'pass':'fail'):'unknown');
 if(row.nType===28){
  const owned=permanentTankCount(tanks);
  add('tanks',`Có ít nhất 5 tank vĩnh viễn${owned===null?'':` · Hiện có ${owned}`}`,
   owned===null?'unknown':owned>=5?'pass':'fail');
  add('team-selection','Đồng đội chọn tank khác nhau','unknown');
 }
 if(row.nType===32)add('weekly-tanks','Danh sách 8 tank được chọn trong tuần','unknown');
 if(row.nType===7)add('returning-player','Đủ thời gian vắng mặt để nhận quà quay lại','unknown');
 if(row.nType===35){
  add('campaign-quantity','Tổng số phần và cấu hình giới hạn của kỳ mua chung','unknown');
  add('payment-currency','Loại tiền thanh toán đã được xác minh','unknown');
 }
 if(row.nType===36){
  add('fund-period','Kỳ mở quỹ và ngày bắt đầu nhận thưởng','unknown');
  add('payment-currency','Loại tiền thanh toán đã được xác minh','unknown');
 }
 if(row.nType===135){
  const start=Date.parse('2025-01-01T00:00:00+07:00')/1000;
  const end=Date.parse('2030-12-31T23:59:59+07:00')/1000;
  const clock=Number.isFinite(serverSeconds);
  add('login-period','Kỳ nhiệm vụ đăng nhập: 01/01/2025–31/12/2030',
   clock?(serverSeconds>=start&&serverSeconds<=end?'pass':'fail'):'unknown');
  add('ticket-validity','Vé quay có hạn cũ 24/10/2016; chưa có hạn thay thế được xác minh','unknown');
 }
 add('server-rules','Luật xử lý và phần thưởng trên máy chủ đã đủ dữ liệu','unknown');
 return checks;
}

export const financeFundPreview=Object.freeze(Array.from({length:7},(_,index)=>
 Object.freeze({day:index+1,gift:index===0?20:10})));
