// Classic, dependency-free watchdog: module download/parse failures must not
// leave an animated splash covering the only available recovery controls.
(function () {
  'use strict';
  if(window.bbBoot)return;
  var done=false,failed=false,timer;
  function splash(){return document.getElementById('m8-boot-splash');}
  function fail(error){
    if(done||failed)return;
    failed=true;window.clearTimeout(timer);
    var host=splash();
    if(!host){host=document.createElement('div');host.id='m8-boot-splash';document.body.append(host);}
    var pill=host.querySelector('.m8-boot-pill');if(pill)pill.textContent='CHƯA TẢI ĐƯỢC GAME';
    var bar=host.querySelector('.m8-boot-bar-wrap');if(bar)bar.remove();
    var box=document.createElement('div');box.setAttribute('data-bb-boot-error','');box.setAttribute('role','alert');
    box.style.cssText='position:relative;z-index:3;width:min(520px,90vw);padding:20px;border:1px solid #ffd57a;border-radius:14px;background:#54251ff2;color:#fff4d7;font:15px/1.5 Arial,sans-serif;text-align:center;box-sizing:border-box';
    var text=document.createElement('p');text.textContent='Giao diện chưa tải xong. Bạn có thể tải lại để thử kết nối lại.';
    var retry=document.createElement('button');retry.type='button';retry.textContent='Tải lại game';
    retry.style.cssText='padding:10px 24px;border:0;border-radius:9px;background:#ffd36c;color:#54251f;font-weight:bold;cursor:pointer';
    retry.addEventListener('click',function(){window.location.reload();});
    var detail=document.createElement('details'),summary=document.createElement('summary'),reason=document.createElement('p');
    summary.textContent='Chi tiết lỗi';
    reason.textContent=String(error&&error.message||error||'Không nhận được phản hồi khi tải giao diện.').slice(0,500);
    reason.style.cssText='overflow-wrap:anywhere;user-select:text';detail.append(summary,reason);box.append(text,retry,detail);host.append(box);
  }
  function complete(){done=true;window.clearTimeout(timer);var host=splash();if(host)host.remove();}
  window.bbBoot=Object.freeze({fail:fail,complete:complete});
  window.addEventListener('error',function(event){
    if(!splash())return;
    if(event.error)fail(event.error);
    else if(event.target&&event.target.id==='bb-app-script')fail('Không tải được chương trình game. Hãy tải lại trang.');
  },true);
  window.addEventListener('unhandledrejection',function(event){if(splash())fail(event.reason);});
  timer=window.setTimeout(function(){if(splash())fail('Việc tải giao diện chưa hoàn tất sau 60 giây.');},60000);
}());
