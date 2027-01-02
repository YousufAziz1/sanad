// Checkpoint/resume runner: judge may interrupt mid-task.
// Usage: node omega/run.mjs "<story text>"   |   node omega/run.mjs --resume
// State is saved to omega/.checkpoint.json before the run; if the process
// is killed, --resume re-runs the same input to completion (tool is
// deterministic, so the receipt hash is identical).
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { app, workflow } from "./workflow.mjs";

const CKPT = new URL("./.checkpoint.json", import.meta.url);
let text;
if (process.argv[2] === "--resume") {
  if (!existsSync(CKPT)) { console.error("No checkpoint to resume."); process.exit(1); }
  text = JSON.parse(readFileSync(CKPT, "utf8")).text;
  console.log("Resuming interrupted task from checkpoint...");
} else {
  text = process.argv.slice(2).join(" ") ||
    "Hazrat Yunus machli ke pet me dua karte rahe. Allah ne unhe bacha liya.";
  writeFileSync(CKPT, JSON.stringify({ text, startedAt: new Date().toISOString() }));
}
const run = await app().runWorkflow(workflow, { text });
console.log("status:", run.status);
console.log(run.output);
const check = run.steps?.find(s => s.nodeId === "check")?.output?.content;
if (check) console.log(JSON.stringify(check, null, 2));
if (run.status === "succeeded") rmSync(CKPT, { force: true });
