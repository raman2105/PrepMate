// src/utils/calendarBridge.js

const KEY = "pm_calendar_inbox";
const EVENT = "pm_calendar_push";

/**
 * Save payload(s) into localStorage inbox and notify listeners.
 * payload = { planId, goal, week, items: [{ dateISO, dateKey, title, phase }] }
 */
export function saveCalendarInbox(payload) {
  try {
    const arr = Array.isArray(payload) ? payload : [payload];
    const existing = JSON.parse(localStorage.getItem(KEY) || "[]");
    const next = [...existing, ...arr];
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch (e) {
    console.error("saveCalendarInbox failed", e);
  }
}

/** Read & clear inbox items. Returns array of payloads. */
export function consumeCalendarInbox() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) || [];
    localStorage.removeItem(KEY);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    console.error("consumeCalendarInbox failed", e);
    return [];
  }
}

/** Event name for listeners */
export const CALENDAR_PUSH_EVENT = EVENT;
