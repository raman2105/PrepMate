export const fields = ['goal','duration','level','availability','approach','constraints'];
export function normalizeMemory(raw = {}) {
  const requirements = {};
  for (const key of fields) {
    if (typeof raw.requirements?.[key] === 'string' && raw.requirements[key].trim()) requirements[key] = raw.requirements[key].trim().slice(0,500);
  }
  return { stage: ['collecting','awaiting_confirmation','generated'].includes(raw.stage) ? raw.stage : 'idle', requirements };
}
export function transition(previous, decision) {
  const old = normalizeMemory(previous);
  if (decision.mode === 'general') return { memory: old, action: 'answer' };
  const requirements = decision.newGoal ? {} : {...old.requirements};
  for (const key of fields) {
    if (decision.updates?.[key] === null) delete requirements[key];
    else if (typeof decision.updates?.[key] === 'string' && decision.updates[key].trim()) requirements[key] = decision.updates[key].trim().slice(0,500);
  }
  const missing = fields.slice(0,4).filter(k=>!requirements[k]);
  const changed = JSON.stringify(requirements) !== JSON.stringify(old.requirements);
  if (missing.length || decision.ready !== true) return {memory:{stage:'collecting',requirements},action:'clarify',missing};
  if (old.stage === 'awaiting_confirmation' && !changed && !decision.newGoal && decision.confirmed === true) return {memory:{stage:'generated',requirements},action:'generate'};
  return {memory:{stage:'awaiting_confirmation',requirements},action:'confirm'};
}
export function compactHistory(messages) {
  return messages.slice(-10).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text??'').replace(/```json\s*([\s\S]*?)```/gi,(block,body)=>{if(m.role!=='assistant')return block;try{return JSON.parse(body).type==='study_plan'?'[Study plan generated; see session requirements.]':block;}catch{return block;}}).slice(0,6000)}));
}
