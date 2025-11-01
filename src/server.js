import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import session from "express-session";
import passport from "./utils/passport.js"; // ✅ Passport có cấu hình GoogleStrategy
import { errorHandler } from "./middlewares/errorHandler.js";

// Import routes
import userRoutes from "./routes/users.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import authRoutes from "./routes/auth.js"; // ✅ Route OAuth2 (Google login)
import otpRoutes from "./routes/otp.js";   // ✅ Route OTP (đăng ký, quên mật khẩu)

dotenv.config();

const app = express();

// =============================
// ⚙️ CẤU HÌNH MIDDLEWARE CHUNG
// =============================

// Cho phép FE (React / Next.js) truy cập API
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

// Parse JSON body
app.use(express.json());

// =============================
// 🧩 CẤU HÌNH SESSION CHO PASSPORT
// =============================
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dacna_secret_key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,  // ⚠️ Đặt true nếu deploy HTTPS
      maxAge: 24 * 60 * 60 * 1000, // 1 ngày
    },
  })
);

// =============================
// 🔐 KHỞI TẠO PASSPORT MIDDLEWARE
// =============================
app.use(passport.initialize());
app.use(passport.session());

// =============================
// 💡 HEALTH CHECK
// =============================
app.get("/", (req, res) => {
  res.json({
    ok: true,
    app: "DACNA API (Node.js)",
    time: new Date(),
  });
});

// =============================
// 🛠️ GẮN ROUTES
// =============================

// OAuth2 (Google Login)
app.use("/auth", authRoutes);

// OTP (Đăng ký, quên mật khẩu)
app.use("/auth/otp", otpRoutes);

// Các API chính
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);


// =============================
// ⚠️ XỬ LÝ LỖI CUỐI CÙNG
// =============================
app.use(errorHandler);

// =============================
// 🚀 KHỞI CHẠY SERVER
// =============================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`✅ Server is running at: http://localhost:${PORT}`)
);
