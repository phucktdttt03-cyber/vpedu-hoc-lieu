// KẾT NỐI SUPABASE & THANH TOÁN VIP TỰ ĐỘNG CHO VPEDU.IO.VN
const SUPABASE_URL = 'https://tfoydwsugoqlxspgpvnk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ZyLaPUEQFVqY7q8f1snACQ_F2gXU67z';
const URL_AUTH_FUNCTION = 'https://tfoydwsugoqlxspgpvnk.supabase.co/functions/v1/dang-ky-giao-vien';

// CẤU HÌNH NGÂN HÀNG NHẬN TIỀN VIP (18.000đ / 30 NGÀY)
const BANK_ID = 'MB';
const BANK_ACC = '31999999999995';
const BANK_NAME = 'NGUYEN VAN PHUC';
const GIA_VIP_THANG = 18000;

let checkVipInterval = null;
window.TAI_KHOAN_HIEN_TAI = null;

// 1. Vẽ nút Đăng nhập & đồng bộ trạng thái VIP mới nhất ngay khi trang vừa tải
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const cached = JSON.parse(localStorage.getItem('vpedu_user') || 'null');
    if (cached) window.TAI_KHOAN_HIEN_TAI = cached;
  } catch (e) {}

  chenGiaoDienModalAuth();
  capNhatNutTaiKhoanTrenHeader();

  // Nếu đã đăng nhập, kiểm tra lại trạng thái VIP mới nhất từ máy chủ
  if (window.TAI_KHOAN_HIEN_TAI && window.TAI_KHOAN_HIEN_TAI.so_dien_thoai) {
    const truocDoVip = !!window.TAI_KHOAN_HIEN_TAI.is_vip_active;
    await taiThongTinGiaoVien();
    capNhatNutTaiKhoanTrenHeader();

    // Nếu trạng thái VIP vừa thay đổi (từ Thường -> VIP), tải lại trang để mở khóa toàn bộ thẻ VIP
    if (!truocDoVip && window.TAI_KHOAN_HIEN_TAI.is_vip_active) {
      location.reload();
    }
  }
});

// 2. Lấy thông tin hồ sơ & trạng thái VIP mới nhất qua Edge Function
async function taiThongTinGiaoVien() {
  const user = window.TAI_KHOAN_HIEN_TAI;
  if (!user || !user.so_dien_thoai) return;

  try {
    const res = await fetch(URL_AUTH_FUNCTION, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'check', sdt: user.so_dien_thoai })
    });
    const result = await res.json();

    if (res.ok && result.user) {
      window.TAI_KHOAN_HIEN_TAI = result.user;
      localStorage.setItem('vpedu_user', JSON.stringify(result.user));
    }
  } catch (e) {
    console.warn('Không kiểm tra được trạng thái VIP:', e);
  }
}

// 3. Đăng ký Giáo viên mới
async function xuLyDangKy(e) {
  e.preventDefault();
  const msgEl = document.getElementById('authMsg');
  const hoTen = document.getElementById('regHoTen').value.trim();
  const sdt = document.getElementById('regSdt').value.replace(/\D/g, '');
  const truong = document.getElementById('regTruong').value.trim();
  const matKhau = document.getElementById('regMatKhau').value;

  if (sdt.length < 9 || sdt.length > 11) {
    msgEl.style.color = '#dc2626';
    msgEl.innerText = '⚠️ Số điện thoại không hợp lệ (cần 10 số)!';
    return;
  }
  if (matKhau.length < 6) {
    msgEl.style.color = '#dc2626';
    msgEl.innerText = '⚠️ Mật khẩu cần ít nhất 6 ký tự!';
    return;
  }

  msgEl.style.color = '#0f766e';
  msgEl.innerText = '⏳ Đang tạo tài khoản giáo viên...';

  try {
    const res = await fetch(URL_AUTH_FUNCTION, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'register', sdt, matKhau, hoTen, truong })
    });
    const result = await res.json();

    if (!res.ok || result.error) {
      msgEl.style.color = '#dc2626';
      msgEl.innerText = '❌ ' + (result.error || 'Không thể tạo tài khoản');
      return;
    }

    if (result.user) {
      window.TAI_KHOAN_HIEN_TAI = result.user;
      localStorage.setItem('vpedu_user', JSON.stringify(result.user));
    }
    dongModalAuth();
    capNhatNutTaiKhoanTrenHeader();
    alert(`Chào mừng thầy/cô ${hoTen}! Đăng ký tài khoản thành công.`);
    location.reload();
  } catch (err) {
    msgEl.style.color = '#dc2626';
    msgEl.innerText = '❌ Lỗi kết nối máy chủ! Kiểm tra lại mạng hoặc Edge Function.';
  }
}

// 4. Đăng nhập Giáo viên
async function xuLyDangNhap(e) {
  e.preventDefault();
  const msgEl = document.getElementById('authMsg');
  const sdt = document.getElementById('loginSdt').value.replace(/\D/g, '');
  const matKhau = document.getElementById('loginMatKhau').value;

  msgEl.style.color = '#0f766e';
  msgEl.innerText = '⏳ Đang kiểm tra tài khoản...';

  try {
    const res = await fetch(URL_AUTH_FUNCTION, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', sdt, matKhau })
    });
    const result = await res.json();

    if (!res.ok || result.error) {
      msgEl.style.color = '#dc2626';
      msgEl.innerText = '❌ ' + (result.error || 'Sai số điện thoại hoặc mật khẩu!');
      return;
    }

    window.TAI_KHOAN_HIEN_TAI = result.user;
    localStorage.setItem('vpedu_user', JSON.stringify(result.user));
    dongModalAuth();
    capNhatNutTaiKhoanTrenHeader();
    location.reload();
  } catch (err) {
    msgEl.style.color = '#dc2626';
    msgEl.innerText = '❌ Lỗi kết nối máy chủ đăng nhập!';
  }
}

function xuLyDangXuat() {
  window.TAI_KHOAN_HIEN_TAI = null;
  localStorage.removeItem('vpedu_user');
  location.reload();
}

// 5. Vẽ nút Đăng nhập / Tên giáo viên trên thanh Header
function capNhatNutTaiKhoanTrenHeader() {
  const area = document.getElementById('userAuthArea');
  if (!area) return;

  const user = window.TAI_KHOAN_HIEN_TAI;
  if (user) {
    const badgeVip = user.is_vip_active
      ? '<span style="background:#facc15; color:#451a03; padding:2px 8px; border-radius:99px; font-size:11px; font-weight:900;">👑 VIP</span>'
      : '<span style="background:#e2e8f0; color:#475569; padding:2px 8px; border-radius:99px; font-size:11px; font-weight:800;">Thường</span>';

    area.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; background:#f8fafc; padding:5px 12px; border-radius:99px; border:1px solid #cbd5e1;">
        <span style="font-size:13px; font-weight:800; color:#0f172a;">👩‍🏫 ${user.ho_ten}</span>
        ${badgeVip}
        <button onclick="xuLyDangXuat()" style="background:none; border:none; color:#dc2626; font-size:12px; font-weight:800; cursor:pointer; margin-left:4px;">Thoát</button>
      </div>
    `;
  } else {
    area.innerHTML = `
      <button onclick="moModalAuth('login')" style="background:#0f766e; color:white; border:none; padding:8px 16px; border-radius:99px; font-weight:800; font-size:13px; cursor:pointer;">
        🔑 Đăng nhập / Đăng ký
      </button>
    `;
  }
}

// 6. Giao diện Popup Đăng nhập / Đăng ký Giáo viên
function chenGiaoDienModalAuth() {
  if (document.getElementById('vpeduAuthModal')) return;
  const html = `
    <div id="vpeduAuthModal" onclick="if(event.target===this) dongModalAuth()" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.6); justify-content:center; align-items:center; z-index:999; padding:16px; backdrop-filter:blur(2px);">
      <div style="background:white; border-radius:20px; max-width:410px; width:100%; padding:24px; box-shadow:0 20px 45px rgba(0,0,0,0.3); font-family:'Nunito',sans-serif;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <strong style="font-size:18px; color:#0f766e;">👩‍🏫 Tài khoản Giáo viên</strong>
          <button onclick="dongModalAuth()" style="border:none; background:#f1f5f9; padding:4px 10px; border-radius:8px; font-weight:800; cursor:pointer;">✕</button>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; background:#f1f5f9; padding:4px; border-radius:12px; margin-bottom:16px;">
          <button id="tabBtnLogin" onclick="chuyenTabAuth('login')" style="padding:8px; border:none; border-radius:9px; font-weight:800; font-size:13px; cursor:pointer; background:white; color:#0f766e;">Đăng nhập</button>
          <button id="tabBtnReg" onclick="chuyenTabAuth('register')" style="padding:8px; border:none; border-radius:9px; font-weight:800; font-size:13px; cursor:pointer; background:transparent; color:#64748b;">Đăng ký mới</button>
        </div>

        <div id="authMsg" style="font-size:12px; font-weight:700; margin-bottom:10px; text-align:center;"></div>

        <form id="formLogin" onsubmit="xuLyDangNhap(event)">
          <div style="margin-bottom:12px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Số điện thoại (Tên đăng nhập)</label>
            <input type="tel" id="loginSdt" required placeholder="Nhập số điện thoại..." style="width:100%; padding:10px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:14px;">
          </div>
          <div style="margin-bottom:16px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Mật khẩu</label>
            <input type="password" id="loginMatKhau" required placeholder="Nhập mật khẩu..." style="width:100%; padding:10px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:14px;">
          </div>
          <button type="submit" style="width:100%; padding:11px; background:#0f766e; color:white; border:none; border-radius:10px; font-weight:800; font-size:15px; cursor:pointer;">Đăng nhập ngay</button>
        </form>

        <form id="formRegister" onsubmit="xuLyDangKy(event)" style="display:none;">
          <div style="margin-bottom:10px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Họ và tên Giáo viên *</label>
            <input type="text" id="regHoTen" required placeholder="VD: Nguyễn Thị Hương Thảo" style="width:100%; padding:9px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:13px;">
          </div>
          <div style="margin-bottom:10px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Số điện thoại (Dùng làm tên đăng nhập) *</label>
            <input type="tel" id="regSdt" required placeholder="VD: 0987654321" style="width:100%; padding:9px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:13px;">
          </div>
          <div style="margin-bottom:10px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Trường học / Trung tâm *</label>
            <input type="text" id="regTruong" required placeholder="VD: Trường Tiểu học Thanh Bình" style="width:100%; padding:9px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:13px;">
          </div>
          <div style="margin-bottom:14px;">
            <label style="display:block; font-size:12px; font-weight:800; margin-bottom:4px;">Mật khẩu (tối thiểu 6 ký tự) *</label>
            <input type="password" id="regMatKhau" required placeholder="Tạo mật khẩu..." style="width:100%; padding:9px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:13px;">
          </div>
          <button type="submit" style="width:100%; padding:11px; background:#16a34a; color:white; border:none; border-radius:10px; font-weight:800; font-size:15px; cursor:pointer;">Tạo tài khoản Giáo viên</button>
        </form>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
}

window.moModalAuth = function (tab = 'login') {
  const m = document.getElementById('vpeduAuthModal');
  if (m) m.style.display = 'flex';
  chuyenTabAuth(tab);
};

window.dongModalAuth = function () {
  const m = document.getElementById('vpeduAuthModal');
  if (m) m.style.display = 'none';
  const msg = document.getElementById('authMsg');
  if (msg) msg.innerText = '';
};

window.chuyenTabAuth = function (tab) {
  const isLogin = tab === 'login';
  document.getElementById('formLogin').style.display = isLogin ? 'block' : 'none';
  document.getElementById('formRegister').style.display = isLogin ? 'none' : 'block';
  document.getElementById('tabBtnLogin').style.background = isLogin ? 'white' : 'transparent';
  document.getElementById('tabBtnLogin').style.color = isLogin ? '#0f766e' : '#64748b';
  document.getElementById('tabBtnReg').style.background = !isLogin ? 'white' : 'transparent';
  document.getElementById('tabBtnReg').style.color = !isLogin ? '#0f766e' : '#64748b';
  document.getElementById('authMsg').innerText = '';
};

// 7. Bảng thanh toán QR 18.000đ tự động kích hoạt VIP 30 ngày
window.moModalVIP = function () {
  const user = window.TAI_KHOAN_HIEN_TAI;
  if (!user) {
    alert('Thầy/cô vui lòng Đăng nhập hoặc Đăng ký tài khoản bằng Số điện thoại trước khi nâng cấp VIP!');
    moModalAuth('login');
    return;
  }

  const noiDungCK = `VPEDU ${user.so_dien_thoai}`;
  const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${BANK_ACC}-compact2.png?amount=${GIA_VIP_THANG}&addInfo=${encodeURIComponent(noiDungCK)}&accountName=${encodeURIComponent(BANK_NAME)}`;

  let modal = document.getElementById('vpeduVipPayModal');
  if (!modal) {
    const html = `
      <div id="vpeduVipPayModal" onclick="if(event.target===this) dongModalVipPay()" style="display:flex; position:fixed; inset:0; background:rgba(15,23,42,0.68); justify-content:center; align-items:center; z-index:1000; padding:16px; backdrop-filter:blur(2px);">
        <div style="background:white; border-radius:22px; max-width:410px; width:100%; padding:22px; text-align:center; border:3px solid #facc15; box-shadow:0 20px 45px rgba(0,0,0,0.35); font-family:'Nunito',sans-serif;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="background:#fef3c7; color:#b45309; padding:3px 10px; border-radius:99px; font-size:12px; font-weight:900;">👑 GÓI VIP GIÁO VIÊN</span>
            <button onclick="dongModalVipPay()" style="border:none; background:#f1f5f9; padding:4px 10px; border-radius:8px; font-weight:800; cursor:pointer;">✕</button>
          </div>
          <h3 style="font-size:19px; color:#0f172a; margin-bottom:4px;">Nâng cấp VIP chỉ 18.000đ / tháng</h3>
          <p style="font-size:12px; color:#64748b; margin-bottom:10px;">Mở khóa toàn bộ game trả bài, bài đọc VIP & xóa watermark khi in</p>

          <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:14px; padding:10px; margin-bottom:10px;">
            <img id="vipQrImage" src="${qrUrl}" alt="QR Thanh Toán" style="width:210px; height:210px; object-fit:contain; margin:0 auto; display:block;">
            <div style="font-size:12px; color:#334155; margin-top:6px;">
              Ngân hàng: <strong>MB Bank</strong> • STK: <strong>${BANK_ACC}</strong><br>
              Nội dung CK: <strong style="color:#dc2626; font-size:14px;">${noiDungCK}</strong>
            </div>
          </div>

          <div id="vipPayStatus" style="font-size:13px; font-weight:800; color:#0f766e; background:#f0fdf4; padding:8px; border-radius:10px;">
            ⏳ Hệ thống đang chờ quét mã... Tự động kích hoạt sau 3 giây khi nhận tiền!
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  } else {
    document.getElementById('vipQrImage').src = qrUrl;
    modal.style.display = 'flex';
  }

  if (checkVipInterval) clearInterval(checkVipInterval);
  checkVipInterval = setInterval(async () => {
    await taiThongTinGiaoVien();
    if (window.TAI_KHOAN_HIEN_TAI && window.TAI_KHOAN_HIEN_TAI.is_vip_active) {
      clearInterval(checkVipInterval);
      document.getElementById('vipPayStatus').innerHTML = '🎉 THANH TOÁN THÀNH CÔNG! Đang mở khóa VIP...';
      setTimeout(() => location.reload(), 1200);
    }
  }, 3000);
};

window.dongModalVipPay = function () {
  const modal = document.getElementById('vpeduVipPayModal');
  if (modal) modal.style.display = 'none';
  if (checkVipInterval) clearInterval(checkVipInterval);
};