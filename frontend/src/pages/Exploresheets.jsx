import React, { useMemo, useState } from "react";
import GeneralPage from "./GeneralPage";
import { ExternalLink, Search, Filter } from "lucide-react";

// Major, well-known DSA sheets & interview lists
const SHEETS = [
  {
    id: "striver-a2z",
    title: "Striver's A2Z DSA Sheet",
    author: "Striver (takeUforward)",
    platform: "TUF",
    url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2",
    tags: ["Roadmap", "Beginner→Advanced", "Free"],
    blurb: "Structured path from absolute basics to advanced DSA with curated problems and notes.",
  },
  {
    id: "striver-sde",
    title: "Striver's SDE Sheet",
    author: "Striver (takeUforward)",
    platform: "TUF",
    url: "https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/",
    tags: ["Interview", "SDE", "Curated"],
    blurb: "High-yield interview problems by topic; ideal for last-mile prep.",
  },
  {
    id: "striver-79",
    title: "Striver's 79: Last-Moment DSA",
    author: "Striver (takeUforward)",
    platform: "TUF",
    url: "https://takeuforward.org/interview-sheets/strivers-79-last-moment-dsa-sheet-ace-interviews",
    tags: ["Revision", "Fast Track"],
    blurb: "79 must-do problems for a fast revision sprint before interviews.",
  },
  {
    id: "babbar-450",
    title: "Love Babbar 450 DSA Sheet",
    author: "Love Babbar",
    platform: "GFG",
    url: "https://www.geeksforgeeks.org/dsa/dsa-sheet-by-love-babbar/",
    tags: ["Classic", "Topic-wise", "450 Qs"],
    blurb: "Legendary 450-question checklist spanning all core DSA topics.",
  },
  {
    id: "leetcode-75",
    title: "LeetCode 75 (Study Plan)",
    author: "LeetCode",
    platform: "LeetCode",
    url: "https://leetcode.com/studyplan/leetcode-75/",
    tags: ["Study Plan", "75 Qs", "Official"],
    blurb: "Official 75-question plan with a smooth difficulty ramp on LeetCode.",
  },
  {
    id: "blind-75",
    title: "Grind 75 (by author of Blind 75)",
    author: "Tech Interview Handbook (Yangshun)",
    platform: "TIH",
    url: "https://www.techinterviewhandbook.org/grind75/",
    tags: ["Blind 75", "Customizable", "Schedule"],
    blurb: "Modernized, customizable take on the famous Blind 75 with timelines.",
  },
  {
    id: "neetcode-150",
    title: "NeetCode 150",
    author: "NeetCode",
    platform: "NeetCode",
    url: "https://neetcode.io/practice?tab=neetcode150",
    tags: ["Patterns", "Video", "150 Qs"],
    blurb: "150 problems that extend Blind 75, grouped by patterns with vids.",
  },
  {
    id: "fraz-sheet",
    title: "Fraz DSA Sheet (Code360)",
    author: "Mohammad Fraz",
    platform: "Code360",
    url: "https://www.naukri.com/code360/problem-lists/mohammad-fraz-dsa-sheet-problems",
    tags: ["Topic-wise", "Beginner→Advanced"],
    blurb: "Topic-wise progression curated by Fraz (LeadCoding/Ex-Google).",
  },
  {
    id: "450-portal",
    title: "450 DSA Cracker (Portal)",
    author: "Community Portal",
    platform: "Aggregator",
    url: "https://450dsa.com/",
    tags: ["Tracker", "450 Qs"],
    blurb: "Handy tracker around the Love Babbar 450 list with status marking.",
  },
];

const FILTERS = [
  { key: "All", label: "All" },
  { key: "TUF", label: "takeUforward" },
  { key: "GFG", label: "GeeksforGeeks" },
  { key: "LeetCode", label: "LeetCode" },
  { key: "NeetCode", label: "NeetCode" },
  { key: "TIH", label: "Tech Interview Handbook" },
  { key: "Aggregator", label: "Aggregators/Trackers" },
];

export default function ExploreSheets() {
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHEETS.filter((s) => {
      const matchesPlatform = platform === "All" || s.platform === platform;
      const searchBlob = `${s.title} ${s.author} ${s.platform} ${s.tags.join(" ")}`.toLowerCase();
      const matchesQuery = !q || searchBlob.includes(q);
      return matchesPlatform && matchesQuery;
    });
  }, [query, platform]);

  return (
    <GeneralPage title="Explore Sheets">
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-70" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sheets, authors, tags…"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            <Filter className="h-4 w-4 opacity-70 shrink-0" />
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setPlatform(f.key)}
                className={`px-3 py-1.5 rounded-xl border transition ${
                  platform === f.key
                    ? "bg-primary text-primary-content border-primary"
                    : "bg-base-200 border-base-300 hover:bg-base-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <article
              key={s.id}
              className="rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition"
            >
              <header className="mb-2">
                <h3 className="text-lg font-semibold leading-snug">{s.title}</h3>
                <p className="text-sm opacity-75">
                  {s.author} · <span className="uppercase tracking-wide text-xs opacity-70">{s.platform}</span>
                </p>
              </header>
              <p className="text-sm opacity-90 mb-3">
                {s.blurb}
              </p>
              <div className="flex flex-wrap gap-2 mb-4">
                {s.tags.map((t) => (
                  <span key={t} className="text-xs px-2 py-1 rounded-full bg-base-200">
                    {t}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Open sheet <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="text-center py-12 opacity-80">
            <p className="text-sm">No matches. Try another keyword or platform.</p>
          </div>
        )}
      </div>
    </GeneralPage>
  );
}
