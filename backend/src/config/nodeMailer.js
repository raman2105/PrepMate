// src/config/nodeMailer.js
import nodemailer from "nodemailer";

/**
 * Standard SMTP transport (Brevo relay example).
 * Uses SMTP_USER / SMTP_PASS from your .env
 */
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: false, // STARTTLS on 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // logger: true,   // uncomment to debug locally
  // debug: true,
});

/**
 * Keep this to satisfy `import { verifySMTPOnce }` in server.js.
 * Verifies credentials and connectivity at startup.
 */
export async function verifySMTPOnce() {
  try {
    await transporter.verify();
    console.log("📧 SMTP transport verified (host:", process.env.SMTP_HOST || "smtp-relay.brevo.com", ")");
    return { ok: true };
  } catch (err) {
    console.error("📧 SMTP verify failed:", err?.message || err);
    throw err;
  }
}

export default transporter;
