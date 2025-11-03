// src/pages/Chatbot.jsx
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import Navbar from "../components/Navbar.jsx";
import { AppContent } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";

// Markdown + syntax highlighting
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
// (theme can also live in global CSS)
import "highlight.js/styles/github-dark.css";

/** ---------- Small helpers for Plan A bridge (no backend needed) ---------- **/

// Extract the first fenced ```json block containing {"type":"study_plan", ...}
function extractStudyPlanFromMarkdown(md = "") {
  try {
    const fence = /```json\s*([\s\S]*?)\s*```/i;
    const m = md.match(fence);
    if (!m) return null;
    const obj = JSON.parse(m[1]);
    if (!obj || obj.type !== "study_plan") return null;
    return obj;
  } catch {
    return null;
  }
}

// Map week_1_schedule (with "Mon"/"Tue") to concrete Date objects.
// We pick the NEXT Monday from "today" and map Mon..Sun relative to that.
function getNextMonday(base = new Date()) {
  const d = new Date(base);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = (8 - day) % 7 || 7; // next Monday (>=1 day ahead)
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

const DAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

// We only need titles; user asked times like "first 1 hour / next 2 hours" already in text
// We'll render each block title as a single task for the target date.
function planToInboxTasks(planJson) {
  if (!planJson?.week_1_schedule) return [];
  const startMonday = getNextMonday(new Date());
  const out = [];

  for (const entry of planJson.week_1_schedule) {
    const dayKey = (entry.day || "").slice(0, 3); // ensure Mon/Tue/...
    if (!(dayKey in DAY_INDEX)) continue;
    const date = new Date(startMonday);
    date.setDate(startMonday.getDate() + DAY_INDEX[dayKey]);

    const blocks = Array.isArray(entry.blocks) ? entry.blocks : [];
    for (const b of blocks) {
      const title = (b?.title || "").trim();
      if (!title) continue;
      out.push({
        dateISO: date.toISOString(),
        title,
      });
    }
  }
  return out;
}

// Push tasks to a local inbox the Dashboard will drain on load
function enqueueCalendarTasks(tasks = []) {
  try {
    const key = "pm_calendar_inbox";
    const prev = JSON.parse(localStorage.getItem(key) || "[]");
    const next = [...prev, ...tasks];
    localStorage.setItem(key, JSON.stringify(next));
    return next.length;
  } catch {
    return 0;
  }
}

/** ------------------------------------------------------------------------ **/

const Chatbot = () => {
  const { userData, getUserData, isLoggedin, backendUrl } = useContext(AppContent);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(
    () => localStorage.getItem("pm_last_session") || null
  );
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [renaming, setRenaming] = useState({ id: null, value: "" });
  const [confirmDelete, setConfirmDelete] = useState({ id: null, open: false });
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const navigate = useNavigate();
  const messagesRef = useRef(null);

  // hydrate user if needed
  useEffect(() => {
    if (isLoggedin && !userData) {
      getUserData?.().catch((e) => console.error("getUserData failed:", e));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedin]);

  // helper: sort sessions by updatedAt desc
  const sortSessions = (arr) =>
    [...arr].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));

  // fetch sessions when logged in
  useEffect(() => {
    if (!isLoggedin) return;
    setSessionsLoading(true);
    axios
      .get(`${backendUrl}/api/chat/sessions`, { withCredentials: true })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        const sorted = sortSessions(data);
        setSessions(sorted);

        const last = localStorage.getItem("pm_last_session");
        if (last && sorted.some((s) => s._id === last)) {
          setActiveSession(last);
        } else if (!last && sorted.length > 0) {
          setActiveSession(sorted[0]._id);
          localStorage.setItem("pm_last_session", sorted[0]._id);
        } else {
          // no sessions: ensure we're in empty state
          setActiveSession(null);
          localStorage.removeItem("pm_last_session");
          setMessages([]);
        }
      })
      .catch((err) => {
        console.error("Fetch sessions failed:", err);
      })
      .finally(() => setSessionsLoading(false));
  }, [isLoggedin, backendUrl]);

  // load messages when activeSession changes
  useEffect(() => {
    if (!activeSession) return;

    localStorage.setItem("pm_last_session", activeSession);

    axios
      .get(`${backendUrl}/api/chat/${activeSession}/messages`, { withCredentials: true })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        const ui = data.map((m) => ({
          sender: m.role === "user" ? "user" : "bot",
          text: m.text,
        }));
        setMessages(ui.length ? ui : getInitialGreeting());
      })
      .catch((err) => {
        console.error("Load chat messages failed:", err);
        setMessages(getInitialGreeting());
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession]);

  // Keep scroll at bottom on new messages
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  // helper: initial greeting (local)
  const getInitialGreeting = () => {
    const stored = (() => {
      try {
        return JSON.parse(localStorage.getItem("user") || "null");
      } catch {
        return null;
      }
    })();
    const nameSource = userData?.name || userData?.fullName || stored?.name || stored?.fullName;
    const first = nameSource ? String(nameSource).split(" ")[0] : null;
    const welcome = first ? `Hey ${first}, how can I help you today?` : `Hey there — how can I help you today?`;

    return [
      { sender: "bot", text: welcome },
      { sender: "bot", text: "Type your question below to get started." },
    ];
  };

  // Append to UI messages
  const appendMessage = (msg) => setMessages((prev) => [...prev, msg]);

  // Create new chat session
  const handleNewChat = async () => {
    if (!isLoggedin) {
      navigate("/login");
      return;
    }
    try {
      const { data } = await axios.post(`${backendUrl}/api/chat/new`, {}, { withCredentials: true });
      if (data && data._id) {
        const next = sortSessions([data, ...sessions]);
        setSessions(next);
        setActiveSession(data._id);
        setMessages(getInitialGreeting());
        localStorage.setItem("pm_last_session", data._id);
      }
    } catch (err) {
      console.error("New chat failed:", err);
    }
  };

  // Select existing chat
  const handleSelectChat = async (sessionId) => {
    setActiveSession(sessionId);
  };

  // Send message to backend
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || !activeSession) return;

    appendMessage({ sender: "user", text: trimmed });
    setInput("");
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${backendUrl}/api/chat/send`,
        { sessionId: activeSession, message: trimmed },
        { withCredentials: true }
      );

      const reply = data?.reply || "Sorry, I couldn't get a reply.";
      appendMessage({ sender: "bot", text: reply });

      // refresh sessions list ordering
      try {
        const sres = await axios.get(`${backendUrl}/api/chat/sessions`, { withCredentials: true });
        setSessions(sortSessions(Array.isArray(sres.data) ? sres.data : sessions));
      } catch {
        /* ignore */
      }
    } catch (err) {
      console.error("Chat send failed:", err);
      appendMessage({ sender: "bot", text: "Sorry, something went wrong." });
    } finally {
      setLoading(false);
    }
  };

  // Rename session (inline)
  const startRename = (s) => {
    setRenaming({ id: s._id, value: s.title || "" });
  };

  const cancelRename = () => {
    setRenaming({ id: null, value: "" });
  };

  const submitRename = async (e, sessionId) => {
    e.preventDefault();
    const newTitle = renaming.value.trim();
    setSessions((prev) => prev.map((s) => (s._id === sessionId ? { ...s, title: newTitle } : s)));
    setRenaming({ id: null, value: "" });

    try {
      await axios.patch(
        `${backendUrl}/api/chat/${sessionId}/rename`,
        { title: newTitle },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Rename failed:", err);
      try {
        const sres = await axios.get(`${backendUrl}/api/chat/sessions`, { withCredentials: true });
        setSessions(sortSessions(Array.isArray(sres.data) ? sres.data : sessions));
      } catch {
        /* ignore */
      }
    }
  };

  // Delete session
  const confirmDeleteSession = (id) => {
    setConfirmDelete({ id, open: true });
  };

  const doDeleteSession = async (id) => {
    setConfirmDelete({ id: null, open: false });

    // optimistic remove locally
    const remaining = sessions.filter((s) => s._id !== id);
    setSessions(sortSessions(remaining));

    // If deleted session was active, set active to first remaining or null
    if (activeSession === id) {
      const next = remaining.length ? remaining[0]._id : null;
      setActiveSession(next);
      if (next) localStorage.setItem("pm_last_session", next);
      else {
        localStorage.removeItem("pm_last_session");
        setMessages([]);
      }
    }

    try {
      await axios.delete(`${backendUrl}/api/chat/${id}/delete`, { withCredentials: true });
      if (remaining.length === 0) {
        setActiveSession(null);
        localStorage.removeItem("pm_last_session");
        setMessages([]);
      }
    } catch (err) {
      console.error("Delete failed:", err);
      try {
        const sres = await axios.get(`${backendUrl}/api/chat/sessions`, { withCredentials: true });
        const sorted = sortSessions(Array.isArray(sres.data) ? sres.data : []);
        setSessions(sorted);
        if (sorted.length > 0) {
          setActiveSession(sorted[0]._id);
          localStorage.setItem("pm_last_session", sorted[0]._id);
        } else {
          setActiveSession(null);
          localStorage.removeItem("pm_last_session");
          setMessages([]);
        }
      } catch {
        /* ignore */
      }
    }
  };

  // --- Message rendering: improved (Markdown + syntax highlight + copy) ---
  const copyMessageText = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgIdx(idx);
      setTimeout(() => setCopiedMsgIdx(null), 1000);
    } catch (e) {
      console.error("Copy failed", e);
    }
  };

  // Handle push plan to calendar inbox
  const handlePushPlanToCalendar = (plan) => {
    const tasks = planToInboxTasks(plan);
    if (!tasks.length) {
      toast.error("No Week 1 tasks found in the plan.");
      return;
    }
    const total = enqueueCalendarTasks(tasks);
    toast.success(`Week 1 added to Calendar Inbox (${tasks.length} tasks). Open Dashboard → Calendar to see them.`);
  };

  const Message = ({ sender, text, isLink, idx }) => {
    const isUser = sender === "user";
    const safeText = typeof text === "string" ? text : String(text || "");
    const hasCode = safeText.includes("```");
    const userBubbleStyle = isUser ? { color: "#ffffff" } : undefined;

    // Detect study plan JSON in this message
    const detectedPlan = !isUser ? extractStudyPlanFromMarkdown(safeText) : null;

    return (
      <div className={`chat ${isUser ? "chat-end" : "chat-start"} mb-3`}>
        <div
          className={`chat-bubble max-w-[70%] ${isUser ? "bg-primary text-white" : "bg-base-200 text-base-content"} break-words relative`}
          style={userBubbleStyle}
        >
          {hasCode && (
            <div className="absolute top-2 right-2 flex items-center gap-2 z-10">
              <button
                onClick={() => copyMessageText(safeText, idx)}
                className="btn btn-xs btn-ghost"
                aria-label="Copy message"
                title="Copy message"
              >
                {copiedMsgIdx === idx ? "Copied" : "Copy"}
              </button>
            </div>
          )}

          {isLink ? (
            <span>
              {safeText}{" "}
              <a href="/dashboard" className="underline text-blue-400 hover:text-blue-600">Click here</a>
            </span>
          ) : (
            <>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeHighlight]}
                  components={{
                    p({ children }) {
                      return <p className="m-0 mb-2 leading-relaxed text-sm">{children}</p>;
                    },
                    h1({ children }) { return <h1 className="text-lg font-semibold mt-2 mb-2">{children}</h1>; },
                    h2({ children }) { return <h2 className="text-base font-semibold mt-2 mb-1">{children}</h2>; },
                    h3({ children }) { return <h3 className="text-sm font-semibold mt-2 mb-1">{children}</h3>; },
                    ul({ children }) { return <ul className="list-disc pl-5 mb-2 text-sm">{children}</ul>; },
                    ol({ children }) { return <ol className="list-decimal pl-5 mb-2 text-sm">{children}</ol>; },
                    li({ children }) { return <li className="mb-1">{children}</li>; },
                    code({ inline, children, className, ...props }) {
                      if (inline) {
                        return <code className="bg-base-300 px-1 rounded text-xs font-mono" {...props}>{children}</code>;
                      }
                      return (
                        <pre className="rounded-lg p-3 overflow-x-auto text-sm font-mono bg-[#0f1720]">
                          <code className={className} {...props}>{children}</code>
                        </pre>
                      );
                    },
                    table({ children }) {
                      return (
                        <div className="overflow-x-auto my-2">
                          <table className="table table-zebra w-full text-sm">
                            {children}
                          </table>
                        </div>
                      );
                    },
                    thead({ children }) { return <thead className="bg-base-300">{children}</thead>; },
                    tbody({ children }) { return <tbody>{children}</tbody>; },
                    tr({ children }) { return <tr className="border-b border-base-300">{children}</tr>; },
                    th({ children }) { return <th className="px-3 py-2 text-left font-semibold">{children}</th>; },
                    td({ children }) { return <td className="px-3 py-2 align-top">{children}</td>; },
                  }}
                >
                  {safeText}
                </ReactMarkdown>
              </div>

              {/* CTA: visible only when a valid study_plan JSON is present */}
              {detectedPlan && (
                <div className="mt-3">
                  <button
                    className="btn btn-sm btn-success"
                    onClick={() => handlePushPlanToCalendar(detectedPlan)}
                    title="Map Week 1 to your Dashboard Calendar"
                  >
                    ➕ Add Week 1 to Calendar
                  </button>
                  <div className="text-xs mt-1 opacity-70">
                    (Adds Week 1 tasks to next Monday–Sunday in your Dashboard calendar)
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  // Session label: show custom title if present else "Session N"
  const sessionLabel = (s, index) => {
    if (s.title && s.title.trim().length) return s.title;
    const idx = index + 1;
    return `Session ${idx}`;
  };

  // ----- Header (memoized to prevent blinking on keystrokes) -----
  const firstName = useMemo(() => {
    const raw = userData?.name || userData?.fullName;
    return raw ? String(raw).split(" ")[0] : null;
  }, [userData]);

  const HeaderBar = React.memo(function HeaderBar({ name }) {
    return (
      <div className="p-4 border-b bg-base-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">
              {name ? `Hello, ${name} 👋` : "Hello 👋"}
            </h3>
            <p className="text-sm text-gray-500">Ask anything study-related to get started</p>
          </div>
        </div>
      </div>
    );
  });

  // Sidebar: stacked UI like GPT
  const Sidebar = () => (
    <aside className="w-72 bg-base-200 p-4 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Chats</h2>
        <button onClick={handleNewChat} className="btn btn-sm btn-primary">+ New</button>
      </div>

      <div className="flex-1 overflow-auto space-y-2">
        {sessionsLoading && <div className="text-sm text-muted">Loading sessions...</div>}
        {!sessionsLoading && sessions.length === 0 && (
          <div className="text-sm text-muted">No chats yet — start a new one.</div>
        )}

        {!sessionsLoading && sessions.map((s, i) => {
          const isActive = s._id === activeSession;
          return (
            <div
              key={s._id}
              className={`p-3 rounded-lg border ${isActive ? "border-primary bg-primary/10" : "border-transparent hover:border-base-300"} flex items-start gap-3`}
              onClick={() => handleSelectChat(s._id)}
              role="button"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  {renaming.id === s._id ? (
                    <form onSubmit={(e) => submitRename(e, s._id)} className="flex gap-2 w-full">
                      <input
                        value={renaming.value}
                        onChange={(e) => setRenaming((r) => ({ ...r, value: e.target.value }))}
                        className="input input-sm input-bordered flex-1"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => { if (e.key === "Escape") cancelRename(); }}
                      />
                      <button type="submit" className="btn btn-sm btn-primary">Save</button>
                      <button type="button" onClick={(ev) => { ev.stopPropagation(); cancelRename(); }} className="btn btn-sm">✕</button>
                    </form>
                  ) : (
                    <>
                      <div className="font-medium truncate">{sessionLabel(s, i)}</div>
                      <div className="flex items-center gap-1">
                        <button
                          title="Rename"
                          onClick={(ev) => { ev.stopPropagation(); startRename(s); }}
                          className="btn btn-ghost btn-sm"
                        >
                          ✏️
                        </button>
                        <button
                          title="Delete"
                          onClick={(ev) => { ev.stopPropagation(); confirmDeleteSession(s._id); }}
                          className="btn btn-ghost btn-sm"
                        >
                          🗑️
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-1 truncate">
                  {s.updatedAt ? new Date(s.updatedAt).toLocaleString() : new Date(s.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 text-xs text-gray-500">
        You can rename sessions or delete them. Deleted sessions are removed permanently.
      </div>

      {confirmDelete.open && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmDelete({ id: null, open: false })} />
          <div className="bg-base-100 p-4 rounded-lg shadow-lg z-10 w-80">
            <h3 className="font-bold">Delete chat?</h3>
            <p className="text-sm text-gray-500 mt-2">This will permanently remove the selected chat session.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete({ id: null, open: false })}>Cancel</button>
              <button className="btn btn-error" onClick={() => doDeleteSession(confirmDelete.id)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );

  // Empty state UI
  const EmptyState = () => (
    <div className="flex-1 flex flex-col items-center justify-center gap-4">
      <div className="card bg-base-100 shadow-md w-1/2 p-6 text-center">
        <h2 className="text-xl font-semibold mb-2">No chats yet</h2>
        <p className="text-sm text-gray-500 mb-4">Start a new chat to get study help, quizzes, and practice questions.</p>
        <div className="flex justify-center gap-3">
          <button className="btn btn-primary" onClick={handleNewChat}>Start a new chat</button>
          <button className="btn btn-ghost" onClick={() => navigate("/dashboard")}>Go to dashboard</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen">
      <Navbar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        <main className="flex flex-col flex-1 bg-base-100">
          {/* Header without quick-action buttons (memoized to avoid blinking) */}
          <HeaderBar name={firstName} />

          {/* If no active session, show empty state */}
          {!activeSession && sessions.length === 0 ? (
            <EmptyState />
          ) : !activeSession && sessions.length > 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <button className="btn btn-primary" onClick={() => handleSelectChat(sessions[0]._id)}>
                Open {sessionLabel(sessions[0], 0)}
              </button>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div ref={messagesRef} className="flex-1 p-4 overflow-y-auto">
                {messages.map((msg, i) => (
                  <Message key={i} {...msg} idx={i} />
                ))}
              </div>

              {/* Input */}
              <div className="p-4 border-t border-base-300 bg-base-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="input input-bordered flex-1"
                    placeholder={isLoggedin ? "Type your message..." : "Please log in to chat"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    disabled={!isLoggedin}
                  />
                  <button
                    className={`btn btn-primary ${loading ? "loading" : ""}`}
                    onClick={handleSend}
                    disabled={loading || !isLoggedin}
                  >
                    {loading ? "..." : "Send"}
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Chatbot;
