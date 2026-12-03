const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function otpEmail({ name, code, purpose, minutes = 15 }) {
  const verify = purpose === 'verify';
  const title = verify ? 'Verify your email' : 'Reset your password';
  const intro = verify ? 'You’re one step away from a smarter way to study.' : 'Let’s get you back to your study workspace.';
  const instruction = verify ? 'Enter this code in PrepMate to verify your email address.' : 'Enter this code in PrepMate to reset your password.';
  const greeting = `Hi ${String(name || 'there').trim() || 'there'},`;
  const text = `${greeting}\n\n${instruction}\n\nYour code: ${code}\nExpires in ${minutes} minutes. Never share this code.\n\nIf you did not request this, you can safely ignore this email.\n\nThe PrepMate Team`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#F3F2FA;font-family:Arial,Helvetica,sans-serif;color:#29243F;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${title} · Your code expires in ${minutes} minutes.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F3F2FA"><tr><td align="center" style="padding:32px 14px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">
<tr><td align="center" style="padding:0 0 24px;font-size:26px;font-weight:bold;letter-spacing:-1px;color:#29243F;"><span style="color:#7467E8;">Prep</span>Mate</td></tr>
<tr><td bgcolor="#FFFFFF" style="border:1px solid #E6E2F3;border-radius:20px;padding:32px 24px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
<tr><td align="center"><span style="display:inline-block;background:#EEEBFF;color:#5143C7;border-radius:24px;padding:9px 15px;font-size:11px;font-weight:bold;letter-spacing:1px;">${verify?'ACCOUNT VERIFICATION':'ACCOUNT SECURITY'}</span></td></tr>
<tr><td align="center" style="padding:18px 0 8px;font-size:27px;font-weight:bold;line-height:1.25;">${title}</td></tr>
<tr><td align="center" style="font-size:14px;line-height:1.6;color:#6B657D;padding-bottom:26px;">${intro}</td></tr>
<tr><td style="font-size:15px;line-height:1.7;padding-bottom:20px;">${escapeHtml(greeting)}<br>${instruction}</td></tr>
<tr><td align="center" bgcolor="#F5F3FF" style="border:1px solid #E4DFFF;border-radius:14px;padding:24px 8px;"><div style="font-size:11px;font-weight:bold;letter-spacing:1.4px;color:#5143C7;">YOUR ${verify?'VERIFICATION':'RESET'} CODE</div><div style="font-size:34px;font-weight:bold;letter-spacing:5px;color:#5143C7;padding:12px 0;white-space:nowrap;">${escapeHtml(code)}</div><div style="font-size:12px;color:#6B657D;">Valid for ${minutes} minutes</div></td></tr>
<tr><td style="padding:22px 0;font-size:13px;line-height:1.6;color:#6B657D;">For your security, never share this code with anyone.</td></tr>
<tr><td style="border-top:1px solid #EAE7F2;padding-top:20px;font-size:13px;line-height:1.7;color:#6B657D;">Didn't request this code? You can safely ignore this email.<br><br><span style="color:#29243F;">Happy learning,<br><strong>The PrepMate Team</strong></span></td></tr>
</table></td></tr><tr><td align="center" style="padding:24px 8px 0;color:#7467E8;font-size:13px;font-weight:bold;">Learn smarter. Prepare better.</td></tr><tr><td align="center" style="padding:8px;color:#777184;font-size:11px;">&copy; ${new Date().getFullYear()} PrepMate · Your academic companion</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: `PrepMate — ${title}`, text, html };
}
