import React, { useState, useEffect, useContext } from "react";
import Navbar2 from "../components/Navbar2.jsx";
import {
  Home,
  Globe,
  Glasses,
  FileCode,
  FileText,
  Calendar as CalendarIcon,
  Trophy,
  List,
  User,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import { AppContent } from "../context/AppContext.jsx";

// Sidebar items
const sidebarItems = [
  { icon: Home, label: "Dashboard", href: "/dashboard" },
  { icon: Globe, label: "Portfolio", href: "/portfolio" },
  { icon: Glasses, label: "Explore Sheets", href: "/exploresheets" },
  { icon: FileCode, label: "My Sheets", href: "/mysheets" },
  { icon: FileText, label: "Notes", href: "/notes" },
  { icon: CalendarIcon, label: "Upcoming Contests", href: "/contests" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: List, label: "Feedback", href: "/feedback" },
];

const bottomItemsBase = [
  { icon: User, label: "Edit Profile", href: "/editprofile" },
  { icon: LogOut, label: "Logout", href: "#" },
];

const GeneralPage = ({ title = "Page Title", children }) => {
  const { backendUrl, setUserData, setisLoggedin } = useContext(AppContent);
  const [theme, setTheme] = useState("light");
  const [isCoffee, setIsCoffee] = useState(false);
  const navigate = useNavigate();

  // --- handle logout like dashboard ---
  const handleLogout = async () => {
    try {
      const resp = await axios.post(`${backendUrl}/api/auth/logout`, {}, { withCredentials: true });
      if (resp?.data?.success) {
        setUserData(null);
        setisLoggedin(false);
        toast.success("Logged out successfully");
        navigate("/");
      } else toast.error(resp?.data?.message || "Logout failed");
    } catch (err) {
      console.error("Logout failed:", err);
      toast.error("Logout failed");
    }
  };

  // --- theme detection (same as dashboard) ---
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const currentTheme = document.documentElement.getAttribute("data-theme");
      setTheme(currentTheme || "light");
      setIsCoffee(currentTheme === "coffee");
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const initialTheme = document.documentElement.getAttribute("data-theme");
    setTheme(initialTheme || "light");
    setIsCoffee(initialTheme === "coffee");
    return () => observer.disconnect();
  }, []);

  const getTextClasses = () =>
    isCoffee ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700";

  return (
    <div
      className={`min-h-screen flex ${
        isCoffee
          ? "bg-base-100 text-base-content"
          : theme === "dark"
          ? "bg-gray-900"
          : "bg-white"
      }`}
    >
      {/* Sidebar (same style as Dashboard) */}
      <aside
        className={`z-30 w-20 shadow-md flex flex-col items-center py-4 space-y-4 h-screen sticky top-0 ${
          isCoffee
            ? "bg-base-100 text-base-content"
            : theme === "dark"
            ? "bg-gray-800"
            : "bg-white"
        }`}
      >
        {/* main section */}
        {sidebarItems.map(({ icon: Icon, label, href, color }, idx) => (
          <button
            key={idx}
            onClick={() => navigate(href)}
            className={`p-2 rounded-lg relative group ${color || ""} ${
              isCoffee ? "hover:bg-base-200 text-base-content" : "hover:bg-gray-100"
            }`}
            title={label}
          >
            <Icon size={20} />
            <span
              className={`absolute left-14 top-1/2 -translate-y-1/2 text-[10px] rounded px-2 py-0.5 opacity-0 group-hover:opacity-100 whitespace-nowrap ${
                isCoffee ? "bg-base-300 text-base-content" : "bg-black text-white"
              }`}
            >
              {label}
            </span>
          </button>
        ))}

        <div className="flex-1"></div>

        {/* bottom section */}
        {bottomItemsBase.map(({ icon: Icon, label, href, color }, idx) => {
          if (label === "Logout") {
            return (
              <button
                key={idx}
                onClick={handleLogout}
                className={`p-2 rounded-lg relative group ${color || ""} ${
                  isCoffee ? "hover:bg-base-200 text-base-content" : "hover:bg-gray-100"
                }`}
              >
                <Icon size={20} />
                <span
                  className={`absolute left-14 top-1/2 -translate-y-1/2 text-[10px] rounded px-2 py-0.5 opacity-0 group-hover:opacity-100 whitespace-nowrap ${
                    isCoffee ? "bg-base-300 text-base-content" : "bg-black text-white"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          }
          return (
            <button
              key={idx}
              onClick={() => navigate(href)}
              className={`p-2 rounded-lg relative group ${color || ""} ${
                isCoffee ? "hover:bg-base-200 text-base-content" : "hover:bg-gray-100"
              }`}
            >
              <Icon size={20} />
              <span
                className={`absolute left-14 top-1/2 -translate-y-1/2 text-[10px] rounded px-2 py-0.5 opacity-0 group-hover:opacity-100 whitespace-nowrap ${
                  isCoffee ? "bg-base-300 text-base-content" : "bg-black text-white"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        <Navbar2 />
        <main className="flex-1 px-6 py-10 overflow-y-auto">
          <div
            className={`rounded-2xl shadow p-8 ${
              isCoffee
                ? "bg-base-200 text-base-content hover:bg-base-300"
                : theme === "dark"
                ? "bg-gray-800"
                : "bg-white"
            }`}
          >
            <h1 className="text-3xl font-bold mb-4">{title}</h1>
            <div className={getTextClasses()}>{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default GeneralPage;
