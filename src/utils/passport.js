import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import dotenv from "dotenv";
import { pool } from "../db.js";

dotenv.config();

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;
        const name = profile.displayName;
        const avatar = profile.photos[0].value;

        const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);

        if (rows.length === 0) {
          const username = email.split("@")[0];
          await pool.query(
            `INSERT INTO users (username, email, pw, roles, auth_provider, auth_provider_id)
             VALUES (?, ?, '', 'customer', 'google', ?)`,
            [username, email, profile.id]
          );
          console.log("✅ User mới đã được tạo:", email);
        } else {
          console.log("🔁 User đã tồn tại:", email);
        }

        done(null, { email, name, avatar });
      } catch (err) {
        console.error("❌ Lỗi khi xử lý OAuth2:", err);
        done(err, null);
      }
    }
  )
);

// ✅ Lưu user vào session
passport.serializeUser((user, done) => {
  done(null, user);
});

// ✅ Lấy user ra từ session
passport.deserializeUser((user, done) => {
  done(null, user);
});

export default passport;
