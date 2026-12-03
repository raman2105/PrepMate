import React, { useContext, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import { Home, Globe, Glasses, FileCode, FileText, CalendarDays, Trophy, List, User, LogOut, Menu, X } from "lucide-react";
import Navbar2 from "./Navbar2.jsx";
import { AppContent } from "../context/AppContext.jsx";

const navigation = [
  { icon: Home, label: "Dashboard", to: "/dashboard" },
  { icon: Globe, label: "Portfolio", to: "/portfolio" },
  { icon: Glasses, label: "Explore Sheets", to: "/exploresheets" },
  { icon: FileCode, label: "My Sheets", to: "/mysheets" },
  { icon: FileText, label: "Notes", to: "/notes" },
  { icon: CalendarDays, label: "Upcoming Contests", to: "/upcomming-contest" },
  { icon: List, label: "Feedback", to: "/feedback" },
];

export default function AppLayout({ children, contentClassName = "" }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { backendUrl, setUserData, setisLoggedin } = useContext(AppContent);
  const navigate = useNavigate();
  const close = () => setSidebarOpen(false);
  const logout = async () => {
    try {
      const { data } = await axios.post(`${backendUrl}/api/auth/logout`, {}, { withCredentials: true });
      if (!data?.success) throw new Error(data?.message || "Logout failed");
      setUserData(null);
      setisLoggedin(false);
      localStorage.removeItem("token");
      localStorage.removeItem("pm_last_session");
      toast.success("Logged out successfully");
      navigate("/");
    } catch (err) { toast.error(err?.response?.data?.message || err.message || "Logout failed"); }
  };
  const navClass = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? "bg-[#EEEAFE] text-[#6659CB] dark:bg-[#302D4E] dark:text-[#B4A8FF]" : "text-[var(--pm-dash-muted)] hover:bg-[var(--pm-dash-soft)] hover:text-[var(--pm-dash-text)]"}`;
  return (
    <div data-pm-dashboard className="min-h-[100dvh] bg-[var(--pm-dash-bg)] text-[var(--pm-dash-text)]">
      <Navbar2 />
      <div className="mx-auto flex min-h-[calc(100dvh-76px)] max-w-[1600px]">
        {sidebarOpen && <button type="button" className="fixed inset-0 z-30 bg-black/40 lg:hidden" aria-label="Close navigation" onClick={close} />}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col border-r border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] px-3 py-5 transition-transform lg:sticky lg:top-0 lg:z-10 lg:h-[calc(100dvh-76px)] lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-5 flex items-center justify-between px-3">
            <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[var(--pm-dash-muted)]">Your workspace</span>
            <button type="button" className="lg:hidden" onClick={close} aria-label="Close sidebar"><X size={20} /></button>
          </div>
          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto" aria-label="Workspace sections">
            {navigation.map(({ icon: Icon, label, to }) => <NavLink key={to} to={to} onClick={close} className={navClass}><Icon size={18} strokeWidth={1.9} />{label}</NavLink>)}
          </nav>
          <div className="mt-4 space-y-1 border-t border-[var(--pm-dash-border)] pt-4">
            <NavLink to="/editprofile" onClick={close} className={navClass}><User size={18} />Edit Profile</NavLink>
            <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[var(--pm-dash-muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"><LogOut size={18} />Logout</button>
          </div>
        </aside>
        <main className={`min-w-0 flex-1 px-4 pb-12 pt-6 sm:px-7 lg:px-9 xl:px-12 ${contentClassName}`}>
          <div className="mx-auto max-w-[1180px]">
            <button type="button" className="mb-5 rounded-xl border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-2.5 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Menu size={19} /></button>
            {children}
          </div>
        </main>
      </div>
      <style>{`[data-pm-dashboard]{--pm-dash-bg:#F8F7FF;--pm-dash-card:#FFFFFF;--pm-dash-soft:#F7F6FC;--pm-dash-border:#E7E5F1;--pm-dash-text:#28243F;--pm-dash-muted:#79768F}
      :root[data-theme="dark"] [data-pm-dashboard]{--pm-dash-bg:#141522;--pm-dash-card:#202235;--pm-dash-soft:#282A40;--pm-dash-border:#393A52;--pm-dash-text:#F3F1FF;--pm-dash-muted:#B5B2CB}`}</style>
    </div>
  );
}
