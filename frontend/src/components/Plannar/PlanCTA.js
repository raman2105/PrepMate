// src/components/Planner/PlanCTA.jsx
import React, { useMemo, useState } from "react";
import { extractPlanFromReply } from "../../utils/planExtract";
import { mapWeek1ToDates, nextMonday } from "../../utils/planMap";
import { saveCalendarInbox } from "../../utils/calendarBridge";

const PlanCTA = ({ replyText, sessionId }) => {
  const parsed = useMemo(() => extractPlanFromReply(replyText), [replyText]);
  const hasPlan = !!parsed?.plan;

  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = nextMonday();
    return d.toISOString().slice(0, 10); // YYYY-MM-DD
  });
  const [goal, setGoal] = useState(() => parsed?.plan?.goal || "Study Plan");

  if (!hasPlan) return null;

  const onConfirm = () => {
    try {
      const plan = parsed.plan;
      const planId = `${sessionId || "session"}-week1-${(plan.goal || "plan").replace(/\s+/g, "-").toLowerCase()}`;
      const mapped = mapWeek1ToDates(plan.week_1_schedule || [], startDate, {
        planId,
        goal: goal || plan.goal || "Study Plan",
        weekNumber: 1,
      });

      saveCalendarInbox(mapped);
      setOpen(false);
      // optional visual feedback; you can swap for your toast system if present here
      alert(`Week 1 added to your PrepMate calendar for ${startDate}`);
    } catch (e) {
      console.error(e);
      alert("Sorry, couldn't add to calendar. Please try again.");
    }
  };

  return (
    <div className="mt-3">
      <button
        className="btn btn-sm btn-success"
        onClick={() => setOpen(true)}
        title="Map Week 1 into your PrepMate calendar"
      >
        ➕ Add Week 1 to Calendar
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative bg-base-100 rounded-xl shadow-xl p-4 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-3">Add Week 1 to Calendar</h3>

            <label className="block text-sm mb-1">Week 1 start date (maps to Monday)</label>
            <input
              type="date"
              className="input input-bordered w-full mb-3"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <label className="block text-sm mb-1">Goal name</label>
            <input
              type="text"
              className="input input-bordered w-full mb-4"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., DSA — Linked Lists to Graphs"
            />

            <div className="flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={onConfirm}>Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanCTA;
