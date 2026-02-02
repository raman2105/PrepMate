// src/pages/Login.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../components/logo.png";
import logo2 from "../components/logo2.png";

// Theme icons
import light_user from "../components/Images/light/user.png";
import light_email from "../components/Images/light/email.png";
import light_password from "../components/Images/light/password.png";
import dark_user from "../components/Images/dark/user.png";
import dark_email from "../components/Images/dark/email.png";
import dark_password from "../components/Images/dark/password.png";
import coffee_user from "../components/Images/coffee/user.png";
import coffee_email from "../components/Images/coffee/email.png";
import coffee_password from "../components/Images/coffee/password.png";

import { AppContent } from "../context/AppContext";

const iconMap = {
  light: { user: light_user, email: light_email, password: light_password },
  dark: { user: dark_user, email: dark_email, password: dark_password },
  coffee: { user: coffee_user, email: coffee_email, password: coffee_password },
};

const THEME_ORDER = ["light", "dark", "coffee"];

export default function Login() {
  const { backendUrl, setisLoggedin, getUserData } = useContext(AppContent);
  const navigate = useNavigate();

  const [action, setAction] = useState("Login"); // "Login" | "Sign Up"
  const [theme, setTheme] = useState("light");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign-up verification (existing)
  const [showVerify, setShowVerify] = useState(false);
  const [otpUserId, setOtpUserId] = useState(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const otpInputRefs = useRef(Array.from({ length: 6 }, () => React.createRef()));
  const lastSubmittedOtpRef = useRef("");

  // Forgot-password flow (new)
  const [forgotMode, setForgotMode] = useState(false); // whether we're in "forgot password" UI
  const [resetStep, setResetStep] = useState("enterEmail"); // "enterEmail" | "enterOtp"
  const [resetEmail, setResetEmail] = useState("");
  const [resetSending, setResetSending] = useState(false);
  const [resetOtpLoading, setResetOtpLoading] = useState(false);
  const [resetOtpDigits, setResetOtpDigits] = useState(["", "", "", "", "", ""]);
  const resetOtpInputRefs = useRef(Array.from({ length: 6 }, () => React.createRef()));
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // ---------- Helpers ----------
  const otpString = otpDigits.join("");
  const resetOtpString = resetOtpDigits.join("");

  // Make sure cookies are sent for auth endpoints
  useEffect(() => {
    axios.defaults.withCredentials = true;
  }, []);

  // ---------- Password strength helper ----------
  // returns { score: 0..4, label, colorClass, missing: [] }
  const passwordStrength = (pw) => {
    const res = { score: 0, label: "Too weak", colorClass: "bg-red-400", missing: [] };
    if (!pw || pw.length === 0) {
      res.label = "Empty";
      res.colorClass = "bg-gray-300";
      return res;
    }

    const checks = {
      length: pw.length >= 8,
      lower: /[a-z]/.test(pw),
      upper: /[A-Z]/.test(pw),
      digit: /[0-9]/.test(pw),
      special: /[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]/.test(pw),
    };

    // score based on important checks
    let score = 0;
    if (checks.length) score++;
    if (checks.lower) score++;
    if (checks.upper) score++;
    if (checks.digit) score++;
    if (checks.special) score++;

    // normalize into 0..4 (use first 4 of 5)
    // prefer length + (upper or lower) + digit + special
    const normalized = Math.min(4, score);
    res.score = normalized;

    if (normalized <= 1) {
      res.label = "Weak";
      res.colorClass = "bg-red-400";
    } else if (normalized === 2) {
      res.label = "Fair";
      res.colorClass = "bg-yellow-400";
    } else if (normalized === 3) {
      res.label = "Good";
      res.colorClass = "bg-sky-400";
    } else {
      res.label = "Strong";
      res.colorClass = "bg-emerald-400";
    }

    // compute helpful missing hints
    res.missing = [];
    if (!checks.length) res.missing.push("At least 8 characters");
    if (!checks.lower) res.missing.push("Lowercase letter");
    if (!checks.upper) res.missing.push("Uppercase letter");
    if (!checks.digit) res.missing.push("Number (0-9)");
    if (!checks.special) res.missing.push("Special character (e.g. !@#)");
    return res;
  };

  const signupPwStrength = passwordStrength(password);
  const resetPwStrength = passwordStrength(newPassword);

  // ---------- Auth form submit (register/login) ----------
  const onSubmitHandler = async (e) => {
    e.preventDefault();

    // ensure cookies are sent
    axios.defaults.withCredentials = true;

    // basic validation
    if (!email || !password || (action === "Sign Up" && !name)) {
      toast.error("Please fill all required fields.");
      return;
    }

    // If signing up, check password strength
    if (action === "Sign Up") {
      if (signupPwStrength.score < 2) {
        toast.error("Password is too weak. Follow the guidance below to strengthen it.");
        return;
      }
    }

    try {
      if (action === "Sign Up") {
        const { data } = await axios.post(`${backendUrl}/api/auth/register`, {
          name,
          email,
          password,
        });

        if (data?.success) {
          toast.success("Registered successfully! Check your email for the OTP.");
          setShowVerify(true);
          setOtpUserId(data?.user?.id || null);
          setOtpDigits(["", "", "", "", "", ""]);
          lastSubmittedOtpRef.current = "";
          setTimeout(() => otpInputRefs.current[0].current?.focus(), 80);
        } else {
          toast.error(data?.message || "Registration failed");
        }
      } else {
        const { data } = await axios.post(`${backendUrl}/api/auth/login`, {
          email,
          password,
        });

        if (data?.success) {
          toast.success("Logged in!");
          // try to fetch user info but don't block navigation if it errors
          try {
            await getUserData?.();
          } catch (err) {
            console.error("getUserData after login failed (non-fatal):", err);
          }
          setisLoggedin(true);
          navigate("/chatbot");
        } else {
          toast.error(data?.message || "Invalid email or password");
        }
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message || error?.message || "Something went wrong. Try again.";
      toast.error(msg);
      console.error("Auth error:", error);
    }
  };

  // ---------- Sign-up OTP flow (unchanged) ----------
  const submitOtp = async (otpToSubmit) => {
    if (!otpUserId) {
      toast.error("No user linked. Please register again.");
      return;
    }
    if (!otpToSubmit || otpToSubmit.length !== 6) {
      toast.error("Enter a 6-digit OTP.");
      return;
    }

    if (lastSubmittedOtpRef.current === otpToSubmit) return;
    lastSubmittedOtpRef.current = otpToSubmit;
    if (verifyLoading) return;

    try {
      setVerifyLoading(true);
      const { data } = await axios.post(`${backendUrl}/api/auth/verify-account`, {
        userId: otpUserId,
        OTP: otpToSubmit,
      });

      if (data?.success) {
        lastSubmittedOtpRef.current = "";
        toast.success("Account verified — redirecting...");
        try {
          await getUserData?.();
        } catch (err) {
          console.error("getUserData failed (non-fatal):", err);
        }
        try {
          setisLoggedin(true);
        } catch (err) {}
        setShowVerify(false);
        setOtpDigits(["", "", "", "", "", ""]);
        navigate("/chatbot");
        return;
      } else {
        toast.error(data?.message || "OTP incorrect");
      }
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || "Verification failed";
      toast.error(msg);
      console.error("verifyOtp error:", error);
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    await submitOtp(otpString);
  };

  const handleResendOtp = async () => {
    if (!otpUserId) {
      toast.error("No user linked to resend OTP.");
      return;
    }
    try {
      setResendLoading(true);
      const { data } = await axios.post(
        `${backendUrl}/api/auth/send-verify-otp`,
        { userId: otpUserId },
        { withCredentials: true }
      );
      if (data?.success) {
        toast.success("OTP resent to your email.");
        setOtpDigits(["", "", "", "", "", ""]);
        lastSubmittedOtpRef.current = "";
        setTimeout(() => otpInputRefs.current[0].current?.focus(), 80);
      } else {
        toast.error(data?.message || "Could not resend OTP");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || "Resend failed");
      console.error("resendOtp error:", error);
    } finally {
      setResendLoading(false);
    }
  };

  // auto-submit sign-up OTP when complete
  useEffect(() => {
    if (!showVerify) return;
    if (otpString.length === 6 && /^\d{6}$/.test(otpString) && !verifyLoading) {
      if (lastSubmittedOtpRef.current === otpString) return;
      const t = setTimeout(() => {
        submitOtp(otpString);
      }, 250);
      return () => clearTimeout(t);
    }
  }, [otpString, showVerify, verifyLoading]); // eslint-disable-line

  // ---------- OTP input handlers for sign-up OTP ----------
  const handleDigitChange = (index, val) => {
    if (verifyLoading) return;
    lastSubmittedOtpRef.current = "";
    const digit = val.replace(/\D/g, "").slice(0, 1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit) {
      const nextIdx = Math.min(5, index + 1);
      otpInputRefs.current[nextIdx].current?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (verifyLoading) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...otpDigits];
      if (next[index]) {
        next[index] = "";
        setOtpDigits(next);
        otpInputRefs.current[index].current?.focus();
      } else {
        const prevIdx = Math.max(0, index - 1);
        next[prevIdx] = "";
        setOtpDigits(next);
        otpInputRefs.current[prevIdx].current?.focus();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = Math.max(0, index - 1);
      otpInputRefs.current[prevIdx].current?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = Math.min(5, index + 1);
      otpInputRefs.current[nextIdx].current?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    if (verifyLoading) return;
    lastSubmittedOtpRef.current = "";
    const paste = (e.clipboardData || window.clipboardData).getData("text");
    const digits = paste.replace(/\D/g, "").slice(0, 6).split("");
    if (digits.length === 0) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < digits.length; i++) next[i] = digits[i];
    setOtpDigits(next);
    const firstEmpty = next.findIndex((d) => d === "");
    const focusIdx = firstEmpty === -1 ? 5 : firstEmpty;
    setTimeout(() => otpInputRefs.current[focusIdx].current?.focus(), 50);
  };

  // ---------- Forgot password flow: send reset OTP ----------
  const handleSendResetOtp = async (e) => {
    e?.preventDefault();
    if (!resetEmail) {
      toast.error("Enter your email to receive the reset OTP.");
      return;
    }
    try {
      setResetSending(true);
      const { data } = await axios.post(
        `${backendUrl}/api/auth/send-reset-otp`,
        { email: resetEmail },
        { withCredentials: true }
      );
      if (data?.success) {
        toast.success("OTP sent to your email.");
        setResetStep("enterOtp");
        setResetOtpDigits(["", "", "", "", "", ""]);
        setTimeout(() => resetOtpInputRefs.current[0].current?.focus(), 80);
      } else {
        toast.error(data?.message || "Could not send OTP");
      }
    } catch (error) {
      console.error("sendResetOtp error:", error);
      toast.error(error?.response?.data?.message || error?.message || "Failed to send OTP");
    } finally {
      setResetSending(false);
    }
  };

  // OTP handlers for reset OTP
  const handleResetDigitChange = (index, val) => {
    if (resetOtpLoading) return;
    const digit = val.replace(/\D/g, "").slice(0, 1);
    const next = [...resetOtpDigits];
    next[index] = digit;
    setResetOtpDigits(next);
    if (digit) {
      const nextIdx = Math.min(5, index + 1);
      resetOtpInputRefs.current[nextIdx].current?.focus();
    }
  };

  const handleResetKeyDown = (index, e) => {
    if (resetOtpLoading) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...resetOtpDigits];
      if (next[index]) {
        next[index] = "";
        setResetOtpDigits(next);
        resetOtpInputRefs.current[index].current?.focus();
      } else {
        const prevIdx = Math.max(0, index - 1);
        next[prevIdx] = "";
        setResetOtpDigits(next);
        resetOtpInputRefs.current[prevIdx].current?.focus();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = Math.max(0, index - 1);
      resetOtpInputRefs.current[prevIdx].current?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = Math.min(5, index + 1);
      resetOtpInputRefs.current[nextIdx].current?.focus();
    }
  };

  const handleResetPaste = (e) => {
    e.preventDefault();
    if (resetOtpLoading) return;
    const paste = (e.clipboardData || window.clipboardData).getData("text");
    const digits = paste.replace(/\D/g, "").slice(0, 6).split("");
    if (digits.length === 0) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < digits.length; i++) next[i] = digits[i];
    setResetOtpDigits(next);
    const firstEmpty = next.findIndex((d) => d === "");
    const focusIdx = firstEmpty === -1 ? 5 : firstEmpty;
    setTimeout(() => resetOtpInputRefs.current[focusIdx].current?.focus(), 50);
  };

  // ---------- Submit password reset ----------
  const handleSubmitReset = async (e) => {
    e?.preventDefault();
    if (!resetEmail) {
      toast.error("Please provide your email.");
      return;
    }
    if (!/^\d{6}$/.test(resetOtpString)) {
      toast.error("Enter the 6-digit OTP.");
      return;
    }
    if (!newPassword) {
      toast.error("Enter a new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    // enforce client-side password strength
    if (resetPwStrength.score < 2) {
      toast.error("New password is too weak. Follow the guidance below to strengthen it.");
      return;
    }

    try {
      setResetOtpLoading(true);
      const { data } = await axios.post(
        `${backendUrl}/api/auth/reset-password`,
        {
          email: resetEmail,
          OTP: resetOtpString,
          newPassword,
        },
        { withCredentials: true }
      );

      if (data?.success) {
        toast.success("Password changed — you can now login with your new password.");
        // reset UI
        setForgotMode(false);
        setResetStep("enterEmail");
        setResetEmail("");
        setResetOtpDigits(["", "", "", "", "", ""]);
        setNewPassword("");
        setConfirmPassword("");
        // navigate to login state
        setAction("Login");
      } else {
        toast.error(data?.message || "Reset failed");
      }
    } catch (error) {
      console.error("resetPassword error:", error);
      toast.error(error?.response?.data?.message || error?.message || "Reset failed");
    } finally {
      setResetOtpLoading(false);
    }
  };

  // ---------- Theme + mount ----------
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const currentTheme =
      document.documentElement.getAttribute("data-theme") || savedTheme || "light";
    setTheme(currentTheme);
    document.documentElement.setAttribute("data-theme", currentTheme);
    localStorage.setItem("theme", currentTheme);

    const observer = new MutationObserver(() => {
      const newTheme = document.documentElement.getAttribute("data-theme");
      if (newTheme) {
        setTheme(newTheme);
        localStorage.setItem("theme", newTheme);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  const isCoffee = theme === "coffee";
  const isDark = theme === "dark";
  const logoToShow = theme === "coffee" ? logo2 : logo;

  const inputBase =
    "flex items-center w-full h-10 px-3 rounded-md transition-colors duration-200 border focus:ring-2";
  const inputTheme = isCoffee
    ? "bg-yellow-900 text-white placeholder-yellow-300 border-yellow-700 focus:ring-yellow-400"
    : isDark
    ? "bg-gray-700 text-white placeholder-gray-400 border-gray-600 focus:ring-cyan-500"
    : "bg-gray-50 text-gray-900 placeholder-gray-500 border-gray-200 focus:ring-cyan-400";

  const otpBoxClass =
    "w-12 h-12 rounded-md text-center text-lg font-mono tracking-widest outline-none flex items-center justify-center";

  const buttonPrimary = (active) =>
    `px-5 py-2 rounded-md font-semibold text-xs cursor-pointer transition-all duration-200 shadow-sm hover:scale-[1.02] ${
      active
        ? isCoffee
          ? "bg-yellow-400 text-black hover:bg-yellow-300"
          : "bg-cyan-500 text-white hover:bg-cyan-600"
        : isCoffee || isDark
        ? "bg-gray-600 text-gray-200 hover:bg-gray-500"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`;

  const cardBg = isCoffee
    ? "bg-yellow-950 text-white"
    : isDark
    ? "bg-gray-800 text-white"
    : "bg-white text-gray-800";

  const cardBorder = isCoffee ? "border-yellow-800" : isDark ? "border-gray-700" : "border-transparent";

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ backgroundColor: isCoffee ? "#2e1a09" : isDark ? "#0b1220" : "#f3f4f6" }}
    >
      <Toaster />
      {/* Theme toggle button */}
      <header className="w-full flex items-center justify-end px-6 pt-6">
        <button
          onClick={cycleTheme}
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium ${
            isDark ? "bg-gray-700 text-gray-200" : "bg-white text-gray-800"
          } shadow-sm`}
          title="Change theme"
        >
          <img src={iconMap[theme].user} alt="theme" className="w-4 h-4" />
          <span>{theme}</span>
        </button>
      </header>

      {/* PrepMate logo and title */}
      <div className="flex flex-col items-center mt-2 mb-1 cursor-pointer" onClick={() => window.location.reload()}>
        <img src={logoToShow} alt="PrepMate Logo" className="w-14 h-16 mb-1" />
        <h1 className={`text-4xl font-bold tracking-tight ${isCoffee ? "text-yellow-300" : isDark ? "text-white" : "text-gray-900"}`}>
          PrepMate
        </h1>
      </div>

      <main className="flex items-center justify-center px-4 py-4 w-full min-h-[calc(100vh-92px)] -mt-[80px]">
        <div
          className={`w-full max-w-md p-7 rounded-2xl shadow-xl ${cardBg} ${cardBorder} border`}
          style={{ boxShadow: isDark ? "0 10px 30px rgba(2,6,23,0.6)" : "0 8px 40px rgba(2,6,23,0.12)" }}
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{action}</h2>
              <p className="text-sm text-gray-400 mt-1">Access your PrepMate account</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAction("Sign Up");
                  setShowVerify(false);
                  setOtpDigits(["", "", "", "", "", ""]);
                  lastSubmittedOtpRef.current = "";
                  setForgotMode(false);
                }}
                className={buttonPrimary(action === "Sign Up")}
              >
                Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setAction("Login");
                  setShowVerify(false);
                  setOtpDigits(["", "", "", "", "", ""]);
                  lastSubmittedOtpRef.current = "";
                  setForgotMode(false);
                }}
                className={buttonPrimary(action === "Login")}
              >
                Login
              </button>
            </div>
          </div>

          {/* FORM START */}
          {!showVerify && !forgotMode ? (
            <form onSubmit={onSubmitHandler} className="space-y-3">
              {action === "Sign Up" && (
                <label className="block">
                  <div className={`${inputBase} ${inputTheme}`}>
                    <img src={iconMap[theme].user} alt="user" className="w-4 h-4 mr-2 opacity-80" />
                    <input
                      type="text"
                      placeholder="Full name"
                      className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <div className={`${inputBase} ${inputTheme}`}>
                  <img src={iconMap[theme].email} alt="email" className="w-4 h-4 mr-2 opacity-80" />
                  <input
                    type="email"
                    placeholder="Email"
                    className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </label>

              <label className="block">
                <div className={`${inputBase} ${inputTheme}`}>
                  <img src={iconMap[theme].password} alt="password" className="w-4 h-4 mr-2 opacity-80" />
                  <input
                    type="password"
                    placeholder="Password"
                    className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {/* Password strength UI for Sign Up */}
                {action === "Sign Up" && (
                  <div className="mt-2">
                    <div className="w-full h-2 bg-gray-200 rounded overflow-hidden">
                      <div
                        className={`h-2 rounded ${signupPwStrength.colorClass}`}
                        style={{ width: `${(signupPwStrength.score / 4) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center mt-1 text-xs">
                      <div className="font-medium">{signupPwStrength.label}</div>
                      <div className="text-gray-500">{signupPwStrength.missing.length > 0 ? signupPwStrength.missing[0] : ""}</div>
                    </div>
                    {signupPwStrength.missing.length > 0 && (
                      <div className="mt-1 text-xs text-gray-500">
                        Tips: {signupPwStrength.missing.slice(0, 3).join(", ")}
                      </div>
                    )}
                  </div>
                )}
              </label>

              {action === "Sign Up" ? null : (
                <div className="text-sm text-gray-400 flex items-center justify-between">
                  <span>
                    Forgot Password ?{" "}
                    <button
                      onClick={() => {
                        // switch to forgot flow
                        setForgotMode(true);
                        setResetStep("enterEmail");
                        setResetEmail(email || ""); // prefill if user typed email
                      }}
                      className={`cursor-pointer font-medium ${isCoffee ? "text-yellow-300" : "text-cyan-400"}`}
                    >
                      Click Here
                    </button>
                  </span>
                  <span className="invisible">placeholder</span>
                </div>
              )}

              <button
                type="submit"
                className="mt-3 w-full py-3 rounded-md bg-gradient-to-r from-cyan-500 to-cyan-600 text-white text-sm font-medium shadow-md hover:opacity-95 transition"
              >
                {action}123
              </button>

              <div className="mt-3 text-center text-xs text-gray-400">
                By continuing you agree to our <span className="underline">Terms</span> and <span className="underline">Privacy Policy</span>.
              </div>
            </form>
          ) : null}

          {/* SIGN UP OTP VERIFY PANEL */}
          {showVerify && !forgotMode ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-400">Enter the 6-digit code sent to your email to verify your account.</p>

              <div className={`flex justify-center gap-2 ${isCoffee ? "text-white" : ""}`}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={otpInputRefs.current[idx]}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    onPaste={handlePaste}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    disabled={verifyLoading}
                    className={`${otpBoxClass} ${inputTheme}`}
                    aria-label={`OTP digit ${idx + 1}`}
                  />
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleVerifyOtp}
                  disabled={verifyLoading}
                  className="flex-1 py-2 rounded-md font-semibold text-sm text-white bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60"
                >
                  {verifyLoading ? "Verifying..." : "Verify Account"}
                </button>

                <button
                  onClick={handleResendOtp}
                  disabled={resendLoading || verifyLoading}
                  className="py-2 px-3 rounded-md font-semibold text-sm"
                >
                  {resendLoading ? "Resending..." : "Resend OTP"}
                </button>
              </div>

              <div className="text-xs text-gray-400">
                Didn’t get the code? Check spam or click{" "}
                <button onClick={handleResendOtp} className="underline" disabled={resendLoading || verifyLoading}>
                  Resend OTP
                </button>
                .
              </div>
            </div>
          ) : null}

          {/* FORGOT PASSWORD FLOW */}
          {forgotMode ? (
            <div className="space-y-4">
              {resetStep === "enterEmail" && (
                <>
                  <p className="text-sm text-gray-400">Enter your account email and we'll send a 6-digit OTP to reset your password.</p>
                  <div className={`${inputBase} ${inputTheme}`}>
                    <img src={iconMap[theme].email} alt="email" className="w-4 h-4 mr-2 opacity-80" />
                    <input
                      type="email"
                      placeholder="Email"
                      className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleSendResetOtp}
                      disabled={resetSending}
                      className="flex-1 py-2 rounded-md font-semibold text-sm text-white bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60"
                    >
                      {resetSending ? "Sending..." : "Send OTP"}
                    </button>

                    <button
                      onClick={() => {
                        setForgotMode(false);
                        setResetStep("enterEmail");
                      }}
                      className="py-2 px-3 rounded-md font-semibold text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}

              {resetStep === "enterOtp" && (
                <>
                  <p className="text-sm text-gray-400">Enter the OTP you received and choose a new password.</p>

                  <div className={`flex justify-center gap-2 ${isCoffee ? "text-white" : ""}`}>
                    {resetOtpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={resetOtpInputRefs.current[idx]}
                        value={digit}
                        onChange={(e) => handleResetDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleResetKeyDown(idx, e)}
                        onPaste={handleResetPaste}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        disabled={resetOtpLoading}
                        className={`${otpBoxClass} ${inputTheme}`}
                        aria-label={`Reset OTP digit ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className={`${inputBase} ${inputTheme}`}>
                      <img src={iconMap[theme].password} alt="password" className="w-4 h-4 mr-2 opacity-80" />
                      <input
                        type="password"
                        placeholder="New password"
                        className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    {/* Reset password strength */}
                    <div>
                      <div className="w-full h-2 bg-gray-200 rounded overflow-hidden">
                        <div
                          className={`h-2 rounded ${resetPwStrength.colorClass}`}
                          style={{ width: `${(resetPwStrength.score / 4) * 100}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center mt-1 text-xs">
                        <div className="font-medium">{resetPwStrength.label}</div>
                        <div className="text-gray-500">{resetPwStrength.missing.length > 0 ? resetPwStrength.missing[0] : ""}</div>
                      </div>
                      {resetPwStrength.missing.length > 0 && (
                        <div className="mt-1 text-xs text-gray-500">
                          Tips: {resetPwStrength.missing.slice(0, 3).join(", ")}
                        </div>
                      )}
                    </div>

                    <div className={`${inputBase} ${inputTheme}`}>
                      <img src={iconMap[theme].password} alt="password" className="w-4 h-4 mr-2 opacity-80" />
                      <input
                        type="password"
                        placeholder="Confirm new password"
                        className="flex-1 bg-transparent outline-none text-sm placeholder-inherit"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleSubmitReset}
                      disabled={resetOtpLoading}
                      className="flex-1 py-2 rounded-md font-semibold text-sm text-white bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60"
                    >
                      {resetOtpLoading ? "Submitting..." : "Reset Password"}
                    </button>

                    <button
                      onClick={() => {
                        setForgotMode(false);
                        setResetStep("enterEmail");
                        setResetEmail("");
                        setResetOtpDigits(["", "", "", "", "", ""]);
                        setNewPassword("");
                        setConfirmPassword("");
                      }}
                      className="py-2 px-3 rounded-md font-semibold text-sm"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="text-xs text-gray-400">
                    Didn’t get the code?{" "}
                    <button
                      onClick={handleSendResetOtp}
                      disabled={resetSending || resetOtpLoading}
                      className="underline"
                    >
                      Resend OTP
                    </button>
                    .
                  </div>
                </>
              )}
            </div>
          ) : null}
          {/* FORM END */}
        </div>
      </main>
    </div>
  );
}
