import React from "react";
import AppLayout from "../components/AppLayout.jsx";

// The sidebar already identifies the current page, so avoid repeating
// a large page title above the actual content.
export default function GeneralPage({ title, children }) {
  return (
    <AppLayout>
      <div className="min-w-0 rounded-[22px] border border-[var(--pm-dash-border)] bg-[var(--pm-dash-card)] p-4 shadow-[0_6px_24px_rgba(50,45,100,.035)] sm:p-7">
        {children}
      </div>
    </AppLayout>
  );
}
