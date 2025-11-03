// src/pages/UpcomingContests.jsx
import React from "react";
import GeneralPage from "./GeneralPage";
import { CalendarDays, Rocket, Globe, ExternalLink } from "lucide-react";

// Helper: tiny pill
const Pill = ({ children }) => (
  <span className="px-2 py-0.5 text-xs rounded-full border bg-background/60">
    {children}
  </span>
);

// Static, manually-editable list (Raman/Rohan: swap links/times later)
// Dates are placeholders for the upcoming week; feel free to change.
const UPCOMING_WEEK = [
  {
    site: "Codeforces",
    title: "CF Round (Div. 2/3)",
    when: "Sat, Nov 1, 19:30–21:30 IST",
    duration: "2h",
    level: "Competitve",
    link: "#", // replace with real contest url
  },
  {
    site: "LeetCode",
    title: "Weekly Contest",
    when: "Sun, Nov 2, 20:00–21:30 IST",
    duration: "1h 30m",
    level: "Interview",
    link: "#",
  },
  {
    site: "CodeChef",
    title: "Starters",
    when: "Wed, Nov 5, 20:00–22:00 IST",
    duration: "2h",
    level: "Rated",
    link: "#",
  },
  {
    site: "AtCoder",
    title: "ABC (Beginner Contest)",
    when: "Sat, Nov 1, 17:30–19:10 IST",
    duration: "1h 40m",
    level: "Rated",
    link: "#",
  },
  {
    site: "HackerRank",
    title: "Interview Prep Challenge",
    when: "Thu, Nov 6, 19:00–20:30 IST",
    duration: "1h 30m",
    level: "Practice",
    link: "#",
  },
  {
    site: "HackerEarth",
    title: "Monthly Easy",
    when: "Fri, Nov 7, 21:00–23:00 IST",
    duration: "2h",
    level: "Rated",
    link: "#",
  },
];

export default function UpcomingContests() {
  return (
    <GeneralPage title="Upcoming Contests">
      <div className="space-y-6">
        {/* Info/Coming soon banner */}
        <div className="rounded-xl border bg-background/60 p-4 md:p-5 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-accent/20 border">
            <Rocket className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">We’ll organize this automatically once we’re live</h3>
            <p className="text-sm opacity-80 mt-1">
              This page will aggregate contests from major platforms (Codeforces, LeetCode, CodeChef,
              AtCoder, HackerRank, HackerEarth) with reminders and calendar sync. For now, we’ve added
              a few placeholder links below—feel free to replace them manually.
            </p>
          </div>
        </div>

        {/* This Week's Highlights */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-lg font-semibold flex items-center gap-2">
              <CalendarDays className="w-5 h-5" />
              This Week’s Highlights
            </h4>
            <div className="flex items-center gap-2">
              <Pill>Manual list</Pill>
              <Pill>IST timezone</Pill>
            </div>
          </div>

          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {UPCOMING_WEEK.map((c, i) => (
              <li
                key={i}
                className="rounded-xl border bg-background/50 hover:bg-background/70 transition p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm opacity-80">
                      <Globe className="w-4 h-4" />
                      <span className="truncate">{c.site}</span>
                    </div>
                    <h5 className="mt-1 font-semibold leading-snug">{c.title}</h5>
                    <div className="mt-2 text-sm opacity-80">{c.when}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Pill>{c.duration}</Pill>
                      <Pill>{c.level}</Pill>
                    </div>
                  </div>
                  <a
                    href={c.link}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border hover:bg-accent/30"
                    title="Open contest page"
                  >
                    Open <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Manual editing hint */}
        {/* <div className="rounded-xl border bg-background/60 p-4 text-sm opacity-80">
          Tip: Edit <code className="px-1 rounded border bg-background/70">UPCOMING_WEEK</code> in{" "}
          <code className="px-1 rounded border bg-background/70">UpcomingContests.jsx</code> to update titles,
          dates, and links. Later we’ll auto-fetch + add “Add to Calendar” and reminders.
        </div> */}
      </div>
    </GeneralPage>
  );
}
