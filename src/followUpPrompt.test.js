import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFollowUpPrompt, missingDetails } from "./followUpPrompt.js";

// Made-up contact and a fixed "now", so results never depend on today's date.
const NOW = Date.parse("2026-07-01T00:00:00Z");
const complete = {
  name:"Example Ventures", gp:"Alex Example", stage:"Fund I", strategy:"Climate",
  status:"Active", lastContact:"2026-06-21", nextAction:"Follow up",
  notes:"Raising in Q3.",
  interactions:[{ date:"2026-06-21", type:"Call", summary:"Discussed LP reporting." }],
};
const promptFor = contact => buildFollowUpPrompt(contact, "check-in", "professional", NOW);

const HISTORY_RULE = /Reference something specific from their history/;
const FACTS_RULE = /Use only the facts supplied above\. Never mention a call, meeting, email or topic that is not listed/;
const DATE_RULE = /Do not say or imply when you last spoke/;

test("complete contact: keeps the original prompt rules", () => {
  assert.deepEqual(missingDetails(complete), []);
  const prompt = promptFor(complete);
  assert.match(prompt, /Last Contact: 2026-06-21 \(10 days ago\)/);
  assert.match(prompt, /Notes: Raising in Q3\./);
  assert.match(prompt, /Recent interaction: Discussed LP reporting\./);
  assert.match(prompt, HISTORY_RULE);
  assert.doesNotMatch(prompt, FACTS_RULE);
  assert.doesNotMatch(prompt, DATE_RULE);
});

test("missing date: stays unknown and is never given an age", () => {
  for(const lastContact of ["", null, undefined, "not a date"]){
    const contact = { ...complete, lastContact };
    assert.deepEqual(missingDetails(contact), ["last contact date"]);
    const prompt = promptFor(contact);
    assert.match(prompt, /Last Contact: unknown/);
    assert.doesNotMatch(prompt, /days ago/);
    assert.match(prompt, DATE_RULE);
    assert.match(prompt, FACTS_RULE);
  }
});

test("missing notes: says so and limits Claude to supplied facts", () => {
  for(const notes of ["", "   ", undefined]){
    const contact = { ...complete, notes };
    assert.deepEqual(missingDetails(contact), ["notes"]);
    const prompt = promptFor(contact);
    assert.match(prompt, /Notes: none recorded/);
    assert.match(prompt, FACTS_RULE);
    assert.match(prompt, HISTORY_RULE);
  }
});

test("missing history: removes the rule that forces a history reference", () => {
  const automaticOnly = [{ type:"Note", summary:"Fund manager added to portfolio.", auto:true }];
  for(const interactions of [[], undefined, automaticOnly]){
    const contact = { ...complete, interactions };
    assert.deepEqual(missingDetails(contact), ["interaction history"]);
    const prompt = promptFor(contact);
    assert.match(prompt, /Recent interaction: none recorded/);
    assert.doesNotMatch(prompt, HISTORY_RULE);
    assert.match(prompt, FACTS_RULE);
  }
});

test("everything missing: lists all gaps and applies every protection", () => {
  const contact = { ...complete, lastContact:"", notes:"", interactions:[] };
  assert.deepEqual(missingDetails(contact), ["last contact date", "notes", "interaction history"]);
  const prompt = promptFor(contact);
  assert.match(prompt, /Last Contact: unknown/);
  assert.match(prompt, /Notes: none recorded/);
  assert.match(prompt, /Recent interaction: none recorded/);
  assert.doesNotMatch(prompt, HISTORY_RULE);
  assert.match(prompt, FACTS_RULE);
  assert.match(prompt, DATE_RULE);
});
