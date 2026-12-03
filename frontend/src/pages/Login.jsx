import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast, Toaster } from "react-hot-toast";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpenCheck, CalendarDays, Check, Eye, EyeOff, LockKeyhole, Mail, Moon, ShieldCheck, Sparkles, Sun, Target, UserRound, RefreshCw } from "lucide-react";
import logo from "../components/logo.png";
import { AppContent } from "../context/AppContext";

const emptyOtp = () => Array(6).fill("");
const emailValid = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
function strength(p) {
  const score = [p.length >= 8, /[a-z]/.test(p), /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  return { score, valid: score >= 2, label: !p ? "Enter a password" : score <= 1 ? "Weak" : score === 2 ? "Fair" : score === 3 ? "Good" : "Strong" };
}
function Meter({ value }) {
  const { score, label } = strength(value);
  return <div className="pm-meter"><div className="pm-meter-bars">{[1,2,3,4,5].map(n => <i key={n} style={{ background: n <= score ? ["", "#ed7777", "#efae60", "#dcb657", "#60b99b", "#3ca783"][score] : "var(--pm-border)" }} />)}</div><p>Password strength: <b>{label}</b> · Use 8+ characters and mixed characters.</p></div>;
}
function Field({ label, icon: Icon, value, onChange, type = "text", placeholder, autoComplete, accessory }) {
  return <label className="pm-field"><span>{label}</span><div className="pm-field-box"><Icon size={17} aria-hidden="true"/><input required value={value} onChange={onChange} type={type} placeholder={placeholder} autoComplete={autoComplete}/>{accessory}</div></label>;
}
function Otp({ value, onChange, disabled, label }) {
  const refs = useRef([]);
  const set = (next, focus) => { onChange(next); if (focus !== undefined) refs.current[focus]?.focus(); };
  return <div className="pm-otp" role="group" aria-label={label}>{value.map((digit, i) => <input key={i} ref={el => { refs.current[i] = el; }} value={digit} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`${label} digit ${i + 1}`} onChange={e => { const digits = e.target.value.replace(/\D/g, ""); const next = [...value]; if (digits.length > 1) digits.slice(0, 6 - i).split("").forEach((d, j) => { next[i + j] = d; }); else next[i] = digits; set(next, digits ? Math.min(5, i + Math.max(1, digits.length)) : undefined); }} onPaste={e => { e.preventDefault(); const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0,6); if (!digits) return; const next = emptyOtp(); digits.split("").forEach((d,j) => { next[j] = d; }); set(next, Math.min(5, digits.length)); }} onKeyDown={e => { if (e.key === "Backspace") { e.preventDefault(); const next = [...value]; const index = next[i] ? i : Math.max(0,i-1); next[index] = ""; set(next,index); } if (e.key === "ArrowLeft" && i > 0) { e.preventDefault(); refs.current[i-1]?.focus(); } if (e.key === "ArrowRight" && i < 5) { e.preventDefault(); refs.current[i+1]?.focus(); } }} />)}</div>;
}
export default function Login() {
  const { backendUrl, setisLoggedin, getUserData } = useContext(AppContent);
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") === "dark" ? "dark" : "light");
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [userId, setUserId] = useState(null);
  const [verifyDigits, setVerifyDigits] = useState(emptyOtp);
  const [resetDigits, setResetDigits] = useState(emptyOtp);
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const submittingOtp = useRef(false);
  const lastOtp = useRef("");
  useEffect(() => {
    const sync = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    sync(); const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  const toggleTheme = () => { const next = theme === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", next); document.documentElement.classList.toggle("dark", next === "dark"); localStorage.setItem("theme", next); setTheme(next); };
  const err = (e, fallback) => e?.response?.data?.message || fallback;
  const authenticated = async () => { try { await getUserData?.(); } catch (e) { console.warn("Profile refresh failed", e); } setisLoggedin(true); navigate("/chatbot", { replace: true }); };
  const switchMode = next => { setMode(next); lastOtp.current = ""; setShowPassword(false); };
  const submitAuth = async e => {
    e.preventDefault();
    if (!emailValid(email)) return toast.error("Enter a valid email address.");
    if (mode === "signup" && !name.trim()) return toast.error("Enter your name.");
    if (mode === "signup" && !strength(password).valid) return toast.error("Choose a stronger password.");
    setLoading(true);
    try {
      const signup = mode === "signup";
      const { data } = await axios.post(`${backendUrl}/api/auth/${signup ? "register" : "login"}`, signup ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password }, { withCredentials: true });
      if (!data?.success) return toast.error(data?.message || "Unable to continue.");
      if (signup) { setUserId(data?.user?.id || null); setVerifyDigits(emptyOtp()); lastOtp.current = ""; setMode("verify"); toast.success("Check your email for the verification code."); }
      else { toast.success("Welcome back!"); await authenticated(); }
    } catch (e) { toast.error(err(e, "Authentication failed.")); } finally { setLoading(false); }
  };
  const submitVerify = async e => {
    e?.preventDefault(); const otp = verifyDigits.join("");
    if (!userId) return toast.error("Verification session missing. Please sign up again.");
    if (!/^\d{6}$/.test(otp)) return toast.error("Enter the six-digit code.");
    if (submittingOtp.current || lastOtp.current === otp) return;
    submittingOtp.current = true; lastOtp.current = otp; setLoading(true);
    try { const { data } = await axios.post(`${backendUrl}/api/auth/verify-account`, { userId, OTP: otp }, { withCredentials: true }); if (!data?.success) { toast.error(data?.message || "Invalid code."); return; } toast.success("Email verified!"); await authenticated(); }
    catch (e) { toast.error(err(e, "Verification failed.")); } finally { submittingOtp.current = false; setLoading(false); }
  };
  useEffect(() => { if (mode !== "verify" || !/^\d{6}$/.test(verifyDigits.join(""))) return; const timer = setTimeout(() => submitVerify(), 350); return () => clearTimeout(timer); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mode, verifyDigits]);
  const resendVerify = async () => {
    if (!userId) return toast.error("Please sign up again."); setResending(true);
    try { const { data } = await axios.post(`${backendUrl}/api/auth/send-verify-otp`, { userId }, { withCredentials: true }); if (!data?.success) return toast.error(data?.message || "Unable to resend."); setVerifyDigits(emptyOtp()); lastOtp.current = ""; toast.success("New code sent."); }
    catch (e) { toast.error(err(e, "Unable to resend code.")); } finally { setResending(false); }
  };
  const sendReset = async e => {
    e?.preventDefault(); if (!emailValid(resetEmail)) return toast.error("Enter a valid email address."); setResending(true);
    try { const { data } = await axios.post(`${backendUrl}/api/auth/send-reset-otp`, { email: resetEmail.trim() }, { withCredentials: true }); if (!data?.success) return toast.error(data?.message || "Unable to send code."); setResetDigits(emptyOtp()); setMode("forgot-reset"); toast.success("Reset code sent."); }
    catch (e) { toast.error(err(e, "Unable to send code.")); } finally { setResending(false); }
  };
  const submitReset = async e => {
    e.preventDefault(); if (!/^\d{6}$/.test(resetDigits.join(""))) return toast.error("Enter the six-digit code."); if (!strength(newPassword).valid) return toast.error("Choose a stronger password."); if (newPassword !== confirmPassword) return toast.error("Passwords do not match."); setLoading(true);
    try { const { data } = await axios.post(`${backendUrl}/api/auth/reset-password`, { email: resetEmail.trim(), OTP: resetDigits.join(""), newPassword }, { withCredentials: true }); if (!data?.success) return toast.error(data?.message || "Reset failed."); toast.success("Password updated. Log in now."); setPassword(""); setNewPassword(""); setConfirmPassword(""); setResetDigits(emptyOtp()); setMode("login"); }
    catch (e) { toast.error(err(e, "Password reset failed.")); } finally { setLoading(false); }
  };
  const headings = { login: ["Welcome back!", "Ready to make today productive?"], signup: ["Create your account", "A better study routine starts here."], verify: ["Verify your email", `Enter the code sent to ${email}.`], "forgot-email": ["Forgot your password?", "We'll email you a code to get you back on track."], "forgot-reset": ["Set a new password", `Enter the code sent to ${resetEmail}.`] };
  const eye = (shown, setter) => <button type="button" className="pm-eye" onClick={() => setter(!shown)} aria-label={shown ? "Hide password" : "Show password"}>{shown ? <EyeOff size={17}/> : <Eye size={17}/>}</button>;
  return <div data-pm-auth className="pm-auth-root">
    <Toaster position="top-center"/>
    <div className="pm-auth-layout">
      <aside className="pm-auth-left">
        <div className="pm-auth-glow one"/><div className="pm-auth-glow two"/>
        <Link to="/" className="pm-auth-brand"><img src={logo} alt=""/>PrepMate</Link>
        <div className="pm-auth-promo">
          <span className="pm-auth-kicker"><Sparkles size={14}/> YOUR SPACE TO GROW</span>
          <h1>Big goals start with <em>small steps.</em></h1>
          <p>Turn study goals into a clear plan. Keep tasks, notes and your AI study assistant together in one calm workspace.</p>
          <div className="pm-auth-preview">
            <div className="pm-preview-heading"><div><small>YOUR STUDY SPACE</small><strong>Make progress, your way</strong></div><BookOpenCheck size={22}/></div>
            <div className="pm-preview-tiles"><div><CalendarDays size={20}/><b>Plan</b></div><div><Target size={20}/><b>Focus</b></div><div><Sparkles size={20}/><b>Grow</b></div></div>
            <div className="pm-preview-tasks">{["Set your study goals", "Organize your next steps", "Keep your momentum"].map((s,i) => <div key={s}><span><Check size={13}/></span>{s}<small>0{i+1}</small></div>)}</div>
          </div>
        </div>
        <p className="pm-auth-copyright">© {new Date().getFullYear()} PrepMate. Learn at your own pace.</p>
      </aside>
      <main className="pm-auth-right">
        <header className="pm-auth-top"><Link to="/" className="pm-auth-back"><ArrowLeft size={16}/><span>Back to home</span></Link><button type="button" className="pm-auth-theme" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>{theme === "dark" ? <Sun size={19}/> : <Moon size={19}/>}</button></header>
        <div className="pm-auth-center"><AnimatePresence mode="wait"><motion.div key={mode} className="pm-auth-form-wrap" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? {} : { opacity: 0, y: -6 }} transition={{ duration: .18 }}>
          <div className="pm-auth-heading"><span className="pm-auth-kicker"><Sparkles size={13}/> PREPMATE ACCOUNT</span><h2>{headings[mode][0]}</h2><p>{headings[mode][1]}</p></div>
          {(mode === "login" || mode === "signup") && <><div className="pm-auth-tabs" role="tablist" aria-label="Account access">{[{ id: "login", text: "Log in" }, { id: "signup", text: "Sign up" }].map(t => <button key={t.id} type="button" role="tab" aria-selected={mode === t.id} className={mode === t.id ? "active" : ""} onClick={() => switchMode(t.id)}>{t.text}</button>)}</div>
            <form className="pm-auth-form" onSubmit={submitAuth}>
              {mode === "signup" && <Field label="Full name" icon={UserRound} value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" autoComplete="name"/>}
              <Field label="Email address" icon={Mail} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/>
              <div><Field label="Password" icon={LockKeyhole} type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "Create a secure password" : "Enter your password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} accessory={eye(showPassword, setShowPassword)}/>{mode === "signup" && <Meter value={password}/>}</div>
              {mode === "login" && <button type="button" className="pm-auth-forgot" onClick={() => { setResetEmail(email); switchMode("forgot-email"); }}>Forgot password?</button>}
              <button className="pm-auth-primary" type="submit" disabled={loading}>{loading ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}{!loading && <ArrowRight size={17}/>}</button>
            </form><p className="pm-auth-switch">{mode === "signup" ? "Already have an account?" : "New to PrepMate?"} <button type="button" onClick={() => switchMode(mode === "signup" ? "login" : "signup")}>{mode === "signup" ? "Log in" : "Create an account"}</button></p></>}
          {mode === "verify" && <form className="pm-auth-form" onSubmit={submitVerify}><div className="pm-auth-symbol"><ShieldCheck size={23}/></div><Otp label="Verification code" value={verifyDigits} onChange={next => { setVerifyDigits(next); lastOtp.current = ""; }} disabled={loading}/><button type="submit" className="pm-auth-primary" disabled={loading || verifyDigits.join("").length !== 6}>{loading ? "Verifying..." : "Verify account"}</button><div className="pm-auth-actions"><button type="button" onClick={() => switchMode("signup")}>Back to sign up</button><button type="button" disabled={loading || resending} onClick={resendVerify}><RefreshCw size={14}/>{resending ? "Sending..." : "Resend code"}</button></div></form>}
          {mode === "forgot-email" && <form className="pm-auth-form" onSubmit={sendReset}><div className="pm-auth-symbol"><Mail size={23}/></div><Field label="Account email" icon={Mail} type="email" value={resetEmail} onChange={e => setResetEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/><button type="submit" className="pm-auth-primary" disabled={resending}>{resending ? "Sending..." : "Send reset code"}<ArrowRight size={17}/></button><div className="pm-auth-actions"><button type="button" onClick={() => switchMode("login")}><ArrowLeft size={14}/> Back to login</button></div></form>}
          {mode === "forgot-reset" && <form className="pm-auth-form" onSubmit={submitReset}><Otp label="Password reset code" value={resetDigits} onChange={setResetDigits} disabled={loading}/><div><Field label="New password" icon={LockKeyhole} type={showNew ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Create a new password" autoComplete="new-password" accessory={eye(showNew,setShowNew)}/><Meter value={newPassword}/></div><Field label="Confirm password" icon={LockKeyhole} type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" autoComplete="new-password" accessory={eye(showConfirm,setShowConfirm)}/><button type="submit" className="pm-auth-primary" disabled={loading}>{loading ? "Updating..." : "Reset password"}<ArrowRight size={17}/></button><div className="pm-auth-actions"><button type="button" onClick={() => switchMode("login")}>Cancel</button><button type="button" onClick={sendReset} disabled={resending || loading}><RefreshCw size={14}/>{resending ? "Sending..." : "Resend code"}</button></div></form>}
        </motion.div></AnimatePresence></div>
        <footer className="pm-auth-footer"><ShieldCheck size={13}/> Your study space, your account.</footer>
      </main>
    </div>
    <style>{`
      [data-pm-auth] { --pm-bg:#F8F7FF; --pm-card:#fff; --pm-field:#fff; --pm-text:#24243A; --pm-muted:#74738B; --pm-border:#E5E3F0; --pm-tab:#EEEAFE; --pm-tint:#EEEAFE; --pm-accent:#6659CC; }
      :root[data-theme="dark"] [data-pm-auth] { --pm-bg:#141522; --pm-card:#242539; --pm-field:#202235; --pm-text:#F3F1FF; --pm-muted:#B8B8CE; --pm-border:#3A3B51; --pm-tab:#202235; --pm-tint:#302D4E; --pm-accent:#B4A8FF; }
      [data-pm-auth], [data-pm-auth] * { box-sizing:border-box; }
      .pm-auth-root { height:100vh; height:100dvh; width:100%; overflow:hidden; background:var(--pm-bg); color:var(--pm-text); }
      .pm-auth-layout { display:flex; height:100%; max-width:1500px; margin:auto; min-height:0; }
      .pm-auth-left { width:48%; flex:none; height:100%; min-height:0; position:relative; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; background:#EEEAFE; color:#282443; padding:clamp(18px,3vh,36px) clamp(24px,3.5vw,54px); }
      .pm-auth-glow { position:absolute; pointer-events:none; border-radius:50%; filter:blur(45px); width:210px; height:210px; }
      .pm-auth-glow.one { background:#DDF4E7; top:22%; left:-100px; } .pm-auth-glow.two { background:#FFF0DF; bottom:0; right:-100px; }
      .pm-auth-brand { position:relative; z-index:1; display:flex; align-items:center; gap:9px; font-weight:800; font-size:22px; width:max-content; }
      .pm-auth-brand img { height:36px; width:36px; object-fit:contain; }
      .pm-auth-promo { position:relative; z-index:1; min-height:0; width:100%; max-width:510px; margin:auto 0; display:flex; flex-direction:column; justify-content:center; gap:clamp(8px,1.8vh,17px); }
      .pm-auth-kicker { display:inline-flex; align-items:center; gap:7px; width:max-content; max-width:100%; padding:6px 11px; border-radius:999px; background:var(--pm-tint); color:var(--pm-accent); font-size:10px; font-weight:800; letter-spacing:.06em; }
      .pm-auth-left .pm-auth-kicker { background:#fff9; color:#6659CB; }
      .pm-auth-promo h1 { font-size:clamp(25px,3vw,44px); line-height:1.13; font-weight:800; letter-spacing:-.04em; margin:0; }
      .pm-auth-promo h1 em { color:#7467E8; font-style:normal; }
      .pm-auth-promo > p { font-size:clamp(12px,1.15vw,15px); line-height:1.5; color:#65627C; margin:0; max-width:440px; }
      .pm-auth-preview { border:1px solid #ffffffcf; border-radius:22px; background:#ffffffdc; box-shadow:0 12px 38px #635bb91a; padding:clamp(12px,2vh,21px); display:flex; flex-direction:column; gap:clamp(8px,1.5vh,14px); min-height:0; }
      .pm-preview-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .pm-preview-heading small { display:block; font-size:9px; color:#8D88A2; font-weight:700; letter-spacing:.08em; }
      .pm-preview-heading strong { display:block; font-size:clamp(13px,1.3vw,17px); margin-top:3px; }
      .pm-preview-heading > svg { color:#7467E8; flex:none; }
      .pm-preview-tiles { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:9px; }
      .pm-preview-tiles > div { min-height:clamp(54px,9vh,82px); border-radius:13px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; color:#6659CB; font-size:12px; }
      .pm-preview-tiles > div:nth-child(1) { background:#EEEAFE; } .pm-preview-tiles > div:nth-child(2) { background:#DDF4E7; } .pm-preview-tiles > div:nth-child(3) { background:#FFF0DF; }
      .pm-preview-tasks { display:grid; gap:7px; }
      .pm-preview-tasks > div { display:flex; align-items:center; gap:9px; padding:clamp(6px,1vh,10px) 10px; border-radius:10px; background:#F8F7FF; font-size:clamp(10px,1vw,12px); font-weight:600; }
      .pm-preview-tasks span { width:22px; height:22px; flex:none; display:grid; place-items:center; border-radius:50%; background:#DDF4E7; color:#34836A; }
      .pm-preview-tasks small { margin-left:auto; color:#A4A0B5; }
      .pm-auth-copyright { position:relative; z-index:1; color:#817B9C; font-size:11px; margin:0; }
      .pm-auth-right { flex:1; min-width:0; height:100%; min-height:0; display:flex; flex-direction:column; padding:clamp(10px,1.6vh,18px) clamp(20px,4vw,70px); }
      .pm-auth-top { display:flex; justify-content:space-between; align-items:center; flex:none; }
      .pm-auth-back { display:inline-flex; gap:8px; align-items:center; font-size:12px; font-weight:700; color:var(--pm-muted); }
      .pm-auth-back:hover { color:var(--pm-accent); }
      .pm-auth-theme { height:34px; width:34px; display:grid; place-items:center; border:1px solid var(--pm-border); border-radius:10px; background:var(--pm-card); color:var(--pm-text); }
      .pm-auth-center { min-height:0; flex:1; display:flex; justify-content:center; align-items:center; width:100%; }
      .pm-auth-form-wrap { width:100%; max-width:410px; }
      .pm-auth-heading { margin-bottom:clamp(9px,2vh,20px); }
      .pm-auth-heading h2 { margin:clamp(7px,1.3vh,12px) 0 2px; font-size:clamp(23px,2.6vw,32px); font-weight:800; letter-spacing:-.035em; line-height:1.2; }
      .pm-auth-heading p { color:var(--pm-muted); font-size:12px; line-height:1.4; margin:4px 0 0; }
      .pm-auth-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; background:var(--pm-tab); padding:4px; border-radius:12px; margin-bottom:clamp(10px,2vh,18px); }
      .pm-auth-tabs button { border-radius:9px; padding:8px; font-size:12px; font-weight:750; color:var(--pm-muted); }
      .pm-auth-tabs button.active { color:var(--pm-text); background:var(--pm-card); box-shadow:0 1px 4px #00000010; }
      .pm-auth-form { display:flex; flex-direction:column; gap:clamp(9px,1.7vh,16px); }
      .pm-field { display:block; }
      .pm-field > span { display:block; font-size:12px; font-weight:750; margin-bottom:5px; }
      .pm-field-box { display:flex; height:clamp(36px,5.5vh,45px); align-items:center; gap:10px; border:1px solid var(--pm-border); border-radius:10px; padding:0 11px; background:var(--pm-field); color:var(--pm-muted); }
      .pm-field-box:focus-within { border-color:#7467E8; box-shadow:0 0 0 2px #7467E822; }
      [data-pm-auth] .pm-field-box input { min-width:0; width:100%; flex:1; border:0!important; outline:none!important; background:transparent!important; color:var(--pm-text)!important; font-size:12px; padding:0; height:100%; box-shadow:none!important; }
      .pm-field-box input::placeholder { color:var(--pm-muted)!important; }
      .pm-eye { display:grid; place-items:center; flex:none; color:var(--pm-muted); }
      .pm-meter { margin-top:7px; } .pm-meter-bars { display:grid; grid-template-columns:repeat(5,1fr); gap:5px; } .pm-meter-bars i { height:4px; border-radius:9px; }
      .pm-meter p { margin:5px 0 0; font-size:10px; line-height:1.3; color:var(--pm-muted); } .pm-meter b { color:var(--pm-text); }
      .pm-auth-forgot { align-self:flex-end; color:var(--pm-accent); font-size:12px; font-weight:750; margin-top:-4px; }
      .pm-auth-primary { display:flex; align-items:center; justify-content:center; gap:9px; width:100%; height:clamp(37px,5.7vh,46px); border-radius:10px; background:#7467E8; color:white; font-size:12px; font-weight:800; box-shadow:0 7px 18px #7467e833; }
      .pm-auth-primary:hover { background:#6356D7; } .pm-auth-primary:disabled { opacity:.55; cursor:wait; }
      .pm-auth-switch { text-align:center; color:var(--pm-muted); font-size:12px; margin:clamp(9px,1.7vh,17px) 0 0; }
      .pm-auth-switch button, .pm-auth-actions button:last-child { color:var(--pm-accent); font-weight:800; }
      .pm-auth-symbol { width:43px; height:43px; border-radius:12px; background:var(--pm-tint); color:var(--pm-accent); display:grid; place-items:center; }
      .pm-otp { display:flex; gap:7px; justify-content:space-between; }
      [data-pm-auth] .pm-otp input { width:15%; min-width:0; height:clamp(38px,6vh,48px); text-align:center; font-size:18px; font-weight:800; border:1px solid var(--pm-border)!important; border-radius:10px; background:var(--pm-field)!important; color:var(--pm-text)!important; outline:none; }
      [data-pm-auth] .pm-otp input:focus { border-color:#7467E8!important; }
      .pm-auth-actions { display:flex; justify-content:space-between; gap:12px; align-items:center; font-size:12px; } .pm-auth-actions button { display:inline-flex; align-items:center; gap:5px; color:var(--pm-muted); font-weight:700; }
      .pm-auth-footer { display:flex; align-items:center; justify-content:flex-end; gap:5px; flex:none; font-size:10px; color:var(--pm-muted); padding-top:4px; }
      [data-pm-auth] input:-webkit-autofill { -webkit-text-fill-color:var(--pm-text)!important; -webkit-box-shadow:0 0 0 1000px var(--pm-field) inset!important; }
      @media(max-width:1023px) { .pm-auth-left { display:none; } .pm-auth-right { padding-inline:clamp(18px,5vw,45px); } .pm-auth-back span { display:none; } .pm-auth-back::after { content:'PrepMate'; font-size:16px; font-weight:800; color:var(--pm-text); } }
      @media(max-height:700px) and (min-width:1024px) { .pm-auth-left { padding-top:13px; padding-bottom:13px; } .pm-auth-promo { gap:7px; } .pm-auth-promo h1 { font-size:clamp(24px,2.5vw,33px); } .pm-auth-promo > p { font-size:12px; line-height:1.3; } .pm-auth-preview { padding:10px; gap:7px; } .pm-preview-tiles > div { min-height:48px; } .pm-preview-tasks { gap:5px; } .pm-preview-tasks > div { padding:5px 8px; } .pm-auth-right { padding-top:7px; padding-bottom:7px; } .pm-auth-heading { margin-bottom:8px; } .pm-auth-tabs { margin-bottom:8px; } .pm-auth-form { gap:8px; } .pm-auth-switch { margin-top:8px; } }
      @media(max-height:560px) { .pm-auth-left .pm-auth-preview { display:none; } .pm-auth-left .pm-auth-promo { gap:12px; } .pm-auth-footer { display:none; } .pm-auth-heading .pm-auth-kicker { display:none; } .pm-auth-heading { margin-bottom:6px; } .pm-auth-heading h2 { margin-top:0; font-size:22px; } .pm-auth-heading p { font-size:11px; } .pm-auth-tabs { margin-bottom:7px; } .pm-auth-form { gap:7px; } .pm-auth-switch { margin-top:7px; } .pm-field-box { height:34px; } .pm-auth-primary { height:35px; } }
      @media(max-width:480px) { .pm-auth-right { padding:10px 17px; } .pm-auth-form-wrap { max-width:370px; } .pm-auth-heading h2 { font-size:26px; } }
    `}</style>
  </div>;
}
