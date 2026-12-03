import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import "highlight.js/styles/github-dark.css";
import { AppContent } from "../context/AppContext";
import Navbar2 from "../components/Navbar2.jsx";
import { BookOpen, CalendarDays, Check, Clipboard, Edit3, GraduationCap, Menu, MessageCircle, Plus, Send, Sparkles, Trash2, X } from "lucide-react";

const DAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const sortSessions = (items) => [...items].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
function getNextMonday() {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  d.setHours(0, 0, 0, 0);
  return d;
}
function parseStudyPlanMessage(markdown = "") {
  let plan = null;
  const visibleText = markdown.replace(/(?:^|\n)[ \t]*(`{3,}|~{3,})[ \t]*(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*\1[ \t]*(?=\r?\n|$)/gi, (block, fence, body) => {
    try {
      const value = JSON.parse(body);
      if (value?.type !== "study_plan" || !Array.isArray(value.week_1_schedule)) return block;
      if (!plan) plan = value;
      return "";
    } catch { return block; }
  });
  return { plan, visibleText: plan ? visibleText.trim().replace(/(?:^|\n)[ \t]*---[ \t]*$/, "").trimEnd() : markdown };
}
function planToInboxTasks(plan) {
  if (!Array.isArray(plan?.week_1_schedule)) return [];
  const monday = getNextMonday();
  return plan.week_1_schedule.flatMap((entry) => {
    const day = String(entry.day || "").slice(0, 3);
    if (!(day in DAY_INDEX)) return [];
    const date = new Date(monday);
    date.setDate(date.getDate() + DAY_INDEX[day]);
    return (Array.isArray(entry.blocks) ? entry.blocks : []).filter((b) => String(b?.title || "").trim()).map((b) => ({ dateISO: date.toISOString(), title: String(b.title).trim() }));
  });
}
function enqueueCalendarTasks(tasks) {
  try {
    const key = "pm_calendar_inbox";
    const current = JSON.parse(localStorage.getItem(key) || "[]");
    localStorage.setItem(key, JSON.stringify([...(Array.isArray(current) ? current : []), ...tasks]));
    return true;
  } catch { return false; }
}
function StudyPlanCard({ plan, onAddPlan }) {
  const [expanded, setExpanded] = useState(0);
  const days = plan.week_1_schedule.filter(d => d && Array.isArray(d.blocks));
  const overview = Array.isArray(plan.overview_weeks) ? plan.overview_weeks.filter(Boolean) : [];
  const dayNames = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
  return <section className="space-y-4">
    <div className="flex items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7467E8] text-white"><GraduationCap size={23}/></div><div className="min-w-0"><p className="text-xs font-semibold text-[var(--pm-muted)]">YOUR STUDY ROADMAP</p><h3 className="break-words text-lg font-extrabold">{String(plan.goal || "Personalized study plan")}</h3></div></div>
    <div className="grid grid-cols-3 gap-2">{[["Duration", plan.duration?.weeks ? `${plan.duration.weeks} weeks` : plan.duration?.months ? `${plan.duration.months} months` : "Week 1"], ["Daily study", plan.availability?.hours_per_day ? `${plan.availability.hours_per_day} hrs` : "Flexible"], ["Study days", plan.availability?.days_per_week ? `${plan.availability.days_per_week}/week` : `${days.length} planned`]].map(([label,value]) => <div key={label} className="min-w-0 rounded-xl border border-[var(--pm-border)] bg-[var(--pm-selected)] p-2 sm:p-3"><div className="break-words text-sm font-extrabold">{value}</div><div className="mt-1 text-[11px] text-[var(--pm-muted)]">{label}</div></div>)}</div>
    {overview.length > 0 && <details className="rounded-xl border border-[var(--pm-border)] p-3"><summary className="cursor-pointer text-sm font-bold">Full roadmap · {overview.length} weeks</summary><div className="mt-3 space-y-3">{overview.map((w,i) => <div key={i} className="border-l-2 border-[#7467E8] pl-3"><p className="text-sm font-bold">Week {String(w.week || i+1)} · {String(w.theme || "Study")}</p>{Array.isArray(w.objectives) && <p className="mt-1 text-xs leading-relaxed text-[var(--pm-muted)]">{w.objectives.map(String).join(" • ")}</p>}</div>)}</div></details>}
    <div className="flex items-center justify-between gap-2"><h4 className="font-extrabold">Week 1 · Daily schedule</h4><span className="text-xs text-[var(--pm-muted)]">{days.length} days</span></div>
    <div className="space-y-2">{days.map((day,i) => <div key={i} className="overflow-hidden rounded-xl border border-[var(--pm-border)]"><button type="button" aria-expanded={expanded===i} onClick={()=>setExpanded(expanded===i?-1:i)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-[var(--pm-selected)]"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--pm-selected)] text-xs font-extrabold text-[#7467E8]">{String(day.day || i+1).slice(0,3)}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{dayNames[String(day.day).slice(0,3)] || String(day.day || `Day ${i+1}`)}</span><span className="block break-words text-xs text-[var(--pm-muted)]">{String(day.theme || day.blocks[0]?.title || "Review / rest")} · {day.blocks.length} sessions</span></span><span aria-hidden="true" className="text-lg text-[var(--pm-muted)]">{expanded===i?"−":"+"}</span></button>{expanded===i && <div className="space-y-3 border-t border-[var(--pm-border)] px-3 py-3">{day.blocks.map((b,j) => <div key={j} className="flex items-start gap-3"><span className="w-24 shrink-0 rounded-md bg-[var(--pm-selected)] px-2 py-1 text-xs font-semibold text-[#7467E8]">{String(b?.phase || `Session ${j+1}`)}</span><span className="min-w-0 break-words pt-1 text-sm leading-relaxed">{String(b?.title || "Study")}</span></div>)}</div>}</div>)}</div>
    <button type="button" onClick={()=>onAddPlan(plan)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7467E8] px-4 py-3 text-sm font-bold text-white hover:bg-[#6356D7]"><CalendarDays size={17}/> Push to Calendar</button>
    <p className="text-center text-xs text-[var(--pm-muted)]">Adds Week 1 to your Calendar Inbox.</p>
  </section>;
}
function ChatMessage({ message, index, copiedIndex, onCopy, onAddPlan, allowPlan = true }) {
  const isUser = message.sender === "user";
  const text = typeof message.text === "string" ? message.text : String(message.text || "");
  const { plan, visibleText } = isUser || !allowPlan ? { plan: null, visibleText: text } : parseStudyPlanMessage(text);
  return (
    <div className={`flex w-full gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <div className="mt-1 hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#7467E8] sm:flex"><Sparkles size={18} /></div>}
      <div className={`group min-w-0 ${plan ? "w-full max-w-[95%] sm:max-w-[90%]" : "max-w-[92%] sm:max-w-[80%]"} ${isUser ? "rounded-[20px] rounded-tr-md bg-[#7467E8] px-4 py-3 text-white" : "rounded-[20px] rounded-tl-md border border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 py-3 text-[var(--pm-text)] shadow-sm"}`}>
        {plan ? <StudyPlanCard plan={plan} onAddPlan={onAddPlan}/> : <div className={`pm-chat-markdown prose prose-sm max-w-none break-words ${isUser ? "prose-invert" : "dark:prose-invert"}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{
            a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer" className="underline">{children}</a>,
            pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-xl bg-[#141522] p-3 text-sm text-[#F3F1FF]">{children}</pre>,
            code: ({ children, className, ...props }) => <code className={className || "rounded bg-black/10 px-1 py-0.5 text-[.9em]"} {...props}>{children}</code>,
            table: ({ children }) => <div className="my-3 overflow-x-auto"><table className="w-full border-collapse text-left text-sm">{children}</table></div>,
            th: ({ children }) => <th className="border border-current/15 p-2">{children}</th>,
            td: ({ children }) => <td className="whitespace-pre-line border border-current/15 p-2">{React.Children.map(children, child => typeof child === "string" ? child.replace(/<br\s*\/?\s*>/gi, "\n") : child)}</td>,
          }}>{visibleText}</ReactMarkdown>
        </div>}
        <div className={`mt-2 flex ${isUser ? "justify-end" : "justify-start"}`}>
          <button type="button" onClick={() => onCopy(plan ? [String(plan.goal || "Study plan"), ...plan.week_1_schedule.filter(Boolean).map(d => `${d.day}\n${(Array.isArray(d.blocks) ? d.blocks : []).map(b => `${b?.phase || ""}: ${b?.title || ""}`).join("\n")}`)].join("\n\n") : visibleText, index)} title="Copy message" className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] opacity-70 transition hover:opacity-100 ${isUser ? "text-white" : "text-[var(--pm-muted)]"}`}>
            {copiedIndex === index ? <Check size={13} /> : <Clipboard size={13} />}{copiedIndex === index ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}
export default function Chatbot() {
  const { userData, getUserData, isLoggedin, backendUrl } = useContext(AppContent);
  const navigate = useNavigate();
  const [mode, setMode] = useState("planner");
  const [doubtMessages, setDoubtMessages] = useState([]);
  const [doubtInput, setDoubtInput] = useState("");
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(() => localStorage.getItem("pm_last_session") || null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [renaming, setRenaming] = useState({ id: null, value: "" });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [sessionSearch, setSessionSearch] = useState("");
  const messagesRef = useRef(null);
  const requestId = useRef(0);
  const sendingRef = useRef(false);
  const firstName = useMemo(() => String(userData?.name || userData?.fullName || "").split(" ")[0], [userData]);
  const greeting = () => [{ sender: "bot", text: `Hey${firstName ? ` ${firstName}` : " there"}! How can I help you study today?` }, { sender: "bot", text: "Ask a question, break down a topic, or build a study plan." }];

  useEffect(() => { if (isLoggedin && !userData) getUserData?.().catch(console.error); }, [isLoggedin]);
  useEffect(() => {
    if (!isLoggedin) return;
    let alive = true;
    setSessionsLoading(true);
    axios.get(`${backendUrl}/api/chat/sessions`, { withCredentials: true }).then(({ data }) => {
      if (!alive) return;
      const sorted = sortSessions(Array.isArray(data) ? data : []);
      setSessions(sorted);
      const last = localStorage.getItem("pm_last_session");
      const selected = sorted.find((s) => s._id === last)?._id || sorted[0]?._id || null;
      setActiveSession(selected);
      if (selected) localStorage.setItem("pm_last_session", selected);
      else { localStorage.removeItem("pm_last_session"); setMessages([]); }
    }).catch((error) => { if (alive) { console.error(error); toast.error("Couldn't load your chats."); } }).finally(() => { if (alive) setSessionsLoading(false); });
    return () => { alive = false; };
  }, [isLoggedin, backendUrl]);
  useEffect(() => {
    const currentRequest = ++requestId.current;
    if (!activeSession) { setMessages([]); return; }
    localStorage.setItem("pm_last_session", activeSession);
    setMessages([]);
    axios.get(`${backendUrl}/api/chat/${activeSession}/messages`, { withCredentials: true }).then(({ data }) => {
      if (currentRequest !== requestId.current) return;
      const list = Array.isArray(data) ? data.map((m) => ({ sender: m.role === "user" ? "user" : "bot", text: m.text })) : [];
      setMessages(list.length ? list : greeting());
    }).catch((error) => { if (currentRequest === requestId.current) { console.error(error); setMessages(greeting()); } });
  }, [activeSession, backendUrl]);
  useEffect(() => { if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight; }, [messages, doubtMessages, mode, loading]);

  const handleNewChat = async () => {
    if (!isLoggedin) return navigate("/login");
    if (creating) return;
    setCreating(true);
    try {
      const { data } = await axios.post(`${backendUrl}/api/chat/new`, {}, { withCredentials: true });
      if (!data?._id) throw new Error("Missing session ID");
      setSessions((prev) => sortSessions([data, ...prev.filter((s) => s._id !== data._id)]));
      setActiveSession(data._id);
      localStorage.setItem("pm_last_session", data._id);
      setMobileSidebar(false);
    } catch (error) { console.error(error); toast.error("Couldn't create a chat."); }
    finally { setCreating(false); }
  };
  const selectSession = (id) => { if (loading) return toast("Wait for your response before switching chats."); setActiveSession(id); setMobileSidebar(false); };
  const sendDoubt = async () => {
    const text = doubtInput.trim();
    if (!text || sendingRef.current) return;
    if (!isLoggedin) return navigate("/login");
    sendingRef.current = true; setLoading(true); setDoubtInput("");
    setDoubtMessages(prev => [...prev, {sender:"user", text}]);
    try {
      const {data} = await axios.post(`${backendUrl}/api/chat/quick`, {message:text}, {withCredentials:true});
      setDoubtMessages(prev => [...prev, {sender:"bot", text:data.reply}]);
    } catch (error) {
      setDoubtMessages(prev => [...prev, {sender:"bot", text:error.response?.data?.error || "Unable to answer. Please try again."}]);
    } finally { sendingRef.current=false; setLoading(false); }
  };
  const handleSend = async (suggested) => {
    const text = String(suggested ?? input).trim();
    if (!text || loading || sendingRef.current) return;
    if (!isLoggedin) return navigate("/login");
    if (!activeSession) return toast.error("Start a chat first.");
    sendingRef.current = true;
    setLoading(true);
    setInput("");
    setMessages((prev) => [...prev, { sender: "user", text }]);
    try {
      const { data } = await axios.post(`${backendUrl}/api/chat/send`, { sessionId: activeSession, message: text }, { withCredentials: true });
      setMessages((prev) => [...prev, { sender: "bot", text: data?.reply || "Sorry, I couldn't get a reply." }]);
      try {
        const response = await axios.get(`${backendUrl}/api/chat/sessions`, { withCredentials: true });
        if (Array.isArray(response.data)) setSessions(sortSessions(response.data));
      } catch { /* noncritical */ }
    } catch (error) { console.error(error); setMessages((prev) => [...prev, { sender: "bot", text: "Sorry, something went wrong. Please try again." }]); toast.error("Couldn't send message."); }
    finally { setLoading(false); sendingRef.current = false; }
  };
  const submitRename = async (event, id) => {
    event.preventDefault();
    const title = renaming.value.trim();
    if (!title) return toast.error("Enter a chat title.");
    const previous = sessions;
    setSessions((items) => items.map((s) => s._id === id ? { ...s, title } : s));
    setRenaming({ id: null, value: "" });
    try { await axios.patch(`${backendUrl}/api/chat/${id}/rename`, { title }, { withCredentials: true }); }
    catch (error) { console.error(error); setSessions(previous); toast.error("Couldn't rename chat."); }
  };
  const deleteSession = async () => {
    const id = confirmDelete;
    if (!id) return;
    setConfirmDelete(null);
    try {
      await axios.delete(`${backendUrl}/api/chat/${id}/delete`, { withCredentials: true });
      const remaining = sessions.filter((s) => s._id !== id);
      setSessions(remaining);
      if (activeSession === id) {
        const next = remaining[0]?._id || null;
        setActiveSession(next);
        if (next) localStorage.setItem("pm_last_session", next);
        else { localStorage.removeItem("pm_last_session"); setMessages([]); }
      }
      toast.success("Chat deleted.");
    } catch (error) { console.error(error); toast.error("Couldn't delete chat."); }
  };
  const copyMessage = async (text, index) => {
    try { await navigator.clipboard.writeText(text); setCopiedIndex(index); window.setTimeout(() => setCopiedIndex(null), 1200); }
    catch { toast.error("Couldn't copy message."); }
  };
  const addPlan = (plan) => {
    const tasks = planToInboxTasks(plan);
    if (!tasks.length) return toast.error("No Week 1 tasks found in the plan.");
    if (!enqueueCalendarTasks(tasks)) return toast.error("Couldn't save calendar tasks.");
    toast.success(`Added ${tasks.length} tasks to Calendar Inbox. Open Dashboard → Calendar.`);
  };
  const visibleSessions = sessions.filter((s, i) => (s.title?.trim() || `Session ${i + 1}`).toLowerCase().includes(sessionSearch.toLowerCase()));
  const prompts = [
    { icon: BookOpen, title: "Explain a concept", text: "Explain a difficult concept in simple terms with examples." },
    { icon: CalendarDays, title: "Build a study plan", text: "Help me create a practical 7-day study plan." },
    { icon: GraduationCap, title: "Practice for an exam", text: "Quiz me on a topic and explain my mistakes." },
    { icon: Sparkles, title: "Summarize notes", text: "Help me turn my study notes into a concise summary." },
  ];
  return (
    <div data-pm-chat className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[var(--pm-bg)] text-[var(--pm-text)]">
      <Navbar2 />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {mode === "planner" && mobileSidebar && <button type="button" aria-label="Close chat sidebar" className="absolute inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setMobileSidebar(false)} />}
        {mode === "planner" && <aside className={`absolute inset-y-0 left-0 z-30 flex w-[285px] shrink-0 flex-col border-r border-[var(--pm-border)] bg-[var(--pm-sidebar)] transition-transform duration-200 lg:relative lg:translate-x-0 ${mobileSidebar ? "translate-x-0" : "-translate-x-full"} ${sidebarOpen ? "lg:w-[285px]" : "lg:w-0 lg:overflow-hidden lg:border-0"}`}>
          <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-5"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7467E8]">Your workspace</p><h2 className="mt-1 text-lg font-extrabold">Chat history</h2></div><button type="button" onClick={() => setMobileSidebar(false)} className="rounded-lg p-2 hover:bg-[var(--pm-hover)] lg:hidden" aria-label="Close sidebar"><X size={19}/></button></div>
          <div className="px-4"><button type="button" onClick={handleNewChat} disabled={creating} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#7467E8] font-bold text-white transition hover:bg-[#6356D7] disabled:opacity-60"><Plus size={18}/>{creating ? "Creating..." : "New chat"}</button><input aria-label="Search chats" placeholder="Search conversations..." value={sessionSearch} onChange={(e) => setSessionSearch(e.target.value)} className="mt-3 h-10 w-full rounded-xl border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3 text-sm outline-none focus:border-[#7467E8]" /></div>
          <div className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
            {sessionsLoading && <p className="px-3 text-sm text-[var(--pm-muted)]">Loading conversations...</p>}
            {!sessionsLoading && !visibleSessions.length && <p className="px-3 py-5 text-sm text-[var(--pm-muted)]">{sessions.length ? "No matching chats." : "No chats yet. Start a new one!"}</p>}
            {visibleSessions.map((s) => {
              const originalIndex = sessions.findIndex((item) => item._id === s._id);
              const title = s.title?.trim() || `Session ${originalIndex + 1}`;
              const selected = s._id === activeSession;
              return <div key={s._id} className={`group relative rounded-xl ${selected ? "bg-[var(--pm-selected)]" : "hover:bg-[var(--pm-hover)]"}`}>
                {renaming.id === s._id ? <form onSubmit={(e) => submitRename(e, s._id)} className="flex gap-1 p-2"><input autoFocus value={renaming.value} onChange={(e) => setRenaming((v) => ({ ...v, value: e.target.value }))} onKeyDown={(e) => { if (e.key === "Escape") setRenaming({ id: null, value: "" }); }} className="min-w-0 flex-1 rounded-lg border border-[#7467E8] bg-[var(--pm-surface)] px-2 py-1 text-sm outline-none" /><button type="submit" title="Save" className="p-1 text-[#7467E8]"><Check size={17}/></button><button type="button" title="Cancel" onClick={() => setRenaming({ id: null, value: "" })}><X size={17}/></button></form> : <div className="flex items-center gap-1 px-2"><button type="button" onClick={() => selectSession(s._id)} className="flex min-w-0 flex-1 items-center gap-2.5 py-3 text-left"><MessageCircle size={17} className={`shrink-0 ${selected ? "text-[#7467E8]" : "text-[var(--pm-muted)]"}`}/><span className="truncate text-sm font-semibold">{title}</span></button><button type="button" title="Rename chat" aria-label={`Rename ${title}`} onClick={() => setRenaming({ id: s._id, value: title })} className="rounded-md p-1 text-[var(--pm-muted)] opacity-70 hover:text-[#7467E8] group-hover:opacity-100"><Edit3 size={14}/></button><button type="button" title="Delete chat" aria-label={`Delete ${title}`} onClick={() => setConfirmDelete(s._id)} className="rounded-md p-1 text-[var(--pm-muted)] opacity-70 hover:text-red-500 group-hover:opacity-100"><Trash2 size={14}/></button></div>}
              </div>;
            })}
          </div>
          <div className="border-t border-[var(--pm-border)] px-5 py-4"><p className="text-xs text-[var(--pm-muted)]">Study smarter, one conversation at a time.</p></div>
        </aside>}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-[68px] shrink-0 items-center gap-3 border-b border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 sm:px-7">
            {mode === "planner" && <button type="button" onClick={() => { if (window.innerWidth < 1024) setMobileSidebar(true); else setSidebarOpen((v) => !v); }} className="rounded-xl border border-[var(--pm-border)] p-2 text-[var(--pm-muted)] hover:text-[#7467E8]" aria-label="Toggle chat history"><Menu size={19}/></button>}
            <div className="min-w-0"><h1 className="truncate text-base font-extrabold sm:text-lg">PrepMate AI Assistant</h1><p className="text-xs text-[var(--pm-muted)]">Your personal study companion</p></div>
            <div className="ml-auto flex gap-1 rounded-xl border border-[var(--pm-border)] p-1">
              {[['planner','Study Planner',CalendarDays],['doubt','Doubt Solver',GraduationCap]].map(([id,label,Icon]) => <button key={id} type="button" disabled={loading || creating} aria-pressed={mode===id} onClick={()=>{setMode(id);setMobileSidebar(false);setCopiedIndex(null);}} className={`flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold sm:px-3 ${mode===id?'bg-[#7467E8] text-white':'text-[var(--pm-muted)]'}`}><Icon size={15}/>{label}</button>)}
            </div>
          </header>
          {mode === "doubt" ? <>
            <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8"><div className="mx-auto flex max-w-[860px] flex-col gap-5">
              {!doubtMessages.length && <div className="py-12 text-center"><GraduationCap size={42} className="mx-auto text-[#7467E8]"/><h2 className="mt-4 text-2xl font-extrabold">What are you learning today?</h2><p className="mt-2 text-sm text-[var(--pm-muted)]">Ask a concept, paste code or solve a problem. Each question is independent.</p><div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-2">{['Explain Java polymorphism with examples','Explain SQL joins','How does recursion work?','Explain time complexity'].map(q=><button key={q} onClick={()=>setDoubtInput(q)} className="rounded-xl border border-[var(--pm-border)] p-3 text-left text-sm hover:border-[#7467E8]">{q}</button>)}</div></div>}
              {doubtMessages.map((message,index)=><ChatMessage key={`doubt-${index}`} message={message} index={index} copiedIndex={copiedIndex} onCopy={copyMessage} allowPlan={false}/>)}
              {loading && <p className="animate-pulse text-sm text-[var(--pm-muted)]">PrepMate is thinking...</p>}
            </div></div>
            <div className="border-t border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 py-3 sm:px-8"><div className="mx-auto max-w-[860px]"><div className="flex items-center justify-between pb-2 text-xs text-[var(--pm-muted)]"><span>No memory · Questions are independent</span><button disabled={loading} onClick={()=>{setDoubtMessages([]);setDoubtInput('');}} className="font-semibold text-[var(--pm-accent)]">Clear answers</button></div><div className="flex items-end gap-2 rounded-2xl border border-[var(--pm-border)] bg-[var(--pm-field)] p-2"><textarea rows={2} maxLength={16000} value={doubtInput} onChange={e=>setDoubtInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();sendDoubt();}}} disabled={loading||!isLoggedin} placeholder="Ask a standalone academic question..." className="min-w-0 flex-1 resize-y bg-transparent p-2 text-sm outline-none"/><button aria-label="Send question" disabled={loading||!doubtInput.trim()||!isLoggedin} onClick={sendDoubt} className="rounded-xl bg-[#7467E8] p-3 text-white disabled:opacity-40"><Send size={18}/></button></div><p className="mt-2 text-center text-[11px] text-[var(--pm-muted)]">Include relevant code or details in each question. Answers are not saved.</p></div></div>
          </> : !activeSession ? <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-7 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--pm-selected)] text-[#7467E8]"><Sparkles size={30}/></div><h2 className="mt-5 text-2xl font-extrabold sm:text-3xl">Ready to learn something new{firstName ? `, ${firstName}` : ""}?</h2><p className="mt-3 max-w-md text-sm leading-6 text-[var(--pm-muted)]">Start a conversation to get explanations, practice questions, and a study plan that works for you.</p><button type="button" onClick={handleNewChat} disabled={creating} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#7467E8] px-6 font-bold text-white hover:bg-[#6356D7]"><Plus size={18}/> Start a new chat</button></div> : <>
            <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-8"><div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
              {messages.map((message, index) => <ChatMessage key={`${activeSession}-${index}`} message={message} index={index} copiedIndex={copiedIndex} onCopy={copyMessage} onAddPlan={addPlan}/>)}
              {loading && <div className="flex items-center gap-3 text-sm text-[var(--pm-muted)]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pm-selected)] text-[#7467E8]"><Sparkles size={18}/></span><span className="animate-pulse">PrepMate is thinking...</span></div>}
            </div></div>
            {!loading && messages.length <= 2 && <div className="shrink-0 px-4 pb-3 sm:px-8"><div className="mx-auto grid max-w-[860px] grid-cols-2 gap-2 sm:grid-cols-4">{prompts.map(({ icon: Icon, title, text }) => <button key={title} type="button" onClick={() => handleSend(text)} className="flex min-h-[76px] flex-col items-start gap-2 rounded-xl border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3 text-left text-xs font-semibold transition hover:border-[#7467E8] hover:bg-[var(--pm-hover)]"><Icon size={17} className="text-[#7467E8]"/>{title}</button>)}</div></div>}
            <div className="shrink-0 border-t border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 py-3 sm:px-8"><div className="mx-auto flex max-w-[860px] items-end gap-3 rounded-2xl border border-[var(--pm-border)] bg-[var(--pm-field)] p-2 shadow-sm focus-within:border-[#7467E8]"><textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }} disabled={!isLoggedin || loading} placeholder={isLoggedin ? "Ask PrepMate anything..." : "Log in to start chatting"} className="max-h-32 min-h-[38px] min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[var(--pm-muted)] disabled:opacity-60"/><button type="button" onClick={() => handleSend()} disabled={!input.trim() || !isLoggedin || loading} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7467E8] text-white transition hover:bg-[#6356D7] disabled:opacity-40"><Send size={18}/></button></div><p className="mt-2 text-center text-[11px] text-[var(--pm-muted)]">Press Enter to send · Shift + Enter for a new line</p></div>
          </>}
        </main>
      </div>
      {confirmDelete && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmDelete(null); }}><div role="dialog" aria-modal="true" aria-label="Delete chat" className="w-full max-w-sm rounded-2xl border border-[var(--pm-border)] bg-[var(--pm-surface)] p-6 shadow-2xl"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600"><Trash2 size={20}/></div><h2 className="mt-4 text-lg font-extrabold">Delete this chat?</h2><p className="mt-2 text-sm text-[var(--pm-muted)]">This conversation will be permanently removed. This action can't be undone.</p><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-[var(--pm-border)] px-4 py-2 text-sm font-bold">Cancel</button><button type="button" onClick={deleteSession} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white">Delete chat</button></div></div></div>}
      <style>{`
        [data-pm-chat] { --pm-bg:#F8F7FF; --pm-surface:#FFFFFF; --pm-sidebar:#F4F2FD; --pm-field:#FFFFFF; --pm-text:#24243A; --pm-muted:#77758E; --pm-border:#E6E3F0; --pm-selected:#EEEAFE; --pm-hover:#F0EDFC; --pm-accent:#6659CC; }
        :root[data-theme="dark"] [data-pm-chat] { --pm-bg:#141522; --pm-surface:#202235; --pm-sidebar:#191B2B; --pm-field:#26283D; --pm-text:#F3F1FF; --pm-muted:#B7B4CC; --pm-border:#35364E; --pm-selected:#302D4E; --pm-hover:#292B41; --pm-accent:#B4A8FF; }
        [data-pm-chat] .pm-chat-markdown p { margin:.2rem 0 .65rem; line-height:1.7; }
        [data-pm-chat] .pm-chat-markdown p:last-child { margin-bottom:0; }
        [data-pm-chat] .pm-chat-markdown pre code { background:transparent; padding:0; }
        [data-pm-chat] .pm-chat-markdown ul, [data-pm-chat] .pm-chat-markdown ol { padding-left:1.25rem; }
      `}</style>
    </div>
  );
}
