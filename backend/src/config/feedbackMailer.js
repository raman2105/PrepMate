// src/config/feedbackMailer.js
import nodemailer from "nodemailer";

/**
 * Dedicated SMTP transport for feedback emails.
 * Uses FEEDBACK_SMTP_USER / FEEDBACK_SMTP_PASS (falls back to SMTP_* if missing).
 */
const feedbackTransporter = nodemailer.createTransport({
  host: process.env.FEEDBACK_SMTP_HOST || process.env.SMTP_HOST || "smtp-relay.brevo.com",
  port: Number(process.env.FEEDBACK_SMTP_PORT || process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.FEEDBACK_SMTP_USER || process.env.SMTP_USER,
    pass: process.env.FEEDBACK_SMTP_PASS || process.env.SMTP_PASS,
  },
  // logger: true,
  // debug: true,
});

export default feedbackTransporter;
