// src/pages/EditProfile.jsx
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import GeneralPage from "./GeneralPage";
import { UserRound, Camera, ShieldCheck, ShieldAlert, LockKeyhole, Trash2, Save, RotateCcw, Mail, Link2, Check, ArrowRight, Sparkles, Eye, EyeOff, X, Loader2, AlertTriangle, Upload } from "lucide-react";
import { AppContent } from "../context/AppContext.jsx";
import { useNavigate } from "react-router-dom";

const EditProfile = () => {
  const { backendUrl, userData, getUserData, setUserData } = useContext(AppContent);
  const navigate = useNavigate();

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [handles, setHandles] = useState({ leetcode: "", cf: "", gfg: "" });

  // Photo upload
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  // For password strength UI
  const [pwScore, setPwScore] = useState(0);
  const MIN_ACCEPTABLE_SCORE = 2; // match your signup rule

  // verification / otp UI state
  const [verifying, setVerifying] = useState(false);
  const [showOtpField, setShowOtpField] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpSentAt, setOtpSentAt] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Danger Zone modal
  const [openDelete, setOpenDelete] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Load existing user info
  useEffect(() => {
    if (userData) {
      setName(userData.name || "");
      setEmail(userData.email || "");
      setBio(userData.bio || "");
      setHandles({
        leetcode: userData.handles?.leetcode || "",
        cf: userData.handles?.cf || "",
        gfg: userData.handles?.gfg || "",
      });
      if (userData.avatarUrl) setPhotoPreview(userData.avatarUrl);
    } else {
      getUserData?.().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData]);

  // Password strength calculator
  const calculatePasswordScore = (pw) => {
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[a-z]/.test(pw)) score += 1;
    if (/[A-Z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
    if (score < 0) score = 0;
    if (score > 4) score = 4;
    return score;
  };

  useEffect(() => {
    setPwScore(calculatePasswordScore(newPassword));
  }, [newPassword]);

  // OTP resend countdown timer
  useEffect(() => {
    let tid;
    if (resendCooldown > 0) {
      tid = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    }
    return () => clearTimeout(tid);
  }, [resendCooldown]);

  // Photo chooser
  const onPhotoChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    setPhotoFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  // Submit profile (name, bio, handles, photo)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData();
      form.append("name", name);
      form.append("bio", bio);
      form.append("handles", JSON.stringify(handles));
      if (photoFile) form.append("avatar", photoFile);

      const resp = await axios.put(
        `${backendUrl}/api/user/update-profile`,
        form,
        { withCredentials: true, headers: { "Content-Type": "multipart/form-data" } }
      );

      if (resp?.data?.success) {
        toast.success("Profile updated");
        if (resp.data.user) {
          try {
            setUserData?.(resp.data.user);
          } catch {}
        } else {
          await getUserData?.();
        }
      } else {
        toast.error(resp?.data?.message || "Failed to update profile");
      }
    } catch (err) {
      console.error("update-profile error:", err);
      toast.error(err?.response?.data?.message || err.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  // Change password handler
  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error("Please fill all password fields");
    }
    if (newPassword !== confirmPassword) {
      return toast.error("New password and confirm do not match");
    }
    const score = calculatePasswordScore(newPassword);
    if (score < MIN_ACCEPTABLE_SCORE) {
      return toast.error("Choose a stronger password (minimum strength required).");
    }
    if (newPassword.length < 8) {
      return toast.error("New password should be at least 8 characters");
    }

    setPwLoading(true);
    try {
      const resp = await axios.post(
        `${backendUrl}/api/user/change-password`,
        { currentPassword, newPassword },
        { withCredentials: true }
      );

      if (resp?.data?.success) {
        toast.success("Password changed successfully");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(resp?.data?.message || "Password change failed");
      }
    } catch (err) {
      console.error("change-password error:", err);
      toast.error(err?.response?.data?.message || err.message || "Change failed");
    } finally {
      setPwLoading(false);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    try {
      const resp = await axios.post(
        `${backendUrl}/api/user/remove-avatar`,
        {},
        { withCredentials: true }
      );
      if (resp?.data?.success) {
        toast.success("Avatar removed");
        await getUserData?.();
      } else {
        toast.error(resp?.data?.message || "Could not remove avatar");
      }
    } catch (err) {
      console.error("remove-avatar error:", err);
      toast.error("Could not remove avatar");
    }
  };

  // Send OTP
  const handleSendOtp = async () => {
    if (!userData?.id) return toast.error("User not loaded");
    try {
      setVerifying(true);
      const sendResp = await axios.post(
        `${backendUrl}/api/auth/send-verify-otp`,
        { userId: userData.id },
        { withCredentials: true }
      );

      if (!sendResp?.data?.success) {
        toast.error(sendResp?.data?.message || "Failed to send verification OTP");
        setVerifying(false);
        return;
      }

      toast.success("Verification OTP sent to your email.");
      setShowOtpField(true);
      setOtpInput("");
      setOtpSentAt(Date.now());
      setResendCooldown(30);
    } catch (err) {
      console.error("send-verify-otp error:", err);
      toast.error(err?.response?.data?.message || err.message || "Verification error");
    } finally {
      setVerifying(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    if (!userData?.id) return toast.error("User not loaded");
    if (!otpInput || otpInput.trim().length === 0) return toast.error("Enter the OTP");
    try {
      setVerifying(true);
      const verifyResp = await axios.post(
        `${backendUrl}/api/auth/verify-account`,
        { userId: userData.id, OTP: otpInput.trim() },
        { withCredentials: true }
      );

      if (verifyResp?.data?.success) {
        toast.success("Account verified ✅");
        setShowOtpField(false);
        setOtpInput("");
        await getUserData?.();
      } else {
        toast.error(verifyResp?.data?.message || "Verification failed");
      }
    } catch (err) {
      console.error("verify-account error:", err);
      toast.error(err?.response?.data?.message || err.message || "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    await handleSendOtp();
  };

  // helper to render strength bar color/label
  const pwLabel = (score) => {
    switch (score) {
      case 0:
        return "Very weak";
      case 1:
        return "Weak";
      case 2:
        return "Okay";
      case 3:
        return "Strong";
      case 4:
        return "Very strong";
      default:
        return "";
    }
  };

  const pwBarClass = (index) => {
    if (pwScore >= index) {
      if (pwScore <= 1) return "bg-red-500";
      if (pwScore === 2) return "bg-yellow-400";
      if (pwScore === 3) return "bg-green-400";
      return "bg-green-600";
    }
    return "bg-gray-200";
  };

  const isVerified = Boolean(userData?.isAccountVerified);

  // Hard delete
  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") {
      toast.error("Type DELETE to confirm");
      return;
    }
    try {
      setDeleting(true);
      await axios.delete(`${backendUrl}/api/user/me`, { withCredentials: true });
      toast.success("Your account and all data have been deleted.");
      // Clear any local caches/state
      localStorage.clear();
      sessionStorage.clear();
      setUserData?.(null);
      // Redirect out
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("delete account error:", err);
      toast.error(err?.response?.data?.message || "Failed to delete account");
    } finally {
      setDeleting(false);
      setOpenDelete(false);
      setDeleteConfirm("");
    }
  };

  const revertProfile = () => {
    setName(userData?.name || ""); setEmail(userData?.email || ""); setBio(userData?.bio || "");
    setHandles({ leetcode: userData?.handles?.leetcode || "", cf: userData?.handles?.cf || "", gfg: userData?.handles?.gfg || "" });
    setPhotoFile(null); setPhotoPreview(userData?.avatarUrl || null);
    toast.success("Unsaved changes reverted");
  };
  const initials = (name || userData?.name || "U").trim().split(/\s+/).slice(0,2).map(v => v[0]).join("").toUpperCase();
  return (
    <GeneralPage title="Edit Profile">
      <div data-pm-profile className="pmep">
        <div className="pmep-compact-header">
          <div className="pmep-hero-copy">
            <div className="pmep-kicker"><Sparkles size={13}/> YOUR PERSONAL SPACE</div>
            <h2>Your profile, <span>your story.</span></h2>
            <p>Manage your profile, coding handles, and account security in one place.</p>
          </div>
          <div className="pmep-compact-links" aria-label="Account sections">
            <span><UserRound size={13}/> Personal details</span>
            <span><ShieldCheck size={13}/> Account security</span>
          </div>
        </div>
        <div className="pmep-grid">
          <div className="pmep-main">
            <form onSubmit={handleSaveProfile} className="pmep-card">
              <div className="pmep-card-head"><div className="pmep-head-icon"><UserRound size={21}/></div><div><h3>Personal information</h3><p>How others see you on PrepMate.</p></div></div>
              <div className="pmep-card-body">
                <div className="pmep-avatar-row"><div className="pmep-avatar">{photoPreview ? <img src={photoPreview} alt="Profile avatar"/> : <span>{initials}</span>}</div>
                  <div className="pmep-avatar-actions"><strong>Profile photo</strong><p>Choose an image that feels like you.</p><div className="pmep-action-row"><label className="pmep-outline"><Camera size={15}/> Change photo<input type="file" accept="image/*" onChange={onPhotoChange} className="sr-only"/></label><button type="button" className="pmep-text-btn" onClick={handleRemoveAvatar} disabled={!photoPreview}>Remove photo</button></div></div>
                </div>
                <div className="pmep-two"><div className="pmep-field"><label htmlFor="pmep-name">Full name</label><input id="pmep-name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name"/></div>
                <div className="pmep-field"><label htmlFor="pmep-email">Email address</label><div className="pmep-input-icon"><Mail size={16}/><input id="pmep-email" value={email} readOnly aria-readonly="true"/></div></div></div>
                <div className="pmep-verification">{isVerified ? <><ShieldCheck size={19}/><div><strong>Email verified</strong><p>Your account email has been verified.</p></div><span className="pmep-status">Verified</span></> : <><ShieldAlert size={19}/><div><strong>Verify your email</strong><p>Confirm your email address to secure your account.</p></div><button type="button" className="pmep-small-primary" disabled={verifying} onClick={handleSendOtp}>{verifying ? "Sending..." : "Send OTP"}</button></>}</div>
                {!isVerified && showOtpField && <div className="pmep-otp"><strong>Enter verification code</strong><p>Enter the code sent to your email.</p><div className="pmep-otp-row"><input aria-label="Verification OTP" value={otpInput} onChange={e=>setOtpInput(e.target.value)} placeholder="Verification code"/><button type="button" className="pmep-small-primary" onClick={handleVerifyOtp} disabled={verifying || !otpInput.trim()}>{verifying ? "Verifying..." : "Verify"}</button></div><div className="pmep-otp-bottom">{resendCooldown > 0 ? <span>Resend in {resendCooldown}s</span> : <button type="button" disabled={verifying} onClick={handleResendOtp}>Resend code</button>}<button type="button" onClick={()=>{setShowOtpField(false);setOtpInput("");}}>Cancel</button></div></div>}
                <p className="pmep-email-note">Need a different email? <button type="button" onClick={()=>navigate("/profile")}>Manage email settings <ArrowRight size={13}/></button></p>
                <div className="pmep-field pmep-bio"><label htmlFor="pmep-bio">About you <span>Optional</span></label><textarea id="pmep-bio" rows={4} value={bio} onChange={e=>setBio(e.target.value)} placeholder="A little about your interests, goals, or what you're learning..."/></div>
              </div>
              <div className="pmep-subsection"><div className="pmep-subsection-title"><span className="pmep-head-icon small"><Link2 size={18}/></span><div><h4>Coding profiles</h4><p>Connect your competitive programming identities.</p></div></div><div className="pmep-handles">{[{key:"leetcode",label:"LeetCode",placeholder:"leetcode_username"},{key:"cf",label:"Codeforces",placeholder:"codeforces_username"},{key:"gfg",label:"GeeksforGeeks",placeholder:"gfg_username"}].map(item=><div className="pmep-field" key={item.key}><label htmlFor={`pmep-${item.key}`}>{item.label}</label><div className="pmep-input-icon"><Link2 size={16}/><input id={`pmep-${item.key}`} value={handles[item.key]} onChange={e=>setHandles(prev=>({...prev,[item.key]:e.target.value}))} placeholder={item.placeholder}/></div></div>)}</div></div>
              <div className="pmep-card-footer"><button type="button" className="pmep-outline" onClick={revertProfile} disabled={saving}><RotateCcw size={16}/> Revert changes</button><button className="pmep-primary" type="submit" disabled={saving}>{saving?<Loader2 size={17} className="animate-spin"/>:<Save size={17}/>} {saving?"Saving...":"Save changes"}</button></div>
            </form>
            <section className="pmep-card"><div className="pmep-card-head"><div className="pmep-head-icon"><LockKeyhole size={21}/></div><div><h3>Password & security</h3><p>Keep your PrepMate account protected.</p></div></div><form onSubmit={handleChangePassword} className="pmep-card-body"><div className="pmep-password-top"><div><strong>Change your password</strong><p>Use a unique password you don't use elsewhere.</p></div><button type="button" className="pmep-text-btn" onClick={()=>setShowPasswords(v=>!v)}>{showPasswords?<EyeOff size={16}/>:<Eye size={16}/>} {showPasswords?"Hide":"Show"} passwords</button></div>
              <div className="pmep-field"><label htmlFor="pmep-current">Current password</label><input id="pmep-current" type={showPasswords?"text":"password"} autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} placeholder="Enter current password"/></div>
              <div className="pmep-two"><div className="pmep-field"><label htmlFor="pmep-new">New password</label><input id="pmep-new" type={showPasswords?"text":"password"} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/></div><div className="pmep-field"><label htmlFor="pmep-confirm">Confirm new password</label><input id="pmep-confirm" type={showPasswords?"text":"password"} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Repeat new password"/>{confirmPassword && confirmPassword!==newPassword && <small className="pmep-error">Passwords don't match.</small>}</div></div>
              <div className="pmep-strength"><div className="pmep-strength-label"><span>Password strength</span><strong>{newPassword?pwLabel(pwScore):"Not entered"}</strong></div><div className="pmep-strength-bars">{[1,2,3,4].map(i=><span key={i} className={pwBarClass(i)}/>)}</div><p>Use at least 8 characters with a mix of uppercase, lowercase, and numbers or symbols.</p></div>
              <div className="pmep-password-footer"><button type="button" className="pmep-outline" onClick={()=>{setCurrentPassword("");setNewPassword("");setConfirmPassword("");}}>Clear</button><button type="submit" className="pmep-primary" disabled={pwLoading||!currentPassword||!newPassword||!confirmPassword||newPassword!==confirmPassword||pwScore<MIN_ACCEPTABLE_SCORE||newPassword.length<8}>{pwLoading?<Loader2 size={16} className="animate-spin"/>:<LockKeyhole size={16}/>} {pwLoading?"Updating...":"Update password"}</button></div>
              </form></section>
            <section className="pmep-danger"><div className="pmep-danger-heading"><span><AlertTriangle size={21}/></span><div><h3>Danger zone</h3><p>Irreversible account actions</p></div></div><div className="pmep-danger-body"><div><strong>Delete your account</strong><p>Permanently delete your profile and associated data. This cannot be undone.</p></div><button type="button" className="pmep-danger-btn" onClick={()=>setOpenDelete(true)}><Trash2 size={16}/> Delete account</button></div></section>
          </div>
          <aside className="pmep-aside"><div className="pmep-side-card pmep-side-highlight"><div className="pmep-side-icon"><Sparkles size={23}/></div><h3>A profile that's all you.</h3><p>Make it easy for your fellow learners to know who you are and what you're building.</p><div className="pmep-side-quote">Small updates, stronger connections. ✦</div></div><div className="pmep-side-card"><h4>Profile checklist</h4>{[{label:"Add your name",done:!!name.trim()},{label:"Upload a profile picture",done:!!photoPreview},{label:"Write a short bio",done:!!bio.trim()},{label:"Link a coding profile",done:Object.values(handles).some(Boolean)},{label:"Verify your email",done:isVerified}].map((item,i)=><div className="pmep-check" key={i}><span className={item.done?"done":""}>{item.done?<Check size={13}/>:""}</span><p>{item.label}</p></div>)}</div><div className="pmep-side-privacy"><ShieldCheck size={19}/><p>Your profile changes are saved through PrepMate's existing account API.</p></div></aside>
        </div>
        {openDelete && <div className="pmep-modal" role="presentation"><div className="pmep-modal-backdrop" onClick={()=>!deleting&&setOpenDelete(false)}/><div className="pmep-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="pmep-delete-title"><div className="pmep-modal-danger-icon"><Trash2 size={25}/></div><h3 id="pmep-delete-title">Delete your account?</h3><p>This permanently removes your account and associated data. This action cannot be undone.</p><label htmlFor="pmep-delete-input">Type <strong>DELETE</strong> to confirm</label><input id="pmep-delete-input" autoFocus value={deleteConfirm} disabled={deleting} onChange={e=>setDeleteConfirm(e.target.value)} placeholder="DELETE"/><div className="pmep-modal-actions"><button type="button" className="pmep-outline" disabled={deleting} onClick={()=>{setOpenDelete(false);setDeleteConfirm("");}}>Cancel</button><button type="button" className="pmep-danger-btn" disabled={deleting||deleteConfirm!=="DELETE"} onClick={handleDeleteAccount}>{deleting?<Loader2 size={16} className="animate-spin"/>:<Trash2 size={16}/>} {deleting?"Deleting...":"Delete permanently"}</button></div></div></div>}
        <style>{`
        [data-pm-profile]{--ep-card:#fff;--ep-soft:#F8F7FF;--ep-border:#E9E7F2;--ep-text:#29253F;--ep-muted:#817D94;color:var(--ep-text)}
        :root[data-theme="dark"] [data-pm-profile]{--ep-card:#202235;--ep-soft:#282A40;--ep-border:#3A3B52;--ep-text:#F3F1FF;--ep-muted:#B5B2CB}
        [data-pm-profile] .pmep-hero{position:relative;overflow:hidden;padding:36px clamp(22px,4vw,45px);border:1px solid #E4DDFF;border-radius:22px;background:linear-gradient(112deg,#F0EDFF,#FAF8FF 60%,#E7F8F0);color:#28243F}
        [data-pm-profile] .pmep-hero-copy{position:relative;z-index:1;max-width:600px}
        [data-pm-profile] .pmep-kicker{display:flex;align-items:center;gap:7px;color:#7467E8;font-size:10px;font-weight:900;letter-spacing:.14em}
        [data-pm-profile] .pmep-hero h2{margin:17px 0 10px;font-size:clamp(30px,3.8vw,43px);font-weight:900;letter-spacing:-.045em;line-height:1.2}
        [data-pm-profile] .pmep-hero h2 span{color:#7467E8}
        [data-pm-profile] .pmep-hero-copy>p{max-width:480px;color:#77728F;font-size:14px;line-height:1.8}
        [data-pm-profile] .pmep-hero-badges{display:flex;flex-wrap:wrap;gap:9px;margin-top:20px}
        [data-pm-profile] .pmep-hero-badges span{display:flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid #E7E1FF;border-radius:99px;background:#FFFFFFC0;color:#6A608E;font-size:11px;font-weight:800}
        [data-pm-profile] .pmep-hero-art{position:absolute;right:7%;top:50%;width:210px;height:210px;transform:translateY(-50%);display:grid;place-items:center}
        [data-pm-profile] .pmep-orbit{position:absolute;border:1px solid #D7CDFF;border-radius:50%}.pmep-orbit.outer{inset:0}.pmep-orbit.inner{inset:25px}
        [data-pm-profile] .pmep-art-icon{display:grid;place-items:center;width:119px;height:119px;transform:rotate(-9deg);border-radius:33px;background:linear-gradient(135deg,#E0D8FF,#fff);color:#7467E8;box-shadow:0 20px 35px #7467E82C}
        [data-pm-profile] .pmep-grid{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;align-items:start;margin-top:23px}
        [data-pm-profile] .pmep-main{display:grid;gap:20px;min-width:0}
        [data-pm-profile] .pmep-card,[data-pm-profile] .pmep-side-card{overflow:hidden;border:1px solid var(--ep-border);border-radius:19px;background:var(--ep-card);box-shadow:0 5px 25px #322D640B}
        [data-pm-profile] .pmep-card-head{display:flex;align-items:center;gap:13px;padding:22px 25px;border-bottom:1px solid var(--ep-border)}
        [data-pm-profile] .pmep-head-icon{display:grid;place-items:center;flex-shrink:0;width:44px;height:44px;border-radius:13px;background:#EEEAFE;color:#7467E8}
        [data-pm-profile] .pmep-head-icon.small{width:37px;height:37px}
        [data-pm-profile] .pmep-card-head h3{font-size:18px;font-weight:900;letter-spacing:-.025em}
        [data-pm-profile] .pmep-card-head p,[data-pm-profile] .pmep-subsection-title p{margin-top:3px;color:var(--ep-muted);font-size:12px}
        [data-pm-profile] .pmep-card-body{padding:25px}
        [data-pm-profile] .pmep-avatar-row{display:flex;align-items:center;gap:20px;margin-bottom:25px;padding-bottom:25px;border-bottom:1px solid var(--ep-border)}
        [data-pm-profile] .pmep-avatar{display:grid;place-items:center;flex-shrink:0;width:94px;height:94px;overflow:hidden;border:4px solid var(--ep-card);outline:1px solid var(--ep-border);border-radius:25px;background:linear-gradient(135deg,#DDD5FF,#F5F1FF);color:#7467E8;font-size:30px;font-weight:900}
        [data-pm-profile] .pmep-avatar img{width:100%;height:100%;object-fit:cover}
        [data-pm-profile] .pmep-avatar-actions strong{font-size:13px;font-weight:900}
        [data-pm-profile] .pmep-avatar-actions p{margin-top:4px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-action-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px}
        [data-pm-profile] .pmep-outline,[data-pm-profile] .pmep-primary,[data-pm-profile] .pmep-danger-btn,[data-pm-profile] .pmep-small-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:10px;padding:11px 14px;font-size:12px;font-weight:900;cursor:pointer}
        [data-pm-profile] .pmep-outline{border:1px solid var(--ep-border);background:var(--ep-card);color:var(--ep-text)}
        [data-pm-profile] .pmep-primary,[data-pm-profile] .pmep-small-primary{background:#7467E8;color:#fff}
        [data-pm-profile] .pmep-primary:hover,[data-pm-profile] .pmep-small-primary:hover{background:#6356D7}
        [data-pm-profile] button:disabled{opacity:.5;cursor:not-allowed}
        [data-pm-profile] .pmep-text-btn{display:inline-flex;align-items:center;gap:6px;color:#7467E8;font-size:11px;font-weight:800}
        [data-pm-profile] .pmep-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
        [data-pm-profile] .pmep-field{min-width:0;margin-bottom:17px}
        [data-pm-profile] .pmep-field>label{display:block;margin-bottom:8px;font-size:12px;font-weight:900}
        [data-pm-profile] .pmep-field>label span{margin-left:5px;color:var(--ep-muted);font-weight:500}
        [data-pm-profile] .pmep-field input,[data-pm-profile] .pmep-field textarea,[data-pm-profile] .pmep-otp input,[data-pm-profile] .pmep-modal-dialog input{width:100%;border:1px solid var(--ep-border);border-radius:10px;background:var(--ep-soft);padding:12px 13px;outline:0;color:var(--ep-text);font-size:12px}
        [data-pm-profile] .pmep-field input:focus,[data-pm-profile] .pmep-field textarea:focus,[data-pm-profile] .pmep-otp input:focus{border-color:#7467E8;box-shadow:0 0 0 3px #7467E81B}
        [data-pm-profile] .pmep-field input[readonly]{opacity:.75;cursor:not-allowed}
        [data-pm-profile] .pmep-field textarea{resize:vertical;line-height:1.7}
        [data-pm-profile] .pmep-field input::placeholder,[data-pm-profile] .pmep-field textarea::placeholder{color:var(--ep-muted)}
        [data-pm-profile] .pmep-input-icon{position:relative}
        [data-pm-profile] .pmep-input-icon>svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--ep-muted)}
        [data-pm-profile] .pmep-input-icon input{padding-left:38px}
        [data-pm-profile] .pmep-verification{display:flex;align-items:center;gap:11px;margin-bottom:13px;padding:12px 14px;border:1px solid var(--ep-border);border-radius:11px;background:var(--ep-soft)}
        [data-pm-profile] .pmep-verification>svg{flex-shrink:0;color:#29956C}
        [data-pm-profile] .pmep-verification>div{flex:1;min-width:0}
        [data-pm-profile] .pmep-verification strong{font-size:12px;font-weight:900}
        [data-pm-profile] .pmep-verification p{margin-top:2px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-status{padding:5px 9px;border-radius:99px;background:#DDF4E7;color:#24845E;font-size:10px;font-weight:900}
        [data-pm-profile] .pmep-small-primary{padding:9px 12px;white-space:nowrap}
        [data-pm-profile] .pmep-email-note{margin:8px 0 21px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-email-note button{display:inline-flex;align-items:center;gap:3px;color:#7467E8;font-weight:900}
        [data-pm-profile] .pmep-bio{margin-bottom:0}
        [data-pm-profile] .pmep-otp{margin-bottom:15px;padding:16px;border:1px solid var(--ep-border);border-radius:11px;background:var(--ep-soft)}
        [data-pm-profile] .pmep-otp>strong{font-size:12px}.pmep-otp>p{margin:5px 0 12px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-otp-row{display:flex;gap:8px}
        [data-pm-profile] .pmep-otp-bottom{display:flex;justify-content:space-between;gap:10px;margin-top:10px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-otp-bottom button{color:#7467E8;font-weight:800}
        [data-pm-profile] .pmep-subsection{padding:22px 25px;border-top:1px solid var(--ep-border)}
        [data-pm-profile] .pmep-subsection-title{display:flex;align-items:center;gap:11px;margin-bottom:18px}
        [data-pm-profile] .pmep-subsection-title h4{font-size:14px;font-weight:900}
        [data-pm-profile] .pmep-handles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
        [data-pm-profile] .pmep-handles .pmep-field{margin-bottom:0}
        [data-pm-profile] .pmep-card-footer{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;padding:18px 25px;border-top:1px solid var(--ep-border);background:var(--ep-soft)}
        [data-pm-profile] .pmep-password-top{display:flex;justify-content:space-between;align-items:start;gap:10px;margin-bottom:20px}
        [data-pm-profile] .pmep-password-top strong{font-size:13px;font-weight:900}
        [data-pm-profile] .pmep-password-top p{margin-top:4px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-strength{padding:13px;border:1px solid var(--ep-border);border-radius:11px;background:var(--ep-soft)}
        [data-pm-profile] .pmep-strength-label{display:flex;justify-content:space-between;font-size:11px}.pmep-strength-label strong{font-weight:900}
        [data-pm-profile] .pmep-strength-bars{display:flex;gap:5px;margin-top:9px}.pmep-strength-bars span{height:6px;flex:1;border-radius:99px;background:#E2DFE9}
        [data-pm-profile] .pmep-strength-bars .bg-red-500{background:#E75A66}.pmep-strength-bars .bg-yellow-400{background:#F3C05C}.pmep-strength-bars .bg-green-400{background:#61BCA0}.pmep-strength-bars .bg-green-600{background:#29956C}
        [data-pm-profile] .pmep-strength p{margin-top:9px;color:var(--ep-muted);font-size:10px;line-height:1.6}
        [data-pm-profile] .pmep-password-footer{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
        [data-pm-profile] .pmep-error{display:block;margin-top:5px;color:#D34F60;font-size:11px}
        [data-pm-profile] .pmep-danger{overflow:hidden;border:1px solid #F2C8CF;border-radius:18px;background:var(--ep-card)}
        [data-pm-profile] .pmep-danger-heading{display:flex;align-items:center;gap:12px;padding:20px 24px;border-bottom:1px solid #F4DEE2}
        [data-pm-profile] .pmep-danger-heading>span{display:grid;place-items:center;width:41px;height:41px;border-radius:12px;background:#FCEBED;color:#C8495C}
        [data-pm-profile] .pmep-danger-heading h3{font-size:17px;font-weight:900;color:#C8495C}.pmep-danger-heading p{margin-top:3px;color:var(--ep-muted);font-size:11px}
        [data-pm-profile] .pmep-danger-body{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:22px 24px}
        [data-pm-profile] .pmep-danger-body strong{font-size:13px;font-weight:900}.pmep-danger-body p{max-width:430px;margin-top:5px;color:var(--ep-muted);font-size:11px;line-height:1.6}
        [data-pm-profile] .pmep-danger-btn{background:#D54F62;color:white;white-space:nowrap}
        [data-pm-profile] .pmep-danger-btn:hover:not(:disabled){background:#B83B4F}
        [data-pm-profile] .pmep-aside{display:grid;gap:15px}
        [data-pm-profile] .pmep-side-card{padding:22px}
        [data-pm-profile] .pmep-side-highlight{background:linear-gradient(155deg,#F1EDFF,#FBFAFF);border-color:#E4DDFF;color:#28243F}
        [data-pm-profile] .pmep-side-icon{display:grid;place-items:center;width:45px;height:45px;border-radius:14px;background:#E2DCFF;color:#7467E8}
        [data-pm-profile] .pmep-side-highlight h3{margin-top:19px;font-size:21px;font-weight:900;letter-spacing:-.03em}
        [data-pm-profile] .pmep-side-highlight p{margin-top:10px;color:#77728F;font-size:12px;line-height:1.7}
        [data-pm-profile] .pmep-side-quote{margin-top:22px;padding:14px;border-radius:11px;background:#FFFFFFBB;color:#70638E;font-size:12px;font-style:italic}
        [data-pm-profile] .pmep-side-card h4{margin-bottom:18px;font-size:14px;font-weight:900}
        [data-pm-profile] .pmep-check{display:flex;align-items:center;gap:10px;margin-top:14px}
        [data-pm-profile] .pmep-check>span{display:grid;place-items:center;width:19px;height:19px;flex-shrink:0;border:1px solid var(--ep-border);border-radius:6px;color:#fff}
        [data-pm-profile] .pmep-check>span.done{background:#7467E8;border-color:#7467E8}
        [data-pm-profile] .pmep-check p{color:var(--ep-muted);font-size:12px}
        [data-pm-profile] .pmep-side-privacy{display:flex;align-items:flex-start;gap:9px;padding:13px;color:var(--ep-muted);font-size:11px;line-height:1.7}
        [data-pm-profile] .pmep-side-privacy svg{flex-shrink:0;color:#29956C}
        [data-pm-profile] .pmep-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px}
        [data-pm-profile] .pmep-modal-backdrop{position:absolute;inset:0;background:#151226AA;backdrop-filter:blur(4px)}
        [data-pm-profile] .pmep-modal-dialog{position:relative;width:100%;max-width:430px;padding:28px;border:1px solid var(--ep-border);border-radius:20px;background:var(--ep-card);box-shadow:0 20px 80px #0003}
        [data-pm-profile] .pmep-modal-danger-icon{display:grid;place-items:center;width:54px;height:54px;border-radius:15px;background:#FCEBED;color:#C8495C}
        [data-pm-profile] .pmep-modal-dialog h3{margin-top:17px;font-size:22px;font-weight:900}
        [data-pm-profile] .pmep-modal-dialog>p{margin:10px 0 20px;color:var(--ep-muted);font-size:12px;line-height:1.7}
        [data-pm-profile] .pmep-modal-dialog>label{display:block;margin-bottom:8px;font-size:12px}
        [data-pm-profile] .pmep-modal-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:20px}
        @media(max-width:1180px){[data-pm-profile] .pmep-grid{grid-template-columns:minmax(0,1fr) 225px}[data-pm-profile] .pmep-hero-art{right:2%;opacity:.6}}
        @media(max-width:860px){[data-pm-profile] .pmep-grid{grid-template-columns:1fr}[data-pm-profile] .pmep-aside{grid-template-columns:repeat(2,minmax(0,1fr))}[data-pm-profile] .pmep-side-privacy{grid-column:1/-1}[data-pm-profile] .pmep-hero-art{display:none}}
        @media(max-width:600px){[data-pm-profile] .pmep-hero{padding:27px 20px}[data-pm-profile] .pmep-card-head,[data-pm-profile] .pmep-card-body,[data-pm-profile] .pmep-subsection{padding:19px 16px}[data-pm-profile] .pmep-two,[data-pm-profile] .pmep-handles,[data-pm-profile] .pmep-aside{grid-template-columns:1fr}[data-pm-profile] .pmep-avatar-row{align-items:flex-start;gap:13px}[data-pm-profile] .pmep-avatar{width:76px;height:76px}[data-pm-profile] .pmep-card-footer{padding:15px}[data-pm-profile] .pmep-danger-body{align-items:flex-start;flex-direction:column}[data-pm-profile] .pmep-password-top{flex-direction:column}}
        /* Content-first header: smaller, no oversized illustration. */
        [data-pm-profile] .pmep-compact-header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:16px 20px;border:1px solid var(--ep-border);border-radius:15px;background:var(--ep-card)}
        [data-pm-profile] .pmep-compact-header .pmep-hero-copy{flex:1 1 310px;max-width:none}
        [data-pm-profile] .pmep-compact-header h2{margin:5px 0 3px;font-size:clamp(19px,2vw,25px);font-weight:900;letter-spacing:-.035em;line-height:1.25;color:var(--ep-text)}
        [data-pm-profile] .pmep-compact-header h2 span{color:#7467E8}
        [data-pm-profile] .pmep-compact-header .pmep-hero-copy>p{max-width:none;font-size:12px;line-height:1.5;color:var(--ep-muted)}
        [data-pm-profile] .pmep-compact-links{display:flex;gap:7px;flex-wrap:wrap}
        [data-pm-profile] .pmep-compact-links span{display:flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid var(--ep-border);border-radius:99px;background:var(--ep-soft);color:var(--ep-muted);font-size:10px;font-weight:800}
        [data-pm-profile] .pmep-grid{margin-top:13px}
        @media(max-width:600px){[data-pm-profile] .pmep-compact-header{padding:14px}}
        `}</style>
      </div>
    </GeneralPage>
  );
};

export default EditProfile;
