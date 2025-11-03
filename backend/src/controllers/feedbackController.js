import fs from "fs";
import feedbackTransporter from "../config/feedbackMailer.js";

function safeParseJSON(maybeJson, fallback = []) {
  try {
    return typeof maybeJson === "string" ? JSON.parse(maybeJson) : maybeJson;
  } catch {
    return fallback;
  }
}

export const submitFeedback = async (req, res) => {
  const filesToCleanup = [];
  try {
    const body = req.body || {};
    const subject = (body.subject || "").trim();
    const category = (body.category || "other").trim();
    const rating = Number(body.rating || 0);
    const details = (body.details || "").trim();
    const tags = safeParseJSON(body.tags, []);
    const email = (body.email || "").trim();

    if (!subject || !details) {
      return res
        .status(400)
        .json({ success: false, message: "Subject and details are required." });
    }

const FROM = process.env.FEEDBACK_FROM || process.env.SENDER_EMAIL;  // ✅ fallback if missing
const TO   = process.env.FEEDBACK_RECEIVER;

    if (!FROM || !TO) {
      return res
        .status(500)
        .json({ success: false, message: "FEEDBACK_FROM/FEEDBACK_RECEIVER not set" });
    }

    const attachments = (req.files || []).map((f) => {
      filesToCleanup.push(f.path);
      return { filename: f.originalname, path: f.path };
    });

    // -------- Admin/Team email --------
    const adminHtml = `
      <div style="font-family:sans-serif;padding:16px;">
        <h2 style="color:#2563eb;">📬 New Feedback Received</h2>
        <p><b>Subject:</b> ${subject}</p>
        <p><b>Category:</b> ${category}</p>
        <p><b>Rating:</b> ${rating || "N/A"}</p>
        <p><b>Tags:</b> ${tags.length ? tags.join(", ") : "None"}</p>
        <p><b>User Email:</b> ${email || "Not provided"}</p>
        <p><b>Details:</b></p>
        <pre style="white-space:pre-wrap;background:#f9fafb;padding:10px;border-radius:6px;font-family:monospace;">${details}</pre>
        <hr style="margin:20px 0;"/>
        <small style="color:#6b7280;">PrepMate Feedback Bot | ${new Date().toLocaleString()}</small>
      </div>
    `;

    await feedbackTransporter.sendMail({
      from: `"PrepMate Feedback" <${FROM}>`,  // ✅ verified Brevo sender (NOT the SMTP user)
      to: TO,
      replyTo: email || undefined,            // reply straight to user if provided
      subject: `[${category.toUpperCase()}] ${subject}`,
      html: adminHtml,
      text: `New feedback
Subject: ${subject}
Category: ${category}
Rating: ${rating || "N/A"}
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
        from: `"PrepMate Team" <${FROM}>`,   // ✅ same Brevo sender
        to: email,
        replyTo: TO,                         // user replies go to team inbox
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

    // cleanup temp files (even on success)
    for (const p of filesToCleanup) {
      try { fs.unlinkSync(p); } catch (e) { /* ignore */ }
    }

    return res.json({ success: true, message: "Feedback sent successfully." });
  } catch (error) {
    console.error("[Feedback Email Error]", error);

    // attempt cleanup on error too
    for (const p of filesToCleanup) {
      try { fs.unlinkSync(p); } catch (e) { /* ignore */ }
    }

    return res
      .status(500)
      .json({ success: false, message: "Unable to send feedback." });
  }
};
