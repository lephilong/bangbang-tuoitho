const sfxPickTank = new Audio('music/nhac_pick_tank.mp3');
sfxPickTank.loop = true;
const sfxChangeTank = new Audio('music/nhac_doi_tank.mp3');
sfxChangeTank.loop = true;
const bgmPvPGame = new Audio('music/nhactrongtran.mp3');
bgmPvPGame.loop = true;
let pvpMusicUnlocked = false;
document.addEventListener('click', function unlockAudio() {
    if (!pvpMusicUnlocked) {
        bgmPvPGame.play().then(() => {
            bgmPvPGame.pause();
            bgmPvPGame.currentTime = 0;
            pvpMusicUnlocked = true;
            document.removeEventListener('click', unlockAudio);
        }).catch(e => { });
    }
});

// Hiển thị khung PvP
function openPvPPanel() {
    document.getElementById('lobby-screen').style.display = 'none';
    document.getElementById('pvp-panel').style.display = 'flex';
    document.getElementById('settings-btn').style.display = 'none';
    if (typeof socket !== 'undefined') {
        socket.emit('getRooms'); // Xin server danh sách phòng mới nhất
    }
    let counter = document.getElementById('online-counter');
    if (counter) counter.style.display = 'block';
}

function closePvPPanel() {
    document.getElementById('pvp-panel').style.display = 'none';
    document.getElementById('lobby-screen').style.display = 'flex';
}

function createRoom() {
    let pName = (typeof playerName !== 'undefined' && playerName) ? playerName : "Khách";
    let autoRoomName = "Phòng của " + pName;

    if (typeof socket !== 'undefined') {
        // ĐÓNG GÓI CẢ TÊN PHÒNG LẪN TÊN CHỦ PHÒNG ĐỂ GỬI LÊN SERVER
        socket.emit('createTeamRoom', {
            roomName: autoRoomName,
            hostName: pName
        });

        // Tắt Sảnh, Mở Cửa sổ Phòng Đội
        document.getElementById('pvp-panel').style.display = 'none';
        document.getElementById('team-room-panel').style.display = 'flex';
        document.getElementById('current-room-name').innerText = autoRoomName;

        // Báo chat hệ thống
        let chatBox = document.getElementById('room-chat-box');
        if (chatBox) chatBox.innerHTML = `<div><strong style="color: #f1c40f;">HỆ THỐNG:</strong> Đội đã được tạo thành công!</div>`;
    }
}

// --- Hàm đóng phòng đội ---
function closeTeamRoom() {
    if (typeof socket !== 'undefined') {
        socket.emit('leaveTeamRoom'); // Gửi lệnh báo server là ta rời đội
        document.getElementById('team-room-panel').style.display = 'none';
        document.getElementById('pvp-panel').style.display = 'flex'; // Mở lại sảnh pvp
        socket.emit('getRooms'); // Xin lại danh sách sảnh
    }
}

// --- Hàm Bắt Đầu Game (Chỉ dành cho chủ phòng) ---
// --- Sửa hàm Bắt Đầu Game ---
function startGamePvP() {
    let startBtn = document.getElementById('start-game-btn');
    if (startBtn.classList.contains('disabled')) return;

    if (typeof socket !== 'undefined') {
        socket.emit('hostStartGame'); // Yêu cầu Server vứt cả phòng vào Champ Select
    }
}

// --- THÊM LOGIC GIAO DIỆN CHỌN TANK ---
let myDraftLocked = false;
let myHoveredTank = 'anh_zoro.png';
let myTeamSide = 'blue';

if (typeof socket !== 'undefined') {
    socket.on('draftStarted', (roomData) => {
        document.getElementById('team-room-panel').style.display = 'none';
        document.getElementById('champ-select-panel').style.display = 'flex';

        // Xác định mình phe nào
        let inBlue = roomData.blueTeam.find(p => p && p.id === socket.id);
        myTeamSide = inBlue ? 'blue' : 'red';

        renderDraftScreen(roomData);

        if (typeof bgmLobby !== 'undefined') bgmLobby.pause();
        sfxPickTank.currentTime = 0;
        sfxPickTank.play().catch(e => console.log("Cần tương tác: ", e));
    });

    socket.on('updateDraftSlots', (roomData) => {
        renderDraftScreen(roomData);
    });
}

function hoverDraftTank(tankId, imgName) {
    if (myDraftLocked) return; // Khóa rồi không cho chọn lại

    // Xóa viền sáng cũ, bôi viền sáng mới
    document.querySelectorAll('.cs-tank-item').forEach(el => el.classList.remove('selected'));
    document.getElementById('cs-tank-' + tankId).classList.add('selected');

    myHoveredTank = imgName;
    selectedTankID = tankId;
    socket.emit('hoverDraftTank', { tankId: tankId, tankImg: imgName });
}

function lockDraftTank() {
    if (myDraftLocked) return;
    myDraftLocked = true;
    document.getElementById('btn-lock-tank').classList.add('locked');
    document.getElementById('btn-lock-tank').querySelector('span').innerText = "ĐÃ KHÓA";
    socket.emit('lockDraftTank');
}

// Hàm vẽ Thẻ bài của 2 đội 
// --- BỘ TỪ ĐIỂN DỊCH ID SANG TÊN TƯỚNG ---
const tankNameMap = {
    'zoro': 'Zoro', 'ichigo': 'Ichigo', 'lubu': 'Lữ Bố',
    'quancong': 'Quan Công', 'trieuvan': 'Triệu Vân',
    'phuonghoang': 'Phượng Hoàng', 'thachsanh': 'Thạch Sanh',
    'pikachu': 'Pikachu', 'kyuubi': 'Naruto', 'gundam': 'Gundam'
};

// === CẬP NHẬT HÀM VẼ GIAO DIỆN CHỌN TANK ===
function renderDraftScreen(roomData) {
    const ourContainer = document.getElementById('cs-our-team');
    const enemyContainer = document.getElementById('cs-enemy-team');
    ourContainer.innerHTML = ""; enemyContainer.innerHTML = "";

    ourContainer.classList.add('blue-team');
    enemyContainer.classList.add('red-team');

    let ourTeamArray = myTeamSide === 'blue' ? roomData.blueTeam : roomData.redTeam;
    let enemyTeamArray = myTeamSide === 'blue' ? roomData.redTeam : roomData.blueTeam;

    // --- VẼ 5 Ô ĐỘI TA (Top -> Bottom) ---
    for (let i = 0; i < 5; i++) {
        let p = ourTeamArray[i];
        let slotHTML = "";

        if (p) {
            let img = p.draftTankImg || p.tankImg || p.tank || 'anh_zoro.png';// Ảnh mặc định nếu chưa bấm
            let tName = p.draftTankId ? tankNameMap[p.draftTankId] : "Đang chọn...";

            slotHTML = `
                <div class="cs-player-slot occupied">
                    <img src="music/${img}" alt="Tank">
                    <div class="cs-player-info">
                        <div class="cs-draft-tank-name">${tName}</div>
                        <div class="cs-player-name">${p.name}</div>
                    </div>
                    <div class="cs-locked-overlay" style="display: ${p.draftLocked ? 'flex' : 'none'}">ĐÃ CHỐT</div>
                </div>
            `;
        } else {
            slotHTML = `<div class="cs-player-slot empty"><div style="color: rgba(255,255,255,0.1); font-weight: bold; font-size: 20px;">---</div></div>`;
        }
        ourContainer.innerHTML += slotHTML;
    }

    // --- VẼ 5 Ô ĐỘI ĐỊCH (Top -> Bottom) ---
    for (let i = 0; i < 5; i++) {
        let p = enemyTeamArray[i];
        let slotHTML = "";

        if (p) {
            // HIỂN THỊ TANK ĐỊCH KỂ CẢ KHI CHƯA KHÓA
            let img = p.draftTankImg || p.tankImg || p.tank || 'anh_zoro.png';
            let tName = p.draftLocked ? (tankNameMap[p.draftTankId] || "???") : "Đang chọn...";

            // Nếu chưa chốt thì làm mờ đi 1 xíu, chốt rồi thì hiện rõ ràng
            let obfuscationStyle = p.draftLocked ? 'none' : 'opacity(0.5) grayscale(50%)';

            slotHTML = `
                <div class="cs-player-slot occupied">
                    <img src="music/${img}" style="filter: ${obfuscationStyle}; transition: 0.3s;">
                    <div class="cs-player-info">
                        <div class="cs-draft-tank-name">${tName}</div>
                        <div class="cs-player-name">${p.name}</div>
                    </div>
                </div>
            `;
        } else {
            slotHTML = `<div class="cs-player-slot empty"><div style="color: rgba(255,255,255,0.1); font-weight: bold; font-size: 20px;">---</div></div>`;
        }
        enemyContainer.innerHTML += slotHTML;
    }
}

function sendChat() {
    let input = document.getElementById('chat-input');
    let msg = input.value.trim();
    if (msg !== "") {
        let name = (typeof playerName !== 'undefined' && playerName) ? playerName : "Khách";
        socket.emit('sendChat', { playerName: name, msg: msg });
        input.value = "";

        setTimeout(() => input.focus(), 10);
    }
}


function sendDraftChat() {
    let input = document.getElementById('cs-draft-chat-input');
    if (!input || input.value.trim() === "") return;

    socket.emit('sendDraftChat', { msg: input.value.trim() });
    input.value = "";

    setTimeout(() => input.focus(), 10);
}

// --- Hàm Gửi chat trong phòng (Dành riêng cho Đội) ---
function sendRoomChat() {
    let input = document.getElementById('room-chat-input');
    let msg = input.value.trim();
    if (msg !== "" && typeof socket !== 'undefined') {
        let name = (typeof playerName !== 'undefined' && playerName) ? playerName : "Thành viên";
        socket.emit('sendRoomChat', { playerName: name, msg: msg });
        input.value = "";

        setTimeout(() => input.focus(), 10);
    }
}

socket.on('newDraftChatMessage', (data) => {
    let chatBox = document.getElementById('cs-draft-chat-box');
    if (!chatBox) return;
    let div = document.createElement('div');
    div.innerHTML = `<strong style="color: #00ffff;">${data.sender}:</strong> <span>${data.text}</span>`;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
});

function joinRoom(roomId) {
    let pName = (typeof playerName !== 'undefined' && playerName) ? playerName : "Khách";
    if (typeof socket !== 'undefined') {
        socket.emit('joinTeamRoom', { roomId: roomId, playerName: pName });
    }
}

// 2. LẮNG NGHE LỆNH THÀNH CÔNG TỪ SERVER ĐỂ MỞ BẢNG PHÒNG
if (typeof socket !== 'undefined') {
    socket.on('joinRoomSuccess', (data) => {
        document.getElementById('pvp-panel').style.display = 'none';
        document.getElementById('team-room-panel').style.display = 'flex';
        document.getElementById('current-room-name').innerText = data.roomName;

        let chatBox = document.getElementById('room-chat-box');
        if (chatBox) chatBox.innerHTML = `<div><strong style="color: #f1c40f;">HỆ THỐNG:</strong> Đã vào phòng thành công!</div>`;
    });

    socket.on('roomError', (msg) => { alert(msg); });
}

// pvp.js - CHỈ ĐƯỢC CÓ 1 LẦN socket.on('updateRoomList')
socket.on('updateRoomList', (rooms) => {
    const listContainer = document.getElementById('room-list');
    if (!listContainer) return;

    listContainer.innerHTML = ""; // Xóa sạch để vẽ lại

    Object.values(rooms).forEach(room => {
        const isPlaying = (room.status === 'playing');
        const isFull = (room.players.length >= 10);

        let statusColor = "#fff";
        let statusText = `(${room.players.length}/10 người)`;
        let actionBtn = "";

        if (isPlaying) {
            statusColor = "#e67e22"; // Màu cam cho phòng đang trận
            statusText += " - ĐANG CHIẾN";
            actionBtn = `<div style="color: #e67e22; font-weight: bold; padding: 10px;">ĐANG TRẬN</div>`;
        } else if (isFull) {
            statusColor = "#2ecc71"; // Màu xanh lá cho phòng đầy
            statusText += " - ĐÃ ĐỦ";
            actionBtn = `<div style="color: #2ecc71; font-weight: bold; padding: 10px;">ĐẦY PHÒNG</div>`;
        } else {
            // Phòng bình thường có thể vào
            actionBtn = `
                <button class="pill-btn" onclick="joinRoom('${room.id}')">
                    <span>VÀO CHƠI</span>
                </button>`;
        }

        listContainer.innerHTML += `
            <div class="room-item ${isPlaying ? 'room-playing' : ''}">
                <div>
                    <strong style="color: ${statusColor};">${room.name}</strong> 
                    <br>
                    <span style="color: #bdc3c7; font-size: 13px;">${statusText}</span>
                </div>
                ${actionBtn}
            </div>`;
    });
});

// 4. TRUYỀN THÊM BIẾN TEAM VÀ INDEX VÀO HÀM RENDER ĐỂ BIẾT Ô NÀO VỚI Ô NÀO
if (typeof socket !== 'undefined') {
    // pvp.js - CẬP NHẬT GIAO DIỆN PHÒNG CHỜ (CHỈ DÙNG 1 LẦN DUY NHẤT)
    socket.on('updateTeamSlots', (roomData) => {
        if (!roomData) return;
        const blueContainer = document.getElementById('blue-slots');
        const redContainer = document.getElementById('red-slots');
        if (!blueContainer || !redContainer) return;

        blueContainer.innerHTML = "";
        redContainer.innerHTML = "";

        // Xem mình có phải chủ phòng không?
        const isHost = (socket.id === roomData.host);

        // Render 10 slot
        roomData.blueTeam.forEach((player, index) => renderPlayerSlot(blueContainer, player, 'blue', index, isHost));
        roomData.redTeam.forEach((player, index) => renderPlayerSlot(redContainer, player, 'red', index, isHost));

        // --- XỬ LÝ NÚT BẮT ĐẦU / SẴN SÀNG ---
        const actionBtn = document.getElementById('start-game-btn');
        if (!actionBtn) return;
        const btnText = actionBtn.querySelector('span');

        if (isHost) {
            // NẾU LÀ CHỦ PHÒNG
            btnText.innerText = "BẮT ĐẦU";
            actionBtn.style.background = "linear-gradient(180deg, #b352c7, #6a1b9a, #d35400)";
            actionBtn.onclick = startGamePvP;

            let blueCount = 0;
            let redCount = 0;
            let allReady = true;

            // Đếm đội Xanh
            roomData.blueTeam.forEach(p => {
                if (p) {
                    blueCount++;
                    if (!p.ready && p.id !== socket.id) allReady = false;
                }
            });

            // Đếm đội Đỏ
            roomData.redTeam.forEach(p => {
                if (p) {
                    redCount++;
                    if (!p.ready && p.id !== socket.id) allReady = false;
                }
            });

            // 🔥 ĐIỀU KIỆN MỚI CHUẨN ESPORTS (Xanh = Đỏ, >0, Đã SS)
            if (blueCount === redCount && blueCount > 0 && allReady) {
                actionBtn.classList.remove('disabled');
            } else {
                actionBtn.classList.add('disabled');
            }

        } else {
            // NẾU LÀ NGƯỜI CHƠI BÌNH THƯỜNG
            let me = [...roomData.blueTeam, ...roomData.redTeam].find(p => p && p.id === socket.id);
            if (me) {
                btnText.innerText = me.ready ? "HỦY SẴN SÀNG" : "SẴN SÀNG";
                if (me.ready) actionBtn.style.background = "linear-gradient(180deg, #e74c3c, #c0392b, #922b21)";
                else actionBtn.style.background = "linear-gradient(180deg, #2ecc71, #27ae60, #1e8449)";
            }
            actionBtn.classList.remove('disabled');
            actionBtn.onclick = toggleReady;
        }
    });

    // 2. BỊ KÍCH KHỎI PHÒNG
    socket.on('kickedOut', () => {
        alert("Sếp đã bị chủ phòng kích cổ ra ngoài!");
        document.getElementById('team-room-panel').style.display = 'none';
        document.getElementById('pvp-panel').style.display = 'flex';
    });

    // 3. TIN NHẮN CHAT TRONG PHÒNG TEAM (ĐÃ FIX)
    socket.on('newRoomChatMessage', (data) => {
        let chatBox = document.getElementById('room-chat-box');
        if (!chatBox) return;

        let senderColor = data.sender === 'HỆ THỐNG' ? '#f1c40f' : '#ecf0f1';

        // Dùng appendChild thay vì innerHTML += để DOM không bị giật/reset
        let msgDiv = document.createElement('div');
        msgDiv.innerHTML = `<strong style="color: ${senderColor};">${data.sender}:</strong> <span style="color: #fff;">${data.text}</span>`;

        chatBox.appendChild(msgDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    });

    // 4. TIN NHẮN CHAT TỔNG (Ngoài sảnh) (ĐÃ FIX)
    socket.on('newChatMessage', (data) => {
        let chatBox = document.getElementById('chat-box');
        if (!chatBox) return;

        let senderColor = data.sender === 'HỆ THỐNG' ? '#f1c40f' : '#3498db';

        let msgDiv = document.createElement('div');
        msgDiv.innerHTML = `<strong style="color: ${senderColor};">${data.sender}:</strong> <span style="color: #ecf0f1;">${data.text}</span>`;

        chatBox.appendChild(msgDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    });
}

document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
        // Nếu người chơi đang nháy chuột ở ô Chat Phòng Đội
        if (document.activeElement.id === 'room-chat-input') {
            e.preventDefault(); // Ngăn chặn web tự tải lại trang (reload)
            sendRoomChat();
        }
        // Nếu đang ở ô Chat Sảnh PvP
        else if (document.activeElement.id === 'chat-input') {
            e.preventDefault();
            sendChat();
        }
        // Nếu đang ở ô Chat Chọn Tướng
        else if (document.activeElement.id === 'cs-draft-chat-input') {
            e.preventDefault();
            sendDraftChat();
        }
    }
});

if (typeof socket !== 'undefined') {
    // 🔥 TẠO KHUNG VÀ CẬP NHẬT SỐ NGƯỜI ONLINE
    socket.on('updateOnlineCount', (count) => {
        let counter = document.getElementById('online-counter');
        if (!counter) {
            counter = document.createElement('div');
            counter.id = 'online-counter';
            counter.style.position = 'fixed';
            counter.style.top = '15px';
            counter.style.left = '20px'; // Nằm gọn gàng ở góc trái trên cùng
            counter.style.background = 'rgba(10, 10, 15, 0.8)';
            counter.style.color = '#2ecc71';
            counter.style.padding = '8px 15px';
            counter.style.borderRadius = '20px';
            counter.style.fontWeight = 'bold';
            counter.style.fontSize = '15px';
            counter.style.zIndex = '9999';
            counter.style.border = '2px solid #27ae60';
            counter.style.boxShadow = '0 0 10px rgba(46, 204, 113, 0.5)';
            document.body.appendChild(counter);
        }
        counter.innerText = `🟢 Đang Online: ${count}`;
    });
    // 1. Nhận thời gian đếm ngược 30s
    socket.on('draftTimerTick', (time) => {
        let el = document.getElementById('cs-timer-text');
        if (el) el.innerText = `HÃY CHỌN TANK XUẤT CHIẾN! (${time}s)`;
    });
    // --- THÊM ĐOẠN NÀY ĐỂ LƯU LẠI TỌA ĐỘ TRƯỚC KHI CHẠY MÀN HÌNH LOADING ---
    socket.on('draftEnded', (data) => {
        window.matchPlayersData = data.players;
    });

    // 2. Nhận tín hiệu VÀO MÀN LOAD TRẬN
    socket.on('startLoadingMatch', (roomData) => {
        document.getElementById('champ-select-panel').style.display = 'none';
        document.getElementById('loading-match-panel').style.display = 'flex';

        // Vẽ 5 Lục Giác ĐỘI XANH
        let blueHTML = "";
        roomData.blueTeam.forEach((p, i) => {
            if (p) {
                blueHTML += `
                    <div class="hex-wrapper blue-team-hex b-pos-${i}">
                        <div class="hex-inner">
                            <img src="music/${p.draftTankImg}" style="width:75px; height:65px; object-fit:contain; margin-top:5px;">
                            <div style="color:white; font-size:12px; font-weight:bold; margin-top:5px; background: rgba(0,0,0,0.5); padding: 0 5px; border-radius:3px;">${p.name}</div>
                            <div class="load-pct" style="color:#00ffff; font-size:14px; font-weight:bold; margin-top:2px;">0%</div>
                        </div>
                    </div>`;
            }
        });
        document.getElementById('vs-blue-team').innerHTML = blueHTML;

        // Vẽ 5 Lục Giác ĐỘI ĐỎ
        let redHTML = "";
        roomData.redTeam.forEach((p, i) => {
            if (p) {
                redHTML += `
                    <div class="hex-wrapper red-team-hex r-pos-${i}">
                        <div class="hex-inner">
                            <img src="music/${p.draftTankImg}" style="width:75px; height:65px; object-fit:contain; margin-top:5px;">
                            <div style="color:white; font-size:12px; font-weight:bold; margin-top:5px; background: rgba(0,0,0,0.5); padding: 0 5px; border-radius:3px;">${p.name}</div>
                            <div class="load-pct" style="color:#f1c40f; font-size:14px; font-weight:bold; margin-top:2px;">0%</div>
                        </div>
                    </div>`;
            }
        });
        document.getElementById('vs-red-team').innerHTML = redHTML;

        // 3. HIỆU ỨNG CHẠY THANH LOADING FAKE
        let progress = 0;
        let bar = document.getElementById('vs-progress-fill');
        let txt = document.getElementById('vs-progress-text');

        let loadInterval = setInterval(() => {
            progress += Math.floor(Math.random() * 15) + 5; // Nhảy ngẫu nhiên 5-20%
            if (progress >= 100) progress = 100;

            bar.style.width = progress + '%';
            txt.innerText = `Đang đồng bộ dữ liệu chiến trường... ${progress}%`;

            // Cho % của từng người chơi chạy theo
            document.querySelectorAll('.load-pct').forEach(el => {
                let cur = parseInt(el.innerText);
                if (cur < progress) {
                    let jump = cur + Math.floor(Math.random() * 25);
                    el.innerText = Math.min(jump, progress) + '%';
                }
                if (progress === 100) el.innerText = '100%';
            });

            // Khi đạt 100%, tắt màn hình Loading và TỌT VÀO GAME
            if (progress === 100) {
                clearInterval(loadInterval);
                setTimeout(() => {
                    document.getElementById('loading-match-panel').style.display = 'none';
                    // Sếp đã chọn tank trong Draft, giờ gọi thẳng hàm start game
                    startPvPMatch();
                }, 1500); // Đợi 1.5s cho ngầu rồi mới load map
            }
        }, 300); // Mỗi 0.3s nhảy số 1 lần
        document.getElementById('settings-btn').style.display = 'block';
        let counter = document.getElementById('online-counter');
        if (counter) counter.style.display = 'none';
    });

    // 🔥 THÊM ĐOẠN NÀY ĐỂ HIỂN THỊ ĐỒNG HỒ
    socket.on('matchTimerUpdate', (timeLeft) => {
        let timerEl = document.getElementById('pvp-timer-display');

        // Nếu chưa có element đồng hồ thì tự tạo
        if (!timerEl) {
            let scoreboard = document.getElementById('pvp-scoreboard');
            if (scoreboard) {
                timerEl = document.createElement('div');
                timerEl.id = 'pvp-timer-display';
                timerEl.style.cssText = 'font-size: 24px; font-weight: bold; color: #f1c40f; margin: 0 15px; background: rgba(0,0,0,0.5); padding: 2px 10px; border-radius: 5px; border: 1px solid #e67e22; min-width: 70px; text-align: center;';
                // Chèn vào giữa bảng điểm
                scoreboard.insertBefore(timerEl, scoreboard.children[1]);
            }
        }

        if (timerEl) {
            let m = Math.floor(timeLeft / 60);
            let s = timeLeft % 60;
            timerEl.innerText = (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);

            // Cảnh báo đỏ khi sắp hết giờ
            if (timeLeft <= 30) timerEl.style.color = '#e74c3c';
            else timerEl.style.color = '#f1c40f';
        }
    });
}

// --- 5 hàm vẽ Thẻ Bài dọc (Full thông tin: Tên, Tank, Nút đổi, Trạng thái) ---
function renderPlayerSlot(container, player, team, index, isHost) {
    let slotHTML = "";
    if (player) {
        const isMe = (player.id === socket.id);
        const readyText = player.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng';
        const readyClass = player.ready ? 'status-connected' : 'status-loading';
        const tankImg = player.draftTankImg || player.tankImg || player.tank || 'anh_zoro.png';

        slotHTML = `
            <div class="player-slot occupied">
                ${(isHost && !isMe) ? `<button class="kick-btn" onclick="kickPlayer('${player.id}')" title="Kích khỏi phòng">X</button>` : ''}
                
                <div class="player-name">${player.name}</div>
                <div class="tank-container">
                    <img src="music/${tankImg}" alt="Tank" class="tank-avatar">
                </div>
                <div class="player-status-wrapper">
                    <span class="ready-text ${player.ready ? 'is-ready' : 'not-ready'}">${readyText}</span>
                    <div class="player-status ${readyClass}"></div>
                </div>
            </div>
        `;
    } else {
        // Ô TRỐNG - CHO PHÉP CLICK ĐỂ ĐỔI CHỖ
        slotHTML = `
            <div class="player-slot empty" onclick="switchSlot('${team}', ${index})" style="cursor: pointer;" title="Nhấp để đổi sang ô này">
                <div class="player-name" style="color: rgba(255,255,255,0.2);">---</div>
                <div class="tank-container empty-tank">
                    <div style="color: rgba(255,255,255,0.2); font-size: 13px;">Trống</div>
                </div>
                <div class="player-status-wrapper" style="color: rgba(255,255,255,0.2);">---</div>
            </div>
        `;
    }
    container.innerHTML += slotHTML;
}

// 6. HÀM GỬI LỆNH ĐỔI CHỖ LÊN SERVER
function switchSlot(team, index) { if (typeof socket !== 'undefined') socket.emit('changeSlot', { team, index }); }
function toggleReady() { if (typeof socket !== 'undefined') socket.emit('toggleReady'); }
function kickPlayer(id) { if (typeof socket !== 'undefined') socket.emit('kickPlayer', id); }

// --- CÁC HÀM XỬ LÝ ĐỔI TANK ---
function openTankSelection() {
    document.getElementById('pvp-tank-modal').style.display = 'flex';
    if (typeof bgmLobby !== 'undefined') {
        bgmLobby.pause();
    }
    sfxChangeTank.currentTime = 0;
    sfxChangeTank.play().catch(e => console.log("Cần tương tác: ", e));
}

function closePvPTankModal() {
    document.getElementById('pvp-tank-modal').style.display = 'none';
    sfxChangeTank.pause();
    if (typeof bgmLobby !== 'undefined' && document.getElementById('lobby-screen').style.display !== 'none') {
        bgmLobby.play().catch(e => console.log(e));
    }
}

function selectPvPTank(heroId, imgFile) {
    selectedTankID = heroId;
    if (typeof socket !== 'undefined') {
        socket.emit('changePvPTank', { heroClass: heroId, tankImg: imgFile });
    }
    closePvPTankModal();
}

// --- VÀO TRẬN THỰC SỰ (ĐÃ FIX TRIỆT ĐỂ LỖI MÀN HÌNH ĐEN) ---
function startPvPMatch() {
    sfxPickTank.pause();
    // 1. Tắt các UI không liên quan
    document.getElementById('loading-match-panel').style.display = 'none';
    document.getElementById('pvp-panel').style.display = 'none';
    document.getElementById('team-room-panel').style.display = 'none';
    document.getElementById('champ-select-panel').style.display = 'none';
    document.getElementById('lobby-screen').style.display = 'none';

    // 2. Bật Bản đồ (Canvas)
    document.getElementById('gameCanvas').style.display = 'block';

    gameState = 'PLAYING';
    window.gameMode = 'pvp';
    gameMode = 'pvp';

    // 🔥 FIX SIZE MAP THEO ẢNH
    if (typeof imgMapPvP !== 'undefined') {
        WORLD_W = imgMapPvP.naturalWidth || 2400;
        WORLD_H = imgMapPvP.naturalHeight || 1600;
    }

    console.log("Map PvP size:", WORLD_W, WORLD_H);

    // 🔥 SETUP MAP
    if (typeof setupLevel === 'function') {
        setupLevel(1);
    }

    if (typeof socket !== 'undefined') {
        socket.emit('clientReadyForMatch');
    }

    // Dọn dẹp tàn dư của các ván trước và khởi tạo MỌI mảng để vòng lặp game không bị crash
    enemies = []; bullets = []; items = []; floatTexts = []; particles = [];
    walls = []; bushes = []; zones = []; rProjs = []; expOrbs = [];
    warnings = []; telegraphs = []; pets = []; slashes = []; blockWalls = []; barrels = [];

    // --- BƯỚC 3: TÁI TẠO TƯỚNG (CHUẨN HÓA BIẾN PLAYER) ---
    const currentSocket = (typeof socket !== 'undefined') ? socket : window.socket;

    // Đọc data từ biến tạm mà ta đã hứng được ở Bước 1
    const serverData = window.matchPlayersData || {};
    const my_server_data = serverData[currentSocket.id];

    // 3.1 Dùng trực tiếp biến 'player'
    if (!my_server_data) {
        player = new Tank(-5000, -5000, 'player', 'normal', selectedTankID);
        player.name = typeof playerName !== 'undefined' ? playerName : "Player";
    } else {
        player = new Tank(my_server_data.x, my_server_data.y, 'player', 'normal', selectedTankID);
        player.team = my_server_data.team;
        player.name = (typeof playerName !== 'undefined' && playerName !== 'Player') ? playerName : (my_server_data.name || "Player");
    }

    player.isDead = false;
    player.hp = player.maxHp;

    currentSocket.emit('playerMovement', {
        x: player.x,
        y: player.y,
        angle: player.angle,
        hp: player.hp,
        heroClass: player.heroClass,
        phEgg: player.phEgg || 0
    });

    // 3.2 LOAD ĐỐI THỦ/ĐỒNG ĐỘI
    networkPlayers = {};
    Object.values(serverData).forEach(p => {
        if (p.id !== currentSocket.id) {
            let isEnemy = p.team !== player.team;
            let type = isEnemy ? 'enemy' : 'player';

            let spawnX = (typeof p.x !== 'undefined') ? p.x : -1000;
            let spawnY = (typeof p.y !== 'undefined') ? p.y : -1000;

            let np = new Tank(spawnX, spawnY, 'player', 'normal', p.heroClass);
            np.name = p.name || "Player";
            np.team = p.team;
            np.hp = np.maxHp || 1000;
            np.isDead = false;
            np.networkId = p.id;
            networkPlayers[p.id] = np;
        }
    });
    // --- KẾT THÚC BƯỚC 3 ---

    // Cập nhật lại UI kỹ năng (Mana, Tên chiêu) dưới góc màn hình cho chuẩn với Tank
    if (typeof setupHUD === 'function') setupHUD();

    // 4. Khởi động vòng lặp game
    if (typeof gameRunning !== 'undefined') gameRunning = true;
    if (typeof window.isLooping === 'undefined' || !window.isLooping) {
        window.isLooping = true;
        lastTime = performance.now(); // Tránh lỗi tính sai DeltaTime frame đầu
        requestAnimationFrame(gameLoop);
    }

    // 5. Hiện HUD và Bảng điểm PvP
    document.getElementById('pvp-scoreboard').style.display = 'flex';
    document.getElementById('hud-wrapper').style.display = 'block';
    document.getElementById('minimap-container').style.display = 'block';

    let manSpan = document.getElementById('ui-current-level');
    if (manSpan && manSpan.parentElement) manSpan.parentElement.style.display = 'none';

    document.querySelectorAll('div').forEach(div => {
        if (div.innerText && div.innerText.trim().startsWith('CẤP ĐỘ') && div.children.length <= 2) {
            div.style.display = 'none';
            div.id = 'ui-pvp-hidden-level';
        }
    });

    if (document.getElementById('score-blue')) document.getElementById('score-blue').innerText = '0';
    if (document.getElementById('score-red')) document.getElementById('score-red').innerText = '0';

    // Đổi nhạc nền (Tùy chọn)
    if (typeof bgmLobby !== 'undefined') bgmLobby.pause();
    bgmPvPGame.currentTime = 0;
    bgmPvPGame.play().catch(e => console.log("Cần click chuột để phát nhạc: ", e));

    // 6. Báo server là Client tao đã tải xong, xin tọa độ Base!
    if (typeof socket !== 'undefined') socket.emit('clientReadyForMatch');
}

// === LẮNG NGHE SỰ KIỆN TRONG TRẬN ===
if (typeof socket !== 'undefined') {

    // 1. Cập nhật Bảng điểm
    socket.on('updateScore', (scores) => {
        let sbBlue = document.getElementById('score-blue');
        let sbRed = document.getElementById('score-red');
        if (sbBlue) sbBlue.innerText = scores.blue;
        if (sbRed) sbRed.innerText = scores.red;
    });

    // 2. Báo hiệu có người đang đếm số (Sếp có thể code thêm UI đếm ngược ở đây)
    socket.on('playerRespawning', (data) => {
        if (data.targetId === socket.id) {
            console.log("Bạn đã ngỏm! Hồi sinh sau " + data.time + "s");
            // Sếp có thể tự làm 1 cái thẻ <div> bôi đen màn hình báo "BẠN ĐÃ CHẾT" ở đây
        }
    });

    // 4. Kết thúc trận đấu và Hiện Bảng Tổng Kết MVP
    socket.on('matchEnded', (data) => {
        let overlay = document.getElementById('match-result-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
            overlay.style.flexDirection = 'column'; // Ép xếp dọc
            overlay.style.alignItems = 'center';
            overlay.style.justifyContent = 'center';
            overlay.style.background = 'rgba(0, 0, 0, 0.85)'; // Làm tối nền mờ mờ cho ngầu
        }

        let winnerText = document.getElementById('match-winner-text');
        if (winnerText) {
            winnerText.innerText = data.winner + " CHIẾN THẮNG!";
            winnerText.style.color = data.winner === 'ĐỘI XANH' ? '#3498db' : (data.winner === 'ĐỘI ĐỎ' ? '#e74c3c' : '#f1c40f');
            winnerText.style.fontSize = '55px';
            winnerText.style.textShadow = '0 0 30px ' + (data.winner === 'ĐỘI XANH' ? '#3498db' : '#e74c3c');
            winnerText.style.marginBottom = '30px'; // Tạo khoảng cách với bảng điểm
        }

        // --- VẼ BẢNG ĐIỂM TỔNG KẾT K/D/A ---
        let finalBoard = document.getElementById('final-scoreboard-container');
        if (!finalBoard) {
            finalBoard = document.createElement('div');
            finalBoard.id = 'final-scoreboard-container';
            finalBoard.style.display = 'flex';
            finalBoard.style.gap = '40px'; // Khoảng cách giữa 2 bảng Xanh - Đỏ
            finalBoard.style.zIndex = '10000';
            if (overlay) overlay.appendChild(finalBoard);
        }

        // Sắp xếp danh sách người chơi theo số mạng (Kills) giảm dần
        let blueSorted = [...(currentScoreboard.blue || [])].sort((a, b) => b.kills - a.kills);
        let redSorted = [...(currentScoreboard.red || [])].sort((a, b) => b.kills - a.kills);

        // Hàm vẽ từng hàng (Tự động trao Vương miện cho Top 1)
        const createRow = (p, index) => {
            let isMVP = index === 0 && p.kills > 0; // Đứng đầu và phải có ít nhất 1 mạng
            let mvpIcon = isMVP ? '👑 ' : '';
            let color = isMVP ? '#f1c40f' : '#fff'; // MVP tô màu Vàng sáng
            let fontWeight = isMVP ? 'bold' : 'normal';
            return `
                <tr style="color: ${color}; font-weight: ${fontWeight}; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <td style="text-align: left; padding: 10px;">${mvpIcon}${p.name}</td>
                    <td>${p.kills}</td>
                    <td>${p.deaths}</td>
                    <td>${p.assists}</td>
                </tr>
            `;
        };

        // Bơm HTML vào 2 bảng 2 bên
        finalBoard.innerHTML = `
            <div style="background: rgba(15, 15, 20, 0.9); padding: 20px; border-radius: 15px; border: 2px solid #3498db; width: 450px; box-shadow: 0 0 25px rgba(52, 152, 219, 0.4);">
                <div style="text-align: center; font-size: 26px; font-weight: bold; color: #3498db; margin-bottom: 15px; border-bottom: 2px solid #3498db; padding-bottom: 10px;">🟦 ĐỘI XANH</div>
                <table style="width: 100%; border-collapse: collapse; text-align: center; font-size: 18px;">
                    <tr style="color: #bdc3c7; font-size: 15px; text-transform: uppercase;">
                        <th style="text-align: left; padding: 10px;">Người chơi</th><th>Kills</th><th>Deaths</th><th>Assists</th>
                    </tr>
                    ${blueSorted.map((p, i) => createRow(p, i)).join('')}
                </table>
            </div>

            <div style="background: rgba(15, 15, 20, 0.9); padding: 20px; border-radius: 15px; border: 2px solid #e74c3c; width: 450px; box-shadow: 0 0 25px rgba(231, 76, 60, 0.4);">
                <div style="text-align: center; font-size: 26px; font-weight: bold; color: #e74c3c; margin-bottom: 15px; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">🟥 ĐỘI ĐỎ</div>
                <table style="width: 100%; border-collapse: collapse; text-align: center; font-size: 18px;">
                    <tr style="color: #bdc3c7; font-size: 15px; text-transform: uppercase;">
                        <th style="text-align: left; padding: 10px;">Người chơi</th><th>Kills</th><th>Deaths</th><th>Assists</th>
                    </tr>
                    ${redSorted.map((p, i) => createRow(p, i)).join('')}
                </table>
            </div>
        `;
    });

    // 5. Đá về phòng chờ (Khi kết thúc trận)
    socket.on('returnToRoom', () => {
        if (typeof bullets !== 'undefined') bullets.length = 0;
        if (typeof particles !== 'undefined') particles.length = 0;
        if (typeof slashes !== 'undefined') slashes.length = 0;
        if (typeof zones !== 'undefined') zones.length = 0;
        if (typeof rProjs !== 'undefined') rProjs.length = 0;
        if (typeof networkPlayers !== 'undefined') networkPlayers = {};
        if (typeof player !== 'undefined' && player) player.hp = 0;
        if (typeof gameState !== 'undefined') gameState = 'START';

        bgmPvPGame.pause();
        if (typeof bgmLobby !== 'undefined') {
            bgmLobby.currentTime = 0;
            bgmLobby.play().catch(e => console.log(e));
        }
        document.getElementById('match-result-overlay').style.display = 'none';
        document.getElementById('pvp-scoreboard').style.display = 'none';
        document.getElementById('hud-wrapper').style.display = 'none';

        let draftScreen = document.getElementById('draft-screen') || document.getElementById('draft-panel'); // Sếp thay bằng đúng ID màn hình chọn tướng của sếp nhé
        if (draftScreen) draftScreen.style.display = 'none';

        let chatInput = document.getElementById('room-chat-input');
        if (chatInput) {
            chatInput.disabled = false;
            chatInput.value = '';
        }
        let manSpan = document.getElementById('ui-current-level');
        if (manSpan && manSpan.parentElement) manSpan.parentElement.style.display = 'block';

        let levelUI = document.getElementById('ui-pvp-hidden-level');
        if (levelUI) levelUI.style.display = 'block';

        // === TẮT CANVAS BẢN ĐỒ, BẬT LẠI SẢNH ===
        document.getElementById('gameCanvas').style.display = 'none';
        document.getElementById('lobby-screen').style.display = 'flex';
        if (typeof gameRunning !== 'undefined') gameRunning = false;

        // Hiện lại UI phòng
        document.getElementById('team-room-panel').style.display = 'flex';

        // Reset lại nút Sẵn sàng/Bắt đầu
        const startBtn = document.getElementById('start-game-btn');
        if (startBtn) startBtn.classList.add('disabled');

        // 🔥 FIX QUAN TRỌNG: MỞ KHÓA TƯỚNG CHO VÁN SAU
        myDraftLocked = false;
        let lockBtn = document.getElementById('btn-lock-tank');
        if (lockBtn) {
            lockBtn.classList.remove('locked');
            lockBtn.querySelector('span').innerText = "CHỐT TANK";
        }
    });
}

// --- BẮT SỰ KIỆN ĐỊCH / MÌNH BỊ HẠ GỤC ---
let respawnInterval;
socket.on('playerDiedBroadcast', (data) => {
    if (data.id === socket.id) {
        // 1. MÌNH CHẾT: Tạo màn hình đếm ngược tối thui
        let deathScreen = document.getElementById('pvp-death-screen');
        if (!deathScreen) {
            deathScreen = document.createElement('div');
            deathScreen.id = 'pvp-death-screen';
            deathScreen.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); color:white; display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:9999; font-size:40px; font-weight:bold; font-family:sans-serif;';
            document.body.appendChild(deathScreen);
        }
        deathScreen.style.display = 'flex';

        let timeLeft = data.respawnTime;
        let updateUI = () => {
            deathScreen.innerHTML = `BẠN ĐÃ TỬ TRẬN!<br><span style="font-size:80px; color:#e74c3c; margin-top:20px;">${timeLeft}s</span>`;
        };
        updateUI();

        if (respawnInterval) clearInterval(respawnInterval);
        respawnInterval = setInterval(() => {
            timeLeft--;
            if (timeLeft > 0) updateUI();
            else clearInterval(respawnInterval);
        }, 1000);

    } else if (networkPlayers[data.id]) {
        // 2. ĐỊCH CHẾT: Đánh dấu chết để không vẽ lên map nữa
        networkPlayers[data.id].isDead = true;
        networkPlayers[data.id].hp = 0;
    }
});

socket.on('playerRespawned', (data) => {
    if (data.id === socket.id) {
        let deathScreen = document.getElementById('pvp-death-screen');
        if (deathScreen) deathScreen.style.display = 'none';

        if (typeof respawnInterval !== 'undefined') {
            clearInterval(respawnInterval);
        }
    }
});

// --- BẮT SỰ KIỆN CẬP NHẬT TỈ SỐ PVP ---
socket.on('updateScoreboard', (data) => {
    let blueEl = document.getElementById('score-blue');
    let redEl = document.getElementById('score-red');

    // Cập nhật số lên màn hình
    if (blueEl) blueEl.innerText = data.scoreBlue;
    if (redEl) redEl.innerText = data.scoreRed;

    // Thêm hiệu ứng giật nhẹ màn hình mỗi khi có mạng hạ gục cho ngầu (Tùy chọn)
    if (typeof triggerShake === 'function') triggerShake(5);
});

// --- XỬ LÝ PHÍM TAB & BẢNG ĐIỂM K/D/A (ĐÃ ĐỔI TÊN THÀNH kda-board) ---
let currentScoreboard = { blue: [], red: [] };

window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') {
        e.preventDefault();
        if (typeof gameMode !== 'undefined' && gameMode === 'pvp') {
            let sb = document.getElementById('kda-board'); // Đã đổi ID
            if (sb) sb.style.display = 'block';
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Tab') {
        e.preventDefault();
        let sb = document.getElementById('kda-board'); // Đã đổi ID
        if (sb) sb.style.display = 'none';
    }
});

// Đảm bảo khi bấm vào ô chat là gõ được luôn
document.addEventListener('click', (e) => {
    let chatInput = document.getElementById('room-chat-input');
    if (e.target === chatInput) {
        chatInput.focus();
    }
});

// Reset phím Enter
window.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        // Nếu sảnh PvP đang hiện thì mới cho gửi chat
        if (document.getElementById('pvp-panel').style.display === 'flex') {
            sendRoomChat();
        }
    }
});

// Nhận dữ liệu K/D/A từ Server và cập nhật UI
socket.on('updateKDABoard', (data) => {
    currentScoreboard = data;
    let sb = document.getElementById('kda-board'); // Đã đổi ID

    if (!sb) {
        sb = document.createElement('div');
        sb.id = 'kda-board';
        document.body.appendChild(sb);
    }

    sb.innerHTML = `
        <div class="sb-team sb-blue">
            <div class="sb-team-title">🟦 ĐỘI XANH</div>
            <table class="sb-table">
                <tr><th>Người chơi</th><th>Giết</th><th>Bị hạ</th><th>Hỗ trợ</th></tr>
                ${currentScoreboard.blue.map(p => `<tr><td>${p.name}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${p.assists}</td></tr>`).join('')}
            </table>
        </div>
        <div class="sb-team sb-red">
            <div class="sb-team-title">🟥 ĐỘI ĐỎ</div>
            <table class="sb-table">
                <tr><th>Người chơi</th><th>Giết</th><th>Bị hạ</th><th>Hỗ trợ</th></tr>
                ${currentScoreboard.red.map(p => `<tr><td>${p.name}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${p.assists}</td></tr>`).join('')}
            </table>
        </div>
    `;
});