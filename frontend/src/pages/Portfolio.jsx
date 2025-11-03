// src/pages/Portfolio.jsx
import React, { useEffect, useRef, useState, useMemo, useContext } from "react";
import axios from "axios";
import GeneralPage from "./GeneralPage";
import {
  Plus,
  Upload,
  Link as LinkIcon,
  ExternalLink,
  Trash2,
  Maximize2,
  X,
  FileText,
  Image as ImageIcon,
  Globe,
} from "lucide-react";
import { AppContent } from "../context/AppContext.jsx";

const BUILDERS = [
  { name: "GitHub Pages", url: "https://pages.github.com" },
  { name: "Vercel", url: "https://vercel.com/templates" },
  { name: "Netlify", url: "https://www.netlify.com/templates" },
  { name: "Notion", url: "https://www.notion.so" },
  { name: "Carrd", url: "https://carrd.co" },
  { name: "Wix", url: "https://www.wix.com" },
  { name: "Behance", url: "https://www.behance.net" },
  { name: "Dribbble", url: "https://dribbble.com" },
  { name: "Google Sites", url: "https://sites.google.com" },
];

const urlDomain = (u) => {
  try {
    const d = new URL(u);
    return d.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

// Converts backend relative URLs like "/uploads/..." into absolute URLs
const makeAbs = (u, backendUrl) => {
  if (!u) return u;
  return /^https?:\/\//i.test(u) ? u : `${backendUrl}${u}`;
};

export default function Portfolio() {
  const { backendUrl } = useContext(AppContent);

  // simple axios client mirroring your EditProfile style
  const api = useMemo(() => {
    const instance = axios.create({
      baseURL: `${backendUrl}/api/portfolio`,
      withCredentials: true,
    });
    return {
      list: async () => {
        const { data } = await instance.get("/list");
        return data?.data || [];
      },
      addUrl: async ({ title, url }) => {
        const { data } = await instance.post("/add-url", { title, url });
        return data?.data;
      },
      uploadFile: async ({ title, file }) => {
        const form = new FormData();
        form.append("title", title);
        form.append("file", file);
        const { data } = await instance.post("/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return data?.data;
      },
      remove: async (id) => instance.delete(`/${id}`),
    };
  }, [backendUrl]);

  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const fileInputRef = useRef(null);

  // Load from backend on mount and normalize file URLs to absolute
  useEffect(() => {
    (async () => {
      try {
        const data = await api.list();
        const normalized = data.map((it) => ({
          ...it,
          url: it.type === "file" ? makeAbs(it.url, backendUrl) : it.url,
        }));
        setItems(normalized);
      } catch (e) {
        console.error("Failed to load portfolios:", e);
      }
    })();
  }, [api, backendUrl]);

  const cardIcon = (it) => {
    if (it.type === "url") return <Globe className="h-4 w-4" />;
    if (it.mime?.startsWith("image/")) return <ImageIcon className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const canAddMore = items.length < 4;

  function resetForm() {
    setTitle("");
    setUrl("");
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handlePickFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!(f.type.startsWith("image/") || f.type === "application/pdf")) {
      alert("Only images or PDFs are allowed.");
      e.target.value = "";
      return;
    }
    setFile(f);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!canAddMore) return;

    if (!title.trim()) {
      alert("Give your portfolio a title.");
      return;
    }

    try {
      if (url.trim()) {
        const normalized = new URL(url.trim()).toString();
        const created = await api.addUrl({ title: title.trim(), url: normalized });
        setItems((p) => [created, ...p].slice(0, 4));
        resetForm();
        return;
      }

      if (file) {
        const created = await api.uploadFile({ title: title.trim(), file });
        // Normalize the returned file URL to absolute
        const createdNorm = { ...created, url: makeAbs(created.url, backendUrl) };
        setItems((p) => [createdNorm, ...p].slice(0, 4));
        resetForm();
        return;
      }
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Failed to add portfolio");
      return;
    }

    alert("Add a portfolio link or choose a file to upload.");
  }

  async function handleDelete(id) {
    try {
      await api.remove(id);
      setItems((p) => p.filter((it) => it.id !== id));
    } catch (e) {
      console.error(e);
      alert("Failed to delete");
    }
  }

  function openExpanded(it) {
    setExpanded(it);
  }
  function closeExpanded() {
    setExpanded(null);
  }

  const remaining = 4 - items.length;

  return (
    <GeneralPage title="My Portfolio">
      <div className="space-y-8">
        {/* Builder shortcuts */}
        <section className="space-y-3">
          <h3 className="text-base font-semibold">Create your portfolio on popular platforms</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {BUILDERS.map((b) => (
              <a
                key={b.url}
                href={b.url}
                target="_blank"
                rel="noreferrer noopener"
                className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 flex items-center justify-between"
              >
                <span className="truncate text-sm">{b.name}</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            ))}
          </div>
        </section>

        {/* Add form */}
        <section className="space-y-3">
          <h3 className="text-base font-semibold">Add your portfolio (max 4)</h3>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-3 items-end">
            <div className="sm:col-span-1">
              <label className="text-sm opacity-80">Title</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Portfolio v2"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="text-sm opacity-80 flex items-center gap-2">
                <LinkIcon className="h-4 w-4" />
                Public URL (optional)
              </label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="sm:col-span-1">
              <label className="text-sm opacity-80 flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Upload file (PDF/Image)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,image/*"
                onChange={handlePickFile}
                className="file:mr-3 file:btn file:btn-sm file:btn-ghost w-full mt-1"
              />
              {file && <p className="text-xs opacity-70 mt-1">Selected: {file.name}</p>}
            </div>
            <div className="sm:col-span-3 flex items-center gap-3">
              <button
                type="submit"
                disabled={!canAddMore}
                className={`btn btn-primary btn-sm ${!canAddMore ? "btn-disabled" : ""}`}
              >
                <Plus className="h-4 w-4" /> Add ({remaining} left)
              </button>
              <p className="text-xs opacity-70">
                Tip: Sites may block embedding; use Expand or open in a new tab if preview is blank.
              </p>
            </div>
          </form>
        </section>

        {/* Portfolio grid 2x2 */}
        <section className="space-y-3">
          <h3 className="text-base font-semibold">Your portfolios</h3>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-300 p-8 text-center opacity-80">
              <p>No portfolios yet. Add a link or upload a PDF/image to preview.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.slice(0, 4).map((it) => (
                <article
                  key={it.id}
                  className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm flex flex-col"
                >
                  <header className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="font-medium leading-tight line-clamp-2">{it.title}</h4>
                      <p className="text-xs opacity-70 flex items-center gap-1">
                        {cardIcon(it)}
                        {it.type === "url" ? urlDomain(it.url) : it.mime || "file"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {it.type === "url" && (
                        <a
                          href={it.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="btn btn-ghost btn-sm"
                          title="Open in new tab"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={() => openExpanded(it)}
                        className="btn btn-ghost btn-sm"
                        title="Expand"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(it.id)}
                        className="btn btn-ghost btn-sm text-error"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </header>

                  {/* Bigger mini preview (length increased) */}
                  <div className="relative flex-1 min-h-[280px] md:min-h-[340px] rounded-xl overflow-hidden bg-base-200">
                    {it.type === "url" ? (
                      <>
                        <iframe
                          title={it.title}
                          src={it.url}
                          className="absolute inset-0 w-full h-full pointer-events-none"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute bottom-0 left-0 right-0 p-2 bg-base-100/70 text-[11px] text-center">
                          If the preview is blank, the site blocks embedding. Use Expand or open in a new tab.
                        </div>
                      </>
                    ) : it.mime?.startsWith("image/") ? (
                      <img src={it.url} alt={it.title} className="w-full h-full object-cover" />
                    ) : it.mime === "application/pdf" ? (
                      <object data={it.url} type="application/pdf" className="w-full h-full">
                        <div className="absolute inset-0 grid place-items-center p-4 text-center">
                          <FileText className="h-10 w-10 opacity-70 mb-2" />
                          <p className="text-xs opacity-80">
                            PDF inline preview not supported. Use Expand, or{" "}
                            <a className="link" href={it.url} target="_blank" rel="noreferrer">
                              open in new tab
                            </a>
                            .
                          </p>
                        </div>
                      </object>
                    ) : (
                      <div className="absolute inset-0 grid place-items-center">
                        <FileText className="h-10 w-10 opacity-70" />
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Expand modal */}
        {expanded && (
          <div
            className="fixed inset-0 bg-black/60 z-50 grid place-items-center p-4"
            onClick={closeExpanded}
          >
            <div
              className="bg-base-100 rounded-2xl w-full max-w-5xl h-[85vh] overflow-hidden shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-base-300">
                <div className="flex items-center gap-2">
                  {cardIcon(expanded)}
                  <h4 className="font-semibold truncate max-w-[60vw]">{expanded.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  {expanded.type === "url" && (
                    <a
                      className="btn btn-ghost btn-sm"
                      href={expanded.url}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Open <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={closeExpanded}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="w-full h-full">
                {expanded.type === "url" ? (
                  <iframe title={expanded.title} src={expanded.url} className="w-full h-full" />
                ) : expanded.mime?.startsWith("image/") ? (
                  <img
                    src={expanded.url}
                    alt={expanded.title}
                    className="w-full h-full object-contain bg-base-200"
                  />
                ) : expanded.mime === "application/pdf" ? (
                  <object data={expanded.url} type="application/pdf" className="w-full h-full">
                    <p className="p-4">
                      PDF preview not supported in this browser.{" "}
                      <a className="link" href={expanded.url} target="_blank" rel="noreferrer">
                        Open in new tab
                      </a>
                      .
                    </p>
                  </object>
                ) : (
                  <div className="grid place-items-center h-full p-6 text-center">
                    <p className="opacity-80">Preview not available for this file type.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </GeneralPage>
  );
}
