// src/components/Navbar.jsx
import React, { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import logo from "./logo.png";
import logo2 from "./logo2.png";
import light_user from "./Images/light/user.png";
import dark_user from "./Images/dark/user.png";
import coffee_user from "./Images/coffee/user.png";
import { AppContent } from "../context/AppContext.jsx";

const Navbar = () => {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  // <-- small change: also grab userData for debugging/verification
  const { isLoggedin, userData } = useContext(AppContent);

  // debug line to show context values in the console
  console.log("[Navbar] isLoggedin:", isLoggedin, "userData:", userData);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const logoToShow = theme === "coffee" ? logo2 : logo;
  const THEME_ORDER = ["light", "dark", "coffee"];
  const iconMap = {
    light: light_user,
    dark: dark_user,
    coffee: coffee_user,
  };

  const handleScrollTo = (id) => {
    const isHome = window.location.pathname === "/";
    if (isHome) {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = `/#${id}`;
    }
  };

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  const isDark = theme === "dark";

  return (
    <div className="navbar bg-base-100/80 backdrop-blur-md shadow-xl border-b border-base-content/10 py-5 px-6 text-lg">
      <div className="flex-1">
        <a
          className="btn btn-ghost text-2xl flex items-center"
          onClick={() => window.location.reload()}
          style={{ cursor: "pointer" }}
        >
          <img src={logoToShow} alt="PrepMate Logo" className="w-10 h-12 mr-3" /> PrepMate
        </a>
      </div>

      <div className="flex-none gap-6 items-center">
        <ul className="menu menu-horizontal px-1 text-lg">
          <li>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handleScrollTo("home-section");
              }}
            >
              Home
            </a>
          </li>
          <li>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handleScrollTo("features-section");
              }}
            >
              Features
            </a>
          </li>
          <li>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handleScrollTo("faq-section");
              }}
            >
              FAQ
            </a>
          </li>

          {/* <-- CONDITIONAL: show Dashboard when logged in, otherwise Login */}
          <li>
            {isLoggedin ? (
              <Link to="/dashboard">Dashboard</Link>
            ) : (
              <Link to="/login">Login</Link>
            )}
          </li>
        </ul>

        {/* ✨ Theme Toggle Button (matches Login Page style) */}
        <button
          onClick={cycleTheme}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold shadow-md transition-transform hover:scale-[1.05] ${
            isDark ? "bg-gray-700 text-gray-200" : "bg-white text-gray-800"
          }`}
          title="Change theme"
        >
          <img src={iconMap[theme]} alt="theme" className="w-5 h-5" />
          <span className="capitalize">{theme}</span>
        </button>
      </div>
    </div>
  );
};

export default Navbar;
