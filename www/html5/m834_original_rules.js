// ActivityTemplate nHour and nDayWeek fields, plus DailyBattleSettleTemplate.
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
