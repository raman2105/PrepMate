// src/pages/Portfolio.jsx — PrepMate 2.0
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import GeneralPage from "./GeneralPage";
import { AppContent } from "../context/AppContext.jsx";
import {
  ArrowUpRight, Check, ExternalLink, FileImage, FileText, Globe2,
  LayoutGrid, Link2, Loader2, Maximize2, Plus, Sparkles, Trash2,
  UploadCloud, X, AlertCircle, FolderOpen,
} from "lucide-react";

const MAX_ITEMS = 4;
const BUILDERS = [
  { name: "GitHub Pages", url: "https://pages.github.com", hint: "Developer portfolios" },
  { name: "Vercel", url: "https://vercel.com/templates", hint: "Modern web projects" },
  { name: "Netlify", url: "https://www.netlify.com/templates", hint: "Fast site publishing" },
  { name: "Notion", url: "https://www.notion.so", hint: "Simple portfolio pages" },
  { name: "Carrd", url: "https://carrd.co", hint: "One-page websites" },
  { name: "Wix", url: "https://www.wix.com", hint: "Visual website builder" },
  { name: "Behance", url: "https://www.behance.net", hint: "Creative work" },
  { name: "Dribbble", url: "https://dribbble.com", hint: "Design showcases" },
  { name: "Google Sites", url: "https://sites.google.com", hint: "Quick publishing" },
];

const panel = "rounded-[24px] border border-base-content/10 bg-base-100 shadow-sm";
const field = "w-full rounded-2xl border border-base-content/15 bg-base-100 px-4 py-3 text-sm text-base-content outline-none transition focus:border-[#7467E8] focus:ring-4 focus:ring-[#7467E8]/10 placeholder:text-base-content/40";
const primary = "inline-flex items-center justify-center gap-2 rounded-2xl bg-[#7467E8] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6457d9] disabled:cursor-not-allowed disabled:opacity-50";

function absoluteUrl(url, backendUrl) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${String(backendUrl || "").replace(/\/$/, "")}/${String(url).replace(/^\//, "")}`;
}
function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return "Website"; }
}
function typeLabel(item) {
  if (item.type === "url") return "Website";
  if (item.mime?.startsWith("image/")) return "Image";
  if (item.mime === "application/pdf") return "PDF document";
  return "File";
}
function ItemIcon({ item, size = 19 }) {
  if (item.type === "url") return <Globe2 size={size} />;
  if (item.mime?.startsWith("image/")) return <FileImage size={size} />;
  return <FileText size={size} />;
}
function Preview({ item, expanded = false }) {
  const frameClass = expanded ? "h-full w-full" : "h-full w-full pointer-events-none";
  if (item.type === "url") {
    return (
      <div className="relative h-full w-full bg-base-200/60">
        <iframe title={`${item.title} preview`} src={item.url} loading="lazy" referrerPolicy="no-referrer" className={frameClass} />
        {!expanded && <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-base-100/90 px-3 py-2 text-center text-[11px] text-base-content/60 backdrop-blur">Some websites block embedded previews. Open the site to view it.</div>}
      </div>
    );
  }
  if (item.mime?.startsWith("image/")) return <img src={item.url} alt={item.title} className={`h-full w-full ${expanded ? "object-contain" : "object-cover"}`} />;
  if (item.mime === "application/pdf") return <object data={item.url} type="application/pdf" className="h-full w-full"><div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"><FileText size={38} className="text-[#7467E8]" /><p className="text-sm text-base-content/60">PDF preview unavailable in this browser.</p><a href={item.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#7467E8]">Open PDF</a></div></object>;
  return <div className="flex h-full flex-col items-center justify-center gap-3 text-base-content/50"><FileText size={38}/><span className="text-sm">Preview unavailable</span></div>;
}

export default function Portfolio() {
  const { backendUrl } = useContext(AppContent);
  const api = useMemo(() => axios.create({ baseURL: `${backendUrl}/api/portfolio`, withCredentials: true }), [backendUrl]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("link");
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef(null);
  const formRef = useRef(null);
  const canAdd = items.length < MAX_ITEMS;
  const remaining = Math.max(0, MAX_ITEMS - items.length);

  const normalize = (item) => item.type === "file" ? { ...item, url: absoluteUrl(item.url, backendUrl) } : item;

  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get("/list")
      .then(({ data }) => { if (live) setItems((Array.isArray(data?.data) ? data.data : []).map(normalize)); })
      .catch((err) => { if (live) setError(err?.response?.data?.message || "Couldn't load your portfolios. Please refresh."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [api, backendUrl]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event) => { if (event.key === "Escape") setExpanded(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  function resetForm() {
    setTitle(""); setUrl(""); setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }
  function pickFile(event) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (!(picked.type.startsWith("image/") || picked.type === "application/pdf")) {
      setError("Only images and PDF files are supported.");
      event.target.value = "";
      setFile(null);
      return;
    }
    setError(""); setFile(picked);
  }
  async function handleAdd(event) {
    event.preventDefault();
    if (saving || !canAdd) return;
    setError(""); setSuccess("");
    const cleanTitle = title.trim();
    if (!cleanTitle) { setError("Please enter a portfolio title."); return; }
    let normalizedUrl = "";
    if (mode === "link") {
      if (!url.trim()) { setError("Please enter a public portfolio URL."); return; }
      try {
        const parsed = new URL(url.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
        normalizedUrl = parsed.toString();
      } catch { setError("Enter a valid URL starting with https:// or http://."); return; }
    } else if (!file) { setError("Choose a PDF or image to upload."); return; }
    setSaving(true);
    try {
      let created;
      if (mode === "link") {
        const { data } = await api.post("/add-url", { title: cleanTitle, url: normalizedUrl });
        created = data?.data;
      } else {
        const form = new FormData(); form.append("title", cleanTitle); form.append("file", file);
        const { data } = await api.post("/upload", form);
        created = data?.data;
      }
      if (!created) throw new Error("The server didn't return the new portfolio.");
      setItems((prev) => [normalize(created), ...prev]);
      resetForm();
      setSuccess("Portfolio added successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to add portfolio.");
    } finally { setSaving(false); }
  }
  async function handleDelete(item) {
    if (!window.confirm(`Remove “${item.title}” from your portfolio?`)) return;
    setError(""); setSuccess(""); setDeletingId(item.id);
    try {
      await api.delete(`/${item.id}`);
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      if (expanded?.id === item.id) setExpanded(null);
      setSuccess("Portfolio removed.");
    } catch (err) { setError(err?.response?.data?.message || "Couldn't remove this portfolio."); }
    finally { setDeletingId(null); }
  }
  return (
    <GeneralPage title="My Portfolio">
      <div className="mx-auto max-w-7xl space-y-7 pb-12 text-base-content">
        <section className="relative overflow-hidden rounded-[28px] border border-[#7467E8]/15 bg-gradient-to-br from-[#f0edff] via-[#faf9ff] to-[#e9f7f0] p-6 text-[#25243d] sm:p-8 dark:from-[#25243e] dark:via-[#1c1d32] dark:to-[#1a302b] dark:text-white">
          <div className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full bg-[#7467E8]/10 blur-2xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#7467E8]/20 bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#6457d9] dark:bg-white/10 dark:text-[#c9c3ff]"><Sparkles size={13}/> YOUR WORK, ALL IN ONE PLACE</div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Your portfolio, your story.</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#64647c] dark:text-white/65">Keep your best projects, documents, and personal websites organized in one beautiful showcase.</p>
            </div>
            <button type="button" disabled={!canAdd} onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} className={`${primary} shrink-0 self-start`}><Plus size={17}/> Add portfolio</button>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`${panel} flex items-center gap-4 p-5`}><div className="rounded-2xl bg-[#eeeaff] p-3 text-[#7467E8] dark:bg-[#7467E8]/20"><LayoutGrid size={21}/></div><div><div className="text-2xl font-extrabold">{items.length}<span className="text-base font-medium text-base-content/40"> / {MAX_ITEMS}</span></div><p className="text-xs text-base-content/55">Saved portfolios</p></div></div>
          <div className={`${panel} flex items-center gap-4 p-5`}><div className="rounded-2xl bg-[#e5f7ee] p-3 text-[#258f66] dark:bg-[#258f66]/20"><Globe2 size={21}/></div><div><div className="text-2xl font-extrabold">{items.filter((it) => it.type === "url").length}</div><p className="text-xs text-base-content/55">Website links</p></div></div>
          <div className={`${panel} flex items-center gap-4 p-5`}><div className="rounded-2xl bg-[#fff0df] p-3 text-[#bc8142] dark:bg-[#bc8142]/20"><FileText size={21}/></div><div><div className="text-2xl font-extrabold">{items.filter((it) => it.type === "file").length}</div><p className="text-xs text-base-content/55">Uploaded files</p></div></div>
        </div>

        {(error || success) && <div role="status" className={`flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm ${error ? "border-red-300/50 bg-red-500/10 text-red-600 dark:text-red-300" : "border-emerald-300/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}>{error ? <AlertCircle size={18}/> : <Check size={18}/>}<span>{error || success}</span><button type="button" className="ml-auto" onClick={() => { setError(""); setSuccess(""); }} aria-label="Dismiss message"><X size={16}/></button></div>}

        <section className={`${panel} p-5 sm:p-7`} ref={formRef}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-bold">Add to your collection</h2><p className="mt-1 text-sm text-base-content/55">Share a live link or upload a portfolio document.</p></div>
            <span className="rounded-full bg-[#7467E8]/10 px-3 py-1.5 text-xs font-semibold text-[#7467E8]">{remaining} {remaining === 1 ? "slot" : "slots"} available</span>
          </div>
          <div className="mt-6 flex w-fit rounded-2xl bg-base-200/70 p-1">
            <button type="button" onClick={() => { setMode("link"); setError(""); }} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${mode === "link" ? "bg-base-100 text-[#7467E8] shadow-sm" : "text-base-content/55"}`}><Link2 size={16}/> Website link</button>
            <button type="button" onClick={() => { setMode("file"); setError(""); }} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${mode === "file" ? "bg-base-100 text-[#7467E8] shadow-sm" : "text-base-content/55"}`}><UploadCloud size={16}/> Upload file</button>
          </div>
          <form onSubmit={handleAdd} className="mt-5 grid gap-4 md:grid-cols-[1fr_1.3fr_auto] md:items-end">
            <label className="block"><span className="mb-2 block text-xs font-semibold text-base-content/70">Portfolio title</span><input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. My design portfolio" maxLength={120} disabled={!canAdd || saving}/></label>
            {mode === "link" ? <label className="block"><span className="mb-2 block text-xs font-semibold text-base-content/70">Public website URL</span><input className={field} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yourportfolio.com" disabled={!canAdd || saving}/></label> : <label className="block"><span className="mb-2 block text-xs font-semibold text-base-content/70">PDF or image</span><input ref={fileInputRef} type="file" accept="application/pdf,image/*" onChange={pickFile} disabled={!canAdd || saving} className="block w-full rounded-2xl border border-dashed border-base-content/20 bg-base-200/40 p-2.5 text-xs file:mr-3 file:rounded-xl file:border-0 file:bg-[#7467E8]/10 file:px-3 file:py-2 file:font-semibold file:text-[#7467E8]"/>{file && <span className="mt-1 block truncate text-xs text-base-content/50">{file.name}</span>}</label>}
            <button type="submit" disabled={!canAdd || saving} className={`${primary} min-h-[46px]`}>{saving ? <Loader2 size={17} className="animate-spin"/> : <Plus size={17}/>} {saving ? "Saving..." : "Add portfolio"}</button>
          </form>
          {!canAdd && <p className="mt-3 text-xs text-base-content/60">You've reached the limit of four portfolios. Remove one to add another.</p>}
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Your collection</h2><p className="mt-1 text-sm text-base-content/55">Everything you've added, ready to showcase.</p></div><span className="text-xs font-medium text-base-content/45">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
          {loading ? <div className={`${panel} flex min-h-52 items-center justify-center gap-3 text-sm text-base-content/60`}><Loader2 className="animate-spin text-[#7467E8]" size={21}/> Loading your portfolios...</div> : items.length === 0 ? <div className={`${panel} flex flex-col items-center justify-center border-dashed px-6 py-14 text-center`}><div className="rounded-3xl bg-[#7467E8]/10 p-5 text-[#7467E8]"><FolderOpen size={34}/></div><h3 className="mt-5 text-lg font-bold">Your collection starts here</h3><p className="mt-2 max-w-sm text-sm leading-6 text-base-content/55">Add a project website, upload your resume, or showcase your favorite work.</p><button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} className={`${primary} mt-5`}><Plus size={17}/> Add your first portfolio</button></div> : <div className="grid gap-5 md:grid-cols-2">{items.slice(0, MAX_ITEMS).map((item) => <article key={item.id} className={`${panel} overflow-hidden p-3.5 transition hover:shadow-md sm:p-4`}>
            <div className="flex items-start gap-3 px-1 pb-4 pt-1"><div className="rounded-xl bg-[#7467E8]/10 p-2.5 text-[#7467E8]"><ItemIcon item={item}/></div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold" title={item.title}>{item.title}</h3><p className="mt-1 truncate text-xs text-base-content/50">{item.type === "url" ? domainOf(item.url) : typeLabel(item)}</p></div><div className="flex items-center gap-1"><button type="button" onClick={() => setExpanded(item)} title="Expand preview" aria-label={`Expand ${item.title}`} className="rounded-xl p-2 text-base-content/55 transition hover:bg-base-200 hover:text-[#7467E8]"><Maximize2 size={17}/></button><button type="button" onClick={() => handleDelete(item)} disabled={deletingId === item.id} title="Remove portfolio" aria-label={`Remove ${item.title}`} className="rounded-xl p-2 text-base-content/55 transition hover:bg-red-500/10 hover:text-red-500">{deletingId === item.id ? <Loader2 size={17} className="animate-spin"/> : <Trash2 size={17}/>}</button></div></div>
            <div className="h-[250px] overflow-hidden rounded-2xl border border-base-content/10 bg-base-200/40 sm:h-[310px]"><Preview item={item}/></div>
            <div className="mt-3 flex items-center justify-between gap-3 px-1"><span className="rounded-full bg-base-200/70 px-3 py-1 text-[11px] font-semibold text-base-content/60">{typeLabel(item)}</span><a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7467E8] hover:underline">Open {item.type === "url" ? "website" : "file"}<ArrowUpRight size={14}/></a></div>
          </article>)}</div>}
        </section>

        <section className={`${panel} p-5 sm:p-7`}><div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Need a place to build?</h2><p className="mt-1 text-sm text-base-content/55">Explore popular platforms to create and publish your portfolio.</p></div><ExternalLink size={19} className="text-[#7467E8]"/></div><div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{BUILDERS.map((builder) => <a key={builder.url} href={builder.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-3 rounded-2xl border border-base-content/10 bg-base-200/30 px-4 py-3.5 transition hover:border-[#7467E8]/40 hover:bg-[#7467E8]/5"><div className="min-w-0"><div className="truncate text-sm font-semibold">{builder.name}</div><div className="mt-0.5 truncate text-xs text-base-content/45">{builder.hint}</div></div><ArrowUpRight size={16} className="shrink-0 text-base-content/40 transition group-hover:text-[#7467E8]"/></a>)}</div></section>
      </div>

      {expanded && <div role="presentation" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) setExpanded(null); }}><div role="dialog" aria-modal="true" aria-label={`${expanded.title} preview`} className="flex h-[88dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[24px] bg-base-100 shadow-2xl"><div className="flex shrink-0 items-center gap-3 border-b border-base-content/10 px-4 py-3 sm:px-5"><div className="text-[#7467E8]"><ItemIcon item={expanded}/></div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold">{expanded.title}</h3><p className="text-xs text-base-content/50">{typeLabel(expanded)}</p></div><a href={expanded.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#7467E8] hover:bg-[#7467E8]/10">Open <ExternalLink size={15}/></a><button type="button" onClick={() => setExpanded(null)} className="rounded-xl p-2 hover:bg-base-200" aria-label="Close preview"><X size={19}/></button></div><div className="min-h-0 flex-1 bg-base-200/30"><Preview item={expanded} expanded/></div></div></div>}
    </GeneralPage>
  );
}
