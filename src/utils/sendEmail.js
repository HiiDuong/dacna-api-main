import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

export const sendEmail = async (to, subject, text) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER, // Gmail dùng để gửi OTP
        pass: process.env.EMAIL_PASS, // App Password (không phải mật khẩu thật)
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
    };

    await transporter.sendMail(mailOptions);
    console.log("✅ Email sent to:", to);
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
    throw error;
  }
};

console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS present?:", !!process.env.EMAIL_PASS);