// SANAD on Omega (Future AGI) — Track 01: Best agent for a real job.
// The LLM never decides confirmation. The sanad_check tool runs the
// deterministic mandate checker: Confirm => score>=0.5 AND grade in
// {Quran, Sahih} AND citationHash. Otherwise the agent abstains.
// Runs free with the built-in echo model (no API key); set
// SANAD_MODEL=openai:gpt-4o-mini (etc.) + provider key for a real model.
import { agentStep, createOmega, defineWorkflow, EchoModelProvider,
  createProviderFromModel, inputStep, outputStep, tool, toolStep }
  from "@future-agi/omega-core";
import { preflightScript } from "../src/sanad.js";

export const sanadCheck = tool({
  name: "sanad_check",
  description: "Check every claim in a Roman Hindi Islamic story/forward against graded Quran/Hadith sources. Returns per-claim verdicts (confirm/abstain), source refs, PUBLISH/HOLD preflight decision and a receipt hash. Never confirms without a Quran/Sahih source.",
  inputSchema: { text: "string" },
  execute: ({ text }) => {
    const r = preflightScript(String(text || ""));
    return {
      decision: r.decision,
      confirmed: r.confirmed, abstained: r.abstained, lessons: r.lessons,
      story: r.story ? `${r.story.title} — ${r.story.grade} ${r.story.ref}` : "no story-level source",
      blockers: r.blockers,
      claims: r.claims.map(c => ({
        claim: c.claim, verdict: c.verdict, grade: c.grade,
        ref: c.ref || null, reason: c.reason || null })),
      receiptHash: r.receiptHash,
      summary: r.summary,
      note: "Evidence only, not a fatwa. NoSource does not mean fabricated."
    };
  }
});

const MODEL = process.env.SANAD_MODEL || "echo";

export const workflow = defineWorkflow({
  id: "sanad-source-check",
  name: "SANAD — Source Hai Kya?",
  metadata: { inputSchema: { type: "object",
    properties: { text: { type: "string" } }, required: ["text"] } },
  steps: [
    inputStep(),
    toolStep("check", sanadCheck, { arguments: { text: "{{input.text}}" } }),
    agentStep("reply", {
      id: "sanad-reporter", name: "SANAD reporter",
      instructions: "Report the tool result in simple Roman Hindi. State the PUBLISH/HOLD decision, confirmed vs abstained counts, each source ref, and every blocker. Never confirm a claim the tool abstained on. Say clearly: fatwa nahi, sirf saboot.",
      model: MODEL, tools: []
    }, { input: "Decision {{nodes.check.content.decision}} | confirmed {{nodes.check.content.confirmed}} | abstained {{nodes.check.content.abstained}} | story: {{nodes.check.content.story}} | receipt {{nodes.check.content.receiptHash}}" }),
    outputStep("answer", { inputFrom: "nodes.reply.content" })
  ]
});

export const app = (studio = {}) => createOmega({ ...studio,
  providers: [MODEL === "echo" ? new EchoModelProvider()
    : createProviderFromModel(MODEL)] });
