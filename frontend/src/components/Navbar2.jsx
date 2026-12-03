// src/components/Navbar2.jsx
// Authenticated counterpart to the PrepMate 2.0 public Navbar.
import React, { useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpenCheck, MessageCircle, Moon, Sun } from "lucide-react";
import userPic from "./Images/user.jpg";
import { AppContent } from "../context/AppContext.jsx";

function readTheme() {
  try { return localStorage.getItem("theme") === "dark" ? "dark" : "light"; }
  catch { return "light"; }
}

export default function Navbar2() {
  const { isLoggedin, userData } = useContext(AppContent);
  const [theme, setTheme] = useState(readTheme);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
    try { localStorage.setItem("theme", theme); } catch { /* storage unavailable */ }
  }, [theme]);

  const avatarUrl = typeof userData?.avatarUrl === "string" ? userData.avatarUrl.trim() : "";
  const userName = String(userData?.name || userData?.fullName || "").trim();
  const initial = userName.charAt(0).toUpperCase();

  return (
    <header className="pm-navbar" aria-label="Authenticated navigation">
      <div className="pm-container pm-navbar__inner">
        <Link to="/dashboard" className="pm-brand" aria-label="PrepMate dashboard">
          <span className="pm-brand__mark"><BookOpenCheck size={22} strokeWidth={2.3} /></span>
          <span>PrepMate<span className="pm-brand__dot">.</span></span>
        </Link>

        <nav className="pm-navlinks" aria-label="Workspace navigation">
          <Link to="/dashboard" aria-current={location.pathname === "/dashboard" ? "page" : undefined}
            className="pm-auth-navlink">Dashboard</Link>
          <Link to="/chatbot" aria-current={location.pathname === "/chatbot" ? "page" : undefined}
            className="pm-auth-navlink">AI Chatbot</Link>
        </nav>

        <div className="pm-navbar__actions">
          <button className="pm-theme-button" type="button"
            onClick={() => setTheme(t => t === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
            {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
          </button>
          <Link to="/chatbot" className="pm-auth-mobile-chat" aria-label="AI Chatbot" title="AI Chatbot">
            <MessageCircle size={19} />
          </Link>
          <div className="pm-auth-avatar" title={userName || "User profile"} aria-label={userName || "User profile"}>
            {isLoggedin && avatarUrl ? (
              <img src={avatarUrl} alt="User avatar" referrerPolicy="no-referrer" />
            ) : isLoggedin && initial ? (
              <span aria-hidden="true">{initial}</span>
            ) : (
              <img src={userPic} alt="Default user" />
            )}
          </div>
        </div>
      </div>
      <style>{`
        .pm-auth-navlink { color: var(--pm-muted, #74738B); font-size: 14px; font-weight: 650; text-decoration: none; transition: color .2s; }
        .pm-auth-navlink:hover, .pm-auth-navlink[aria-current="page"] { color: var(--pm-primary, #7467E8); }
        .pm-auth-avatar { width: 40px; height: 40px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; overflow: hidden; background: #7467E8; color: white; font-size: 15px; font-weight: 800; border: 2px solid var(--pm-border, #e5e3f0); }
        .pm-auth-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .pm-auth-mobile-chat { display: none; width: 40px; height: 40px; align-items: center; justify-content: center; border: 1px solid var(--pm-border); border-radius: 12px; color: var(--pm-text); background: var(--pm-surface); }
        @media (max-width: 800px) {
          .pm-auth-mobile-chat { display: flex; }
        }
        @media (max-width: 480px) {
          .pm-navbar .pm-navbar__actions { gap: 8px; }
        }
      `}</style>
    </header>
  );
}
