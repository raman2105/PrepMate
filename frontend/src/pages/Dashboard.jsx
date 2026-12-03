// src/pages/Dashboard.jsx
import React, { useState, useEffect, useContext, useMemo } from "react";
import { toast } from "react-hot-toast";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { motion, AnimatePresence } from "framer-motion";
import AppLayout from "../components/AppLayout.jsx";
import {
  Home, Globe, Glasses, FileCode, FileText, Menu, X, ChevronLeft, ChevronRight, Sparkles, ArrowRight, CheckCircle2, Circle, LayoutDashboard,
  Calendar as CalendarIcon, Trophy, List, User, LogOut, Trash, Plus, Check
} from "lucide-react";
import { FaInstagram, FaTwitter, FaEnvelope } from "react-icons/fa";
import { useNavigate, Link } from "react-router-dom";
import { AppContent } from "../context/AppContext.jsx";
import { getTasks, createTask, updateTask, deleteTaskApi } from "../api/tasks.js";

// Sidebar items
const sidebarItems = [
  { icon: Home, label: "Dashboard", href: "/dashboard" },
  { icon: Globe, label: "Portfolio", href: "/portfolio" },
  { icon: Glasses, label: "Explore Sheets", href: "/exploresheets" },
  { icon: FileCode, label: "My Sheets", href: "/mysheets" },
  { icon: FileText, label: "Notes", href: "/notes" },
  { icon: CalendarIcon, label: "Upcoming Contests", href: "/upcomming-contest" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: List, label: "Feedback", href: "/feedback" },
];

const bottomItemsBase = [
  { icon: User, label: "Edit Profile", href: "/editprofile" },
  { icon: LogOut, label: "Logout", href: "#" },
];

// ---- helpers ----
const toKey = (dateObj) => {
  if (!(dateObj instanceof Date)) dateObj = new Date(dateObj);
  // ISO yyyy-mm-dd
  return new Date(dateObj.getTime() - dateObj.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const fromKeyToDate = (key) => {
  // key is YYYY-MM-DD; construct local date
  const [y, m, d] = key.split("-").map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d);
};

const monthRange = (date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const from = toKey(start);
  const to = toKey(end);
  return { from, to };
};

const drainCalendarInbox = () => {
  try {
    const key = "pm_calendar_inbox";
    const inbox = JSON.parse(localStorage.getItem(key) || "[]");
    localStorage.removeItem(key);
    return Array.isArray(inbox) ? inbox : [];
  } catch {
    return [];
  }
};

const migrateLocalTasksOnce = async (api, tasksByDateMap) => {
  // Import old local tasks into server once, then clear local
  try {
    const raw = localStorage.getItem("pm_calendar_state");
    if (!raw) return;
    const parsed = JSON.parse(raw || "{}");
    const entries = Object.entries(parsed);
    if (!entries.length) return;

    let created = 0;
    for (const [, list] of entries) {
      for (const t of list || []) {
        if (!t?.title) continue;
        // Old keys were "Mon Nov 03 2025" → infer date from Date.parse
        const date = toKey(new Date());
        // best effort: try parsing from tasksByDateMap migration source
        // We don't have the original dateKey (string) here; skip precise mapping.
        await createTask(api, { title: t.title, date });
        created++;
      }
    }
    localStorage.removeItem("pm_calendar_state");
    if (created > 0) toast.success(`Imported ${created} local tasks to your account ✅`);
  } catch (e) {
    console.warn("Local task migration failed:", e);
  }
};

const DashboardWithCalendar = () => {
  const {
    backendUrl, api,
    isLoggedin, userData, getUserData,
    loadingUser, initializing,
    setisLoggedin, setUserData,
  } = useContext(AppContent);

  const [theme, setTheme] = useState("light");
  const [isCoffee, setIsCoffee] = useState(false);
  const [view, setView] = useState("month"); // default open now
  const [activeMonth, setActiveMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasksByDate, setTasksByDate] = useState({}); // { 'YYYY-MM-DD': [{id,title,done}] }
  const [newTask, setNewTask] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  // Theme watcher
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

  // Auth guard
  useEffect(() => {
    if (initializing || loadingUser) return;
    if (!isLoggedin) {
      const currentPath = window.location.pathname || "/";
      if (currentPath !== "/") navigate("/login");
      return;
    }
    if (isLoggedin && !userData) {
      getUserData?.().catch((e) => console.error("getUserData failed:", e));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedin, initializing, loadingUser, userData]);

  // Initial hydrate: migrate old local & load current month
  useEffect(() => {
    (async () => {
      if (!api) return;
      await migrateLocalTasksOnce(api, tasksByDate);
      const { from, to } = monthRange(activeMonth);
      try {
        const data = await getTasks(api, { from, to });
        if (data?.success) {
          const grouped = {};
          for (const t of data.tasks) {
            if (!grouped[t.date]) grouped[t.date] = [];
            grouped[t.date].push({ id: t.id, title: t.title, done: t.done });
          }
          setTasksByDate(grouped);
        }
      } catch (e) {
        console.error("getTasks failed:", e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  // Inbox from Chatbot → create tasks on server for that date
  useEffect(() => {
    (async () => {
      if (!api) return;
      const inbox = drainCalendarInbox(); // [{dateISO, title}]
      if (!inbox.length) return;

      let created = 0;
      for (const t of inbox) {
        try {
          const dateKey = toKey(new Date(t.dateISO));
          const resp = await createTask(api, { title: t.title, date: dateKey });
          if (resp?.success && resp.task) {
            setTasksByDate((prev) => {
              const arr = prev[dateKey] ? [...prev[dateKey]] : [];
              arr.push({ id: resp.task.id, title: resp.task.title, done: resp.task.done });
              return { ...prev, [dateKey]: arr };
            });
            created++;
          }
        } catch {}
      }
      if (created) toast.success(`Added ${created} study tasks to your calendar ✅`);
      setView("month");
    })();
  }, [api]);

  // Fetch when active month changes
  const onActiveStartDateChange = async ({ activeStartDate }) => {
    setActiveMonth(activeStartDate || new Date());
    if (!api) return;
    try {
      const { from, to } = monthRange(activeStartDate || new Date());
      const data = await getTasks(api, { from, to });
      if (data?.success) {
        const grouped = {};
        for (const t of data.tasks) {
          if (!grouped[t.date]) grouped[t.date] = [];
          grouped[t.date].push({ id: t.id, title: t.title, done: t.done });
        }
        setTasksByDate(grouped);
      }
    } catch (e) {
      console.error("month fetch failed:", e);
    }
  };

  // Add task (optimistic)
  const handleAddTask = async () => {
    const title = newTask.trim();
    if (!title) return;
    const dateKey = toKey(selectedDate);
    // optimistic local
    const tempId = "temp_" + Date.now();
    setTasksByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] || []), { id: tempId, title, done: false }],
    }));
    setNewTask("");

    try {
      const resp = await createTask(api, { title, date: dateKey });
      if (resp?.success && resp.task) {
        // reconcile tempId → real id
        setTasksByDate((prev) => {
          const list = (prev[dateKey] || []).map((t) =>
            t.id === tempId ? { id: resp.task.id, title: resp.task.title, done: resp.task.done } : t
          );
          return { ...prev, [dateKey]: list };
        });
      } else {
        throw new Error("Create failed");
      }
    } catch (e) {
      // rollback
      setTasksByDate((prev) => {
        const list = (prev[dateKey] || []).filter((t) => t.id !== tempId);
        return { ...prev, [dateKey]: list };
      });
      toast.error("Failed to add task");
    }
  };

  // Toggle done (optimistic)
  const toggleTask = async (dateKey, taskId) => {
    const current = (tasksByDate[dateKey] || []).find((t) => t.id === taskId);
    if (!current) return;
    const nextDone = !current.done;

    // optimistic
    setTasksByDate((prev) => ({
      ...prev,
      [dateKey]: prev[dateKey].map((t) => (t.id === taskId ? { ...t, done: nextDone } : t)),
    }));

    try {
      const resp = await updateTask(api, taskId, { done: nextDone });
      if (!resp?.success) throw new Error("Update failed");
    } catch {
      // rollback
      setTasksByDate((prev) => ({
        ...prev,
        [dateKey]: prev[dateKey].map((t) => (t.id === taskId ? { ...t, done: !nextDone } : t)),
      }));
      toast.error("Couldn’t update task");
    }
  };

  // Delete (optimistic)
  const deleteTask = async (dateKey, taskId) => {
    const ok = window.confirm("Delete this task? This cannot be undone.");
    if (!ok) return;

    const prevList = tasksByDate[dateKey] || [];
    const backup = { dateKey, prevList };

    // optimistic
    setTasksByDate((prev) => {
      const list = (prev[dateKey] || []).filter((t) => t.id !== taskId);
      const copy = { ...prev };
      if (list.length) copy[dateKey] = list;
      else delete copy[dateKey];
      return copy;
    });

    try {
      const resp = await deleteTaskApi(api, taskId);
      if (!resp?.success) throw new Error("Delete failed");
      toast.success("Task deleted");
    } catch (e) {
      // rollback
      setTasksByDate((prev) => ({ ...prev, [backup.dateKey]: backup.prevList }));
      toast.error("Couldn’t delete task");
    }
  };

  // Derived
  const todayKey = toKey(new Date());
  const todayTasks = tasksByDate[todayKey] || [];
  const dateDoneStats = useMemo(() => {
    const list = tasksByDate[toKey(selectedDate)] || [];
    const total = list.length;
    const done = list.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }, [selectedDate, tasksByDate]);

  const getTextClasses = () =>
    isCoffee ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700";

  // Logout handler
  const handleLogout = async () => {
    try {
      const resp = await (api || {}).post?.("/api/auth/logout", {});
      if (resp?.data?.success) {
        setUserData(null);
        setisLoggedin(false);
        localStorage.removeItem("token");
        toast.success("Logged out successfully");
        navigate("/");
      } else {
        toast.error(resp?.data?.message || "Logout failed");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || "Logout failed");
    }
  };

  // ---- PrepMate 2.0 UI ----
  const selectedKey = toKey(selectedDate);
  const selectedTasks = tasksByDate[selectedKey] || [];
  const firstName = userData?.name ? String(userData.name).split(" ")[0] : "there";
  const formattedDate = selectedDate.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" });
  const taskList = (items, dateKey) => items.length ? (
    <div className="space-y-2">
      {items.map((task) => (
        <div key={task.id} className="flex items-center gap-3 rounded-xl border border-[var(--pm-dash-border)] bg-[var(--pm-dash-soft)] px-3 py-3">
          <button type="button" onClick={() => toggleTask(dateKey, task.id)} title={task.done ? "Mark incomplete" : "Mark complete"} aria-label={task.done ? "Mark incomplete" : "Mark complete"} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${task.done ? "border-[#7467E8] bg-[#7467E8] text-white" : "border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)]"}`}>
            {task.done && <Check size={15} />}
          </button>
          <span className={`min-w-0 flex-1 break-words text-sm ${task.done ? "text-[var(--pm-dash-muted)] line-through" : "font-medium"}`}>{task.title}</span>
          <button type="button" onClick={() => deleteTask(dateKey, task.id)} title="Delete task" aria-label="Delete task" className="rounded-lg p-2 text-[var(--pm-dash-muted)] transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"><Trash size={16} /></button>
        </div>
      ))}
    </div>
  ) : <div className="rounded-xl border border-dashed border-[var(--pm-dash-border)] px-4 py-7 text-center text-sm text-[var(--pm-dash-muted)]">No tasks here yet. Add one to get started.</div>;

  return (
    <AppLayout>
      <div className="mb-7 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-[#7467E8]"><Sparkles size={15} /> YOUR STUDY SPACE</div>
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Welcome back, {firstName} <span aria-hidden="true">👋</span></h1>
                <p className="mt-2 text-sm text-[var(--pm-dash-muted)]">A little progress every day adds up. Here's your space to stay on track.</p>
              </div>
              <Link to="/chatbot" className="hidden shrink-0 items-center gap-2 rounded-xl bg-[#7467E8] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(116,103,232,.18)] transition hover:bg-[#6356D7] sm:inline-flex"><Sparkles size={16} /> Ask AI <ArrowRight size={15} /></Link>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: "Today's tasks", value: todayTasks.length, note: `${todayTasks.filter(t => t.done).length} completed`, bg: "#EEEAFE", icon: CalendarIcon },
                { label: "Selected day", value: dateDoneStats.total, note: `${dateDoneStats.done} completed`, bg: "#DDF4E7", icon: CheckCircle2 },
                { label: "Completion", value: `${dateDoneStats.pct}%`, note: "For selected day", bg: "#FFF0DF", icon: Trophy }
              ].map(({ label, value, note, bg, icon: Icon }) => (
                <div key={label} className="flex items-center gap-4 rounded-2xl border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-5 shadow-[0_6px_24px_rgba(50,45,100,.035)]">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#6659CB]" style={{ backgroundColor: bg }}><Icon size={22} /></span>
                  <div><p className="text-xs font-semibold text-[var(--pm-dash-muted)]">{label}</p><p className="mt-1 text-2xl font-extrabold">{value}</p><p className="text-xs text-[var(--pm-dash-muted)]">{note}</p></div>
                </div>
              ))}
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,0.75fr)]">
              <section className="min-w-0 rounded-[22px] border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-4 shadow-[0_6px_24px_rgba(50,45,100,.035)] sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarIcon size={20} className="text-[#7467E8]" /> Study calendar</h2><p className="mt-1 text-xs text-[var(--pm-dash-muted)]">Choose a date to plan your study tasks.</p></div>
                  {view === "day" && <button type="button" onClick={() => setView("month")} className="rounded-lg border border-[var(--pm-dash-border)] px-3 py-2 text-xs font-bold hover:bg-[var(--pm-dash-soft)]">Back to month</button>}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  {view === "month" ? (
                    <motion.div key="month" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <Calendar
                        onActiveStartDateChange={onActiveStartDateChange}
                        onClickDay={(date) => { setSelectedDate(date); setView("day"); }}
                        value={selectedDate}
                        tileContent={({ date, view: tileView }) => tileView === "month" && (tasksByDate[toKey(date)] || []).length > 0 ? <span className="pm-dash-dot" /> : null}
                        tileClassName={({ date, view: tileView }) => tileView === "month" && (tasksByDate[toKey(date)] || []).length > 0 && (tasksByDate[toKey(date)] || []).every(t => t.done) ? "pm-dash-complete" : ""}
                        className="pm-dash-calendar"
                      />
                      <p className="mt-4 text-center text-xs text-[var(--pm-dash-muted)]">Dates with tasks are marked with a dot. Click a day to see details.</p>
                    </motion.div>
                  ) : (
                    <motion.div key="day" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <p className="mb-4 text-sm font-bold">{formattedDate}</p>
                      {taskList(selectedTasks, selectedKey)}
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              <div className="min-w-0 space-y-5">
                <section className="rounded-[22px] border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-5 shadow-[0_6px_24px_rgba(50,45,100,.035)] sm:p-6">
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <div><h2 className="text-lg font-extrabold">Tasks for your day</h2><p className="mt-1 text-xs text-[var(--pm-dash-muted)]">{formattedDate}</p></div>
                    <span className="rounded-full bg-[#EEEAFE] px-3 py-1 text-xs font-bold text-[#6659CB] dark:bg-[#302D4E] dark:text-[#B4A8FF]">{dateDoneStats.done}/{dateDoneStats.total} done</span>
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); handleAddTask(); }} className="mb-4 flex gap-2">
                    <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add a study task..." aria-label="New task" className="min-w-0 flex-1 rounded-xl border border-[var(--pm-dash-border)] bg-[var(--pm-dash-soft)] px-3 py-3 text-sm text-[var(--pm-dash-text)] outline-none placeholder:text-[var(--pm-dash-muted)] focus:border-[#7467E8]" />
                    <button type="submit" disabled={!newTask.trim()} className="inline-flex items-center gap-1 rounded-xl bg-[#7467E8] px-4 text-sm font-bold text-white hover:bg-[#6356D7] disabled:opacity-50"><Plus size={17} /> Add</button>
                  </form>
                  {taskList(selectedTasks, selectedKey)}
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--pm-dash-soft)]"><div className="h-full rounded-full bg-[#7467E8] transition-all" style={{ width: `${dateDoneStats.pct}%` }} /></div>
                </section>
                <section className="rounded-[22px] border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-5 shadow-[0_6px_24px_rgba(50,45,100,.035)] sm:p-6">
                  <h2 className="mb-3 text-lg font-extrabold">Today at a glance</h2>
                  <p className="mb-4 text-xs text-[var(--pm-dash-muted)]">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
                  {taskList(todayTasks, todayKey)}
                </section>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] px-5 py-4 text-sm">
              <div><p className="font-bold">Need a hand with your study plan?</p><p className="mt-1 text-xs text-[var(--pm-dash-muted)]">Your AI assistant is ready when you are.</p></div>
              <Link to="/chatbot" className="inline-flex items-center gap-2 font-bold text-[#7467E8] hover:underline">Open AI Chatbot <ArrowRight size={16} /></Link>
            </div>
      <style>{`
        [data-pm-dashboard] .pm-dash-calendar { width:100%; border:0; background:transparent; color:var(--pm-dash-text); font-family:inherit; }
        [data-pm-dashboard] .react-calendar__navigation { display:flex; align-items:center; margin-bottom:12px; gap:4px; }
        [data-pm-dashboard] .react-calendar__navigation button { min-width:36px; border-radius:10px; font-weight:700; font-size:14px; }
        [data-pm-dashboard] .react-calendar__navigation button:hover, [data-pm-dashboard] .react-calendar__navigation button:focus { background:var(--pm-dash-soft); }
        [data-pm-dashboard] .react-calendar__month-view__weekdays { color:var(--pm-dash-muted); font-size:11px; font-weight:800; text-transform:uppercase; text-decoration:none; }
        [data-pm-dashboard] .react-calendar__month-view__weekdays abbr { text-decoration:none; }
        [data-pm-dashboard] .react-calendar__tile { position:relative; min-height:59px; padding:12px 2px; border-radius:12px; font-size:13px; font-weight:600; color:var(--pm-dash-text); }
        [data-pm-dashboard] .react-calendar__tile:hover, [data-pm-dashboard] .react-calendar__tile:focus { background:var(--pm-dash-soft); }
        [data-pm-dashboard] .react-calendar__tile--now { background:#EEEAFE; color:#6659CB; }
        [data-pm-dashboard] .react-calendar__tile--active, [data-pm-dashboard] .react-calendar__tile--active:hover { background:#7467E8; color:white; }
        [data-pm-dashboard] .react-calendar__month-view__days__day--neighboringMonth { opacity:.35; }
        [data-pm-dashboard] .react-calendar__month-view__days__day--weekend { color:inherit; }
        [data-pm-dashboard] .pm-dash-dot { position:absolute; bottom:7px; left:calc(50% - 2px); height:4px; width:4px; border-radius:50%; background:#7467E8; }
        [data-pm-dashboard] .react-calendar__tile--active .pm-dash-dot { background:white; }
        [data-pm-dashboard] .pm-dash-complete .pm-dash-dot { background:#39A782; }
        @media(max-width:440px){[data-pm-dashboard] .react-calendar__tile{min-height:45px;padding:8px 1px;font-size:12px}}
      `}</style>
    </AppLayout>
  );
};

export default DashboardWithCalendar;
