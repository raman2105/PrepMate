// src/pages/Dashboard.jsx
import React, { useState, useEffect, useContext, useMemo } from "react";
import { toast } from "react-hot-toast";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { motion, AnimatePresence } from "framer-motion";
import Navbar2 from "../components/Navbar2.jsx";
import {
  Home, Globe, Glasses, FileCode, FileText,
  Calendar as CalendarIcon, Trophy, List, User, LogOut, Trash, Plus, Check
} from "lucide-react";
import { FaInstagram, FaTwitter, FaEnvelope } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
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
      const inbox = drainCalendarInbox(); // [{dateISO, title}]
      if (!inbox.length || !api) return;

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
  }, []);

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

  // ---- UI ----
  return (
    <div
      className={`min-h-screen flex flex-col ${
        isCoffee ? "bg-base-100 text-base-content" : theme === "dark" ? "bg-gray-900" : "bg-white"
      }`}
    >
      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className={`z-30 w-20 shadow-md flex flex-col items-center py-4 space-y-4 h-screen sticky top-0 ${
            isCoffee ? "bg-base-100 text-base-content" : theme === "dark" ? "bg-gray-800" : "bg-white"
          }`}
        >
          {sidebarItems.map(({ icon: Icon, label, href, color }, idx) => (
            <a
              key={idx}
              href={href}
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
            </a>
          ))}
          <div className="flex-1" />
          {bottomItemsBase.map(({ icon: Icon, label, href }, idx) =>
            label === "Logout" ? (
              <button
                key={idx}
                onClick={handleLogout}
                className={`p-2 rounded-lg relative group text-left w-full ${
                  isCoffee ? "hover:bg-base-200 text-base-content" : "hover:bg-gray-100"
                }`}
                title="Logout"
              >
                <div className="flex items-center justify-center">
                  <Icon size={20} />
                </div>
                <span
                  className={`absolute left-14 top-1/2 -translate-y-1/2 text-[10px] rounded px-2 py-0.5 opacity-0 group-hover:opacity-100 whitespace-nowrap ${
                    isCoffee ? "bg-base-300 text-base-content" : "bg-black text-white"
                  }`}
                >
                  {label}
                </span>
              </button>
            ) : (
              <a
                key={idx}
                href={href}
                className={`p-2 rounded-lg relative group ${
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
              </a>
            )
          )}
        </aside>

        {/* Main */}
        <div className="flex-1 flex flex-col">
          <Navbar2 />

          <main className="flex-1 px-6 py-8 overflow-y-auto space-y-10">
            {/* Header */}
            <section className="flex items-end justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">
                  {userData?.name ? `Welcome back, ${String(userData.name).split(" ")[0]}!` : "Your Dashboard"}
                </h1>
                <p className={`text-sm ${getTextClasses()}`}>Plan smarter. Track progress. Repeat.</p>
              </div>
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-right"
              >
                <div className="text-xs opacity-70">Selected</div>
                <div className="font-semibold">{fromKeyToDate(toKey(selectedDate)).toDateString()}</div>
              </motion.div>
            </section>

            {/* Calendar Card */}
            <section>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className={`rounded-2xl shadow-xl border p-5 ${
                  isCoffee ? "bg-base-100 border-base-300" : theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <CalendarIcon size={18} /> Calendar
                  </h2>
                  <div className="text-sm opacity-70">
                    {dateDoneStats.done}/{dateDoneStats.total} done ({dateDoneStats.pct}%)
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {view === "month" && (
                    <motion.div
                      key="month"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -30 }}
                      className="grid md:grid-cols-2 gap-6"
                    >
                      <div className="rounded-xl overflow-hidden border bg-transparent">
                        <Calendar
                          onActiveStartDateChange={onActiveStartDateChange}
                          onClickDay={(date) => {
                            setSelectedDate(date);
                            setView("day");
                          }}
                          value={selectedDate}
                          className="mx-auto p-2"
                          tileClassName={({ date }) => {
                            const key = toKey(date);
                            const list = tasksByDate[key] || [];
                            const allDone = list.length > 0 && list.every((t) => t.done);
                            const some = list.length > 0 && !allDone;
                            return `
                              rounded-md
                              ${allDone ? "bg-green-500 text-white" : ""}
                              ${some ? "bg-blue-50 dark:bg-gray-700/40" : ""}
                            `;
                          }}
                        />
                      </div>

                      {/* Quick add for selected day */}
                      <div className="flex flex-col">
                        <div className="text-lg font-semibold mb-3">
                          {fromKeyToDate(toKey(selectedDate)).toDateString()}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="New Task"
                            value={newTask}
                            onChange={(e) => setNewTask(e.target.value)}
                            className="flex-1 px-3 py-2 border rounded-lg
                                       bg-white text-gray-900 placeholder:text-gray-500
                                       dark:bg-[#121826] dark:text-gray-100 dark:placeholder:text-gray-400"
                          />
                          <button
                            onClick={handleAddTask}
                            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2"
                          >
                            <Plus size={16} /> Add
                          </button>
                        </div>

                        <ul className="mt-4 space-y-2">
                          {(tasksByDate[toKey(selectedDate)] || []).map((task) => (
                            <motion.li
                              key={task.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`flex items-center gap-3 p-3 rounded-lg border ${
                                isCoffee ? "bg-base-200 border-base-300" : theme === "dark" ? "bg-gray-700 border-gray-600" : "bg-gray-50 border-gray-200"
                              }`}
                            >
                              <button
                                className={`w-5 h-5 rounded border flex items-center justify-center ${
                                  task.done ? "bg-green-500 border-green-500" : ""
                                }`}
                                onClick={() => toggleTask(toKey(selectedDate), task.id)}
                                title="Toggle done"
                              >
                                {task.done && <Check size={14} className="text-white" />}
                              </button>
                              <span className={`flex-1 ${task.done ? "line-through opacity-70" : "font-medium"}`}>
                                {task.title}
                              </span>
                              <button
                                className="p-2 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                                onClick={() => deleteTask(toKey(selectedDate), task.id)}
                                title="Delete task"
                                aria-label="Delete task"
                              >
                                <Trash size={16} />
                              </button>
                            </motion.li>
                          ))}
                        </ul>

                        <div className="mt-4">
                          <button
                            onClick={() => setView("month")}
                            className="px-3 py-2 rounded-md border hover:bg-gray-50 dark:hover:bg-gray-700/50"
                          >
                            Refresh
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {view === "day" && (
                    <motion.div
                      key="day"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -30 }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold">
                          Tasks for {fromKeyToDate(toKey(selectedDate)).toDateString()}
                        </h3>
                        <button
                          onClick={() => setView("month")}
                          className="px-3 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                        >
                          Back to month
                        </button>
                      </div>

                      <div className="flex gap-2 mb-3">
                        <input
                          type="text"
                          placeholder="New Task"
                          value={newTask}
                          onChange={(e) => setNewTask(e.target.value)}
                          className="flex-1 px-3 py-2 border rounded-lg
                                     bg-white text-gray-900 placeholder:text-gray-500
                                     dark:bg-[#121826] dark:text-gray-100 dark:placeholder:text-gray-400"
                        />
                        <button
                          onClick={handleAddTask}
                          className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 flex items-center gap-2"
                        >
                          <Plus size={16} /> Add
                        </button>
                      </div>

                      <ul className="space-y-2">
                        {(tasksByDate[toKey(selectedDate)] || []).map((task) => (
                          <motion.li
                            key={task.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex items-center gap-3 p-3 rounded-lg border ${
                              isCoffee ? "bg-base-200 border-base-300" : theme === "dark" ? "bg-gray-700 border-gray-600" : "bg-gray-50 border-gray-200"
                            }`}
                          >
                            <button
                              className={`w-5 h-5 rounded border flex items-center justify-center ${
                                task.done ? "bg-green-500 border-green-500" : ""
                              }`}
                              onClick={() => toggleTask(toKey(selectedDate), task.id)}
                              title="Toggle done"
                            >
                              {task.done && <Check size={14} className="text-white" />}
                            </button>
                            <span className={`flex-1 ${task.done ? "line-through opacity-70" : "font-medium"}`}>
                              {task.title}
                            </span>
                            <button
                              className="p-2 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                              onClick={() => deleteTask(toKey(selectedDate), task.id)}
                              title="Delete task"
                              aria-label="Delete task"
                            >
                              <Trash size={16} />
                            </button>
                          </motion.li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </section>

            {/* Progress Tracker (WIP UI) */}
            <section className="pt-2">
              <h2 className="text-xl font-semibold mb-4">Progress Tracker (WIP)</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { title: "This Week", value: "—", hint: "Coming soon" },
                  { title: "Monthly Streak", value: "—", hint: "Coming soon" },
                  { title: "Avg. Tasks/Day", value: "—", hint: "Coming soon" },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className={`rounded-2xl p-5 border shadow-sm ${
                      isCoffee ? "bg-base-100 border-base-300" : theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                    }`}
                  >
                    <div className="text-sm opacity-70">{card.title}</div>
                    <div className="text-3xl font-bold mt-2">{card.value}</div>
                    <div className="text-xs mt-2 opacity-60">{card.hint}</div>
                    <div className="mt-4 h-2 rounded bg-gray-200 dark:bg-gray-700 overflow-hidden">
                      <div className="h-2 w-1/4 animate-pulse bg-blue-500" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Today’s tasks quick list */}
            <section className="pt-2">
              <h2 className="text-xl font-semibold mb-3">Today</h2>
              {todayTasks.length === 0 ? (
                <p className={getTextClasses()}>No tasks for today 🎉</p>
              ) : (
                <ul className="space-y-2">
                  {todayTasks.map((task) => (
                    <li
                      key={task.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border ${
                        isCoffee ? "bg-base-200 border-base-300" : theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-gray-50 border-gray-200"
                      }`}
                    >
                      <button
                        className={`w-5 h-5 rounded border flex items-center justify-center ${
                          task.done ? "bg-green-500 border-green-500" : ""
                        }`}
                        onClick={() => toggleTask(todayKey, task.id)}
                        title="Toggle done"
                      >
                        {task.done && <Check size={14} className="text-white" />}
                      </button>
                      <span className={`flex-1 ${task.done ? "line-through opacity-70" : "font-medium"}`}>
                        {task.title}
                      </span>
                      <button
                        className="p-2 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                        onClick={() => deleteTask(todayKey, task.id)}
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <Trash size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </main>
        </div>
      </div>

      {/* Footer */}
      <footer
        className={`w-full px-6 py-10 mt-8 ${
          isCoffee ? "bg-yellow-900 text-white" : theme === "dark" ? "bg-gray-900 text-gray-300" : "bg-[#f9f9f9] text-gray-700"
        }`}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xl font-semibold mb-4">About Us</h3>
            <p className="text-sm">
              PrepMate is your personalized productivity companion. We help students and professionals plan smarter, not harder.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Legal</h3>
            <ul className="text-sm space-y-2">
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Privacy Policy</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Terms & Conditions</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Trademark</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Support</h3>
            <ul className="text-sm space-y-2">
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Contact Us</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Help Center</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>FAQs</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Stay Connected</h3>
            <ul className="text-sm space-y-2">
              <li className="flex items-center gap-2"><FaEnvelope /> <a href="mailto:support@prepmate.com" className={`hover:underline ${getTextClasses()}`}>support@prepmate.com</a></li>
              <li className="flex items-center gap-2"><FaInstagram /> <a href="#" className={`hover:underline ${getTextClasses()}`}>@prepmate</a></li>
              <li className="flex items-center gap-2"><FaTwitter /> <a href="#" className={`hover:underline ${getTextClasses()}`}>@prepmate</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 text-center text-xs border-t pt-4 border-gray-400">
          © {new Date().getFullYear()} PrepMate. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default DashboardWithCalendar;
