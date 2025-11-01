import express from "express";
import passport from "../utils/passport.js";
import { login } from "../controllers/authController.js"; // ✅ thêm dòng này

const router = express.Router();

// 🔑 Đăng nhập thường
router.post("/login", login);

/**
 * @route   GET /auth/google
 * @desc    Khởi tạo quy trình đăng nhập với Google OAuth2
 */
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account", // luôn hiển thị chọn tài khoản Google
  })
);

/**
 * @route   GET /auth/google/callback
 * @desc    Google redirect lại sau khi user xác thực thành công
 */
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login/failed" }),
  (req, res) => {
    const user = req.user;
    if (!user) {
      return res
        .status(401)
        .json({ ok: false, error: "Không tìm thấy thông tin user" });
    }

    res.status(200).json({
      ok: true,
      message: "Đăng nhập Google thành công!",
      email: user.email,
      name: user.name,
      avatar: user.avatar || null,
    });
  }
);

/**
 * @route   GET /auth/logout
 */
router.get("/logout", (req, res) => {
  req.logout((err) => {
    if (err)
      return res
        .status(500)
        .json({ ok: false, error: "Lỗi khi đăng xuất: " + err.message });

    req.session.destroy(() => {
      res.json({ ok: true, message: "Đã đăng xuất thành công" });
    });
  });
});

/**
 * @route   GET /auth/status
 */
router.get("/status", (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    res.json({
      ok: true,
      message: "Đã đăng nhập",
      user: req.user,
    });
  } else {
    res.json({
      ok: false,
      message: "Chưa đăng nhập",
    });
  }
});

export default router;
