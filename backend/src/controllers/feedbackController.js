// src/controllers/feedbackController.js
import fs from "fs";
import path from "path";
import feedbackTransporter from "../config/feedbackMailer.js";

/* ---------- helpers ---------- */
function safeParseJSON(maybeJson, fallback = []) {
  try {
    return typeof maybeJson === "string" ? JSON.parse(maybeJson) : (maybeJson ?? fallback);
  } catch {
    return fallback;
  }
}

async function unlinkQuiet(filePath) {
  try {
    await fs.promises.unlink(filePath);
  } catch {}
}

/* ---------- controller ---------- */
export const submitFeedback = async (req, res) => {
  const filesToCleanup = (req.files || []).map(f=>f.path);
  try {
    const body = req.body || {};
    const subject = (body.subject || "").trim();
    const category = (body.category || "other").trim();
    const rating = Number(body.rating || 0);
    const details = (body.details || "").trim();
    const tags = safeParseJSON(body.tags, []);
    const email = ""; // do not relay email to arbitrary supplied addresses

    if (!subject || !details || subject.length > 200 || details.length > 10000 || !Array.isArray(tags)) {
      await Promise.all(filesToCleanup.map(unlinkQuiet));
      return res.status(400).json({ success: false, message: "Subject and details are required." });
    }

    const FROM = process.env.FEEDBACK_FROM || process.env.SENDER_EMAIL;
    const TO = process.env.FEEDBACK_RECEIVER;

    if (!FROM || !TO) {
      await Promise.all(filesToCleanup.map(unlinkQuiet));
      return res.status(500).json({ success: false, message: "FEEDBACK_FROM/FEEDBACK_RECEIVER not set" });
    }

    // attachments from multer
    const attachments = Array.isArray(req.files)
      ? req.files.map((f) => {
          
          return { filename: f.originalname || path.basename(f.path), path: f.path };
        })
      : [];

    // -------- Admin/Team email --------
    const adminHtml = `
      <div style="font-family:sans-serif;padding:16px;">
        <h2 style="color:#2563eb;margin:0 0 12px;">📬 New Feedback Received</h2>
        <p><b>Subject:</b> ${subject}</p>
        <p><b>Category:</b> ${category}</p>
        <p><b>Rating:</b> ${Number.isFinite(rating) && rating > 0 ? rating : "N/A"}</p>
        <p><b>Tags:</b> ${tags?.length ? tags.join(", ") : "None"}</p>
        <p><b>User Email:</b> ${email || "Not provided"}</p>
        <p><b>Details:</b></p>
        <pre style="white-space:pre-wrap;background:#f9fafb;padding:10px;border-radius:6px;font-family:monospace;">${details}</pre>
        <hr style="margin:20px 0;"/>
        <small style="color:#6b7280;">PrepMate Feedback Bot | ${new Date().toLocaleString()}</small>
      </div>
    `;

    await feedbackTransporter.sendMail({
      from: `"PrepMate Feedback" <${FROM}>`,
      to: TO,
      replyTo: email || undefined,
      subject: `[${category.toUpperCase()}] ${subject}`,
      
      text: `New feedback
Subject: ${subject}
Category: ${category}
Rating: ${Number.isFinite(rating) && rating > 0 ? rating : "N/A"}
Tags: ${(tags || []).join(", ") || "None"}
User Email: ${email || "Not provided"}

Details:
${details}
`,
      attachments,
    });

    // -------- Auto-reply to the user (optional) --------
    if (email) {
      await feedbackTransporter.sendMail({
        from: `"PrepMate Team" <${FROM}>`,
        to: email,
        replyTo: TO,
        subject: "Thanks for your feedback",
        html: `
          <div style="font-family:sans-serif;padding:16px;">
            <p>Hey there,</p>
            <p>Thanks for sharing your feedback with us. Our team reviews every message.</p>
            <p>We may reach out if we need more details.</p>
            <p style="margin-top:16px;">– The PrepMate Team</p>
          </div>
        `,
        text: `Thanks for sharing your feedback with us. Our team reviews every message and may reach out if we need more details.

– The PrepMate Team`,
      });
    }

    // cleanup temp files (success)
    await Promise.all(filesToCleanup.map(unlinkQuiet));

    return res.json({ success: true, message: "Feedback sent successfully." });
  } catch (error) {
    console.error("[Feedback Email Error]", error?.message || error);

    // cleanup temp files (error)
    await Promise.all(filesToCleanup.map(unlinkQuiet));

    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to send feedback.",
    });
  }
};
