import React, { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpenCheck, Menu, Moon, Sun, X } from "lucide-react";
import { AppContent } from "../context/AppContext.jsx";

const links = [
  { label: "Features", id: "features-section" },
  { label: "How it works", id: "how-it-works" },
  { label: "FAQ", id: "faq-section" },
];

function readTheme() {
  try { return localStorage.getItem("theme") === "dark" ? "dark" : "light"; }
  catch { return "light"; }
}

export default function Navbar() {
  const { isLoggedin } = useContext(AppContent);
  const [theme, setTheme] = useState(readTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
    try { localStorage.setItem("theme", theme); } catch { /* storage disabled */ }
  }, [theme]);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const goToSection = (id) => {
    setMenuOpen(false);
    if (location.pathname !== "/") {
      navigate(`/#${id}`);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className={`pm-navbar ${scrolled ? "pm-navbar--scrolled" : ""}`}>
      <div className="pm-container pm-navbar__inner">
        <Link to="/" className="pm-brand" aria-label="PrepMate home" onClick={() => setMenuOpen(false)}>
          <span className="pm-brand__mark"><BookOpenCheck size={22} strokeWidth={2.3} /></span>
          <span>PrepMate<span className="pm-brand__dot">.</span></span>
        </Link>

        <nav className="pm-navlinks" aria-label="Main navigation">
          {links.map(({ label, id }) => (
            <button key={id} type="button" onClick={() => goToSection(id)}>{label}</button>
          ))}
        </nav>

        <div className="pm-navbar__actions">
          <button className="pm-theme-button" type="button" onClick={() => setTheme(t => t === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
            {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
          </button>
          <Link className="pm-nav-cta" to={isLoggedin ? "/dashboard" : "/login"}>
            {isLoggedin ? "Dashboard" : "Get started"} <ArrowRight size={16} />
          </Link>
          <button className="pm-menu-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen} aria-controls="pm-mobile-menu" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="pm-mobile-menu" id="pm-mobile-menu" aria-label="Mobile navigation">
          {links.map(({ label, id }) => <button type="button" key={id} onClick={() => goToSection(id)}>{label}</button>)}
          <Link to={isLoggedin ? "/dashboard" : "/login"} onClick={() => setMenuOpen(false)}>
            {isLoggedin ? "Go to dashboard" : "Log in / Sign up"} <ArrowRight size={16} />
          </Link>
        </nav>
      )}
    </header>
  );
}
