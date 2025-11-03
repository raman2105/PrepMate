// src/pages/EditProfile.jsx
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import Navbar2 from "../components/Navbar2.jsx";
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

  return (
    <div className="min-h-screen bg-base-100">
      <Navbar2 />
      <main className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">Edit Profile</h1>
        <p className="text-sm mb-6 text-gray-500">
          Update your public profile, photo, and account password. Changing email requires verification.
        </p>

        <form onSubmit={handleSaveProfile} className="space-y-6">
          {/* Avatar & name row */}
          <div className="flex items-center gap-6">
            <div>
              <div className="w-28 h-28 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                {photoPreview ? (
                  <img src={photoPreview} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-2xl font-bold text-gray-600">
                    {(userData?.name || name || "U").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <label className="btn btn-sm btn-outline cursor-pointer">
                  Change Photo
                  <input type="file" accept="image/*" onChange={onPhotoChange} className="hidden" />
                </label>

                <button type="button" onClick={handleRemoveAvatar} className="btn btn-sm btn-ghost">
                  Remove
                </button>
              </div>
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium">Full name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2 border rounded-md mt-1"
              />

              <label className="block text-sm font-medium mt-4">Email (linked)</label>

              <div className="flex items-center gap-3">
                <input
                  value={email}
                  readOnly
                  className="w-full px-3 py-2 border rounded-md mt-1 bg-gray-50 cursor-not-allowed"
                />

                {/* Verified indicator / verify button */}
                {isVerified ? (
                  <div className="flex items-center gap-2 text-green-600 px-3 py-2 rounded-md border border-green-200 mt-1">
                    <span className="text-lg">✅</span>
                    <span className="text-sm font-medium">Verified</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className={`btn btn-sm btn-outline mt-1 ${verifying ? "opacity-60 pointer-events-none" : ""}`}
                    title="Send verification OTP to your email"
                  >
                    {verifying ? "Sending..." : "Verify account"}
                  </button>
                )}
              </div>

              <p className="text-xs text-gray-500 mt-2">
                To change your email, use the{" "}
                <button type="button" className="underline" onClick={() => navigate("/profile")}>
                  email settings
                </button>{" "}
                flow which will verify the new address.
              </p>

              {/* Inline OTP UI */}
              {!isVerified && showOtpField && (
                <div className="mt-3 p-3 border rounded-md bg-white shadow-sm">
                  <div className="text-sm font-medium mb-2">Enter verification OTP</div>

                  <div className="flex gap-2 items-center">
                    <input
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Enter OTP"
                      className="px-3 py-2 border rounded-md flex-1"
                      aria-label="verification-otp"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      className={`btn ${verifying ? "btn-disabled" : "btn-primary"}`}
                      disabled={verifying || !otpInput}
                    >
                      {verifying ? "Verifying..." : "Verify"}
                    </button>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-xs text-gray-600">
                    <div>
                      {resendCooldown > 0 ? (
                        <span>Resend available in {resendCooldown}s</span>
                      ) : (
                        <button
                          type="button"
                          className="underline"
                          onClick={handleResendOtp}
                          disabled={verifying}
                        >
                          Resend OTP
                        </button>
                      )}
                    </div>

                    <div className="ml-auto">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setShowOtpField(false);
                          setOtpInput("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bio + handles */}
          <div>
            <label className="block text-sm font-medium">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A short bio (optional)"
              className="w-full px-3 py-2 border rounded-md mt-1"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium">LeetCode handle</label>
              <input
                value={handles.leetcode}
                onChange={(e) => setHandles((s) => ({ ...s, leetcode: e.target.value }))}
                placeholder="leetcode_user"
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Codeforces handle</label>
              <input
                value={handles.cf}
                onChange={(e) => setHandles((s) => ({ ...s, cf: e.target.value }))}
                placeholder="codeforces_user"
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">GFG handle</label>
              <input
                value={handles.gfg}
                onChange={(e) => setHandles((s) => ({ ...s, gfg: e.target.value }))}
                placeholder="gfg_user"
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className={`btn ${saving ? "btn-disabled" : "btn-primary"}`} type="submit">
              {saving ? "Saving..." : "Save Profile"}
            </button>
            <button
              type="button"
              onClick={() => {
                getUserData?.();
                toast.success("Changes reverted");
              }}
              className="btn btn-ghost"
            >
              Revert
            </button>
          </div>
        </form>

        {/* Change password */}
        <section className="mt-10 border-t pt-6">
          <h2 className="text-lg font-semibold mb-3">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm">Current password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
            </div>

            <div>
              <label className="block text-sm">New password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">Min 8 characters. Use a mix of upper/lower letters and numbers/symbols.</p>

              {/* Strength bar and label */}
              <div className="mt-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex-1 h-2 rounded overflow-hidden flex gap-1">
                    <div className={`h-full flex-1 ${pwBarClass(1)}`} />
                    <div className={`h-full flex-1 ${pwBarClass(2)}`} />
                    <div className={`h-full flex-1 ${pwBarClass(3)}`} />
                    <div className={`h-full flex-1 ${pwBarClass(4)}`} />
                  </div>
                  <div className="text-xs font-medium">{pwLabel(pwScore)}</div>
                </div>

                <div className="text-xs text-gray-500">
                  Strength: {pwScore}/4 — required minimum {MIN_ACCEPTABLE_SCORE}/4.
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm">Confirm new password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border rounded-md mt-1"
              />
              {confirmPassword && confirmPassword !== newPassword && (
                <div className="text-xs text-red-500 mt-1">Passwords do not match</div>
              )}
            </div>

            <div className="flex gap-3 items-center">
              <button
                className={`btn ${pwLoading ? "btn-disabled" : "btn-primary"}`}
                type="submit"
                disabled={
                  pwLoading ||
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword ||
                  newPassword !== confirmPassword ||
                  pwScore < MIN_ACCEPTABLE_SCORE
                }
              >
                {pwLoading ? "Updating..." : "Change password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
                className="btn btn-ghost"
              >
                Clear
              </button>
            </div>
          </form>
        </section>

        {/* Danger Zone */}
        <section className="mt-12 border-t pt-6">
          <div className="border border-red-300/40 dark:border-red-500/30 rounded-xl p-6 bg-red-50/50 dark:bg-red-950/20">
            <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">
              Danger Zone
            </h2>
            <p className="text-sm mt-1 text-red-800/90 dark:text-red-200/80">
              Deleting your account will permanently erase your profile, notes, chat history,
              portfolios, uploads, and avatar. This action cannot be undone.
            </p>
            <div className="mt-4">
              <button
                onClick={() => setOpenDelete(true)}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400"
              >
                Delete Profile
              </button>
            </div>
          </div>
        </section>

        {/* Confirm Delete Modal */}
        {openDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={() => !deleting && setOpenDelete(false)} />
            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#0b1220] p-6 shadow-xl">
              <h3 className="text-xl font-semibold">Confirm permanent deletion</h3>
              <p className="mt-2 text-sm opacity-80">
                This will delete <b>all</b> of your data and cannot be recovered.
                To continue, type <b>DELETE</b> below.
              </p>

              <input
                className="mt-4 w-full rounded-lg border px-3 py-2 bg-transparent"
                placeholder="Type DELETE to confirm"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                disabled={deleting}
              />

              <div className="mt-5 flex justify-end gap-3">
                <button
                  className="px-4 py-2 rounded-lg border"
                  onClick={() => setOpenDelete(false)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className={`px-4 py-2 rounded-lg text-white ${deleteConfirm === "DELETE" ? "bg-red-600 hover:bg-red-700" : "bg-gray-400 cursor-not-allowed"}`}
                  onClick={handleDeleteAccount}
                  disabled={deleting || deleteConfirm !== "DELETE"}
                >
                  {deleting ? "Deleting…" : "Delete permanently"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default EditProfile;
