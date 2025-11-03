import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import GeneralPage from "./GeneralPage";
import {
  Plus, Trash2, Pencil, Save, X, Search, Pin,
  Bold as BoldIcon, Italic as ItalicIcon, Underline as UnderlineIcon,
  Strikethrough, Quote, List, ListOrdered, Undo2, Redo2,
  Link as LinkIcon, Code, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Highlighter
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

const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"];
const HL_COLORS = ["#fff59d", "#ffe082", "#ffcc80", "#ffab91", "#b39ddb", "#80deea", "#a5d6a7"];

export default function Notes() {
  const { backendUrl, initializing } = useContext(AppContent);
  const api = useMemo(() => makeNotesApi(backendUrl || ""), [backendUrl]);

  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [filter, setFilter] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // delete modal state
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, title } | null

  const saveTimer = useRef(null);
  const lastSaveAt = useRef(0);
  const MAX_NOTES_PER_USER = 10;
  const MAX_NOTE_SIZE_BYTES = 200 * 1024;
  const utf8Bytes = (s) => new TextEncoder().encode(s || "").length;

  useEffect(() => {
    if (!backendUrl || initializing) return;
    (async () => {
      try {
        const { items } = await api.list();
        setNotes(items);
        setActiveId(items[0]?._id || null);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load notes");
      }
    })();
  }, [backendUrl, initializing, api]);

  const activeNote = useMemo(
    () => notes.find((n) => n._id === activeId) || null,
    [notes, activeId]
  );

  const editor = useEditor({
    extensions: [
      Color.configure({ types: ["textStyle"] }),
      TextStyle,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      StarterKit.configure({
        heading: { levels: [1, 2] },
        codeBlock: true,
      }),
      UnderlineExt,
      Link.configure({ autolink: true, openOnClick: true, linkOnPaste: true }),
      Placeholder.configure({ placeholder: "Start typing your note…" }),
    ],
    content: activeNote?.content || "<p/>",
    editorProps: {
      attributes: {
        class:
          "prose dark:prose-invert max-w-none min-h-[60vh] px-5 py-4 rounded-2xl bg-background/50 border outline-none focus:ring-2 text-left",
      },
    },
    onUpdate: async ({ editor }) => {
      if (!activeNote) return;
      const html = editor.getHTML();
      if (utf8Bytes(html) > MAX_NOTE_SIZE_BYTES) {
        toast.error("Note too large (max 200 KB). Consider splitting.");
        return;
      }
      setSaving(true);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const now = Date.now();
      const wait = Math.max(0, 600 - (now - lastSaveAt.current));
      saveTimer.current = setTimeout(async () => {
        try {
          lastSaveAt.current = Date.now();
          const { note } = await api.update(activeNote._id, { content: html });
          setNotes((prev) => prev.map((n) => (n._id === activeNote._id ? note : n)));
        } catch (e) {
          const msg = e?.response?.status === 413
            ? "Note too large (server limit)."
            : e?.response?.data?.error || "Save failed";
          toast.error(msg);
        } finally {
          setSaving(false);
        }
      }, wait);
    },
  });

  useEffect(() => {
    if (editor && activeNote) editor.commands.setContent(activeNote.content || "<p/>", false);
    if (!activeNote && editor) editor.commands.clearContent(true);
  }, [activeId, editor]); // eslint-disable-line

  const addNote = async () => {
    if (notes.length >= MAX_NOTES_PER_USER) {
      toast("Limit reached: 10 notes max.", { icon: "⛔" });
      return;
    }
    try {
      const { note } = await api.create({ title: "Untitled", content: "<p>Start typing…</p>" });
      setNotes((p) => [note, ...p]);
      setActiveId(note._id);
      setRenamingId(note._id);
      setTimeout(() => editor?.commands.setContent(note.content || "<p/>", false), 0);
    } catch (e) {
      console.error(e);
      toast.error(e?.response?.data?.error || "Failed to create note");
    }
  };

  const deleteNoteConfirmed = async (id) => {
    try {
      await api.remove(id);
      const remain = notes.filter((n) => n._id !== id);
      setNotes(remain);
      const next = remain[0]?._id || null;
      setActiveId(next);
      if (next) {
        const nextNote = remain.find((n) => n._id === next);
        setTimeout(() => editor?.commands.setContent(nextNote?.content || "<p/>", false), 0);
      } else {
        setTimeout(() => editor?.commands.clearContent(true), 0);
      }
    } catch (e) {
      console.error(e);
      toast.error("Delete failed");
    } finally {
      setConfirmDelete(null);
    }
  };

  const rename = async (id, title) => {
    const clean = (title || "").trim() || "Untitled";
    try {
      const { note } = await api.update(id, { title: clean });
      setNotes((p) => p.map((n) => (n._id === id ? note : n)));
      setRenamingId(null);
    } catch (e) {
      console.error(e);
      toast.error("Rename failed");
    }
  };

  const togglePin = async (id) => {
    try {
      const item = notes.find((n) => n._id === id);
      const { note } = await api.update(id, { pinned: !item?.pinned });
      setNotes((p) => p.map((n) => (n._id === id ? note : n)));
    } catch (e) {
      console.error(e);
      toast.error("Update failed");
    }
  };

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const arr = [...notes].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    if (!q) return arr;
    return arr.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        stripHtml(n.content || "").toLowerCase().includes(q)
    );
  }, [notes, filter]);

  const fmt = (ts) =>
    new Date(ts).toLocaleString(undefined, { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });

  const currentSize = editor?.getAttributes("textStyle")?.fontSize || "16px";
  const setFontSize = (size) => editor?.chain().focus().setMark("textStyle", { fontSize: size }).run();

  return (
    <GeneralPage title="Notes">
      <div className="h-[calc(100vh-8rem)] rounded-xl border bg-background/30 overflow-hidden grid"
           style={{ gridTemplateColumns: "300px 1fr" }}>
        {/* Sidebar */}
        <aside className="border-r bg-background/60 backdrop-blur flex flex-col">
          <div className="p-3 border-b flex items-center gap-2">
            <button
              onClick={addNote}
              disabled={notes.length >= 10}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 hover:bg-accent/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={18} />
              <span className="font-medium">New</span>
            </button>
            <div className="ml-auto relative w-36">
              <Search size={16} className="absolute left-2 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search"
                className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border bg-background/70 focus:outline-none focus:ring-2"
              />
            </div>
          </div>

          <ul className="flex-1 overflow-y-auto">
            {filtered.length === 0 && <li className="text-sm opacity-70 p-4">No notes yet.</li>}
            {filtered.map((n) => {
              const isActive = n._id === activeId;
              return (
                <li
                  key={n._id}
                  className={`group transition border-b ${isActive ? "bg-accent/20" : "hover:bg-accent/10"}`}
                >
                  <div
                    className="p-3 flex items-center gap-2"
                    onClick={() => setActiveId(n._id)}
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); togglePin(n._id); }}
                      className={`p-1 rounded hover:bg-accent/30 ${n.pinned ? "opacity-100" : "opacity-40 group-hover:opacity-80"}`}
                      title={n.pinned ? "Unpin" : "Pin"}
                    >
                      <Pin size={16} />
                    </button>

                    {renamingId === n._id ? (
                      <div
                        className="min-w-0 flex-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RenameInline
                          key={n._id}
                          initial={n.title}
                          onCancel={(e) => { e?.stopPropagation?.(); setRenamingId(null); }}
                          onSave={(val) => rename(n._id, val)}
                        />
                      </div>
                    ) : (
                      <button
                        className="min-w-0 flex-1 text-left"
                        onClick={(e) => { e.stopPropagation(); setActiveId(n._id); }}
                        title={n.title}
                      >
                        <div className="font-medium truncate">{n.title}</div>
                        <div className="text-xs opacity-60">{fmt(n.updatedAt)}</div>
                      </button>
                    )}

                    {renamingId !== n._id && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); setRenamingId(n._id); }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-accent/30"
                          title="Rename"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete({ id: n._id, title: n.title || "Untitled" });
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Editor + header */}
        <section className="flex flex-col min-w-0">
          <div className="border-b bg-background sticky top-0 z-10">
            <div className="max-w-5xl mx-auto w-full px-4 py-3 flex items-center gap-3">
              {activeNote ? (
                <>
                  {renamingId === activeNote._id ? (
                    <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                      <RenameInline
                        key={activeNote._id}
                        className="text-lg"
                        initial={activeNote.title}
                        onCancel={() => setRenamingId(null)}
                        onSave={(val) => rename(activeNote._id, val)}
                        autoSelect
                      />
                    </div>
                  ) : (
                    <button
                      className="text-left text-lg font-semibold truncate hover:underline decoration-dotted"
                      title="Rename"
                      onClick={() => setRenamingId(activeNote._id)}
                    >
                      {activeNote.title}
                    </button>
                  )}
                  <div className="ml-auto text-xs opacity-60">
                    {saving ? "Saving…" : `Last edited ${fmt(activeNote.updatedAt)}`}
                  </div>
                </>
              ) : (
                <div className="opacity-60">No note selected</div>
              )}
            </div>

            {/* Word-like toolbar */}
            <div className="border-t">
              <div className="max-w-5xl mx-auto w-full px-2 py-2 flex items-center gap-2 flex-wrap">
                <Select
                  label="Style"
                  value={
                    (editor?.isActive("heading", { level: 1 }) && "H1") ||
                    (editor?.isActive("heading", { level: 2 }) && "H2") ||
                    "Paragraph"
                  }
                  onChange={(v) => {
                    if (!editor) return;
                    if (v === "H1") editor.chain().focus().toggleHeading({ level: 1 }).run();
                    else if (v === "H2") editor.chain().focus().toggleHeading({ level: 2 }).run();
                    else editor.chain().focus().setParagraph().run();
                  }}
                  options={["Paragraph", "H1", "H2"]}
                  className="w-32"
                />
                <Select
                  label="Size"
                  value={currentSize}
                  onChange={(v) => setFontSize(v)}
                  options={FONT_SIZES}
                  className="w-28"
                />
                <ColorPicker
                  label="A"
                  value={editor?.getAttributes("textStyle")?.color || "#000000"}
                  onChange={(c) => editor?.chain().focus().setColor(c).run()}
                />
                <div className="flex items-center gap-1">
                  <span className="text-xs opacity-70">Highlight</span>
                  <button
                    className={`px-2 py-1 rounded-md border hover:bg-accent/30 ${editor?.isActive("highlight") ? "bg-accent/40" : ""}`}
                    onClick={() => editor?.chain().focus().toggleHighlight().run()}
                    title="Toggle highlight"
                    type="button"
                  >
                    <Highlighter size={16} />
                  </button>
                  {HL_COLORS.map((c) => (
                    <button
                      key={c}
                      className="w-5 h-5 rounded border"
                      style={{ background: c }}
                      onClick={() => editor?.chain().focus().setHighlight({ color: c }).run()}
                      title="Highlight color"
                      type="button"
                    />
                  ))}
                </div>

                <Sep />
                <TB active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()} title="Bold"><BoldIcon size={16} /></TB>
                <TB active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()} title="Italic"><ItalicIcon size={16} /></TB>
                <TB active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon size={16} /></TB>
                <TB active={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough size={16} /></TB>
                <Sep />
                <TB active={editor?.isActive({ textAlign: "left" })} onClick={() => editor?.chain().focus().setTextAlign("left").run()} title="Align left"><AlignLeft size={16} /></TB>
                <TB active={editor?.isActive({ textAlign: "center" })} onClick={() => editor?.chain().focus().setTextAlign("center").run()} title="Align center"><AlignCenter size={16} /></TB>
                <TB active={editor?.isActive({ textAlign: "right" })} onClick={() => editor?.chain().focus().setTextAlign("right").run()} title="Align right"><AlignRight size={16} /></TB>
                <TB active={editor?.isActive({ textAlign: "justify" })} onClick={() => editor?.chain().focus().setTextAlign("justify").run()} title="Justify"><AlignJustify size={16} /></TB>
                <Sep />
                <TB active={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()} title="Bulleted list"><List size={16} /></TB>
                <TB active={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()} title="Numbered list"><ListOrdered size={16} /></TB>
                <TB active={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()} title="Quote"><Quote size={16} /></TB>
                <TB active={editor?.isActive("codeBlock")} onClick={() => editor?.chain().focus().toggleCodeBlock().run()} title="Code block"><Code size={16} /></TB>
                <Sep />
                <TB onClick={() => editor?.chain().focus().undo().run()} title="Undo"><Undo2 size={16} /></TB>
                <TB onClick={() => editor?.chain().focus().redo().run()} title="Redo"><Redo2 size={16} /></TB>
                <TB
                  onClick={() => {
                    const prev = editor?.getAttributes("link")?.href;
                    const url = prompt("Enter URL", prev || "https://");
                    if (url === null) return;
                    if (url === "") return editor?.chain().focus().unsetLink().run();
                    editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
                  }}
                  title="Insert link"
                >
                  <LinkIcon size={16} />
                </TB>
                <TB onClick={() => editor?.chain().focus().clearNodes().unsetAllMarks().run()} title="Clear formatting">
                  <X size={16} />
                </TB>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <div className="max-w-5xl mx-auto w-full p-4">
              {activeNote ? (
                editor ? <EditorContent editor={editor} /> : <div className="opacity-60">Loading editor…</div>
              ) : (
                <div className="p-6 text-sm opacity-60">Select a note or create a new one.</div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteModal
        open={!!confirmDelete}
        title={confirmDelete?.title}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => deleteNoteConfirmed(confirmDelete.id)}
      />
    </GeneralPage>
  );
}

/* UI helpers */
const TB = ({ onClick, title, children, active }) => (
  <button
    onClick={onClick}
    title={title}
    type="button"
    className={`px-2 py-1 rounded-md border hover:bg-accent/30 ${active ? "bg-accent/40" : ""}`}
  >
    {children}
  </button>
);
const Sep = () => <div className="w-px h-6 bg-foreground/20 mx-1" />;

const Select = ({ label, value, onChange, options, className = "" }) => (
  <label className={`text-xs flex items-center gap-1 ${className}`}>
    <span className="opacity-70">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-2 py-1 text-sm rounded-md border bg-background/70"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  </label>
);

const ColorPicker = ({ label, value, onChange }) => (
  <label className="text-xs flex items-center gap-1">
    <span className="opacity-70">{label}</span>
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-8 h-8 p-0 rounded-md border cursor-pointer bg-transparent"
      title="Text color"
    />
  </label>
);

/** Robust inline rename:
 * - Enter or Save commits
 * - Escape or Cancel aborts
 * - No onBlur commit (prevents accidental submits)
 * - Stops propagation to list item to avoid focus flicker
 * - Buttons use onMouseDown to avoid blur-before-click
 */
function RenameInline({ initial, onSave, onCancel, className = "", autoSelect = false }) {
  const [val, setVal] = useState(initial || "");
  const inputRef = useRef(null);

  useEffect(() => { setVal(initial || ""); }, [initial]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      if (autoSelect) inputRef.current.select();
    }
  }, [autoSelect]);

  const commit = () => onSave?.((val || "").trim() || "Untitled");

  return (
    <form
      className={`flex items-center gap-2 w-full ${className}`}
      onSubmit={(e) => { e.preventDefault(); commit(); }}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); onCancel?.(e); }
          if (e.key === "Enter") { e.preventDefault(); commit(); }
        }}
        className="flex-1 px-2 py-1 text-sm rounded border bg-background"
        placeholder="Untitled"
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => onCancel?.(e)}
        className="p-1 rounded hover:bg-accent/30"
        title="Cancel"
      >
        <X size={16} />
      </button>
      <button
        type="submit"
        onMouseDown={(e) => e.preventDefault()}
        className="p-1 rounded hover:bg-accent/30"
        title="Save"
      >
        <Save size={16} />
      </button>
    </form>
  );
}

/** Solid, app-style confirmation modal (no transparency weirdness) */
function DeleteModal({ open, title, onCancel, onConfirm }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop (solid) */}
      <div className="absolute inset-0 bg-gray-900" aria-hidden="true" />
      {/* Dialog */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          className="w-full max-w-md rounded-2xl border border-foreground/20 bg-white text-black dark:bg-neutral-900 dark:text-white shadow-2xl"
        >
          <div className="p-5 flex items-start gap-3 border-b border-foreground/10">
            <div className="p-2 rounded-full bg-red-600 text-white">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold">Delete note?</h3>
              <p className="text-sm opacity-80 mt-1">
                This will permanently delete <span className="font-medium">“{title || "Untitled"}”</span>.
              </p>
            </div>
            <button
              aria-label="Close"
              onClick={onCancel}
              className="p-1 rounded hover:bg-foreground/10"
            >
              <X size={18} />
            </button>
          </div>
          <div className="p-5 flex justify-end gap-2">
            <button
              onClick={onCancel}
              className="px-3 py-2 rounded-lg border border-foreground/20 hover:bg-foreground/5"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function stripHtml(html) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html || "";
  return tmp.textContent || tmp.innerText || "";
}
