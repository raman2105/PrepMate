import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import GeneralPage from "./GeneralPage";
import {
  Plus, Trash2, Pencil, Save, X, Search, Pin, FileText, PanelLeftClose,
  PanelLeftOpen, Bold, Italic, Underline, Strikethrough, Quote, List,
  ListOrdered, Undo2, Redo2, Link2, Code2, AlignLeft, AlignCenter,
  AlignRight, AlignJustify, Highlighter, Check, Clock3, MoreHorizontal,
  ChevronDown, Sparkles, BookOpen, Type, Palette, ArrowLeft, Loader2
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline as UnderlineExt } from "@tiptap/extension-underline";
import { Link } from "@tiptap/extension-link";
import { Placeholder } from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Highlight } from "@tiptap/extension-highlight";
import { TextAlign } from "@tiptap/extension-text-align";
import { makeNotesApi } from "../api/notes";
import { AppContent } from "../context/AppContext";
import { toast } from "react-hot-toast";

const LIMIT = 10;
const MAX_BYTES = 200 * 1024;
const HIGHLIGHTS = ["#fff59d", "#ffe082", "#ffcc80", "#ffab91", "#b39ddb", "#80deea", "#a5d6a7"];
const COLORS = ["#28243F", "#7467E8", "#D04C66", "#2E9A76", "#D38A38", "#3973C9"];
const bytes = (value) => new TextEncoder().encode(value || "").length;
const textOnly = (html) => (html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const formatDate = (value) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diff = Date.now() - date.getTime();
  if (diff >= 0 && diff < 60000) return "Just now";
  if (diff >= 0 && diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (date.toDateString() === new Date().toDateString()) return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return date.toLocaleDateString([], { day: "numeric", month: "short" });
};

function Tool({ title, active, disabled, onClick, children }) {
  return <button type="button" title={title} aria-label={title} aria-pressed={!!active}
    disabled={disabled} onClick={onClick}
    className={`pm-note-tool ${active ? "pm-note-tool--active" : ""}`}>{children}</button>;
}
function Divider() { return <span className="pm-note-divider" aria-hidden="true" />; }
function RenameInput({ initial, onSave, onCancel, large = false }) {
  const [value, setValue] = useState(initial || "");
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  return <form className="flex min-w-0 flex-1 items-center gap-2" onClick={e => e.stopPropagation()}
    onSubmit={e => { e.preventDefault(); onSave(value.trim() || "Untitled"); }}>
    <input ref={ref} value={value} onChange={e => setValue(e.target.value)}
      onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); onCancel(); } }}
      maxLength={140} className={`pm-note-rename min-w-0 flex-1 ${large ? "text-xl font-extrabold" : "text-sm"}`} />
    <button type="button" onClick={onCancel} aria-label="Cancel rename" className="pm-note-tool"><X size={15}/></button>
    <button type="submit" aria-label="Save name" className="pm-note-tool pm-note-tool--active"><Check size={15}/></button>
  </form>;
}

export default function Notes() {
  const { backendUrl, initializing } = useContext(AppContent);
  const api = useMemo(() => makeNotesApi(backendUrl || ""), [backendUrl]);
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [filter, setFilter] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [mobileList, setMobileList] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wordCount, setWordCount] = useState(0);
  const [colorOpen, setColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const timer = useRef(null);
  const saveQueue = useRef(Promise.resolve());
  const activeIdRef = useRef(null);
  const switching = useRef(false);
  const mounted = useRef(true);

  const activeNote = useMemo(() => notes.find(n => n._id === activeId) || null, [notes, activeId]);
  const activeNoteRef = useRef(null);
  activeNoteRef.current = activeNote;

  const enqueueSave = (id, html) => {
    setSaving(true);
    const operation = saveQueue.current.catch(() => {}).then(async () => {
      try {
        const { note } = await api.update(id, { content: html });
        if (mounted.current) setNotes(prev => prev.map(n => n._id === id ? { ...n, ...note } : n));
      } catch (e) {
        if (mounted.current) toast.error(e?.response?.status === 413 ? "Note too large (server limit)" : e?.response?.data?.error || "Couldn't save changes");
      }
    });
    saveQueue.current = operation;
    operation.finally(() => {
      if (mounted.current && saveQueue.current === operation) setSaving(false);
    });
  };

  const editor = useEditor({
    extensions: [
      TextStyle, Color.configure({ types: ["textStyle"] }),
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      StarterKit.configure({ heading: { levels: [1, 2] }, codeBlock: true }),
      UnderlineExt,
      Link.configure({ autolink: true, openOnClick: true, linkOnPaste: true }),
      Placeholder.configure({ placeholder: "Start writing something brilliant..." }),
    ],
    content: "<p></p>",
    editorProps: { attributes: { class: "pm-note-prosemirror prose dark:prose-invert max-w-none focus:outline-none" } },
    onUpdate: ({ editor: ed }) => {
      if (switching.current) return;
      const id = activeIdRef.current;
      if (!id) return;
      const html = ed.getHTML();
      setWordCount(ed.getText().trim().split(/\s+/).filter(Boolean).length);
      if (bytes(html) > MAX_BYTES) {
        toast.error("Note exceeds 200 KB. Consider splitting it.");
        return;
      }
      if (timer.current) clearTimeout(timer.current);
      setSaving(true);
      timer.current = setTimeout(() => { timer.current = null; enqueueSave(id, html); }, 700);
    }
  });

  // Flush a pending edit against its original note before changing selection.
  const selectNote = (id) => {
    if (id === activeIdRef.current) { setMobileList(false); return; }
    if (timer.current && editor && activeIdRef.current) {
      clearTimeout(timer.current);
      timer.current = null;
      enqueueSave(activeIdRef.current, editor.getHTML());
    }
    activeIdRef.current = id;
    setActiveId(id);
    setRenamingId(null);
    setMobileList(false);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!backendUrl || initializing) return;
    let cancelled = false;
    setLoading(true);
    api.list().then(({ items }) => {
      if (cancelled) return;
      setNotes(items || []);
      const id = items?.[0]?._id || null;
      activeIdRef.current = id;
      setActiveId(id);
    }).catch(e => {
      console.error(e);
      if (!cancelled) toast.error("Failed to load notes");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [api, backendUrl, initializing]);

  useEffect(() => {
    if (!editor) return;
    switching.current = true;
    const note = notes.find(n => n._id === activeId);
    editor.commands.setContent(note?.content || "<p></p>", false);
    setWordCount(editor.getText().trim().split(/\s+/).filter(Boolean).length);
    switching.current = false;
    // Deliberately keyed only on selection: saving must not reset the cursor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, editor]);

  const addNote = async () => {
    if (notes.length >= LIMIT) return toast("You've reached the 10-note limit.", { icon: "📚" });
    try {
      const { note } = await api.create({ title: "Untitled note", content: "<p></p>" });
      setNotes(prev => [note, ...prev]);
      selectNote(note._id);
      setRenamingId(note._id);
    } catch (e) { toast.error(e?.response?.data?.error || "Couldn't create note"); }
  };

  const rename = async (id, title) => {
    try {
      const { note } = await api.update(id, { title: title.trim() || "Untitled" });
      setNotes(prev => prev.map(n => n._id === id ? { ...n, ...note } : n));
      setRenamingId(null);
    } catch { toast.error("Couldn't rename note"); }
  };

  const togglePin = async (id) => {
    const item = notes.find(n => n._id === id);
    if (!item) return;
    try {
      const { note } = await api.update(id, { pinned: !item.pinned });
      setNotes(prev => prev.map(n => n._id === id ? { ...n, ...note } : n));
    } catch { toast.error("Couldn't update pin"); }
  };

  const deleteNote = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    try {
      if (timer.current && activeIdRef.current === id) { clearTimeout(timer.current); timer.current = null; }
      await saveQueue.current.catch(() => {});
      await api.remove(id);
      const remain = notes.filter(n => n._id !== id);
      setNotes(remain);
      if (activeIdRef.current === id) selectNote(remain[0]?._id || null);
      toast.success("Note deleted");
    } catch { toast.error("Couldn't delete note"); }
    finally { setConfirmDelete(null); }
  };

  const filtered = useMemo(() => {
    const q = filter.toLowerCase().trim();
    return [...notes].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt))
      .filter(n => !q || `${n.title} ${textOnly(n.content)}`.toLowerCase().includes(q));
  }, [notes, filter]);

  const insertLink = () => {
    if (!editor) return;
    const old = editor.getAttributes("link")?.href || "";
    const href = window.prompt("Paste a link", old || "https://");
    if (href === null) return;
    if (!href.trim()) return editor.chain().focus().unsetLink().run();
    try {
      const parsed = new URL(href.trim());
      if (!["https:", "http:"].includes(parsed.protocol)) throw Error("Invalid protocol");
      editor.chain().focus().extendMarkRange("link").setLink({ href: parsed.toString() }).run();
    } catch { toast.error("Please enter a valid http(s) URL"); }
  };

  const styleValue = editor?.isActive("heading", { level: 1 }) ? "h1" : editor?.isActive("heading", { level: 2 }) ? "h2" : "paragraph";
  const styleChange = e => {
    const v = e.target.value;
    if (v === "h1") editor?.chain().focus().setHeading({ level: 1 }).run();
    else if (v === "h2") editor?.chain().focus().setHeading({ level: 2 }).run();
    else editor?.chain().focus().setParagraph().run();
  };
  const tool = (title, icon, action, active = false, disabled = false) =>
    <Tool title={title} onClick={action} active={active} disabled={disabled || !activeNote}>{icon}</Tool>;

  return <GeneralPage title="Notes">
    <div data-pm-notes className="pm-notes-shell">
      <div className="pm-notes-topline">
        <div className="flex min-w-0 items-center gap-3">
          <span className="pm-notes-topicon"><BookOpen size={20}/></span>
          <div className="min-w-0">
            <p className="pm-notes-eyebrow">YOUR PERSONAL WORKSPACE</p>
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Notes studio <span className="text-[#7467E8]">✦</span></h2>
            <p className="pm-note-muted mt-1 text-xs sm:text-sm">Think, write and organize everything in one beautiful place.</p>
          </div>
        </div>
        <button type="button" onClick={addNote} disabled={notes.length >= LIMIT}
          className="pm-note-primary shrink-0"><Plus size={17}/><span className="hidden sm:inline">New note</span><span className="sm:hidden">New</span></button>
      </div>

      <div className="pm-notes-app">
        {sidebarVisible && <aside className={`pm-notes-list ${mobileList ? "pm-notes-list--mobile" : ""}`}>
          <div className="pm-notes-list-head">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-[.14em] pm-note-muted">Your library</span>
              <span className="pm-note-count">{notes.length}/{LIMIT}</span>
            </div>
            <div className="pm-notes-search">
              <Search size={17}/>
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search your notes..." aria-label="Search notes"/>
              {filter && <button type="button" aria-label="Clear search" onClick={() => setFilter("")}><X size={14}/></button>}
            </div>
          </div>
          <div className="pm-notes-scroll">
            {loading ? <div className="flex items-center justify-center gap-2 p-8 pm-note-muted text-sm"><Loader2 size={17} className="animate-spin"/> Loading notes</div>
              : filtered.length === 0 ? <div className="px-5 py-12 text-center">
                  <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#7467E8]"><FileText size={22}/></span>
                  <p className="text-sm font-bold">{filter ? "No matching notes" : "Your library is empty"}</p>
                  <p className="pm-note-muted mt-1 text-xs">{filter ? "Try a different search term." : "Create your first note to get started."}</p>
                </div>
              : filtered.map(n => <div key={n._id} className={`pm-note-list-item ${activeId === n._id ? "pm-note-list-item--active" : ""}`}>
                  <button type="button" onClick={() => selectNote(n._id)} className="min-w-0 flex-1 text-left" aria-label={`Open ${n.title}`}>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold">{n.title || "Untitled"}</span>
                      {n.pinned && <Pin size={12} className="shrink-0 text-[#7467E8]" fill="currentColor"/>}
                    </div>
                    <p className="pm-note-muted mt-1 line-clamp-2 text-xs leading-relaxed">{textOnly(n.content) || "No content yet. Start writing..."}</p>
                    <p className="pm-note-muted mt-2 flex items-center gap-1 text-[11px]"><Clock3 size={11}/>{formatDate(n.updatedAt)}</p>
                  </button>
                  <div className="pm-note-item-actions">
                    <button type="button" title={n.pinned ? "Unpin note" : "Pin note"} onClick={() => togglePin(n._id)}><Pin size={15}/></button>
                    <button type="button" title="Rename note" onClick={() => { selectNote(n._id); setRenamingId(n._id); }}><Pencil size={15}/></button>
                    <button type="button" title="Delete note" onClick={() => setConfirmDelete({ id: n._id, title: n.title })}><Trash2 size={15}/></button>
                  </div>
                </div>)}
          </div>
          <div className="pm-notes-list-footer">
            <div className="flex justify-between text-xs font-semibold"><span>Storage slots</span><span>{notes.length} of {LIMIT} used</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--pn-border)]"><div className="h-full rounded-full bg-[#7467E8]" style={{ width: `${notes.length / LIMIT * 100}%` }}/></div>
            <p className="pm-note-muted mt-2 text-[11px]">Your notes are saved to your account.</p>
          </div>
        </aside>}

        <section className="pm-notes-workspace">
          <div className="pm-notes-document-bar">
            <button type="button" onClick={() => { if (window.innerWidth < 768) setMobileList(v => !v); else setSidebarVisible(v => !v); }}
              title="Toggle notes library" className="pm-note-tool"><PanelLeftOpen size={18}/></button>
            <span className="pm-note-divider"/>
            {activeNote ? <>
              <div className="min-w-0 flex-1">
                {renamingId === activeNote._id
                  ? <RenameInput key={activeNote._id} initial={activeNote.title} large onSave={v => rename(activeNote._id, v)} onCancel={() => setRenamingId(null)}/>
                  : <button type="button" onClick={() => setRenamingId(activeNote._id)} title="Click to rename" className="flex max-w-full items-center gap-2 text-left text-base font-extrabold sm:text-lg">
                      <span className="truncate">{activeNote.title || "Untitled note"}</span><Pencil size={13} className="pm-note-muted shrink-0"/>
                    </button>}
                <p className="pm-note-muted mt-0.5 text-[11px]">Personal note · Last edited {formatDate(activeNote.updatedAt)}</p>
              </div>
              <span className="pm-notes-save-state">{saving ? <><Loader2 size={13} className="animate-spin"/> Saving...</> : <><Check size={13}/> Saved</>}</span>
            </> : <div className="flex-1 text-sm font-semibold pm-note-muted">Choose a note to begin</div>}
          </div>

          <div className="pm-notes-ribbon">
            <div className="pm-notes-ribbon-row">
              <span className="pm-notes-ribbon-label">Text</span>
              <select title="Text style" aria-label="Text style" disabled={!activeNote} value={styleValue} onChange={styleChange} className="pm-notes-select">
                <option value="paragraph">Normal text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option>
              </select>
              <Divider/>
              {tool("Bold", <Bold size={17}/>, () => editor?.chain().focus().toggleBold().run(), editor?.isActive("bold"))}
              {tool("Italic", <Italic size={17}/>, () => editor?.chain().focus().toggleItalic().run(), editor?.isActive("italic"))}
              {tool("Underline", <Underline size={17}/>, () => editor?.chain().focus().toggleUnderline().run(), editor?.isActive("underline"))}
              {tool("Strikethrough", <Strikethrough size={17}/>, () => editor?.chain().focus().toggleStrike().run(), editor?.isActive("strike"))}
              <Divider/>
              <div className="relative">
                <Tool title="Text color" disabled={!activeNote} active={colorOpen} onClick={() => { setColorOpen(v => !v); setHighlightOpen(false); }}><Palette size={17}/></Tool>
                {colorOpen && <div className="pm-notes-popover"><p className="mb-2 text-xs font-bold">Text color</p><div className="flex gap-2">{COLORS.map(c => <button key={c} type="button" title={c} className="h-6 w-6 rounded-full border-2 border-white shadow-sm" style={{ background: c }} onClick={() => { editor?.chain().focus().setColor(c).run(); setColorOpen(false); }}/>)}</div><button type="button" className="mt-3 text-xs font-bold text-[#7467E8]" onClick={() => { editor?.chain().focus().unsetColor().run(); setColorOpen(false); }}>Reset color</button></div>}
              </div>
              <div className="relative">
                <Tool title="Highlight text" disabled={!activeNote} active={highlightOpen || editor?.isActive("highlight")} onClick={() => { setHighlightOpen(v => !v); setColorOpen(false); }}><Highlighter size={17}/></Tool>
                {highlightOpen && <div className="pm-notes-popover"><p className="mb-2 text-xs font-bold">Highlight</p><div className="flex gap-2">{HIGHLIGHTS.map(c => <button key={c} type="button" title={c} className="h-6 w-6 rounded-md border border-black/10" style={{ background: c }} onClick={() => { editor?.chain().focus().setHighlight({ color: c }).run(); setHighlightOpen(false); }}/>)}</div><button type="button" className="mt-3 text-xs font-bold text-[#7467E8]" onClick={() => { editor?.chain().focus().unsetHighlight().run(); setHighlightOpen(false); }}>Remove highlight</button></div>}
              </div>
              <Divider/>
              {tool("Insert link", <Link2 size={17}/>, insertLink, editor?.isActive("link"))}
              {tool("Clear formatting", <Type size={17}/>, () => editor?.chain().focus().unsetAllMarks().clearNodes().run())}
            </div>
            <div className="pm-notes-ribbon-row">
              <span className="pm-notes-ribbon-label">Paragraph</span>
              {tool("Align left", <AlignLeft size={17}/>, () => editor?.chain().focus().setTextAlign("left").run(), editor?.isActive({ textAlign: "left" }))}
              {tool("Align center", <AlignCenter size={17}/>, () => editor?.chain().focus().setTextAlign("center").run(), editor?.isActive({ textAlign: "center" }))}
              {tool("Align right", <AlignRight size={17}/>, () => editor?.chain().focus().setTextAlign("right").run(), editor?.isActive({ textAlign: "right" }))}
              {tool("Justify", <AlignJustify size={17}/>, () => editor?.chain().focus().setTextAlign("justify").run(), editor?.isActive({ textAlign: "justify" }))}
              <Divider/>
              {tool("Bulleted list", <List size={17}/>, () => editor?.chain().focus().toggleBulletList().run(), editor?.isActive("bulletList"))}
              {tool("Numbered list", <ListOrdered size={17}/>, () => editor?.chain().focus().toggleOrderedList().run(), editor?.isActive("orderedList"))}
              {tool("Quote", <Quote size={17}/>, () => editor?.chain().focus().toggleBlockquote().run(), editor?.isActive("blockquote"))}
              {tool("Code block", <Code2 size={17}/>, () => editor?.chain().focus().toggleCodeBlock().run(), editor?.isActive("codeBlock"))}
              <Divider/>
              {tool("Undo", <Undo2 size={17}/>, () => editor?.chain().focus().undo().run(), false, !editor?.can().undo())}
              {tool("Redo", <Redo2 size={17}/>, () => editor?.chain().focus().redo().run(), false, !editor?.can().redo())}
            </div>
          </div>

          <div className="pm-notes-canvas">
            {activeNote ? <div className="pm-notes-paper">
              <div className="pm-notes-paper-top"><span>PREPMATE / NOTES</span><span>PERSONAL DOCUMENT</span></div>
              <EditorContent editor={editor}/>
            </div> : <div className="pm-notes-blank">
              <span className="pm-notes-blank-icon"><Sparkles size={29}/></span>
              <h3 className="mt-5 text-xl font-extrabold">{loading ? "Opening your studio..." : "A fresh page for your ideas"}</h3>
              <p className="pm-note-muted mt-2 max-w-sm text-center text-sm leading-relaxed">Create a note or choose one from your library. Your thoughts deserve a beautiful space.</p>
              <button type="button" onClick={addNote} disabled={notes.length >= LIMIT} className="pm-note-primary mt-6"><Plus size={16}/> Create a note</button>
            </div>}
          </div>
          <div className="pm-notes-statusbar">
            <span><span className="inline-block h-1.5 w-1.5 rounded-full bg-[#39A782]"/> {activeNote ? (saving ? "Saving changes" : "All changes saved") : "Ready"}</span>
            <span>{activeNote ? `${wordCount} words · ${editor?.getText().length || 0} characters` : "PrepMate Notes"} <span className="mx-2 opacity-40">|</span> {activeNote ? "Rich text editor" : "Your workspace"}</span>
          </div>
        </section>
      </div>

      {confirmDelete && <div className="pm-notes-modal-backdrop" onClick={() => setConfirmDelete(null)}>
        <div className="pm-notes-modal" role="dialog" aria-modal="true" aria-labelledby="pm-delete-heading" onClick={e => e.stopPropagation()}>
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600"><Trash2 size={22}/></span>
            <button type="button" onClick={() => setConfirmDelete(null)} className="pm-note-tool" aria-label="Close"><X size={18}/></button>
          </div>
          <h3 id="pm-delete-heading" className="mt-4 text-xl font-extrabold">Delete this note?</h3>
          <p className="pm-note-muted mt-2 text-sm leading-relaxed">“{confirmDelete.title || "Untitled"}” will be permanently deleted. This can't be undone.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmDelete(null)} className="pm-notes-cancel">Cancel</button>
            <button type="button" onClick={deleteNote} className="pm-notes-danger"><Trash2 size={15}/> Delete note</button>
          </div>
        </div>
      </div>}

      <style>{`
        [data-pm-notes]{--pn-bg:#F8F7FF;--pn-panel:#FFFFFF;--pn-soft:#F7F6FC;--pn-border:#E7E5F1;--pn-text:#28243F;--pn-muted:#79768F;color:var(--pn-text);font-family:inherit}
        :root[data-theme="dark"] [data-pm-notes]{--pn-bg:#141522;--pn-panel:#202235;--pn-soft:#282A40;--pn-border:#393A52;--pn-text:#F3F1FF;--pn-muted:#B5B2CB}
        [data-pm-notes] .pm-note-muted{color:var(--pn-muted)}
        [data-pm-notes] .pm-notes-topline{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px}
        [data-pm-notes] .pm-notes-topicon{display:flex;align-items:center;justify-content:center;width:46px;height:46px;flex-shrink:0;border-radius:15px;background:#EEEAFE;color:#7467E8}
        [data-pm-notes] .pm-notes-eyebrow{font-size:10px;letter-spacing:.16em;font-weight:800;color:#7467E8;margin-bottom:3px}
        [data-pm-notes] .pm-note-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;background:#7467E8;color:white;padding:12px 17px;font-size:13px;font-weight:800;box-shadow:0 8px 20px rgba(116,103,232,.17);transition:background .15s,transform .15s}
        [data-pm-notes] .pm-note-primary:hover:not(:disabled){background:#6356D7;transform:translateY(-1px)}
        [data-pm-notes] button:disabled{opacity:.45;cursor:not-allowed}
        [data-pm-notes] .pm-notes-app{display:flex;min-width:0;height:min(790px,calc(100dvh - 225px));min-height:570px;overflow:hidden;border:1px solid var(--pn-border);border-radius:22px;background:var(--pn-panel);box-shadow:0 14px 48px rgba(50,45,100,.055)}
        [data-pm-notes] .pm-notes-list{display:flex;flex-direction:column;flex:0 0 268px;min-width:0;border-right:1px solid var(--pn-border);background:var(--pn-panel)}
        [data-pm-notes] .pm-notes-list-head{padding:20px 15px 15px;border-bottom:1px solid var(--pn-border)}
        [data-pm-notes] .pm-note-count{padding:3px 9px;border-radius:999px;background:#EEEAFE;color:#6659CB;font-size:11px;font-weight:800}
        [data-pm-notes] .pm-notes-search{display:flex;align-items:center;gap:8px;margin-top:15px;padding:10px 11px;border:1px solid var(--pn-border);border-radius:11px;background:var(--pn-soft);color:var(--pn-muted)}
        [data-pm-notes] .pm-notes-search input{width:100%;min-width:0;background:transparent;outline:0;font-size:12px;color:var(--pn-text)}
        [data-pm-notes] .pm-notes-search input::placeholder{color:var(--pn-muted)}
        [data-pm-notes] .pm-notes-scroll{min-height:0;flex:1;overflow-y:auto;padding:9px}
        [data-pm-notes] .pm-note-list-item{display:flex;align-items:flex-start;gap:6px;padding:13px 11px;margin:4px 0;border:1px solid transparent;border-radius:13px;transition:background .15s,border-color .15s}
        [data-pm-notes] .pm-note-list-item:hover{background:var(--pn-soft)}
        [data-pm-notes] .pm-note-list-item--active{background:#F1EEFF!important;border-color:#DED9FF}
        :root[data-theme="dark"] [data-pm-notes] .pm-note-list-item--active{background:#302D4E!important;border-color:#514A86}
        [data-pm-notes] .pm-note-item-actions{display:flex;flex-direction:column;gap:1px;opacity:0;transition:opacity .15s}
        [data-pm-notes] .pm-note-list-item:hover .pm-note-item-actions,[data-pm-notes] .pm-note-list-item:focus-within .pm-note-item-actions{opacity:1}
        [data-pm-notes] .pm-note-item-actions button{padding:5px;border-radius:7px;color:var(--pn-muted)}
        [data-pm-notes] .pm-note-item-actions button:hover{background:var(--pn-border);color:#7467E8}
        [data-pm-notes] .pm-notes-list-footer{padding:15px;border-top:1px solid var(--pn-border);color:var(--pn-text)}
        [data-pm-notes] .pm-notes-workspace{display:flex;flex:1;flex-direction:column;min-width:0;min-height:0;background:var(--pn-soft)}
        [data-pm-notes] .pm-notes-document-bar{display:flex;align-items:center;gap:12px;min-height:76px;padding:12px 18px;border-bottom:1px solid var(--pn-border);background:var(--pn-panel)}
        [data-pm-notes] .pm-notes-save-state{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:11px;font-weight:800;color:#319774}
        [data-pm-notes] .pm-note-tool{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:34px;height:34px;border:1px solid transparent;border-radius:8px;color:var(--pn-text);transition:background .15s}
        [data-pm-notes] .pm-note-tool:hover:not(:disabled){background:var(--pn-soft);border-color:var(--pn-border)}
        [data-pm-notes] .pm-note-tool--active{background:#EEEAFE!important;color:#6659CB!important;border-color:#DDD6FF!important}
        [data-pm-notes] .pm-note-divider{display:block;width:1px;height:23px;flex-shrink:0;background:var(--pn-border);margin:0 3px}
        [data-pm-notes] .pm-note-rename{border:1px solid #7467E8;border-radius:8px;background:var(--pn-panel);padding:6px 9px;color:var(--pn-text);outline:0}
        [data-pm-notes] .pm-notes-ribbon{position:relative;z-index:3;background:var(--pn-panel);border-bottom:1px solid var(--pn-border);padding:8px 15px}
        [data-pm-notes] .pm-notes-ribbon-row{display:flex;align-items:center;gap:3px;min-width:0;overflow:visible}
        [data-pm-notes] .pm-notes-ribbon-row+.pm-notes-ribbon-row{border-top:1px solid var(--pn-border);margin-top:7px;padding-top:7px}
        [data-pm-notes] .pm-notes-ribbon-label{min-width:65px;color:var(--pn-muted);font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.09em}
        [data-pm-notes] .pm-notes-select{max-width:125px;padding:7px 8px;border:1px solid var(--pn-border);border-radius:8px;background:var(--pn-soft);color:var(--pn-text);font-size:12px;font-weight:700;outline:none}
        [data-pm-notes] .pm-notes-popover{position:absolute;top:40px;left:0;z-index:30;width:max-content;max-width:280px;padding:13px;border:1px solid var(--pn-border);border-radius:12px;background:var(--pn-panel);box-shadow:0 10px 30px rgba(0,0,0,.15)}
        [data-pm-notes] .pm-notes-canvas{flex:1;min-height:0;overflow:auto;padding:28px 22px 40px;background:var(--pn-soft)}
        [data-pm-notes] .pm-notes-paper{width:100%;max-width:760px;min-height:660px;margin:0 auto;padding:38px clamp(25px,5vw,65px) 80px;border:1px solid var(--pn-border);border-radius:3px;background:var(--pn-panel);box-shadow:0 5px 24px rgba(30,26,66,.07)}
        [data-pm-notes] .pm-notes-paper-top{display:flex;justify-content:space-between;gap:8px;margin-bottom:35px;padding-bottom:15px;border-bottom:1px solid var(--pn-border);color:var(--pn-muted);font-size:9px;font-weight:800;letter-spacing:.14em}
        [data-pm-notes] .pm-note-prosemirror{min-height:490px;color:var(--pn-text);font-size:15px;line-height:1.85;outline:0;overflow-wrap:anywhere}
        [data-pm-notes] .pm-note-prosemirror p{margin:.5em 0}
        [data-pm-notes] .pm-note-prosemirror h1{font-size:2em;font-weight:800;line-height:1.3;margin:.8em 0 .5em}
        [data-pm-notes] .pm-note-prosemirror h2{font-size:1.5em;font-weight:800;line-height:1.35;margin:.9em 0 .5em}
        [data-pm-notes] .pm-note-prosemirror ul{list-style:disc;padding-left:1.6em}
        [data-pm-notes] .pm-note-prosemirror ol{list-style:decimal;padding-left:1.6em}
        [data-pm-notes] .pm-note-prosemirror blockquote{border-left:3px solid #7467E8;padding-left:17px;color:var(--pn-muted);font-style:italic}
        [data-pm-notes] .pm-note-prosemirror pre{overflow-x:auto;padding:15px;border-radius:10px;background:var(--pn-soft);font-size:13px}
        [data-pm-notes] .pm-note-prosemirror a{color:#7467E8;text-decoration:underline}
        [data-pm-notes] .pm-note-prosemirror p.is-editor-empty:first-child::before{color:var(--pn-muted);opacity:.65}
        [data-pm-notes] .pm-notes-blank{display:flex;min-height:100%;flex-direction:column;align-items:center;justify-content:center;padding:35px}
        [data-pm-notes] .pm-notes-blank-icon{display:flex;width:70px;height:70px;align-items:center;justify-content:center;border-radius:22px;background:#EEEAFE;color:#7467E8}
        [data-pm-notes] .pm-notes-statusbar{display:flex;justify-content:space-between;gap:12px;padding:11px 18px;border-top:1px solid var(--pn-border);background:var(--pn-panel);color:var(--pn-muted);font-size:11px;font-weight:600}
        [data-pm-notes] .pm-notes-statusbar span:first-child{display:flex;align-items:center;gap:7px}
        [data-pm-notes] .pm-notes-modal-backdrop{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(16,14,33,.68)}
        [data-pm-notes] .pm-notes-modal{width:100%;max-width:420px;padding:25px;border:1px solid var(--pn-border);border-radius:20px;background:var(--pn-panel);box-shadow:0 20px 60px rgba(0,0,0,.25)}
        [data-pm-notes] .pm-notes-cancel,[data-pm-notes] .pm-notes-danger{display:inline-flex;align-items:center;gap:7px;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:800}
        [data-pm-notes] .pm-notes-cancel{border:1px solid var(--pn-border);background:var(--pn-panel)}
        [data-pm-notes] .pm-notes-danger{background:#DC3E53;color:white}
        @media(max-width:1100px){[data-pm-notes] .pm-notes-list{flex-basis:230px}[data-pm-notes] .pm-notes-canvas{padding:17px 12px}[data-pm-notes] .pm-notes-paper{padding:30px 28px}}
        @media(max-width:767px){[data-pm-notes] .pm-notes-app{height:calc(100dvh - 225px);min-height:510px;position:relative}[data-pm-notes] .pm-notes-list{display:none;position:absolute;inset:0 auto 0 0;z-index:10;width:min(85%,310px);box-shadow:10px 0 35px rgba(0,0,0,.12)}[data-pm-notes] .pm-notes-list--mobile{display:flex}[data-pm-notes] .pm-notes-ribbon{overflow-x:auto}[data-pm-notes] .pm-notes-ribbon-row{width:max-content}[data-pm-notes] .pm-notes-ribbon-label{min-width:54px}[data-pm-notes] .pm-notes-paper{min-height:560px;padding:22px 20px}[data-pm-notes] .pm-notes-paper-top{font-size:8px}[data-pm-notes] .pm-notes-document-bar{padding:9px 12px}[data-pm-notes] .pm-notes-statusbar{font-size:10px}}
      `}</style>
    </div>
  </GeneralPage>;
}
