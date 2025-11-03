// src/utils/planExtract.js
/**
 * Extracts the JSON plan from a bot reply that contains a fenced ```json code block.
 * Returns { plan, raw } or null if not found/parsable.
 */
export function extractPlanFromReply(text = "") {
  if (typeof text !== "string") return null;
  const match = text.match(/```json\s*([\s\S]*?)```/i);
  if (!match) return null;

  try {
    const jsonStr = match[1].trim();
    const plan = JSON.parse(jsonStr);
    if (!plan || plan.type !== "study_plan") return null;
    return { plan, raw: jsonStr };
  } catch {
    return null;
  }
}

/** Heuristic: does this message look like a planner reply with a study plan JSON? */
export function isPlannerReply(text = "") {
  return /```json/i.test(text) && /"type"\s*:\s*"study_plan"/i.test(text);
}
