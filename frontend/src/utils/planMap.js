// src/utils/planMap.js

const DAY_TO_OFFSET = {
  Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
};

/**
 * @param {Array} week1 - plan.week_1_schedule
 * @param {string|Date} startDateISO - week start date (maps Mon->start)
 * @param {Object} opts - { goal, planId, weekNumber }
 * @returns {Object} { planId, goal, week, items: [{ dateISO, dateKey, title, phase }] }
 */
export function mapWeek1ToDates(week1 = [], startDateISO, opts = {}) {
  const start = new Date(startDateISO);
  if (Number.isNaN(start.getTime())) throw new Error("Invalid start date");

  const planId = opts.planId || `plan-${Date.now()}`;
  const goal = opts.goal || "Study Plan";
  const week = opts.weekNumber || 1;

  const items = [];
  for (const dayEntry of week1) {
    const { day, blocks } = dayEntry || {};
    if (!day || !Array.isArray(blocks)) continue;

    const offset = DAY_TO_OFFSET[day];
    if (offset == null) continue;

    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    const dateISO = date.toISOString().slice(0, 10); // YYYY-MM-DD
    const dateKey = new Date(dateISO).toDateString(); // matches Dashboard state key

    for (const b of blocks) {
      const phase = b.phase || b.start && b.end ? `${b.start}-${b.end}` : "Block";
      const titleCore = (b.title || "Study Block").trim();
      const title = `[${phase}] ${titleCore}`;
      items.push({ dateISO, dateKey, title, phase });
    }
  }

  return { planId, goal, week, items };
}

/** Utility: next Monday from today (or today if today is Monday) */
export function nextMonday(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // Sun=0..Sat=6
  const diff = (day === 1) ? 0 : (8 - day) % 7; // to Monday
  d.setDate(d.getDate() + diff);
  return d;
}
