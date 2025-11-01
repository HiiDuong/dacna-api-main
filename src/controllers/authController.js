import { pool } from "../db.js";
import bcrypt from "bcrypt";
import { sendEmail } from "../utils/sendEmail.js";

// Sinh mã OTP ngẫu nhiên
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
// Thời gian hết hạn 5 phút
const getExpiry = () => new Date(Date.now() + 5 * 60 * 1000);

// ========== 1️⃣ GỬI OTP KHI ĐĂNG KÝ ==========
export const requestRegisterOTP = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ ok: false, error: "Thiếu email" });

    const otp = generateOTP();
    const expires = getExpiry();

    await pool.query("DELETE FROM otp_codes WHERE email = ? AND purpose = 'register'", [email]);
    await pool.query(
      "INSERT INTO otp_codes (email, otp_code, purpose, expires_at) VALUES (?, ?, 'register', ?)",
      [email, otp, expires]
    );

    await sendEmail(email, "Mã OTP xác thực đăng ký", `Mã OTP của bạn là: ${otp}`);
    res.json({ ok: true, message: "Đã gửi OTP đến email của bạn." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Lỗi server khi gửi OTP" });
  }
};

// ========== 2️⃣ XÁC MINH OTP & TẠO USER ==========
export const verifyRegisterOTP = async (req, res) => {
  try {
    const { email, otp, username, password } = req.body;
    if (!email || !otp || !username || !password)
      return res.status(400).json({ ok: false, error: "Thiếu thông tin" });

    const [rows] = await pool.query(
      "SELECT * FROM otp_codes WHERE email = ? AND purpose = 'register'",
      [email]
    );
    if (!rows.length) return res.status(400).json({ ok: false, error: "Không tìm thấy OTP" });

    const record = rows[0];
    if (record.otp_code !== otp) return res.status(400).json({ ok: false, error: "OTP không đúng" });
    if (new Date() > record.expires_at)
      return res.status(400).json({ ok: false, error: "OTP đã hết hạn" });

    const [exist] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (exist.length)
      return res.status(400).json({ ok: false, error: "Email đã tồn tại" });

    const hashed = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, email, pw, roles) VALUES (?, ?, ?, 'customer')",
      [username, email, hashed]
    );

    await pool.query("DELETE FROM otp_codes WHERE email = ? AND purpose = 'register'", [email]);
    res.json({ ok: true, message: "Đăng ký thành công!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Lỗi server khi xác minh OTP" });
  }
};

// ========== 3️⃣ ĐĂNG NHẬP ==========
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ ok: false, error: "Thiếu email hoặc mật khẩu" });

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (!rows.length)
      return res.status(400).json({ ok: false, error: "Email không tồn tại" });

    const match = await bcrypt.compare(password, rows[0].pw);
    if (!match) return res.status(400).json({ ok: false, error: "Sai mật khẩu" });

    res.json({ ok: true, message: "Đăng nhập thành công", user: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Lỗi server khi đăng nhập" });
  }
};

// ========== 4️⃣ GỬI OTP QUÊN MẬT KHẨU ==========
export const requestResetOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (!rows.length)
      return res.status(400).json({ ok: false, error: "Email không tồn tại" });

    const otp = generateOTP();
    const expires = getExpiry();

    await pool.query("DELETE FROM otp_codes WHERE email = ? AND purpose = 'reset'", [email]);
    await pool.query(
      "INSERT INTO otp_codes (email, otp_code, purpose, expires_at) VALUES (?, ?, 'reset', ?)",
      [email, otp, expires]
    );

    await sendEmail(email, "Mã OTP đặt lại mật khẩu", `Mã OTP của bạn là: ${otp}`);
    res.json({ ok: true, message: "Đã gửi OTP đặt lại mật khẩu qua email." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Lỗi server khi gửi OTP reset" });
  }
};

// ========== 5️⃣ XÁC MINH OTP & ĐỔI MẬT KHẨU ==========
export const verifyResetOTP = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword)
      return res.status(400).json({ ok: false, error: "Thiếu thông tin" });

    const [rows] = await pool.query(
      "SELECT * FROM otp_codes WHERE email = ? AND purpose = 'reset'",
      [email]
    );
    if (!rows.length)
      return res.status(400).json({ ok: false, error: "Không tìm thấy OTP" });

    const record = rows[0];
    if (record.otp_code !== otp)
      return res.status(400).json({ ok: false, error: "OTP không đúng" });
    if (new Date() > record.expires_at)
      return res.status(400).json({ ok: false, error: "OTP đã hết hạn" });

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET pw = ? WHERE email = ?", [hashed, email]);
    await pool.query("DELETE FROM otp_codes WHERE email = ? AND purpose = 'reset'", [email]);

    res.json({ ok: true, message: "Đặt lại mật khẩu thành công!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Lỗi server khi xác minh OTP reset" });
  }
};
