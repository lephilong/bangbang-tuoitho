let isLoginMode = true;

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? 'ĐĂNG NHẬP' : 'ĐĂNG KÝ TÀI KHOẢN';
    document.getElementById('auth-btn').innerText = isLoginMode ? 'VÀO GAME' : 'TẠO TÀI KHOẢN';
    document.getElementById('auth-toggle').innerHTML = isLoginMode
        ? 'Chưa có tài khoản? <span>Đăng ký ngay!</span>'
        : 'Đã có tài khoản? <span>Đăng nhập</span>';
    document.getElementById('auth-msg').innerText = '';

    // HIỆN/ẨN Ô NHẬP LẠI MẬT KHẨU
    document.getElementById('auth-repassword').style.display = isLoginMode ? 'none' : 'inline-block';
}

async function handleAuth() {
    const user = document.getElementById('auth-username').value.trim();
    const pass = document.getElementById('auth-password').value.trim();
    const repass = document.getElementById('auth-repassword').value.trim(); // Lấy thêm pass thứ 2
    const msgEl = document.getElementById('auth-msg');

    if (!user || !pass) {
        msgEl.style.color = '#e74c3c';
        msgEl.innerText = "Sếp điền thiếu thông tin kìa!";
        return;
    }

    // NẾU ĐANG LÀ ĐĂNG KÝ THÌ PHẢI CHECK MẬT KHẨU KHỚP NHAU
    if (!isLoginMode && pass !== repass) {
        msgEl.style.color = '#e74c3c';
        msgEl.innerText = "Mật khẩu nhập lại không khớp!";
        return;
    }

    const endpoint = isLoginMode ? '/api/login' : '/api/register';

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user, password: pass })
        });

        const data = await response.json();

        if (data.success) {
            msgEl.style.color = '#2ecc71';
            msgEl.innerText = data.message;

            setTimeout(() => {
                document.getElementById('auth-screen').style.display = 'none';
                document.getElementById('init-screen').style.display = 'flex';

                let nameInput = document.getElementById('player-name-input');
                if (nameInput) {
                    nameInput.value = user;
                    nameInput.disabled = true;
                }

                let startBtn = document.getElementById('start-btn');
                if (startBtn) startBtn.disabled = false;

                if (typeof playerName !== 'undefined') playerName = user;
                if (typeof socket !== 'undefined') socket.emit('setPlayerName', user);
                localStorage.setItem('playerName', user);
            }, 800);

        } else {
            msgEl.style.color = '#e74c3c';
            msgEl.innerText = data.message;
        }
    } catch (error) {
        msgEl.style.color = '#e74c3c';
        msgEl.innerText = "Lỗi kết nối đến máy chủ!";
    }
}