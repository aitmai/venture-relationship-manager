// Builds the follow-up email prompt. No React and no network, so it is easy to test.

const GOALS = {
  "check-in":"a warm check-in to see how their fund operations are going",
  "lp-update":"encouraging them to send their latest LP update and offering Decile Hub reporting tools",
  "re-engage":"re-engaging a fund manager who has gone quiet — warm, not pushy",
  "qbr":"scheduling a quarterly business review to discuss fund progress and platform needs",
  "resource":"sharing a useful VC Lab resource or Decile Hub feature relevant to their stage",
};

// Whole days since a date, or null when the date is missing or unreadable.
export function daysSince(date, now = Date.now()){
  const time = date ? new Date(date).getTime() : NaN;
  return Number.isNaN(time) ? null : Math.floor((now - time) / 86400000);
}

// Newest real interaction. Entries the app adds by itself (auto: true) do not count.
export function latestInteraction(contact){
  return (contact.interactions || []).find(i => !i.auto && i.summary?.trim());
}

// Lists what we do not know about a contact, in words the user can read.
export function missingDetails(contact){
  const missing = [];
  if(daysSince(contact.lastContact) === null) missing.push("last contact date");
  if(!contact.notes?.trim()) missing.push("notes");
  if(!latestInteraction(contact)) missing.push("interaction history");
  return missing;
}

export function buildFollowUpPrompt(contact, goal, tone, now = Date.now()){
  const missing = missingDetails(contact);
  const days = daysSince(contact.lastContact, now);
  const history = latestInteraction(contact);

  const rules = [
    "3–4 short paragraphs",
    "Address GP by first name",
    history && "Reference something specific from their history",
    "One clear call to action",
    'Sign off as "Hank" from Decile Group',
    "Write fully ready-to-send — no placeholders",
    missing.length > 0 && "Use only the facts supplied above. Never mention a call, meeting, email or topic that is not listed. If a detail is missing, leave it out",
    days === null && "Do not say or imply when you last spoke",
  ].filter(Boolean);

  return `You are a Venture Associate at Decile Group, which runs VC Lab and Decile Hub — a platform helping emerging fund managers launch and scale VC funds.

Write a concise, ${tone} follow-up email for:

Fund: ${contact.name}
GP: ${contact.gp}
Stage: ${contact.stage}
Strategy: ${contact.strategy}
Status: ${contact.status}
Last Contact: ${days === null ? "unknown" : `${contact.lastContact} (${days} days ago)`}
Next Action: ${contact.nextAction}
Notes: ${contact.notes?.trim() ? contact.notes : "none recorded"}
Recent interaction: ${history ? history.summary : "none recorded"}

Goal: ${GOALS[goal] || goal}

Rules:
${rules.map(rule => `- ${rule}`).join("\n")}`;
}
