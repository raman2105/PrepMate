// src/components/Navbar2.jsx
import React, { useEffect, useState, useContext } from "react";
import logo from "./logo.png";
import logo2 from "./logo2.png";
import userPic from "./Images/user.jpg"; // fallback photo
import { AppContent } from "../context/AppContext.jsx";

const Navbar2 = () => {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const { isLoggedin, userData } = useContext(AppContent);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const logoToShow = theme === "coffee" ? logo2 : logo;
  const THEME_ORDER = ["light", "dark", "coffee"];

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  const isDark = theme === "dark";

  // derive first initial safely
  const firstInitial = (() => {
    if (!userData) return null;
    if (userData.name) return userData.name.charAt(0).toUpperCase();
    return null;
  })();

  // --- Decide avatar to show ---
  const avatarUrl = userData?.avatarUrl || "";
  const hasAvatar = Boolean(avatarUrl && avatarUrl.trim() !== "");

  return (
    <div className="navbar relative z-10 bg-base-100/80 backdrop-blur-md shadow-xl border-b border-base-content/10 py-4 px-6">
      {/* Left: Logo + Title */}
      <div className="flex-1">
        <a
          className="btn btn-ghost text-2xl flex items-center"
          onClick={() => window.location.reload()}
          style={{ cursor: "pointer" }}
        >
          <img src={logoToShow} alt="PrepMate Logo" className="w-10 h-12 mr-3" />
          PrepMate
        </a>
      </div>

      {/* Right: Theme Selector + User Avatar */}
      <div className="flex items-center gap-4">
        {/* Theme Toggle Button */}
        <button
          onClick={cycleTheme}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold shadow-md transition-transform hover:scale-[1.05] ${
            isDark ? "bg-gray-700 text-gray-200" : "bg-white text-gray-800"
          }`}
          title="Change theme"
        >
          <span className="capitalize">{theme}</span>
        </button>

        {/* User Avatar */}
        <div className="avatar">
          <div className="w-10 h-10 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 overflow-hidden flex items-center justify-center bg-base-200">
            {isLoggedin ? (
              hasAvatar ? (
                <img
                  src={avatarUrl}
                  alt="User Avatar"
                  className="object-cover w-full h-full"
                  referrerPolicy="no-referrer"
                />
              ) : firstInitial ? (
                <div className="w-full h-full flex items-center justify-center bg-primary text-white text-sm font-bold">
                  {firstInitial}
                </div>
              ) : (
                <img src={userPic} alt="Default User" className="object-cover w-full h-full" />
              )
            ) : (
              <img src={userPic} alt="Guest User" className="object-cover w-full h-full" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar2;
