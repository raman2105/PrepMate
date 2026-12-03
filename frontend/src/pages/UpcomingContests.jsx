import React, { useMemo, useState } from "react";
import GeneralPage from "./GeneralPage";
import {
  Trophy, Search, CalendarDays, ArrowUpRight, Clock3, MapPin, Users,
  Sparkles, Code2, BrainCircuit, Laptop2, Filter, ChevronLeft,
  ChevronRight, Bookmark, BookmarkCheck, CalendarRange, List,
  ExternalLink, SlidersHorizontal, Globe2, Zap, Award, Info
} from "lucide-react";

/**
 * PrepMate 2.0 — Upcoming Contests
 * Route: /upcomming-contest (kept to match the existing app route)
 * Component/file naming: UpcomingContests.jsx
 *
 * PHASE 1 UI DEMO: Events below are illustrative, not verified live listings.
 * No API calls, backend changes, or persistent browser storage.
 * Replace DEMO_EVENTS with an API response during the backend phase.
 */

const DAY = 86400000;
const dateOffset = (days, hour = 18) => {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

const DEMO_EVENTS = [
  { id: "demo-01", title: "Weekly Algorithm Challenge", organizer: "LeetCode", category: "Coding Contest", mode: "Online", level: "All levels", startAt: dateOffset(2, 8), duration: "1h 30m", prize: "Ranking points", description: "Four progressively challenging algorithmic problems. Sharpen your problem-solving skills.", tags: ["DSA", "Algorithms"], accent: "purple", url: "https://leetcode.com/contest/" },
  { id: "demo-02", title: "Global Hackathon Sprint", organizer: "Devpost", category: "Hackathon", mode: "Online", level: "Teams welcome", startAt: dateOffset(5), duration: "48 hours", prize: "See organizer", description: "Build a creative project with a team, demo your prototype and meet fellow makers.", tags: ["Web Dev", "Innovation"], accent: "peach", url: "https://devpost.com/hackathons" },
  { id: "demo-03", title: "AI Innovation Challenge", organizer: "Kaggle", category: "AI / ML", mode: "Online", level: "Intermediate", startAt: dateOffset(8), duration: "2 weeks", prize: "See organizer", description: "Experiment with machine learning approaches and improve your model through iteration.", tags: ["Machine Learning", "Python"], accent: "mint", url: "https://www.kaggle.com/competitions" },
  { id: "demo-04", title: "Competitive Programming Round", organizer: "Codeforces", category: "Coding Contest", mode: "Online", level: "All levels", startAt: dateOffset(11, 19), duration: "2 hours", prize: "Rating", description: "Practice speed, accuracy and strategy against a global community of coders.", tags: ["Problem Solving", "C++"], accent: "blue", url: "https://codeforces.com/contests" },
  { id: "demo-05", title: "Campus Builders Hackfest", organizer: "Devfolio", category: "Hackathon", mode: "Hybrid", level: "Students", startAt: dateOffset(15, 10), duration: "36 hours", prize: "See organizer", description: "Turn ideas into working products through collaboration, mentorship and rapid prototyping.", tags: ["Product", "Full Stack"], accent: "purple", url: "https://devfolio.co/hackathons" },
  { id: "demo-06", title: "Data Science Discovery Cup", organizer: "Kaggle", category: "AI / ML", mode: "Online", level: "Beginner friendly", startAt: dateOffset(19), duration: "3 weeks", prize: "See organizer", description: "Explore a dataset, build baselines and learn practical model evaluation.", tags: ["Data Science", "Analytics"], accent: "mint", url: "https://www.kaggle.com/competitions" },
  { id: "demo-07", title: "Weekend Coding Arena", organizer: "AtCoder", category: "Coding Contest", mode: "Online", level: "All levels", startAt: dateOffset(23, 17), duration: "1h 40m", prize: "Rating", description: "Test your logic with carefully designed programming challenges.", tags: ["Algorithms", "Logic"], accent: "peach", url: "https://atcoder.jp/contests/" },
  { id: "demo-08", title: "Student Innovation League", organizer: "Unstop", category: "Hackathon", mode: "Online", level: "Students", startAt: dateOffset(27, 9), duration: "3 days", prize: "See organizer", description: "Work on real-world problems and present solutions to a wider community.", tags: ["Innovation", "Teamwork"], accent: "blue", url: "https://unstop.com/hackathons" },
];

const categories = ["All events", "Hackathon", "Coding Contest", "AI / ML"];
const accents = {
  purple: { bg: "#EEEAFE", fg: "#7467E8" },
  peach: { bg: "#FFF0DF", fg: "#C77A38" },
  mint: { bg: "#DDF4E7", fg: "#24845E" },
  blue: { bg: "#E4F0FF", fg: "#4A7CBF" },
};
const icons = { Hackathon: Zap, "Coding Contest": Code2, "AI / ML": BrainCircuit };
const dateLabel = (value, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(value).toLocaleDateString("en-IN", opts);
const timeLabel = (value) => new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

function EventCard({ event, bookmarked, onBookmark }) {
  const Icon = icons[event.category] || Trophy;
  const color = accents[event.accent];
  return (
    <article className="pmc-event-card">
      <div className="flex items-start justify-between gap-3">
        <span className="pmc-category-icon" style={{ background: color.bg, color: color.fg }}><Icon size={21}/></span>
        <button type="button" onClick={() => onBookmark(event.id)} className={`pmc-icon-btn ${bookmarked ? "pmc-bookmarked" : ""}`}
          title={bookmarked ? "Remove from saved demo events" : "Save demo event"} aria-label={bookmarked ? "Remove bookmark" : "Bookmark event"}>
          {bookmarked ? <BookmarkCheck size={19}/> : <Bookmark size={19}/>}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="pmc-chip">{event.category}</span>
        <span className="pmc-chip pmc-chip-neutral"><Globe2 size={12}/>{event.mode}</span>
      </div>
      <h3 className="mt-3 text-[17px] font-extrabold leading-snug tracking-tight">{event.title}</h3>
      <p className="pmc-muted mt-1 text-xs font-semibold">Hosted on {event.organizer}</p>
      <p className="pmc-muted mt-3 min-h-[60px] text-[13px] leading-[1.65]">{event.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{event.tags.map(tag => <span key={tag} className="pmc-tag">{tag}</span>)}</div>
      <div className="pmc-card-divider"/>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div><p className="pmc-muted mb-1 flex items-center gap-1.5"><CalendarDays size={13}/> Starts</p><p className="font-extrabold">{dateLabel(event.startAt, { day: "numeric", month: "short" })}</p></div>
        <div><p className="pmc-muted mb-1 flex items-center gap-1.5"><Clock3 size={13}/> Time</p><p className="font-extrabold">{timeLabel(event.startAt)}</p></div>
        <div><p className="pmc-muted mb-1 flex items-center gap-1.5"><Users size={13}/> Eligibility</p><p className="font-extrabold">{event.level}</p></div>
        <div><p className="pmc-muted mb-1 flex items-center gap-1.5"><Award size={13}/> Rewards</p><p className="font-extrabold">{event.prize}</p></div>
      </div>
      <a href={event.url} target="_blank" rel="noopener noreferrer" className="pmc-card-link">
        Explore on {event.organizer} <ArrowUpRight size={17}/>
      </a>
    </article>
  );
}

function CalendarView({ events, onPickDate, selectedDate }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const year = month.getFullYear(), index = month.getMonth();
  const firstDay = new Date(year, index, 1).getDay();
  const daysInMonth = new Date(year, index + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return <div className="pmc-calendar">
    <div className="flex items-center justify-between gap-3 px-2 pb-5">
      <div><h3 className="text-lg font-extrabold">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3><p className="pmc-muted mt-1 text-xs">Select a highlighted day to filter events</p></div>
      <div className="flex gap-2"><button type="button" className="pmc-icon-btn" aria-label="Previous month" onClick={() => setMonth(new Date(year, index - 1, 1))}><ChevronLeft size={18}/></button><button type="button" className="pmc-icon-btn" aria-label="Next month" onClick={() => setMonth(new Date(year, index + 1, 1))}><ChevronRight size={18}/></button></div>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <div key={d} className="pmc-muted py-2 text-[11px] font-extrabold">{d}</div>)}
      {cells.map((day, i) => {
        const current = day && new Date(year, index, day);
        const dayEvents = current ? events.filter(e => sameDay(e.startAt, current)) : [];
        const selected = current && selectedDate && sameDay(current, selectedDate);
        return <button type="button" key={i} disabled={!day} onClick={() => onPickDate(selected ? null : current)}
          className={`pmc-day ${dayEvents.length ? "pmc-day-event" : ""} ${selected ? "pmc-day-selected" : ""}`}
          title={dayEvents.map(e => e.title).join(", ") || undefined}>
          {day || ""}{dayEvents.length > 0 && <span className="pmc-day-dot"/>}
        </button>;
      })}
    </div>
  </div>;
}

export default function UpcomingContests() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All events");
  const [mode, setMode] = useState("All formats");
  const [view, setView] = useState("grid");
  const [saved, setSaved] = useState([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);

  const toggleSaved = id => setSaved(prev => prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]);
  const filtered = useMemo(() => DEMO_EVENTS.filter(event => {
    const q = query.trim().toLowerCase();
    return (!q || `${event.title} ${event.organizer} ${event.category} ${event.description} ${event.tags.join(" ")}`.toLowerCase().includes(q))
      && (category === "All events" || event.category === category)
      && (mode === "All formats" || event.mode === mode)
      && (!savedOnly || saved.includes(event.id))
      && (!selectedDate || sameDay(event.startAt, selectedDate));
  }).sort((a, b) => new Date(a.startAt) - new Date(b.startAt)), [query, category, mode, savedOnly, saved, selectedDate]);

  const reset = () => { setQuery(""); setCategory("All events"); setMode("All formats"); setSavedOnly(false); setSelectedDate(null); };

  return <GeneralPage title="Upcoming Contests">
    <div data-pm-contests className="pmc-root">
      <div className="pmc-compact-intro">
        <div className="pmc-compact-copy">
          <span className="pmc-hero-label"><Sparkles size={13}/> YOUR NEXT BIG OPPORTUNITY</span>
          <h2>Compete. Create. <span className="pmc-hero-emphasis">Level up.</span></h2>
          <p>Discover coding contests, hackathons and AI challenges — all in one inspiring workspace.</p>
        </div>
        <div className="pmc-compact-pills" aria-label="Event types">
          <span className="pmc-hero-pill"><Trophy size={13}/> Coding contests</span>
          <span className="pmc-hero-pill"><Zap size={13}/> Hackathons</span>
          <span className="pmc-hero-pill"><BrainCircuit size={13}/> AI challenges</span>
        </div>
      </div>

      <div className="pmc-demo-notice"><Info size={15} className="shrink-0"/><p><strong>Demo preview:</strong> Event listings are illustrative, not confirmed. Links open official contest directories.</p></div>

      <div className="pmc-section-heading">
        <div><p className="pmc-eyebrow">EXPLORE OPPORTUNITIES</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight">Find your next challenge</h2><p className="pmc-muted mt-1 text-sm">Discover opportunities worth showing up for.</p></div>
        <div className="pmc-view-toggle"><button type="button" className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} title="Grid view"><List size={17}/> List</button><button type="button" className={view === "calendar" ? "active" : ""} onClick={() => setView("calendar")} title="Calendar view"><CalendarDays size={17}/> Calendar</button></div>
      </div>

      <div className="pmc-controls">
        <div className="pmc-search"><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search events, platforms or skills..." aria-label="Search events"/>{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>}</div>
        <div className="pmc-select-wrap"><SlidersHorizontal size={16}/><select value={mode} onChange={e => setMode(e.target.value)} aria-label="Filter event format"><option>All formats</option><option>Online</option><option>Hybrid</option></select></div>
      </div>
      <div className="pmc-filter-row">
        <div className="flex flex-wrap gap-2">{categories.map(c => <button key={c} type="button" onClick={() => setCategory(c)} className={`pmc-filter-pill ${category === c ? "active" : ""}`}>{c}</button>)}</div>
        <button type="button" onClick={() => setSavedOnly(v => !v)} className={`pmc-filter-pill ${savedOnly ? "active" : ""}`}><Bookmark size={14}/> Saved only</button>
      </div>
      <div className="pmc-results-line"><span>Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? "event" : "events"} {selectedDate ? `on ${dateLabel(selectedDate)}` : ""}</span>{(query || category !== "All events" || mode !== "All formats" || savedOnly || selectedDate) && <button type="button" onClick={reset}>Clear filters</button>}</div>

      {view === "calendar" && <div className="mb-6"><CalendarView events={DEMO_EVENTS} selectedDate={selectedDate} onPickDate={setSelectedDate}/></div>}
      {filtered.length ? <div className="pmc-grid">{filtered.map(event => <EventCard key={event.id} event={event} bookmarked={saved.includes(event.id)} onBookmark={toggleSaved}/>)}</div>
        : <div className="pmc-empty"><span><Search size={27}/></span><h3 className="mt-4 text-lg font-extrabold">No events found</h3><p className="pmc-muted mt-2 text-sm">Try another search or clear your filters.</p><button type="button" className="pmc-reset" onClick={reset}>Reset filters</button></div>}
      <div className="pmc-bottom-note"><Sparkles size={18}/><p><strong>Made for curious minds.</strong> Explore official contest directories and find something exciting to build next.</p></div>

      <style>{`
        [data-pm-contests]{--pmc-card:#fff;--pmc-soft:#F8F7FF;--pmc-border:#EAE8F2;--pmc-text:#28243F;--pmc-muted:#7E7B90;color:var(--pmc-text)}
        :root[data-theme="dark"] [data-pm-contests]{--pmc-card:#202235;--pmc-soft:#282A40;--pmc-border:#393A52;--pmc-text:#F3F1FF;--pmc-muted:#B5B2CB}
        [data-pm-contests] .pmc-muted{color:var(--pmc-muted)}
        [data-pm-contests] .pmc-hero{position:relative;overflow:hidden;min-height:275px;padding:34px clamp(22px,4vw,46px);border:1px solid #E4DEFF;border-radius:22px;background:linear-gradient(112deg,#F0EDFF 0%,#FAF8FF 54%,#E9F8F1 100%);color:#28243F}
        [data-pm-contests] .pmc-hero-glow{position:absolute;right:8%;top:-100px;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,rgba(171,153,255,.23),transparent 70%)}
        [data-pm-contests] .pmc-hero-label{display:inline-flex;align-items:center;gap:7px;color:#7467E8;font-size:10px;font-weight:900;letter-spacing:.13em}
        [data-pm-contests] .pmc-hero-emphasis{color:#7467E8}
        [data-pm-contests] .pmc-hero-pill{display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid #E6E1FF;border-radius:999px;background:rgba(255,255,255,.72);font-size:11px;font-weight:800;color:#625B83}
        [data-pm-contests] .pmc-hero-art{position:absolute;right:6%;top:50%;transform:translateY(-50%);width:210px;height:210px;display:flex;align-items:center;justify-content:center}
        [data-pm-contests] .pmc-art-ring{position:absolute;border:1px solid rgba(116,103,232,.2);border-radius:50%}
        [data-pm-contests] .pmc-art-ring-outer{inset:0}.pmc-art-ring-inner{inset:23px}
        [data-pm-contests] .pmc-art-trophy{width:120px;height:120px;border-radius:34px;display:flex;align-items:center;justify-content:center;transform:rotate(-9deg);color:#7467E8;background:linear-gradient(135deg,#E1DAFF,#fff);box-shadow:0 22px 35px rgba(116,103,232,.2)}
        [data-pm-contests] .pmc-art-spark{position:absolute;color:#7467E8;font-size:30px}.pmc-art-spark-a{top:5px;right:10px}.pmc-art-spark-b{bottom:5px;left:5px}
        [data-pm-contests] .pmc-demo-notice{display:flex;align-items:flex-start;gap:10px;margin:17px 0 24px;padding:13px 16px;border:1px solid var(--pmc-border);border-radius:12px;background:var(--pmc-soft);color:var(--pmc-muted);font-size:12px;line-height:1.6}
        [data-pm-contests] .pmc-demo-notice strong{color:var(--pmc-text)}
        [data-pm-contests] .pmc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
        [data-pm-contests] .pmc-stat{display:flex;align-items:center;gap:13px;padding:17px;border:1px solid var(--pmc-border);border-radius:16px;background:var(--pmc-card)}
        [data-pm-contests] .pmc-stat-icon{display:flex;align-items:center;justify-content:center;width:44px;height:44px;flex-shrink:0;border-radius:13px}
        [data-pm-contests] .pmc-purple{background:#EEEAFE;color:#7467E8}.pmc-mint{background:#DDF4E7;color:#24845E}.pmc-peach{background:#FFF0DF;color:#C77A38}.pmc-blue{background:#E4F0FF;color:#4A7CBF}
        [data-pm-contests] .pmc-stat-number{font-size:24px;font-weight:900;line-height:1.1}
        [data-pm-contests] .pmc-section-heading{display:flex;align-items:end;justify-content:space-between;gap:12px;margin:36px 0 18px}
        [data-pm-contests] .pmc-eyebrow{font-size:10px;font-weight:900;letter-spacing:.15em;color:#7467E8}
        [data-pm-contests] .pmc-view-toggle{display:flex;gap:4px;padding:4px;border:1px solid var(--pmc-border);border-radius:12px;background:var(--pmc-soft)}
        [data-pm-contests] .pmc-view-toggle button{display:flex;align-items:center;gap:7px;padding:9px 12px;border-radius:8px;font-size:12px;font-weight:800;color:var(--pmc-muted)}
        [data-pm-contests] .pmc-view-toggle button.active{background:var(--pmc-card);color:#7467E8;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        [data-pm-contests] .pmc-controls{display:flex;gap:10px}
        [data-pm-contests] .pmc-search{display:flex;align-items:center;gap:11px;flex:1;min-width:0;padding:0 14px;border:1px solid var(--pmc-border);border-radius:12px;background:var(--pmc-card);color:var(--pmc-muted)}
        [data-pm-contests] .pmc-search input{width:100%;min-width:0;padding:13px 0;background:transparent;outline:0;color:var(--pmc-text);font-size:13px}
        [data-pm-contests] .pmc-search input::placeholder{color:var(--pmc-muted)}
        [data-pm-contests] .pmc-select-wrap{display:flex;align-items:center;gap:8px;padding:0 13px;border:1px solid var(--pmc-border);border-radius:12px;background:var(--pmc-card);color:var(--pmc-muted)}
        [data-pm-contests] .pmc-select-wrap select{max-width:140px;padding:12px 0;outline:0;background:transparent;color:var(--pmc-text);font-size:12px;font-weight:800}
        [data-pm-contests] .pmc-select-wrap option{background:var(--pmc-card)}
        [data-pm-contests] .pmc-filter-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:14px 0}
        [data-pm-contests] .pmc-filter-pill{display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border:1px solid var(--pmc-border);border-radius:999px;background:var(--pmc-card);color:var(--pmc-muted);font-size:12px;font-weight:800;transition:all .15s}
        [data-pm-contests] .pmc-filter-pill:hover{border-color:#B9B0F6;color:#7467E8}
        [data-pm-contests] .pmc-filter-pill.active{border-color:#7467E8;background:#7467E8;color:#fff}
        [data-pm-contests] .pmc-results-line{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:20px 0 14px;font-size:12px;color:var(--pmc-muted)}
        [data-pm-contests] .pmc-results-line button{color:#7467E8;font-weight:800}
        [data-pm-contests] .pmc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}
        [data-pm-contests] .pmc-event-card{display:flex;flex-direction:column;min-width:0;padding:21px;border:1px solid var(--pmc-border);border-radius:18px;background:var(--pmc-card);box-shadow:0 4px 22px rgba(46,37,88,.035);transition:transform .18s,box-shadow .18s,border-color .18s}
        [data-pm-contests] .pmc-event-card:hover{transform:translateY(-3px);border-color:#D2C9FF;box-shadow:0 15px 34px rgba(46,37,88,.08)}
        [data-pm-contests] .pmc-category-icon{display:flex;align-items:center;justify-content:center;width:47px;height:47px;border-radius:14px}
        [data-pm-contests] .pmc-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border:1px solid var(--pmc-border);border-radius:9px;color:var(--pmc-muted);background:var(--pmc-card)}
        [data-pm-contests] .pmc-icon-btn:hover,[data-pm-contests] .pmc-bookmarked{color:#7467E8;border-color:#D8D1FF;background:var(--pmc-soft)}
        [data-pm-contests] .pmc-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border-radius:6px;background:#EEEAFE;color:#7467E8;font-size:10px;font-weight:800}
        [data-pm-contests] .pmc-chip-neutral{background:var(--pmc-soft);color:var(--pmc-muted)}
        [data-pm-contests] .pmc-tag{padding:5px 8px;border-radius:6px;background:var(--pmc-soft);color:var(--pmc-muted);font-size:10px;font-weight:700}
        [data-pm-contests] .pmc-card-divider{height:1px;margin:18px 0;background:var(--pmc-border)}
        [data-pm-contests] .pmc-card-link{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:auto;padding:12px 8px;border-radius:10px;background:#7467E8;color:#fff;font-size:12px;font-weight:800;text-decoration:none;transition:background .15s}
        [data-pm-contests] .pmc-card-link:hover{background:#6356D7}
        [data-pm-contests] .pmc-event-card .pmc-card-link{margin-top:20px}
        [data-pm-contests] .pmc-calendar{padding:22px;border:1px solid var(--pmc-border);border-radius:18px;background:var(--pmc-card)}
        [data-pm-contests] .pmc-day{position:relative;min-height:54px;border:1px solid var(--pmc-border);border-radius:9px;background:var(--pmc-soft);font-size:13px;font-weight:700}
        [data-pm-contests] .pmc-day:disabled{opacity:.2}
        [data-pm-contests] .pmc-day-event{border-color:#CFC6FF;background:#F3F0FF;color:#7467E8}
        [data-pm-contests] .pmc-day-selected{background:#7467E8!important;color:#fff!important}
        [data-pm-contests] .pmc-day-dot{position:absolute;bottom:6px;left:50%;width:5px;height:5px;transform:translateX(-50%);border-radius:50%;background:currentColor}
        [data-pm-contests] .pmc-empty{display:flex;align-items:center;flex-direction:column;justify-content:center;min-height:270px;padding:30px;border:1px dashed var(--pmc-border);border-radius:17px;background:var(--pmc-card)}
        [data-pm-contests] .pmc-empty>span{display:flex;align-items:center;justify-content:center;width:62px;height:62px;border-radius:19px;background:#EEEAFE;color:#7467E8}
        [data-pm-contests] .pmc-reset{margin-top:17px;padding:10px 15px;border-radius:10px;background:#7467E8;color:white;font-size:12px;font-weight:800}
        [data-pm-contests] .pmc-bottom-note{display:flex;align-items:center;gap:10px;margin-top:25px;padding:17px;border-radius:13px;background:var(--pmc-soft);color:var(--pmc-muted);font-size:12px}
        [data-pm-contests] .pmc-bottom-note svg{color:#7467E8;flex-shrink:0}
        @media(max-width:1180px){[data-pm-contests] .pmc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}[data-pm-contests] .pmc-hero-art{right:2%;opacity:.55}}
        @media(max-width:760px){[data-pm-contests] .pmc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}[data-pm-contests] .pmc-hero-art{display:none}[data-pm-contests] .pmc-grid{grid-template-columns:1fr}[data-pm-contests] .pmc-section-heading{align-items:flex-start;flex-direction:column}[data-pm-contests] .pmc-controls{flex-direction:column}[data-pm-contests] .pmc-select-wrap{align-self:flex-start}[data-pm-contests] .pmc-stat{padding:12px}[data-pm-contests] .pmc-stat-icon{width:39px;height:39px}[data-pm-contests] .pmc-stat-number{font-size:21px}[data-pm-contests] .pmc-hero{padding:26px 20px}[data-pm-contests] .pmc-hero h2{font-size:30px}}
        /* Compact, content-first header: keep the first event cards above the fold. */
        [data-pm-contests] .pmc-compact-intro{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:17px 20px;border:1px solid var(--pmc-border);border-radius:15px;background:var(--pmc-card)}
        [data-pm-contests] .pmc-compact-copy{min-width:0;flex:1 1 340px}
        [data-pm-contests] .pmc-compact-copy h2{margin:5px 0 3px;font-size:clamp(19px,2vw,25px);font-weight:900;line-height:1.25;letter-spacing:-.035em;color:var(--pmc-text)}
        [data-pm-contests] .pmc-compact-copy p{font-size:12px;line-height:1.5;color:var(--pmc-muted)}
        [data-pm-contests] .pmc-compact-pills{display:flex;gap:6px;flex-wrap:wrap}
        [data-pm-contests] .pmc-compact-pills .pmc-hero-pill{padding:7px 9px;background:var(--pmc-soft);border-color:var(--pmc-border);color:var(--pmc-muted);font-size:10px}
        [data-pm-contests] .pmc-demo-notice{margin:9px 0 0;padding:8px 12px;font-size:11px;line-height:1.4}
        [data-pm-contests] .pmc-section-heading{margin:17px 0 12px}
        [data-pm-contests] .pmc-section-heading h2{font-size:19px}
        [data-pm-contests] .pmc-filter-row{margin:10px 0}
        [data-pm-contests] .pmc-results-line{margin:12px 0 10px}
        @media(max-width:760px){[data-pm-contests] .pmc-compact-intro{padding:14px}[data-pm-contests] .pmc-compact-pills{gap:5px}[data-pm-contests] .pmc-compact-copy p{font-size:11px}}
      `}</style>
    </div>
  </GeneralPage>;
}
