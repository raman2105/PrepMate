import nodemailer from "nodemailer";

const feedbackTransporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.FEEDBACK_SMTP_USER,
    pass: process.env.FEEDBACK_SMTP_PASS,
  },
  logger: true,  // 👈 show SMTP logs
  debug: true,   // 👈 show server responses
});

export default feedbackTransporter;
